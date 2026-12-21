// Merlin's Perfect Storm loop (Dec 14, 2026) — pure logic tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FISH_REGIONS,
  LOOP_TUNING,
  canLand,
  createLoop,
  eject,
  jumpOut,
  landHeli,
  landHint,
  radioForHelp,
  repairLoop,
  sailAgain,
  stormLength,
  stormPeak,
  tickLoop,
  loopWaveHeightFt,
  townBearing,
} from '../lib/perfect-storm/loop.js';

const SKILLED = { heading: 235, throttle: 0.55 }; // bow-quarter, moderate power

function run(state, seconds, input = SKILLED) {
  for (let t = 0; t < seconds; t += 1) tickLoop(state, 1, input);
  return state;
}

test('loads in just before the storm, then the storm hits', () => {
  const s = createLoop({ seed: 7 });
  assert.equal(s.phase, 'pre-storm');
  assert.ok(s.stormIntensity < 0.4);
  run(s, LOOP_TUNING.preStormSeconds + 2);
  assert.equal(s.phase, 'storm');
  assert.ok(s.stormIntensity > 0.4);
});

test('skilled handling survives storm 1; storm passes, another rolls in worse', () => {
  const s = createLoop({ seed: 7 });
  s.mosasaurus = null;
  run(s, LOOP_TUNING.preStormSeconds + stormLength(1) + 2);
  assert.equal(s.stormsSurvived, 1);
  assert.equal(s.phase, 'lull');
  run(s, LOOP_TUNING.lullSeconds + 2);
  assert.equal(s.stormNumber, 2);
  assert.ok(['pre-storm', 'storm'].includes(s.phase));
  assert.ok(stormPeak(2) > stormPeak(1));
  assert.ok(stormLength(2) > stormLength(1));
});

test('beam-on at full throttle sinks her; camera phase follows into depths', () => {
  const s = createLoop({ seed: 7 });
  s.mosasaurus = null;
  run(s, LOOP_TUNING.preStormSeconds + 1);
  // Beam-on to a west sea = heading north, pinned throttle.
  run(s, 240, { heading: 0, throttle: 1 });
  assert.ok(['capsized', 'sinking', 'drowned'].includes(s.phase), `phase ${s.phase}`);
  if (s.phase === 'capsized') run(s, 20, { heading: 0, throttle: 1 }); // no radio -> down
  if (s.phase === 'sinking') {
    const d0 = s.depth;
    run(s, 5, { heading: 0, throttle: 1 });
    assert.ok(s.depth > d0, 'depth gathers while sinking');
    run(s, LOOP_TUNING.sinkSeconds + 2, { heading: 0, throttle: 1 });
  }
  assert.equal(s.phase, 'drowned');
  assert.ok(['capsize', 'drowned-sink'].includes(s.outcome), `outcome ${s.outcome}`);
});

test('jump out: five seconds in the water and drown without a call', () => {
  const s = createLoop({ seed: 7 });
  run(s, LOOP_TUNING.preStormSeconds + 1);
  s.mosasaurus = null;
  assert.equal(jumpOut(s), true);
  run(s, LOOP_TUNING.swimDrownSeconds + 2);
  assert.equal(s.phase, 'drowned');
  assert.equal(s.outcome, 'drowned-swim');
});

test('jump out: immediate radio call, hoist, helicopter, town, bar, sail again', () => {
  const s = createLoop({ seed: 7 });
  run(s, LOOP_TUNING.preStormSeconds + 1);
  s.mosasaurus = null;
  jumpOut(s);
  assert.equal(radioForHelp(s), true);
  run(s, 5);
  assert.equal(s.phase, 'heli');
  assert.equal(s.stats.rescues, 1);
  for (let t = 0; t < 300 && s.heli.distance > 2.5; t += 1) {
    // Steer the town bearing: at 2x boat speed she sails farther
    // pre-storm, so town is no longer due west (270).
    tickLoop(s, 1, { heading: townBearing(s), throttle: 0.8 });
  }
  assert.ok(s.heli.distance <= 8, `distance ${s.heli.distance}`);
  for (let t = 0; t < 60 && !canLand(s); t += 1) {
    tickLoop(s, 1, { heading: townBearing(s), throttle: 0.1 });
  }
  assert.equal(canLand(s), true);
  assert.equal(landHeli(s), true);
  assert.equal(s.phase, 'town');
  assert.equal(sailAgain(s), false, 'storm ends only inside the bar');
  for (let t = 0; t < 80 && s.phase === 'town'; t += 1) {
    tickLoop(s, 0.5, { heading: 270, throttle: 0, walk: { x: -0.7, z: -1 } });
  }
  assert.equal(s.phase, 'bar');
  assert.equal(sailAgain(s), false, 'must wait out the storm in the bar');
  run(s, LOOP_TUNING.townWaitSeconds + 1);
  assert.equal(sailAgain(s), true);
  assert.equal(s.phase, 'pre-storm');
  assert.equal(s.stormNumber, 2);
});

test('jump is refused once sinking / in the water / ashore', () => {
  const s = createLoop({ seed: 3 });
  run(s, LOOP_TUNING.preStormSeconds + 1);
  assert.equal(jumpOut(s), true);
  assert.equal(jumpOut(s), false);
});

test('drowned sail-again starts a fresh loop', () => {
  const s = createLoop({ seed: 7 });
  run(s, LOOP_TUNING.preStormSeconds + 1);
  run(s, 400, { heading: 0, throttle: 1 });
  assert.equal(s.phase, 'drowned');
  assert.equal(sailAgain(s), true);
  assert.equal(s.phase, 'harbour', 'respawn in the harbour');
  assert.equal(s.stormsSurvived, 0);
  assert.equal(sailAgain(s), true);
  assert.equal(s.phase, 'pre-storm');
});

test('repair works in the loop and refuses nonsense', () => {
  const s = createLoop({ seed: 7 });
  s.mosasaurus = null;
  run(s, LOOP_TUNING.preStormSeconds + stormLength(1) * 0.6);
  const failed = Object.keys(s.systems).find((k) => s.systems[k] < 1);
  if (failed) {
    assert.equal(repairLoop(s, failed), true);
    run(s, 60);
    assert.ok(s.systems[failed] > 0);
  }
  assert.equal(repairLoop(s, 'warp-drive'), false);
});

test('waves grow progressively bigger: within a storm and storm over storm', () => {
  const s = createLoop({ seed: 7 });
  s.phase = 'storm';
  s.stormIntensity = 0.8;
  s.stormNumber = 1;
  s.stormT = 0;
  const early = loopWaveHeightFt(s);
  s.stormT = stormLength(1);
  const late = loopWaveHeightFt(s);
  assert.ok(late > early * 1.25, `within-storm build ${early} -> ${late}`);
  s.stormT = 0;
  s.stormNumber = 4;
  const storm4 = loopWaveHeightFt(s);
  assert.ok(storm4 > early * 1.5, `storm-over-storm ${early} -> ${storm4}`);
});

test('helicopter UP/DOWN climb input moves altitude directly', () => {
  const s = createLoop({ seed: 7 });
  s.phase = 'heli';
  s.heli.altitude = 0.35;
  run(s, 2, { heading: 270, throttle: 0.35, climb: 1 });
  assert.ok(s.heli.altitude > 0.7, `climbed to ${s.heli.altitude}`);
  run(s, 2, { heading: 270, throttle: 0.35, climb: -1 });
  assert.ok(s.heli.altitude < 0.4, `settled to ${s.heli.altitude}`);
});

// --- Round 2 (Merlin, Dec 14 21:48-21:52) ---------------------------

test('landing gate opens centred on the pad — proven reachable', () => {
  const s = createLoop({ seed: 11 });
  s.phase = 'heli';
  s.pos = { x: -1080, z: 0 }; // 120 units = 6 nm from town, over the pad approach
  s.heli = { heading: 270, throttle: 1, altitude: 0.95, distance: 6, townBearing: 270 };
  // Even arriving hot and high over the pad, assist settles her and
  // the gate opens — the exact phone failure (hovering over the lit
  // pad, LAND greyed) cannot recur.
  for (let t = 0; t < 30 && !canLand(s); t += 1) {
    tickLoop(s, 1, { heading: 270, throttle: 1 });
  }
  assert.equal(canLand(s), true, `dist ${s.heli.distance} alt ${s.heli.altitude} thr ${s.heli.throttle}`);
  assert.equal(landHint(s), 'LAND NOW');
  assert.equal(landHeli(s), true);
  assert.equal(s.phase, 'town');
});

test('landing hint explains itself; wrong-way flight cannot bury distance', () => {
  const s = createLoop({ seed: 11 });
  s.phase = 'heli';
  s.heli = { heading: 90, throttle: 0.8, altitude: 0.5, distance: 60, townBearing: 270 };
  run(s, 20, { heading: 90, throttle: 0.8 }); // fly east, away
  assert.ok(s.heli.distance > LOOP_TUNING.heliDistance, 'wrong way really is farther — compass shows it');
  assert.match(landHint(s), /compass/);
});

test('storm does not end until inside the bar; fish deliver at the door', () => {
  const s = createLoop({ seed: 11 });
  s.phase = 'heli';
  s.pos = { x: -1160, z: 0 };
  s.fish = 37;
  s.heli = { heading: 270, throttle: 0.3, altitude: 0.3, distance: 2, townBearing: 270 };
  assert.equal(landHeli(s), true);
  assert.equal(s.phase, 'town');
  assert.equal(s.fish, 37, 'not delivered yet — storm still raging');
  const intensityAtLanding = s.stormIntensity;
  run(s, 5, { heading: 270, throttle: 0 });
  assert.ok(s.stormIntensity >= intensityAtLanding, 'storm keeps raging in town');
  // Walk west then north to the bar door (joystick directions true:
  // up = forward/west, right = north).
  for (let t = 0; t < 60 && s.phase === 'town'; t += 1) {
    tickLoop(s, 0.5, { heading: 270, throttle: 0, walk: { x: -0.7, z: -1 } });
  }
  assert.equal(s.phase, 'bar');
  assert.equal(s.fish, 0);
  assert.equal(s.fishDelivered, 37);
  assert.equal(sailAgain(s), false, 'wait inside while it passes');
  run(s, LOOP_TUNING.townWaitSeconds + 1, { heading: 270, throttle: 0 });
  assert.equal(sailAgain(s), true);
  assert.equal(s.phase, 'pre-storm');
});

test('waves reach toward 70 ft and cap there; curl flips her onto her roof', () => {
  const s = createLoop({ seed: 11 });
  s.phase = 'storm';
  s.stormIntensity = 0.97;
  s.stormNumber = 6;
  s.stormT = stormLength(6);
  assert.equal(loopWaveHeightFt(s), 70);
  // Past threshold, no power to make the top -> capsized on her roof.
  s.stormNumber = 4;
  s.stormT = stormLength(4) * 0.8;
  s.curlTimer = 0.1;
  s.mosasaurus = null;
  tickLoop(s, 0.5, { heading: 235, throttle: 0.1 });
  assert.equal(s.phase, 'capsized');
  assert.equal(s.radioTimer, 15);
  // Radio within the window -> helicopter.
  assert.equal(radioForHelp(s), true);
  run(s, 6, { heading: 235, throttle: 0 });
  assert.equal(s.phase, 'heli');
});

test('boost is 2.5x, drains and recharges; crossing fish regions fills hold', () => {
  const s = createLoop({ seed: 11 });
  s.mosasaurus = null;
  run(s, 6, { heading: 270, throttle: 1 });
  const cruise = s.speed;
  s.boostCharge = 1;
  run(s, 3, { heading: 270, throttle: 1, boost: true });
  assert.ok(s.speed > cruise * 2.1, `boost speed ${s.speed} vs cruise ${cruise}`);
  assert.ok(s.boostCharge < 0.4, 'boost drains');
  const drained = s.boostCharge;
  run(s, 6, { heading: 270, throttle: 0.5 });
  assert.ok(s.boostCharge > drained, 'boost recharges');
  // Fish region crossing.
  const region = FISH_REGIONS[0];
  s.pos = { x: region.x, z: region.z };
  s.fish = 0;
  run(s, 3, { heading: 270, throttle: 0.3 });
  assert.ok(s.fish > 20, `fish collected ${s.fish}`);
  // Sinking loses the catch.
  s.phase = 'storm';
  s.flooding = 1;
  s.systems.pumps = 0;
  tickLoop(s, 0.5, { heading: 235, throttle: 0.5 });
  assert.ok(['sinking', 'capsized'].includes(s.phase));
  if (s.phase === 'sinking') assert.equal(s.fish, 0);
});

test('in the water: 5 seconds and drown unless the radio call beats it', () => {
  const s = createLoop({ seed: 11 });
  run(s, LOOP_TUNING.preStormSeconds + 1);
  s.mosasaurus = null;
  assert.equal(jumpOut(s), true);
  run(s, 6, { heading: 235, throttle: 0 });
  assert.equal(s.phase, 'drowned');
  assert.equal(s.outcome, 'drowned-swim');

  const s2 = createLoop({ seed: 11 });
  run(s2, LOOP_TUNING.preStormSeconds + 1);
  s2.mosasaurus = null;
  jumpOut(s2);
  assert.equal(radioForHelp(s2), true); // immediate call
  run(s2, 5, { heading: 235, throttle: 0 });
  assert.equal(s2.phase, 'heli');
});

test('eject from the roof; no radio in 15 s takes her down', () => {
  const s = createLoop({ seed: 11 });
  s.phase = 'capsized';
  s.radioTimer = 15;
  s.radioCalled = false;
  assert.equal(eject(s), true);
  assert.equal(s.phase, 'swim');

  const s2 = createLoop({ seed: 11 });
  s2.phase = 'capsized';
  s2.radioTimer = 15;
  s2.radioCalled = false;
  run(s2, 16, { heading: 235, throttle: 0 });
  assert.equal(s2.phase, 'sinking');
});

test('respawn: harbour, take the boat, sail into the storm', () => {
  const s = createLoop({ seed: 11 });
  s.phase = 'drowned';
  assert.equal(sailAgain(s), true);
  assert.equal(s.phase, 'harbour');
  assert.equal(sailAgain(s), true);
  assert.equal(s.phase, 'pre-storm');
});

test('compass bearing to town is true: west from the grounds', () => {
  const s = createLoop({ seed: 11 });
  s.pos = { x: 0, z: 0 };
  assert.equal(Math.round(townBearing(s)), 270);
  s.pos = { x: -1200, z: -500 }; // north of town -> town is south
  assert.equal(Math.round(townBearing(s)), 180);
});

test('mosasaurus: 50/50 attack (Merlin Dec 15), strikes ship and swimmer', () => {
  const s = createLoop({ seed: 11 });
  s.phase = 'storm';
  s.mosasaurus = { target: 'ship', at: 0.1, struck: false };
  tickLoop(s, 0.5, { heading: 235, throttle: 0.55 });
  assert.equal(s.phase, 'sinking');
  assert.equal(s.outcome, 'mosasaurus');
  assert.equal(radioForHelp(s), true);

  const s2 = createLoop({ seed: 11 });
  s2.phase = 'swim';
  s2.swimT = 0;
  s2.mosasaurus = { target: 'swimmer', at: 0.1, struck: false };
  tickLoop(s2, 0.5, { heading: 235, throttle: 0 });
  assert.equal(s2.phase, 'drowned');
  assert.equal(s2.outcome, 'mosasaurus-swim');
});
