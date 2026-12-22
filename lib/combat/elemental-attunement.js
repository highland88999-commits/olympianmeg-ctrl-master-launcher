// lib/combat/elemental-attunement.js — ELEMENTAL ATTUNEMENT LAW
// (Merlin approved, Dec 22 2026).
//
// Merlin's ruling: an earned Monsterverse elemental orb is a
// PERMANENT attunement. Equip one primary element, unlock a
// secondary later, and the abilities/aura travel into every
// world. The backpack shows it. Hitting a target of the matching
// element is stronger; hitting the opposing element is weaker.
//
// Two separate ledgers, never mixed:
//   * the SPENDABLE wallet (app/hollow-earth/elemental-orbs.js,
//     'monsterverse-elemental-orbs-v1') — orbs you spend on shield
//     / bolt tiers in Hollow Earth. Spending never un-attunes.
//   * LIFETIME EARNED counts here — every orb ever collected,
//     only ever rising. The FIRST orb of an element unlocks that
//     element forever; later orbs only grow the lifetime count.
//
// This module is pure (no DOM, no React, no THREE, no imports):
// node tests drive it directly, the /api/ui-state route imports
// its sanitizer server-side, and lib/combat/
// elemental-attunement-store.js owns persistence + account sync.
//
// DERIVED NUMBERS — builder's calls for Merlin to ratify/retune
// in this one file (he ordered the system, not these numbers):
//   * SECONDARY unlock at 20 lifetime orbs earned (any mix).
//     The Hollow Earth trade ladder maxes one track at 30 orbs,
//     so 20 lands mid-progression: past the first upgrades,
//     before either track is maxed. A secondary also needs a
//     second element unlocked — 20 orbs of one element alone
//     unlocks the SLOT, with nothing to put in it yet.
//   * Damage: primary matching x1.25, primary opposing x0.75;
//     secondary at HALF strength (matching x1.125, opposing
//     x0.875). Slots multiply; since primary != secondary, the
//     reachable range is x0.75 (opposing primary, neutral
//     secondary) to x1.25 (matching primary, neutral secondary),
//     with mixed corners between (matching primary + opposing
//     secondary = x1.09375). Neutral / unknown target element
//     = x1, always —
//     attunement never taxes a realm with no elements.
//   * Opposite pairs (derived): fire<->frost, lightning<->shadow
//     (light against dark), acid<->sand (sand buries/neutralises
//     acid). POISON HAS NO OPPOSITE — derived, flagged: poison
//     is the rarest element (no live source today, per
//     elemental-orbs.js), so a poison attunement is never
//     weakened; that rarity is its balance. Merlin may pair it.
//   * The first orb ever earned auto-equips as primary, so the
//     aura shows immediately; the player can change it in the
//     backpack any time. Secondary never auto-equips.

/** The 7 Monsterverse elements, in spawns.js ELEMENTS order. */
export const ATTUNEMENT_ELEMENTS = Object.freeze([
  'acid', 'fire', 'lightning', 'poison', 'shadow', 'sand', 'frost',
]);

/** Element identity: label/icon/color mirror ORB_ELEMENTS in
 * app/hollow-earth/elemental-orbs.js (tests pin the two tables
 * together; this module stays import-free for the server route). */
export const ATTUNEMENT_DEFS = Object.freeze({
  acid: Object.freeze({ element: 'acid', label: 'Acid', icon: '🧪', color: '#8fd43a', hex: 0x8fd43a }),
  fire: Object.freeze({ element: 'fire', label: 'Fire', icon: '🔥', color: '#ff6a22', hex: 0xff6a22 }),
  lightning: Object.freeze({ element: 'lightning', label: 'Lightning', icon: '⚡', color: '#ffe14d', hex: 0xffe14d }),
  poison: Object.freeze({ element: 'poison', label: 'Poison', icon: '☠️', color: '#c06ae0', hex: 0xc06ae0 }),
  shadow: Object.freeze({ element: 'shadow', label: 'Shadow', icon: '🌑', color: '#8a8a9a', hex: 0x8a8a9a }),
  sand: Object.freeze({ element: 'sand', label: 'Sand', icon: '🏜️', color: '#e8c87a', hex: 0xe8c87a }),
  frost: Object.freeze({ element: 'frost', label: 'Frost', icon: '❄️', color: '#9fd8e8', hex: 0x9fd8e8 }),
});

/** Opposite element, or null (poison — see header, derived). */
export const OPPOSITE_ELEMENT = Object.freeze({
  acid: 'sand',
  fire: 'frost',
  lightning: 'shadow',
  poison: null,
  shadow: 'lightning',
  sand: 'acid',
  frost: 'fire',
});

/** Lifetime orbs (any mix) that unlock the secondary slot. DERIVED. */
export const SECONDARY_UNLOCK_TOTAL_EARNED = 20;

/** Damage multipliers. DERIVED — see header. */
export const ATTUNEMENT_MULTIPLIERS = Object.freeze({
  primaryMatching: 1.25,
  primaryOpposing: 0.75,
  secondaryMatching: 1.125,
  secondaryOpposing: 0.875,
  neutral: 1,
});

/** localStorage key (store) + /api/ui-state preferences key. */
export const ATTUNEMENT_STORAGE_KEY = 'olympus:elemental-attunement:v1';
export const ATTUNEMENT_UI_STATE_KEY = 'elemental_attunement';

/** True for one of the 7 elements. */
export function isAttunementElement(element) {
  return typeof element === 'string'
    && Object.prototype.hasOwnProperty.call(ATTUNEMENT_DEFS, element);
}

/** The definition row for an element, or null. */
export function attunementDef(element) {
  return isAttunementElement(element) ? ATTUNEMENT_DEFS[element] : null;
}

function cleanCount(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1000000) : 0;
}

function cleanEarned(raw) {
  const earned = {};
  for (const el of ATTUNEMENT_ELEMENTS) {
    earned[el] = cleanCount(raw && typeof raw === 'object' ? raw[el] : 0);
  }
  return earned;
}

/** Fresh attunement: nothing earned, nothing equipped. */
export function emptyAttunement() {
  return { v: 1, earned: cleanEarned(null), primary: null, secondary: null, updatedAt: 0 };
}

/** Total lifetime orbs earned, any mix. */
export function totalEarned(state) {
  const earned = cleanEarned(state && state.earned);
  let total = 0;
  for (const el of ATTUNEMENT_ELEMENTS) total += earned[el];
  return total;
}

/** Elements unlocked forever (lifetime earned >= 1), canonical order. */
export function unlockedElements(state) {
  const earned = cleanEarned(state && state.earned);
  return ATTUNEMENT_ELEMENTS.filter((el) => earned[el] > 0);
}

/** True when the element is unlocked (first orb earned). */
export function isUnlocked(state, element) {
  return isAttunementElement(element)
    && cleanCount(state && state.earned ? state.earned[element] : 0) > 0;
}

/** True when the secondary SLOT is unlocked (threshold met). */
export function secondaryUnlocked(state) {
  return totalEarned(state) >= SECONDARY_UNLOCK_TOTAL_EARNED;
}

/** Secondary progress for UI: { earned, needed, remaining, unlocked }. */
export function secondaryProgress(state) {
  const earned = totalEarned(state);
  return {
    earned,
    needed: SECONDARY_UNLOCK_TOTAL_EARNED,
    remaining: Math.max(0, SECONDARY_UNLOCK_TOTAL_EARNED - earned),
    unlocked: earned >= SECONDARY_UNLOCK_TOTAL_EARNED,
  };
}

/**
 * Coerce any stored/remote value into a valid attunement state.
 * Invariants enforced: counts are whole and >= 0; primary is an
 * unlocked element or null; secondary is an unlocked element,
 * different from primary, in an unlocked slot, or null. Junk
 * coerces to the empty state, never throws.
 */
export function sanitizeAttunement(raw) {
  const out = emptyAttunement();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  out.earned = cleanEarned(raw.earned);
  out.updatedAt = cleanCount(raw.updatedAt);
  if (isUnlocked(out, raw.primary)) out.primary = raw.primary;
  if (secondaryUnlocked(out)
    && isUnlocked(out, raw.secondary)
    && raw.secondary !== out.primary) {
    out.secondary = raw.secondary;
  }
  return out;
}

/**
 * Earn `count` orbs of an element (the collect hook). Lifetime
 * counts only rise; the first orb of an element unlocks it; the
 * first orb ever auto-equips as primary. Returns a verdict:
 * { ok, state, element, count, firstUnlock, autoEquipped,
 *   secondaryJustUnlocked, totalEarned } — ok false (state
 * unchanged) for an unknown element or a non-positive count.
 */
export function earnAttunement(state, element, count = 1, nowMs = Date.now()) {
  const base = sanitizeAttunement(state);
  const n = cleanCount(count);
  if (!isAttunementElement(element) || n <= 0) {
    return {
      ok: false, state: base, element: null, count: 0,
      firstUnlock: false, autoEquipped: false,
      secondaryJustUnlocked: false, totalEarned: totalEarned(base),
    };
  }
  const wasSecondaryUnlocked = secondaryUnlocked(base);
  const firstUnlock = base.earned[element] === 0;
  const next = {
    ...base,
    earned: { ...base.earned, [element]: base.earned[element] + n },
    updatedAt: Math.max(base.updatedAt, cleanCount(nowMs)),
  };
  let autoEquipped = false;
  if (!next.primary) {
    next.primary = element;
    autoEquipped = true;
  }
  return {
    ok: true,
    state: sanitizeAttunement(next),
    element,
    count: n,
    firstUnlock,
    autoEquipped,
    secondaryJustUnlocked: !wasSecondaryUnlocked && secondaryUnlocked(next),
    totalEarned: totalEarned(next),
  };
}

/**
 * Equip (or clear, with null) the primary element. Equipping the
 * current secondary as primary SWAPS the slots, so no attunement
 * is silently dropped. Verdict: { ok, reason, state } with reason
 * 'unknown-element' | 'locked' when refused.
 */
export function equipPrimary(state, element, nowMs = Date.now()) {
  const base = sanitizeAttunement(state);
  if (element === null) {
    return { ok: true, reason: null, state: { ...base, primary: null, updatedAt: Math.max(base.updatedAt, cleanCount(nowMs)) } };
  }
  if (!isAttunementElement(element)) return { ok: false, reason: 'unknown-element', state: base };
  if (!isUnlocked(base, element)) return { ok: false, reason: 'locked', state: base };
  const next = { ...base, primary: element, updatedAt: Math.max(base.updatedAt, cleanCount(nowMs)) };
  if (base.secondary === element) next.secondary = base.primary;
  return { ok: true, reason: null, state: sanitizeAttunement(next) };
}

/**
 * Equip (or clear, with null) the secondary element. Refusals:
 * 'unknown-element' | 'locked' (element not earned yet) |
 * 'secondary-locked' (slot threshold not met) |
 * 'same-as-primary'. Verdict: { ok, reason, state }.
 */
export function equipSecondary(state, element, nowMs = Date.now()) {
  const base = sanitizeAttunement(state);
  if (element === null) {
    return { ok: true, reason: null, state: { ...base, secondary: null, updatedAt: Math.max(base.updatedAt, cleanCount(nowMs)) } };
  }
  if (!isAttunementElement(element)) return { ok: false, reason: 'unknown-element', state: base };
  if (!secondaryUnlocked(base)) return { ok: false, reason: 'secondary-locked', state: base };
  if (!isUnlocked(base, element)) return { ok: false, reason: 'locked', state: base };
  if (base.primary === element) return { ok: false, reason: 'same-as-primary', state: base };
  const next = { ...base, secondary: element, updatedAt: Math.max(base.updatedAt, cleanCount(nowMs)) };
  return { ok: true, reason: null, state: sanitizeAttunement(next) };
}

/**
 * How an attuned element stands against a target element:
 * 'matching' | 'opposing' | 'neutral', or null when either side
 * is not a known element (a realm with no elements is neutral
 * in effect — damageMultiplier returns 1 — but the relation
 * itself is honestly unknown).
 */
export function elementRelation(attuned, target) {
  if (!isAttunementElement(attuned) || !isAttunementElement(target)) return null;
  if (attuned === target) return 'matching';
  if (OPPOSITE_ELEMENT[attuned] === target) return 'opposing';
  return 'neutral';
}

function slotMultiplier(slot, attuned, target) {
  const relation = elementRelation(attuned, target);
  if (relation === 'matching') {
    return slot === 'primary'
      ? ATTUNEMENT_MULTIPLIERS.primaryMatching
      : ATTUNEMENT_MULTIPLIERS.secondaryMatching;
  }
  if (relation === 'opposing') {
    return slot === 'primary'
      ? ATTUNEMENT_MULTIPLIERS.primaryOpposing
      : ATTUNEMENT_MULTIPLIERS.secondaryOpposing;
  }
  return ATTUNEMENT_MULTIPLIERS.neutral;
}

/**
 * The damage multiplier for hitting a target of `targetElement`
 * with this attunement. Unknown/absent target element, or no
 * attunement equipped, is exactly 1 — attunement only ever
 * speaks where an element is known.
 */
export function attunementDamageMultiplier(state, targetElement) {
  const s = sanitizeAttunement(state);
  if (!isAttunementElement(targetElement)) return 1;
  return slotMultiplier('primary', s.primary, targetElement)
    * slotMultiplier('secondary', s.secondary, targetElement);
}

/** Per-slot breakdown for HUD/teaching: relations + multipliers. */
export function attunementBreakdown(state, targetElement) {
  const s = sanitizeAttunement(state);
  const slot = (name, element) => ({
    slot: name,
    element,
    relation: elementRelation(element, targetElement),
    multiplier: slotMultiplier(name, element, targetElement),
  });
  return {
    targetElement: isAttunementElement(targetElement) ? targetElement : null,
    primary: slot('primary', s.primary),
    secondary: slot('secondary', s.secondary),
    multiplier: attunementDamageMultiplier(s, targetElement),
  };
}

/** Apply attunement to a damage number (0 stays 0, never negative). */
export function attunedDamage(damage, state, targetElement) {
  const d = Number(damage);
  if (!Number.isFinite(d) || d <= 0) return 0;
  return d * attunementDamageMultiplier(state, targetElement);
}

/**
 * The travelling aura read for HUDs and scene hosts, or null
 * when nothing is equipped: { primary, secondary, color, hex,
 * label } where primary/secondary are definition rows (secondary
 * may be null) and color/hex/label describe the primary-led
 * aura ('Fire attuned', 'Fire + Frost attuned').
 */
export function auraFor(state) {
  const s = sanitizeAttunement(state);
  if (!s.primary && !s.secondary) return null;
  const primary = attunementDef(s.primary);
  const secondary = attunementDef(s.secondary);
  const lead = primary || secondary;
  const label = primary && secondary
    ? `${primary.label} + ${secondary.label} attuned`
    : `${lead.label} attuned`;
  return { primary, secondary, color: lead.color, hex: lead.hex, label };
}

/**
 * Merge two copies (device + account). Lifetime earned counts
 * take the per-element MAX — attunement is permanent, so a stale
 * copy can never un-earn an orb. Equip choices come from the
 * newer copy (updatedAt), re-validated against the merged
 * counts. Pure; neither input is mutated.
 */
export function mergeAttunement(a, b) {
  const left = sanitizeAttunement(a);
  const right = sanitizeAttunement(b);
  const earned = {};
  for (const el of ATTUNEMENT_ELEMENTS) {
    earned[el] = Math.max(left.earned[el], right.earned[el]);
  }
  const newer = right.updatedAt > left.updatedAt ? right : left;
  const older = newer === right ? left : right;
  return sanitizeAttunement({
    v: 1,
    earned,
    primary: newer.primary || older.primary,
    secondary: newer.secondary || older.secondary,
    updatedAt: Math.max(left.updatedAt, right.updatedAt),
  });
}

/**
 * One summary object for the backpack / stats HUD: per-element
 * rows in canonical order plus the equipped slots, aura, and
 * secondary progress.
 */
export function attunementSummary(state) {
  const s = sanitizeAttunement(state);
  return {
    primary: s.primary,
    secondary: s.secondary,
    totalEarned: totalEarned(s),
    unlocked: unlockedElements(s),
    secondaryProgress: secondaryProgress(s),
    aura: auraFor(s),
    rows: ATTUNEMENT_ELEMENTS.map((el) => ({
      ...ATTUNEMENT_DEFS[el],
      earned: s.earned[el],
      unlocked: s.earned[el] > 0,
      slot: s.primary === el ? 'primary' : s.secondary === el ? 'secondary' : null,
      opposite: OPPOSITE_ELEMENT[el],
    })),
  };
}
