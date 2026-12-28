// lib/combat/conviction.js — weapon handling + movement
// conviction law (Merlin, Dec 28 2026: "fix character weapons
// handling and make them move with more conviction").
//
// Audit findings this law exists to kill:
//  - The pose driver's stride ran at a near-fixed cadence
//    (pace clamped 0.72..1.55 off speed/4.2, and the Skyscraper
//    host passed a CONSTANT speed 4.2), so a 13 m/s sprint and a
//    creep shared one gait — feet slid, starts/stops cycled in
//    place, nothing leaned into acceleration or a turn.
//  - The weapon arm fidgeted in idle (breath/gesture swell on
//    the carry arm + hand wiggle) — Dec 26 law: the arm/gun do
//    NOT move outside recoil. The carry also never tracked the
//    aim: head turned, barrel stayed level while projectiles
//    flew pitch-true.
//  - A fired gun took the MELEE arc (dualWieldPose rx to -1.2:
//    barrel plunging down) instead of recoiling up a bit.
//  - Strikes were linear ramps: constant-velocity windup,
//    strike and recovery read weightless. Conviction is timing:
//    gather slow, strike fast, overshoot, hold, recover.
//
// Pure math, no imports, headless-testable. Derived numbers are
// Merlin's to ratify by phone: stride/lean/arm-swing scales,
// carry angles per class, strike timing/overshoot.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : 0));
const smooth = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

export const REFERENCE_SPEED_MPS = 4.2; // old pace anchor (walk)
export const PROJECTILE_CLASSES = Object.freeze(
  ['firearm', 'native', 'bow', 'staff', 'portal', 'spear']);
export function isProjectileWeaponClass(weaponClass) {
  return PROJECTILE_CLASSES.includes(weaponClass);
}

/**
 * Distance-true stride: cadence AND stride length grow with
 * real ground speed, so feet plant instead of skating. At the
 * reference walk the personality gait is unchanged (pace 1,
 * amp 1); a creep shortens and slows, a sprint lengthens,
 * quickens, leans in and pumps the free arm. speed undefined
 * (host reports none) = reference walk, the old behaviour;
 * speed 0 = stopped: phaseRate 0, legs settle, never cycle
 * in place while the walk blend fades.
 */
export function strideLaw({ speed, gaitHz = 3.1, gaitAmp = 0.52 } = {}) {
  const hasSpeed = Number.isFinite(speed);
  const v = hasSpeed ? Math.abs(speed) : REFERENCE_SPEED_MPS;
  const pace = clamp(v / REFERENCE_SPEED_MPS, 0, 3.1);
  // Cadence grows sub-linearly; stride length takes the rest,
  // capped so thighs never split past a committed lunge.
  const cadenceScale = pace === 0 ? 0 : Math.pow(pace, 0.72);
  const ampScale = clamp(0.72 + pace * 0.34, 0.72, 1.62);
  const amp = Math.min(0.95, Math.max(0.12, gaitAmp) * ampScale);
  return {
    speed: v,
    pace,
    phaseRate: gaitHz * Math.PI * cadenceScale, // rad/s of stridePhase
    amp,
    ampScale,
    // Lean into the run: upright creep, committed sprint.
    lean: clamp((pace - 0.55) * 0.11, 0, 0.24),
    armSwingScale: clamp(0.8 + pace * 0.42, 0.8, 1.9),
    bobScale: clamp(0.8 + pace * 0.5, 0.8, 2.1),
    sprinting: pace > 1.6,
  };
}

/**
 * Acceleration lean: launching forward tips the chest into the
 * push, braking sits the hips back and dips. accel is m/s^2
 * along facing (host/driver measured); output radians of
 * extra spine pitch (+ = into the movement) and settle dip.
 */
export function accelLean(accelMps2) {
  const a = clamp(accelMps2, -18, 18);
  return {
    pitch: clamp(a * 0.011, -0.13, 0.16),
    dip: clamp(-a * 0.004, 0, 0.05), // braking crouch
  };
}

/** Bank into a turn: yawRate rad/s (+ turning left) rolls the
 *  body into the turn instead of pirouetting upright. */
export function turnBank(yawRate) {
  return clamp((Number.isFinite(yawRate) ? yawRate : 0) * 0.055, -0.17, 0.17);
}

/**
 * Strike commitment envelope, p = 0..1 through the action.
 * Gather (0..0.28): ease-in pull-back to -0.5 — weight loads.
 * Strike (0.28..0.5): fast ease-out through to +1.08 overshoot.
 * Hold (0.5..0.62): settle 1.08 -> 1.0, extension owned.
 * Recover (0.62..1): smooth return to guard, never a snap.
 * Same overall duration as the old linear envelope, so host
 * action timing (damage windows, combo stamps) is unchanged.
 */
export function strikeEnvelope(p) {
  const t = clamp(p, 0, 1);
  if (t < 0.28) { const u = t / 0.28; return -0.5 * u * u; }
  if (t < 0.5) { const u = (t - 0.28) / 0.22; return -0.5 + 1.58 * (1 - Math.pow(1 - u, 3)); }
  if (t < 0.62) return 1.08 - 0.08 * smooth((t - 0.5) / 0.12);
  return 1 - smooth((t - 0.62) / 0.38);
}

/**
 * Weapon carry by class. The fist the grip attach measures:
 * projectile classes carry forward and TRACK THE AIM (arm
 * pitch follows lookPitch, elbow straightens as the muzzle
 * rises); melee carries a ready guard — blade up, elbow
 * folded, never drooping at the hip. lookPitch + = aiming up
 * (camera-law / weapon-fire convention); upperArmX + = raise
 * forward. weaponPitch is the drawn group's rx offset for the
 * host (barrel -Z: +rx tips the muzzle up).
 */
export function carryLaw({ weaponClass = null, lookPitch = 0, weaponRaise = 0.45 } = {}) {
  const pitch = clamp(lookPitch, -0.85, 0.85);
  const raise = clamp(weaponRaise, 0, 1);
  if (isProjectileWeaponClass(weaponClass)) {
    const twoHand = weaponClass === 'bow' || weaponClass === 'staff' || weaponClass === 'spear';
    return {
      upperArmX: clamp(0.92 + pitch * 0.82, 0.25, 1.65),
      foreFlex: clamp((twoHand ? 0.72 : 0.5) - pitch * 0.28, 0.18, 1.0),
      chestYawShare: 0.42, // shoulders square to the aim
      weaponPitch: pitch * 0.92,
      tracksAim: true,
    };
  }
  return {
    upperArmX: 0.58 + raise * 0.24 + pitch * 0.3,
    foreFlex: 1.18 + raise * 0.32,
    chestYawShare: 0.3,
    weaponPitch: pitch * 0.35,
    tracksAim: false,
  };
}

/** Idle/walk fidget allowed on an arm: the weapon arm is
 *  PINNED to its carry outside recoil/strike (Dec 26 law);
 *  the free arm keeps its life. */
export function armFidgetScale({ weaponHeld = false, isWeaponArm = false } = {}) {
  return weaponHeld && isWeaponArm ? 0 : 1;
}
