// Headless tests for app/middle-earth/training-portal.js —
// the summoned training portal seats flush on the nearest
// surface ahead: in a wall, flat on the ground, or standing on
// the ground plane when nothing is near.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const T = await import('../training-portal.js');

test('a wall ahead: the portal stands in the wall, a hair proud', () => {
  const seat = T.seatTrainingPortal(
    { point: { x: 10, y: 1.6, z: 5 }, normal: { x: 0, y: 0, z: -1 } },
    { x: 10, z: 0, yaw: 0, groundY: 0 },
  );
  assert.equal(seat.mode, 'wall');
  assert.equal(seat.rotX, 0, 'vertical');
  /* 0.06 m proud of the face — no z-fighting, no visible gap */
  assert.ok(Math.abs(seat.position.x - 10) < 1e-9);
  assert.ok(Math.abs(seat.position.z - (5 - T.TRAINING_PORTAL_FLUSH_M)) < 1e-9);
  /* facing out of the wall, back at the user (normal -z → rotY π) */
  assert.ok(Math.abs(seat.rotY - Math.PI) < 1e-9);
});

test('open ground ahead: the portal lies flat on the ground plane', () => {
  const seat = T.seatTrainingPortal(
    { point: { x: 3, y: 0.2, z: -8 }, normal: { x: 0, y: 1, z: 0 } },
    { x: 3, z: -4, yaw: 0, groundY: 0 },
  );
  assert.equal(seat.mode, 'ground');
  assert.ok(Math.abs(seat.rotX + Math.PI / 2) < 1e-9, 'flat');
  assert.ok(Math.abs(seat.position.y - (0.2 + T.TRAINING_PORTAL_FLUSH_M)) < 1e-9, 'a hair above the ground');
  assert.deepEqual([seat.position.x, seat.position.z], [3, -8]);
});

test('no surface near: the fallback stands it on the ground beneath the user', () => {
  /* facing east (-π/2): forward is +x */
  const seat = T.seatTrainingPortal(null, { x: 0, z: 0, yaw: -Math.PI / 2, groundY: 2 });
  assert.equal(seat.mode, 'fallback');
  assert.equal(seat.rotX, 0, 'standing, not flat');
  assert.ok(Math.abs(seat.position.x - T.TRAINING_PORTAL_FALLBACK_DIST_M) < 1e-9, '4 m ahead');
  assert.ok(Math.abs(seat.position.y - 2) < 1e-9, 'on the ground plane');
  assert.ok(Math.abs(seat.position.z - 0) < 1e-9);
  /* facing north (yaw 0): forward is -z */
  const north = T.seatTrainingPortal(null, { x: 5, z: 5, yaw: 0, groundY: 0 });
  assert.ok(Math.abs(north.position.x - 5) < 1e-9);
  assert.ok(Math.abs(north.position.z - (5 - T.TRAINING_PORTAL_FALLBACK_DIST_M)) < 1e-9);
});

test('walk-through: inside the 2.2 m mouth, not on the rim', () => {
  const portal = { position: { x: 10, y: 0, z: 5 } };
  assert.equal(T.isInsideTrainingPortal({ x: 10, z: 5 }, portal), true, 'dead centre');
  assert.equal(T.isInsideTrainingPortal({ x: 11, z: 6 }, portal), true, 'inside');
  assert.equal(T.isInsideTrainingPortal({ x: 12.3, z: 5 }, portal), false, 'outside the mouth');
  assert.equal(T.isInsideTrainingPortal({ x: 20, z: 5 }, portal), false, 'far away');
  /* exactly on the rim is not yet in (portal at the origin so the
   * 2.2 m reads exactly) */
  assert.equal(T.isInsideTrainingPortal({ x: 2.2, z: 0 }, { position: { x: 0, y: 0, z: 0 } }), false, 'on the rim is not in');
  assert.equal(T.isInsideTrainingPortal(null, portal), false);
  assert.equal(T.isInsideTrainingPortal({ x: 10, z: 5 }, null), false);
  assert.equal(T.TRAINING_PORTAL_TRIGGER_R, 2.2, 'the floor-drop return radius');
  assert.equal(T.TRAINING_PORTAL_RANGE_M, 40, 'the ray reaches 40 m');
});
