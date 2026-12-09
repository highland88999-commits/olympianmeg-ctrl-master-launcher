// tests/hub-angle-view.test.mjs — hub angle-view function (Merlin, Dec 8, 2026).
//
// The dedicated angle-view orb flies the user out along the angled axis
// (outward from the hub centre + up) at 1.5x normal speed, far enough
// that the whole system fits in view; without it, backward motion stays
// purely horizontal. The FLIGHT AXIS switch keeps working exactly as
// today — its mapping is asserted unchanged here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ANGLE_VIEW_CENTER,
  ANGLE_VIEW_SYSTEM_RADIUS,
  ANGLE_VIEW_ELEVATION_DEG,
  ANGLE_VIEW_FOV,
  ANGLE_VIEW_FAR_PLANE,
  ANGLE_VIEW_SPEED_MULT,
  ANGLE_VIEW_BASE_SPEED,
  angleViewOutwardDir,
  angleViewDistance,
  angleViewTarget,
  angleViewStep,
  angleViewYawPitch,
  angleViewHasInput,
} from '../lib/hub-angle-view.js';
import { flightAxisMove, bikeAxisInput } from '../lib/flight-axis.js';

const close = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('outward direction points away from the hub centre through the camera', () => {
  const dir = angleViewOutwardDir({ cameraPos: { x: 100, z: -80 } });
  assert.ok(close(dir.x, 1) && close(dir.z, 0));
  const back = angleViewOutwardDir({ cameraPos: { x: -50, z: -80 } });
  assert.ok(close(back.x, -1) && close(back.z, 0));
  // Degenerate (camera at the centre): falls back to facing, then -Z.
  const byYaw = angleViewOutwardDir({ cameraPos: { x: 0, z: -80 }, yaw: Math.PI / 2 });
  assert.ok(close(byYaw.x, 1) && close(byYaw.z, 0));
  const byDefault = angleViewOutwardDir({ cameraPos: { x: 0, z: -80 } });
  assert.ok(close(byDefault.x, 0) && close(byDefault.z, -1));
});

test('target distance frames the system radius and keeps the far edge inside the far plane', () => {
  const d = angleViewDistance({});
  const halfWidth = d * Math.tan((ANGLE_VIEW_FOV * Math.PI / 180) / 2);
  assert.ok(halfWidth >= ANGLE_VIEW_SYSTEM_RADIUS - 1, `half-width ${halfWidth} < radius ${ANGLE_VIEW_SYSTEM_RADIUS}`);
  assert.ok(d + ANGLE_VIEW_SYSTEM_RADIUS <= ANGLE_VIEW_FAR_PLANE, `far edge ${d + ANGLE_VIEW_SYSTEM_RADIUS} > far plane ${ANGLE_VIEW_FAR_PLANE}`);
});

test('target sits out and above the centre at the elevation, looking at the centre', () => {
  const target = angleViewTarget({ cameraPos: { x: 500, y: 40, z: -80 } });
  assert.deepEqual(target.lookAt, [ANGLE_VIEW_CENTER.x, ANGLE_VIEW_CENTER.y, ANGLE_VIEW_CENTER.z]);
  assert.equal(target.zoom, ANGLE_VIEW_FOV);
  // Outward +X (camera is +X of centre), above the centre plane.
  assert.ok(target.position[0] > ANGLE_VIEW_CENTER.x);
  assert.ok(target.position[1] > ANGLE_VIEW_CENTER.y);
  const horizontal = Math.hypot(target.position[0] - ANGLE_VIEW_CENTER.x, target.position[2] - ANGLE_VIEW_CENTER.z);
  const height = target.position[1] - ANGLE_VIEW_CENTER.y;
  const elev = (Math.atan2(height, horizontal) * 180) / Math.PI;
  assert.ok(close(elev, ANGLE_VIEW_ELEVATION_DEG, 0.5), `elevation ${elev} != ${ANGLE_VIEW_ELEVATION_DEG}`);
  // Straight-line distance matches the computed distance.
  const straight = Math.hypot(horizontal, height);
  assert.ok(close(straight, target.distance, 0.01));
});

test('flight step moves at 1.5x normal speed and never overshoots', () => {
  const speed = ANGLE_VIEW_BASE_SPEED * ANGLE_VIEW_SPEED_MULT;
  assert.equal(speed, 165);
  const from = [0, 35, -80];
  const to = [0, 35, -80 + 1000];
  const step = angleViewStep({ from, to, delta: 1 });
  assert.ok(close(step.pos[2], -80 + 165, 1e-9));
  assert.equal(step.arrived, false);
  // A step longer than the remaining distance lands exactly on target.
  const last = angleViewStep({ from: [0, 35, 900], to, delta: 10 });
  assert.deepEqual(last.pos, to);
  assert.equal(last.arrived, true);
  // Already there counts as arrived.
  assert.equal(angleViewStep({ from: to, to, delta: 1 }).arrived, true);
});

test('yaw/pitch looks from the camera at the centre, pitch inside the drag-look clamp', () => {
  const { yaw, pitch } = angleViewYawPitch({ from: [0, 1700, -80 + 2300], lookAt: [0, 35, -80] });
  assert.ok(close(yaw, Math.PI, 1e-9)); // camera is +Z of centre, looking back (-Z)
  assert.ok(pitch < 0); // looking down at the centre
  assert.ok(pitch >= -Math.PI / 2 + 0.1 && pitch <= Math.PI / 2 - 0.1);
});

test('any stick/key/look input cancels the flight', () => {
  assert.equal(angleViewHasInput(null), false);
  assert.equal(angleViewHasInput({}), false);
  assert.equal(angleViewHasInput({ moveX: 0, moveY: 0, lookDeltaX: 0, lookDeltaY: 0 }), false);
  assert.equal(angleViewHasInput({ moveY: -1 }), true);
  assert.equal(angleViewHasInput({ moveX: 0.5 }), true);
  assert.equal(angleViewHasInput({ lookDeltaY: 3 }), true);
  assert.equal(angleViewHasInput({ keyW: 1 }), true);
});

// REGRESSION — backward motion without the angle-view function stays
// purely horizontal: in horizontal mode the backward stick drives
// forward (negative) with ZERO climb and zero pitch change. The
// angle-view flight is the only path to the angled wide view.
test('backward stick in horizontal mode stays horizontal (no climb, no angle)', () => {
  const m = flightAxisMove({ moveX: 0, moveY: 1, axis: 'horizontal' });
  assert.equal(m.forward, -1);
  assert.equal(m.strafe, 0);
  assert.equal(m.climb, 0);
});

// The FLIGHT AXIS switch keeps controlling the flight axis exactly as
// today — its mapping is unchanged by the angle-view round.
test('flight axis mapping unchanged: horizontal = forward/back, vertical = climb/descend', () => {
  assert.deepEqual(flightAxisMove({ moveX: 0.5, moveY: -1, axis: 'horizontal' }), { forward: 1, strafe: 0.5, climb: 0 });
  assert.deepEqual(flightAxisMove({ moveX: 0.5, moveY: -1, axis: 'vertical' }), { forward: 0, strafe: 0.5, climb: 1 });
  assert.deepEqual(bikeAxisInput({ keyW: 1, axis: 'horizontal' }), { throttle: 1, steer: 0, vertical: false });
  assert.deepEqual(bikeAxisInput({ keyW: 1, axis: 'vertical' }), { throttle: 1, steer: 0, vertical: true });
});
