// lib/combat/saber.js — lightsaber attack types (Merlin, Dec 16,
// 2026 00:23: "review light saber attack types... review sw
// battlefront two footage of each character to see the options").
//
// Researched from Battlefront II guides/footage descriptions
// (hero ability lists + duelling mechanics): every saber hero
// shares a core — combo chain swings, block/deflect draining
// stamina, parry on clash timing, dash/dodge, jump/leaping
// strike, sprint attack, rear hits harder — and carries three
// signature abilities (Luke push/repulse/rush, Rey dash/mind/
// insight, Yoda unleash/presence/dash, Obi-Wan push/mind/
// defensive rush, Anakin passionate/heroic/pull, Vader throw/
// choke/rage, Kylo pull/frenzy/freeze, Maul throw/choke/spin,
// Dooku lightning/duelist/expose, Grievous thrust/advance/claw,
// Palpatine lightning). Original Olympus implementation: no
// franchise names, assets or text in-game — the eight forge
// crystals each tune a fighting STYLE with three abilities in
// that spirit. Balance numbers are DERIVED, flagged for Merlin.

import { vitalsNow, vitalsSpendStamina, vitalsRefillStamina } from '../vitals/bridge.js';

// Stamina is the UNIVERSAL pool (Merlin Dec 21): no local stamina
// pool, no local regen (universal regen owns that). Costs/cooldowns
// stay; state.stamina is a mirror synced from vitalsNow().
export const SABER_NUMBERS = Object.freeze({
  lightCost: 9, // per combo swing (BF2: attacking drains stamina)
  heavyCost: 22,
  blockDrainPerSec: 14, // holding guard (AIM) drains
  deflectCost: 6, // per turned-aside shot/strike
  exhaustedMs: 1400, // zero stamina: staggered, cannot swing
  comboWindowMs: 650, // chain resets after this gap
  comboScales: Object.freeze([1, 1.08, 1.18, 1.32]), // 4-swing chain, finisher
  heavyScale: 1.9,
  heavyHoldMs: 380, // hold FIRE this long = heavy overhead
  jumpScale: 1.45, // leaping strike
  sprintScale: 1.25,
  rearScale: 1.3, // BF2 rear damage premium (host may apply)
  parryWindowMs: 260, // swing within this after a blocked clash = parry
  parryScale: 1.6,
  guardConeRad: 1.15,
});

const A = (id, label, blurb, o) => Object.freeze({ id, label, blurb, ...o });

// Ability fields: damageScale/rangeM/coneRad feed the host via a
// scaled profile; cooldownMs + stamina gate the orb; charges for
// multi-dash styles. kind: throw|dash|spin|push|pull|grip|
// lightning|frenzy|freeze|mind|rage|repulse|rush|expose.
export const SABER_STYLES = Object.freeze({
  dawn: Object.freeze({
    id: 'dawn', name: 'Guardian', crystal: 'dawn',
    blurb: 'Patient defence, sudden answers.',
    abilities: Object.freeze([
      A('guardian-push', 'PUSH', 'Force wave shoves everything in front back.', { kind: 'push', damageScale: 0.7, rangeM: 9, coneRad: 0.9, cooldownMs: 9000, stamina: 18 }),
      A('guardian-rush', 'RUSH', 'Guarded charge, blade first, deflecting as you go.', { kind: 'rush', damageScale: 1.5, rangeM: 7, coneRad: 0.5, cooldownMs: 11000, stamina: 20 }),
      A('guardian-mind', 'MIND', 'Nearby minds stumble; their next strike falters.', { kind: 'mind', damageScale: 0.4, rangeM: 10, coneRad: 1.2, cooldownMs: 16000, stamina: 16 }),
    ]),
  }),
  ember: Object.freeze({
    id: 'ember', name: 'Ravager', crystal: 'ember',
    blurb: 'Weight, grip and fury.',
    abilities: Object.freeze([
      A('ravager-throw', 'THROW', 'Blade spins out and returns through the line.', { kind: 'throw', damageScale: 1.6, rangeM: 200, coneRad: 0.02, cooldownMs: 10000, stamina: 18 }),
      A('ravager-grip', 'GRIP', 'Crushing hold lifts and slams the target.', { kind: 'grip', damageScale: 1.8, rangeM: 14, coneRad: 0.3, cooldownMs: 15000, stamina: 26 }),
      A('ravager-rage', 'RAGE', 'Fury: swings cost half stamina, hit harder.', { kind: 'rage', damageScale: 1.25, rangeM: 3, coneRad: 0.9, cooldownMs: 22000, stamina: 0, durationMs: 7000 }),
    ]),
  }),
  verdant: Object.freeze({
    id: 'verdant', name: 'Sage', crystal: 'verdant',
    blurb: 'Small, quick, everywhere at once.',
    abilities: Object.freeze([
      A('sage-dash', 'DASH', 'Triple leaping dash-strike, three charges.', { kind: 'dash', damageScale: 1.15, rangeM: 8, coneRad: 0.45, cooldownMs: 8000, stamina: 10, charges: 3 }),
      A('sage-unleash', 'UNLEASH', 'Stored force bursts out in a cone.', { kind: 'push', damageScale: 1.3, rangeM: 8, coneRad: 0.8, cooldownMs: 12000, stamina: 22 }),
      A('sage-presence', 'AURA', 'Calming presence restores stamina to full.', { kind: 'rage', damageScale: 0, rangeM: 0, coneRad: 0, cooldownMs: 20000, stamina: 0, durationMs: 6000 }),
    ]),
  }),
  violet: Object.freeze({
    id: 'violet', name: 'Duelist', crystal: 'violet',
    blurb: 'Fencing precision and crackling spite.',
    abilities: Object.freeze([
      A('duelist-lightning', 'ARC', 'Lightning stun arcs to the target.', { kind: 'lightning', damageScale: 1.1, rangeM: 16, coneRad: 0.35, cooldownMs: 11000, stamina: 20 }),
      A('duelist-expose', 'EXPOSE', 'Mark a weakness; next hits land deeper.', { kind: 'expose', damageScale: 0.5, rangeM: 18, coneRad: 0.3, cooldownMs: 14000, stamina: 12, durationMs: 8000 }),
      A('duelist-flourish', 'FLOURISH', 'Faster chain, cheaper swings for a spell.', { kind: 'rage', damageScale: 1.1, rangeM: 3, coneRad: 0.9, cooldownMs: 20000, stamina: 0, durationMs: 7000 }),
    ]),
  }),
  solar: Object.freeze({
    id: 'solar', name: 'Champion', crystal: 'solar',
    blurb: 'Heroic might, all-in swings.',
    abilities: Object.freeze([
      A('champion-strike', 'STRIKE', 'Passionate overhead strike, huge damage.', { kind: 'rush', damageScale: 2.2, rangeM: 5, coneRad: 0.6, cooldownMs: 12000, stamina: 28 }),
      A('champion-pull', 'PULL', 'Drag enemies off their feet toward you.', { kind: 'pull', damageScale: 0.8, rangeM: 13, coneRad: 0.7, cooldownMs: 11000, stamina: 18 }),
      A('champion-might', 'MIGHT', 'Charged nova around you.', { kind: 'repulse', damageScale: 1.7, rangeM: 7, coneRad: 3.14, cooldownMs: 18000, stamina: 30 }),
    ]),
  }),
  rose: Object.freeze({
    id: 'rose', name: 'Scavenger', crystal: 'rose',
    blurb: 'Raw instinct, dashing heart.',
    abilities: Object.freeze([
      A('scavenger-dash', 'DASH', 'Charging dash strike that floors the target.', { kind: 'dash', damageScale: 1.6, rangeM: 10, coneRad: 0.4, cooldownMs: 10000, stamina: 16 }),
      A('scavenger-mind', 'MIND', 'Daze nearby enemies.', { kind: 'mind', damageScale: 0.4, rangeM: 10, coneRad: 1.2, cooldownMs: 15000, stamina: 14 }),
      A('scavenger-insight', 'INSIGHT', 'Insight: stamina costs halved, guard keen.', { kind: 'rage', damageScale: 1.1, rangeM: 3, coneRad: 0.9, cooldownMs: 21000, stamina: 0, durationMs: 8000 }),
    ]),
  }),
  abyss: Object.freeze({
    id: 'abyss', name: 'Knight', crystal: 'abyss',
    blurb: 'The classic duelling form.',
    abilities: Object.freeze([
      A('knight-push', 'PUSH', 'Force push down the line.', { kind: 'push', damageScale: 0.9, rangeM: 11, coneRad: 0.55, cooldownMs: 9000, stamina: 16 }),
      A('knight-repulse', 'REPULSE', 'Radial burst throws back the ring around you.', { kind: 'repulse', damageScale: 1.2, rangeM: 6.5, coneRad: 3.14, cooldownMs: 14000, stamina: 24 }),
      A('knight-rush', 'RUSH', 'Sprinting rush strike.', { kind: 'rush', damageScale: 1.4, rangeM: 9, coneRad: 0.45, cooldownMs: 10000, stamina: 16 }),
    ]),
  }),
  frost: Object.freeze({
    id: 'frost', name: 'Tempest', crystal: 'frost',
    blurb: 'Spinning storm, never still.',
    abilities: Object.freeze([
      A('tempest-spin', 'SPIN', 'Leaping spin attack through the line.', { kind: 'spin', damageScale: 1.5, rangeM: 6, coneRad: 1.4, cooldownMs: 9000, stamina: 18 }),
      A('tempest-throw', 'THROW', 'Furious blade throw, wide and returning.', { kind: 'throw', damageScale: 1.4, rangeM: 200, coneRad: 0.02, cooldownMs: 10000, stamina: 16 }),
      A('tempest-grip', 'GRIP', 'Grip, lift, slam.', { kind: 'grip', damageScale: 1.6, rangeM: 12, coneRad: 0.35, cooldownMs: 15000, stamina: 24 }),
    ]),
  }),
});

export function saberStyleFor(entry) {
  const crystal = entry && entry.meta && entry.meta.saberForge
    ? entry.meta.saberForge.crystal : null;
  return SABER_STYLES[crystal] || SABER_STYLES.dawn;
}

export function createSaberState(nowMs = 0) {
  return {
    stamina: vitalsNow().stamina, // mirror of the universal pool
    lastSpendAt: -1e9,
    exhaustedUntil: 0,
    comboStep: 0,
    lastSwingAt: -1e9,
    guardSince: null,
    lastClashAt: -1e9,
    cooldownUntil: {},
    charges: {},
    buffUntil: 0,
    buffScale: 1,
    exposedUntil: 0,
    nowMs,
  };
}

/** Regen + exhaustion settle. Pure-ish: mutates and returns state. */
export function settleSaber(state, nowMs) {
  const s = state || createSaberState(nowMs);
  s.nowMs = nowMs;
  // No local regen: sync the mirror + universal exhaustion. The
  // exhaustedUntil timer keeps the old stagger timing on top.
  const v = vitalsNow();
  s.stamina = v.stamina;
  if (v.exhausted && nowMs >= (s.exhaustedUntil || 0)) {
    s.exhaustedUntil = nowMs + SABER_NUMBERS.exhaustedMs;
  }
  if (nowMs - s.lastSwingAt > SABER_NUMBERS.comboWindowMs) s.comboStep = 0;
  return s;
}

export function saberExhausted(state, nowMs) {
  return !!state && nowMs < (state.exhaustedUntil || 0);
}

function spend(state, cost, nowMs) {
  const buffed = nowMs < (state.buffUntil || 0);
  const real = buffed ? cost / 2 : cost;
  const r = vitalsSpendStamina(real); // universal pool
  state.stamina = r.stamina;
  state.lastSpendAt = nowMs;
  if (!r.ok) {
    state.exhaustedUntil = nowMs + SABER_NUMBERS.exhaustedMs;
    return false;
  }
  if (r.exhausted || state.stamina <= 0) state.exhaustedUntil = nowMs + SABER_NUMBERS.exhaustedMs;
  return true;
}

/**
 * One swing. kind: 'light'|'heavy'|'jump'|'sprint'|'parry'.
 * Returns {ok, scale, step, reason} — scale multiplies profile
 * damage. Combo chain advances on light swings, finisher on 4th.
 */
export function saberSwing(state, kind, nowMs) {
  settleSaber(state, nowMs);
  if (saberExhausted(state, nowMs)) return { ok: false, scale: 0, step: 0, reason: 'exhausted' };
  const N = SABER_NUMBERS;
  const cost = kind === 'heavy' ? N.heavyCost : N.lightCost;
  if (!spend(state, cost, nowMs)) return { ok: false, scale: 0, step: 0, reason: 'stamina' };
  let scale = 1;
  if (kind === 'light') {
    scale = N.comboScales[Math.min(state.comboStep, N.comboScales.length - 1)];
    state.comboStep = (state.comboStep + 1) % N.comboScales.length;
  } else if (kind === 'heavy') { scale = N.heavyScale; state.comboStep = 0; }
  else if (kind === 'jump') scale = N.jumpScale;
  else if (kind === 'sprint') scale = N.sprintScale;
  else if (kind === 'parry') scale = N.parryScale;
  if (nowMs < (state.buffUntil || 0)) scale *= state.buffScale || 1;
  if (nowMs < (state.exposedUntil || 0)) scale *= 1.35;
  state.lastSwingAt = nowMs;
  return { ok: true, scale, step: state.comboStep, reason: null };
}

/** Guard held (AIM for saber): drains stamina, stamps guard. */
export function saberGuardTick(state, guarding, nowMs) {
  settleSaber(state, nowMs);
  if (!guarding) { state.guardSince = null; return false; }
  if (state.guardSince == null) state.guardSince = nowMs;
  const dt = 0.1; // hook heartbeat cadence
  const r = vitalsSpendStamina(SABER_NUMBERS.blockDrainPerSec * dt);
  state.stamina = r.stamina;
  state.lastSpendAt = nowMs;
  if (!r.ok || r.exhausted || state.stamina <= 0) state.exhaustedUntil = nowMs + SABER_NUMBERS.exhaustedMs;
  return !saberExhausted(state, nowMs);
}

/** A shot/strike met the guard: deflect cost + clash stamp for parry. */
export function saberDeflect(state, nowMs) {
  settleSaber(state, nowMs);
  state.lastClashAt = nowMs;
  return spend(state, SABER_NUMBERS.deflectCost, nowMs);
}

export function saberParryReady(state, nowMs) {
  return !!state && nowMs - (state.lastClashAt || -1e9) <= SABER_NUMBERS.parryWindowMs;
}

/** Ability gate + spend. Returns {ok, ability, reason, readyInMs}. */
export function saberAbility(state, style, abilityId, nowMs) {
  settleSaber(state, nowMs);
  const ability = style && style.abilities.find((a) => a.id === abilityId);
  if (!ability) return { ok: false, ability: null, reason: 'unknown', readyInMs: 0 };
  if (saberExhausted(state, nowMs) && ability.stamina > 0) {
    return { ok: false, ability, reason: 'exhausted', readyInMs: state.exhaustedUntil - nowMs };
  }
  const readyAt = state.cooldownUntil[ability.id] || 0;
  if ((ability.charges || 1) > 1 && nowMs >= readyAt && (state.charges[ability.id] ?? ability.charges) <= 0) {
    state.charges[ability.id] = ability.charges;
  }
  const charges = ability.charges || 1;
  const left = state.charges[ability.id] ?? charges;
  if (nowMs < readyAt && (charges === 1 || left <= 0)) {
    return { ok: false, ability, reason: 'cooldown', readyInMs: readyAt - nowMs };
  }
  if (ability.stamina > 0 && !spend(state, ability.stamina, nowMs)) {
    return { ok: false, ability, reason: 'stamina', readyInMs: 0 };
  }
  if (charges > 1) {
    state.charges[ability.id] = left - 1;
    if (state.charges[ability.id] <= 0) {
      state.cooldownUntil[ability.id] = nowMs + ability.cooldownMs;
      // stays 0 until cooldown ends; settle refills below
    }
  } else {
    state.cooldownUntil[ability.id] = nowMs + ability.cooldownMs;
  }
  if (ability.kind === 'rage') {
    state.buffUntil = nowMs + (ability.durationMs || 7000);
    state.buffScale = ability.damageScale || 1;
    if (ability.damageScale === 0) state.stamina = vitalsRefillStamina().stamina; // Sage aura refills universal stamina
  }
  if (ability.kind === 'expose') state.exposedUntil = nowMs + (ability.durationMs || 8000);
  state.lastSwingAt = nowMs;
  return { ok: true, ability, reason: null, readyInMs: 0 };
}

export function abilityReadyInMs(state, ability, nowMs) {
  if (!state || !ability) return 0;
  return Math.max(0, (state.cooldownUntil[ability.id] || 0) - nowMs);
}

/** Scaled profile the host fires with (damage/range/cone). */
export function saberScaledProfile(profile, { scale = 1, rangeM = null, coneRad = null, kind = 'light' } = {}) {
  if (!profile) return profile;
  return {
    ...profile,
    damage: Math.max(1, Math.round((profile.damage || 1) * scale)),
    range: rangeM != null ? rangeM : profile.range,
    cone: coneRad != null ? coneRad : profile.cone,
    saberMove: kind,
  };
}
