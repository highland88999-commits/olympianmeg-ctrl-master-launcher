import test from 'node:test';
import assert from 'node:assert/strict';
import { forwardVector, rightVector, steerYaw, stepVelocity, stickTargets, isWallHitName, WALK_SPEED, BIKE_MAX_SPEED } from '../lib/skyscraper/movement.js';

test('joystick up is forward, right is right (yaw 0)', () => {
  assert.equal(forwardVector(0).x, 0); assert.equal(forwardVector(0).z, -1);
  assert.deepEqual(rightVector(0), { x: 1, z: 0 });
  const t = stickTargets({ x: 0, y: 1 }, false);
  assert.equal(t.z, WALK_SPEED); assert.equal(t.x, 0);
  const r = stickTargets({ x: 1, y: 0 }, false);
  assert.equal(r.x, WALK_SPEED); assert.equal(r.z, 0);
  const back = stickTargets({ x: 0, y: -1 }, false);
  assert.equal(back.z, -WALK_SPEED);
});
test('forward stays true after turning right', () => {
  const yaw = steerYaw(0, 1, 0.5); // stick right
  assert.ok(yaw < 0);
  const f = forwardVector(yaw);
  assert.ok(f.x > 0, 'forward gains +X turning right');
  assert.ok(f.z < 0);
  const yawL = steerYaw(0, -1, 0.5);
  assert.ok(forwardVector(yawL).x < 0, 'stick left turns left');
});
test('bike full stick forward is max speed, reverse slower', () => {
  assert.equal(stickTargets({ x: 0, y: 1 }, true).z, BIKE_MAX_SPEED);
  assert.ok(Math.abs(stickTargets({ x: 0, y: -1 }, true).z) < BIKE_MAX_SPEED);
  assert.equal(stickTargets({ x: 0.02, y: 0.02 }, true).z, 0);
});
test('velocity steps are dt-based, not frame-based', () => {
  const one = stepVelocity(0, 30, 22, 1 / 60);
  const two = stepVelocity(stepVelocity(0, 30, 22, 1 / 120), 30, 22, 1 / 120);
  assert.ok(Math.abs(one - two) < 1e-9);
  assert.equal(stepVelocity(29.9, 30, 22, 1), 30);
});
test('wall ray ignores portals, drive floors, sparkles', () => {
  assert.equal(isWallHitName('PORTAL_Respawn'), false);
  assert.equal(isWallHitName('DRIVE_Tunnel'), false);
  assert.equal(isWallHitName(''), true);
  assert.equal(isWallHitName('TowerWall'), true);
});
