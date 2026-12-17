// lib/sports/soccer-input.js — true-direction input, ball camera,
// SHOOT charge and banner lifetime for soccer (Merlin, Dec 16 2026).
//
// Pure module: no DOM, no three.js. The page feeds it the shared
// joystick (push right = x +1, push up = y +1) and the camera's
// view sign; everything direction-shaped lives here so tests pin
// the RENDERED direction — what Merlin sees — in both halves and
// for both PvP strikers.
//
// THE BUG this fixes: the camera sits on the human's own-goal side
// looking toward the goal they attack, so it flips ends at
// half-time (and the PvP guest, Red, attacks +z from the start).
// The old input mapping was fixed (mx = joy.x, mz = -joy.y), which
// is only true while looking toward -z. Looking toward +z,
// joystick-right moved the striker screen-LEFT and joystick-up
// moved him DOWN-screen — and shots aimed at a random spot in the
// goal, so "shoot right" could fly left. Now:
//   viewS = sign(attackGoalZ) — the world-z direction of up-screen.
//   screen-right in world x is -viewS (looking -z: +x is right;
//   looking +z: -x is right).
//   mx = -viewS * joy.x   (right goes right)
//   mz =  viewS * joy.y   (up goes up-screen, toward the goal)
//   aim = -viewS * joy.x  (hold right while shooting: the shot
//                          goes to the right side of the goal
//                          AS SEEN, in either half)

export const clamp01 = (v) => Math.max(-1, Math.min(1, v));

/** Joystick (screen space) -> engine input (world space). */
export function screenToWorldInput(joy, viewS) {
  const s = viewS < 0 ? -1 : 1;
  const x = clamp01((joy && joy.x) || 0);
  const y = clamp01((joy && joy.y) || 0);
  return { mx: -s * x, mz: s * y, aim: -s * x };
}

/** World-x of the shot target: aim -1..1 across the goal mouth,
 *  centred on the goal, never outside the posts. */
export function shotTargetX(aim, goalW = 8) {
  return clamp01(aim || 0) * (goalW / 2 - 0.4);
}

/** Shot speed from SHOOT charge 0..1: a tap still strikes it
 *  (16 m/s), a full hold rips it (34 m/s). */
export const SHOT_SPEED_MIN = 16;
export const SHOT_SPEED_MAX = 34;
export function shotSpeed(power) {
  const p = power == null ? 0.78 : clamp01(power); // no charge info = old 30 m/s feel
  return SHOT_SPEED_MIN + (SHOT_SPEED_MAX - SHOT_SPEED_MIN) * p;
}

/** Hold-to-charge: full power in this many ms of holding SHOOT. */
export const SHOOT_CHARGE_MS = 900;
/** A quick tap still gets this much power, never a dribbler. */
export const SHOOT_MIN_POWER = 0.3;
export function chargePower(heldMs) {
  const t = Math.max(0, heldMs || 0) / SHOOT_CHARGE_MS;
  return Math.max(SHOOT_MIN_POWER, Math.min(1, t));
}

/**
 * Camera anchor: follows the BALL (Merlin, Dec 16), biased a
 * little toward the human so he never leaves the frame entirely.
 * Clamped so the camera never leaves the pitch bowl. The page
 * smooths toward this anchor; viewS orients the camera behind it.
 */
export function ballCameraAnchor(ball, you, pitchW = 44, pitchL = 68) {
  const bx = ball ? ball.x : 0;
  const bz = ball ? ball.z : 0;
  const yx = you ? you.x : bx;
  const yz = you ? you.z : bz;
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));
  return {
    x: clamp(bx * 0.78 + yx * 0.22, pitchW / 2 - 6),
    z: clamp(bz * 0.82 + yz * 0.18, pitchL / 2 - 8),
  };
}

/** Banner lifetime: every match message expires on its own —
 *  the "Free kick" banner used to stick for the rest of the
 *  match because nothing ever cleared it. Win banners stay. */
export const BANNER_MS = 2600;
export function bannerExpired(setAt, now, message) {
  if (!message) return false;
  if (/WIN|DRAW|They win|abandoned/i.test(message)) return false;
  return now - setAt > BANNER_MS;
}
