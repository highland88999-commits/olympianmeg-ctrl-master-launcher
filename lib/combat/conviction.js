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

/**
 * Courage posture (Merlin, Dec 28 2026 late, screenshot of his
 * hunched T-800: "make my character stand up straight like he's
 * got some courage to him"). The PLAYER character stands tall
 * whatever the roster personality says — spine near vertical,
 * knees near straight, chin level, shoulders square — while
 * NPCs/villains keep their hunched prowls untouched (the host
 * opts in with ctx.courage; only the player's own body does).
 * Personality still reads in gait/breath/arm life; only the
 * slouch is taken out. Derived scales, Merlin to ratify.
 */
export function couragePosture(profile = {}) {
  const lean = Number.isFinite(profile.lean) ? profile.lean : 0.08;
  const crouch = Number.isFinite(profile.crouch) ? profile.crouch : 0.05;
  return {
    lean: clamp(lean * 0.15, 0, 0.025), // spine straight
    crouch: clamp(crouch * 0.25, 0, 0.02), // knees near straight
    headTilt: clamp((profile.headTilt || 0) * 0.2, 0, 0.03), // chin level
    sway: clamp((profile.sway || 0.03) * 0.6, 0.008, 0.03),
    chestLift: 0.05, // chest open, shoulders back (derived)
  };
}

/**
 * Wizard staff combat (Merlin, Dec 28 2026 late: "wizard staff
 * combat review this footage" + YouTube link). HONEST NOTE:
 * the clip could not be fetched from this seat (YouTube 429),
 * so no frame of it was watched; the form below is built from
 * staff-fighting fundamentals (bo staff: rule-of-thirds
 * two-hand grip, power from hips/legs, either end strikes,
 * middle blocks) shaped for a wizard: the orb end leads, the
 * butt end answers, elemental cast rides the thrust. A
 * clip-timed pass is still owed if Merlin wants exact moves.
 *
 * Combo cycle by strike step: overhead strike (push-pull,
 * rear hand to hip) -> horizontal side strike (hip rotation)
 * -> thrust (slides through lead hand, piston drive — the
 * cast) -> figure-eight spin (both ends clear space) -> low
 * sweep. Guarding = middle block: staff vertical/diagonal
 * across the torso, middle third catches. p = 0..1 through
 * the strike; timing rides strikeEnvelope (gather/strike/
 * overshoot/hold/recover) like every committed strike.
 * Returns arm/body targets for the pose driver's staff branch:
 * both arms stay ON the staff (two-hand law), chest/pelvis
 * yaw share the hip drive, stepIn commits the lead leg.
 */
export const STAFF_COMBO = Object.freeze(
  ['overhead', 'side', 'thrust', 'figure-eight', 'low-sweep',
   'bash', 'flurry', 'slam']);
/**
 * Skyrim merge (Merlin, Dec 28 2026 late: "Review Reddit
 * Skyrim staff merge fighting styles"). Reddit itself
 * returned no readable threads from this seat; the merge is
 * from the Skyrim staff-moveset scene those threads discuss
 * (Nexus: Dragon Age Bladestaff MCO, Dynasty Warriors Origins
 * BattleStaff MCO/BFCO, Fighting Mage Staff quarterstaff):
 *  - Normal chain casts escalating bolts, finisher plants a
 *    rune; power attacks escalate splash -> expert bolt ->
 *    master storm -> cloak -> rune -> conjuration (Bladestaff
 *    spell-expansion structure). castTier names the rung so
 *    the elemental system can scale the orb with the form.
 *  - Block-bash and perfect counter: guard, then strike out
 *    of the block (bash move / counter flag).
 *  - Directional power attacks: forward shadow-step dash
 *    thrust, side radial bash, back double-wave slam,
 *    chaotic flurry stance-breaker (BattleStaff list).
 *  - Vanilla Skyrim truth kept: a staff casts from charge,
 *    one hand can cast while the other fights — our two-hand
 *    form is the quarterstaff answer when they close in.
 * Names are ours; no mod assets/animations copied.
 */
export const STAFF_CAST_TIERS = Object.freeze(
  ['bolt', 'bolt', 'bolt', 'bolt', 'rune', 'splash', 'expert', 'master-storm']);
export function staffCombatPose({ step = 0, p = 0, guarding = false,
  power = false, direction = null, counter = false } = {}) {
  const move = counter ? 'bash' : STAFF_COMBO[((Math.round(step) % STAFF_COMBO.length)
    + STAFF_COMBO.length) % STAFF_COMBO.length];
  if (guarding) {
    return {
      move: 'middle-block', e: 0, guarding: true, castTier: 'ward',
      weaponArmX: 0.72, weaponArmZ: 0.18, weaponFlex: 1.05,
      freeArmX: 0.58, freeArmZ: -0.3, freeFlex: 1.2,
      chestYaw: 0.22, pelvisYaw: 0.1, spinePitch: 0.03,
      stepIn: 0.08, crouchDip: 0.05, staffRoll: 0.5,
    };
  }
  const e = strikeEnvelope(p);
  const hit = Math.max(0, e); const gather = Math.max(0, -e);
  const stepIdx = ((Math.round(step) % STAFF_COMBO.length)
    + STAFF_COMBO.length) % STAFF_COMBO.length;
  const base = {
    move, e, guarding: false,
    castTier: STAFF_CAST_TIERS[stepIdx],
    power: !!power, counter: !!counter, direction: direction || null,
    weaponArmX: 0.7, weaponArmZ: 0.1, weaponFlex: 0.9,
    freeArmX: 0.6, freeArmZ: -0.25, freeFlex: 1.1,
    chestYaw: 0, pelvisYaw: 0, spinePitch: 0.04,
    stepIn: hit * 0.22, crouchDip: gather * 0.06 + hit * 0.03,
    staffRoll: 0,
  };
  if (move === 'overhead') {
    // Raise high on the gather, chop down through the target;
    // rear (free) hand pulls to the hip — push-pull power.
    return { ...base,
      weaponArmX: 0.7 + gather * 1.5 + hit * 0.75,
      weaponFlex: 0.9 + gather * 0.5 - hit * 0.55,
      freeArmX: 0.6 + gather * 1.1 - hit * 0.45,
      freeFlex: 1.1 + gather * 0.3 + hit * 0.5,
      spinePitch: 0.04 - gather * 0.12 + hit * 0.22,
      chestYaw: hit * 0.12, pelvisYaw: hit * 0.08 };
  }
  if (move === 'side') {
    // Horizontal rib strike: hips rotate through, staff level.
    return { ...base,
      weaponArmX: 0.85 + hit * 0.25, weaponArmZ: 0.1 + gather * 0.7 - hit * 0.55,
      weaponFlex: 0.95 - hit * 0.4,
      freeArmX: 0.75 + hit * 0.2, freeArmZ: -0.25 - gather * 0.4 + hit * 0.5,
      freeFlex: 1.15 - hit * 0.35,
      chestYaw: -gather * 0.45 + hit * 0.55,
      pelvisYaw: -gather * 0.3 + hit * 0.4,
      staffRoll: hit * 0.9 };
  }
  if (move === 'thrust') {
    // Piston thrust / cast: rear hand drives, lead hand steers,
    // body steps in behind the orb end.
    return { ...base,
      weaponArmX: 0.7 - gather * 0.35 + hit * 0.85,
      weaponFlex: 0.9 + gather * 0.45 - hit * 0.7,
      freeArmX: 0.6 - gather * 0.2 + hit * 0.7,
      freeFlex: 1.1 + gather * 0.3 - hit * 0.55,
      spinePitch: 0.04 + hit * 0.16,
      chestYaw: hit * 0.18, pelvisYaw: hit * 0.12,
      stepIn: hit * 0.34 };
  }
  if (move === 'figure-eight') {
    // Infinity spin clearing space: arms cross and uncross,
    // staff rolls a full turn through the strike.
    const cross = Math.sin(clamp(p, 0, 1) * Math.PI);
    return { ...base,
      weaponArmX: 0.8 + cross * 0.45, weaponArmZ: 0.1 + cross * 0.65,
      weaponFlex: 0.9 - cross * 0.3,
      freeArmX: 0.7 + cross * 0.4, freeArmZ: -0.25 - cross * 0.65,
      freeFlex: 1.1 - cross * 0.3,
      chestYaw: Math.sin(clamp(p, 0, 1) * Math.PI * 2) * 0.4,
      pelvisYaw: Math.sin(clamp(p, 0, 1) * Math.PI * 2) * 0.25,
      staffRoll: clamp(p, 0, 1) * Math.PI * 2,
      stepIn: cross * 0.12 };
  }
  if (move === 'bash' || counter) {
    // Block-bash / perfect counter: staff punched out of the
    // middle block, middle third first, short and spiteful.
    return { ...base, move: counter ? 'counter' : 'bash',
      castTier: counter ? 'expert' : 'splash',
      weaponArmX: 0.72 - gather * 0.2 + hit * 0.55,
      weaponArmZ: 0.18 - hit * 0.1, weaponFlex: 1.05 - hit * 0.45,
      freeArmX: 0.58 - gather * 0.15 + hit * 0.5,
      freeArmZ: -0.3 + hit * 0.12, freeFlex: 1.2 - hit * 0.45,
      spinePitch: 0.03 + hit * 0.14, stepIn: hit * 0.3,
      staffRoll: 0.5 - hit * 0.5 };
  }
  if (move === 'flurry') {
    // Chaotic flurry: both ends alternate fast, stance-breaker.
    const alt = Math.sin(clamp(p, 0, 1) * Math.PI * 4);
    return { ...base,
      weaponArmX: 0.85 + alt * 0.4, weaponArmZ: 0.1 + alt * 0.5,
      weaponFlex: 0.85 - Math.abs(alt) * 0.3,
      freeArmX: 0.75 - alt * 0.4, freeArmZ: -0.25 - alt * 0.5,
      freeFlex: 1.05 - Math.abs(alt) * 0.3,
      chestYaw: alt * 0.5, pelvisYaw: alt * 0.32,
      staffRoll: clamp(p, 0, 1) * Math.PI * 4,
      stepIn: hit * 0.18 };
  }
  if (move === 'slam') {
    // Double-wave slam finisher: rise tall, slam the orb end
    // down, master-storm cast on impact.
    return { ...base,
      weaponArmX: 0.7 + gather * 1.7 + hit * 0.55,
      weaponFlex: 0.9 + gather * 0.55 - hit * 0.6,
      freeArmX: 0.6 + gather * 1.35 - hit * 0.4,
      freeFlex: 1.1 + gather * 0.35 + hit * 0.55,
      spinePitch: 0.04 - gather * 0.16 + hit * 0.3,
      chestYaw: hit * 0.1, pelvisYaw: hit * 0.06,
      stepIn: hit * 0.26, crouchDip: gather * 0.04 + hit * 0.09 };
  }
  // low-sweep: sink and sweep the legs, butt end low.
  return { ...base,
    weaponArmX: 0.55 + hit * 0.3, weaponArmZ: 0.1 + gather * 0.55 - hit * 0.7,
    weaponFlex: 1.0 - hit * 0.3,
    freeArmX: 0.5 + hit * 0.25, freeArmZ: -0.25 - gather * 0.3 + hit * 0.55,
    freeFlex: 1.2 - hit * 0.3,
    chestYaw: -gather * 0.35 + hit * 0.5,
    pelvisYaw: -gather * 0.25 + hit * 0.38,
    spinePitch: 0.1 + hit * 0.14,
    crouchDip: 0.06 + gather * 0.05 + hit * 0.08,
    staffRoll: -hit * 0.8 };
}
