// lib/skyscraper/movement.js — Skyscraper forward truth (Merlin Dec 20 2026:
// "the forward isn't quite working"). Pure, dt-based movement math shared by
// walk + lightcycle. The old code accumulated velocity per FRAME (0.1/frame,
// decay 0.85-0.93/frame, displacement per frame), so speed depended on frame
// rate, and the bike's forward wall-ray hit the bike's own meshes, zeroing
// its speed every frame. Joystick contract (WalkJoystick): up = y +1,
// right = x +1. Forward at yaw 0 is -Z; right at yaw 0 is +X.
export const WALK_SPEED = 6.5;      // m/s, readable walk/run
export const BIKE_MAX_SPEED = 30;   // m/s forward
export const BIKE_REVERSE_SPEED = 8;
export const WALK_ACCEL = 40;       // m/s^2 toward target
export const BIKE_ACCEL = 22;
export const BIKE_BRAKE = 36;
export const STEER_RATE = 1.7;      // rad/s at full stick

export function forwardVector(yaw) {
  return { x: -Math.sin(yaw) + 0, z: -Math.cos(yaw) + 0 };
}
export function rightVector(yaw) {
  return { x: Math.cos(yaw) + 0, z: -Math.sin(yaw) + 0 };
}
// Stick right (x>0) turns right: yaw decreases, forward gains +X.
export function steerYaw(yaw, joyX, dt) {
  return yaw - (joyX || 0) * STEER_RATE * dt;
}
export function stepVelocity(current, target, accel, dt) {
  const d = target - current;
  const maxStep = accel * dt;
  if (Math.abs(d) <= maxStep) return target;
  return current + Math.sign(d) * maxStep;
}
// Target speeds from the stick. Dead zone rescales so full stick = full speed.
export function stickTargets(joy, driving) {
  let x = joy && joy.x ? joy.x : 0;
  let y = joy && joy.y ? joy.y : 0;
  const mag = Math.hypot(x, y);
  if (mag < 0.08) { x = 0; y = 0; }
  else if (mag > 1) { x /= mag; y /= mag; }
  if (driving) {
    return { x: 0, z: y > 0 ? y * BIKE_MAX_SPEED : y * BIKE_REVERSE_SPEED, steer: x };
  }
  return { x: x * WALK_SPEED, z: y * WALK_SPEED, steer: 0 };
}
// Names the bike's forward ray must never treat as a wall. The bike's own
// subtree is excluded by uuid in the engine; these are the named pass-throughs.
export function isWallHitName(name) {
  const n = name || '';
  if (n.startsWith('PORTAL_') || n.startsWith('IGNORE_')) return false;
  if (n.includes('Sparkles')) return false;
  if (n.startsWith('DRIVE_')) return false;
  return true;
}
