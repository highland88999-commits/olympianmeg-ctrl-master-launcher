// lib/combat/sword-operator.js — MAIN-CHARACTER sword operation
// (Merlin, Dec 28 2026 footage): the main characters operate
// lightsabers the way Argon captains work a cutlass — a real
// style, a real grip, a combo — not a punch with a saber riding
// the fist. Before this module the Skyscraper host posed every
// melee strike as the pose driver's 'punch' and spun the drawn
// weapon through one generic arc, while Argon's style combos
// (lib/argon/sword-styles.js) never reached the main character,
// and even in Argon the arm cycled the generic COMBO_FORMS
// instead of the style move's own form (a cutlass pommel-check
// swung as a horizontal spin; every pirate swung one fixed form
// picked by slot).
//
// This is the one bridge: character + weapon class -> style
// (saber wielders and any drawn lightsaber run Saber Flow;
// a drawn blade runs the character's own Argon style — cutlass
// boarding, rapier, or saber flow by personality), combo step ->
// that style's move, move -> its universal form pose
// (lib/combat/sword-forms.js), with the arm offsets clamped so a
// swing never drives the arm through the torso. ONE-WEAPON LAW
// unchanged: grip side is the main (right) hand, the free hand
// holds nothing; guarding is a two-hand set on the SAME hilt,
// never a second weapon. Pure data + math, node-testable; hosts
// pose bones/groups from the returned pose and park the grip on
// the hand bone (lib/combat/weapon-grip.js) after posing.

import { swordPose, isSwordClass } from './sword-forms.js';
import {
  SWORD_STYLES, styleForCharacter, nextSwordMove,
} from '../argon/sword-styles.js';

/** Roster characters whose signature weapon IS a lightsaber. */
export const SABER_WIELDERS = Object.freeze([
  'q013-darth-vader', 'q014-luke-skywalker',
  'q015-yoda', 'q016-emperor-palpatine',
]);

export function isSaberWielder(characterId) {
  return SABER_WIELDERS.includes(characterId);
}

/**
 * The style a character operates with the weapon in hand.
 * A drawn lightsaber is Saber Flow whoever holds it (the blade
 * dictates the forms); a drawn steel blade keeps the character's
 * Argon style, so cutlass captains keep their boarding combo in
 * every realm. Non-sword classes return null — firearms recoil,
 * they do not fence.
 */
export function operatorStyleFor({ characterId = null, weaponClass = null } = {}) {
  if (!isSwordClass(weaponClass)) return null;
  if (weaponClass === 'saber' || isSaberWielder(characterId)) {
    const prof = styleForCharacter(characterId);
    return { styleKey: 'saber-flow', style: SWORD_STYLES['saber-flow'],
      signature: prof.signature, skills: prof.skills };
  }
  const prof = styleForCharacter(characterId);
  return { styleKey: prof.styleKey, style: prof.style,
    signature: prof.signature, skills: prof.skills };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));

// Arm-through-body guard: the form offsets are avatar-local
// (x across the body, z toward the back). A diagonal-left cut
// reaching past the sternum, or any swing pulling the fist
// behind the torso plane, reads on the phone as the arm passing
// through the body — clamp the reach, keep the arc.
/** Blade Euler clamp: yaw must reach +-pi or the horizontal
 *  spin stalls mid-arc (the old arm clamp ry +-0.85 did
 *  exactly that to the weapon). Pitch/roll stay inside the
 *  no-floor / no-through-body envelope of sword-forms. */
export function clampSwordBlade(blade) {
  const b = blade || {};
  return {
    rx: clamp(b.rx, -1.45, 0.75),
    ry: clamp(b.ry, -3.2, 3.2),
    rz: clamp(b.rz, -1.1, 1.1),
  };
}

export function clampSwordArm(arm) {
  const a = arm || {};
  return {
    x: clamp(a.x, -0.34, 0.24),
    y: clamp(a.y, -0.05, 0.34),
    z: clamp(a.z, -0.24, 0.02),
    rx: clamp(a.rx, -1.65, 0.35),
    ry: clamp(a.ry, -0.85, 0.85),
    rz: clamp(a.rz, -1.75, 1.55),
  };
}

/**
 * Full operator pose for one frame.
 *   step      combo step BEFORE this swing (host's strike count)
 *   ageS      seconds since the swing stamp (tempo-scaled by host
 *             or here via skills.tempoMult when tempoScale true)
 *   guarding  AIM/block held: style guard, two hands on one hilt
 *   airborne / parried: style ability beats the combo step
 * Returns null for non-sword classes. Otherwise
 * { styleKey, move, form, phase, arm, bodyYaw, grip } where
 * grip = { side:'R', twoHand } — the ONE held weapon.
 */
export function swordOperatorPose({
  characterId = null, weaponClass = null, styleKey = null,
  step = 0, ageS = 99, guarding = false,
  airborne = false, parried = false,
} = {}) {
  const prof = styleKey && SWORD_STYLES[styleKey]
    ? { styleKey, style: SWORD_STYLES[styleKey], skills: styleForCharacter(characterId).skills }
    : operatorStyleFor({ characterId, weaponClass });
  if (!prof) return null;
  const tempo = Math.max(0.6, (prof.skills && prof.skills.tempoMult) || 1);
  if (guarding) {
    const pose = swordPose({ form: prof.style.guard, guarding: true, ageS: 99 });
    return {
      styleKey: prof.styleKey, move: null, form: pose.form,
      phase: pose.phase, arm: clampSwordArm(pose.arm), blade: clampSwordBlade(pose.blade),
      bodyYaw: pose.bodyYaw, grip: { side: 'R', twoHand: true },
    };
  }
  const move = nextSwordMove(prof.styleKey, step, { airborne, parried });
  const pose = swordPose({ form: move.form, ageS: ageS / tempo });
  return {
    styleKey: prof.styleKey, move, form: pose.form,
    phase: pose.phase, arm: clampSwordArm(pose.arm), blade: clampSwordBlade(pose.blade),
    bodyYaw: pose.bodyYaw, grip: { side: 'R', twoHand: false },
  };
}
