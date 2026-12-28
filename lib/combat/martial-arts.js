// lib/combat/martial-arts.js — unarmed + built-in-weapon law
// (Merlin Dec 20 2026 night): "if no weapon attached, teach
// them all martial arts with 50-200% combo (combo meaning
// landing x amount of hits in a row) if the character has
// weapons for hands like wolverines claws, laser eye beams, a
// tail... etc. use their parts to their advantage and they
// can use their built in weapon as their 200% power up
// strike. If it's a ranged weapon, boom. Teach them all
// weapons handling... teach them all stowing their weapon."
//
// Percentages are Merlin's: combo hits scale 50% -> 200% of
// base as the streak grows; the built-in strike is 200%.
// DERIVED (flagged for ratify): the +25%-per-hit ramp (cap at
// streak 7), the 2.5 s combo window, finisher at streak 4+.
import { BASE_DAMAGE } from './damage-law.js';
import { personalityMotionFor } from '../characters/personality-motion.js';
import {
  STAFF_ORB_LAW, wizardElementalFor,
} from '../characters/wizard-elemental.js';

export const COMBO_MIN_MULT = 0.5;   // Merlin: 50%
export const COMBO_MAX_MULT = 2.0;   // Merlin: 200%
export const BUILTIN_STRIKE_MULT = 2.0; // Merlin: 200% strike
export const COMBO_STEP_MULT = 0.25; // derived ramp
export const COMBO_WINDOW_MS = 2500; // derived
export const BUILTIN_FINISHER_STREAK = 4; // derived

/** Combo multiplier for a landed-hit streak (1 = first hit). */
export function comboMultiplier(streak) {
  const s = Math.max(1, Math.floor(Number(streak) || 1));
  return Math.min(COMBO_MAX_MULT, COMBO_MIN_MULT + COMBO_STEP_MULT * (s - 1));
}
export function comboDamage(streak, base = BASE_DAMAGE) {
  return Math.max(1, Math.round(base * comboMultiplier(streak)));
}
export function builtinStrikeDamage(base = BASE_DAMAGE) {
  return Math.max(1, Math.round(base * BUILTIN_STRIKE_MULT));
}

// The taught move cycle: every character, weapon or none,
// knows these. Block/dodge are the defensive beats AIM uses.
export const MARTIAL_MOVES = Object.freeze([
  { id: 'jab', label: 'Jab', limb: 'right-hand' },
  { id: 'cross', label: 'Cross', limb: 'left-hand' },
  { id: 'round-kick', label: 'Round kick', limb: 'right-leg' },
  { id: 'elbow', label: 'Elbow', limb: 'right-arm' },
  { id: 'knee', label: 'Knee', limb: 'left-leg' },
  { id: 'spin-kick', label: 'Spin kick', limb: 'left-leg' },
]);
export const MARTIAL_DEFENCE = Object.freeze([
  { id: 'block', label: 'Block' },
  { id: 'dodge', label: 'Dodge' },
]);
export function martialMoveForStreak(streak, characterId) {
  const s = Math.max(1, Math.floor(Number(streak) || 1));
  // At finisher streak the character throws THEIR signature move
  // from the personality-motion register (YouTube fight scenes),
  // not the generic taught cycle.
  if (characterId && s >= BUILTIN_FINISHER_STREAK) {
    const sig = signatureMoveFor(characterId);
    if (sig) return { id: 'signature', label: sig.label, limb: 'signature' };
  }
  return MARTIAL_MOVES[(s - 1) % MARTIAL_MOVES.length];
}

/** The character's signature move + fight style from the
 *  personality-motion register, or null for unknown ids. */
export function signatureMoveFor(characterId) {
  const e = personalityMotionFor(characterId);
  return e ? { label: e.signature, style: e.fight, personality: e.personality } : null;
}

/** Advance/reset a combo. state {streak,lastHitAt}; hit bool. */
export function nextCombo(state, hit, now = Date.now()) {
  const prev = state && Number.isFinite(state.streak) ? state : { streak: 0, lastHitAt: 0 };
  if (!hit) return { streak: 0, lastHitAt: prev.lastHitAt || 0, mult: COMBO_MIN_MULT, move: MARTIAL_MOVES[0] };
  const live = now - (prev.lastHitAt || 0) <= COMBO_WINDOW_MS;
  const streak = live ? prev.streak + 1 : 1;
  return { streak, lastHitAt: now, mult: comboMultiplier(streak), move: martialMoveForStreak(streak) };
}

// Built-in weapons: the character's own body is the weapon.
// Matched by roster id/name keywords so new characters with
// claws/beams/tails inherit the law without a table edit;
// explicit entries first for the known roster.
const BUILTIN_RULES = [
  [/wolverine|freddy|claw/, { part: 'claws', label: 'Claw slash', kind: 'melee', rangeM: 3.4 }],
  [/cyclops|superman|laser|eye-beam|homelander/, { part: 'eyes', label: 'Laser eye beams', kind: 'ranged', rangeM: 38 }],
  [/iron-man|repulsor/, { part: 'palms', label: 'Repulsor blast', kind: 'ranged', rangeM: 34 }],
  [/demogorgon/, { part: 'petal-mouth', label: 'Petal-mouth devour', kind: 'melee', rangeM: 3.6 }],
  [/xenomorph|t-rex|raptor|predator/, { part: 'tail-and-claws', label: 'Tail sweep', kind: 'melee', rangeM: 4.2 }],
  [/eleven|vecna/, { part: 'mind', label: 'Telekinesis slam', kind: 'ranged', rangeM: 30 }],
  [/mind-flayer/, { part: 'tentacles', label: 'Tentacle spear', kind: 'melee', rangeM: 6.5 }],
  [/demobats/, { part: 'swarm', label: 'Tail-wrap choke', kind: 'melee', rangeM: 4.5 }],
  [/tasmanian|taz/, { part: 'whole-body', label: 'Tornado shred', kind: 'melee', rangeM: 3.8 }],
  [/slimer|b-o-b|bob-blob/, { part: 'whole-body', label: 'Engulf and spit', kind: 'melee', rangeM: 3.4 }],
  [/hulk|thanos|stay-puft/, { part: 'fists', label: 'Ground slam', kind: 'melee', rangeM: 4.0 }],
  [/palpatine/, { part: 'hands', label: 'Force lightning', kind: 'ranged', rangeM: 30 }],
  [/spider|venom|tail/, { part: 'tail', label: 'Tail strike', kind: 'melee', rangeM: 4.2 }],
];
export function builtinWeaponFor(characterId, characterName = '') {
  const key = `${characterId || ''} ${characterName || ''}`.toLowerCase();
  if (!key.trim()) return null;
  // Wizard elemental power (Merlin Dec 23 2026): a wizard's
  // built-in strike carries their assigned element. A body
  // weapon (Freddy's claws, Eleven's mind) keeps its form and
  // gains the element; a wizard with no body weapon strikes
  // with the elemental power itself, ranged.
  const wizard = wizardElementalFor(characterId);
  for (const [re, def] of BUILTIN_RULES) {
    if (re.test(key)) {
      return {
        ...def, mult: BUILTIN_STRIKE_MULT,
        ...(wizard ? {
          element: wizard.primary,
          secondaryElement: wizard.secondary,
          wizardElemental: wizard,
        } : {}),
      };
    }
  }
  if (wizard) {
    return {
      part: 'elemental-power', label: wizard.power, kind: 'ranged',
      rangeM: 30, mult: BUILTIN_STRIKE_MULT,
      element: wizard.primary, secondaryElement: wizard.secondary,
      wizardElemental: wizard,
    };
  }
  return null;
}
/** Is this hit the built-in 200% strike? Finisher streak or
 *  AIM-held deliberate strike (host passes aiming). */
export function isBuiltinStrike({ streak = 1, aiming = false } = {}) {
  return aiming || streak >= BUILTIN_FINISHER_STREAK;
}

// Weapons handling + stowing (Merlin: "teach them all"):
// every class has a carry pose when stowed and a handling
// note the HUD can teach from. Ranged = boom (muzzle/tracer/
// impact in the host), melee = arc, utility never damages.
export const STOW_POSES = Object.freeze({
  blade: 'back', saber: 'hip', spear: 'back', staff: 'back',
  blunt: 'side', cane: 'side', firearm: 'hip', bow: 'back',
  native: 'hip', unarmed: 'none', builtin: 'body', chain: 'side',
});
export function stowPoseFor(weaponClass) {
  return STOW_POSES[weaponClass] || 'side';
}
export function handlingProfile(entry, characterId, characterName = '') {
  if (entry && entry.meta && entry.meta.weaponClass) {
    const cls = entry.meta.weaponClass;
    // Wizard attacks (Merlin Dec 23 2026): ANY weapon in a
    // wizard's hands casts their multiverse-orb element; a
    // staff shoots severe elemental orbs instead of swinging.
    const wizard = wizardElementalFor(characterId);
    if (wizard && cls === 'staff') {
      return {
        mode: 'ranged', weaponClass: cls, stow: stowPoseFor(cls),
        boom: true, staffOrb: true, element: wizard.primary,
        secondaryElement: wizard.secondary, wizardElemental: wizard,
        rangeM: STAFF_ORB_LAW.rangeM,
        teach: `Your staff shoots ${wizard.primary} elemental orbs — severe damage, splash on impact. ${wizard.power}.`,
      };
    }
    if (cls === 'chain' || entry.kind === 'flaming-chain') {
      return {
        mode: 'melee', weaponClass: 'chain', stow: stowPoseFor('chain'),
        boom: false, chain: true,
        teach: 'ATTACK throws the Flaming Chain — it wraps 3 turns and holds; ATTACK again pulls and burns it to the Lake of Fire. 300 m, permanent.',
      };
    }
    const ranged = ['firearm', 'bow', 'native'].includes(cls);
    return {
      mode: ranged ? 'ranged' : 'melee', weaponClass: cls,
      stow: stowPoseFor(cls), boom: ranged,
      ...(wizard ? {
        element: wizard.primary, secondaryElement: wizard.secondary,
        wizardElemental: wizard,
      } : {}),
      teach: (ranged ? 'Aim, fire, reload — boom.' : 'Swing through the arc; stow on your ' + stowPoseFor(cls) + '.')
        + (wizard ? ` Every hit casts your ${wizard.primary} elemental power (${wizard.power}).` : ''),
    };
  }
  const builtin = builtinWeaponFor(characterId, characterName);
  if (builtin) {
    return {
      mode: 'builtin', weaponClass: 'builtin', builtin,
      stow: 'body', boom: builtin.kind === 'ranged',
      teach: `Martial arts combo 50-200%; ${builtin.label} is your 200% strike.${builtin.element ? ` It carries your ${builtin.element[0].toUpperCase()}${builtin.element.slice(1)} elemental power.` : ''}`,
    };
  }
  return {
    mode: 'unarmed', weaponClass: 'unarmed', stow: 'none', boom: false,
    teach: 'Martial arts: land hits in a row, combo climbs 50% to 200%. Block and dodge on AIM.',
  };
}
