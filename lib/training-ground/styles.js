// lib/training-ground/styles.js — training for EVERY fighting and
// weapon style/type (Merlin, Dec 26 2026: "/training-grounds
// needs a wrap and training should be for each fighting and
// weapons style/type?").
//
// Checked first: the ground only practiced worn rings + a bare
// blade strike. The styles themselves already exist as law in
// the combat registers — this module gathers them into one
// training register so each can be drilled on the dummies:
//   · martial arts (lib/combat/martial-arts.js: taught move
//     cycle, combo 50% -> 200%, built-in strike 200%)
//   · blade + saber (lib/combat/sword-forms.js universal forms;
//     saber also drills the Force: throw / push / grip)
//   · axe, blunt, spear, staff, cane, bow, firearm, built-in
//     (lib/combat/weapon-forms.js form cycles; wizard staffs
//     shoot elemental orbs per STAFF_ORB_LAW)
// Damage reads the house law: BASE_DAMAGE 20 = 1.0x, an equipped
// weapon's real rating when the drilled style matches it, ranged
// falloff by distance. Practice bases per style are DERIVED
// (flagged for Merlin to ratify) — the ground grants nothing, it
// only practices. Pure: no DOM, no three — node tests drive it.

import { WEAPON_FORM_CLASSES, weaponFormsFor, weaponClassFor } from '../combat/weapon-forms.js';
import { MARTIAL_MOVES, comboMultiplier, comboDamage, builtinStrikeDamage } from '../combat/martial-arts.js';
import { BASE_DAMAGE, scaledHitDamage } from '../combat/damage-law.js';

/** Melee styles land within this reach of a dummy (m). */
export const TRAINING_MELEE_RANGE_M = 4;
/** Ranged styles can drill a dummy from this far (m). */
export const TRAINING_RANGED_RANGE_M = 30;
/** Hits in one style to call it mastered on the ground (derived). */
export const TRAINING_MASTERY_HITS = 25;

/**
 * Every style the ground drills. `weaponClass` ties the style to
 * the universal weapon-form register (and to an equipped weapon
 * of that class, whose real rating then drives the drill).
 * `base` is the practice base when no matching weapon is equipped
 * (derived, Merlin to ratify). `ranged` styles shoot a visible
 * projectile and take distance falloff.
 */
export const TRAINING_STYLES = Object.freeze([
  { id: 'martial', label: 'Martial Arts', icon: '🥋', weaponClass: 'unarmed', ranged: false, base: BASE_DAMAGE, combo: true,
    drill: 'Jab, cross, kicks, elbows, knees — land hits in a row and the combo climbs 50% to 200%.' },
  { id: 'blade', label: 'Blade', icon: '⚔️', weaponClass: 'blade', ranged: false, base: 34,
    drill: 'The universal sword forms: diagonal cuts, horizontal spin, overhead finisher, block and parry-riposte.' },
  { id: 'saber', label: 'Lightsaber + Force', icon: '✨', weaponClass: 'saber', ranged: false, base: 34,
    drill: 'Saber forms plus the Force: throw, push and grip woven between the cuts.' },
  { id: 'axe', label: 'Axe', icon: '🪓', weaponClass: 'axe', ranged: false, base: 30,
    drill: 'Shoulder-ready, overhead chop, side cleave, hook-pull. Slow, heavy, honest.' },
  { id: 'blunt', label: 'Blunt', icon: '🔨', weaponClass: 'blunt', ranged: false, base: 28,
    drill: 'Overhead smash and side swing behind a guard. Momentum is the teacher.' },
  { id: 'spear', label: 'Spear', icon: '🔱', weaponClass: 'spear', ranged: false, base: 26,
    drill: 'Guard, thrust, sweep, brace — keep the dummy at the point, never inside it.' },
  { id: 'staff', label: 'Wizard Staff', icon: '🪄', weaponClass: 'staff', ranged: true, base: 30, elemental: true,
    drill: 'A wizard staff shoots severe elemental orbs instead of swinging. Aim at a dummy and loose.' },
  { id: 'cane', label: 'Cane', icon: '🦯', weaponClass: 'cane', ranged: false, base: 20,
    drill: 'Carry, thrust, hook, guard — the walking stick that fights.' },
  { id: 'bow', label: 'Bow', icon: '🏹', weaponClass: 'bow', ranged: true, base: 26,
    drill: 'Draw, loose, nock. Damage falls off with distance, so drill from near and far.' },
  { id: 'firearm', label: 'Firearm', icon: '🔫', weaponClass: 'firearm', ranged: true, base: BASE_DAMAGE,
    drill: 'Low-ready, aim, recoil, reload. Every gun type shoots bullets — watch the falloff at range.' },
  { id: 'builtin', label: 'Built-in Weapon', icon: '🦾', weaponClass: 'builtin', ranged: false, base: BASE_DAMAGE, combo: true, builtin: true,
    drill: 'Claws, beams, tails — your own parts. Combo to the finisher, then the 200% built-in strike.' },
]);

/** The Force beats woven into the saber drill. */
export const SABER_FORCE_FORMS = Object.freeze(['force-throw', 'force-push', 'force-grip']);

export function styleById(id) {
  return TRAINING_STYLES.find((s) => s.id === id) || TRAINING_STYLES[0];
}

/**
 * The form cycle a style drills, read from the house registers —
 * never invented here. Martial arts drills the taught move cycle;
 * saber interleaves its Force beats; every weapon class drills
 * its universal forms.
 */
export function formsForStyle(style) {
  const s = typeof style === 'string' ? styleById(style) : style;
  if (s.id === 'martial') return MARTIAL_MOVES.map((m) => m.id);
  const forms = weaponFormsFor(s.weaponClass);
  if (s.id === 'saber') {
    const woven = [];
    forms.forEach((f, i) => {
      woven.push(f);
      if (SABER_FORCE_FORMS[i]) woven.push(SABER_FORCE_FORMS[i]);
    });
    return woven;
  }
  return forms;
}

/** Human label for a form id ('diagonal-right' -> 'Diagonal right'). */
export function formLabel(form) {
  const martial = MARTIAL_MOVES.find((m) => m.id === form);
  if (martial) return martial.label;
  return String(form).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

/** How far this style can land a drill hit from (m). */
export function styleRangeM(style) {
  const s = typeof style === 'string' ? styleById(style) : style;
  return s.ranged ? TRAINING_RANGED_RANGE_M : TRAINING_MELEE_RANGE_M;
}

/**
 * One drill hit's damage. `streak` is the landed-hit streak
 * INCLUDING this hit (1 = first). An equipped weapon of the
 * drilled class lends its real rating; otherwise the practice
 * base stands. Martial/built-in combos scale 50% -> 200% (the
 * built-in finisher at streak 4+ is the flat 200% strike);
 * ranged hits take house distance falloff. Ring multipliers are
 * the caller's to apply, exactly as the old blade strike did.
 */
export function drillDamage(style, { streak = 1, equipped = null, distanceM = 0 } = {}) {
  const s = typeof style === 'string' ? styleById(style) : style;
  // 'native' is a character's own ranged weapon — the firearm
  // drill covers it (same form cycle in the house register).
  const equippedClass = equipped ? weaponClassFor(equipped) : null;
  const equippedMatches = equippedClass === s.weaponClass
    || (s.id === 'firearm' && equippedClass === 'native');
  const rating = equippedMatches && Number(equipped.meta && equipped.meta.damage) > 0
    ? Math.floor(Number(equipped.meta.damage))
    : null;
  const base = rating ?? s.base;
  let dmg;
  let note = rating ? `your weapon, rated ${rating}` : `practice base ${base}`;
  if (s.builtin && streak >= 4) {
    dmg = builtinStrikeDamage(base);
    note += ' · built-in strike 200%';
  } else if (s.combo) {
    dmg = comboDamage(streak, base);
    note += ` · combo ×${comboMultiplier(streak)}`;
  } else if (s.ranged) {
    dmg = scaledHitDamage({ damage: base, distanceM, rangeM: TRAINING_RANGED_RANGE_M, hand: 'ranged' });
    note += ` · ${Math.round(distanceM)}m falloff`;
  } else {
    dmg = base;
  }
  return { dmg: Math.max(1, Math.round(dmg)), base, note, usedEquipped: !!rating };
}

/** Fresh per-style progress: hits, best streak, mastered flag. */
export function createStyleProgress() {
  const out = {};
  for (const s of TRAINING_STYLES) out[s.id] = { hits: 0, bestStreak: 0 };
  return out;
}

/** Record one landed drill hit; returns the next progress. */
export function recordStyleHit(progress, styleId, streak) {
  const next = { ...(progress || createStyleProgress()) };
  const cur = next[styleId] || { hits: 0, bestStreak: 0 };
  next[styleId] = {
    hits: cur.hits + 1,
    bestStreak: Math.max(cur.bestStreak, Math.floor(streak) || 0),
  };
  return next;
}

export function styleMastered(progress, styleId) {
  const cur = progress && progress[styleId];
  return !!cur && cur.hits >= TRAINING_MASTERY_HITS;
}

/** Every universal weapon class is drilled (register completeness;
 *  'native' rides the firearm drill — same form cycle). */
export function drilledWeaponClasses() {
  return [...new Set([...TRAINING_STYLES.map((s) => s.weaponClass), 'native'])];
}
export { WEAPON_FORM_CLASSES };
