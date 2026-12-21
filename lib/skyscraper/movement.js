// lib/skyscraper/movement.js — Skyscraper forward truth (Merlin Dec 20 2026:
// "the forward isn't quite working"). Pure, dt-based movement math shared by
// walk + lightcycle. The old code accumulated velocity per FRAME (0.1/frame,
// decay 0.85-0.93/frame, displacement per frame), so speed depended on frame
// rate, and the bike's forward wall-ray hit the bike's own meshes, zeroing
// its speed every frame. Joystick contract (WalkJoystick): up = y +1,
// right = x +1. Forward at yaw 0 is -Z; right at yaw 0 is +X.
export const WALK_SPEED = 13;      // m/s, readable walk/run
export const BIKE_MAX_SPEED = 60;   // m/s forward
export const BIKE_REVERSE_SPEED = 16;
export const WALK_ACCEL = 80;       // m/s^2 toward target
export const BIKE_ACCEL = 44;
export const BIKE_BRAKE = 72;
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
export function walkStep(state, joy, dt, backMode = DEFAULT_BACK_MODE, speedMult = 1) {
  const mult = Number.isFinite(speedMult) && speedMult > 0 ? speedMult : 1;
  const heading = state.heading || 0;
  let x = joy && joy.x ? joy.x : 0;
  let y = joy && joy.y ? joy.y : 0;
  const mag = Math.hypot(x, y);
  if (mag < 0.08) {
    return { heading, anchorHeading: null, anchorRel: null, vx: 0, vz: 0, speed: 0, mode: 'idle', facing: heading, desired: heading };
  }
  if (mag > 1) { x /= mag; y /= mag; }
  const speedMag = Math.min(1, mag);
  // Deliberate down (not a diagonal-forward): user's setting.
  if (y < -0.35 && normalizeBackMode(backMode) === 'backpedal') {
    const localRight = x * WALK_SPEED * mult * 0.6;
    const localForward = y * WALK_SPEED * mult * BACKPEDAL_FACTOR;
    const f = forwardVector(heading), r = rightVector(heading);
    return {
      heading, anchorHeading: null, anchorRel: null,
      vx: r.x * localRight + f.x * localForward,
      vz: r.z * localRight + f.z * localForward,
      speed: Math.hypot(localRight, localForward),
      mode: 'backpedal', facing: heading, desired: heading,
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
  const speed = speedMag * WALK_SPEED * mult;
  return {
    heading: nextHeading, anchorHeading, anchorRel,
    vx: dir.x * speed, vz: dir.z * speed,
    speed, mode: Math.abs(rel) > 0.9 ? 'strafe-turn' : 'walk', facing: nextHeading, desired,
  };
}

// ── Jump law (Merlin Dec 20 2026 night: "Jumping should be 15
// times that height"). The old hop: v=3.5 m/s against g=12,
// apex v^2/2g = 0.51 m. Fifteen times the HEIGHT means apex
// 7.66 m, so launch velocity scales by sqrt(15): 13.56 m/s,
// same gravity, ~2.26 s of air. Air steering stays live (the
// walker keeps walkStep authority, momentum-blended in the
// engine); landing is a clean y<=0 settle — no fall trap, no
// damage path, ground safety below still owns respawn.
export const JUMP_BASE_VELOCITY = 3.5;
export const JUMP_GRAVITY = 12;
export const JUMP_HEIGHT_MULT = 15; // Merlin ruling
export const JUMP_BASE_APEX_M = (JUMP_BASE_VELOCITY ** 2) / (2 * JUMP_GRAVITY);
export const JUMP_APEX_M = JUMP_BASE_APEX_M * JUMP_HEIGHT_MULT;
export const JUMP_VELOCITY = Math.sqrt(2 * JUMP_GRAVITY * JUMP_APEX_M);
export function stepJump(state, dt) {
  const y0 = state && Number.isFinite(state.y) ? state.y : 0;
  const v0 = state && Number.isFinite(state.v) ? state.v : 0;
  if (y0 <= 0 && v0 === 0) return { y: 0, v: 0, airborne: false, landed: false };
  const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
  let y = y0 + v0 * step - 0.5 * JUMP_GRAVITY * step * step; // exact ballistic step
  let v = v0 - JUMP_GRAVITY * step;
  if (y <= 0) return { y: 0, v: 0, airborne: false, landed: y0 > 0 };
  return { y, v, airborne: true, landed: false };
}
// Third-person camera law (Merlin: character walks forwards,
// user sees the backpack at all times; Dec 21: "the camera
// should follow them as they jump"). The camera rides BEHIND
// the heading and RISES WITH the jump arc — single 15x, double
// 2x, triple 3x — instead of staying near the ground looking
// up while the character leaves the frame. A smoothed follow
// height chases the hop: fast on the rise so the backpack
// never exits the top of frame, eased on descent and landing
// so touchdown settles instead of slamming. Lag/lead clamps
// bound how far the follow may trail the arc either way.
export const CAMERA_MIN_BACK_M = 3.2;
export const CAMERA_BACKPACK_LOOK_M = 1.25; // look height on the body
export const CAMERA_JUMP_MAX_LAG_M = 2.0;   // follow below hop, rising
export const CAMERA_JUMP_MAX_LEAD_M = 2.6;  // follow above hop, falling
export const CAMERA_JUMP_RISE_RATE = 11;    // /s exponential chase up
export const CAMERA_JUMP_FALL_RATE = 8;     // /s chase down the arc
export const CAMERA_LANDING_EASE_RATE = 4.5; // /s settle after touchdown
export function stepJumpCameraFollow(followY, { hopY = 0, vy = 0, dt = 0 } = {}) {
  const hop = Math.max(0, Number(hopY) || 0);
  const cur = Number.isFinite(followY) ? Math.max(0, followY) : 0;
  const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
  const rate = hop > cur
    ? (vy > 0 ? CAMERA_JUMP_RISE_RATE : CAMERA_JUMP_RISE_RATE - 2)
    : (hop <= 0.001 ? CAMERA_LANDING_EASE_RATE : CAMERA_JUMP_FALL_RATE);
  let next = cur + (hop - cur) * (1 - Math.exp(-rate * step));
  // Backpack stays framed: never trail the arc by more than
  // the lag bound, never hover above it by more than the lead.
  next = Math.max(hop - CAMERA_JUMP_MAX_LAG_M, Math.min(hop + CAMERA_JUMP_MAX_LEAD_M, next));
  return Math.max(0, next);
}
export function chaseCameraOffset({ hopY = 0, speedMult = 1, followY = null } = {}) {
  const hop = Math.max(0, Number(hopY) || 0);
  const follow = followY == null || !Number.isFinite(followY) ? hop : Math.max(0, followY);
  const speedBoost = Math.min(3.5, Math.max(0, (Number(speedMult) || 1) - 1) * 0.18);
  return {
    // Pull back a little as the arc climbs so the whole body
    // + backpack stay in frame at double/triple apex.
    back: Math.max(CAMERA_MIN_BACK_M, 3.5 + Math.min(5, hop * 0.2) + speedBoost),
    // Camera height rides the follow arc, sitting just above
    // backpack height — it goes up WITH them, not 55% of them.
    height: CAMERA_BACKPACK_LOOK_M + 0.3 + follow + speedBoost * 0.3,
  };
}
// Camera never clips the ground plane it is walking on.
export function cameraGroundFloorY(groundY) {
  return (Number.isFinite(groundY) ? groundY : 0) + 0.45;
}

// ── Jump streak law (Merlin Dec 20 2026 night): "Jump streak:
// first current 15x, double jump 2x current height, triple 3x,
// triple height carries subsequent jumps until streak broken
// landing pause/wrong timing; HUD streak, orientation backpack."
// First jump = the 15x apex. A second press mid-air (double
// jump) reaches 2x that height; a third (triple) reaches 3x.
// Once triple is reached, every subsequent jump in the streak
// carries triple height. The streak breaks on a landing pause
// (standing grounded past the carry window) or wrong timing
// (pressing while plummeting past the catch window). Height
// multiplies, so launch velocity scales by sqrt(mult).
export const JUMP_STREAK_MAX = 3;
export const JUMP_STREAK_CARRY_MS = 450; // land -> jump again window
export const JUMP_STREAK_CATCH_VY = -8.5; // plummeting faster = mistimed
export function jumpStreakHeightMult(streak) {
  return Math.max(1, Math.min(JUMP_STREAK_MAX, streak || 1));
}
export function jumpStreakVelocity(streak) {
  return JUMP_VELOCITY * Math.sqrt(jumpStreakHeightMult(streak));
}
export function createJumpStreak() {
  return { streak: 0, airborne: false, landedAt: null };
}
/**
 * Press jump. state + { airborne, vy, now } ->
 * { state, launchVelocity (0 = no jump), streak, mult, broke }
 */
export function pressJumpStreak(state, { airborne = false, vy = 0, now = Date.now() } = {}) {
  const st = state || createJumpStreak();
  if (airborne) {
    if (vy < JUMP_STREAK_CATCH_VY) {
      // Wrong timing: plummeting press breaks the streak.
      return { state: createJumpStreak(), launchVelocity: 0, streak: 0, mult: 1, broke: true };
    }
    if (st.streak >= JUMP_STREAK_MAX) {
      // Triple height carries subsequent jumps.
      return {
        state: { ...st, airborne: true },
        launchVelocity: jumpStreakVelocity(JUMP_STREAK_MAX),
        streak: JUMP_STREAK_MAX, mult: JUMP_STREAK_MAX, broke: false,
      };
    }
    const streak = Math.min(JUMP_STREAK_MAX, (st.streak || 1) + 1);
    return {
      state: { streak, airborne: true, landedAt: null },
      launchVelocity: jumpStreakVelocity(streak),
      streak, mult: jumpStreakHeightMult(streak), broke: false,
    };
  }
  // Grounded press: carry if we landed inside the window.
  const carried = st.landedAt != null && now - st.landedAt <= JUMP_STREAK_CARRY_MS
    && st.streak >= JUMP_STREAK_MAX;
  const streak = carried ? JUMP_STREAK_MAX : 1;
  return {
    state: { streak, airborne: true, landedAt: null },
    launchVelocity: jumpStreakVelocity(streak),
    streak, mult: jumpStreakHeightMult(streak), broke: false,
  };
}
/** Touchdown: stamp the carry window; pause past it breaks. */
export function landJumpStreak(state, now = Date.now()) {
  const st = state || createJumpStreak();
  return { ...st, airborne: false, landedAt: now };
}
export function jumpStreakBrokenByPause(state, now = Date.now()) {
  const st = state || createJumpStreak();
  return st.landedAt != null && now - st.landedAt > JUMP_STREAK_CARRY_MS;
}
