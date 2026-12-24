// lib/combat/elemental-effects.js — ELEMENT TYPE + EFFECT LAW
// (Merlin, Dec 23 2026): "When wizards attack with any weapon,
// they cast elemental damage. Staffs shoot elemental orbs that
// cause severe damage. Poison slowly takes health, configure
// element type and effect." + "By elements I mean the orbs
// collected from the multiverse."
//
// So the elements are the seven multiverse (Monsterverse) orb
// elements of lib/combat/elemental-attunement.js — acid, fire,
// lightning, poison, shadow, sand, frost — and THIS file is
// the one configuration table for what each element DOES when
// it lands on a target. Wizard attacks stamp the effect from
// here (lib/characters/wizard-elemental.js); creature vitals
// tick it (lib/combat/creature-vitals.js tickCreature), so
// poison really does slowly take health in every realm that
// ticks its creatures, and hosts read the modifiers (slow,
// weaken, blind, stun, chain, drain) for their own AI.
//
// Merlin's ruling inside it: POISON SLOWLY TAKES HEALTH — a
// long, slow drain straight off health (venom in the blood,
// past the shield), never a burst. Every other number here is
// DERIVED — builder's calls for Merlin to ratify/retune in
// this one table:
//   * DoT totals are fractions of the hit that applied them,
//     spread over the duration (poison 80% over 8 s = the slow
//     one; fire 50% over 4 s = the fast one; acid 60% over
//     6 s and double against shields — it melts armour first).
//   * Frost chills (move + attack slow), sand grit-blinds
//     (accuracy down, slight slow, small grit DoT), shadow
//     weakens the target's own damage and drains a share of
//     the elemental portion back to the caster, lightning
//     shocks (brief stun) and chains at half to the next
//     target — the Excalibur chain fraction Merlin set.
//   * Re-applying refreshes duration and adds a stack up to
//     the cap; tick damage keeps the strongest hit's rate.
import {
  ATTUNEMENT_DEFS, ATTUNEMENT_ELEMENTS, isAttunementElement,
} from './elemental-attunement.js';

/** The configured effect for every multiverse orb element. */
export const ELEMENT_EFFECTS = Object.freeze({
  poison: Object.freeze({
    element: 'poison', effectId: 'venom', label: 'Venom',
    kind: 'dot', durationMs: 8000, tickMs: 1000,
    dotFracOfHit: 0.8, maxStacks: 3,
    bypassShield: true, shieldMult: 1,
    moveSlowFrac: 0, attackSlowFrac: 0,
    damageDealtMult: 1, accuracyMult: 1,
    stunMs: 0, chainFrac: 0, lifestealFrac: 0,
    describe: 'Poison slowly takes health — venom drains past the shield for 8 seconds.',
  }),
  fire: Object.freeze({
    element: 'fire', effectId: 'burn', label: 'Burn',
    kind: 'dot', durationMs: 4000, tickMs: 500,
    dotFracOfHit: 0.5, maxStacks: 2,
    bypassShield: false, shieldMult: 1,
    moveSlowFrac: 0, attackSlowFrac: 0,
    damageDealtMult: 1, accuracyMult: 1,
    stunMs: 0, chainFrac: 0, lifestealFrac: 0,
    describe: 'Fire burns fast — extra damage over 4 seconds.',
  }),
  acid: Object.freeze({
    element: 'acid', effectId: 'melt', label: 'Melt',
    kind: 'dot', durationMs: 6000, tickMs: 1000,
    dotFracOfHit: 0.6, maxStacks: 2,
    bypassShield: false, shieldMult: 2,
    moveSlowFrac: 0, attackSlowFrac: 0,
    damageDealtMult: 1, accuracyMult: 1,
    stunMs: 0, chainFrac: 0, lifestealFrac: 0,
    describe: 'Acid melts — damage over 6 seconds, double against shields.',
  }),
  frost: Object.freeze({
    element: 'frost', effectId: 'chill', label: 'Chill',
    kind: 'slow', durationMs: 3000, tickMs: 1000,
    dotFracOfHit: 0, maxStacks: 1,
    bypassShield: false, shieldMult: 1,
    moveSlowFrac: 0.35, attackSlowFrac: 0.35,
    damageDealtMult: 1, accuracyMult: 1,
    stunMs: 0, chainFrac: 0, lifestealFrac: 0,
    describe: 'Frost chills — movement and attacks slowed for 3 seconds.',
  }),
  lightning: Object.freeze({
    element: 'lightning', effectId: 'shock', label: 'Shock',
    kind: 'shock', durationMs: 600, tickMs: 600,
    dotFracOfHit: 0, maxStacks: 1,
    bypassShield: false, shieldMult: 1,
    moveSlowFrac: 0, attackSlowFrac: 0,
    damageDealtMult: 1, accuracyMult: 1,
    stunMs: 600, chainFrac: 0.5, lifestealFrac: 0,
    describe: 'Lightning shocks — brief stun, and half the hit chains to the next target.',
  }),
  shadow: Object.freeze({
    element: 'shadow', effectId: 'drain', label: 'Drain',
    kind: 'weaken', durationMs: 5000, tickMs: 1000,
    dotFracOfHit: 0, maxStacks: 1,
    bypassShield: false, shieldMult: 1,
    moveSlowFrac: 0, attackSlowFrac: 0,
    damageDealtMult: 0.75, accuracyMult: 1,
    stunMs: 0, chainFrac: 0, lifestealFrac: 0.25,
    describe: 'Shadow drains — the target hits weaker for 5 seconds and the caster feeds on the hit.',
  }),
  sand: Object.freeze({
    element: 'sand', effectId: 'grit-blind', label: 'Grit-blind',
    kind: 'blind', durationMs: 4000, tickMs: 1000,
    dotFracOfHit: 0.2, maxStacks: 1,
    bypassShield: false, shieldMult: 1,
    moveSlowFrac: 0.15, attackSlowFrac: 0.15,
    damageDealtMult: 1, accuracyMult: 0.6,
    stunMs: 0, chainFrac: 0, lifestealFrac: 0,
    describe: 'Sand grit-blinds — accuracy down and slowed for 4 seconds.',
  }),
});

/** Configured effect for an element, or null (unknown element
 *  honestly has no effect — never invented). */
export function elementalEffectFor(element) {
  return isAttunementElement(element) ? ELEMENT_EFFECTS[element] : null;
}

/** Plain-English effect line for HUDs/panels, or null. */
export function describeElementEffect(element) {
  const cfg = elementalEffectFor(element);
  if (!cfg) return null;
  const def = ATTUNEMENT_DEFS[element];
  return `${def.icon} ${def.label} — ${cfg.describe}`;
}

function effectsOf(target) {
  if (!target || typeof target !== 'object') return null;
  if (!target.elementalEffects || typeof target.elementalEffects !== 'object') {
    target.elementalEffects = {};
  }
  return target.elementalEffects;
}

/**
 * Land an element on a target. hitDamage is the elemental
 * portion of the hit (the DoT total is a fraction of it);
 * strength scales the whole effect (secondary undertow rides
 * at half). Refreshes duration, stacks to the cap, keeps the
 * strongest tick rate. Mutates target.elementalEffects (host
 * owns the object, same as creature vitals). Verdict:
 * { applied, element, effect, stacks, expiresAt }.
 */
export function applyElementalEffect(target, element, {
  hitDamage = 0, now = Date.now(), sourceId = null, strength = 1,
} = {}) {
  const cfg = elementalEffectFor(element);
  const bag = effectsOf(target);
  if (!cfg || !bag || (target && target.dead)) {
    return { applied: false, element: cfg ? element : null, effect: cfg, stacks: 0, expiresAt: 0 };
  }
  const s = Math.max(0, Math.min(2, Number(strength) || 0));
  const ticks = Math.max(1, Math.round(cfg.durationMs / cfg.tickMs));
  const tickDamage = cfg.dotFracOfHit > 0
    ? (Math.max(0, Number(hitDamage) || 0) * cfg.dotFracOfHit * s) / ticks
    : 0;
  const prev = bag[element];
  const live = prev && prev.expiresAt > now;
  const stacks = live ? Math.min(cfg.maxStacks, prev.stacks + 1) : 1;
  const state = {
    element,
    effectId: cfg.effectId,
    stacks,
    strength: Math.max(live ? prev.strength : 0, s),
    tickDamagePerStack: Math.max(live ? prev.tickDamagePerStack : 0, tickDamage),
    appliedAt: live ? prev.appliedAt : now,
    nextTickAt: live ? prev.nextTickAt : now + cfg.tickMs,
    expiresAt: now + cfg.durationMs,
    stunnedUntil: cfg.stunMs > 0 ? now + cfg.stunMs * s : 0,
    sourceId: sourceId || (live ? prev.sourceId : null),
  };
  bag[element] = state;
  return { applied: true, element, effect: cfg, stacks, expiresAt: state.expiresAt };
}

/**
 * Advance a target's effects to `now`. Returns tick events
 * [{ element, effectId, damage, bypassShield, shieldMult,
 * stacks, expired }] — the caller applies the damage (creature
 * vitals does, shield rules included). Expired effects are
 * removed. Poison events arrive one slow tick per second:
 * that IS the slow health drain Merlin ordered.
 */
export function tickElementalEffects(target, now = Date.now()) {
  const bag = target && target.elementalEffects;
  if (!bag || typeof bag !== 'object') return [];
  const events = [];
  for (const element of Object.keys(bag)) {
    const cfg = elementalEffectFor(element);
    const state = bag[element];
    if (!cfg || !state) { delete bag[element]; continue; }
    while (state.tickDamagePerStack > 0
      && state.nextTickAt <= now
      && state.nextTickAt <= state.expiresAt) {
      events.push({
        element,
        effectId: cfg.effectId,
        damage: state.tickDamagePerStack * state.stacks,
        bypassShield: cfg.bypassShield,
        shieldMult: cfg.shieldMult,
        stacks: state.stacks,
        at: state.nextTickAt,
        expired: false,
      });
      state.nextTickAt += cfg.tickMs;
    }
    if (now >= state.expiresAt) {
      delete bag[element];
      events.push({
        element, effectId: cfg.effectId, damage: 0,
        bypassShield: cfg.bypassShield, shieldMult: cfg.shieldMult,
        stacks: 0, at: now, expired: true,
      });
    }
  }
  return events;
}

/**
 * Live modifiers a host's AI/movement reads: slows combine by
 * strongest, weaken/blind multiply, stun is a deadline. No
 * effects = neutral (1s and 0s), never a hidden tax.
 */
export function elementalModifiers(target, now = Date.now()) {
  const out = {
    moveSlowFrac: 0, attackSlowFrac: 0,
    damageDealtMult: 1, accuracyMult: 1,
    stunned: false, stunnedUntil: 0, active: [],
  };
  const bag = target && target.elementalEffects;
  if (!bag || typeof bag !== 'object') return out;
  for (const element of ATTUNEMENT_ELEMENTS) {
    const state = bag[element];
    if (!state || state.expiresAt <= now) continue;
    const cfg = ELEMENT_EFFECTS[element];
    const s = state.strength || 1;
    out.moveSlowFrac = Math.max(out.moveSlowFrac, cfg.moveSlowFrac * s);
    out.attackSlowFrac = Math.max(out.attackSlowFrac, cfg.attackSlowFrac * s);
    out.damageDealtMult *= 1 - (1 - cfg.damageDealtMult) * s;
    out.accuracyMult *= 1 - (1 - cfg.accuracyMult) * s;
    if (state.stunnedUntil > now) {
      out.stunned = true;
      out.stunnedUntil = Math.max(out.stunnedUntil, state.stunnedUntil);
    }
    out.active.push({
      element, effectId: cfg.effectId, label: cfg.label,
      stacks: state.stacks, remainingMs: state.expiresAt - now,
      icon: ATTUNEMENT_DEFS[element].icon,
      color: ATTUNEMENT_DEFS[element].color,
    });
  }
  return out;
}

/** True while the element's effect is live on the target. */
export function hasElementalEffect(target, element, now = Date.now()) {
  const state = target && target.elementalEffects
    ? target.elementalEffects[element] : null;
  return !!state && state.expiresAt > now;
}

/** Wipe every effect (respawn / cleanse). */
export function clearElementalEffects(target) {
  if (target && typeof target === 'object') target.elementalEffects = {};
  return target;
}
