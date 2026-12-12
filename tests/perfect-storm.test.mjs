// The Perfect Storm — pure logic tests (node:test).
// Lives in repo tests/; the integrator keeps this import path.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../lib/perfect-storm/game.js';

const {
  BOAT_NAME, CREW, GROUNDS, PHASES, createRun, tick, chooseGround, startSteam,
  setLine, haulLine, decide, repair, stormPhaseAt, waveHeightAt, capsizeRisk,
  payout, freshness, bearingHome, normalizeHeading,
} = G;

function bearingToTarget(s) {
  const dx = s.target.x - s.position.x;
  const dy = s.target.y - s.position.y;
  return normalizeHeading((Math.atan2(dx, dy) * 180) / Math.PI);
}

// Scripted policy: steam out, fish until the decision point (ice failure,
// full hold, or haul target), make the chosen decision, then handle the boat.
// style 'skilled' = bow-quarter weave, moderate throttle, turn with the storm,
// bow-to the rogue with power on, repair the pumps. style 'beam' = beam-on,
// full throttle, whatever happens.
function runPolicy({ seed = 6, ground = 'flemish', mode = 'full', choice = 'run', style = 'skilled', haulTarget = 5 } = {}) {
  const s = createRun({ mode, seed, ground });
  let decided = false;
  for (let i = 0; i < 20000; i++) {
    if (s.phase === 'harbour-end' || s.phase === 'memorial') break;
    let input = { heading: 90, throttle: 0 };
    if (s.phase === 'harbour') {
      startSteam(s);
      input = { heading: 90, throttle: 0.85 };
    } else if (s.phase === 'steam' && !s.returning) {
      input = { heading: bearingToTarget(s), throttle: 0.85 };
    } else if (s.phase === 'steam' && s.returning) {
      input = { heading: bearingHome(s), throttle: 0.85 };
    } else if (s.phase === 'decision') {
      assert.equal(decide(s, choice), true);
      decided = true;
    } else if (s.phase === 'set' && s.activity === 'ready') {
      if (!decided && s.haulCount >= haulTarget) {
        assert.equal(decide(s, choice), true);
        decided = true;
      } else {
        assert.equal(setLine(s), true);
      }
    } else if (s.phase === 'haul' && s.activity === 'ready') {
      assert.equal(haulLine(s), true);
    } else if (['storm', 'turn', 'lull', 'rogue'].includes(s.phase)) {
      if (style === 'skilled' && s.systems.pumps <= 0 && !s.repair) repair(s, 'pumps');
      if (style === 'beam') input = { heading: 0, throttle: 1 }; // beam-on to a west sea
      else if (s.phase === 'turn') input = { heading: 90, throttle: 0.5 }; // run with it
      else if (s.phase === 'lull') input = { heading: bearingHome(s) + 20, throttle: 0.6 };
      else if (s.phase === 'rogue') input = { heading: 270, throttle: s.stormStage === 'rogue-wave' ? 0.9 : 0.6 };
      else if (s.stormStage === 'wait') input = { heading: bearingHome(s) + 35, throttle: 0.15 };
      else {
        const cyc = Math.floor(s.elapsed / 15) % 2; // weave: break resonance
        input = { heading: bearingHome(s) + (cyc ? 45 : 25), throttle: cyc ? 0.75 : 0.65 };
      }
    }
    tick(s, 1, input);
  }
  return s;
}

// Fish (no decision) until maxHauls or the decision point; returns state.
function fishUntil(seed, ground, maxHauls) {
  const s = createRun({ seed, ground });
  startSteam(s);
  for (let i = 0; i < 10000; i++) {
    if (s.phase === 'decision' || (s.phase === 'set' && s.activity === 'ready' && s.haulCount >= maxHauls)) break;
    let input = { heading: 90, throttle: 0 };
    if (s.phase === 'steam') input = { heading: bearingToTarget(s), throttle: 0.85 };
    else if (s.phase === 'set' && s.activity === 'ready') setLine(s);
    else if (s.phase === 'haul' && s.activity === 'ready') haulLine(s);
    tick(s, 1, input);
  }
  return s;
}

test('fictionalised boat and crew of six, phase names complete', () => {
  assert.equal(BOAT_NAME, 'Kestrel Dawn');
  assert.equal(CREW.length, 6);
  assert.equal(new Set(CREW.map((c) => c.name)).size, 6);
  for (const p of ['harbour', 'steam', 'set', 'soak', 'haul', 'decision', 'storm',
    'turn', 'lull', 'rogue', 'harbour-end', 'memorial']) {
    assert.ok(PHASES.includes(p), `missing phase ${p}`);
  }
});

test('grounds: farther is richer and more exposed', () => {
  assert.ok(GROUNDS.georges.distance < GROUNDS.grand.distance);
  assert.ok(GROUNDS.grand.distance < GROUNDS.flemish.distance);
  assert.ok(GROUNDS.georges.richness < GROUNDS.grand.richness);
  assert.ok(GROUNDS.grand.richness < GROUNDS.flemish.richness);
  assert.ok(GROUNDS.georges.exposure < GROUNDS.grand.exposure);
  assert.ok(GROUNDS.grand.exposure < GROUNDS.flemish.exposure);
});

test('richer grounds catch more per haul (same seed, same luck roll)', () => {
  const georges = fishUntil(11, 'georges', 1);
  const grand = fishUntil(11, 'grand', 1);
  const flemish = fishUntil(11, 'flemish', 1);
  assert.equal(georges.haulCount, 1);
  assert.ok(grand.holdKg > georges.holdKg * 1.4, `${grand.holdKg} vs ${georges.holdKg}`);
  assert.ok(flemish.holdKg > grand.holdKg * 1.3, `${flemish.holdKg} vs ${grand.holdKg}`);
  assert.ok(flemish.holdKg <= flemish.holdCapacityKg);
});

test('fishing cycle runs set -> soak -> haul, soak restores stamina', () => {
  const s = createRun({ seed: 5, ground: 'georges' });
  startSteam(s);
  for (let i = 0; i < 500 && s.phase !== 'set'; i++) tick(s, 1, { heading: bearingToTarget(s), throttle: 0.85 });
  assert.equal(s.phase, 'set');
  assert.equal(haulLine(s), false); // cannot haul before setting
  assert.equal(setLine(s), true);
  const seen = new Set();
  let staminaAtSoakStart = null;
  let staminaAtSoakEnd = null;
  for (let i = 0; i < 500 && !(s.phase === 'haul' && s.activity === 'ready'); i++) {
    seen.add(s.phase);
    if (s.phase === 'soak' && staminaAtSoakStart === null) staminaAtSoakStart = s.crewStamina;
    if (s.phase === 'soak') staminaAtSoakEnd = s.crewStamina;
    tick(s, 1, { heading: 90, throttle: 0 });
  }
  assert.ok(seen.has('set') && seen.has('soak'));
  assert.equal(s.phase, 'haul');
  assert.ok(staminaAtSoakEnd > staminaAtSoakStart, 'rest in the soak restores stamina');
  assert.equal(haulLine(s), true);
  for (let i = 0; i < 500 && s.haulCount === 0; i++) tick(s, 1, { heading: 90, throttle: 0 });
  assert.equal(s.haulCount, 1);
  assert.ok(s.holdKg > 0);
});

test('ice melts, faster with a dead machine; freshness decays without ice', () => {
  const ok = createRun({ seed: 2 });
  const dead = createRun({ seed: 2 });
  dead.iceMachineOk = false;
  tick(ok, 300, { heading: 90, throttle: 0 });
  tick(dead, 300, { heading: 90, throttle: 0 });
  assert.ok(ok.ice < 1, 'ice melts even with the machine working');
  assert.ok(dead.ice < ok.ice - 0.3, `dead machine melts fast: ${dead.ice} vs ${ok.ice}`);

  const iced = createRun({ seed: 2 });
  iced.holdKg = 5000;
  const bare = createRun({ seed: 2 });
  bare.holdKg = 5000;
  bare.ice = 0;
  bare.iceMachineOk = false;
  tick(iced, 200, { heading: 90, throttle: 0 });
  tick(bare, 200, { heading: 90, throttle: 0 });
  assert.ok(freshness(iced) > 0.98, `iced hold stays fresh: ${freshness(iced)}`);
  assert.ok(freshness(bare) < 0.8, `bare hold spoils: ${freshness(bare)}`);
});

test('ice-machine failure is deterministic per seed, and not guaranteed', () => {
  const a = fishUntil(7, 'flemish', 4);
  const b = fishUntil(7, 'flemish', 4);
  assert.equal(a.iceMachineOk, b.iceMachineOk);
  assert.equal(a.iceMachineFailedAtHaul, b.iceMachineFailedAtHaul);
  assert.equal(a.holdKg, b.holdKg);
  let failed = 0;
  let survived = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const s = fishUntil(seed, 'flemish', 4);
    if (s.iceMachineOk) survived++; else failed++;
  }
  assert.ok(failed > 0, 'some seeds lose the ice machine');
  assert.ok(survived > 0, 'some seeds keep it');
});

test('the three decisions produce measurably different trips', () => {
  const run = runPolicy({ seed: 6, choice: 'run' });
  const wait = runPolicy({ seed: 6, choice: 'wait' });
  const set = runPolicy({ seed: 6, choice: 'set' });
  for (const s of [run, wait, set]) assert.equal(s.phase, 'harbour-end');
  // Run: crosses the worst of it, saves the catch.
  assert.ok(run.stats.maxIntensity > wait.stats.maxIntensity, 'running meets a worse storm than waiting');
  assert.ok(freshness(run) > freshness(wait) + 0.1, `run saves freshness: ${freshness(run)} vs ${freshness(wait)}`);
  assert.ok(payout(run).net > payout(wait).net, 'run pays more than wait');
  assert.ok(wait.elapsed > run.elapsed, 'waiting takes longer');
  // One more set: more fish, worse storm, later home.
  assert.ok(set.holdKg > run.holdKg, `extra set catches more: ${set.holdKg} vs ${run.holdKg}`);
  assert.ok(set.stats.maxIntensity > run.stats.maxIntensity, 'extra set means a worse storm');
  assert.ok(set.elapsed > run.elapsed, 'extra set gets home later');
  assert.ok(freshness(set) < freshness(run), 'extra set costs freshness');
});

test('skilled bow-quarter play survives; beam-on full throttle capsizes', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const s = runPolicy({ seed, choice: 'run', style: 'skilled' });
    assert.equal(s.phase, 'harbour-end', `seed ${seed} skilled should make harbour, got ${s.phase}/${s.outcomeCause}`);
    assert.equal(s.outcome, 'harbour-payout', `seed ${seed}`);
  }
  for (let seed = 1; seed <= 4; seed++) {
    const s = runPolicy({ seed, choice: 'run', style: 'beam' });
    assert.equal(s.phase, 'memorial', `seed ${seed} beam-on should capsize`);
    assert.equal(s.outcomeCause, 'capsize', `seed ${seed}`);
  }
});

test('risk model: bow-quarter safest, beam-on worst, following-sea broach', () => {
  const s = createRun({ seed: 3 });
  s.phase = 'storm';
  s.stormIntensity = 0.9;
  s.throttle = 0.6;
  const riskAt = (heading, throttle = 0.6) => {
    s.heading = heading;
    s.throttle = throttle;
    return capsizeRisk(s);
  };
  // waveDir 270 (seas from the west): 305 = bow-quarter, 270 = head sea,
  // 0 = beam-on, 90 = following sea.
  assert.ok(riskAt(305) < riskAt(270), 'bow-quarter beats dead head sea');
  assert.ok(riskAt(270) < riskAt(0), 'head sea beats beam-on');
  assert.ok(riskAt(0) > 0.75, `beam-on at peak is in the danger zone: ${riskAt(0)}`);
  assert.ok(riskAt(305) < 0.4, `bow-quarter at peak is workable: ${riskAt(305)}`);
  assert.ok(riskAt(90, 1) > riskAt(90, 0.6) * 1.8, 'full throttle down a following sea broaches');
  assert.ok(riskAt(305, 0.1) > riskAt(305, 0.6), 'too slow loses steerage');
  assert.ok(riskAt(305, 1) > riskAt(305, 0.6), 'too fast slams');
});

test('resonance builds at steady beam course and breaks on a heading change', () => {
  const s = createRun({ seed: 3 });
  s.phase = 'storm';
  s.stormIntensity = 0.65;
  s.heading = 0; // beam-on
  s.repairGraceUntil = { radio: 1e9, stabiliser: 1e9, windows: 1e9, pumps: 1e9 };
  for (let i = 0; i < 30; i++) tick(s, 1, { heading: 0, throttle: 0.55 });
  const built = s.rollResonance;
  assert.ok(built > 0.3, `resonance should build, got ${built}`);
  tick(s, 1, { heading: 40, throttle: 0.55 }); // break the timing
  assert.ok(s.rollResonance < built * 0.55, `heading change breaks resonance: ${s.rollResonance} vs ${built}`);
});

test('systems fail in order radio -> stabiliser -> windows -> pumps', () => {
  const s = createRun({ seed: 3 });
  s.phase = 'storm';
  s.heading = 305;
  const ramp = [
    [0.6, ['radio']],
    [0.75, ['radio', 'stabiliser']],
    [0.85, ['radio', 'stabiliser', 'windows']],
    [0.95, ['radio', 'stabiliser', 'windows', 'pumps']],
  ];
  for (const [intensity, expected] of ramp) {
    s.stormIntensity = intensity;
    tick(s, 1, { heading: 305, throttle: 0.55 });
    assert.deepEqual(s.stats.systemsFailedOrder, expected, `at intensity ${intensity}`);
  }
  // Failed stabiliser makes roll risk worse.
  const riskBroken = capsizeRisk(s);
  s.systems.stabiliser = 1;
  assert.ok(riskBroken > capsizeRisk(s) * 1.2);
  s.systems.stabiliser = 0;
  // Failed pumps flood the boat; repairing them stops the flooding.
  for (let i = 0; i < 10; i++) tick(s, 1, { heading: 305, throttle: 0.55 });
  assert.ok(s.flooding > 0, 'failed pumps -> flooding');
  assert.equal(repair(s, 'pumps'), true);
  assert.equal(repair(s, 'windows'), false); // one job at a time
  for (let i = 0; i < 60 && s.repair; i++) tick(s, 1, { heading: 305, throttle: 0.55 });
  assert.ok(s.systems.pumps > 0, 'pumps repaired');
  const floodAfterRepair = s.flooding;
  for (let i = 0; i < 10; i++) tick(s, 1, { heading: 305, throttle: 0.55 });
  assert.ok(s.flooding < floodAfterRepair, 'flooding recedes once pumps work');
});

test('unrepaired flooding founders the boat', () => {
  const s = createRun({ seed: 3 });
  s.phase = 'storm';
  s.stormIntensity = 0.95;
  s.heading = 305;
  for (let i = 0; i < 600 && s.phase !== 'memorial'; i++) tick(s, 1, { heading: 305, throttle: 0.55 });
  assert.equal(s.phase, 'memorial');
  assert.equal(s.outcomeCause, 'founder');
});

test('rogue: seeded sometimes-none, at most once per run', () => {
  let armed = 0;
  let unarmed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    if (createRun({ seed }).rogue.armed) armed++; else unarmed++;
  }
  assert.ok(armed > 0 && unarmed > 0, `armed ${armed}, unarmed ${unarmed}`);
  for (let seed = 1; seed <= 8; seed++) {
    const s = runPolicy({ seed, choice: 'run' });
    assert.ok(s.stats.rogueCount <= 1, `seed ${seed} rogue count ${s.stats.rogueCount}`);
    if (s.rogue.armed) {
      assert.equal(s.stats.rogueCount, 1, `seed ${seed} armed rogue should arrive once`);
      assert.equal(s.rogue.done, true);
      assert.ok(s.rogue.height > 2 * 25, 'rogue towers over the storm sea');
    } else {
      assert.equal(s.stats.rogueCount, 0, `seed ${seed} unarmed rogue never comes`);
    }
  }
});

test('rogue telegraphs with flattened sea and quiet, then survival is heading + throttle', () => {
  const setup = (stage, heading = 270) => {
    const s = createRun({ seed: 3 });
    s.phase = 'rogue';
    s.stormStage = stage;
    s.rogue.armed = true;
    s.rogue.height = 70;
    s.rogue.timer = stage === 'rogue-telegraph' ? 12 : 10;
    s.quiet = stage === 'rogue-telegraph';
    s.seaFlattened = stage === 'rogue-telegraph';
    s.stormIntensity = 0.25;
    s.heading = heading; // player used the telegraph to get bow-to-it
    s.lastInput = { heading, throttle: 0.6 };
    s.position = { x: 100, y: 0 };
    s.distanceHome = 100;
    return s;
  };
  const tele = setup('rogue-telegraph');
  const flatHeight = waveHeightAt(tele);
  tele.seaFlattened = false;
  assert.ok(flatHeight < waveHeightAt(tele) * 0.6, 'sea flattens before the rogue');
  tele.seaFlattened = true;
  assert.equal(tele.quiet, true);
  assert.equal(stormPhaseAt(tele), 'rogue');
  tick(tele, 13, { heading: 270, throttle: 0.6 });
  assert.equal(tele.stormStage, 'rogue-wave');
  assert.equal(tele.stats.rogueCount, 1);
  assert.equal(waveHeightAt(tele), 70);

  const bowTo = setup('rogue-wave');
  tick(bowTo, 11, { heading: 270, throttle: 0.9 }); // bow to it, power on
  assert.notEqual(bowTo.phase, 'memorial');
  assert.equal(bowTo.rogue.done, true);

  const beamOn = setup('rogue-wave', 0);
  tick(beamOn, 11, { heading: 0, throttle: 0.2 }); // beam-on, no power
  assert.equal(beamOn.phase, 'memorial');
  assert.equal(beamOn.outcomeCause, 'capsize');

  const noPower = setup('rogue-wave');
  tick(noPower, 11, { heading: 270, throttle: 0.1 }); // bow to it but dead in the water
  assert.equal(noPower.phase, 'memorial');
});

test('turn and lull: sunlight break after the turn, before any rogue', () => {
  const s = createRun({ seed: 1, ground: 'flemish' }); // rogue armed on seed 1
  assert.equal(s.rogue.armed, true);
  const phasesSeen = [];
  let sawSunlight = false;
  let decided = false;
  for (let i = 0; i < 20000 && s.phase !== 'harbour-end' && s.phase !== 'memorial'; i++) {
    if (phasesSeen[phasesSeen.length - 1] !== s.phase) phasesSeen.push(s.phase);
    if (s.phase === 'lull' && s.sunlight) sawSunlight = true;
    let input = { heading: 90, throttle: 0 };
    if (s.phase === 'harbour') { startSteam(s); input = { heading: 90, throttle: 0.85 }; }
    else if (s.phase === 'steam') input = { heading: bearingToTarget(s), throttle: 0.85 };
    else if (s.phase === 'decision') { decide(s, 'run'); decided = true; }
    else if (s.phase === 'set' && s.activity === 'ready') {
      if (!decided && s.haulCount >= 5) { decide(s, 'run'); decided = true; } else setLine(s);
    } else if (s.phase === 'haul' && s.activity === 'ready') haulLine(s);
    else if (s.phase === 'turn') input = { heading: 90, throttle: 0.5 };
    else if (s.phase === 'lull') input = { heading: bearingHome(s) + 20, throttle: 0.6 };
    else if (s.phase === 'rogue') input = { heading: 270, throttle: s.stormStage === 'rogue-wave' ? 0.9 : 0.6 };
    else if (s.phase === 'storm') {
      if (s.systems.pumps <= 0 && !s.repair) repair(s, 'pumps');
      const cyc = Math.floor(s.elapsed / 15) % 2;
      input = { heading: bearingHome(s) + (cyc ? 45 : 25), throttle: cyc ? 0.75 : 0.65 };
    }
    tick(s, 1, input);
  }
  assert.equal(s.phase, 'harbour-end');
  assert.ok(sawSunlight, 'lull has the sunlight break');
  const order = ['storm', 'turn', 'lull', 'rogue'].map((p) => phasesSeen.indexOf(p));
  assert.ok(order.every((idx) => idx >= 0), `phases seen: ${phasesSeen.join('>')}`);
  assert.ok(order[0] < order[1] && order[1] < order[2] && order[2] < order[3],
    `storm -> turn -> lull -> rogue, got ${phasesSeen.join('>')}`);
});

test('payout math is exact: freshness value minus costs, boat/crew split', () => {
  const s = createRun({ seed: 3 });
  s.holdKg = 10000;
  s.freshnessValue = 0.8;
  s.day = 5;
  s.fuelUsed = 1000;
  const p = payout(s);
  assert.equal(p.label, 'in-game score dollars');
  assert.equal(p.gross, 10000 * 12 * 0.8); // 96000
  assert.equal(p.costs, 15000 + 5 * 2500 + 1000 * 1.2); // 28700
  assert.equal(p.net, 67300);
  assert.equal(p.boatShare, 67300 * 0.4);
  assert.equal(p.crewPool, 67300 * 0.6);
  assert.equal(p.crewShares.length, 6);
  for (const share of p.crewShares) assert.equal(share.share, (67300 * 0.6) / 6);
  // A losing trip pays no shares.
  s.holdKg = 100;
  const broke = payout(s);
  assert.ok(broke.net < 0);
  assert.equal(broke.boatShare, 0);
  assert.equal(broke.perCrew, 0);
});

test('spoiled hold arrival is alive-but-broke, not a payout', () => {
  const s = createRun({ seed: 3, ground: 'georges' });
  s.phase = 'steam';
  s.returning = true;
  s.leftHarbour = true;
  s.position = { x: 12, y: 0 };
  s.heading = 270;
  s.lastInput = { heading: 270, throttle: 0.85 };
  s.distanceHome = 12;
  s.holdKg = 8000;
  s.freshnessValue = 0.1;
  s.ice = 0;
  s.iceMachineOk = false;
  for (let i = 0; i < 60 && s.phase !== 'harbour-end'; i++) tick(s, 1, { heading: 270, throttle: 0.85 });
  assert.equal(s.phase, 'harbour-end');
  assert.equal(s.outcome, 'alive-broke');
  assert.equal(s.outcomeCause, 'spoiled-hold');
});

test('no walls: sailing away forever just grows distance and burns fuel/ice', () => {
  const s = createRun({ seed: 3, ground: 'georges' });
  startSteam(s);
  for (let i = 0; i < 1500; i++) tick(s, 10, { heading: 90, throttle: 1 }); // east, away, for hours
  assert.ok(s.position.x > 3000, `sailed far past the grounds: x=${s.position.x}`);
  assert.ok(s.distanceHome > 3000);
  assert.equal(s.fuel, 0, 'fuel exhausts — consequence, not a clamp');
  assert.equal(s.ice, 0);
  assert.notEqual(s.phase, 'memorial');
});

test('radio cross-cut: sister, harbour, and labelled rescue threads', () => {
  const s = runPolicy({ seed: 7, choice: 'run' });
  const threads = new Set(s.log.map((m) => m.thread));
  assert.ok(threads.has('sister'), 'sister boat heard');
  assert.ok(threads.has('harbour'), 'harbour heard');
  assert.ok(threads.has('rescue'), 'rescue cross-cut heard');
  const rescue = s.log.filter((m) => m.thread === 'rescue');
  assert.ok(rescue.some((m) => /yacht/i.test(m.from + m.text)), 'yacht thread labelled');
  assert.ok(rescue.some((m) => /helicopter/i.test(m.from + m.text)), 'helicopter thread labelled');
  assert.ok(rescue.every((m) => /heard, not seen/i.test(m.from)), 'rescue is heard-not-seen');
  assert.equal(s.radioMessages, s.log);
});

test('short mode: Georges only, compressed, still the full loop', () => {
  assert.throws(() => createRun({ mode: 'short', seed: 3, ground: 'flemish' }), /Georges/);
  const s = runPolicy({ seed: 3, mode: 'short', ground: 'georges', choice: 'run', haulTarget: 3 });
  assert.equal(s.phase, 'harbour-end');
  assert.ok(s.stats.maxIntensity <= 0.78, `smaller storm: ${s.stats.maxIntensity}`);
  assert.ok(s.stats.maxIntensity > 0.6, 'but still a real storm');
  const full = runPolicy({ seed: 6, choice: 'run' });
  assert.ok(s.elapsed < full.elapsed, `short trip ${s.elapsed}s vs full ${full.elapsed}s`);
});

test('determinism: same seed and policy, identical run', () => {
  const a = runPolicy({ seed: 7, choice: 'run' });
  const b = runPolicy({ seed: 7, choice: 'run' });
  assert.equal(a.elapsed, b.elapsed);
  assert.equal(a.holdKg, b.holdKg);
  assert.equal(a.outcome, b.outcome);
  assert.equal(a.log.length, b.log.length);
});

test('wave height and storm phase labels track intensity', () => {
  const s = createRun({ seed: 3 });
  s.stormIntensity = 0.1;
  assert.equal(stormPhaseAt(s), 'calm');
  assert.ok(waveHeightAt(s) < 6);
  s.stormIntensity = 0.6;
  assert.equal(stormPhaseAt(s), 'gale');
  s.stormIntensity = 0.95;
  assert.equal(stormPhaseAt(s), 'peak');
  assert.ok(waveHeightAt(s) > 30, `peak seas 30ft+: ${waveHeightAt(s)}`);
});
