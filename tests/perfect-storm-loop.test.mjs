// Merlin's Perfect Storm loop (Dec 14, 2026) — pure logic tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LOOP_TUNING,
  canLand,
  createLoop,
  jumpOut,
  landHeli,
  repairLoop,
  sailAgain,
  stormLength,
  stormPeak,
  tickLoop,
  loopWaveHeightFt,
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
  run(s, LOOP_TUNING.preStormSeconds + 1);
  // Beam-on to a west sea = heading north, pinned throttle.
  run(s, 240, { heading: 0, throttle: 1 });
  assert.ok(['sinking', 'drowned'].includes(s.phase), `phase ${s.phase}`);
  if (s.phase === 'sinking') {
    const d0 = s.depth;
    run(s, 5, { heading: 0, throttle: 1 });
    assert.ok(s.depth > d0, 'depth gathers while sinking');
    run(s, LOOP_TUNING.sinkSeconds + 2, { heading: 0, throttle: 1 });
  }
  assert.equal(s.phase, 'drowned');
  assert.equal(s.outcome, 'drowned-sink');
});

test('jump out: swimmer drowns if rescue comes too late', () => {
  // Find a seed whose rescue arrives after the drown clock.
  let s = null;
  for (let seed = 1; seed < 200 && !s; seed += 1) {
    const cand = createLoop({ seed });
    run(cand, LOOP_TUNING.preStormSeconds + 1);
    assert.equal(jumpOut(cand), true);
    if (cand.rescueAt >= LOOP_TUNING.swimDrownSeconds) s = cand;
  }
  assert.ok(s, 'a too-late seed exists');
  assert.equal(s.phase, 'swim');
  run(s, LOOP_TUNING.swimDrownSeconds + 2);
  assert.equal(s.phase, 'drowned');
  assert.equal(s.outcome, 'drowned-swim');
});

test('jump out: coast guard rescue leads to helicopter, town, sail again', () => {
  let s = null;
  for (let seed = 1; seed < 200 && !s; seed += 1) {
    const cand = createLoop({ seed });
    run(cand, LOOP_TUNING.preStormSeconds + 1);
    jumpOut(cand);
    if (cand.rescueAt < LOOP_TUNING.swimDrownSeconds - 5) s = cand;
  }
  assert.ok(s, 'a rescued seed exists');
  run(s, LOOP_TUNING.swimDrownSeconds);
  assert.equal(s.phase, 'heli');
  assert.equal(s.stats.rescues, 1);
  // Fly west to town with power, then ease off low and slow to land.
  for (let t = 0; t < 300 && s.heli.distance > 2.5; t += 1) {
    tickLoop(s, 1, { heading: 270, throttle: 0.8 });
  }
  assert.ok(s.heli.distance <= 3, `distance ${s.heli.distance}`);
  for (let t = 0; t < 120 && !canLand(s); t += 1) {
    tickLoop(s, 1, { heading: 270, throttle: 0.1 });
  }
  assert.equal(canLand(s), true);
  assert.equal(landHeli(s), true);
  assert.equal(s.phase, 'town');
  assert.equal(sailAgain(s), false, 'must wait out the storm ashore');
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
  assert.equal(s.phase, 'pre-storm');
  assert.equal(s.stormsSurvived, 0);
});

test('repair works in the loop and refuses nonsense', () => {
  const s = createLoop({ seed: 7 });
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
