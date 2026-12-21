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

// ── Walking heading/camera law (Merlin Dec 20 2026) ──
// Character turns smoothly to face movement; camera auto-adjusts
// behind that heading. Stick DOWN is the user's choice (settings
// orb, persisted account/local): 'turn-run' (DEFAULT — Merlin does
// not want to walk backwards himself; character turns to face
// down-stick direction and runs) or 'backpedal' (slower, keeps
// facing forward, retreat seeing ahead). Side input turns
// gradually. Desired world heading is anchored at stick engagement
// so holding right turns once to the right and runs straight,
// instead of spiralling as the camera swings behind.
export const BACK_MODES = ['turn-run', 'backpedal'];
export const DEFAULT_BACK_MODE = 'turn-run';
export const BACK_MODE_STORAGE_KEY = 'olympus:back-mode';
export function normalizeBackMode(v) {
  return v === 'backpedal' ? 'backpedal' : DEFAULT_BACK_MODE;
}
export const BACKPEDAL_FACTOR = 0.45;
export const WALK_TURN_RATE = 3.0; // rad/s heading ease
export function angleDelta(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export function turnToward(current, target, maxStep) {
  const d = angleDelta(target, current);
  if (Math.abs(d) <= maxStep) return target;
  return current + Math.sign(d) * maxStep;
}
// state: {heading, anchorHeading, anchorRel} anchor null when released.
// Returns next state + world velocity + mode + facing yaw.
export function walkStep(state, joy, dt, backMode = DEFAULT_BACK_MODE) {
  const heading = state.heading || 0;
  let x = joy && joy.x ? joy.x : 0;
  let y = joy && joy.y ? joy.y : 0;
  const mag = Math.hypot(x, y);
  if (mag < 0.08) {
    return { heading, anchorHeading: null, anchorRel: null, vx: 0, vz: 0, speed: 0, mode: 'idle', facing: heading };
  }
  if (mag > 1) { x /= mag; y /= mag; }
  const speedMag = Math.min(1, mag);
  // Deliberate down (not a diagonal-forward): user's setting.
  if (y < -0.35 && normalizeBackMode(backMode) === 'backpedal') {
    const localRight = x * WALK_SPEED * 0.6;
    const localForward = y * WALK_SPEED * BACKPEDAL_FACTOR;
    const f = forwardVector(heading), r = rightVector(heading);
    return {
      heading, anchorHeading: null, anchorRel: null,
      vx: r.x * localRight + f.x * localForward,
      vz: r.z * localRight + f.z * localForward,
      speed: Math.hypot(localRight, localForward),
      mode: 'backpedal', facing: heading,
    };
  }
  const rel = Math.atan2(x, y); // turn-run: down = turn 180 and run
  let anchorHeading = state.anchorHeading;
  let anchorRel = state.anchorRel;
  if (anchorHeading == null || anchorRel == null || Math.abs(angleDelta(rel, anchorRel)) > 0.4) {
    anchorHeading = heading;
    anchorRel = rel;
  }
  const desired = anchorHeading - rel; // yaw decreases turning right
  const nextHeading = turnToward(heading, desired, WALK_TURN_RATE * dt);
  const dir = forwardVector(desired);
  const speed = speedMag * WALK_SPEED;
  return {
    heading: nextHeading, anchorHeading, anchorRel,
    vx: dir.x * speed, vz: dir.z * speed,
    speed, mode: Math.abs(rel) > 0.9 ? 'strafe-turn' : 'walk', facing: nextHeading,
  };
}
