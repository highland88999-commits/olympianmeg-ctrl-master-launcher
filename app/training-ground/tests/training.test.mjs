// Headless tests for app/training-ground/training.js — the
// practice math: five regenerating dummies, the soft practice
// striker, the sentry's detection ring, and the two saves
// (Second Wind, Stoneward). Nothing here grants a power.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const T = await import('../training.js');

test('five dummies in a row, 100 HP each, full', () => {
  const d = T.createDummies();
  assert.equal(d.length, T.TRAINING_DUMMY_COUNT);
  assert.equal(T.TRAINING_DUMMY_COUNT, 5);
  assert.deepEqual(d.map((x) => x.x), [-8, -4, 0, 4, 8]);
  assert.ok(d.every((x) => x.z === -12 && x.hp === 100 && x.maxHp === 100));
  assert.equal(new Set(d.map((x) => x.id)).size, 5);
});

test('a strike lands its number and the dummy shows it', () => {
  let d = T.createDummies();
  const res = T.hitDummy(d, 'dummy-3', 51, 1000);
  assert.equal(res.dealt, 51);
  assert.equal(res.text, '-51');
  assert.equal(res.dummies.find((x) => x.id === 'dummy-3').hp, 49);
  assert.equal(res.dummies.find((x) => x.id === 'dummy-1').hp, 100, 'the others are untouched');
  /* a killing blow floors at 0, never below */
  const kill = T.hitDummy(res.dummies, 'dummy-3', 99, 2000);
  assert.equal(kill.dummies.find((x) => x.id === 'dummy-3').hp, 0);
  assert.equal(kill.dealt, 99, 'the number is the strike, not the remainder');
});

test('a quiet dummy regenerates; a freshly hit one does not', () => {
  let d = T.createDummies();
  d = T.hitDummy(d, 'dummy-2', 40, 1000).dummies;
  /* 1 s after the hit: still quiet */
  let stepped = T.stepDummies(d, 2000, 1);
  assert.equal(stepped.find((x) => x.id === 'dummy-2').hp, 60, 'no regen inside the delay');
  /* 4 s after the hit: 10 HP/s */
  stepped = T.stepDummies(d, 5000, 1);
  assert.equal(stepped.find((x) => x.id === 'dummy-2').hp, 70);
  /* regen caps at full */
  stepped = T.stepDummies(stepped, 9000, 5);
  assert.equal(stepped.find((x) => x.id === 'dummy-2').hp, 100);
});

test('the nearest dummy in strike range, or none', () => {
  const d = T.createDummies();
  assert.equal(T.nearestDummyInRange(d, 0, -10).id, 'dummy-3', 'dead ahead');
  assert.equal(T.nearestDummyInRange(d, -7.5, -12).id, 'dummy-1', 'beside the first');
  assert.equal(T.nearestDummyInRange(d, 0, 0), null, 'too far from every dummy');
  assert.equal(T.nearestDummyInRange(d, 0, -8).id, 'dummy-3', 'exactly 4 m out is still in reach');
  assert.equal(T.nearestDummyInRange(d, 0, -7), null, '5 m out is out of reach');
});

test('the striker: soft, 2 s apart, only while you stand near it', () => {
  let s = T.createStriker();
  assert.equal(s.active, false);
  let r = T.strikerShouldHit(s, 1000, true);
  assert.equal(r.hit, false, 'off means no swing');
  s = { ...s, active: true };
  r = T.strikerShouldHit(s, 1000, true);
  assert.equal(r.hit, false, 'the first swing waits for its interval');
  r = T.strikerShouldHit(r.striker, 3000, true);
  assert.equal(r.hit, true, '2 s later it swings');
  r = T.strikerShouldHit(r.striker, 4000, true);
  assert.equal(r.hit, false, 'not again inside the interval');
  r = T.strikerShouldHit(r.striker, 5000, false);
  assert.equal(r.hit, false, 'stepping away stops it');
  /* Foresight stretches the wind-up: 2 s × 1.33 */
  const slow = T.strikerShouldHit({ active: true, lastHitMs: 0 }, 2600, true, T.TRAINING_STRIKER_INTERVAL_MS * 1.33);
  assert.equal(slow.hit, false, 'still winding up at 2.6 s');
  const slow2 = T.strikerShouldHit({ active: true, lastHitMs: 0 }, 2700, true, T.TRAINING_STRIKER_INTERVAL_MS * 1.33);
  assert.equal(slow2.hit, true, 'swings at 2.7 s');
  assert.equal(T.TRAINING_STRIKER_DMG, 10, 'soft hits');
  assert.equal(T.TRAINING_STRIKER_RANGE_M, 6);
});

test('the sentry: Shadowstep halves its ring, invisibility erases it', () => {
  assert.equal(T.sentryDetectionRadius({}), 12, 'base');
  assert.equal(T.sentryDetectionRadius({ shadowstep: true }), 6, 'halved');
  assert.equal(T.sentryDetectionRadius({ invisible: true }), null, 'never seen');
  assert.equal(T.sentryDetectionRadius({ shadowstep: true, invisible: true }), null, 'unseen wins');
  assert.equal(T.sentrySeesPlayer(5, 12), true);
  assert.equal(T.sentrySeesPlayer(12, 12), false, 'on the ring is not seen');
  assert.equal(T.sentrySeesPlayer(5, 6), true);
  assert.equal(T.sentrySeesPlayer(7, 6), false);
  assert.equal(T.sentrySeesPlayer(0, null), false, 'unseen at any distance');
});

test('Second Wind: once per visit, a killing blow leaves 1 HP', () => {
  assert.deepEqual(T.secondWindSave(30, 40, false), { hp: 1, saved: true });
  assert.deepEqual(T.secondWindSave(30, 10, false), { hp: 20, saved: false }, 'a non-killing blow is ordinary');
  assert.deepEqual(T.secondWindSave(30, 40, true), { hp: 0, saved: false }, 'spent means spent');
  assert.deepEqual(T.secondWindSave(1, 10, false), { hp: 1, saved: true }, 'even at 1 HP it holds');
});

test('Stoneward: once every 20 s, a blow is turned aside', () => {
  assert.deepEqual(T.stonewardBlock(1000, null), { blocked: true, lastBlockMs: 1000 }, 'never spent: ready');
  assert.deepEqual(T.stonewardBlock(10000, 1000), { blocked: false, lastBlockMs: 1000 }, '9 s later: not ready');
  assert.deepEqual(T.stonewardBlock(21000, 1000), { blocked: true, lastBlockMs: 21000 }, '20 s later: ready again');
});

test('the practice props sit where the senses can read them', () => {
  assert.deepEqual([T.TRAINING_PRACTICE_CHEST.x, T.TRAINING_PRACTICE_CHEST.z], [10, -8]);
  assert.deepEqual([T.TRAINING_DRAGON_ECHO.x, T.TRAINING_DRAGON_ECHO.z], [-10, -8]);
});
