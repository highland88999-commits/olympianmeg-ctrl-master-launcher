// tests/hub-angle-view.test.mjs — hub angle-view function (Merlin, Dec 8, 2026).
//
// The dedicated angle-view orb is a TOGGLE: first tap flies the user
// out along the angled axis (outward from the hub centre, near the
// system's plane) at 1.5x normal speed, far enough that the whole
// system fits in view — framed like a plate held in front of the
// user (elevation 15°), in front of them out and back, never
// underneath; second tap flies them back to the exact pose they were
// in, eased. Without it, backward motion stays purely horizontal.
// The FLIGHT AXIS switch keeps working exactly as today — its mapping
// is asserted unchanged here.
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
  angleViewForward,
  angleViewHomeTarget,
  angleViewEaseFactor,
  angleViewToggleLeg,
  angleViewHasInput,
  hubHomeTarget,
} from '../lib/hub-angle-view.js';
import { HUB_LANDING_POS, HUB_LANDING_LOOKAT, HUB_LANDING_FOV } from '../lib/hub-landing-spot.js';
import { flightAxisMove, bikeAxisInput } from '../lib/flight-axis.js';

const close = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('outward direction points away from the hub centre through the camera', () => {
  const dir = angleViewOutwardDir({ cameraPos: { x: 100, z: -80 } });
  assert.ok(close(dir.x, 1) && close(dir.z, 0));
  const back = angleViewOutwardDir({ cameraPos: { x: -50, z: -80 } });
  assert.ok(close(back.x, -1) && close(back.z, 0));
  // Degenerate (camera at the centre): falls back to facing, then -Z.
  // Facing is the three.js camera forward (-sin yaw, 0, -cos yaw):
  // yaw PI/2 faces -X.
  const byYaw = angleViewOutwardDir({ cameraPos: { x: 0, z: -80 }, yaw: Math.PI / 2 });
  assert.ok(close(byYaw.x, -1) && close(byYaw.z, 0));
  const byYawEast = angleViewOutwardDir({ cameraPos: { x: 0, z: -80 }, yaw: -Math.PI / 2 });
  assert.ok(close(byYawEast.x, 1) && close(byYawEast.z, 0));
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
  const from = [0, 1700, -80 + 2300];
  const lookAt = [0, 35, -80];
  const { yaw, pitch } = angleViewYawPitch({ from, lookAt });
  // Yaw 0: the camera is +Z of the centre, looking back (-Z) — this is
  // what THREE.PerspectiveCamera.lookAt returns for the same pose.
  // (The first build asserted PI here — the yaw for the OPPOSITE
  // direction, which flew the camera to the right spot facing away
  // from the system into black space.)
  assert.ok(close(yaw, 0, 1e-9));
  assert.ok(pitch < 0); // looking down at the centre
  assert.ok(pitch >= -Math.PI / 2 + 0.1 && pitch <= Math.PI / 2 - 0.1);
  // The helper's forward matches the true direction to the centre.
  const fwd = angleViewForward({ yaw, pitch });
  const dx = lookAt[0] - from[0], dy = lookAt[1] - from[1], dz = lookAt[2] - from[2];
  const len = Math.hypot(dx, dy, dz);
  const dot = fwd.x * (dx / len) + fwd.y * (dy / len) + fwd.z * (dz / len);
  assert.ok(close(dot, 1, 1e-9), `forward dot ${dot} != 1`);
});

test('forward and yaw/pitch round-trip: the camera faces where the helper says', () => {
  const cases = [
    { from: [1000, 500, 2000], lookAt: [0, 35, -80] },
    { from: [-2000, 100, -3000], lookAt: [0, 35, -80] },
    { from: [0, 35, -80 + 500], lookAt: [0, 35, -80] },
    { from: [300, 900, 1200], lookAt: [-500, 100, 800] },
  ];
  for (const { from, lookAt } of cases) {
    const { yaw, pitch } = angleViewYawPitch({ from, lookAt });
    const fwd = angleViewForward({ yaw, pitch });
    const d = [lookAt[0] - from[0], lookAt[1] - from[1], lookAt[2] - from[2]];
    const len = Math.hypot(...d);
    const dot = fwd.x * (d[0] / len) + fwd.y * (d[1] / len) + fwd.z * (d[2] / len);
    assert.ok(close(dot, 1, 1e-9), `dot ${dot} for from ${from}`);
  }
});

test('plate framing: elevation is 15 degrees — in front, not underneath', () => {
  assert.equal(ANGLE_VIEW_ELEVATION_DEG, 15);
  const target = angleViewTarget({ cameraPos: { x: 500, z: -80 } });
  const horizontal = Math.hypot(target.position[0] - ANGLE_VIEW_CENTER.x, target.position[2] - ANGLE_VIEW_CENTER.z);
  const height = target.position[1] - ANGLE_VIEW_CENTER.y;
  // The camera sits near the plane: height is ~26% of the distance
  // (sin 15°), not ~57% (sin 35° — the old elevation, which put the
  // system below the user).
  assert.ok(close(height / target.distance, Math.sin((15 * Math.PI) / 180), 0.01));
  assert.ok(height < 800, `height ${height} — camera too high above the plane`);
  assert.ok(horizontal > 2700, `horizontal ${horizontal} — camera not far enough out to frame`);
});

test('home target lands exactly on the saved pose, looking along the home forward', () => {
  const home = { position: [100, 200, 300], yaw: 0.5, pitch: -0.2, zoom: 55 };
  const target = angleViewHomeTarget(home);
  assert.deepEqual(target.position, [100, 200, 300]);
  assert.equal(target.zoom, 55);
  // lookAt is 100 units ahead along the home forward.
  const fwd = angleViewForward({ yaw: 0.5, pitch: -0.2 });
  assert.ok(close(target.lookAt[0], 100 + fwd.x * 100));
  assert.ok(close(target.lookAt[1], 200 + fwd.y * 100));
  assert.ok(close(target.lookAt[2], 300 + fwd.z * 100));
  assert.equal(angleViewHomeTarget(null), null);
});

test('return ease: half speed at both ends, full speed mid-flight', () => {
  assert.ok(close(angleViewEaseFactor(0), 0.5));
  assert.ok(close(angleViewEaseFactor(1), 0.5));
  assert.ok(close(angleViewEaseFactor(0.5), 1));
  assert.ok(close(angleViewEaseFactor(0.25), 0.5 + 0.5 * Math.sin(Math.PI * 0.25)));
  for (const p of [0, 0.1, 0.5, 0.9, 1]) {
    const f = angleViewEaseFactor(p);
    assert.ok(f >= 0.5 && f <= 1, `ease ${f} out of [0.5, 1] at ${p}`);
  }
});

test('toggle legs: home -> out, view/out-flight -> back, back-flight -> out again', () => {
  assert.equal(angleViewToggleLeg({}), 'out-fresh');
  assert.equal(angleViewToggleLeg({ viewing: true, home: {} }), 'back');
  assert.equal(angleViewToggleLeg({ active: true, returning: false, home: {} }), 'back');
  assert.equal(angleViewToggleLeg({ active: true, returning: true, outTarget: {} }), 'out-resume');
  assert.equal(angleViewToggleLeg({ active: true, returning: true }), 'out-fresh'); // no saved view: fresh out
  assert.equal(angleViewToggleLeg({ viewing: true }), 'out-fresh'); // no home saved: cannot go back, fly out fresh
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

test('hubHomeTarget is the initial spawn pose — landing spot, look, fov', () => {
  const t = hubHomeTarget();
  // The spawn pose is the hub landing spot, single source in
  // lib/hub-landing-spot.js — the test follows it, never re-types it.
  assert.deepEqual(t.position, HUB_LANDING_POS);
  assert.deepEqual(t.lookAt, HUB_LANDING_LOOKAT);
  assert.equal(t.zoom, HUB_LANDING_FOV);
  assert.equal(t.zoom, 52, 'landing fov is the repo default 52');
  // Yaw/pitch match the landing look direction exactly.
  const yp = angleViewYawPitch({ from: HUB_LANDING_POS, lookAt: HUB_LANDING_LOOKAT });
  assert.ok(close(t.yaw, yp.yaw) && close(t.pitch, yp.pitch));
  // A fresh copy each call — mutating the result never moves the spawn.
  t.position[0] = 999;
  t.lookAt[1] = 999;
  assert.deepEqual(hubHomeTarget().position, HUB_LANDING_POS);
  assert.deepEqual(hubHomeTarget().lookAt, HUB_LANDING_LOOKAT);
});
