// lib/kombat/pose-driver.js
//
// STEP 6 — the code pose driver. The Tripo GLBs ship with ZERO
// animation clips, so every fighter is posed in code from its bridge
// movement profile (lib/kombat/loadouts.js movementStyle prose +
// motionClass). One semantic bone map serves all 30 humanoid rigs
// (identical 41-joint Tripo rigs); the 5 creature rigs are
// heterogeneous, so each gets a per-creature chain table written
// against the SANITIZED bone names three.js exposes at load
// (`tripo::Tail_0` in the file arrives as `tripoTail_0`). Rigless
// fighters (Slimer — a 0-joint GLB) are driven at the mesh level:
// float, bob, squash.
//
// Every pose is a TOTAL function: apply() first rewrites every driven
// bone from its captured bind transform, then adds the pose. A pose
// can therefore never leak into the next state — in particular the
// downed (ko) pose exists only while the pose IS 'ko' (Merlin's
// downed-state law, 2026-10-14), and the knockdown fall itself is a
// wrapper rotation the driver eases in/out, never a bone pose.
//
// FLOOR LAW: apply() returns { lift, fall } for the wrapper. lift is
// always >= 0, and while falling, lift is raised analytically from
// the model's bind bbox so the fallen body RESTS ON the floor plane
// instead of clipping through it. Combined with the engines' shared
// ground clamp (lib/kombat/floor.js), no part of a driven fighter
// goes below y=0.
//
// WAVE 6 (characters-everywhere) adds the SEATED family to the
// vocabulary — 'seated' (chair sit: thighs forward, shins hanging,
// hands low at the sides) and 'drive' (seated with legs reaching
// pedals and arms up to a wheel). Surfaces mount the seated figure
// at their seat (the Luge rider reclines the whole mount); the poses
// themselves are pure bone work in the standing frame, and every
// point of the seated figure stays at or above the bind floor —
// thighs swing forward around the pelvis, never through it. The
// seated set is shared vocabulary: Wave 1/2 driving embodiment,
// deferred for exactly this, builds on 'drive'.
//
// ALIVE LAYER (Merlin, Dec 25 2026, phone footage: "Why do the
// character act so dead"): the personality numbers were real but
// too small to read on a phone, and `still` suppressed breathing
// by 85%, so Thanos/Pinhead stood like statues and walkers glided
// with rigid torsos. Every body now keeps a visible life floor —
// breath in chest/shoulders, slow weight shift, head micro-scan,
// staggered arm/elbow drift — while still characters stay slow
// and menacing rather than frozen. Walking adds pelvis/shoulder
// counter-rotation, hip roll, elbow lag, foot roll and a stronger
// bob, and idle<->walk eases through a blend instead of snapping.
//
// This module imports nothing and touches no DOM: bones are any
// objects with { rotation: {x,y,z}, position: {x,y,z} }, so the whole
// driver is headless-testable with fake bones.

import { motionForCharacter } from '../characters/personality-motion.js';
import { recoilUpRadFor } from '../combat/weapon-fire.js';
import { martialPose, spearPose } from '../combat/martial-moves.js';
import { strideLaw, accelLean, turnBank, strikeEnvelope, carryLaw, armFidgetScale, couragePosture, staffCombatPose, gunplayPose, isGunClass, axeCombatPose, saberDuelPose, spineChain, headLookAt, twoBoneIK, wickWalkLaw } from '../combat/conviction.js';

/** Mirror of three.js PropertyBinding.sanitizeNodeName for the names
 *  Tripo emits: whitespace -> '_', then reserved chars stripped. */
export function sanitizeBoneName(name) {
  return String(name).replace(/\s/g, '_').replace(/[^\w-]/g, '');
}

// ---------------------------------------------------------------------
// Humanoid semantic bone map (roles -> sanitized bone names). All 30
// hosted humanoids share this exact joint list (measured from the
// GLBs, Step 6). Axis conventions measured the same way (Euler path,
// the same one this driver writes):
//   thigh.rotation.x +  swings the leg FORWARD (+X, the facing axis)
//   calf.rotation.x  -  bends the knee (shin sweeps back)
//   upperArm.rotation.z: L + raises, R - raises (mirrored T-pose)
//   upperArm.rotation.x + swings the arm forward (punch direction)
//   foreArm.rotation.x + flexes the elbow forward
//   spine.rotation.z +  folds the torso forward/down (hunch)
//   neck.rotation.x  -  nods the head forward
// ---------------------------------------------------------------------
export const HUMANOID_BONE_MAP = {
  pelvis: 'Pelvis',
  waist: 'Waist',
  spine: 'Spine01',
  chest: 'Spine02',
  neck: 'NeckTwist01',
  head: 'Head',
  clavL: 'L_Clavicle',
  upperArmL: 'L_Upperarm',
  foreArmL: 'L_Forearm',
  handL: 'L_Hand',
  clavR: 'R_Clavicle',
  upperArmR: 'R_Upperarm',
  foreArmR: 'R_Forearm',
  handR: 'R_Hand',
  thighL: 'L_Thigh',
  calfL: 'L_Calf',
  footL: 'L_Foot',
  thighR: 'R_Thigh',
  calfR: 'R_Calf',
  footR: 'R_Foot',
};

/** Roles the driver needs for the full pose set. */
export const HUMANOID_REQUIRED_ROLES = Object.keys(HUMANOID_BONE_MAP);

// ---------------------------------------------------------------------
// MIXAMO DIALECT (Hawkins + Operatives wave, 2026-10-22). The 16
// fighters Merlin rigged in Tripo Studio came back on the standard
// 65-joint Mixamo skeleton (mixamorig:*), whose bone names AND local
// rotation axes differ from the Tripo humanoid template above. The
// humanoid driver therefore gets a second bone map plus a per-bone
// axis adapter: a proxy whose rotation reads/writes are remapped
// (axis + sign) onto the real bone, so every pose value the driver
// computes lands on the Mixamo bone in the direction the driver
// means. Bind capture/restore goes through the same proxy, so
// restoration stays exact.
//
// The axis table was MEASURED, not guessed: kinematic probes on the
// real rigs (rotate one bone +0.3 rad per axis, track the chain tip
// in rig space where +X is the fighter's facing):
//   thigh/calf/foot: Mixamo rotation.x + swings the chain BACKWARD
//     (Tripo: forward), and the calf folds backward on x + exactly
//     where the driver writes its fold negative — so all three leg
//     roles map driver x -> real x with sign -1.
//   upper arm: the driver's swing (its x) is the Mixamo arm's z
//     (left arm forward = z -, right arm forward = z +); the
//     driver's raise (its z) is the Mixamo arm's x (+ raises both).
//   forearm: flex is Mixamo x + on both sides (identity).
//   trunk: the driver's fold (its z) is the Mixamo spine's x +
//     (lean forward); its sway (x) maps to real z.
//   neck/head: the driver's nod (its x, negative = forward on
//     Tripo) maps to real x with sign -1 (Mixamo nods forward +).
// ---------------------------------------------------------------------
export const MIXAMO_BONE_MAP = {
  pelvis: 'mixamorigHips', waist: 'mixamorigSpine', spine: 'mixamorigSpine1',
  chest: 'mixamorigSpine2', neck: 'mixamorigNeck', head: 'mixamorigHead',
  clavL: 'mixamorigLeftShoulder', upperArmL: 'mixamorigLeftArm',
  foreArmL: 'mixamorigLeftForeArm', handL: 'mixamorigLeftHand',
  clavR: 'mixamorigRightShoulder', upperArmR: 'mixamorigRightArm',
  foreArmR: 'mixamorigRightForeArm', handR: 'mixamorigRightHand',
  thighL: 'mixamorigLeftUpLeg', calfL: 'mixamorigLeftLeg', footL: 'mixamorigLeftFoot',
  thighR: 'mixamorigRightUpLeg', calfR: 'mixamorigRightLeg', footR: 'mixamorigRightFoot',
};

/** Roles the Mixamo-dialect driver cannot pose without. */
export const MIXAMO_REQUIRED_ROLES = Object.keys(MIXAMO_BONE_MAP);

/** Per role-class axis remap: driver axis -> [real axis, sign]. */
const MIXAMO_AXIS = {
  leg: { x: ['x', -1], y: ['y', 1], z: ['z', 1] },
  fore: { x: ['x', 1], y: ['y', 1], z: ['z', 1] },
  armL: { x: ['z', -1], y: ['y', 1], z: ['x', 1] },
  armR: { x: ['z', 1], y: ['y', 1], z: ['x', -1] },
  trunk: { x: ['z', 1], y: ['y', 1], z: ['x', 1] },
  neck: { x: ['x', -1], y: ['y', 1], z: ['z', 1] },
};
const MIXAMO_ROLE_CLASS = {
  pelvis: 'trunk', waist: 'trunk', spine: 'trunk', chest: 'trunk',
  neck: 'neck', head: 'neck',
  clavL: 'armL', upperArmL: 'armL', clavR: 'armR', upperArmR: 'armR',
  foreArmL: 'fore', handL: 'fore', foreArmR: 'fore', handR: 'fore',
  thighL: 'leg', calfL: 'leg', footL: 'leg', thighR: 'leg', calfR: 'leg', footR: 'leg',
};

/** Wrap a real Mixamo bone so driver-space rotation writes land on
 *  the bone's real axes. Position passes through untouched (the
 *  driver never animates positions, only captures/restores them). */
function adaptMixamoBone(bone, role) {
  const spec = MIXAMO_AXIS[MIXAMO_ROLE_CLASS[role]];
  if (!spec || !bone || !bone.rotation) return bone;
  const real = bone.rotation;
  const rotation = {};
  for (const dAxis of ['x', 'y', 'z']) {
    const [rAxis, sign] = spec[dAxis];
    Object.defineProperty(rotation, dAxis, {
      enumerable: true,
      get() { return sign * real[rAxis]; },
      set(v) { real[rAxis] = sign * v; },
    });
  }
  return { rotation, position: bone.position };
}

// ---------------------------------------------------------------------
// Creature chain tables. Chains run proximal -> distal. Each semantic
// motion names the local Euler axis + sign measured on the real GLB
// (Step 6 measurement pass). Sides are CHARACTER sides (facing +X,
// character-left = -Z); Tripo's L/R labels are unreliable on creature
// rigs, so membership was settled by joint world positions.
//   swing: gait/strike swing of the chain root
//   knee:  bend applied to distal segments during the lift phase
//   raise: arm lift away from the body (arms only)
//   pitch: spine/head fold (bite, hunch)
//   sway:  lateral tail motion (tails only)
// Missing chains are simply not driven (Fang raptor has no tail
// chain — its tail is unrigged flesh that follows the body).
// ---------------------------------------------------------------------
export const CREATURE_TABLES = {
  'q011-xenomorph': {
    fall: 'back',
    armDrop: -0.34,
    spine: { bones: ['tripoSpine_0'], pitch: { axis: 'z', sign: 1 }, sway: { axis: 'x', sign: 1 } },
    head: { bones: ['tripoHead_0', 'tripoHead_1'], pitch: { axis: 'x', sign: 1 } },
    armL: { bones: ['tripo1_Left_Limb_2', 'tripo1_Left_Limb_3', 'tripo1_Left_Limb_4', 'tripo1_Left_Limb_5'], swing: { axis: 'x', sign: -1 }, raise: { axis: 'z', sign: -1 } },
    armR: { bones: ['bone_10', 'bone_11', 'bone_12', 'bone_13'], swing: { axis: 'z', sign: -1 }, raise: { axis: 'x', sign: -1 } },
    armR2: { bones: ['tripo0_Right_Limb_0', 'tripo0_Right_Limb_1', 'tripo0_Right_Limb_2'], swing: { axis: 'x', sign: 1 }, raise: { axis: 'z', sign: 1 } },
    legL: { bones: ['tripo1_Right_Limb_0', 'tripo1_Right_Limb_1', 'tripo1_Right_Limb_2', 'tripo1_Right_Limb_3'], swing: { axis: 'x', sign: 1 }, knee: { axis: 'x', sign: -1 } },
    legR: { bones: ['tripo0_Left_Limb_0', 'tripo0_Left_Limb_1'], swing: { axis: 'x', sign: 1 }, knee: { axis: 'x', sign: -1 } },
    tail: { bones: ['bone_1', 'tripoTail_0'], sway: { axis: 'y', sign: 1 }, lift: { axis: 'x', sign: 1 } },
  },
  'q021-t-rex': {
    fall: 'side',
    armDrop: -0.42,
    spine: { bones: ['tripoSpine_0', 'tripoSpine_1', 'tripoSpine_2'], pitch: { axis: 'z', sign: 1 }, sway: { axis: 'x', sign: 1 } },
    head: { bones: ['tripoHead_0', 'tripoHead_1', 'tripoHead_2', 'tripoHead_3'], pitch: { axis: 'x', sign: 1 } },
    armL: { bones: ['bone_8', 'tripo0_Left_Limb_0', 'tripo0_Left_Limb_1'], swing: { axis: 'x', sign: -1 }, raise: { axis: 'z', sign: -1 } },
    armR: { bones: ['tripo1_Right_Limb_0', 'tripo1_Right_Limb_1', 'tripo1_Right_Limb_2'], swing: { axis: 'x', sign: -1 }, raise: { axis: 'z', sign: -1 } },
    legL: { bones: ['tripo1_Left_Limb_0', 'tripo1_Left_Limb_1', 'tripo1_Left_Limb_2', 'tripo1_Left_Limb_3', 'tripo1_Left_Limb_4'], swing: { axis: 'x', sign: -1 }, knee: { axis: 'x', sign: 1 } },
    legR: { bones: ['bone_19', 'bone_20', 'bone_21', 'bone_22', 'bone_36', 'bone_37', 'bone_38', 'bone_39', 'bone_40', 'bone_41', 'bone_42'], swing: { axis: 'x', sign: -1 }, knee: { axis: 'x', sign: 1 } },
    tail: { bones: ['tripoTail_0', 'tripoTail_1', 'bone_28', 'bone_29'], sway: { axis: 'y', sign: 1 }, lift: { axis: 'x', sign: 1 } },
  },
  'q022-swift-raptor': {
    fall: 'side',
    spine: { bones: ['tripoSpine_0', 'tripoSpine_1'], pitch: { axis: 'x', sign: -1 }, sway: { axis: 'z', sign: 1 } },
    head: { bones: ['tripoHead_0', 'tripoHead_1', 'bone_3', 'bone_4'], pitch: { axis: 'x', sign: 1 } },
    armL: { bones: ['tripo0_Left_Limb_0', 'tripo0_Left_Limb_1', 'tripo0_Left_Limb_2'], swing: { axis: 'x', sign: 1 }, raise: { axis: 'z', sign: -1 } },
    armR: { bones: ['bone_10', 'bone_11', 'bone_12'], swing: { axis: 'x', sign: 1 }, raise: { axis: 'z', sign: 1 } },
    legL: { bones: ['tripo0_Right_Limb_0', 'tripo0_Right_Limb_1', 'tripo0_Right_Limb_2', 'tripo0_Right_Limb_3', 'tripo0_Right_Limb_4'], swing: { axis: 'x', sign: 1 }, knee: { axis: 'x', sign: -1 } },
    legR: { bones: ['tripo1_Right_Limb_0', 'tripo1_Right_Limb_1', 'tripo1_Right_Limb_2', 'tripo1_Right_Limb_3'], swing: { axis: 'x', sign: 1 }, knee: { axis: 'x', sign: -1 } },
    tail: { bones: ['tripoTail_0', 'tripoTail_1', 'tripoTail_2'], sway: { axis: 'y', sign: 1 }, lift: { axis: 'z', sign: 1 } },
  },
  'q023-claw-raptor': {
    fall: 'side',
    spine: { bones: ['tripoSpine_0', 'tripoSpine_1'], pitch: { axis: 'x', sign: 1 }, sway: { axis: 'z', sign: 1 } },
    head: { bones: ['tripoHead_0', 'tripoHead_1', 'tripoHead_2', 'tripoHead_3'], pitch: { axis: 'x', sign: 1 } },
    armL: { bones: ['tripo0_Left_Limb_0', 'tripo0_Left_Limb_1'], swing: { axis: 'x', sign: 1 }, raise: { axis: 'z', sign: -1 } },
    armR: { bones: ['tripo0_Right_Limb_0', 'tripo0_Right_Limb_1'], swing: { axis: 'x', sign: 1 }, raise: { axis: 'z', sign: 1 } },
    legL: { bones: ['tripo1_Left_Limb_0', 'tripo1_Left_Limb_1', 'tripo1_Left_Limb_2', 'tripo1_Left_Limb_3', 'tripo1_Left_Limb_4'], swing: { axis: 'x', sign: -1 }, knee: { axis: 'x', sign: 1 } },
    legR: { bones: ['tripo1_Right_Limb_0', 'tripo1_Right_Limb_1', 'tripo1_Right_Limb_2', 'tripo1_Right_Limb_3', 'tripo1_Right_Limb_4'], swing: { axis: 'x', sign: -1 }, knee: { axis: 'x', sign: 1 } },
    tail: { bones: ['bone_18', 'bone_19', 'tripoTail_0', 'tripoTail_1'], sway: { axis: 'y', sign: 1 }, lift: { axis: 'x', sign: 1 } },
  },
  'q024-fang-raptor': {
    fall: 'side',
    spine: { bones: ['tripoSpine_0', 'tripoSpine_1'], pitch: { axis: 'x', sign: 1 }, sway: { axis: 'z', sign: 1 } },
    head: { bones: ['tripoHead_0', 'tripoHead_1', 'tripoHead_2', 'tripoHead_3'], pitch: { axis: 'x', sign: 1 } },
    armL: { bones: ['tripo0_Left_Limb_0', 'tripo0_Left_Limb_1', 'tripo0_Left_Limb_2'], swing: { axis: 'x', sign: 1 }, raise: { axis: 'z', sign: -1 } },
    armR: { bones: ['tripo0_Right_Limb_0', 'tripo0_Right_Limb_1', 'tripo0_Right_Limb_2', 'tripo0_Right_Limb_3'], swing: { axis: 'x', sign: 1 }, raise: { axis: 'z', sign: 1 } },
    legL: { bones: ['tripo1_Left_Limb_0', 'tripo1_Left_Limb_1', 'tripo1_Left_Limb_2', 'tripo1_Left_Limb_3'], swing: { axis: 'x', sign: -1 }, knee: { axis: 'x', sign: 1 } },
    legR: { bones: ['tripo1_Right_Limb_0', 'tripo1_Right_Limb_1', 'tripo1_Right_Limb_2', 'tripo1_Right_Limb_3'], swing: { axis: 'x', sign: -1 }, knee: { axis: 'x', sign: 1 } },
    tail: { bones: ['bone_27', 'bone_28', 'tripoTail_0', 'tripoTail_1', 'tripoTail_2'], sway: { axis: 'y', sign: 1 }, lift: { axis: 'x', sign: 1 } },
  },
  // Mind Flayer (Hawkins wave, 2026-10-22) — 65-joint Tripo-native
  // radial horror: EVERY chain hangs off tripo::Root (measured
  // hierarchy). The stance pair is the two *_Left_Limb chains whose
  // tips bind at the floor (1_Left on the character's right, 3_Left
  // on its left — the file's local +X reads as character-left after
  // the facing bake); the forward-sweeping mid arms are bone_16..20
  // (right) and bone_36..40 (left); the 0_Right crown chain becomes
  // the second right arm so the crown rears/strikes in arm poses.
  // Axes measured by kinematic probes on the real rig (rotate +0.3
  // rad, track chain tips in rig space). Spine_0 is a lone core bone
  // and the bone_51..56 crown fan each drives only a small local
  // skin patch (skin-centroid probe, 2026-10-22), so their pitch
  // follows the xenomorph convention — the visible motion rides the
  // appendage chains, which ARE measured.
  'q050-mind-flayer': {
    fall: 'back',
    armDrop: -0.28,
    spine: { bones: ['tripoSpine_0'], pitch: { axis: 'z', sign: 1 }, sway: { axis: 'x', sign: 1 } },
    head: { bones: ['bone_51', 'bone_52', 'bone_53', 'bone_54', 'bone_55', 'bone_56'], pitch: { axis: 'x', sign: 1 } },
    armL: { bones: ['bone_36', 'bone_37', 'bone_38', 'bone_39', 'bone_40'], swing: { axis: 'z', sign: 1 }, raise: { axis: 'z', sign: 1 } },
    armR: { bones: ['bone_16', 'bone_17', 'bone_18', 'bone_19', 'bone_20'], swing: { axis: 'y', sign: 1 }, raise: { axis: 'x', sign: 1 } },
    armR2: { bones: ['tripo0_Right_Limb_0', 'tripo0_Right_Limb_1', 'tripo0_Right_Limb_2', 'tripo0_Right_Limb_3', 'tripo0_Right_Limb_4'], swing: { axis: 'z', sign: 1 }, raise: { axis: 'z', sign: -1 } },
    legL: { bones: ['tripo3_Left_Limb_0', 'tripo3_Left_Limb_1', 'tripo3_Left_Limb_2', 'tripo3_Left_Limb_3', 'tripo3_Left_Limb_4'], swing: { axis: 'y', sign: -1 }, knee: { axis: 'z', sign: 1 } },
    legR: { bones: ['tripo1_Left_Limb_0', 'tripo1_Left_Limb_1', 'tripo1_Left_Limb_2', 'tripo1_Left_Limb_3', 'tripo1_Left_Limb_4'], swing: { axis: 'y', sign: 1 }, knee: { axis: 'z', sign: 1 } },
  },
  // Mind Flayer Hybrid — 64-joint Tripo-native. A real head chain
  // exists (bone_15 -> bone_16 -> tripo::Head_0/1, pitch measured
  // {x, +1}); the planted stance pair is 2_Left / 1_Right (both
  // local +X chains — the skeleton is asymmetric), the up-back
  // striking arms are 3_Left / 0_Right, and the front-center
  // bone_49..52 sweeper rides as the second right arm. Axes measured
  // by the same probes; Spine_0 (a lone core bone, small skin patch)
  // follows the family convention.
  'q051-mind-flayer-hybrid': {
    fall: 'back',
    armDrop: -0.28,
    spine: { bones: ['tripoSpine_0'], pitch: { axis: 'z', sign: 1 }, sway: { axis: 'x', sign: 1 } },
    head: { bones: ['bone_15', 'bone_16', 'tripoHead_0', 'tripoHead_1'], pitch: { axis: 'x', sign: 1 } },
    armL: { bones: ['tripo3_Left_Limb_0', 'tripo3_Left_Limb_1', 'tripo3_Left_Limb_2', 'tripo3_Left_Limb_3'], swing: { axis: 'z', sign: 1 }, raise: { axis: 'z', sign: 1 } },
    armR: { bones: ['tripo0_Right_Limb_0', 'tripo0_Right_Limb_1', 'tripo0_Right_Limb_2', 'tripo0_Right_Limb_3'], swing: { axis: 'y', sign: 1 }, raise: { axis: 'x', sign: 1 } },
    armR2: { bones: ['bone_49', 'bone_50', 'bone_51', 'bone_52'], swing: { axis: 'y', sign: 1 }, raise: { axis: 'z', sign: 1 } },
    legL: { bones: ['tripo2_Left_Limb_0', 'tripo2_Left_Limb_1', 'tripo2_Left_Limb_2', 'tripo2_Left_Limb_3', 'tripo2_Left_Limb_4'], swing: { axis: 'y', sign: -1 }, knee: { axis: 'x', sign: 1 } },
    legR: { bones: ['tripo1_Right_Limb_0', 'tripo1_Right_Limb_1', 'tripo1_Right_Limb_2', 'tripo1_Right_Limb_3'], swing: { axis: 'y', sign: 1 }, knee: { axis: 'x', sign: 1 } },
  },
};

/** Rig kind dispatch: creature table wins, then rigless, else humanoid. */
export function rigKindFor(loadout, jointCount) {
  if (!loadout) return 'humanoid';
  if (CREATURE_TABLES[loadout.characterId]) return 'creature';
  if (loadout.rigClass === 'none' || loadout.motionClass === 'floater' || jointCount === 0) return 'rigless';
  return 'humanoid';
}

// ---------------------------------------------------------------------
// Movement profiles: HOW a fighter moves. Jason's slow relentless
// stalk must not read like Freddy's theatrical prowl or Bugs'
// elastic bounce (Merlin's acceptance: "moves like them").
// Since Dec 23 2026 the authority is the personality-motion
// register (lib/characters/personality-motion.js) — every roster
// character researched by name from YouTube fight scenes, with
// idle/gait/strike/hit/win personality numbers. The prose keyword
// rules below remain the fallback for unknown loadouts.
// ---------------------------------------------------------------------
const PROFILE_BASE = {
  bobAmp: 0.016, bobHz: 2.0, gaitHz: 3.1, gaitAmp: 0.52, sway: 0.03,
  lean: 0.08, crouch: 0.05, armSwing: 0.3, weaponRaise: 0.45,
  asym: 0, squash: 0, hover: 0, still: 0,
  // personality layer (register): constant head cock, scanning
  // yaw, idle taunt/gesture, strike tempo, hit flinch, win energy
  headTilt: 0, headScan: 0, idleGesture: 0, strikeSpeed: 1,
  hitFlinch: 1, winEnergy: 0.6,
};

const PROFILE_RULES = [
  [/relentless|inevitable|implacable/i, { bobHz: 1.0, gaitHz: 1.6, gaitAmp: 0.4, bobAmp: 0.01, sway: 0.012, lean: 0.1, armSwing: 0.1, weaponRaise: 0.55 }],
  [/metronom|glide|glides|gliding|smooth,? measured/i, { bobAmp: 0.005, bobHz: 1.1, gaitHz: 1.9, gaitAmp: 0.44, sway: 0.008, lean: 0.05 }],
  [/prowl|hunch/i, { lean: 0.17, crouch: 0.09, sway: 0.055, bobHz: 1.7, gaitHz: 2.6, gaitAmp: 0.5, weaponRaise: 0.8 }],
  [/theatrical|taunt|showman|vaudevill/i, { sway: 0.06, bobAmp: 0.024, weaponRaise: 0.75 }],
  [/lumber|stomp|hulking|heavy,? ground|ponderous/i, { gaitHz: 1.7, gaitAmp: 0.46, bobAmp: 0.026, bobHz: 1.3, sway: 0.045, crouch: 0.04 }],
  [/shamble|lurch|drag(s|ging)? (his|her|its|the)? ?(feet|foot|leg)|undead/i, { asym: 0.4, lean: 0.13, gaitHz: 2.0, gaitAmp: 0.42, sway: 0.05, bobHz: 1.4 }],
  [/military|precision|measured strides|economical/i, { sway: 0.008, lean: 0.03, gaitAmp: 0.5, gaitHz: 3.0, armSwing: 0.22, crouch: 0.03 }],
  [/martial|wushu|kung fu|acrobatic|whirling|ricochet/i, { gaitHz: 3.7, gaitAmp: 0.6, crouch: 0.1, bobHz: 2.6, armSwing: 0.4 }],
  [/bounce|elastic|cartoon|spring/i, { bobAmp: 0.045, bobHz: 3.1, gaitHz: 3.9, gaitAmp: 0.58, squash: 0.06, sway: 0.05 }],
  [/skitter|explodes into motion|freeze/i, { still: 0.55, gaitHz: 4.6, gaitAmp: 0.62, crouch: 0.12, lean: 0.15, bobHz: 2.8 }],
  [/saunter|casual|leans casually/i, { sway: 0.07, bobHz: 1.6, gaitHz: 2.4, lean: 0.04, armSwing: 0.42 }],
  [/stalk/i, { lean: 0.12, gaitHz: 2.2, crouch: 0.08 }],
  [/float|hover|drift|levitat/i, { hover: 0.14, bobAmp: 0.05, bobHz: 1.2, gaitAmp: 0.08, armSwing: 0.15, sway: 0.04 }],
  [/spin|whirlwind/i, { gaitHz: 3.9, bobHz: 3.0, sway: 0.06 }],
  [/shuffle/i, { gaitHz: 1.8, gaitAmp: 0.3, bobHz: 1.2 }],
];

const PROFILE_OVERRIDES = {
  // Jason: the slowest thing in the game. No bounce, no hurry.
  'q002-jason-voorhees': { bobHz: 0.8, bobAmp: 0.008, gaitHz: 1.35, gaitAmp: 0.42, sway: 0.01, lean: 0.11, armSwing: 0.08, weaponRaise: 0.6, crouch: 0.03 },
  // Michael: metronomic glide — almost no vertical life at all.
  'q003-michael-myers': { bobAmp: 0.003, bobHz: 0.9, gaitHz: 1.7, gaitAmp: 0.46, sway: 0.005, lean: 0.05, armSwing: 0.1, weaponRaise: 0.5, crouch: 0.02 },
  // Freddy: hunched prowl, claw up, constant theatrical sway.
  'q001-freddy-krueger': { lean: 0.19, crouch: 0.1, sway: 0.065, bobHz: 1.8, bobAmp: 0.02, gaitHz: 2.7, gaitAmp: 0.52, weaponRaise: 0.9, armSwing: 0.34 },
  // Palpatine barely walks — he glides just above the ground.
  'q016-emperor-palpatine': { hover: 0.1, bobAmp: 0.012, bobHz: 0.9, gaitHz: 1.6, gaitAmp: 0.14, lean: 0.14, crouch: 0.1, sway: 0.02, weaponRaise: 0.3 },
};

export function movementProfile(loadout) {
  const p = { ...PROFILE_BASE };
  const style = (loadout && loadout.movementStyle) || '';
  for (const [re, patch] of PROFILE_RULES) {
    if (re.test(style)) Object.assign(p, patch);
  }
  if (loadout && loadout.motionClass === 'floater') {
    Object.assign(p, { hover: 0.16, bobAmp: 0.055, bobHz: 1.4, gaitAmp: 0.05 });
  }
  if (loadout && PROFILE_OVERRIDES[loadout.characterId]) {
    Object.assign(p, PROFILE_OVERRIDES[loadout.characterId]);
  }
  // Personality-motion register is authoritative for roster
  // characters (Merlin Dec 23 2026: personality and motion from
  // the YouTube fight scenes is how they move and behave).
  const registered = loadout && motionForCharacter(loadout.characterId);
  if (registered) Object.assign(p, registered);
  return p;
}

// ---------------------------------------------------------------------
// Floor math. The knockdown fall rotates the wrapper; the lift that
// keeps the fallen body resting ON the plane comes from the bind
// bbox: falling backward (around the model's Z axis, humanoid-style)
// lays the body's X extent vertical; falling sideways (around the
// facing X axis, creature-style) lays the Z extent vertical. Either
// way the lowest point after a fall of angle a is -(extent/2)*sin(a)
// from a centered origin, so lift = (extent/2)*sin(a).
// ---------------------------------------------------------------------
export const FALL_ANGLE = Math.PI / 2 - 0.14;

// Relaxed stance (Skyscraper walkers, Dec 2, 2026): how far the
// bind T-pose rotates down when the arms hang at the sides.
export const RELAXED_ARM_DROP = 0.68;
export const MIXAMO_RELAXED_ARM_DROP = 1.18;
// Bind-aware arm hang (Merlin, Dec 26, 2026, phone footage: arms
// through the torso, "not just alien"): the roster does NOT share
// one bind pose. Tripo humanoids bind in a shallow A-pose, early
// Mixamo rigs in a true T-pose, later Mixamo rigs with arms already
// hanging, and at least one mirrored (left arm on +Z). One fixed
// drop therefore over-rotates A-pose/hanging arms through the ribs
// and under-rotates T-pose arms. measureArmBind reads each arm's
// actual bind angle at load; the driver drops only what is missing
// to reach a hang clear of the ribs, per arm.
export const ARM_HANG_ANGLE = 1.38; // rad below horizontal-outward
export const ARM_GUARD_ANGLE = 1.02;
const clampRange = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** Measure each humanoid arm's bind pose from real bone world
 * positions (model frame: facing +X, character-left normally -Z).
 * Returns { L: {side, angle, drop, guardDrop, flex}, R: {...} }
 * or null when bones carry no world matrices (headless fakes). */
export function measureArmBind(bones) {
  if (!bones || typeof bones.get !== 'function') return null;
  const map = bones.has('mixamorigHips') ? MIXAMO_BONE_MAP : HUMANOID_BONE_MAP;
  const pos = (role) => {
    const b = bones.get(map[role]);
    if (!b || !b.matrixWorld || !b.matrixWorld.elements) return null;
    if (b.updateWorldMatrix) b.updateWorldMatrix(true, false);
    const e = b.matrixWorld.elements;
    return { x: e[12], y: e[13], z: e[14] };
  };
  const chest = pos('chest');
  if (!chest) return null;
  const out = {};
  for (const side of ['L', 'R']) {
    const sh = pos('upperArm' + side), el = pos('foreArm' + side), ha = pos('hand' + side);
    if (!sh || !el || !ha) return null;
    const sideSign = Math.sign(el.z - chest.z) || (side === 'L' ? -1 : 1);
    const angle = Math.atan2(sh.y - el.y, sideSign * (el.z - sh.z));
    const u = { x: el.x - sh.x, y: el.y - sh.y, z: el.z - sh.z };
    const f = { x: ha.x - el.x, y: ha.y - el.y, z: ha.z - el.z };
    const ul = Math.hypot(u.x, u.y, u.z) || 1, fl = Math.hypot(f.x, f.y, f.z) || 1;
    const cos = clampRange((u.x * f.x + u.y * f.y + u.z * f.z) / (ul * fl), -1, 1);
    out[side] = {
      side: sideSign,
      angle,
      drop: clampRange(ARM_HANG_ANGLE - angle, 0, 1.3),
      guardDrop: clampRange(ARM_GUARD_ANGLE - angle, 0, 1.05),
      flex: Math.acos(cos),
      // Bind hand already inside the elbow line (forearm folded
      // across the belly in the source pose): bias the hang
      // outward so walk swing cannot carry it through the torso.
      outwardBias: clampRange(
        ((el.z - chest.z) * sideSign - (ha.z - chest.z) * sideSign) * 1.6, 0, 0.5),
    };
  }
  return out;
}
// Creature base arm drop (Merlin, Dec 15, 2026): creature chains
// used to sit at raise +0.12 — the bind T-pose, arms straight out
// at the sides (phone footage). The base now hangs the arms
// down/out; pose branches add raise relative to hanging, so
// stalk reads mantis, queen-call reads spread, win reads raised.
// Dec 26, 2026: the drop is applied with LOW distal falloff (0.35)
// and per-creature overrides — at falloff 0.8 the drop accumulated
// down every segment and folded Xenomorph/T-Rex/Mind Flayer arms
// across the torso (Merlin's footage). Raptors keep the deep
// default: their small arms bind tucked and stay clear.
export const CREATURE_ARM_DROP = -0.95;

export function koLiftFor(size, fall) {
  if (!size) return 0.3;
  const extent = fall === 'side' ? size.z : size.x;
  return Math.max(0.05, (extent / 2) * Math.sin(FALL_ANGLE));
}

// ---------------------------------------------------------------------
// Pose math helpers. Envelopes: attack poses are driven by actionT
// (seconds into the action) when the engine supplies it, else by the
// driver's own pose-local clock against nominal durations.
// ---------------------------------------------------------------------
const NOMINAL_ACTION_SECONDS = { punch: 0.34, kick: 0.46, special: 1.06, hit: 0.3 };
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
// Strike envelope (Dec 28 conviction law): gather slow, strike
// fast with overshoot, hold the extension, recover smooth —
// the old linear ramps read weightless. Same total duration.
function strikeEnv(p) { return strikeEnvelope(p); }
function decayEnv(p) { return Math.sin(Math.PI * clamp01(p)); }

/**
 * Create a pose driver.
 * @param opts.kind      'humanoid' | 'creature' | 'rigless'
 * @param opts.bones     Map<string, bone> of EVERY bone by sanitized
 *                       name (humanoid/creature kinds)
 * @param opts.table     creature table (creature kind)
 * @param opts.profile   movementProfile() output
 * @param opts.weaponSide 'L' | 'R' — the loadout weapon hand
 * @param opts.dualWield boolean
 * @param opts.stance    'guard' (default) | 'relaxed' — relaxed hangs
 *                       the arms at the sides for idle/walk (Skyscraper
 *                       walkers, Dec 2, 2026); every other pose keeps
 *                       the guard.
 * @param opts.size      bind bbox size {x,y,z} in WRAPPER units
 *                       (after normalization scale), for ko lift
 * @param opts.meshGroup rigless kind: the object to bob/squash
 * @param opts.unitScale wrapper-units-per-arena-metre for the
 *                       driver's ABSOLUTE lift constants (profile
 *                       bob/hover, floor margins — all tuned in
 *                       metres on a ~1.9-unit arena fighter).
 *                       Surfaces whose wrapper is not metre-scale
 *                       (Earth's walker wrapper is 0.032 hub units)
 *                       pass their ratio so a 1.4 cm margin stays
 *                       1.4 cm of the BODY, not 44% of it. The ko
 *                       lift is exempt: koLiftFor derives from the
 *                       normalized size, already proportional.
 */
export function createPoseDriver(opts) {
  const kind = opts.kind || 'humanoid';
  const profile = opts.profile || { ...PROFILE_BASE };
  const bones = opts.bones || new Map();
  const table = opts.table || null;
  const weaponSide = opts.weaponSide === 'L' ? 'L' : 'R';
  const dualWield = !!opts.dualWield;
  const stance = opts.stance === 'relaxed' ? 'relaxed' : 'guard';
  const fall = kind === 'creature' ? (table && table.fall) || 'side' : 'back';
  const koLift = koLiftFor(opts.size, fall);
  // Per-pose extra lift measured through this driver on the real
  // meshes (the Step 6 floor sweep, baked into rig-manifest.js):
  // covers the small per-model residuals (props, splayed limbs,
  // gait toe swing) the analytic stance/fall math cannot see.
  // The floor law is absolute, so the lift carries the worst case.
  const floorMargins = opts.floorMargins || null;
  const unitScale = typeof opts.unitScale === 'number'
    && Number.isFinite(opts.unitScale) && opts.unitScale > 0
    ? opts.unitScale
    : 1;

  // Mixamo dialect (Hawkins + Operatives wave): a humanoid skeleton
  // carrying mixamorigHips is posed through MIXAMO_BONE_MAP with the
  // measured axis adapters standing in for the role bones — capture,
  // posing and bind-restore all go through the proxies, so the real
  // bones receive correctly remapped rotations throughout.
  const isMixamo = kind === 'humanoid' && bones.has('mixamorigHips');
  const armBind = kind === 'humanoid' ? (opts.armBind || null) : null;
  const fallbackDrop = isMixamo ? MIXAMO_RELAXED_ARM_DROP : RELAXED_ARM_DROP;
  const armGuardDropFor = (side) => (armBind && armBind[side]
    ? Math.max(0, armBind[side].guardDrop - armBind[side].outwardBias * 0.7) : 0.72);
  const armHangDropFor = (side) => (armBind && armBind[side]
    ? Math.max(0, armBind[side].drop - armBind[side].outwardBias) : fallbackDrop);
  const armSwingFor = (side, target) => (armBind && armBind[side]
    ? clampRange(target - armBind[side].flex * 0.35, 0.15, target) : target);
  const armFlexFor = (side, target) => (armBind && armBind[side]
    ? clampRange(target - armBind[side].flex, target < 0.6 ? 0 : 0.2, 1.35) : target);
  const ACTIVE_MAP = isMixamo ? MIXAMO_BONE_MAP : HUMANOID_BONE_MAP;
  let effBones = bones;
  if (isMixamo) {
    effBones = new Map(bones);
    for (const role of Object.keys(MIXAMO_BONE_MAP)) {
      const real = bones.get(MIXAMO_BONE_MAP[role]);
      if (real) effBones.set(MIXAMO_BONE_MAP[role], adaptMixamoBone(real, role));
    }
  }

  // Capture bind transforms for every bone we may drive.
  const driven = new Map(); // bone -> {rx,ry,rz, px,py,pz}
  function capture(bone) {
    if (!bone || driven.has(bone)) return;
    driven.set(bone, {
      rx: bone.rotation.x, ry: bone.rotation.y, rz: bone.rotation.z,
      px: bone.position.x, py: bone.position.y, pz: bone.position.z,
    });
  }
  if (kind === 'humanoid') {
    for (const name of Object.values(ACTIVE_MAP)) capture(effBones.get(name));
  } else if (kind === 'creature' && table) {
    for (const chain of Object.values(table)) {
      if (chain && chain.bones) for (const n of chain.bones) capture(bones.get(n));
    }
  }
  const meshBind = opts.meshGroup
    ? { y: opts.meshGroup.position.y, sx: opts.meshGroup.scale.x, sy: opts.meshGroup.scale.y, sz: opts.meshGroup.scale.z }
    : null;

  function resetAll() {
    for (const [bone, b] of driven) {
      bone.rotation.x = b.rx; bone.rotation.y = b.ry; bone.rotation.z = b.rz;
      bone.position.x = b.px; bone.position.y = b.py; bone.position.z = b.pz;
    }
  }
  function add(bone, axis, v) { if (bone && v) bone.rotation[axis] += v; }

  let poseNow = 'idle';
  let poseT = 0;      // seconds in current pose
  let stridePhase = 0;
  let walkBlend = 0; // idle<->walk ease (alive layer)
  let fallCur = 0;    // eased fall amount 0..1
  let prevSpeed = null; // for acceleration lean (conviction)
  let accelSmooth = 0;
  let liftCur = 0;

  // ---------------- humanoid pose body ----------------
  function humanoid(pose, t, dt, ctx) {
    const B = (role) => effBones.get(ACTIVE_MAP[role]);
    // COURAGE POSTURE (Merlin, Dec 28 2026 late: "make my
    // character stand up straight like he's got some courage
    // to him"): the player's own body (ctx.courage, host opt-in)
    // stands tall — slouch lean/crouch/head-tilt taken out,
    // personality gait/breath kept. NPCs never pass it and keep
    // their hunched prowls.
    const P = ctx.courage ? { ...profile, ...couragePosture(profile) } : profile;
    // ctx.weaponSide overrides the loadout's baked weapon hand:
    // a host holding the ONE equipped primary in the main (right)
    // hand must pose THAT arm as the weapon arm even when the
    // roster loadout names the other hand (Thanos's gauntlet is
    // left — Dec 28 footage: the driver pinned his left arm while
    // the drawn saber/gun floated beside his swinging right).
    const wSide = (ctx.weaponSide === 'L' || ctx.weaponSide === 'R')
      ? ctx.weaponSide : weaponSide;
    const oSide = wSide === 'R' ? 'L' : 'R';
    const wUp = B('upperArm' + wSide), wFo = B('foreArm' + wSide), wCl = B('clav' + wSide);
    const oUp = B('upperArm' + oSide), oFo = B('foreArm' + oSide), oCl = B('clav' + oSide);
    // Mirrored bind (left arm on +Z) flips which rotation raises.
    const mirror = armBind && armBind.L && armBind.L.side > 0 ? -1 : 1;
    const raiseSignW = mirror * (wSide === 'R' ? -1 : 1);
    const raiseSignO = mirror * (oSide === 'R' ? -1 : 1);
    let lift = P.hover; // hover profiles never touch the ground
    let crouchDip = 0;

    // --- stance layer (shared by idle/walk/block/hit) ---
    // Freeze-stillness (register `still`): Jason/Michael/Vader
    // barely breathe; Freddy/Deadpool never stop moving. The
    // still ones get the head-cock and the slow scan instead.
    const stillness = P.still || 0;
    // Life floor: stillness slows and shrinks the motion, it never
    // deletes it. A planted slasher breathes slowly and shifts
    // weight like something alive holding still on purpose.
    const life = 1 - stillness * 0.55;
    const breathRate = Math.max(0.55, P.bobHz * 0.62);
    const breathWave = Math.sin(t * breathRate * Math.PI * 2)
      + 0.35 * Math.sin(t * breathRate * Math.PI * 4 + 0.7);
    const breath = breathWave * Math.max(0.02, P.bobAmp) * life;
    const swayZ = Math.sin(t * P.bobHz * Math.PI)
      * Math.max(0.018, P.sway) * life;
    // Slow weight shift: pelvis rolls one way, chest/head counter.
    const weight = Math.sin(t * 0.42 + (P.asym || 0) * 3) * 0.035 * life
      + Math.sin(t * 0.17) * 0.018 * life;
    add(B('pelvis'), 'x', weight);
    add(B('waist'), 'x', weight * 0.7);
    { const sc = spineChain({ pitch: P.lean }); // 3-bone chain, total = lean (was 1.3x stacked)
      add(B('waist'), 'z', sc.waist.pitch); add(B('spine'), 'z', sc.spine.pitch + breath * 0.9);
      add(B('chest'), 'z', sc.chest.pitch - breath * 0.85); }
    add(B('chest'), 'x', -weight * 0.55 + swayZ * 0.3);
    if (P.chestLift) { add(B('chest'), 'z', -P.chestLift); add(B('neck'), 'x', P.chestLift * 0.6); } // courage: chest open, chin level
    add(B('neck'), 'x', -P.lean * 0.5 + breath * 0.35);
    add(B('head'), 'z', swayZ * 0.5 - weight * 0.45);
    add(B('spine'), 'x', swayZ * 0.35);
    // Shoulders rise/fall with the breath, slightly out of phase.
    add(wCl, 'z', raiseSignW * breath * 0.8);
    add(oCl, 'z', raiseSignO * (breath * 0.8 + Math.sin(t * 0.9 + 1.3) * 0.012 * life));
    const tiltNow = (ctx.courage ? 0 : Math.max(0.05, P.headTilt || 0)) * life // Dec29: floor bowed every player head
      * (0.65 + 0.35 * Math.sin(t * 0.45));
    add(B('head'), 'z', tiltNow);
    add(B('neck'), 'z', tiltNow * 0.5);
    // Head turns where the character is going / looking (Merlin
    // Dec 26 footage): ctx.lookYaw is look direction relative to
    // body heading, ctx.lookPitch the look pitch. When the host
    // reports a look, the head follows it (clamped, neck+head
    // split) and the idle scan stands down; without a look the
    // personality scan below is unchanged.
    const hasLook = Number.isFinite(ctx.lookYaw) || Number.isFinite(ctx.lookPitch);
    const lookYaw = hasLook ? Math.max(-0.85, Math.min(0.85, ctx.lookYaw || 0)) : 0;
    const lookPitch = hasLook ? Math.max(-0.55, Math.min(0.55, ctx.lookPitch || 0)) : 0;
    if (hasLook) {
      const hl = headLookAt({ yaw: lookYaw, pitch: lookPitch, torsoPitch: P.lean, courage: !!ctx.courage });
      add(B('neck'), 'y', hl.neckYaw); add(B('head'), 'y', hl.headYaw);
      add(B('neck'), 'x', hl.neckPitch); add(B('head'), 'x', hl.headPitch);
      add(B('chest'), 'y', hl.chestYaw);
    }
    const scanYaw = hasLook ? 0 : Math.max(0.09, P.headScan || 0) * life * Math.sin(t * 0.85)
      + stillness * 0.22 * Math.tanh(Math.sin(t * 0.5) * 2.5)
      + Math.sin(t * 2.7) * 0.012 * life; // micro saccade
    add(B('neck'), 'y', scanYaw * 0.6);
    add(B('head'), 'y', scanYaw * 0.4);
    add(B('head'), 'x', Math.sin(t * 0.63 + 0.8) * 0.025 * life);
    // stance legs: slight crouch, feet planted (thigh forward, shin back)
    add(B('thighL'), 'x', P.crouch * 0.5);
    add(B('thighR'), 'x', P.crouch * 0.5);
    add(B('calfL'), 'x', -P.crouch * 0.85);
    add(B('calfR'), 'x', -P.crouch * 0.85);
    crouchDip = P.crouch * 0.35;
    // guard arms: carried low and forward with bent elbows (a
    // fighting guard), never straight out at bind T-pose height
    // (Merlin, Dec 15, 2026). weaponRaise lifts from the low carry.
    const wGuardDrop = armGuardDropFor(wSide) * (1 - P.weaponRaise * 0.45);
    add(wUp, 'z', -raiseSignW * wGuardDrop);
    // Carry law (Dec 28): a held weapon's arm tracks the aim —
    // projectile muzzle follows lookPitch, melee guard stays
    // ready. Unheld, the personality guard is unchanged.
    const carry = ctx.weaponHeld
      ? carryLaw({ weaponClass: ctx.weaponClass, lookPitch, weaponRaise: P.weaponRaise })
      : null;
    add(wUp, 'x', armSwingFor(wSide, carry ? carry.upperArmX : 0.55 + P.weaponRaise * 0.22));
    add(wFo, 'x', armFlexFor(wSide, carry ? carry.foreFlex : 1.15 + P.weaponRaise * 0.35));
    if (carry && hasLook) add(B('chest'), 'y', lookYaw * carry.chestYawShare);
    if (dualWield) {
      add(oUp, 'z', -raiseSignO * armGuardDropFor(oSide) * (1 - P.weaponRaise * 0.45));
      add(oUp, 'x', armSwingFor(oSide, 0.55 + P.weaponRaise * 0.22));
      add(oFo, 'x', armFlexFor(oSide, 1.15 + P.weaponRaise * 0.35));
    } else {
      add(oUp, 'z', -raiseSignO * (armGuardDropFor(oSide) + 0.1));
      add(oUp, 'x', armSwingFor(oSide, 0.62));
      add(oFo, 'x', armFlexFor(oSide, 1.25));
    }

    // Relaxed stance (world characters; Merlin, Dec 15, 2026):
    // arms hang at the sides as the BASE for every pose — the
    // bind T-pose is rotated down, a touch forward, elbows
    // softly bent. Pose branches below layer their motion on top
    // of the lowered arms, so a punch thrusts from the side, a
    // cannon aim raises to level, a trophy/roar lifts high —
    // deliberate reads, never arms straight out by default.
    // Seated/drive place the hands themselves (seat sides /
    // wheel), stance-independent as before.
    if (stance === 'relaxed' && pose !== 'seated' && pose !== 'drive') {
      for (const b of [wUp, wFo, oUp, oFo]) {
        const bind = driven.get(b);
        if (b && bind) {
          b.rotation.x = bind.rx; b.rotation.y = bind.ry; b.rotation.z = bind.rz;
        }
      }
      add(oUp, 'z', -raiseSignO * armHangDropFor(oSide));
      add(oUp, 'x', 0.06);
      add(oFo, 'x', armFlexFor(oSide, 0.3));
      // WEAPON CARRY (Merlin, Dec 28 2026, phone footage: the
      // drawn saber/gun floating beside the hand). The relaxed
      // hang reset above used to drop the weapon arm to the side
      // even with a weapon drawn — ctx.weaponHeld only pinned its
      // walk swing, so the fist hung at the hip while the weapon
      // sat at its fixed carry point in front of the body. A host
      // that renders a held primary opts in with ctx.weaponCarry:
      // the weapon arm keeps the guard carry (low, forward, elbow
      // bent — the fist the grip attach measures) in idle/walk,
      // the free arm still hangs and swings. Firearms carry
      // further forward with a straighter elbow (aimed, recoil
      // only); melee carries the guard fold. Punch/kick/special
      // keep their strike layering on the hang base as before.
      const carry = !!(ctx.weaponHeld && ctx.weaponCarry
        && (pose === 'idle' || pose === 'walk'));
      if (carry) {
        // Carry law (Dec 28): projectile arm forward tracking
        // the aim pitch (muzzle rises with the look, elbow
        // straightens), melee ready guard — never drooping,
        // never level while the shot flies pitch-true.
        const law = carryLaw({ weaponClass: ctx.weaponClass, lookPitch, weaponRaise: P.weaponRaise });
        add(wUp, 'z', -raiseSignW * armGuardDropFor(wSide) * (1 - P.weaponRaise * 0.45));
        add(wUp, 'x', armSwingFor(wSide, law.upperArmX));
        add(wFo, 'x', armFlexFor(wSide, law.foreFlex));
        if (hasLook) add(B('chest'), 'y', lookYaw * law.chestYawShare);
        // GUN PLAY (Merlin Dec 28 late, frame-by-frame training
        // clip — fetch blocked, fundamentals staged, clip pass
        // owed): a firearm/native is a TWO-HAND clamp on a
        // squared athletic platform. Support hand wraps the
        // grip (undo the hang, reach across), sights come up
        // to the eye at ADS, muzzle depressed at low-ready,
        // recoil flips and RETURNS to the same picture.
        if (isGunClass(ctx.weaponClass)) {
          const g = gunplayPose({ ads: ctx.gun ? ctx.gun.ads : 0,
            speed: ctx.speed, shotAgeS: ctx.gun ? ctx.gun.shotAgeS : 99,
            lookPitch });
          add(wUp, 'x', armSwingFor(wSide, g.weaponArmX - law.upperArmX));
          add(wFo, 'x', armFlexFor(wSide, g.weaponFlex - law.foreFlex));
          // support arm: cancel hang, press to the grip
          add(oUp, 'z', raiseSignO * armHangDropFor(oSide)
            - raiseSignO * armGuardDropFor(oSide) * 0.55);
          add(oUp, 'x', armSwingFor(oSide, g.supportArmX - 0.06));
          add(oFo, 'x', armFlexFor(oSide, g.supportFlex - 0.3));
          add(oUp, 'y', -raiseSignO * g.supportAcross * 0.35);
          { const sc = spineChain({ pitch: g.spinePitch }); // total, not stacked per bone
            add(B('waist'), 'z', sc.waist.pitch); add(B('spine'), 'z', sc.spine.pitch);
            add(B('chest'), 'z', sc.chest.pitch); }
          { const ik = twoBoneIK({ upper: 0.3, fore: 0.28, distance: 0.34 + (ctx.gun ? ctx.gun.ads || 0 : 0) * 0.14 });
            add(oFo, 'x', armFlexFor(oSide, (ik.elbowFlex - 1.15) * 0.35)); } // support hand IK to grip
          add(B('head'), 'x', -g.headUp);
          crouchDip += g.crouchDip;
          if (g.recoil > 0) {
            add(wUp, 'x', g.muzzleFlip);
            add(oUp, 'x', g.muzzleFlip * 0.85); // clamp rides together
            add(wFo, 'x', armFlexFor(wSide, g.elbowAbsorb));
            add(B('chest'), 'x', -g.chestAbsorb);
          }
        }
        // RECOIL (Merlin, Dec 28 2026: "recoil up a bit, not
        // down a lot — apply all projectile weapons"). The old
        // kick lived only in the walk block and rotated the
        // weapon arm DOWN 0.38 rad; idle shots never recoiled.
        // Now: every projectile class, idle and walk alike, the
        // muzzle rises a little (+x is the carry-forward raise)
        // by the weapon-fire law and settles. Elbow flex
        // absorbs; chest/head barely answer.
        const recoil = isGunClass(ctx.weaponClass) ? 0
          : Math.max(0, Math.min(1, Number(ctx.recoil) || 0)); // guns: gunplay return curve above, no double kick
        const kickUp = recoilUpRadFor(ctx.weaponClass) * recoil;
        if (kickUp > 0) {
          add(wUp, 'x', kickUp);
          add(wFo, 'x', armFlexFor(wSide, 0.55) * recoil * 0.6);
          add(B('chest'), 'x', -kickUp * 0.25);
          add(B('head'), 'x', kickUp * 0.2);
        }
      } else {
        add(wUp, 'z', -raiseSignW * armHangDropFor(wSide));
        add(wUp, 'x', 0.06);
        add(wFo, 'x', armFlexFor(wSide, 0.3));
      }
    }

    // Idle<->walk ease: stride fades in/out over ~0.25s instead
    // of the whole gait snapping on the first/last step.
    if (pose === 'walk' || pose === 'idle') {
      const target = pose === 'walk' ? 1 : 0;
      walkBlend += (target - walkBlend) * Math.min(1, dt * 7 + 0.001);
      if (Math.abs(target - walkBlend) < 0.01) walkBlend = target;
    } else walkBlend = 0;
    if ((pose === 'walk' || pose === 'idle') && walkBlend > 0.01) {
      const dir = ctx.moveDir || 1;
      // Distance-true stride (Dec 28 conviction): cadence and
      // stride length follow REAL ground speed — a sprint
      // lengthens and leans, a creep shortens, stopping settles
      // (phaseRate 0 at speed 0: no cycling in place while the
      // blend fades). Hosts reporting no speed keep the old
      // reference-walk gait.
      const stride = strideLaw({ speed: ctx.speed, gaitHz: P.gaitHz, gaitAmp: P.gaitAmp });
      // WICK WALK (Merlin Dec 29): player walk band — purposeful
      // stride, shoulder roll, coat sway, head scan, ready hands.
      const wick = ctx.courage
        ? wickWalkLaw({ speed: ctx.speed, tSeconds: t, phase: stridePhase })
        : { band: 0, lean: 0, shoulderRoll: 0, coatSway: 0, headScanYaw: 0, handReadyFlex: 0, strideAmp: 1 };
      const amp = walkBlend;
      const gaitAmpNow = stride.amp * amp * wick.strideAmp;
      stridePhase += dt * stride.phaseRate * (dir >= 0 ? 1 : -1);
      // Acceleration + turn conviction: lean into the launch,
      // sit back braking, bank into the turn.
      const accelRaw = (prevSpeed != null && dt > 0 && Number.isFinite(ctx.speed))
        ? (Math.abs(ctx.speed) - prevSpeed) / dt : 0;
      accelSmooth += (Math.max(-18, Math.min(18, accelRaw)) - accelSmooth) * Math.min(1, dt * 6 + 0.001);
      const aLean = accelLean(accelSmooth * dir);
      { const leanScale = ctx.courage ? 0.35 : 1; // Dec29: gait+stride+gun leans stacked into slouch
        const sc = spineChain({ pitch: (stride.lean + wick.lean + aLean.pitch) * amp * leanScale, twist: Math.sin(stridePhase) * (0.1 + stride.flash * 0.14) * amp });
        add(B('waist'), 'z', sc.waist.pitch); add(B('spine'), 'z', sc.spine.pitch);
        add(B('chest'), 'z', sc.chest.pitch); add(B('waist'), 'y', sc.waist.yaw);
        add(B('spine'), 'y', sc.spine.yaw); add(B('chest'), 'y', sc.chest.yaw); }
      add(B('pelvis'), 'x', turnBank(ctx.yawRate) * amp);
      add(B('chest'), 'x', turnBank(ctx.yawRate) * 0.7 * amp);
      crouchDip += aLean.dip * amp;
      const s = Math.sin(stridePhase), c = Math.cos(stridePhase);
      const asymL = 1 + P.asym * Math.max(0, s);
      const asymR = 1 + P.asym * Math.max(0, -s);
      add(B('thighL'), 'x', s * gaitAmpNow * asymL);
      add(B('thighR'), 'x', -s * gaitAmpNow * asymR);
      add(B('calfL'), 'x', (-Math.max(0, -c) * gaitAmpNow * stride.kneeDrive - P.crouch * 0.4 * amp));
      add(B('calfR'), 'x', (-Math.max(0, c) * gaitAmpNow * stride.kneeDrive - P.crouch * 0.4 * amp));
      // Foot roll: heel strike to toe-off, not a flat paddle.
      add(B('footL'), 'x', (Math.max(0, -c) * 0.42 - Math.max(0, c) * 0.18) * amp);
      add(B('footR'), 'x', (Math.max(0, c) * 0.42 - Math.max(0, -c) * 0.18) * amp);
      // Pelvis and shoulders counter-rotate; head stays level.
      add(B('pelvis'), 'y', -s * (0.11 + stride.flash * 0.1) * amp);
      add(B('waist'), 'y', -s * 0.05 * amp);
      add(B('chest'), 'y', s * (0.15 + stride.flash * 0.16) * amp);
      add(B('neck'), 'y', -s * 0.06 * amp + wick.headScanYaw * 0.55 * amp);
      add(B('head'), 'y', wick.headScanYaw * 0.45 * amp);
      add(B('pelvis'), 'x', c * 0.055 * amp + wick.coatSway * amp); // hip roll / coat sway
      add(B('chest'), 'x', -c * 0.04 * amp + wick.shoulderRoll * amp);
      // Arms counter-swing with elbow lag (Merlin Dec 26: arms
      // swing while moving; the arm/gun do NOT move outside
      // recoil). A held weapon (ctx.weaponHeld) pins the weapon
      // arm to its carry — only ctx.recoil (0..1, the shot
      // transient) kicks it. Unarmed, BOTH arms swing full.
      const swing = Math.max(0.22, P.armSwing) * stride.armSwingScale * amp;
      // Gun play: support hand stays clamped on the grip while
      // moving (turret upper body, legs work) — no free swing.
      if (!(ctx.weaponHeld && isGunClass(ctx.weaponClass))) add(oUp, 'x', s * swing);
      if (ctx.weaponHeld) {
        // Recoil rides the carry block above (up a bit, idle +
        // walk, all projectile classes) — nothing down here.
      } else {
        add(wUp, 'x', -s * swing);
        add(wFo, 'x', armFlexFor(wSide, stride.armPumpFlex + wick.handReadyFlex) * (0.32 + Math.max(0, -c) * 0.68) * amp);
      }
      if (!(ctx.weaponHeld && isGunClass(ctx.weaponClass))) add(oFo, 'x', armFlexFor(oSide, stride.armPumpFlex + wick.handReadyFlex) * (0.32 + Math.max(0, c) * 0.68) * amp);
      add(oCl, 'x', s * 0.08 * amp);
      // Weapon shoulder/hand pinned to the carry (Dec 26 law:
      // arm/gun move only on recoil) — the grip must not swim.
      const wPin = armFidgetScale({ weaponHeld: !!ctx.weaponHeld, isWeaponArm: true });
      add(wCl, 'x', -s * 0.08 * amp * wPin);
      add(B('hand' + oSide), 'x', Math.sin(stridePhase - 0.7) * 0.14 * amp);
      add(B('hand' + wSide), 'x', Math.sin(stridePhase + Math.PI - 0.7) * 0.14 * amp * wPin);
      add(B('spine'), 'z', (ctx.courage ? 0 : (P.lean * 0.35 * dir + 0.03)) * amp); // no extra walk slouch for player
      // Chin level at full Flash lean: head counters the ankle
      // lean, eyes on where he's going — never slouched.
      add(B('head'), 'x', (ctx.courage ? -0.03 : -swayZ * 0.4 - Math.abs(c) * 0.025) * amp - stride.flash * 0.16 * amp);
      add(B('neck'), 'x', -stride.flash * 0.1 * amp);
      lift += Math.abs(Math.sin(stridePhase)) * Math.max(0.018, P.bobAmp) * 2.6 * stride.bobScale * amp
        + stride.flight * Math.pow(Math.abs(Math.sin(stridePhase)), 3) * 0.09 * amp; // flight phase
      crouchDip += Math.max(0, c) * 0.012 * amp;
      if (P.squash) lift += Math.sin(stridePhase * 2) * P.squash * 0.12 * amp;
    }
    if (false) { /* walk/idle handled above; pose chain below */ }
    else if (pose === 'punch' || pose === 'kick' || pose === 'special') {
      // Strike tempo is personality: Jason's chop is slow and
      // massive, Tifa/Chucky/Yoda blur (register strikeSpeed).
      const dur = (NOMINAL_ACTION_SECONDS[pose] || 0.4)
        / Math.max(0.3, P.strikeSpeed || 1);
      const p = ctx.actionT != null ? clamp01(ctx.actionT / (ctx.actionDur || dur)) : clamp01(poseT / dur);
      const e = strikeEnv(p);
      const kindOf = pose === 'special' ? (ctx.specKind || 'strike') : pose;
      if (kindOf === 'kick') {
        const legUp = B('thigh' + oSide), legCalf = B('calf' + oSide);
        add(legUp, 'x', Math.max(0, e) * 1.3 - Math.min(0, e) * 0.2);
        add(legCalf, 'x', -Math.max(0, e) * 0.12 + Math.min(0, e) * 0.3);
        add(B('spine'), 'z', -Math.max(0, e) * 0.16);
        add(wUp, 'x', -Math.max(0, e) * 0.5);
        add(oUp, 'x', -Math.max(0, e) * 0.5);
        lift += Math.max(0, e) * 0.02;
      } else if (kindOf === 'ward' || kindOf === 'heal' || kindOf === 'buff') {
        const d = decayEnv(p);
        if (kindOf === 'buff') {
          add(wUp, 'z', raiseSignW * d * 1.5);
          add(oUp, 'z', raiseSignO * d * 1.5);
          add(wFo, 'x', d * 1.2); add(oFo, 'x', d * 1.2);
          add(B('chest'), 'z', -d * 0.1);
        } else if (kindOf === 'heal') {
          add(wUp, 'z', raiseSignW * d * 0.5); add(oUp, 'z', raiseSignO * d * 0.5);
          add(wFo, 'x', d * 0.5); add(oFo, 'x', d * 0.5);
          add(B('head'), 'x', d * 0.22);
          lift += d * 0.015;
        } else { // ward: arms cross high, crouch behind them
          add(wUp, 'x', d * 0.75); add(oUp, 'x', d * 0.75);
          add(wFo, 'x', d * 1.25); add(oFo, 'x', d * 1.25);
          add(wUp, 'z', raiseSignW * d * 0.35); add(oUp, 'z', raiseSignO * d * -0.35);
          crouchDip += d * 0.1;
          add(B('head'), 'x', -d * 0.1);
        }
      } else if (kindOf === 'movement') {
        const d = decayEnv(p);
        add(B('spine'), 'z', d * 0.3);
        add(B('chest'), 'z', d * 0.18);
        add(wUp, 'x', -d * 0.7); add(oUp, 'x', -d * 0.7);
        add(B('thighL'), 'x', d * 0.4); add(B('thighR'), 'x', -d * 0.25);
        lift += d * 0.03;
      } else if (kindOf === 'projectile' || kindOf === 'debuff') {
        // both arms thrust toward the opponent, lean in
        add(wUp, 'x', Math.max(0, e) * 1.05 - Math.min(0, e) * 0.25);
        add(oUp, 'x', Math.max(0, e) * 1.05 - Math.min(0, e) * 0.25);
        add(wFo, 'x', Math.max(0, e) * 0.1);
        add(oFo, 'x', Math.max(0, e) * 0.1);
        add(B('spine'), 'z', Math.max(0, e) * 0.18);
      } else if (kindOf === 'grab') {
        add(wUp, 'x', Math.max(0, e) * 1.0 - Math.min(0, e) * 0.2);
        add(oUp, 'x', Math.max(0, e) * 1.0 - Math.min(0, e) * 0.2);
        add(wFo, 'x', Math.max(0, e) * 0.25); add(oFo, 'x', Math.max(0, e) * 0.25);
        add(B('spine'), 'z', Math.max(0, e) * 0.22);
        lift += Math.max(0, e) * 0.015;
      } else { // punch / strike special: the weapon arm strikes
        add(wUp, 'x', Math.max(0, e) * 1.2 - Math.min(0, e) * 0.35);
        add(wUp, 'z', raiseSignW * (Math.min(0, e) * -0.5));
        add(wFo, 'x', -Math.max(0, e) * 0.42 + 0.2);
        add(wCl, 'x', Math.max(0, e) * 0.25);
        add(B('spine'), 'z', Math.max(0, e) * 0.2);
        add(B('spine'), 'x', Math.max(0, e) * 0.22 * (wSide === 'R' ? 1 : -1));
        // Commitment: pelvis drives the strike, lead leg steps
        // in, trail heel lifts — weight behind the hand.
        add(B('pelvis'), 'y', Math.max(0, e) * 0.24 * (wSide === 'R' ? -1 : 1)
          + Math.min(0, e) * 0.12 * (wSide === 'R' ? 1 : -1));
        add(B('thigh' + oSide), 'x', Math.max(0, e) * 0.3);
        add(B('calf' + wSide), 'x', -Math.max(0, e) * 0.18);
        add(B('foot' + wSide), 'x', Math.max(0, e) * 0.3);
        crouchDip += Math.max(0, -e) * 0.05; // gather loads the legs
        add(oUp, 'x', Math.max(0, e) * 0.3);
        if (dualWield) {
          add(oUp, 'x', Math.max(0, e) * 0.9 - Math.min(0, e) * 0.3);
          add(oFo, 'x', -Math.max(0, e) * 0.4 + 0.2);
        }
      }
    } else if (pose === 'sword') {
      // SWORD OPERATION (Merlin, Dec 28 2026): the main character
      // fences — lightsaber or cutlass — through the style combo
      // (lib/combat/sword-operator.js computes form/arm/bodyYaw;
      // the host passes it as ctx.sword). The weapon arm carries
      // the guard, sweeps the form's arc and extends through the
      // cut; the chest turns with the swing (clamped — a spin
      // form's full bodyYaw would wring the spine); the free arm
      // counter-balances OUTSIDE the torso, never through it,
      // and holds nothing (one-weapon law). The grip attach
      // (weapon-grip.js) parks the hilt on this posed hand.
      const sw = ctx.sword || {};
      const arm = sw.arm || {};
      const phase = Math.max(0, Math.min(1, Number(sw.phase) || 0));
      const yaw = Math.max(-0.9, Math.min(0.9, Number(sw.bodyYaw) || 0));
      const base = stance === 'relaxed' ? 1 : 0.45;
      add(wUp, 'z', -raiseSignW * armGuardDropFor(wSide) * 0.85 * base);
      add(wUp, 'x', armSwingFor(wSide, 0.62) * base
        + Math.max(-0.4, Math.min(1.15, -(Number(arm.rx) || 0) * 0.7)));
      add(wUp, 'z', raiseSignW * Math.max(-1.1, Math.min(1.1, (Number(arm.rz) || 0) * 0.55)));
      add(wFo, 'x', armFlexFor(wSide, sw.guarding ? 1.35 : 1.05 - phase * 0.5));
      add(wCl, 'x', phase * 0.2);
      add(B('chest'), 'y', yaw * 0.55);
      add(B('pelvis'), 'y', yaw * 0.3);
      add(B('spine'), 'z', phase * 0.1);
      add(oUp, 'x', -phase * 0.35 + (sw.guarding ? 0.55 : 0));
      add(oUp, 'z', -raiseSignO * (armHangDropFor(oSide) * 0.4 + 0.12));
      add(oFo, 'x', armFlexFor(oSide, sw.guarding ? 1.3 : 0.55));
      add(B('thigh' + wSide), 'x', phase * 0.18);
      add(B('thigh' + oSide), 'x', -phase * 0.12);
      crouchDip += 0.04 + phase * 0.03;
      // LIGHTSABER DUEL TRAINING (Merlin, Dec 28 2026 late):
      // a drawn saber also moves the BODY like a duel — two
      // hands on the one hilt for power cuts/guard, spin is a
      // step, parry beats and ripostes, locks shove, blade
      // flourishes between exchanges. Host passes ctx.sword.duel
      // {step, phase, guarding, counter} for saber class only;
      // steel blades keep the plain style body above. Form math
      // in conviction.saberDuelPose.
      if (sw.duel) {
        const du = saberDuelPose({
          step: sw.duel.step || 0,
          p: Number.isFinite(sw.duel.phase) ? sw.duel.phase : phase,
          guarding: !!sw.duel.guarding,
          counter: !!sw.duel.counter,
          airborne: !!sw.duel.airborne,
        });
        add(B('chest'), 'y', du.chestYaw * 0.6);
        add(B('pelvis'), 'y', du.pelvisYaw * 0.6);
        add(B('spine'), 'z', du.spinePitch);
        add(B('thigh' + oSide), 'x', du.stepIn);
        add(B('calf' + wSide), 'x', -du.stepIn * 0.5);
        crouchDip += du.crouchDip;
        if (du.twoHand) {
          // Free hand joins the hilt: reach across/front, flex
          // folded — never a second weapon, never through torso.
          add(oUp, 'x', 0.55);
          add(oUp, 'z', raiseSignO * 0.3);
          add(oFo, 'x', armFlexFor(oSide, 0.55));
        }
      }
    } else if (pose === 'staff') {
      // WIZARD STAFF COMBAT (Merlin, Dec 28 2026 late). Two
      // hands stay ON the staff (rule-of-thirds grip): overhead
      // chop, hip-driven side strike, piston thrust/cast,
      // figure-eight spin, low sweep; guarding is the middle
      // block. Form math in conviction.staffCombatPose; the
      // host passes ctx.staff {step, phase, guarding}. The grip
      // attach parks the staff on the weapon hand; the free
      // hand rides the shaft, never empty air.
      const st = staffCombatPose({
        step: ctx.staff ? ctx.staff.step : 0,
        p: ctx.staff ? ctx.staff.phase : clamp01(poseT / 0.46),
        guarding: !!(ctx.staff && ctx.staff.guarding),
        power: !!(ctx.staff && ctx.staff.power),
        direction: ctx.staff ? ctx.staff.direction : null,
        counter: !!(ctx.staff && ctx.staff.counter),
      });
      const base = stance === 'relaxed' ? 1 : 0.45;
      add(wUp, 'z', -raiseSignW * armGuardDropFor(wSide) * 0.8 * base + raiseSignW * st.weaponArmZ);
      add(wUp, 'x', armSwingFor(wSide, st.weaponArmX));
      add(wFo, 'x', armFlexFor(wSide, st.weaponFlex));
      add(oUp, 'z', -raiseSignO * armGuardDropFor(oSide) * 0.8 * base + raiseSignO * st.freeArmZ);
      add(oUp, 'x', armSwingFor(oSide, st.freeArmX));
      add(oFo, 'x', armFlexFor(oSide, st.freeFlex));
      add(B('chest'), 'y', st.chestYaw);
      add(B('pelvis'), 'y', st.pelvisYaw);
      add(B('spine'), 'z', st.spinePitch);
      add(B('thigh' + oSide), 'x', st.stepIn);
      add(B('calf' + wSide), 'x', -st.stepIn * 0.5);
      crouchDip += st.crouchDip;
    } else if (pose === 'axe') {
      // AXE FIGHTING (Merlin, Dec 28 2026 late). Head-heavy
      // form: overhead chop, diagonal, momentum backhand,
      // sweep, leg chop, beard hook-pull, haft-butt; guarding
      // is the haft block. Form math in conviction.axeCombatPose;
      // host passes ctx.axe {step, phase, guarding, counter}.
      // Free arm counter-swings, never hangs.
      const ax = axeCombatPose({
        step: ctx.axe ? ctx.axe.step : 0,
        p: ctx.axe ? ctx.axe.phase : clamp01(poseT / 0.56),
        guarding: !!(ctx.axe && ctx.axe.guarding),
        counter: !!(ctx.axe && ctx.axe.counter),
      });
      const base = stance === 'relaxed' ? 1 : 0.45;
      add(wUp, 'z', -raiseSignW * armGuardDropFor(wSide) * 0.8 * base + raiseSignW * ax.weaponArmZ);
      add(wUp, 'x', armSwingFor(wSide, ax.weaponArmX));
      add(wFo, 'x', armFlexFor(wSide, ax.weaponFlex));
      add(oUp, 'z', -raiseSignO * armGuardDropFor(oSide) * 0.8 * base + raiseSignO * ax.freeArmZ);
      add(oUp, 'x', armSwingFor(oSide, ax.freeArmX));
      add(oFo, 'x', armFlexFor(oSide, ax.freeFlex));
      add(B('chest'), 'y', ax.chestYaw);
      add(B('pelvis'), 'y', ax.pelvisYaw);
      add(B('spine'), 'z', ax.spinePitch);
      add(B('thigh' + oSide), 'x', ax.stepIn);
      add(B('calf' + wSide), 'x', -ax.stepIn * 0.5);
      crouchDip += ax.crouchDip;
    } else if (pose === 'martial' || pose === 'spear') {
      // MARTIAL + SPEAR (Merlin Dec 29): taught techniques
      // with hip weight transfer, impact hold, spine chain,
      // head look-at, support foot planted. Host passes
      // ctx.martial {move, phase, guarding, counter} or
      // ctx.spear {step, phase, guarding, counter}; NPC/agent
      // hosts pass the same ctx (agentMartialDecision picks).
      const base = stance === 'relaxed' ? 1 : 0.45;
      if (pose === 'martial') {
        const m = martialPose({ move: ctx.martial ? ctx.martial.move : 'jab',
          p: ctx.martial && Number.isFinite(ctx.martial.phase) ? ctx.martial.phase : clamp01(poseT / 0.4),
          guarding: !!(ctx.martial && ctx.martial.guarding),
          counter: !!(ctx.martial && ctx.martial.counter) });
        add(B('pelvis'), 'y', m.pelvisYaw); add(B('pelvis'), 'x', m.pelvisRoll);
        add(B('waist'), 'y', m.spine.waist.yaw); add(B('waist'), 'z', m.spine.waist.pitch);
        add(B('spine'), 'y', m.spine.spine.yaw); add(B('spine'), 'z', m.spine.spine.pitch);
        add(B('chest'), 'y', m.spine.chest.yaw); add(B('chest'), 'z', m.spine.chest.pitch);
        add(B('neck'), 'y', m.head.neckYaw); add(B('head'), 'y', m.head.headYaw);
        add(B('head'), 'x', m.headPitch);
        for (const [side, a] of [['L', m.armL], ['R', m.armR]]) {
          const up = B('upperArm' + side), fo = B('foreArm' + side);
          const rs = side === 'R' ? raiseSignW : raiseSignO;
          add(up, 'z', -rs * armGuardDropFor(side) * 0.8 * base + a.z);
          add(up, 'x', armSwingFor(side, Math.max(0.1, a.x)));
          add(fo, 'x', armFlexFor(side, a.flex));
        }
        for (const [side, l] of [['L', m.legL], ['R', m.legR]]) {
          add(B('thigh' + side), 'x', l.thigh); add(B('thigh' + side), 'y', l.yaw);
          add(B('calf' + side), 'x', l.calf); add(B('foot' + side), 'x', l.foot);
        }
        crouchDip += m.crouchDip; lift += m.lift;
      } else {
        const sp = spearPose({ step: ctx.spear ? ctx.spear.step : 0,
          p: ctx.spear && Number.isFinite(ctx.spear.phase) ? ctx.spear.phase : clamp01(poseT / 0.44),
          guarding: !!(ctx.spear && ctx.spear.guarding),
          counter: !!(ctx.spear && ctx.spear.counter) });
        add(B('pelvis'), 'y', sp.pelvisYaw);
        add(B('waist'), 'y', sp.spine.waist.yaw); add(B('spine'), 'y', sp.spine.spine.yaw);
        add(B('chest'), 'y', sp.spine.chest.yaw); add(B('spine'), 'z', sp.spine.spine.pitch);
        add(B('head'), 'y', sp.head.headYaw);
        // Front hand (free/left) steers at front third, rear
        // (weapon/right) drives from the butt; overhand rear
        // alone. Shaft slide/tip law rides ctx for the host
        // weapon attach (spearPose shaftSlide/tipYaw/tipPitch).
        add(oUp, 'z', -raiseSignO * armGuardDropFor(oSide) * 0.8 * base + sp.armFront.z);
        add(oUp, 'x', armSwingFor(oSide, sp.armFront.x)); add(oFo, 'x', armFlexFor(oSide, sp.armFront.flex));
        add(wUp, 'z', -raiseSignW * armGuardDropFor(wSide) * 0.8 * base + sp.armRear.z);
        add(wUp, 'x', armSwingFor(wSide, Math.max(0.1, sp.armRear.x))); add(wFo, 'x', armFlexFor(wSide, sp.armRear.flex));
        add(B('thigh' + oSide), 'x', sp.legLead.thigh); add(B('calf' + oSide), 'x', sp.legLead.calf);
        add(B('thigh' + wSide), 'x', sp.legTrail.thigh); add(B('calf' + wSide), 'x', sp.legTrail.calf);
        add(B('foot' + wSide), 'x', sp.legTrail.foot);
        crouchDip += sp.crouchDip;
      }
    } else if (pose === 'block') {
      add(wUp, 'x', armSwingFor(wSide, 0.62)); add(oUp, 'x', armSwingFor(oSide, 0.62));
      add(wFo, 'x', armFlexFor(wSide, 1.55)); add(oFo, 'x', armFlexFor(oSide, 1.55));
      add(wUp, 'z', raiseSignW * 0.22); add(oUp, 'z', raiseSignO * -0.22);
      crouchDip += 0.06;
      add(B('head'), 'x', -0.08);
    } else if (pose === 'seated' || pose === 'drive') {
      // WAVE 6 — the seated family (see the header note). Bone work
      // in the standing frame: thighs swing forward around the
      // pelvis, shins hang ('seated') or reach ('drive'), so the
      // figure's lowest point is its feet, still above the bind
      // floor — the surface places the group so the pelvis meets
      // its seat. Held poses: only the stance layer's breath moves.
      // Hands start from hanging arms, not the guard fold: reset
      // the arm chain and drop it clear of the ribs before the
      // seat/wheel placement below reaches forward.
      for (const b of [wUp, wFo, oUp, oFo]) {
        const bind = driven.get(b);
        if (b && bind) {
          b.rotation.x = bind.rx; b.rotation.y = bind.ry; b.rotation.z = bind.rz;
        }
      }
      add(wUp, 'z', -raiseSignW * armHangDropFor(wSide));
      add(oUp, 'z', -raiseSignO * armHangDropFor(oSide));
      if (pose === 'seated') {
        add(B('thighL'), 'x', 1.38); add(B('thighR'), 'x', 1.38);
        add(B('calfL'), 'x', -1.30); add(B('calfR'), 'x', -1.30);
        add(B('footL'), 'x', 0.12); add(B('footR'), 'x', 0.12);
        add(B('spine'), 'z', -0.04); add(B('chest'), 'z', -0.03);
        add(B('neck'), 'x', 0.10);
        // hands low and forward, at the seat sides / handles
        add(wUp, 'x', 0.52); add(oUp, 'x', 0.52);
        add(wFo, 'x', 0.38); add(oFo, 'x', 0.38);
      } else {
        // drive: legs reach the pedals, hands up on a wheel
        add(B('thighL'), 'x', 1.12); add(B('thighR'), 'x', 1.12);
        add(B('calfL'), 'x', -0.62); add(B('calfR'), 'x', -0.62);
        add(B('footL'), 'x', 0.18); add(B('footR'), 'x', 0.18);
        add(B('spine'), 'z', 0.05);
        add(B('neck'), 'x', -0.02);
        add(wUp, 'x', 1.18); add(oUp, 'x', 1.18);
        add(wUp, 'z', -raiseSignW * 0.18); add(oUp, 'z', -raiseSignO * 0.18);
        add(wFo, 'x', armFlexFor(wSide, 1.0)); add(oFo, 'x', armFlexFor(oSide, 1.0));
      }
    } else if (pose === 'hit') {
      const p = clamp01(poseT / (NOMINAL_ACTION_SECONDS.hit));
      // Hit flinch is personality: Jason/Vader/T-800 shrug,
      // Ghostface/Chucky/Eddie are just people and it shows.
      const e = Math.sin(Math.PI * Math.min(1, p * 1.15)) * (1 - p * 0.35)
        * (P.hitFlinch == null ? 1 : P.hitFlinch);
      add(B('spine'), 'z', -e * 0.3);
      add(B('chest'), 'z', -e * 0.2);
      add(B('neck'), 'x', e * 0.3);
      add(wUp, 'z', raiseSignW * e * 0.5);
      add(oUp, 'z', raiseSignO * e * 0.5);
      crouchDip += e * 0.03;
    } else if (pose === 'win') {
      // Win energy is personality: Deadpool/Bugs/Chucky celebrate,
      // Jason/Michael/Vader stand over the body and leave — the
      // head tilt replaces the trophy raise.
      const we = P.winEnergy == null ? 0.6 : P.winEnergy;
      const b = Math.abs(Math.sin(t * 3.2)) * 0.05 * we;
      add(wUp, 'z', raiseSignW * (0.12 + 1.53 * we));
      add(wFo, 'x', 0.25 * we);
      add(oUp, 'z', raiseSignO * (dualWield ? 0.12 + 1.53 * we : 0.08 + 0.77 * we));
      add(oFo, 'x', (dualWield ? 0.25 : 0.9) * we);
      add(B('spine'), 'z', -0.14 * we);
      add(B('neck'), 'x', 0.14 * we);
      add(B('head'), 'z', (P.headTilt || 0) * (1 - we));
      lift += b + P.hover;
    } else if (pose === 'ko') {
      // Bones go slack/splayed; the FALL itself is the wrapper's.
      add(wUp, 'z', raiseSignW * 1.25); add(oUp, 'z', raiseSignO * 1.25);
      add(wFo, 'x', 0.3); add(oFo, 'x', 0.3);
      add(B('thighL'), 'x', 0.16); add(B('thighR'), 'x', -0.1);
      add(B('calfL'), 'x', -0.22); add(B('calfR'), 'x', -0.08);
      add(B('head'), 'x', 0.25);
    } else if (pose.startsWith('predator-')) {
      // Alien/Predator worlds (Dec 12): hunter poses layered on the
      // measured humanoid rig. Cannon/wrist devices are baked into
      // q012's mesh; cloak/thermal are shader/view modes in the world.
      const scan = Math.sin(t * 0.9);
      if (pose === 'predator-crouch' || pose === 'predator-perch') {
        crouchDip += pose === 'predator-perch' ? 0.22 : 0.16;
        add(B('spine'), 'z', 0.28); add(B('chest'), 'z', 0.16);
        add(B('neck'), 'x', -0.18); add(B('head'), 'y', scan * 0.28);
        // Head-cock: the curious tilt, held, then released.
        add(B('head'), 'x', Math.max(0, Math.sin(t * 0.55)) * 0.42);
        add(B('neck'), 'x', Math.max(0, Math.sin(t * 0.55 + 0.4)) * 0.18);
        add(B('thighL'), 'x', 0.72); add(B('calfL'), 'x', -1.05);
        add(B('thighR'), 'x', pose === 'predator-perch' ? 0.25 : 0.58);
        add(B('calfR'), 'x', pose === 'predator-perch' ? -0.35 : -0.9);
        add(wUp, 'x', 0.55); add(oUp, 'x', 0.38); add(wFo, 'x', 0.75); add(oFo, 'x', 0.95);
      } else if (pose === 'predator-cloak-still') {
        crouchDip += 0.1;
        add(B('spine'), 'z', 0.2); add(B('head'), 'y', scan * 0.12);
        add(wUp, 'x', 0.42); add(oUp, 'x', 0.42); add(wFo, 'x', 0.9); add(oFo, 'x', 0.9);
      } else if (pose === 'predator-thermal-scan') {
        crouchDip += 0.08;
        add(B('spine'), 'z', 0.16); add(B('neck'), 'y', scan * 0.55); add(B('head'), 'y', scan * 0.35);
        add(B('head'), 'x', 0.3 + Math.sin(t * 1.1) * 0.12); // cocked scan tilt
        add(wUp, 'x', 0.72); add(wFo, 'x', 1.35); add(oUp, 'x', 0.3); add(oFo, 'x', 0.8);
      } else if (pose === 'predator-cannon-aim') {
        crouchDip += 0.12;
        add(B('spine'), 'z', 0.24); add(B('head'), 'x', -0.12);
        add(wUp, 'z', raiseSignW * 1.05); add(wUp, 'x', 0.72); add(wFo, 'x', 0.45);
        add(oUp, 'x', 0.68); add(oFo, 'x', 1.05);
      } else if (pose === 'predator-blade' || pose === 'predator-spear') {
        // Wrist-blade snap: fast extension, brutal short strike.
        const e = strikeEnv(clamp01(poseT / 0.34));
        add(B('spine'), 'z', Math.max(0, e) * 0.3);
        add(wUp, 'x', Math.max(0, e) * 1.35 - Math.min(0, e) * 0.35);
        add(wFo, 'x', -Math.max(0, e) * 0.35 + 0.25);
        add(oUp, 'x', Math.max(0, e) * (pose === 'predator-spear' ? 0.9 : 0.45));
        add(B('thighL'), 'x', Math.max(0, e) * 0.45);
        lift += Math.max(0, e) * 0.025;
      } else if (pose === 'predator-trophy') {
        add(wUp, 'z', raiseSignW * 1.55); add(wFo, 'x', 0.35);
        add(oUp, 'x', 0.55); add(oFo, 'x', 0.8);
        add(B('spine'), 'z', -0.16); add(B('chest'), 'z', -0.1);
        add(B('head'), 'x', 0.34); // trophy held high, chest out
        lift += Math.abs(Math.sin(t * 2.2)) * 0.03;
      } else if (pose === 'predator-self-destruct') {
        crouchDip += 0.28;
        add(B('spine'), 'z', 0.42); add(B('head'), 'x', 0.38);
        add(wUp, 'x', 0.82); add(oUp, 'x', 0.82); add(wFo, 'x', 1.45); add(oFo, 'x', 1.45);
        add(B('thighL'), 'x', 0.85); add(B('calfL'), 'x', -1.2);
        add(B('thighR'), 'x', 0.7); add(B('calfR'), 'x', -1.05);
        lift += Math.sin(t * 18) * 0.004;
      } else if (pose === 'predator-roar') {
        add(wUp, 'z', raiseSignW * 1.35); add(oUp, 'z', raiseSignO * 1.35);
        add(wFo, 'x', 0.45); add(oFo, 'x', 0.45);
        add(B('spine'), 'z', -0.2); add(B('neck'), 'x', 0.34); add(B('head'), 'x', 0.22);
      } else if (pose === 'predator-honour-bow') {
        crouchDip += 0.06;
        add(B('spine'), 'z', 0.48); add(B('chest'), 'z', 0.3); add(B('head'), 'x', 0.34);
        add(wUp, 'x', 0.35); add(oUp, 'x', 0.35); add(wFo, 'x', 0.55); add(oFo, 'x', 0.55);
      } else if (pose === 'predator-wounded') {
        crouchDip += 0.14;
        add(B('spine'), 'z', 0.3); add(B('spine'), 'x', 0.18);
        add(wUp, 'x', 0.78); add(wFo, 'x', 1.25); add(oUp, 'x', 0.25); add(oFo, 'x', 0.65);
        add(B('head'), 'x', 0.2);
      }
    }
    // idle breath on the arms + personality gesture: Freddy's
    // claw wiggle, Deadpool's twirl, Bugs' carrot ease — and
    // nothing at all from the still ones (idleGesture 0).
    if (pose === 'idle') {
      // Everyone fidgets a little; personality sets how much.
      // Staggered phases so arms/elbows/hands never move as one
      // rigid block, plus a slow occasional gesture swell.
      const gest = (0.25 + 0.75 * Math.pow(P.idleGesture || 0, 1.5)) * life * (1 - walkBlend * 0.7);
      const swell = Math.pow(Math.max(0, Math.sin(t * 0.45 + (P.asym || 0) * 5)), 3);
      // Weapon arm pinned in idle too (Dec 26/28: arm/gun move
      // only on recoil/strike — the fidget swell used to wander
      // the muzzle). Free arm keeps its life.
      const wGest = gest * armFidgetScale({ weaponHeld: !!ctx.weaponHeld, isWeaponArm: true });
      add(wUp, 'x', (breath * 0.8 + Math.sin(t * 1.35) * 0.09 * gest + swell * 0.14 * gest) * (wGest === 0 ? 0 : 1));
      const oGest = (ctx.weaponHeld && isGunClass(ctx.weaponClass)) ? 0 : gest;
      add(oUp, 'x', (-breath * 0.7 + Math.sin(t * 1.08 + 1.4) * 0.085 * gest) * (oGest === 0 ? 0 : 1));
      add(wUp, 'z', raiseSignW * Math.sin(t * 0.83 + 0.5) * 0.035 * wGest);
      add(oUp, 'z', raiseSignO * Math.sin(t * 0.71 + 2.1) * 0.035 * oGest);
      add(wFo, 'x', (0.06 + Math.sin(t * 1.9 + 0.6) * 0.13 + Math.sin(t * 7) * 0.14 + swell * 0.3) * wGest);
      add(oFo, 'x', (0.05 + Math.sin(t * 1.55 + 2.4) * 0.08) * oGest);
      add(B('hand' + oSide), 'x', Math.sin(t * 2.3 + 1) * 0.1 * gest);
      add(B('hand' + wSide), 'x', Math.sin(t * 2.05 + 3) * 0.1 * wGest);
      add(B('thighL'), 'x', Math.sin(t * 0.42) * 0.018 * life);
      add(B('thighR'), 'x', -Math.sin(t * 0.42) * 0.018 * life);
      lift += Math.max(0, breath) * 0.9 + P.hover;
    }
    prevSpeed = Number.isFinite(ctx.speed) ? Math.abs(ctx.speed) : prevSpeed;
    return { lift: Math.max(0, lift - crouchDip), crouchDip };
  }

  // ---------------- creature pose body ----------------
  function chainAdd(chain, axisKey, v, falloff) {
    if (!chain || !chain.bones || !v) return;
    const cfg = chain[axisKey];
    if (!cfg) return;
    chain.bones.forEach((name, i) => {
      const bone = bones.get(name);
      if (bone) bone.rotation[cfg.axis] += cfg.sign * v * Math.pow(falloff || 0.72, i);
    });
  }
  function creature(pose, t, dt, ctx) {
    const P = profile;
    let lift = P.hover;
    let crouchDip = 0;
    const breath = Math.sin(t * Math.max(0.55, P.bobHz * 0.62) * Math.PI * 2)
      * Math.max(0.012, P.bobAmp) * (1 - (P.still || 0) * 0.55);
    // stance layer (alive floor, same law as humanoids)
    chainAdd(table.spine, 'pitch', P.lean * 0.7 + breath * 0.9, 0.8);
    chainAdd(table.spine, 'sway', Math.sin(t * 0.42) * 0.03, 0.8);
    chainAdd(table.armL, 'swing', Math.sin(t * 1.2) * 0.05, 0.8);
    chainAdd(table.armR, 'swing', Math.sin(t * 1.05 + 1.4) * 0.05, 0.8);
    chainAdd(table.head, 'pitch',
      -P.lean * 0.35 + breath * 0.3 + (P.headTilt || 0) * 0.5
      - (Number.isFinite(ctx.lookPitch) ? Math.max(-0.55, Math.min(0.55, ctx.lookPitch)) * 0.6 : 0), 0.8);
    if (Number.isFinite(ctx.lookYaw)) {
      chainAdd(table.head, 'sway', Math.max(-0.85, Math.min(0.85, ctx.lookYaw)) * 0.55, 0.85);
    }
    chainAdd(table.tail, 'sway', Math.sin(t * 0.9) * 0.22, 0.85);
    const armDrop = table.armDrop == null ? CREATURE_ARM_DROP : table.armDrop;
    chainAdd(table.armL, 'raise', armDrop, 0.35);
    chainAdd(table.armR, 'raise', armDrop, 0.35);
    // Idle recoil too (Dec 28 law): a standing shot kicks up a
    // bit; the walk block adds its own on top of the swing pin.
    if (ctx.weaponHeld && pose !== 'walk') {
      const idleRecoil = Math.max(0, Math.min(1, Number(ctx.recoil) || 0));
      chainAdd(table.armR, 'swing', recoilUpRadFor(ctx.weaponClass) * idleRecoil, 0.8);
    }
    if (table.armR2) chainAdd(table.armR2, 'raise', armDrop * 0.85, 0.35);
    crouchDip = P.crouch * 0.3;

    if (pose === 'walk') {
      const dir = ctx.moveDir || 1;
      const stride = strideLaw({ speed: ctx.speed, gaitHz: P.gaitHz, gaitAmp: P.gaitAmp });
      stridePhase += dt * stride.phaseRate * (dir >= 0 ? 1 : -1);
      const s = Math.sin(stridePhase), c = Math.cos(stridePhase);
      chainAdd(table.legL, 'swing', s * stride.amp, 0.55);
      chainAdd(table.legR, 'swing', -s * stride.amp, 0.55);
      chainAdd(table.legL, 'knee', Math.max(0, -c) * stride.amp * 0.8, 0.7);
      chainAdd(table.legR, 'knee', Math.max(0, c) * stride.amp * 0.8, 0.7);
      chainAdd(table.spine, 'pitch', stride.lean, 0.8);
      const cSwing = Math.max(0.22, P.armSwing) * 0.85;
      const cRecoil = Math.max(0, Math.min(1, Number(ctx.recoil) || 0));
      if (ctx.weaponHeld) {
        // weapon arm steady outside recoil; free arm swings.
        // Recoil up a bit, never down a lot (Dec 28 law, same
        // magnitude table as the humanoid path).
        chainAdd(table.armL, 'swing', -s * cSwing, 0.8);
        chainAdd(table.armR, 'swing', recoilUpRadFor(ctx.weaponClass) * cRecoil, 0.8);
      } else {
        chainAdd(table.armL, 'swing', -s * cSwing, 0.8);
        chainAdd(table.armR, 'swing', s * cSwing, 0.8);
      }
      chainAdd(table.spine, 'sway', s * 0.09, 0.8);
      chainAdd(table.head, 'sway', -s * 0.05, 0.85);
      chainAdd(table.tail, 'sway', -s * 0.3, 0.85);
      chainAdd(table.spine, 'pitch', 0.04 * dir, 0.8);
      lift += Math.abs(Math.sin(stridePhase)) * Math.max(0.018, P.bobAmp) * 2.4;
    } else if (pose === 'punch' || pose === 'kick' || pose === 'special') {
      const dur = (NOMINAL_ACTION_SECONDS[pose] || 0.4)
        / Math.max(0.3, P.strikeSpeed || 1);
      const p = ctx.actionT != null ? clamp01(ctx.actionT / (ctx.actionDur || dur)) : clamp01(poseT / dur);
      const e = strikeEnv(p);
      const kindOf = pose === 'special' ? (ctx.specKind || 'strike') : pose;
      if (kindOf === 'kick') {
        chainAdd(table.legR, 'swing', Math.max(0, e) * 1.15, 0.6);
        chainAdd(table.tail, 'lift', Math.max(0, e) * 0.5, 0.85);
        chainAdd(table.spine, 'pitch', -Math.max(0, e) * 0.12, 0.8);
      } else if (kindOf === 'ward' || kindOf === 'heal' || kindOf === 'buff') {
        const d = decayEnv(p);
        chainAdd(table.head, 'pitch', kindOf === 'heal' ? d * 0.3 : -d * 0.22, 0.85);
        chainAdd(table.armL, 'swing', d * 0.5, 0.8);
        chainAdd(table.armR, 'swing', d * 0.5, 0.8);
        if (kindOf !== 'heal') crouchDip += d * 0.05;
      } else if (kindOf === 'movement') {
        const d = decayEnv(p);
        chainAdd(table.spine, 'pitch', d * 0.3, 0.8);
        chainAdd(table.legL, 'swing', d * 0.5, 0.6);
        chainAdd(table.legR, 'swing', -d * 0.3, 0.6);
        lift += d * 0.03;
      } else {
        // strike / projectile / grab / debuff: bite + slash
        chainAdd(table.head, 'pitch', Math.max(0, e) * 0.55 - Math.min(0, e) * 0.2, 0.8);
        chainAdd(table.spine, 'pitch', Math.max(0, e) * 0.22, 0.8);
        const arm = weaponSide === 'R' ? table.armR : table.armL;
        chainAdd(arm, 'swing', Math.max(0, e) * 0.85 - Math.min(0, e) * 0.3, 0.8);
        chainAdd(arm, 'raise', Math.max(0, e) * 0.4, 0.8);
        if (table.armR2) chainAdd(table.armR2, 'swing', Math.max(0, e) * 0.25, 0.8);
        chainAdd(table.tail, 'lift', Math.max(0, e) * 0.35, 0.85);
      }
    } else if (pose === 'block') {
      chainAdd(table.head, 'pitch', -0.3, 0.85);
      chainAdd(table.armL, 'swing', 0.55, 0.8);
      chainAdd(table.armR, 'swing', 0.55, 0.8);
      crouchDip += 0.05;
    } else if (pose === 'seated' || pose === 'drive') {
      // WAVE 6 — creatures don't chair-sit; the honest seated read
      // is a settled crouch: legs folded under, spine eased down,
      // head up and forward, tail at rest. Distinct from 'ko' in
      // every channel (the fall wrapper never engages — fall is a
      // property of the pose NAME 'ko' only, never of this pose).
      chainAdd(table.legL, 'swing', 0.35, 0.6);
      chainAdd(table.legR, 'swing', -0.35, 0.6);
      chainAdd(table.legL, 'knee', 0.55, 0.7);
      chainAdd(table.legR, 'knee', 0.55, 0.7);
      chainAdd(table.spine, 'pitch', 0.10, 0.8);
      chainAdd(table.head, 'pitch', -0.06, 0.85);
      chainAdd(table.armL, 'swing', 0.3, 0.8);
      chainAdd(table.armR, 'swing', 0.3, 0.8);
      chainAdd(table.tail, 'lift', -0.1, 0.85);
      crouchDip += 0.14;
    } else if (pose === 'hit') {
      const p = clamp01(poseT / NOMINAL_ACTION_SECONDS.hit);
      const e = Math.sin(Math.PI * Math.min(1, p * 1.15)) * (1 - p * 0.35)
        * (P.hitFlinch == null ? 1 : P.hitFlinch);
      chainAdd(table.head, 'pitch', -e * 0.4, 0.85);
      chainAdd(table.spine, 'sway', e * 0.25, 0.8);
      chainAdd(table.tail, 'lift', -e * 0.3, 0.85);
    } else if (pose === 'win') {
      const we = P.winEnergy == null ? 0.6 : P.winEnergy;
      chainAdd(table.head, 'pitch', -0.35 * we, 0.85);
      chainAdd(table.tail, 'lift', 0.15 * we, 0.85);
      chainAdd(table.armL, 'raise', 0.5 * we, 0.8);
      chainAdd(table.armR, 'raise', 0.5 * we, 0.8);
      lift += Math.abs(Math.sin(t * 3.0)) * 0.04 * we;
    } else if (pose === 'ko') {
      chainAdd(table.head, 'pitch', 0.3, 0.85);
      chainAdd(table.legL, 'swing', 0.2, 0.6);
      chainAdd(table.legR, 'swing', -0.14, 0.6);
      chainAdd(table.tail, 'lift', -0.15, 0.85);
    } else if (pose.startsWith('alien-')) {
      // Alien world (Dec 12): creature poses on q011's measured
      // chains. No jaw bone exists — inner-jaw is head thrust here
      // plus a code/VFX attachment in the world. Asymmetric legs
      // make ceiling travel a root-orientation + chain-gait read.
      const fast = Math.sin(t * 11);
      const slow = Math.sin(t * 2.4);
      if (pose === 'alien-freeze') {
        // Statue camouflage: breathing ribs, tail tip alive, head
        // listening-dish scan with sudden snaps toward sound.
        crouchDip += 0.08;
        chainAdd(table.spine, 'pitch', 0.12 + Math.sin(t * 1.57) * 0.03, 0.8);
        chainAdd(table.head, 'pitch', -0.08, 0.85);
        chainAdd(table.head, 'sway', Math.sign(Math.sin(t * 0.55)) * 0.4, 0.85);
        chainAdd(table.tail, 'lift', 0.12, 0.85);
        chainAdd(table.tail, 'sway', Math.sin(t * 2.5) * 0.3, 0.85);
        chainAdd(table.armL, 'swing', Math.sin(t * 1.26) * 0.08, 0.8);
        chainAdd(table.armR, 'swing', -Math.sin(t * 1.26) * 0.08, 0.8);
      } else if (pose === 'alien-stalk' || pose === 'alien-skitter' || pose === 'alien-retreat') {
        // Two gaits, never averaged: stalk = slow mantis glide,
        // skitter/retreat = hunched quad sprint cadence.
        const rate = pose === 'alien-stalk' ? 3.4 : 10.5;
        stridePhase += dt * rate;
        const s2 = Math.sin(stridePhase);
        crouchDip += pose === 'alien-stalk' ? 0.16 : 0.1;
        chainAdd(table.spine, 'pitch', 0.34, 0.8);
        chainAdd(table.head, 'pitch', -0.18, 0.85);
        chainAdd(table.legL, 'swing', s2 * 0.72, 0.55);
        chainAdd(table.legR, 'swing', -s2 * 0.72, 0.55);
        chainAdd(table.legL, 'knee', Math.max(0, -Math.cos(stridePhase)) * 0.6, 0.7);
        chainAdd(table.legR, 'knee', Math.max(0, Math.cos(stridePhase)) * 0.6, 0.7);
        // Mantis arms out/down swaying counter-phase in the stalk;
        // pumping claws in the sprint.
        const armAmp = pose === 'alien-stalk' ? 0.34 : 0.55;
        chainAdd(table.armL, 'swing', -s2 * armAmp, 0.8);
        chainAdd(table.armR, 'swing', s2 * armAmp, 0.8);
        chainAdd(table.armL, 'raise', pose === 'alien-stalk' ? 0.42 : 0.12, 0.8);
        chainAdd(table.armR, 'raise', pose === 'alien-stalk' ? 0.42 : 0.12, 0.8);
        if (table.armR2) chainAdd(table.armR2, 'swing', -s2 * 0.4, 0.8);
        chainAdd(table.tail, 'sway', -s2 * (pose === 'alien-stalk' ? 0.55 : 0.3), 0.85);
        chainAdd(table.tail, 'lift', pose === 'alien-stalk' ? 0.45 : 0.28, 0.85);
        lift += Math.abs(s2) * (pose === 'alien-stalk' ? 0.018 : 0.035);
      } else if (pose === 'alien-ceiling-crawl') {
        stridePhase += dt * 7.5;
        const s2 = Math.sin(stridePhase);
        chainAdd(table.spine, 'pitch', 0.48, 0.8);
        chainAdd(table.head, 'pitch', -0.32, 0.85);
        chainAdd(table.legL, 'swing', s2 * 0.85, 0.5);
        chainAdd(table.legR, 'swing', -s2 * 0.85, 0.5);
        chainAdd(table.armL, 'swing', -s2 * 0.8, 0.75);
        chainAdd(table.armR, 'swing', s2 * 0.8, 0.75);
        if (table.armR2) chainAdd(table.armR2, 'raise', 0.45 + s2 * 0.2, 0.8);
        chainAdd(table.tail, 'sway', Math.sin(t * 1.26) * 0.55, 0.85);
        chainAdd(table.tail, 'lift', -0.35, 0.85); // tail drapes toward floor
      } else if (pose === 'alien-drop' || pose === 'alien-pounce') {
        const e = pose === 'alien-drop' ? decayEnv(clamp01(poseT / 0.7)) : strikeEnv(clamp01(poseT / 0.5));
        chainAdd(table.spine, 'pitch', Math.max(0, e) * 0.42, 0.8);
        chainAdd(table.head, 'pitch', Math.max(0, e) * 0.3, 0.85);
        chainAdd(table.armL, 'swing', Math.max(0, e) * 0.95, 0.8);
        chainAdd(table.armR, 'swing', Math.max(0, e) * 0.95, 0.8);
        chainAdd(table.legL, 'swing', -Math.max(0, e) * 0.55, 0.6);
        chainAdd(table.legR, 'swing', Math.max(0, e) * 0.55, 0.6);
        chainAdd(table.tail, 'lift', Math.max(0, e) * 0.5, 0.85);
        lift += Math.max(0, e) * 0.09;
      } else if (pose === 'alien-tail-spear' || pose === 'alien-inner-jaw') {
        const e = strikeEnv(clamp01(poseT / 0.42));
        chainAdd(table.spine, 'pitch', Math.max(0, e) * 0.3, 0.8);
        chainAdd(table.head, 'pitch', Math.max(0, e) * (pose === 'alien-inner-jaw' ? 0.72 : 0.25), 0.85);
        chainAdd(table.tail, 'lift', Math.max(0, e) * (pose === 'alien-tail-spear' ? 0.95 : 0.35), 0.85);
        chainAdd(table.tail, 'sway', Math.max(0, e) * 0.55, 0.85);
        chainAdd(table.armL, 'raise', Math.max(0, e) * 0.4, 0.8);
        chainAdd(table.armR, 'raise', Math.max(0, e) * 0.4, 0.8);
      } else if (pose === 'alien-drag' || pose === 'alien-cocoon') {
        crouchDip += 0.14;
        chainAdd(table.spine, 'pitch', 0.38, 0.8);
        chainAdd(table.armL, 'swing', pose === 'alien-drag' ? -0.75 : 0.55 + slow * 0.25, 0.8);
        chainAdd(table.armR, 'swing', pose === 'alien-drag' ? -0.75 : 0.55 - slow * 0.25, 0.8);
        chainAdd(table.legL, 'swing', fast * 0.28, 0.6);
        chainAdd(table.legR, 'swing', -fast * 0.28, 0.6);
        chainAdd(table.tail, 'sway', slow * 0.35, 0.85);
      } else if (pose === 'alien-queen-call' || pose === 'alien-queen') {
        // Hiss rise: spine straightens to full height, arms spread
        // wide/down, tail tip up — then the drop-charge follows.
        chainAdd(table.spine, 'pitch', pose === 'alien-queen' ? -0.08 : -0.34, 0.8);
        chainAdd(table.head, 'pitch', pose === 'alien-queen' ? 0.05 : -0.55, 0.85);
        chainAdd(table.armL, 'raise', 0.85, 0.8);
        chainAdd(table.armR, 'raise', 0.85, 0.8);
        chainAdd(table.armL, 'swing', -0.3, 0.8);
        chainAdd(table.armR, 'swing', -0.3, 0.8);
        if (table.armR2) chainAdd(table.armR2, 'raise', 0.55, 0.8);
        chainAdd(table.tail, 'sway', slow * 0.3, 0.85);
        chainAdd(table.tail, 'lift', 0.22, 0.85);
        lift += Math.abs(Math.sin(t * 1.8)) * 0.025;
      } else if (pose === 'alien-wounded') {
        crouchDip += 0.2;
        chainAdd(table.spine, 'pitch', 0.3, 0.8);
        chainAdd(table.spine, 'sway', 0.28, 0.8);
        chainAdd(table.head, 'pitch', 0.24, 0.85);
        chainAdd(table.legL, 'swing', slow * 0.42, 0.6);
        chainAdd(table.legR, 'swing', -slow * 0.18, 0.6);
        chainAdd(table.tail, 'lift', -0.28, 0.85);
      }
    }
    return { lift: Math.max(0, lift - crouchDip), crouchDip };
  }

  // ---------------- rigless pose body ----------------
  function rigless(pose, t, dt, ctx) {
    const g = opts.meshGroup;
    const P = profile;
    let lift = 0.13 + Math.sin(t * P.bobHz * Math.PI * 2)
      * (P.bobAmp || 0.045); // hover bob is personality (Slimer/B.O.B.)
    let sy = 1, sxz = 1, tiltZ = Math.sin(t * 1.7) * 0.05, tiltX = 0;
    if (pose === 'walk') {
      lift += Math.abs(Math.sin(t * P.gaitHz * Math.PI)) * 0.05;
      tiltZ += Math.sin(t * P.gaitHz * Math.PI) * 0.1;
      tiltX = (ctx.moveDir || 1) * 0.1;
    } else if (pose === 'punch' || pose === 'kick' || pose === 'special') {
      const dur = (NOMINAL_ACTION_SECONDS[pose] || 0.4)
        / Math.max(0.3, P.strikeSpeed || 1);
      const p = ctx.actionT != null ? clamp01(ctx.actionT / (ctx.actionDur || dur)) : clamp01(poseT / dur);
      const e = strikeEnv(p);
      tiltX = Math.max(0, e) * 0.22;
      sxz = 1 + Math.max(0, e) * 0.1;
      sy = 1 - Math.max(0, e) * 0.08;
      lift += Math.max(0, e) * 0.04;
    } else if (pose === 'block') {
      sy = 0.82; sxz = 1.12; lift = 0.08;
    } else if (pose === 'seated' || pose === 'drive') {
      // WAVE 6 — a rigless body settles onto the seat: a gentle
      // plop (squash down, spread a touch, hover nearly grounded).
      // The mesh pinning in the wrapper keeps the bottom on the
      // floor line at any squash, so the plop never sinks through.
      sy = 0.86; sxz = 1.1; lift = 0.05;
    } else if (pose === 'hit') {
      const p = clamp01(poseT / NOMINAL_ACTION_SECONDS.hit);
      const e = Math.sin(Math.PI * Math.min(1, p * 1.15))
        * (P.hitFlinch == null ? 1 : P.hitFlinch);
      tiltZ += e * 0.3; lift += e * 0.03;
    } else if (pose === 'win') {
      const we = P.winEnergy == null ? 0.6 : P.winEnergy;
      lift = 0.14 + 0.06 * we + Math.abs(Math.sin(t * 3.4)) * 0.08 * we;
      tiltZ = Math.sin(t * 3.4) * 0.14 * we;
    } else if (pose === 'ko') {
      lift = 0; sy = 0.55; sxz = 1.25; tiltZ = 0.1;
    }
    if (g && meshBind) {
      // The wrapper (liftGroup) owns the lift — the mesh itself only
      // squashes/tilts. position.y scales WITH sy: the loader put
      // the bind bottom exactly meshBind.y below the origin, so
      // scaling y by sy keeps the bottom pinned to the wrapper's
      // floor line in every pose (a ko splat lands ON the plane,
      // never through it, never hovering).
      g.position.y = meshBind.y * sy;
      g.scale.x = meshBind.sx * sxz;
      g.scale.y = meshBind.sy * sy;
      g.scale.z = meshBind.sz * sxz;
      g.rotation.z = tiltZ;
      g.rotation.x = tiltX;
    }
    return { lift, crouchDip: 0 };
  }

  return {
    kind,
    stance,
    fallKind: fall,
    koLift,
    profile,
    drivenCount: driven.size,
    /**
     * Apply a pose. Total: every driven bone is rewritten from bind
     * first, so poses never leak across states.
     * @returns {{ lift: number, fall: number }} wrapper instructions:
     *   lift >= 0 always; fall is 0..1 (eased), 1 only for 'ko'.
     */
    apply(pose, dt, now, ctx) {
      const t = now || 0;
      const step = Math.max(0, Math.min(0.1, dt || 0));
      if (pose !== poseNow) { poseNow = pose; poseT = 0; } else { poseT += step; }
      const c = ctx || {};
      resetAll();
      let out;
      if (kind === 'rigless') out = rigless(pose, t, step, c);
      else if (kind === 'creature' && table) out = creature(pose, t, step, c);
      else out = humanoid(pose, t, step, c);
      // Fall easing: in over ~0.4s, back out over ~0.35s (get-up).
      // Rigless fighters never wrapper-fall — they squash in place.
      const target = pose === 'ko' ? 1 : 0;
      const rate = target > fallCur ? step / 0.4 : step / 0.35;
      fallCur += Math.max(-rate, Math.min(rate, target - fallCur));
      fallCur = clamp01(fallCur);
      let lift = Math.max(0, out.lift || 0) * unitScale;
      if (fallCur > 0 && kind !== 'rigless') {
        // The falling body's lowest corner follows sin(angle), not
        // the linear fall progress — lift on the same curve or the
        // body dips through the plane mid-fall (measured: -0.13).
        const curve = Math.sin(fallCur * FALL_ANGLE) / Math.sin(FALL_ANGLE);
        lift = Math.max(lift, koLift * curve);
      }
      if (floorMargins && floorMargins[pose]) lift += floorMargins[pose] * unitScale;
      // Smooth lift so stance changes never pop — downward only
      // (Merlin Dec 28 floor law): when a pose needs MORE lift
      // (floor margin, knockdown rest), easing up to it left the
      // body dipped through the floor for the whole transition.
      // Rising lift plants instantly; settling lift still eases.
      liftCur += (lift - liftCur) * Math.min(1, step * 18 + 0.001);
      if (liftCur < lift) liftCur = lift;
      if (Math.abs(lift - liftCur) < 0.0005) liftCur = lift;
      return { lift: Math.max(0, liftCur), fall: kind === 'rigless' ? 0 : fallCur };
    },
  };
}
