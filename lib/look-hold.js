// lib/look-hold.js — HOLD-THE-LOOK law (Merlin, Dec 6, 2026).
//
// Pure module: no three, no React, no browser APIs — node testable.
// Shared by the Land of the Dead rig (app/land-of-the-dead/world3d.js)
// and the Mars 2 orb-spaceship rig (components/mars2/Mars2Space.jsx).
//
// The law (Merlin, Dec 6 — "Look stays where left"): a drag turns
// the look and it STAYS where left — freeroam-style, no ease-back
// to centre. His Nov 3 ease-back-to-centre flight law does NOT
// apply to the Land of the Dead or the orb spaceship.
//
// SIGN CONVENTION — matches the rigs, so a look offset means the
// same thing in free flight and during a planet-visit pull:
//  · Positive yaw offset turns the gaze right, in the same sense as
//    adding to the ship's heading: the direction rotates about
//    world +Y by the right-hand rule. (The rigs' own law: the
//    ShipRig's lookYaw ADDS to the heading, and a drag right adds
//    to lookYaw; the Jupiter 2 note, Nov 16, proves the sense from
//    the rig — yaw+ swings the view from −Z toward +X.)
//  · Positive pitch offset looks UP: the direction rotates about
//    the local right axis — the camera's right after the yaw, i.e.
//    normalize(cross(dir, worldUp)) — by the right-hand rule.
//  · yaw 0 / pitch 0 is identity: the direction comes back unchanged.
//  · Identity with the rigs: applyLookOffset(dir(heading, 0),
//    lookYaw, lookPitch) === dir(heading + lookYaw, lookPitch),
//    where dir(T, p) = (−sin T · cos p, sin p, −cos T · cos p)
//    is the ShipRig's gaze formula. So the pull code can take its
//    pull direction and apply the user's persistent offset, and the
//    user sees exactly the look they left in free flight.
//
// PITCH LIMIT — the hub's ±84°: LOOK_HOLD_PITCH_MAX = π/2 − 0.1.
// The user can look almost straight up at the stars / the moon and
// almost straight down at the ground, but never past vertical
// (which would flip the view).

/** Look pitch clamp (rad): the hub's ±84° — π/2 − 0.1 ≈ 1.4708. */
export const LOOK_HOLD_PITCH_MAX = Math.PI / 2 - 0.1;

/**
 * Clamp a look pitch to ±LOOK_HOLD_PITCH_MAX.
 * NaN-safe: a non-finite input (NaN, ±Infinity, non-number) is
 * treated as 0 — the look never inherits a poisoned target.
 */
export function clampLookPitch(pitch) {
  if (!Number.isFinite(pitch)) return 0;
  return Math.max(-LOOK_HOLD_PITCH_MAX, Math.min(LOOK_HOLD_PITCH_MAX, pitch));
}

/**
 * Apply a look offset to a direction: yaw first (about world +Y),
 * then pitch (about the local right axis, after the yaw).
 *
 * `dir` is a unit {x, y, z} (it is normalized first, so a
 * near-unit vector is fine; a zero / non-finite direction falls
 * back to forward, {x: 0, y: 0, z: -1}). Non-finite offsets are
 * treated as 0. Returns a unit {x, y, z} — always re-normalized,
 * so the result is safe to add to a camera position for lookAt.
 */
export function applyLookOffset(dir, yawOffset, pitchOffset) {
  const yaw = Number.isFinite(yawOffset) ? yawOffset : 0;
  const pitch = Number.isFinite(pitchOffset) ? pitchOffset : 0;
  let x = Number(dir && dir.x) || 0;
  let y = Number(dir && dir.y) || 0;
  let z = Number(dir && dir.z) || 0;
  const len = Math.hypot(x, y, z);
  if (!(len > 0) || !Number.isFinite(len)) return { x: 0, y: 0, z: -1 };
  x /= len;
  y /= len;
  z /= len;

  // Yaw: rotate about world +Y by the right-hand rule —
  // x' = x·cos + z·sin, z' = −x·sin + z·cos. This is the same
  // sense as adding the offset to a heading in the rigs' gaze
  // formula (−sin T, −cos T): dir(T) rotated by δ is dir(T + δ).
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  let rx = x * cy + z * sy;
  let ry = y;
  let rz = -x * sy + z * cy;

  // Pitch: rotate about the local right axis — normalize(cross(dir,
  // worldUp)) = (−z, 0, x) for the yawed direction. Straight up /
  // down the right axis is degenerate (cross ≈ 0), so any
  // horizontal axis does: fall back to +X.
  let ax = -rz;
  let ay = 0;
  let az = rx;
  const alen = Math.hypot(ax, ay, az);
  if (alen < 1e-12) {
    ax = 1;
    ay = 0;
    az = 0;
  } else {
    ax /= alen;
    ay /= alen;
    az /= alen;
  }
  // Rodrigues' rotation formula: v' = v·cos p + (a × v)·sin p
  // + a·(a·v)·(1 − cos p). Positive p lifts the gaze: a × v is
  // +Y for a level look, so the direction gains +Y.
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const dot = ax * rx + ay * ry + az * rz;
  const cx = ay * rz - az * ry;
  const cyy = az * rx - ax * rz;
  const cz = ax * ry - ay * rx;
  const k = 1 - cp;
  let ox = rx * cp + cx * sp + ax * dot * k;
  let oy = ry * cp + cyy * sp + ay * dot * k;
  let oz = rz * cp + cz * sp + az * dot * k;
  const olen = Math.hypot(ox, oy, oz);
  if (olen > 0) {
    ox /= olen;
    oy /= olen;
    oz /= olen;
  }
  return { x: ox, y: oy, z: oz };
}
