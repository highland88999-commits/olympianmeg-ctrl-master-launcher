// lib/enyo/aim.js — ADS (aim-down-sights) + sprint stance state machine.
//
// Pure, node-safe: no DOM, no three.js, no network. The three.js front-end
// (app/enyo/page.jsx) owns the camera/viewmodel and calls these helpers;
// the numbers are pinned by tests/enyo-ads.test.mjs.
//
// Stances (CoD reference, notes.md Nov 30): hip fire is the loose default;
// ADS is the aimed stance — FOV zooms in, spread tightens, movement slows,
// look sensitivity drops. Sprint lowers the gun; sprint and ADS are
// mutually exclusive; firing cancels the sprint.

export const HIP_FOV = 75; // matches the PerspectiveCamera in page.jsx
export const ADS_MOVE_SCALE = 0.55; // move speed while aiming
export const ADS_LOOK_SCALE = 0.6; // look sensitivity while aiming
export const ADS_BLEND_RATE = 14; // per second — ADS snaps in ~0.1 s
export const SPRINT_BLEND_RATE = 10; // per second — gun lowers smoothly
export const SPRINT_LOWER_Y = 0.14; // metres the viewmodel dips while sprinting
export const SPRINT_TILT = 0.45; // radians the muzzle tips down while sprinting

export function createAimState() {
  return {
    aimHeld: false, // raw input: aim button / right mouse currently held
    aiming: false, // resolved stance: held AND not sprinting
    sprinting: false,
    firing: false, // trigger currently held
    blend: 0, // 0 = hip pose, 1 = fully aimed (eased per frame)
    sprintBlend: 0, // 0 = gun up, 1 = fully lowered (eased per frame)
  };
}

// Resolve the aim stance from the held input and the sprint state.
function resolveAim(s) {
  s.aiming = s.aimHeld && !s.sprinting;
  return s.aiming;
}

// Hold to aim. Sprint blocks ADS while it lasts; releasing the sprint
// while the aim button is still held engages ADS automatically.
export function setAimInput(s, held) {
  s.aimHeld = !!held;
  return resolveAim(s);
}

// Sprint cancels ADS, and cannot start while the trigger is held.
export function setSprintHeld(s, held) {
  if (held) s.aiming = false;
  s.sprinting = !!held && !s.firing;
  if (!s.sprinting) resolveAim(s);
  return s.sprinting;
}

// Firing cancels the sprint. The sprint stays off while the trigger is held.
export function setFiring(s, firing) {
  s.firing = !!firing;
  if (s.firing) s.sprinting = false;
  return s.firing;
}

// Mobile AIM toggle (CoD-faithful, Dec 3): the AIM orb is a pure toggle —
// every press flips ADS on/off. Deliberately NO press-duration measurement:
// under a slow frame rate a tap's touchstart/touchend can be processed
// seconds apart (headless runs ~2 fps; CDP-injected events get frame-bound
// timestamps there), so any duration threshold misreads taps as holds.
// Real taps and real holds alike flip on release; ADS engages the moment
// the orb is pressed, so holding still aims while held — it just stays on
// after release until the next tap, exactly like CoD Mobile's tap-toggle.
// Returns the stance after the press ends.
export function aimTapEnd(latched) {
  // Flip the latch — off turns on, on turns off.
  return latched ? { aiming: false, latched: false } : { aiming: true, latched: true };
}

// Ease the pose blends toward the current stance. Call once per frame.
export function updateAim(s, dt) {
  const target = s.aiming ? 1 : 0;
  s.blend += (target - s.blend) * Math.min(1, dt * ADS_BLEND_RATE);
  if (Math.abs(s.blend - target) < 0.001) s.blend = target;
  const st = s.sprinting ? 1 : 0;
  s.sprintBlend += (st - s.sprintBlend) * Math.min(1, dt * SPRINT_BLEND_RATE);
  if (Math.abs(s.sprintBlend - st) < 0.001) s.sprintBlend = st;
}

export function moveSpeedScale(s) {
  return s.aiming ? ADS_MOVE_SCALE : 1;
}

export function lookScale(s) {
  return s.aiming ? ADS_LOOK_SCALE : 1;
}

// Effective cone of fire. ADS is always tighter than hip at the same
// movement state; ADS on the move is worse than ADS planted, but still
// tighter than hip on the move.
export function spreadFor(w, moving, aiming) {
  if (aiming) return w.adsSpreadDeg + (moving ? w.adsMoveSpreadDeg : 0);
  return w.spreadDeg + (moving ? w.moveSpreadDeg : 0);
}

// Camera FOV at a given ADS blend (0 = hip, 1 = fully aimed).
export function fovFor(w, blend, hipFov = HIP_FOV) {
  return hipFov + (w.adsFov - hipFov) * blend;
}
