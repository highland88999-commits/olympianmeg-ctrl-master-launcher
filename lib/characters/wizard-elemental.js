// lib/characters/wizard-elemental.js — WIZARD ELEMENTAL POWERS
// (Merlin, Dec 23 2026): "The elemental powers... assign these
// to wizard characters."
//
// The seven Monsterverse elements (lib/combat/
// elemental-attunement.js) are assigned here to the characters
// who actually wield magic: literal wizards (the Grey Pilgrim,
// the White Wizard, the Batch-4 wizards), Force users, psionics,
// materia spellblades, a voodoo doll, and supernatural magic
// wielders. Everyone else — slashers, soldiers, tech, creatures
// — gets NOTHING here: no element is invented for a character
// whose power is a knife, a gun, or claws. (Xenomorph acid is
// biology, not wizardry; Neo and Thanos are not wizards.)
//
// Each wizard carries a PRIMARY element (their power's face)
// and a SECONDARY (its undertow), plus the named power hosts
// can label. Assignments are builder's calls from each
// character's established screen power, flagged for Merlin to
// ratify/retune in this one file — the list and the pairings
// are his to overturn.
//
// How it plays, without touching the earned-orb ledger:
//   * The wizard's primary LEADS the travelling aura and the
//     damage multiplier while that character is embodied —
//     innate, no orb needed, never persisted, never counted
//     as orbs earned.
//   * The account's earned attunement rides underneath: the
//     account primary becomes the effective secondary (or the
//     account secondary, or the wizard's own secondary when
//     the account has nothing different equipped).
//   * Non-wizard characters: effective = account, unchanged.
//   * A wizard NPC/spawn reads the same assignment through
//     embodiment / travellerAbility, so their element is known
//     as attacker AND as target element.
import {
  ATTUNEMENT_DEFS, attunementSummary, auraFor, emptyAttunement,
  isAttunementElement, sanitizeAttunement,
} from '../combat/elemental-attunement.js';

// id, name, kind, primary, secondary, power, why
const ROWS = [
  // --- Literal wizards ---
  ['wizard', 'The Grey Pilgrim', 'wizard', 'fire', 'lightning', 'Kindler flame', 'Secret fire and light against the dark; staff-flame first.'],
  ['x-me-wizard', 'The Grey Pilgrim', 'wizard', 'fire', 'lightning', 'Kindler flame', 'Secret fire and light against the dark; staff-flame first.'],
  ['white-wizard', 'The White Wizard', 'wizard', 'frost', 'shadow', 'White voice of ruin', 'Cold white authority over a shadowed, industrial heart.'],
  ['x-b4-51', 'Aldric the Unfinished', 'wizard', 'acid', 'sand', 'Unfinished transmutation', 'Alchemy that never settled — it dissolves, then crumbles to grit.'],
  ['x-b4-62', 'Elder Theom', 'wizard', 'sand', 'frost', 'Scroll of ages', 'Time, dust and scrolls; wisdom kept cold and still.'],
  ['x-b4-67', 'Grandmother Yaga-Vey', 'wizard', 'poison', 'shadow', 'Hearth-curse brew', 'Folk-witch poison from the dark of the hut.'],
  ['x-b4-46', 'Lord Malachar the Eclipse', 'wizard', 'shadow', 'lightning', 'Eclipse sorcery', 'A dark space lord: eclipse shadow cracked with storm.'],
  // --- Force users ---
  ['q013-darth-vader', 'Darth Vader', 'force', 'shadow', 'lightning', 'Dark-side crush', 'Shadow first; the lightning his master taught the dark side.'],
  ['q014-luke-skywalker', 'Luke Skywalker', 'force', 'sand', 'frost', 'Desert-born calm', 'Tatooine sand under Hoth-cold Jedi calm — no dark lightning.'],
  ['q015-yoda', 'Yoda', 'force', 'sand', 'lightning', 'Swamp master', 'Dagobah earth in his hands; he catches lightning and throws it back.'],
  ['q016-emperor-palpatine', 'Emperor Palpatine', 'force', 'lightning', 'shadow', 'Force lightning', 'The lightning IS the power; shadow is where it lives.'],
  // --- Psionics ---
  ['q045-eleven', 'Eleven', 'psionic', 'lightning', 'shadow', 'Telekinesis surge', 'Lights flicker and surge around her power; the dark place underneath.'],
  ['x-hawkins-eleven', 'Eleven', 'psionic', 'lightning', 'shadow', 'Telekinesis surge', 'Lights flicker and surge around her power; the dark place underneath.'],
  ['q047-vecna', 'Vecna', 'psionic', 'shadow', 'lightning', 'Vecna curse', 'A wizard of the dark place; his curse arrives like a storm.'],
  ['x-hawkins-vecna', 'Vecna', 'psionic', 'shadow', 'lightning', 'Vecna curse', 'A wizard of the dark place; his curse arrives like a storm.'],
  // --- Materia spellblades ---
  ['q038-cloud-strife', 'Cloud Strife', 'materia', 'acid', 'fire', 'Mako materia', 'Mako-green magic in the blade, fire materia behind it.'],
  ['q039-sephiroth', 'Sephiroth', 'materia', 'fire', 'shadow', 'Supernova', 'Meteor fire over a shadow that wants the planet dead.'],
  // --- Supernatural magic wielders ---
  ['q001-freddy-krueger', 'Freddy Krueger', 'supernatural', 'shadow', 'fire', 'Dream demon', 'Nightmare shadow born in boiler-room fire.'],
  ['q005-pennywise', 'Pennywise', 'supernatural', 'shadow', 'lightning', 'Deadlights', 'Cosmic shadow; the deadlights crackle behind the clown.'],
  ['q007-chucky', 'Chucky', 'supernatural', 'poison', 'shadow', 'Voodoo chant', 'Soul-transfer voodoo — poison words in a doll.'],
  ['q008-pinhead', 'Pinhead', 'supernatural', 'shadow', 'poison', 'Cenobite judgment', 'Hell-priest shadow; hooks carry the poison of the Labyrinth.'],
  ['q009-candyman', 'Candyman', 'supernatural', 'poison', 'shadow', 'Swarm command', 'Bee-sting poison summoned out of shadow and mirror.'],
  ['q010-samara-morgan', 'Samara Morgan', 'supernatural', 'shadow', 'frost', 'Cursed gaze', 'Well-water cold inside a shadow curse.'],
];

export const WIZARD_ELEMENTAL_ASSIGNMENTS = Object.freeze(
  Object.fromEntries(ROWS.map(([id, name, kind, primary, secondary, power, why]) => [
    id,
    Object.freeze({ characterId: id, name, kind, primary, secondary, power, why }),
  ])),
);

/** Every id (aliases included) carrying an assignment. */
export const WIZARD_CHARACTER_IDS = Object.freeze(Object.keys(WIZARD_ELEMENTAL_ASSIGNMENTS));

/** The assignment for a character id, or null — non-wizards
 *  honestly carry no elemental power. */
export function wizardElementalFor(characterId) {
  if (typeof characterId !== 'string') return null;
  return WIZARD_ELEMENTAL_ASSIGNMENTS[characterId] || null;
}

export function isWizardCharacter(characterId) {
  return !!wizardElementalFor(characterId);
}

/** Picker/HUD summary: elements with labels/icons/colours, the
 *  named power, and a one-line label. Null for non-wizards. */
export function wizardElementalSummary(characterId) {
  const a = wizardElementalFor(characterId);
  if (!a) return null;
  const primary = ATTUNEMENT_DEFS[a.primary];
  const secondary = ATTUNEMENT_DEFS[a.secondary];
  return {
    ...a,
    primaryDef: primary,
    secondaryDef: secondary,
    label: `${primary.icon} ${primary.label} + ${secondary.icon} ${secondary.label}`,
    auraLabel: `${primary.label} + ${secondary.label} innate`,
    color: primary.color,
    hex: primary.hex,
  };
}

/**
 * The wizard's innate attunement state (for aura + multiplier
 * math only). Earned counts are synthetic slot-unlock filler —
 * this state must NEVER be persisted or merged into the
 * account ledger; effectiveAttunementSummary keeps the honest
 * earned numbers for display.
 */
export function wizardAttunementState(characterId) {
  const a = wizardElementalFor(characterId);
  if (!a) return null;
  const earned = {};
  earned[a.primary] = 19;
  earned[a.secondary] = 1;
  return sanitizeAttunement({
    v: 1, earned, primary: a.primary, secondary: a.secondary, updatedAt: 0,
  });
}

/** The wizard's innate aura read, or null for non-wizards. */
export function wizardAuraFor(characterId) {
  const state = wizardAttunementState(characterId);
  return state ? auraFor(state) : null;
}

/**
 * Effective attunement while a character is embodied: wizard
 * primary leads; account primary (else account secondary, else
 * wizard secondary) rides as secondary. Non-wizard: the
 * account state, sanitized and unchanged in meaning.
 */
export function effectiveAttunementForCharacter(accountState, characterId) {
  const account = sanitizeAttunement(accountState);
  const a = wizardElementalFor(characterId);
  if (!a) return account;
  const secondary = [account.primary, account.secondary, a.secondary]
    .find((el) => isAttunementElement(el) && el !== a.primary) || null;
  const earned = { ...account.earned };
  earned[a.primary] = Math.max(earned[a.primary] || 0, 19);
  if (secondary) earned[secondary] = Math.max(earned[secondary] || 0, 1);
  return sanitizeAttunement({
    v: 1,
    earned,
    primary: a.primary,
    secondary,
    updatedAt: account.updatedAt,
  });
}

/**
 * Effective summary for HUDs: slots/aura from the effective
 * state, earned counts + secondary progress HONESTLY from the
 * account (innate wizard power is never dressed up as orbs
 * earned), plus the wizard assignment when there is one.
 */
export function effectiveAttunementSummary(accountState, characterId) {
  const account = sanitizeAttunement(accountState);
  const wizard = wizardElementalSummary(characterId);
  const effective = effectiveAttunementForCharacter(account, characterId);
  const summary = attunementSummary(effective);
  const accountSummary = attunementSummary(account);
  return {
    ...summary,
    totalEarned: accountSummary.totalEarned,
    secondaryProgress: accountSummary.secondaryProgress,
    unlocked: accountSummary.unlocked,
    rows: summary.rows.map((row) => {
      const accountRow = accountSummary.rows.find((r) => r.element === row.element);
      const innate = !!wizard
        && (row.element === wizard.primary || row.element === wizard.secondary);
      return {
        ...row,
        earned: accountRow ? accountRow.earned : 0,
        unlocked: innate || (accountRow ? accountRow.unlocked : false),
        innate,
      };
    }),
    wizard,
    innate: !!wizard,
  };
}

/** Fresh empty account state re-exported for hosts that only
 *  import this module. */
export { emptyAttunement };
