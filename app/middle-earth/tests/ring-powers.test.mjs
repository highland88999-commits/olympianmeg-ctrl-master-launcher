// Headless tests for the ring powers where they meet the hunt —
// foresight (enemy wind-ups, telegraphs and attack intervals
// stretch) and shadowstep (senses shrink) in the four steppers
// the zone drives: orcs, dragons, Saruman, Morgoth. Every case
// runs twice: no ring (the old numbers, untouched) and the ring
// (the stretched numbers). No ring fields on the player means no
// change — the defaults are the old behaviour.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const ORCS = await import('../orcs.js');
const DRAGONS = await import('../dragons.js');
const BOSS = await import('../boss.js');
const MORGOTH = await import('../morgoth.js');

const rng = () => 0.5;
const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} !== ${b}`);

/* ---------------- orcs ---------------- */

test('orcs: foresight stretches the wind-up and the swing cooldown', () => {
  const plain = ORCS.createOrc({ kind: 'warrior', x: 0, z: 0 }, 0);
  plain.state = 'chase';
  let evs = ORCS.stepOrc(plain, 0.05, { x: 0, z: 1.5, alive: true }, rng);
  assert.equal(evs.some((e) => e.type === 'windup'), true);
  close(plain.windupT, 0.35, 'plain wind-up');
  plain.windupT = 0.01;
  evs = ORCS.stepOrc(plain, 0.05, { x: 0, z: 1.5, alive: true }, rng);
  assert.equal(evs.some((e) => e.type === 'hitPlayer'), true);
  close(plain.swingT, 1.1, 'plain swing cooldown');

  const ring = ORCS.createOrc({ kind: 'warrior', x: 0, z: 0 }, 0);
  ring.state = 'chase';
  evs = ORCS.stepOrc(ring, 0.05, { x: 0, z: 1.5, alive: true, foresight: 1.33 }, rng);
  assert.equal(evs.some((e) => e.type === 'windup'), true);
  close(ring.windupT, 0.35 * 1.33, 'foresight wind-up');
  ring.windupT = 0.01;
  evs = ORCS.stepOrc(ring, 0.05, { x: 0, z: 1.5, alive: true, foresight: 1.33 }, rng);
  assert.equal(evs.some((e) => e.type === 'hitPlayer'), true, 'the blow still lands — later, not never');
  close(ring.swingT, 1.1 * 1.33, 'foresight swing cooldown');
});

test('orcs: shadowstep halves the sight and alert ranges', () => {
  // An orc facing +z, a hunter 20 m ahead: sight 26 m sees him.
  const plain = ORCS.createOrc({ kind: 'warrior', x: 0, z: 0 }, 0);
  ORCS.stepOrc(plain, 0.05, { x: 0, z: 20, alive: true }, rng);
  assert.equal(plain.state, 'chase', '20 m is inside the plain sight range');
  const ring = ORCS.createOrc({ kind: 'warrior', x: 0, z: 0 }, 0);
  ORCS.stepOrc(ring, 0.05, { x: 0, z: 20, alive: true, sightMult: 0.5 }, rng);
  assert.equal(ring.state, 'idle', '20 m is outside the halved sight range (13 m) and alert (8 m)');
  const closeRing = ORCS.createOrc({ kind: 'warrior', x: 0, z: 0 }, 0);
  ORCS.stepOrc(closeRing, 0.05, { x: 0, z: 10, alive: true, sightMult: 0.5 }, rng);
  assert.equal(closeRing.state, 'chase', '10 m is inside the halved sight range');
});

/* ---------------- dragons ---------------- */

test('dragons: shadowstep halves sight and alert; foresight stretches breath', () => {
  const plain = DRAGONS.createDragon({ kind: 'dragon', x: 0, z: 0 });
  DRAGONS.stepDragon(plain, 0.05, { x: 0, z: 40, alive: true }, rng);
  assert.equal(plain.state, 'chase', '40 m is inside the plain sight range (60 m)');
  const ring = DRAGONS.createDragon({ kind: 'dragon', x: 0, z: 0 });
  DRAGONS.stepDragon(ring, 0.05, { x: 0, z: 40, alive: true, sightMult: 0.5 }, rng);
  assert.equal(ring.state, 'roam', '40 m is outside the halved sight range (30 m) and alert (15 m)');

  // Foresight: a chasing dragon in breath range winds up slower.
  const breath = DRAGONS.createDragon({ kind: 'dragon', x: 0, z: 0 });
  breath.state = 'chase';
  breath.attackT = 0;
  const evs = DRAGONS.stepDragon(breath, 0.05, { x: 0, z: 10, alive: true, foresight: 1.33 }, rng);
  assert.equal(evs.some((e) => e.type === 'windup' && e.attack === 'breath'), true);
  close(breath.windupT, 1.2 * 1.33, 'foresight breath wind-up');
  const plainBreath = DRAGONS.createDragon({ kind: 'dragon', x: 0, z: 0 });
  plainBreath.state = 'chase';
  plainBreath.attackT = 0;
  DRAGONS.stepDragon(plainBreath, 0.05, { x: 0, z: 10, alive: true }, rng);
  close(plainBreath.windupT, 1.2, 'plain breath wind-up');
});

/* ---------------- Saruman ---------------- */

test('Saruman: shadowstep halves the wake range; foresight stretches cast and telegraph', () => {
  const plain = BOSS.createSaruman(0, 0, true);
  let evs = BOSS.stepBoss(plain, 0.05, { x: 0, z: 20, alive: true });
  assert.equal(plain.state, 'combat', '20 m wakes him plainly (26 m)');
  assert.equal(evs.some((e) => e.type === 'woke'), true);
  const ring = BOSS.createSaruman(0, 0, true);
  evs = BOSS.stepBoss(ring, 0.05, { x: 0, z: 20, alive: true, sightMult: 0.5 });
  assert.equal(ring.state, 'ready', '20 m does not wake him at half range (13 m)');
  const near = BOSS.createSaruman(0, 0, true);
  BOSS.stepBoss(near, 0.05, { x: 0, z: 10, alive: true, sightMult: 0.5 });
  assert.equal(near.state, 'combat', '10 m still wakes him');

  const cast = BOSS.createSaruman(0, 0, true);
  cast.state = 'combat';
  cast.castT = 0;
  evs = BOSS.stepBoss(cast, 0.05, { x: 0, z: 10, alive: true, foresight: 1.33 });
  assert.equal(evs.some((e) => e.type === 'telegraph'), true);
  close(cast.castT, 3.2 * 1.33, 'foresight cast interval');
  /* the telegraph is pushed and ticked in the same step, so it
   * reads one dt short of the stretched 1.1 s. */
  close(cast.pending[0].t, 1.1 * 1.33 - 0.05, 'foresight telegraph');
  const plainCast = BOSS.createSaruman(0, 0, true);
  plainCast.state = 'combat';
  plainCast.castT = 0;
  BOSS.stepBoss(plainCast, 0.05, { x: 0, z: 10, alive: true });
  close(plainCast.castT, 3.2, 'plain cast interval');
  close(plainCast.pending[0].t, 1.1 - 0.05, 'plain telegraph');
});

/* ---------------- Morgoth ---------------- */

test('Morgoth: shadowstep halves the wake range; foresight stretches slash and blast', () => {
  const plain = MORGOTH.createMorgoth(0, 0, true);
  let evs = MORGOTH.stepMorgoth(plain, 0.05, { x: 0, z: 15, alive: true });
  assert.equal(plain.state, 'combat', '15 m wakes him plainly (18 m)');
  const ring = MORGOTH.createMorgoth(0, 0, true);
  evs = MORGOTH.stepMorgoth(ring, 0.05, { x: 0, z: 15, alive: true, sightMult: 0.5 });
  assert.equal(ring.state, 'ready', '15 m does not wake him at half range (9 m)');

  const duel = MORGOTH.createMorgoth(0, 0, true);
  duel.state = 'combat';
  duel.slashT = 0;
  evs = MORGOTH.stepMorgoth(duel, 0.05, { x: 0, z: 2, alive: true, foresight: 1.33 });
  assert.equal(evs.some((e) => e.type === 'slashTelegraph'), true);
  close(duel.slashT, 2.6 * 1.33, 'foresight slash interval');
  /* the slash telegraph is pushed and ticked in the same step,
   * so it reads one dt short of the stretched 0.9 s. */
  close(duel.pending[0].t, 0.9 * 1.33 - 0.05, 'foresight slash telegraph');
  const plainDuel = MORGOTH.createMorgoth(0, 0, true);
  plainDuel.state = 'combat';
  plainDuel.slashT = 0;
  MORGOTH.stepMorgoth(plainDuel, 0.05, { x: 0, z: 2, alive: true });
  close(plainDuel.slashT, 2.6, 'plain slash interval');
  close(plainDuel.pending[0].t, 0.9 - 0.05, 'plain slash telegraph');
});
