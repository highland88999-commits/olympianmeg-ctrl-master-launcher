// lib/gta/camera.js — GTA follow-camera law (Merlin, Dec 12, 2026:
// "give the gta worlds our treatment").
//
// Universal controls, GTA edition: the camera sits centred behind
// the walker/driver, a swipe/drag looks around, and once the look
// is released the camera EASES BACK behind the direction of travel
// (the standard law — drag-look staying where left is reserved for
// Blade Runner / Land of the Dead / the orb spaceship). Walking
// backwards or reversing never triggers the ease, so the camera
// never flips 180 degrees while backing up; a fresh manual look
// holds the ease off for GTA_LOOK_HOLD_MS so a swipe is never
// fought mid-gesture.
//
// Pure math, no DOM, no THREE — node tests drive it directly
// (tests/gta-treatment.test.mjs). Heading convention matches
// lib/gta/player.js + vehicle.js: forward = (sin h, cos h), and
// camera-relative forward (moveY +1) is (-sin camYaw, -cos camYaw),
// so the centred camera yaw behind heading h is h - PI.

/** How long a manual look holds the ease-back off, ms. */
export const GTA_LOOK_HOLD_MS = 900;
/** Ease-back rate (1/s): ~63% of the arc closed each 0.55 s. */
export const GTA_CAM_EASE_RATE = 1.8;

/** Wrap an angle to [-PI, PI). */
export function wrapAngle(a) {
  if (!Number.isFinite(a)) return 0;
  let y = a % (Math.PI * 2);
  if (y >= Math.PI) y -= Math.PI * 2;
  if (y < -Math.PI) y += Math.PI * 2;
  return y === 0 ? 0 : y;
}

/** Camera yaw centred behind a heading. */
export function camYawBehindHeading(heading) {
  return wrapAngle(heading - Math.PI);
}

/** One ease step of camYaw toward centred-behind-heading, taking
 *  the shortest arc. Non-positive dt holds still. */
export function easeCamYaw(camYaw, heading, dt) {
  const target = camYawBehindHeading(heading);
  const diff = wrapAngle(target - camYaw);
  if (!(dt > 0) || Math.abs(diff) < 0.001) {
    return Math.abs(diff) < 0.001 ? target : wrapAngle(camYaw);
  }
  const k = 1 - Math.exp(-GTA_CAM_EASE_RATE * dt);
  return wrapAngle(camYaw + diff * k);
}

/** Should the camera ease back this frame? Only while travelling
 *  forward (walking with forward input, or driving forward), and
 *  never during/just after a manual look. */
export function shouldEaseCam({
  moveY = 0, inVehicle = false, vehicleSpeed = 0,
  playerSpeed = 0, now = 0, holdUntil = 0,
} = {}) {
  if (now < holdUntil) return false;
  if (inVehicle) return vehicleSpeed > 2;
  return moveY > 0.2 && playerSpeed > 1;
}
