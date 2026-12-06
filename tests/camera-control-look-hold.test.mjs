// tests/camera-control-look-hold.test.mjs
// CAMERA CONTROL (Merlin, Dec 6, 2026 — "Look stays where left"):
// full user camera control in the Land of the Dead AND in the Mars 2
// orb spaceship (sphere craft). The drag-look STAYS where left in
// both places (freeroam-style) — his Nov 3 ease-back-to-centre
// flight law does NOT apply here — and the pitch opens to the hub's
// ±84° so the user can look straight up at the stars and straight
// down at the ground / Mars.
//
// Covers the shared piece, the pure module lib/look-hold.js: the
// hold pitch clamp, the look-offset rotation the pull code applies,
// and the fact that nothing in the new module recenters. The hold
// itself lives in the rigs as the ABSENCE of a recenter call, so it
// is not unit-testable here — the headless probe + Merlin's phone
// are the gate for drag feel. Run:
// node --test tests/camera-control-look-hold.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  LOOK_HOLD_PITCH_MAX,
  clampLookPitch,
  applyLookOffset,
} from '../lib/look-hold.js';
import * as lookHold from '../lib/look-hold.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const vecApprox = (v, x, y, z, eps = 1e-9) =>
  approx(v.x, x, eps) && approx(v.y, y, eps) && approx(v.z, z, eps);
const vlen = (v) => Math.hypot(v.x, v.y, v.z);
const FORWARD = { x: 0, y: 0, z: -1 };

// ── the hold constant ──────────────────────────────────────────────
describe('camera-control look-hold: the shared hold constant', () => {
  it('LOOK_HOLD_PITCH_MAX is the hub freeroam clamp: π/2 − 0.1 (≈84°)', () => {
    assert.ok(approx(LOOK_HOLD_PITCH_MAX, Math.PI / 2 - 0.1, 1e-12));
    // ~84°: near-vertical, but never exactly vertical (a true ±90°
    // would leave the up vector undefined).
    assert.ok(approx((LOOK_HOLD_PITCH_MAX * 180) / Math.PI, 84.27, 0.01));
  });

  it('it is wider than BOTH old clamps it replaces', () => {
    // Land of the Dead clamped at ±1.2 rad (~69°); the orb
    // spaceship's ShipRig clamped at ±1.0 rad (~57°).
    assert.ok(LOOK_HOLD_PITCH_MAX > 1.2, 'wider than the Land of the Dead ±1.2');
    assert.ok(LOOK_HOLD_PITCH_MAX > 1.0, 'wider than the ShipRig ±1.0');
  });
});

// ── clampLookPitch ─────────────────────────────────────────────────
describe('camera-control look-hold: clampLookPitch', () => {
  it('values inside the clamp pass through untouched', () => {
    assert.equal(clampLookPitch(0), 0);
    assert.equal(clampLookPitch(0.5), 0.5);
    assert.equal(clampLookPitch(-0.5), -0.5);
    assert.equal(clampLookPitch(LOOK_HOLD_PITCH_MAX), LOOK_HOLD_PITCH_MAX);
    assert.equal(clampLookPitch(-LOOK_HOLD_PITCH_MAX), -LOOK_HOLD_PITCH_MAX);
  });

  it('values beyond the clamp land exactly on ±max', () => {
    assert.equal(clampLookPitch(2), LOOK_HOLD_PITCH_MAX);
    assert.equal(clampLookPitch(-2), -LOOK_HOLD_PITCH_MAX);
    assert.equal(clampLookPitch(Math.PI), LOOK_HOLD_PITCH_MAX);
    assert.equal(clampLookPitch(-Math.PI), -LOOK_HOLD_PITCH_MAX);
    // Just past the edge clamps too — no dead band, no overshoot.
    assert.equal(clampLookPitch(LOOK_HOLD_PITCH_MAX + 1e-9), LOOK_HOLD_PITCH_MAX);
    assert.equal(clampLookPitch(-LOOK_HOLD_PITCH_MAX - 1e-9), -LOOK_HOLD_PITCH_MAX);
  });

  it('non-finite input is safe: level (0), never NaN, never Infinity', () => {
    assert.equal(clampLookPitch(NaN), 0);
    assert.equal(clampLookPitch(Infinity), 0);
    assert.equal(clampLookPitch(-Infinity), 0);
    assert.equal(clampLookPitch(undefined), 0);
  });

  it('the clamp is symmetric: clamp(−x) = −clamp(x)', () => {
    for (const x of [0, 0.3, 1.2, 1.5, 2, 10]) {
      assert.equal(clampLookPitch(-x), -clampLookPitch(x), `symmetric at ${x}`);
    }
  });
});

// ── applyLookOffset ────────────────────────────────────────────────
// Sign convention (the module's documented law, matching the
// three.js rigs): yaw rotates around world +Y, right-handed — yaw
// +π/2 on a forward (−Z) direction faces −X, the same "yaw + is
// look-LEFT" the THREE rigs already use (see
// tests/drag-look-direction.test.mjs: yaw +π/2 faces −X). Pitch
// rotates around the LOCAL right axis — pitch + looks UP, so
// pitch +π/2 on forward points straight up.
describe('camera-control look-hold: applyLookOffset', () => {
  it('0/0 is identity, for any unit direction', () => {
    for (const dir of [
      FORWARD,
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0.5773502691896258, y: 0.5773502691896258, z: -0.5773502691896258 },
    ]) {
      const out = applyLookOffset(dir, 0, 0);
      assert.ok(vecApprox(out, dir.x, dir.y, dir.z), `identity for ${JSON.stringify(dir)}`);
    }
  });

  it('yaw +π/2 on forward faces −X (yaw + is look-left, the three.js law)', () => {
    const out = applyLookOffset(FORWARD, Math.PI / 2, 0);
    assert.ok(vecApprox(out, -1, 0, 0), `yaw +90° → ${JSON.stringify(out)}, expected (−1, 0, 0)`);
  });

  it('yaw −π/2 on forward faces +X (look-right)', () => {
    const out = applyLookOffset(FORWARD, -Math.PI / 2, 0);
    assert.ok(vecApprox(out, 1, 0, 0), `yaw −90° → ${JSON.stringify(out)}, expected (1, 0, 0)`);
  });

  it('yaw π on forward points backward', () => {
    const out = applyLookOffset(FORWARD, Math.PI, 0);
    assert.ok(vecApprox(out, 0, 0, 1), `yaw 180° → ${JSON.stringify(out)}, expected (0, 0, 1)`);
  });

  it('yaw 2π is a full turn: back to forward', () => {
    const out = applyLookOffset(FORWARD, Math.PI * 2, 0);
    assert.ok(vecApprox(out, 0, 0, -1, 1e-9), `yaw 360° → ${JSON.stringify(out)}`);
  });

  it('pitch +π/2 on forward points straight up', () => {
    const out = applyLookOffset(FORWARD, 0, Math.PI / 2);
    assert.ok(vecApprox(out, 0, 1, 0), `pitch +90° → ${JSON.stringify(out)}, expected (0, 1, 0)`);
  });

  it('pitch −π/2 on forward points straight down', () => {
    const out = applyLookOffset(FORWARD, 0, -Math.PI / 2);
    assert.ok(vecApprox(out, 0, -1, 0), `pitch −90° → ${JSON.stringify(out)}, expected (0, −1, 0)`);
  });

  it('pitch +π/2 points straight up whatever the yaw (pitch is about the LOCAL right axis)', () => {
    for (const yaw of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const out = applyLookOffset(FORWARD, yaw, Math.PI / 2);
      assert.ok(vecApprox(out, 0, 1, 0, 1e-9), `yaw ${yaw} + pitch +90° → ${JSON.stringify(out)}`);
    }
  });

  it('a combined yaw + pitch composes: yaw 45°, pitch 45° → (−0.5, √½, −0.5)', () => {
    const out = applyLookOffset(FORWARD, Math.PI / 4, Math.PI / 4);
    assert.ok(
      vecApprox(out, -0.5, Math.SQRT1_2, -0.5),
      `yaw 45° + pitch 45° → ${JSON.stringify(out)}`,
    );
  });

  it('output stays unit length across the whole yaw/pitch range', () => {
    for (let yaw = -Math.PI; yaw <= Math.PI; yaw += Math.PI / 6) {
      for (let pitch = -Math.PI / 2; pitch <= Math.PI / 2; pitch += Math.PI / 6) {
        const out = applyLookOffset(FORWARD, yaw, pitch);
        assert.ok(approx(vlen(out), 1, 1e-9), `unit at yaw ${yaw}, pitch ${pitch}: |v| = ${vlen(out)}`);
        assert.ok(
          Number.isFinite(out.x) && Number.isFinite(out.y) && Number.isFinite(out.z),
          `finite at yaw ${yaw}, pitch ${pitch}`,
        );
      }
    }
    // And for a tilted starting direction, not just forward.
    const tilted = { x: 0.6, y: 0.8, z: 0 };
    assert.ok(approx(vlen(applyLookOffset(tilted, 1.1, -0.7)), 1, 1e-9));
  });

  it('a pure yaw offset keeps the y component unchanged', () => {
    for (const dir of [
      FORWARD,
      { x: 0.6, y: 0.8, z: 0 },
      { x: 0, y: -0.5, z: -0.8660254037844386 },
    ]) {
      for (const yaw of [-Math.PI, -1, 0.5, Math.PI / 2, Math.PI]) {
        const out = applyLookOffset(dir, yaw, 0);
        assert.ok(approx(out.y, dir.y, 1e-9), `yaw ${yaw} kept y = ${dir.y}, got ${out.y}`);
      }
    }
  });

  it('a pure pitch offset on forward keeps x at zero', () => {
    for (const pitch of [-1, -0.5, 0.5, 1, Math.PI / 2]) {
      const out = applyLookOffset(FORWARD, 0, pitch);
      assert.ok(approx(out.x, 0, 1e-9), `pitch ${pitch} kept x = 0, got ${out.x}`);
    }
  });

  it('does not mutate the input direction', () => {
    const dir = { x: 0, y: 0, z: -1 };
    const out = applyLookOffset(dir, Math.PI / 3, Math.PI / 6);
    assert.deepEqual(dir, { x: 0, y: 0, z: -1 }, 'input untouched');
    assert.notEqual(out, dir, 'a fresh object, not the input');
  });
});

// ── the hold: nothing in this module recenters ────────────────────
// The look STAYS where left because the rigs no longer call any
// recenter — the hold is the absence of that call, not a function.
// So this module must offer no way back to centre: no recenter /
// decay / ease-back export. (The rigs' side — no recenter call in
// LandOfTheDeadRig or ShipRig, and the pull applying
// applyLookOffset — is verified by the headless probe + Merlin's
// phone; drag feel cannot be unit-tested.)
describe('camera-control look-hold: the hold is the absence of a recenter', () => {
  it('the module exports the contract, and no recenter/decay helper', () => {
    assert.equal(typeof LOOK_HOLD_PITCH_MAX, 'number');
    assert.equal(typeof clampLookPitch, 'function');
    assert.equal(typeof applyLookOffset, 'function');
    const names = Object.keys(lookHold);
    const recenters = names.filter((n) => /recenter|decay|ease.?back|auto.?center/i.test(n));
    assert.deepEqual(recenters, [], `no recenter/decay export in ${JSON.stringify(names)}`);
  });
});
