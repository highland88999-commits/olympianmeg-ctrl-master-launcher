// Headless tests for the hunt's pure core: orcs.js combat, senses,
// tasks, loot — and the generic strike any hero hand uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const O = await import('../orcs.js');
const { vitalsNow, __resetVitalsMemory } = await import('../../../lib/vitals/bridge.js');

const rng = () => 0.5; // deterministic stand-in for wander rolls
const flatLos = { losClear: () => true };
const blockedLos = { losClear: () => false };

function orcAt(kind, x, z, yaw) {
  const o = O.createOrc({ x, z, kind, id: 1 }, 0);
  if (yaw != null) o.yaw = yaw;
  return o;
}

test('spawnField: camps + rovers across the disc, spawn point kept clear', () => {
  const cfg = { camps: 7, campSize: [3, 5], rovers: 10, captainChance: 0.3 };
  const recs = O.spawnField(30303, cfg, () => true);
  assert.ok(recs.length >= 7 * 3 + 10, `field size (${recs.length})`);
  assert.ok(recs.length <= 7 * 5 + 10, `field ceiling (${recs.length})`);
  assert.ok(recs.some((r) => r.rove), 'rovers present');
  assert.ok(recs.some((r) => r.kind === 'captain'), 'captains present');
  for (const r of recs) {
    assert.ok(Math.hypot(r.x - O.POD_SPAWN.x, r.z - O.POD_SPAWN.z) >= O.SPAWN_SAFE_R, 'spawn-safe');
  }
  // deterministic: same seed, same field
  const again = O.spawnField(30303, cfg, () => true);
  assert.deepEqual(recs, again);
  // a rejected placement shrinks the field, never lies about it
  const empty = O.spawnField(30303, cfg, () => false);
  assert.equal(empty.length, 0);
});

test('generic strike: blade arc wide + short, bow narrow + long, staff is a ranged hand', () => {
  const hunter = O.createHunter();
  const ahead = orcAt('warrior', 0, 2); // aim yaw 0 faces (sin 0, cos 0) = +z
  const side = orcAt('warrior', 2, 0);
  const far = orcAt('warrior', 0, 25);
  // aim yaw = atan2(fx, fz): forward +z is yaw 0
  const bladeSpec = { range: 2.2, arcCos: Math.cos(1.22), cooldown: 0.45 };
  assert.equal(O.strike(hunter, [ahead, side], 0, 0, 0, bladeSpec, 'melee'), ahead);
  const hunter2 = O.createHunter();
  assert.equal(O.strike(hunter2, [side], 0, 0, 0, bladeSpec, 'melee'), null, 'side orc outside the blade arc');
  const hunter3 = O.createHunter();
  const bowSpec = { range: 30, arcCos: Math.cos(0.21), cooldown: 0.8 };
  assert.equal(O.strike(hunter3, [far], 0, 0, 0, bowSpec, 'ranged'), far);
  assert.equal(hunter3.bowT > 0, true, 'ranged hand spends bowT');
  assert.equal(O.strike(hunter3, [far], 0, 0, 0, bowSpec, 'ranged'), null, 'cooldown blocks');
  // melee and ranged timers are independent
  assert.equal(O.strike(hunter3, [ahead], 0, 0, 0, bladeSpec, 'melee'), ahead);
});

test('strikeBlade / shootBow wrappers keep the house constants', () => {
  const h = O.createHunter();
  const o = orcAt('warrior', 0, 2);
  assert.equal(O.strikeBlade(h, [o], 0, 0, 0), o);
  assert.ok(h.bladeT > 0, 'blade spends bladeT');
  const h2 = O.createHunter();
  const farOrc = orcAt('warrior', 0, 25);
  assert.equal(O.shootBow(h2, [farOrc], 0, 0, 0), farOrc);
  assert.ok(h2.bowT > 0, 'bow spends bowT');
  assert.equal(O.shootBow(h2, [farOrc], 0, 0, 0), null, 'bow cooldown blocks');
});

test('sight: range + cone + line — facing away or a blocked line means no sight', () => {
  // orc at origin facing +z (yaw 0); player 20 m ahead (+z) is seen
  const o = orcAt('warrior', 0, 0, 0);
  const seen = O.stepOrc(o, 0.1, { x: 0, z: 20, alive: true }, rng, flatLos);
  assert.ok(seen.some((e) => e.type === 'sighted'), 'ahead + clear line sights');
  // same geometry, blocked line: no sight, no chase
  const o2 = orcAt('warrior', 0, 0, 0);
  const ev2 = O.stepOrc(o2, 0.1, { x: 0, z: 20, alive: true }, rng, blockedLos);
  assert.ok(!ev2.some((e) => e.type === 'sighted'), 'blocked line blinds');
  assert.equal(o2.state, 'idle');
  // player behind the orc: outside the cone, no sight (beyond alertR too)
  const o3 = orcAt('warrior', 0, 0, 0);
  const ev3 = O.stepOrc(o3, 0.1, { x: 0, z: -20, alive: true }, rng, flatLos);
  assert.ok(!ev3.some((e) => e.type === 'sighted'), 'behind is outside the cone');
  // but inside alertR the proximity rule still catches (no cone on proximity)
  const o4 = orcAt('warrior', 0, 0, 0);
  O.stepOrc(o4, 0.1, { x: 0, z: -10, alive: true }, rng, flatLos);
  assert.equal(o4.state, 'chase', 'proximity alert has no cone');
});

test('quiet heroes shrink the alert radius', () => {
  const loud = orcAt('warrior', 0, 0, 0);
  O.stepOrc(loud, 0.1, { x: 0, z: -15, alive: true, quiet: 1 }, rng, flatLos);
  assert.equal(loud.state, 'chase', '15 m alerts a normal hero');
  const quiet = orcAt('warrior', 0, 0, 0);
  O.stepOrc(quiet, 0.1, { x: 0, z: -15, alive: true, quiet: 0.55 }, rng, flatLos);
  assert.equal(quiet.state, 'idle', '15 m does not alert against a halfling (16 x 0.55 = 8.8)');
});

test('hunting-party task: march, search, then give up and drift home', () => {
  const o = orcAt('warrior', 0, 0, 0);
  o.task = { type: 'seek', x: 30, z: 0, phase: 'go', t: 0, partyId: 7 };
  const player = { x: 200, z: 200, alive: true };
  for (let i = 0; i < 200 && o.task && o.task.phase === 'go'; i++) {
    O.stepOrc(o, 0.1, player, rng, flatLos);
  }
  assert.ok(o.task && o.task.phase === 'search', 'arrived and searching');
  for (let i = 0; i < 300 && o.task; i++) {
    O.stepOrc(o, 0.1, player, rng, flatLos);
  }
  assert.equal(o.task, null, 'trail cold — task dropped');
  assert.equal(o.state, 'idle');
});

test('a tasked orc that spots the player drops the task for a real chase', () => {
  const o = orcAt('warrior', 0, 0, 0);
  o.task = { type: 'seek', x: 30, z: 0, phase: 'go', t: 0, partyId: 7 };
  O.stepOrc(o, 0.1, { x: 0, z: 5, alive: true }, rng, flatLos);
  assert.equal(o.task, null);
  assert.equal(o.state, 'chase');
});

test('hearing: noise turns hearers toward it; near + clear line joins the chase', () => {
  const near = orcAt('warrior', 10, 0, 0);
  const far = orcAt('warrior', 100, 0, 0);
  const joined = O.hearNoise([near, far], 0, 0, 30, flatLos);
  assert.equal(joined, 1, 'only the near orc joins');
  assert.equal(near.state, 'chase');
  assert.equal(far.state, 'idle');
  assert.ok(Math.abs(near.yaw - Math.atan2(-10, 0)) < 1e-9, 'near orc faces the noise');
  // blocked line: turns but does not chase
  const blocked = orcAt('warrior', 10, 0, 0);
  assert.equal(O.hearNoise([blocked], 0, 0, 30, blockedLos), 0);
  assert.equal(blocked.state, 'idle');
});

test('alarm: a kill wakes every live orc inside the radius', () => {
  const a = orcAt('warrior', 5, 0);
  const b = orcAt('warrior', 50, 0);
  assert.equal(O.raiseAlarm([a, b], 0, 0, 40), 1);
  assert.equal(a.state, 'chase');
  assert.equal(b.state, 'idle');
});

test('chase: closes in, swings on cooldown, loses the scent at range', () => {
  const o = orcAt('warrior', 0, 0);
  const player = { x: 0, z: 10, alive: true };
  O.stepOrc(o, 0.1, player, rng, flatLos);
  assert.equal(o.state, 'chase');
  let hits = 0;
  for (let i = 0; i < 100; i++) {
    const evs = O.stepOrc(o, 0.1, player, rng, flatLos);
    hits += evs.filter((e) => e.type === 'hitPlayer').length;
    if (hits > 0) break;
  }
  assert.ok(hits >= 1, 'reached and swung');
  // player flees beyond scent range
  const gone = { x: 0, z: 100, alive: true };
  O.stepOrc(o, 0.1, gone, rng, flatLos);
  assert.equal(o.state, 'idle', 'scent lost');
});

test('damageOrc: kills return loot, the dead stay dead', () => {
  const o = orcAt('warrior', 0, 0);
  assert.equal(O.damageOrc(o, 50, rng), null, 'wounded, not dead (orc 80hp+8 shield, creature law)');
  assert.equal(o.state, 'chase', 'a struck idle orc turns');
  const loot = O.damageOrc(o, 50, rng);
  assert.ok(Array.isArray(loot) && loot.length >= 1, 'kill drops loot');
  assert.equal(o.state, 'dead');
  assert.equal(O.damageOrc(o, 100, rng), null, 'no double loot');
});

test('hunter: NO local HP — damage/death/revive ride the universal pool', () => {
  __resetVitalsMemory();
  const h = O.createHunter();
  assert.equal(h.hp, undefined, 'no localized hp field');
  assert.equal(h.maxHp, undefined, 'no localized maxHp field');
  const full = vitalsNow();
  assert.equal(O.hurtHunter(h, 40), false);
  assert.equal(vitalsNow().hp, full.hp - 40);
  assert.equal(O.hurtHunter(h, 9999), true);
  assert.equal(h.alive, false);
  assert.equal(vitalsNow().hp, 0);
  O.reviveHunter(h);
  assert.equal(h.alive, true);
  assert.equal(vitalsNow().hp, vitalsNow().maxHp);
});

test('orc wind-up: warning first, same hit after, dodgeable by stepping out', () => {
  const o = orcAt('warrior', 0, 0);
  o.state = 'chase';
  const player = { x: 0, z: 1.5, alive: true }; // inside swing range
  const first = O.stepOrc(o, 0.1, player, rng, flatLos);
  assert.ok(first.some((e) => e.type === 'windup'), 'wind-up event first');
  assert.equal(first.filter((e) => e.type === 'hitPlayer').length, 0, 'no hit during wind-up');
  const ox = o.x, oz = o.z;
  let hit = null;
  for (let i = 0; i < 10 && !hit; i++) {
    const evs = O.stepOrc(o, 0.1, player, rng, flatLos);
    hit = evs.find((e) => e.type === 'hitPlayer') || null;
    assert.equal(o.x, ox, 'planted while winding up');
    assert.equal(o.z, oz, 'planted while winding up');
  }
  assert.ok(hit, 'hit lands after the wind-up');
  assert.equal(hit.dmg, 8, 'warrior damage unchanged');
  assert.ok(o.swingT > 0, 'cooldown spent on the landed blow');

  // Stepping out of range mid-wind-up cancels the blow entirely.
  const o2 = orcAt('warrior', 0, 0);
  o2.state = 'chase';
  O.stepOrc(o2, 0.1, { x: 0, z: 1.5, alive: true }, rng, flatLos);
  assert.ok(o2.windupT > 0, 'winding up');
  let cancelledHit = false;
  for (let i = 0; i < 10; i++) {
    const evs = O.stepOrc(o2, 0.1, { x: 0, z: 50, alive: true }, rng, flatLos);
    if (evs.some((e) => e.type === 'hitPlayer')) cancelledHit = true;
  }
  assert.equal(cancelledHit, false, 'no hit after dodging out');
  assert.equal(o2.windupT, 0, 'wind-up cleared');
});

/* ── Crossbow orcs (Merlin, Nov 30: "some of the orcs should
 * have crossbows") — ~1 in 3 warriors fight at range: hold the
 * band, aim with a visible telegraph, shoot a dodgeable bolt.
 * Balance numbers are PROVISIONAL (orcs.js CROSSBOW) — pinned
 * here and there, nowhere else. ── */

function crossbowAt(x, z) {
  const o = O.createOrc({ x, z, kind: 'warrior', variant: 'crossbow', id: 2 }, 0);
  o.state = 'chase';
  return o;
}

test('crossbow orcs: ~1 in 3 warriors carry one, captains never do', () => {
  const cfg = { camps: 20, campSize: [4, 4], rovers: 20, captainChance: 0.3 };
  const recs = O.spawnField(777, cfg, () => true);
  const warriors = recs.filter((r) => r.kind === 'warrior');
  const bows = warriors.filter((r) => r.variant === 'crossbow');
  assert.ok(warriors.length > 50, 'enough warriors to measure');
  const share = bows.length / warriors.length;
  assert.ok(share > 0.25 && share < 0.42, `share ${share} near 1/3`);
  assert.ok(recs.filter((r) => r.kind === 'captain').every((r) => r.variant !== 'crossbow'), 'captains stay melee');
  // deterministic: same seed, same variants
  assert.deepEqual(recs, O.spawnField(777, cfg, () => true));
});

test('crossbow orcs hold the band: close when far, back away when close, plant inside', () => {
  const player = { x: 0, z: 0, alive: true };
  const far = crossbowAt(0, 30);
  O.stepOrc(far, 1, player, rng, flatLos);
  assert.ok(Math.hypot(far.x, far.z) < 30, 'closes from beyond the band');
  assert.ok(Math.hypot(far.x, far.z) >= O.CROSSBOW.holdMaxM - 0.01, 'stops at the band edge');
  const near = crossbowAt(0, 5);
  O.stepOrc(near, 1, player, rng, flatLos);
  assert.ok(Math.hypot(near.x, near.z) > 5, 'backs away from inside the band');
  const mid = crossbowAt(0, 15);
  const mx = mid.x, mz = mid.z;
  O.stepOrc(mid, 0.1, player, rng, flatLos);
  assert.equal(mid.x, mx, 'planted in the band');
  assert.equal(mid.z, mz, 'planted in the band');
  // a melee orc at the same spot keeps closing
  const melee = orcAt('warrior', 0, 15);
  melee.state = 'chase';
  O.stepOrc(melee, 0.1, player, rng, flatLos);
  assert.ok(Math.hypot(melee.x, melee.z) < 15, 'melee still closes');
});

test('crossbow orcs telegraph then shoot: aiming opens, the bolt follows, cooldown holds', () => {
  const player = { x: 0, z: 0, alive: true };
  const o = crossbowAt(0, 15);
  const first = O.stepOrc(o, 0.1, player, rng, flatLos);
  assert.ok(first.some((e) => e.type === 'aiming'), 'aiming event opens the telegraph');
  assert.ok(o.aimT > 0, 'aiming');
  const shots = [];
  let t = 0.1;
  for (let i = 0; i < 50; i++) { // 5 s in the band
    const evs = O.stepOrc(o, 0.1, player, rng, flatLos);
    for (const e of evs) {
      if (e.type === 'shootBolt') {
        shots.push(t);
        assert.equal(e.dmg, O.CROSSBOW.boltDmg, 'bolt damage is the pinned number');
      }
    }
    t += 0.1;
  }
  assert.equal(shots.length, 2, `two shots in 5 s (got ${shots.length})`);
  assert.ok(shots[0] > 0.8 && shots[0] < 1.1, `first shot after the ${O.CROSSBOW.aimS} s aim (got ${shots[0].toFixed(1)})`);
  assert.ok(shots[1] - shots[0] > 3.3 && shots[1] - shots[0] < 3.7, 'cooldown + aim between shots');
});

test('crossbow aim cancels when the player leaves the band', () => {
  const o = crossbowAt(0, 15);
  O.stepOrc(o, 0.1, { x: 0, z: 0, alive: true }, rng, flatLos);
  assert.ok(o.aimT > 0, 'aiming');
  let fired = false;
  for (let i = 0; i < 10; i++) {
    const evs = O.stepOrc(o, 0.1, { x: 0, z: 50, alive: true }, rng, flatLos);
    if (evs.some((e) => e.type === 'shootBolt')) fired = true;
  }
  assert.equal(fired, false, 'no shot after dodging out');
  assert.equal(o.aimT, 0, 'aim cleared');
});

test('createOrc carries the variant; a bare spec stays melee', () => {
  const bow = O.createOrc({ x: 0, z: 0, kind: 'warrior', variant: 'crossbow', id: 5 }, 0);
  assert.equal(bow.variant, 'crossbow');
  assert.equal(bow.aimT, 0);
  assert.equal(bow.shootT, 0);
  const plain = O.createOrc({ x: 0, z: 0, kind: 'warrior', id: 6 }, 0);
  assert.equal(plain.variant, 'melee');
});

/* ── Drop table (Merlin, Nov 30): trophy collections for the
 * Shire market, one per warrior kill on top of the existing
 * roll — the existing branches keep their probabilities. ── */

test('drop table: exactly one trophy per warrior kill', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const loot = O.rollLoot('warrior', O.mulberry32(seed));
    const trophies = loot.filter((l) => ['orc-hide', 'orc-tooth', 'orc-bone'].includes(l.id));
    assert.equal(trophies.length, 1, `seed ${seed}: exactly one trophy in ${JSON.stringify(loot)}`);
    const t = trophies[0];
    if (t.id === 'orc-hide') assert.equal(t.qty, 1, 'hide x1');
    if (t.id === 'orc-tooth') assert.equal(t.qty, 2, 'tooth x2');
    if (t.id === 'orc-bone') assert.equal(t.qty, 1, 'bone x1');
  }
});

test('drop table: captains always leave hides, teeth about half the time', () => {
  let teeth = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const loot = O.rollLoot('captain', O.mulberry32(seed));
    const hides = loot.find((l) => l.id === 'orc-hide');
    assert.ok(hides && hides.qty === 2, `seed ${seed}: captain leaves 2 hides`);
    if (loot.some((l) => l.id === 'orc-tooth')) teeth++;
  }
  assert.ok(teeth > 70 && teeth < 130, `captain teeth ~50% (got ${teeth}/200)`);
});
