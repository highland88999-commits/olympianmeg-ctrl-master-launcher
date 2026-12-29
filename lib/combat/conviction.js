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
  const pace = clamp(v / REFERENCE_SPEED_MPS, 0, 24);
  // FLASH RUN (Merlin Dec 29: "when they run, make them run
  // like the flash"): sprint form is a sprinter's — long
  // stride, high knee drive, elbows locked ~90 degrees
  // pumping cheek-to-hip, chest tall leaning from the
  // ANKLES not the waist (no slouch, chin level), flight
  // phase between footfalls. flash 0..1 ramps sprint->super
  // (pace 1.6..4); cadence caps so legs blur-read instead of
  // strobing, stride length + lean + pump take the rest.
  const flash = smooth((pace - 1.6) / 2.4);
  const cadenceScale = pace === 0 ? 0
    : Math.min(3.1, Math.pow(Math.min(pace, 6), 0.72) + flash * 0.55);
  const ampScale = clamp(0.72 + Math.min(pace, 4) * 0.34 + flash * 0.35, 0.72, 2.15);
  const amp = Math.min(1.08, Math.max(0.12, gaitAmp) * ampScale);
  return {
    speed: v,
    pace,
    flash,
    phaseRate: gaitHz * Math.PI * cadenceScale, // rad/s of stridePhase
    amp,
    ampScale,
    // Ankle lean: upright creep, committed sprint, Flash drive.
    // Head counter in the driver keeps chin level — never slouch.
    lean: clamp((pace - 0.55) * 0.11, 0, 0.24) + flash * 0.14,
    armSwingScale: clamp(0.8 + Math.min(pace, 4) * 0.42 + flash * 0.8, 0.8, 3.1),
    // Elbow pump: flex base rises to a sprinter's right angle.
    armPumpFlex: 0.5 + flash * 1.05,
    kneeDrive: 0.95 + flash * 0.85, // calf fold multiplier
    flight: flash, // airborne beat between strides (bob shape)
    bobScale: clamp(0.8 + Math.min(pace, 4) * 0.5 + flash * 0.7, 0.8, 3.2),
    sprinting: pace > 1.6,
  };
}

/**
 * JOHN WICK WALK (Merlin Dec 29: "walking walk like John
 * Wick"): purposeful stride, shoulders rolling with intent,
 * head scanning the room, suit-coat sway at the hips,
 * weapon-ready hands carried half-raised, courage upright —
 * never a slouch, never a hurry. Walk band only; sprint
 * hands over to the Flash form above. Pure numbers, t =
 * seconds, phase = stride phase.
 */
export function wickWalkLaw({ speed, tSeconds = 0, phase = 0 } = {}) {
  const v = Number.isFinite(speed) ? Math.abs(speed) : REFERENCE_SPEED_MPS;
  const pace = v / REFERENCE_SPEED_MPS;
  const band = smooth((pace - 0.35) / 0.45) * (1 - smooth((pace - 1.55) / 0.5));
  const t = Number(tSeconds) || 0;
  return {
    band, // 0..1 Wick walk strength
    lean: 0.035 * band, // intent, from the ankles
    shoulderRoll: Math.sin(phase) * 0.09 * band,
    coatSway: Math.sin(phase - 0.9) * 0.07 * band, // lagged hip/coat swing
    headScanYaw: (Math.sin(t * 0.55) * 0.34 + Math.sin(t * 0.23 + 1.7) * 0.18) * band,
    handReadyFlex: 0.55 * band, // forearms half-raised, ready
    strideAmp: 1 + 0.18 * band, // purposeful, longer than a stroll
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
    lean: clamp(lean * 0.08, 0, 0.012), // spine straight (Dec29: stacking killed)
    crouch: clamp(crouch * 0.25, 0, 0.02), // knees near straight
    headTilt: 0, // chin level, NO forced tilt (Dec29 heads-down)
    sway: clamp((profile.sway || 0.03) * 0.6, 0.008, 0.03),
    chestLift: 0.09, // chest open, shoulders back (derived)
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

/**
 * GUN PLAY (Merlin, Dec 28 2026 late: "Watch this for gun play
 * training (frame by frame)" + YouTube ruMjQp3gdAg @2:57).
 * HONEST NOTE: the clip could not be fetched from this seat
 * (YouTube fetch failed, same block as the staff clip), so no
 * frame of it was watched. The form below is professional
 * gun-handling fundamentals — the things frame-by-frame study
 * of any good shooter shows — and a clip-timed pass is still
 * owed if Merlin wants exact moves from that footage:
 *  - Grip: BOTH hands on the gun. Support hand wraps the
 *    firing hand, support elbow drives forward, firing elbow
 *    soft — the gun is clamped, not dangled one-handed while
 *    the free arm hangs/swings (the old carry's tell).
 *  - Stance: squared athletic stance, weight forward on the
 *    balls of the feet, knees bent, hips square to target,
 *    shoulders rolled forward — recoil is absorbed by the
 *    whole platform, head stays up and still.
 *  - Presentation: gun comes UP to the eye line (sights to
 *    the eye, never head dropped to the gun); ADS = full
 *    extension + cheek weld line, hip/low-ready = muzzle
 *    depressed, elbows tucked (retention).
 *  - Recoil recovery: muzzle flips up a bit (Dec 28 law) and
 *    RETURNS to the same sight picture — fast rise, driven
 *    return, tiny settle, never a sine wander and never down
 *    past the target. Controlled pair: second shot rides the
 *    return, same platform.
 *  - Movement: upper body is a turret — level, isolated —
 *    while legs do heel-toe work underneath; shooting on the
 *    move shortens stride, drops the hips, muzzle stays on
 *    target through the step cycle.
 *  - Transitions: eyes snap first, gun follows, hips drive
 *    the swing and brake it — no arm-only waving.
 * Pure math; derived angles Merlin's to ratify by phone.
 */
export const GUN_CLASSES = Object.freeze(['firearm', 'native']);
export function isGunClass(weaponClass) { return GUN_CLASSES.includes(weaponClass); }

/** Recoil recovery curve 0..1 at shot age: fast flip (0..0.35),
 *  driven return (0.35..0.8), settle to exactly 0 by 1 — the
 *  sights come back to the SAME picture. Never negative. */
export function recoilRecovery(ageS, seconds = 0.22) {
  const t = clamp((Number.isFinite(ageS) ? ageS : 1) / Math.max(0.05, seconds), 0, 1);
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.35) { const u = t / 0.35; return 1 - Math.pow(1 - u, 3); }
  if (t < 0.8) { const u = (t - 0.35) / 0.45; return 1 - 0.92 * (u * u * (3 - 2 * u)); }
  const u = (t - 0.8) / 0.2; return 0.08 * (1 - u);
}

export function gunplayPose({ ads = 0, speed = 0, shotAgeS = 99, lookPitch = 0 } = {}) {
  const a = clamp(ads, 0, 1);                    // 0 low-ready/hip, 1 sights
  const v = Math.abs(Number.isFinite(speed) ? speed : 0);
  const moving = clamp(v / 4.2, 0, 1);
  const pitch = clamp(lookPitch, -0.85, 0.85);
  const rec = recoilRecovery(shotAgeS);
  return {
    // Firing arm: extension grows to full press-out at ADS,
    // elbow softens (never locked straight, never chicken-wing)
    weaponArmX: clamp(0.78 + a * 0.34 + pitch * 0.82, 0.3, 1.7),
    weaponFlex: clamp(0.62 - a * 0.34 - pitch * 0.2, 0.16, 0.85),
    // Support arm ON the gun: reaches across to the grip,
    // elbow driven forward/down — clamp, not decoration
    supportArmX: clamp(0.72 + a * 0.36 + pitch * 0.78, 0.3, 1.65),
    supportFlex: clamp(0.78 - a * 0.4 - pitch * 0.18, 0.2, 0.95),
    supportAcross: 0.42 + a * 0.18,              // hand wraps to centreline
    // Platform: squared hips/shoulders, weight forward,
    // knees bent deeper on the move, head up behind sights
    chestSquare: 0.85,                            // shoulders to target
    spinePitch: 0.02 + a * 0.015 + moving * 0.01, // total chain pitch, not per-bone (Dec29 slouch)
    crouchDip: 0.03 + moving * 0.045 + a * 0.015,
    headUp: 0.04 + a * 0.06,                             // sights to eye, chin level
    // Turret isolation: upper-body bob/sway damped while aiming
    turretDamp: 1 - a * 0.55 - moving * a * 0.2,
    strideShorten: 1 - a * moving * 0.35,         // heel-toe short steps
    // Recoil: flip up a bit, driven return, platform absorbs
    recoil: rec,
    muzzleFlip: rec * 0.12,
    elbowAbsorb: rec * 0.3,
    chestAbsorb: rec * 0.03,
    // Low-ready retention: muzzle depressed, elbows tucked
    muzzleDepress: (1 - a) * 0.18,
  };
}

/**
 * AXE FIGHTING (Merlin, Dec 28 2026 late: "For axe fighting
 * styles, use this [YouTube 3CIYzLVK28c] frame by frame for
 * training"). HONEST NOTE: the clip could not be fetched from
 * this seat (YouTube 429, same block as the staff/gun clips),
 * so no frame of it was watched. The form below is axe
 * fundamentals — what frame-by-frame study of any real axe
 * work shows — and a clip-timed pass is still owed if Merlin
 * wants exact moves from that footage:
 *  - The head is the weapon: mass sits at the far end, so an
 *    axe is swung, never fenced. Gather is longer, the arc
 *    commits, follow-through overshoots and recovery DRAGS —
 *    you cannot stop a moving axe head, you ride it around
 *    into the next cut (backhand return rides the momentum).
 *  - Edge alignment: the edge leads the arc plane the whole
 *    way (axeRoll), wrist locked at impact; a flat hit is a
 *    slap, not a chop.
 *  - Grip slides: choke up the haft for guard/control, slide
 *    to the pommel at full extension for reach (gripSlide).
 *  - The beard hooks: catch a shield rim / weapon / limb and
 *    PULL it open, then chop the gap (hook-pull).
 *  - Close work is haft work: butt-end strike and haft block
 *    (haft vertical, head up, free hand braces the shaft) —
 *    never block edge-on-edge, the haft takes it.
 *  - Hips and step drive every cut; the free arm counter-
 *    swings for balance, it does not hang.
 * Combo cycle: overhead chop -> diagonal forehand (shoulder
 * to opposite hip) -> backhand return on the momentum ->
 * horizontal sweep -> low leg chop -> hook-pull -> haft-butt.
 * Guarding = haft block; counter = chop out of the block.
 * Pure math; derived angles Merlin's to ratify by phone.
 */
export const AXE_COMBO = Object.freeze(
  ['overhead', 'diagonal', 'backhand', 'sweep', 'leg-chop',
   'hook-pull', 'haft-butt']);
export function axeCombatPose({ step = 0, p = 0, guarding = false,
  counter = false } = {}) {
  const stepIdx = ((Math.round(step) % AXE_COMBO.length)
    + AXE_COMBO.length) % AXE_COMBO.length;
  const move = counter ? 'counter' : AXE_COMBO[stepIdx];
  if (guarding) {
    // Haft block: shaft vertical across the body, head up,
    // choked-up grip, free hand braced on the haft.
    return {
      move: 'haft-block', e: 0, guarding: true,
      weaponArmX: 0.66, weaponArmZ: 0.14, weaponFlex: 1.12,
      freeArmX: 0.6, freeArmZ: -0.18, freeFlex: 1.25,
      chestYaw: 0.18, pelvisYaw: 0.08, spinePitch: 0.05,
      stepIn: 0.06, crouchDip: 0.06,
      axeRoll: 0.35, gripSlide: -0.3, momentum: 0,
    };
  }
  const e = strikeEnvelope(p);
  const hit = Math.max(0, e); const gather = Math.max(0, -e);
  const base = {
    move, e, guarding: false, counter: !!counter,
    weaponArmX: 0.68, weaponArmZ: 0.12, weaponFlex: 0.95,
    freeArmX: 0.5, freeArmZ: -0.3, freeFlex: 0.9,
    chestYaw: 0, pelvisYaw: 0, spinePitch: 0.05,
    stepIn: hit * 0.26, crouchDip: gather * 0.07 + hit * 0.04,
    axeRoll: 0, gripSlide: hit * 0.35, // slide to pommel at reach
    momentum: hit, // head-heavy: recovery drags, next cut rides it
  };
  if (move === 'overhead' || move === 'counter') {
    // Split chop: tall gather, whole body falls into it,
    // edge plane vertical (roll 0), deep follow-through.
    return { ...base,
      weaponArmX: 0.68 + gather * 1.65 + hit * 0.85,
      weaponFlex: 0.95 + gather * 0.55 - hit * 0.65,
      freeArmX: 0.5 + gather * 0.7 - hit * 0.55,
      freeArmZ: -0.3 - hit * 0.25, freeFlex: 0.9 + hit * 0.4,
      spinePitch: 0.05 - gather * 0.14 + hit * 0.3,
      chestYaw: hit * 0.1, pelvisYaw: hit * 0.07,
      stepIn: hit * 0.32, crouchDip: gather * 0.05 + hit * 0.1 };
  }
  if (move === 'diagonal') {
    // Forehand diagonal: shoulder to opposite hip, hips
    // unwind through, edge plane diagonal (roll follows).
    return { ...base,
      weaponArmX: 0.8 + gather * 0.9 + hit * 0.55,
      weaponArmZ: 0.12 + gather * 0.75 - hit * 0.6,
      weaponFlex: 1.0 + gather * 0.3 - hit * 0.55,
      freeArmX: 0.55 - hit * 0.4, freeArmZ: -0.3 - gather * 0.2 - hit * 0.3,
      chestYaw: -gather * 0.5 + hit * 0.6,
      pelvisYaw: -gather * 0.34 + hit * 0.42,
      spinePitch: 0.05 + hit * 0.18,
      axeRoll: -gather * 0.4 + hit * 0.85 };
  }
  if (move === 'backhand') {
    // Momentum return: no fresh gather — the head comes back
    // around on its own weight, hips reverse, edge flips.
    return { ...base,
      weaponArmX: 0.85 + hit * 0.4,
      weaponArmZ: 0.12 - gather * 0.6 + hit * 0.65,
      weaponFlex: 0.9 - hit * 0.4,
      freeArmX: 0.5 + hit * 0.45, freeArmZ: -0.3 + hit * 0.35,
      chestYaw: gather * 0.45 - hit * 0.55,
      pelvisYaw: gather * 0.3 - hit * 0.38,
      spinePitch: 0.05 + hit * 0.12,
      axeRoll: gather * 0.8 - hit * 0.85 };
  }
  if (move === 'sweep') {
    // Horizontal sweep at rib height: level arc, full hip
    // rotation, free arm thrown back as counterweight.
    return { ...base,
      weaponArmX: 0.88 + hit * 0.2,
      weaponArmZ: 0.12 + gather * 0.85 - hit * 0.75,
      weaponFlex: 0.95 - hit * 0.5,
      freeArmX: 0.45 - hit * 0.5, freeArmZ: -0.3 - hit * 0.4,
      chestYaw: -gather * 0.55 + hit * 0.68,
      pelvisYaw: -gather * 0.38 + hit * 0.46,
      axeRoll: hit * 1.35, stepIn: hit * 0.3 };
  }
  if (move === 'leg-chop') {
    // Low chop: sink, cut across the shin/knee line, head
    // finishes low — recovery climbs out on the momentum.
    return { ...base,
      weaponArmX: 0.6 + gather * 0.6 + hit * 0.5,
      weaponArmZ: 0.12 + gather * 0.6 - hit * 0.55,
      weaponFlex: 1.05 - hit * 0.45,
      freeArmX: 0.55 + hit * 0.3, freeArmZ: -0.3 - hit * 0.2,
      chestYaw: -gather * 0.4 + hit * 0.5,
      pelvisYaw: -gather * 0.28 + hit * 0.34,
      spinePitch: 0.08 + hit * 0.22,
      crouchDip: 0.05 + gather * 0.04 + hit * 0.12,
      axeRoll: -hit * 0.6, stepIn: hit * 0.34 };
  }
  if (move === 'hook-pull') {
    // Beard hook: reach out, catch, and PULL toward the hip —
    // opens the guard for the next cut. Short step back-in.
    return { ...base,
      weaponArmX: 0.68 + hit * 0.75 - gather * 0.2,
      weaponArmZ: 0.12 + hit * 0.3,
      weaponFlex: 0.95 - hit * 0.55 + gather * 0.4,
      freeArmX: 0.5 + hit * 0.35, freeArmZ: -0.3 + hit * 0.15,
      chestYaw: hit * 0.28, pelvisYaw: hit * 0.18,
      spinePitch: 0.05 + hit * 0.1 - gather * 0.06,
      axeRoll: hit * 1.9, gripSlide: hit * 0.15,
      stepIn: hit * 0.18 };
  }
  // haft-butt: close work — butt end punched out, choked
  // grip, head cocked back over the shoulder ready to chop.
  return { ...base,
    weaponArmX: 0.68 - gather * 0.25 + hit * 0.8,
    weaponArmZ: 0.12 - hit * 0.08,
    weaponFlex: 1.1 - hit * 0.6,
    freeArmX: 0.55 + hit * 0.3, freeArmZ: -0.3 + hit * 0.1,
    spinePitch: 0.05 + hit * 0.16,
    chestYaw: hit * 0.14, pelvisYaw: hit * 0.09,
    axeRoll: -0.5 + hit * 0.5, gripSlide: -0.3,
    stepIn: hit * 0.36 };
}

/**
 * LIGHTSABER DUEL TRAINING (Merlin, Dec 28 2026 late: "For
 * light saber duels and handling, body [motions], frame watch
 * this" + YouTube 8TqfOYYOWAE "All Lightsaber Duels In Star
 * Wars", 36:42, first chapter Qui-Gon vs Maul; "when you're
 * done, your training of all models should be intact").
 * HONEST NOTE: the browser sampling of that compilation was
 * still running in the parent seat when this staged, and no
 * frame was watched from THIS seat. The body law below is
 * duel structure — what sampled duels consistently show —
 * and a clip-timed pass is still owed once the sampling
 * returns, if Merlin wants exact exchanges:
 *  - Two hands on ONE hilt for power cuts and the guard;
 *    one hand only to flourish, reach, or push. The free
 *    hand never holds a second weapon (one-weapon law) — it
 *    joins the hilt or counter-balances outside the torso.
 *  - The blade never stops: between exchanges it flourishes
 *    (wrist roll, bladeRoll) so the next cut starts already
 *    moving; a parked blade is a dead duelist.
 *  - Feet first: spin is a STEP (body turns through, blade
 *    carries), lunges commit the lead leg, retreats give
 *    ground in the guard instead of leaning away.
 *  - Parry is a BEAT, not a wall: blade meets blade off-line
 *    and the riposte rides the same motion (counter).
 *  - Locks end in a shove: chest drives through the bind,
 *    stepIn spikes, then space buys the next swing.
 *  - Weightless blade, heavy body: no axe-style gather —
 *    cuts start fast from the flourish, hips still drive,
 *    recovery flows into guard/flourish, never a drag.
 * Combo body cycle (8 exchanges, rides over the saber-flow
 * style combo in sword-operator — damage/tempo untouched):
 * diagonal cut -> reverse cut -> spin step -> lock shove ->
 * parry beat -> low sweep -> overhead -> thrust riposte.
 * Guarding = two-hand high guard; counter = parry-riposte;
 * airborne = vaulting arc. Pure math; derived angles
 * Merlin's to ratify by phone.
 */
export const SABER_DUEL_COMBO = Object.freeze(
  ['diagonal-cut', 'reverse-cut', 'spin-step', 'lock-shove',
   'parry-beat', 'low-sweep', 'overhead', 'thrust-riposte']);
export function saberDuelPose({ step = 0, p = 0, guarding = false,
  counter = false, airborne = false } = {}) {
  const stepIdx = ((Math.round(step) % SABER_DUEL_COMBO.length)
    + SABER_DUEL_COMBO.length) % SABER_DUEL_COMBO.length;
  const move = airborne ? 'vaulting-arc'
    : counter ? 'parry-riposte' : SABER_DUEL_COMBO[stepIdx];
  const t = clamp(p, 0, 1);
  if (guarding) {
    // Two-hand high guard: both hands set on the one hilt,
    // blade up in front of the shoulder, weight back ready
    // to give ground, flourish idling so the blade lives.
    return {
      move: 'high-guard', e: 0, guarding: true, twoHand: true,
      weaponArmX: 0.78, weaponArmZ: 0.1, weaponFlex: 1.15,
      freeArmX: 0.7, freeArmZ: -0.12, freeFlex: 1.25,
      chestYaw: 0.16, pelvisYaw: 0.08, spinePitch: 0.02,
      stepIn: -0.06, crouchDip: 0.05,
      bladeRoll: Math.sin(t * Math.PI * 2) * 0.18,
      flourish: 0.35,
    };
  }
  const e = strikeEnvelope(p);
  const hit = Math.max(0, e); const gather = Math.max(0, -e);
  const base = {
    move, e, guarding: false, counter: !!counter,
    twoHand: true, // power cuts are two-hand; flourish frees one
    weaponArmX: 0.75, weaponArmZ: 0.1, weaponFlex: 1.0,
    freeArmX: 0.65, freeArmZ: -0.15, freeFlex: 1.15,
    chestYaw: 0, pelvisYaw: 0, spinePitch: 0.04,
    stepIn: hit * 0.28, crouchDip: gather * 0.04 + hit * 0.03,
    bladeRoll: 0, flourish: gather * 0.6,
  };
  if (move === 'diagonal-cut') {
    return { ...base,
      weaponArmX: 0.75 + gather * 0.7 + hit * 0.45,
      weaponArmZ: 0.1 + gather * 0.55 - hit * 0.5,
      weaponFlex: 1.0 + gather * 0.25 - hit * 0.45,
      freeArmX: 0.65 + gather * 0.55 - hit * 0.3,
      chestYaw: -gather * 0.4 + hit * 0.5,
      pelvisYaw: -gather * 0.26 + hit * 0.34,
      bladeRoll: -gather * 0.5 + hit * 0.6 };
  }
  if (move === 'reverse-cut') {
    // Backhand return rides the flourish — no fresh gather,
    // hips reverse, blade rolls over the top.
    return { ...base,
      weaponArmX: 0.8 + hit * 0.35,
      weaponArmZ: 0.1 - gather * 0.5 + hit * 0.55,
      weaponFlex: 0.95 - hit * 0.4,
      freeArmX: 0.6 + hit * 0.4, freeArmZ: -0.15 + hit * 0.2,
      chestYaw: gather * 0.38 - hit * 0.48,
      pelvisYaw: gather * 0.24 - hit * 0.32,
      bladeRoll: gather * 0.6 - hit * 0.7 };
  }
  if (move === 'spin-step' || move === 'vaulting-arc') {
    // The spin is the step: body turns through once, blade
    // carries level, one hand frees for balance mid-turn.
    const turn = Math.sin(t * Math.PI);
    return { ...base, twoHand: false,
      weaponArmX: 0.85 + turn * 0.3, weaponArmZ: 0.1 + turn * 0.4,
      weaponFlex: 0.9 - turn * 0.35,
      freeArmX: 0.55 - turn * 0.35, freeArmZ: -0.15 - turn * 0.45,
      freeFlex: 0.8,
      chestYaw: Math.sin(t * Math.PI * 2) * 0.55,
      pelvisYaw: Math.sin(t * Math.PI * 2) * 0.38,
      spinePitch: 0.04 + turn * 0.08,
      stepIn: turn * 0.34, crouchDip: 0.03 + turn * 0.05,
      bladeRoll: t * Math.PI * 2, flourish: 1 };
  }
  if (move === 'lock-shove') {
    // Bind then shove: chest drives through the lock, both
    // hands on the hilt, step spikes, space buys the swing.
    return { ...base,
      weaponArmX: 0.7 - gather * 0.15 + hit * 0.65,
      weaponFlex: 1.15 - hit * 0.55,
      freeArmX: 0.65 - gather * 0.1 + hit * 0.55,
      freeFlex: 1.25 - hit * 0.5,
      chestYaw: hit * 0.14, pelvisYaw: hit * 0.09,
      spinePitch: 0.03 + hit * 0.2,
      stepIn: hit * 0.42, crouchDip: gather * 0.05 + hit * 0.06,
      bladeRoll: hit * 0.25 };
  }
  if (move === 'parry-beat' || move === 'parry-riposte') {
    // Beat the blade off-line, riposte on the same motion:
    // short deflect across, then point drives through.
    return { ...base,
      weaponArmX: 0.72 + gather * 0.3 + hit * 0.7,
      weaponArmZ: 0.1 + gather * 0.6 - hit * 0.25,
      weaponFlex: 1.1 - hit * 0.6,
      freeArmX: 0.62 + hit * 0.35, freeArmZ: -0.15 + hit * 0.1,
      chestYaw: -gather * 0.3 + hit * 0.3,
      pelvisYaw: -gather * 0.2 + hit * 0.2,
      spinePitch: 0.03 + hit * 0.14,
      stepIn: hit * 0.36,
      bladeRoll: gather * 0.8 - hit * 0.4 };
  }
  if (move === 'low-sweep') {
    // Sink and sweep the legs, blade low but tip clear of
    // the floor, recovery climbs back into the flourish.
    return { ...base,
      weaponArmX: 0.58 + hit * 0.35,
      weaponArmZ: 0.1 + gather * 0.6 - hit * 0.65,
      weaponFlex: 1.0 - hit * 0.35,
      freeArmX: 0.55 + hit * 0.25, freeArmZ: -0.15 - hit * 0.25,
      chestYaw: -gather * 0.42 + hit * 0.55,
      pelvisYaw: -gather * 0.28 + hit * 0.36,
      spinePitch: 0.08 + hit * 0.16,
      crouchDip: 0.05 + gather * 0.04 + hit * 0.1,
      bladeRoll: -hit * 0.9, stepIn: hit * 0.3 };
  }
  if (move === 'overhead') {
    // Two-hand overhead: tall cock behind the head, whole
    // body falls through, follow stops tip-up.
    return { ...base,
      weaponArmX: 0.75 + gather * 1.2 + hit * 0.6,
      weaponFlex: 1.0 + gather * 0.4 - hit * 0.55,
      freeArmX: 0.65 + gather * 1.0 - hit * 0.35,
      freeFlex: 1.15 + gather * 0.3 + hit * 0.35,
      spinePitch: 0.04 - gather * 0.12 + hit * 0.26,
      chestYaw: hit * 0.1, pelvisYaw: hit * 0.07,
      stepIn: hit * 0.34, crouchDip: gather * 0.04 + hit * 0.08,
      bladeRoll: hit * 0.15 };
  }
  // thrust-riposte: point first, lunge behind it, free hand
  // back as counterweight — fencing line, duel finish.
  return { ...base, twoHand: false,
    weaponArmX: 0.75 - gather * 0.25 + hit * 0.85,
    weaponFlex: 1.0 + gather * 0.35 - hit * 0.7,
    freeArmX: 0.6 - hit * 0.55, freeArmZ: -0.15 - hit * 0.35,
    freeFlex: 0.85,
    chestYaw: hit * 0.34, pelvisYaw: hit * 0.22,
    spinePitch: 0.04 + hit * 0.18,
    stepIn: hit * 0.44, crouchDip: hit * 0.06,
    bladeRoll: -hit * 0.2 };
}

/** COMBAT RIGHT (Merlin Dec 29 footage 241s: slouched, heads
 * down, bullets wrong). Research applied: frame data
 * startup/active/recovery, pose-table breakdown keys tweened
 * (never linear), 3-bone spine chain twist/pitch shares,
 * head look-at joint control, analytic two-bone IK for hands
 * on grip / feet planted, FK authored + IK contact layer. */
export function frameData(phase) {
  const p = clamp(phase, 0, 1);
  return {
    phase: p,
    stage: p < 0.28 ? 'startup' : p < 0.62 ? 'active' : 'recovery',
    startup: clamp(p / 0.28, 0, 1),
    active: clamp((p - 0.28) / 0.34, 0, 1),
    recovery: clamp((p - 0.62) / 0.38, 0, 1),
    envelope: strikeEnvelope(p),
  };
}
/** Pose table tween: keys [[phase,value]...], smoothstep
 * between breakdown keys (fast arcs get keys every ~0.08-0.16
 * phase = 2-4 frames at 30fps in a 0.4s action). */
export function poseTable(keys, phase) {
  const ks = [...keys].sort((a, b) => a[0] - b[0]);
  const p = clamp(phase, ks[0][0], ks[ks.length - 1][0]);
  for (let i = 1; i < ks.length; i++) {
    if (p <= ks[i][0]) {
      const u = (p - ks[i - 1][0]) / Math.max(1e-6, ks[i][0] - ks[i - 1][0]);
      return ks[i - 1][1] + (ks[i][1] - ks[i - 1][1]) * smooth(u);
    }
  }
  return ks[ks.length - 1][1];
}
/** 3 spine bones share twist/pitch: waist .2 spine .35 chest .45. */
export function spineChain({ twist = 0, pitch = 0 } = {}) {
  return {
    waist: { yaw: twist * 0.2, pitch: pitch * 0.2 },
    spine: { yaw: twist * 0.35, pitch: pitch * 0.35 },
    chest: { yaw: twist * 0.45, pitch: pitch * 0.45 },
  };
}
/** Head look-at: eyes/head lead, neck follows, chest assists;
 * courage keeps chin level (upright counter to torso pitch). */
export function headLookAt({ yaw = 0, pitch = 0, torsoPitch = 0, courage = false } = {}) {
  const y = clamp(yaw, -0.85, 0.85), p = clamp(pitch, -0.55, 0.55);
  const upright = courage ? clamp(torsoPitch, 0, 0.2) : 0;
  return {
    chestYaw: y * 0.18, neckYaw: y * 0.37, headYaw: y * 0.45,
    neckPitch: -p * 0.45 - upright * 0.45,
    headPitch: -p * 0.55 - upright * 0.55,
    headTilt: courage ? 0 : undefined,
  };
}
/** Analytic two-bone IK: reach to target distance with segment
 * lengths; returns elbow/knee flex + root pitch offset. Used
 * hands-to-grip and feet-planted (contact layer over FK). */
export function twoBoneIK({ upper = 0.3, fore = 0.28, distance = 0.4 } = {}) {
  const maxReach = (upper + fore) * 0.98;
  const d = clamp(distance, Math.abs(upper - fore) + 0.01, maxReach);
  const cosElbow = clamp((upper * upper + fore * fore - d * d) / (2 * upper * fore), -1, 1);
  const elbow = Math.PI - Math.acos(cosElbow); // flex from straight
  const cosRoot = clamp((upper * upper + d * d - fore * fore) / (2 * upper * d), -1, 1);
  return { distance: d, maxReach, elbowFlex: elbow, rootOffset: Math.acos(cosRoot), planted: distance <= maxReach };
}
/** Bullet visual law: thin tracer, small travelling bullet,
 * speed-true travel, never a thick static bar at target. */
export function bulletFxLaw(distanceM = 10) {
  const d = Math.max(0.1, Number(distanceM) || 10);
  return {
    tracerRadius: 0.012, tracerOpacity: 0.55,
    bulletRadius: 0.018, bulletLength: 0.16,
    travelMs: clamp((d / 180) * 1000, 45, 180),
    speedMps: 180,
  };
}
export function bulletPoint(from, to, ageMs, law = bulletFxLaw(Math.hypot(to[0]-from[0], to[1]-from[1], to[2]-from[2]))) {
  const t = clamp((Number(ageMs) || 0) / law.travelMs, 0, 1);
  const e = 1 - Math.pow(1 - t, 2);
  return [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e];
}
/** ADS weapon scale: gun must not fill lower screen. */
export function adsWeaponScale(ads = 0, base = 1) {
  return base * (1 - clamp(ads, 0, 1) * 0.28);
}
