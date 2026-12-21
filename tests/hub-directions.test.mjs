// Hub directions true in every state (Merlin Dec 20 2026 night:
// "the directions in the hub are all inverted and that's no bueno").
//
// Root cause: hubNormalStick negated both stick channels. The raw
// convention (app/page.jsx floating stick) is already true —
// moveX + = stick right, moveY + = stick down — and flightAxisMove
// maps it camera-relative, so the flip inverted right/left/up/down
// in free roam, on the orbit-lock-breaking first input, after a
// SPAWN LEVER pull, and in vertical climb. Ship interior and bike
// never had the flip and were true.
//
// This sim composes the exact production mapping HomeScene uses:
//   stick = hubNormalStick(moveX, moveY)
//   moveX = stick.moveX + (keyD - keyA)
//   moveY = stick.moveY + (keyS - keyW)
//   m = flightAxisMove({ moveX, moveY, axis })
//   pos += forward(yaw) * m.forward + right(yaw) * m.strafe
//   pos.y += m.climb
// and asserts screen-true travel at several camera yaws, including
// the spawn yaw (facing hub centre from [30,128,-776], yaw ~ pi).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hubNormalStick, orbitLockBrokenBy, pullSpawnLever,
  hubSpawnEntry, spawnLeverStateLabel,
} from '../lib/hub-spawn-orbit.js';
import { flightAxisMove, bikeAxisInput } from '../lib/flight-axis.js';

// Camera basis exactly as HomeScene builds it: forward (0,0,-1) and
// right (1,0,0) rotated about Y by camera.rotation.y.
function basis(yaw) {
  return {
    fwd: { x: -Math.sin(yaw), z: -Math.cos(yaw) },
    rgt: { x: Math.cos(yaw), z: -Math.sin(yaw) },
  };
}

// One freeroam step, production composition (normal mode).
function freeStep(yaw, { moveX = 0, moveY = 0, keyW = 0, keyS = 0, keyA = 0, keyD = 0, axis = 'horizontal' } = {}) {
  const stick = hubNormalStick(moveX, moveY);
  const mx = stick.moveX + (keyD - keyA);
  const my = stick.moveY + (keyS - keyW);
  const m = flightAxisMove({ moveX: mx, moveY: my, axis });
  const { fwd, rgt } = basis(yaw);
  return {
    x: fwd.x * m.forward + rgt.x * m.strafe,
    z: fwd.z * m.forward + rgt.z * m.strafe,
    y: m.climb,
    fwd, rgt,
  };
}

const YAWS = [0, Math.PI, Math.PI / 2, -Math.PI / 2, -2.1, 0.7];
const EPS = 1e-9;

test('free roam: stick right/left/up/down travel screen-true at every yaw', () => {
  for (const yaw of YAWS) {
    const right = freeStep(yaw, { moveX: 1 });
    assert.ok(Math.abs(right.x - right.rgt.x) < EPS && Math.abs(right.z - right.rgt.z) < EPS,
      `yaw ${yaw} right`);
    const left = freeStep(yaw, { moveX: -1 });
    assert.ok(Math.abs(left.x + left.rgt.x) < EPS && Math.abs(left.z + left.rgt.z) < EPS,
      `yaw ${yaw} left`);
    const up = freeStep(yaw, { moveY: -1 }); // stick up = moveY negative
    assert.ok(Math.abs(up.x - up.fwd.x) < EPS && Math.abs(up.z - up.fwd.z) < EPS,
      `yaw ${yaw} up/forward`);
    const down = freeStep(yaw, { moveY: 1 }); // stick down = backwards
    assert.ok(Math.abs(down.x + down.fwd.x) < EPS && Math.abs(down.z + down.fwd.z) < EPS,
      `yaw ${yaw} down/back`);
    // Diagonal up-right goes forward+right, never mirrored.
    const diag = freeStep(yaw, { moveX: 0.7, moveY: -0.7 });
    const dotF = diag.x * diag.fwd.x + diag.z * diag.fwd.z;
    const dotR = diag.x * diag.rgt.x + diag.z * diag.rgt.z;
    assert.ok(dotF > 0 && dotR > 0, `yaw ${yaw} diagonal`);
  }
});

test('free roam vertical axis: stick up climbs, down descends, right strafes right', () => {
  for (const yaw of YAWS) {
    assert.equal(freeStep(yaw, { moveY: -1, axis: 'vertical' }).y, 1);
    assert.equal(freeStep(yaw, { moveY: 1, axis: 'vertical' }).y, -1);
    const right = freeStep(yaw, { moveX: 1, axis: 'vertical' });
    assert.ok(Math.abs(right.x - right.rgt.x) < EPS && Math.abs(right.z - right.rgt.z) < EPS);
  }
});

test('keys true: W forward, S back, D right, A left', () => {
  for (const yaw of YAWS) {
    const w = freeStep(yaw, { keyW: 1 });
    assert.ok(Math.abs(w.x - w.fwd.x) < EPS && Math.abs(w.z - w.fwd.z) < EPS);
    const d = freeStep(yaw, { keyD: 1 });
    assert.ok(Math.abs(d.x - d.rgt.x) < EPS && Math.abs(d.z - d.rgt.z) < EPS);
    const s = freeStep(yaw, { keyS: 1 });
    assert.ok(Math.abs(s.x + s.fwd.x) < EPS && Math.abs(s.z + s.fwd.z) < EPS);
    const a = freeStep(yaw, { keyA: 1 });
    assert.ok(Math.abs(a.x + a.rgt.x) < EPS && Math.abs(a.z + a.rgt.z) < EPS);
  }
});

test('orbit lock: first input breaks lock and travels the way it was pushed', () => {
  const entry = hubSpawnEntry();
  assert.equal(entry.locked, true);
  // Spawn faces hub centre from -Z: yaw ~ pi. Stick up must carry
  // the camera toward the centre (+Z), stick right screen-right (-X).
  const yaw = Math.PI;
  assert.equal(orbitLockBrokenBy({ moveY: -0.5 }), true);
  const up = freeStep(yaw, { moveY: -1 });
  assert.ok(up.z > 0.99, 'stick up from spawn heads to hub centre');
  assert.equal(orbitLockBrokenBy({ moveX: 0.5 }), true);
  const right = freeStep(yaw, { moveX: 1 });
  assert.ok(right.x < -0.99, 'stick right from spawn is screen-right');
  assert.equal(orbitLockBrokenBy({}), false);
});

test('lever: pull to FREE ROAM, stick true; pull back locks, label follows', () => {
  const state = { locked: true, angle: 0, nearPort: null };
  assert.equal(spawnLeverStateLabel(state.locked), 'ORBIT LOCKED');
  assert.equal(pullSpawnLever(state), false);
  assert.equal(spawnLeverStateLabel(state.locked), 'FREE ROAM');
  for (const yaw of YAWS) {
    const up = freeStep(yaw, { moveY: -1 });
    assert.ok(Math.abs(up.x - up.fwd.x) < EPS && Math.abs(up.z - up.fwd.z) < EPS);
    const right = freeStep(yaw, { moveX: 1 });
    assert.ok(Math.abs(right.x - right.rgt.x) < EPS && Math.abs(right.z - right.rgt.z) < EPS);
  }
  assert.equal(pullSpawnLever(state), true);
  assert.equal(spawnLeverStateLabel(state.locked), 'ORBIT LOCKED');
});

test('ship interior + bike/glider signs unchanged and true', () => {
  // Ship interior composes raw channels (no hubNormalStick) through
  // the same flightAxisMove — pin it stays screen-true.
  for (const yaw of YAWS) {
    const { fwd, rgt } = basis(yaw);
    const m = flightAxisMove({ moveX: 1, moveY: -1, axis: 'horizontal' });
    assert.deepEqual(m, { forward: 1, strafe: 1, climb: 0 });
    const x = fwd.x * m.forward + rgt.x * m.strafe;
    const z = fwd.z * m.forward + rgt.z * m.strafe;
    assert.ok(x * fwd.x + z * fwd.z > 0 && x * rgt.x + z * rgt.z > 0);
  }
  // Bike/glider: stick up throttles forward, stick right steers right.
  assert.equal(bikeAxisInput({ moveX: 1, moveY: -1 }).throttle, 1);
  assert.equal(bikeAxisInput({ moveX: 1, moveY: -1 }).steer, 1);
  assert.equal(bikeAxisInput({ moveX: -1, moveY: 1 }).throttle, -1);
  assert.equal(bikeAxisInput({ moveX: -1, moveY: 1 }).steer, -1);
  assert.equal(bikeAxisInput({ keyW: 1 }).throttle, 1);
  assert.equal(bikeAxisInput({ keyD: 1 }).steer, 1);
});
