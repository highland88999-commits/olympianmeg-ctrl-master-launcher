// lib/combat/damage-law.js — THE DAMAGE RATIO LAW (Dec 20 2026).
//
// One table every weapon, powerup, companion, vehicle and enemy
// is measured against, so "how hard does this hit?" has one
// answer in every realm. Merlin's rulings inside it: Excalibur
// is exactly 300% (3x) of the realm base and its lightning
// chains at half (Dec 19); Hamunaptra powerups carry across
// realms (Dec 20). EVERYTHING ELSE HERE IS DERIVED — builder
// numbers for Merlin to ratify or retune in this one file.
//
// The reference unit is the unequipped native blaster:
// BASE_DAMAGE 20 = 1.0x. A weapon's ratio is rating / 20.
// Realm bases may differ (Alien/Predator native is 34); ratios
// are relative to the realm base, so Excalibur is 3x anywhere.

export const BASE_DAMAGE = 20; // 1.0x — the native blaster
export const EXCALIBUR_RATIO = 3; // Merlin: 300%
export const EXCALIBUR_CHAIN_RATIO = 0.5; // Merlin round: chain at half

// Class law: range/cone mirror lib/alien-predator/hunt.js
// (CLASS_RANGE/CLASS_CONE); interval is the hold-to-fire beat.
// Derived rebalance Dec 20: firearm 180->340 ms and bow
// 650->500 ms — at 180 ms a 34-damage rifle dealt 189 DPS
// against a bow's 14, a 13x spread no rarity justifies.
export const CLASS_LAW = Object.freeze({
  native:  { rangeM: 45, coneRad: 0.21, intervalMs: 350, hand: 'ranged' },
  firearm: { rangeM: 38, coneRad: 0.5,  intervalMs: 340, hand: 'ranged' },
  bow:     { rangeM: 30, coneRad: 0.42, intervalMs: 500, hand: 'ranged' },
  spear:   { rangeM: 4.4, coneRad: 0.7, intervalMs: 450, hand: 'melee' },
  blade:   { rangeM: 3.2, coneRad: 0.85, intervalMs: 380, hand: 'melee' },
  blunt:   { rangeM: 3.0, coneRad: 0.9, intervalMs: 520, hand: 'melee' },
  staff:   { rangeM: 3.6, coneRad: 0.85, intervalMs: 450, hand: 'melee' },
  cane:    { rangeM: 3.0, coneRad: 0.9, intervalMs: 450, hand: 'melee' },
  saber:   { rangeM: 3.4, coneRad: 0.85, intervalMs: 380, hand: 'melee' },
});

// Rarity bands (derived): a weapon's ratio to base should land
// in its band; forge ratings were lifted into band Dec 20
// (common starters sat at 0.3-0.55x, under the free blaster).
export const RARITY_BANDS = Object.freeze({
  common:    { minRatio: 0.5,  maxRatio: 0.95 },
  uncommon:  { minRatio: 0.75, maxRatio: 1.25 },
  rare:      { minRatio: 1.1,  maxRatio: 1.6 },
  epic:      { minRatio: 1.5,  maxRatio: 2.0 },
  legendary: { minRatio: 1.4,  maxRatio: 3.0 },
});

// Enemy HP tiers (derived), in native-blaster shots:
// trash 2, standard 3-4, heavy 8, boss 16, apex 24.
// Hamunaptra fixed Dec 20: warrior 100->60 (standard),
// Anubis 100->320 (boss — he had a minion's health bar).
export const ENEMY_TIERS = Object.freeze({
  trash:    { hp: 40,  nativeShots: 2 },
  standard: { hp: 60,  nativeShots: 3 },
  sturdy:   { hp: 80,  nativeShots: 4 },
  heavy:    { hp: 160, nativeShots: 8 },
  boss:     { hp: 320, nativeShots: 16 },
  apex:     { hp: 480, nativeShots: 24 },
});

// Powerup stacking cap (derived): Damage Up 1.5x and Ammo
// Cache 1.15x stack to 1.725x; nothing may push a hit past
// 2.0x from powerups alone. Excalibur + both = 3 x 1.725 =
// 5.175x base — the ceiling combo, by design.
export const POWERUP_MULT_CAP = 2.0;

// Companion bite (derived): 0.25x base every 1.2 s per joined
// companion — help that shows, never a second player.
export const COMPANION_LAW = Object.freeze({
  damageRatio: 0.25, intervalMs: 1200,
});

// Ranged falloff (derived): full damage to 60% of range,
// easing to 70% at max range. Melee never falls off.
export const FALLOFF = Object.freeze({ startFrac: 0.6, floorScale: 0.7 });

/** A damage number as a ratio of the reference base. */
export function damageRatio(damage, base = BASE_DAMAGE) {
  if (!Number.isFinite(damage) || !base) return 0;
  return damage / base;
}

/** Sustained damage per second for a class + rating. */
export function weaponDps(weaponClass, damage) {
  const law = CLASS_LAW[weaponClass] || CLASS_LAW.native;
  return (Number(damage) || 0) / (law.intervalMs / 1000);
}

/** Whole hits to drop an HP pool (never zero for real damage). */
export function shotsToKill(hp, damage) {
  if (!(damage > 0)) return Infinity;
  return Math.max(1, Math.ceil(hp / damage));
}

/** Is a rating inside its rarity band? Unknown rarity: true. */
export function inRarityBand(rarity, damage, base = BASE_DAMAGE) {
  const band = RARITY_BANDS[rarity];
  if (!band) return true;
  const r = damageRatio(damage, base);
  return r >= band.minRatio && r <= band.maxRatio;
}

/** Falloff scale at a distance for a ranged profile. */
export function falloffScale(distanceM, rangeM, hand = 'ranged') {
  if (hand !== 'ranged' || !(rangeM > 0)) return 1;
  const frac = Math.max(0, Math.min(1, (Number(distanceM) || 0) / rangeM));
  if (frac <= FALLOFF.startFrac) return 1;
  const t = (frac - FALLOFF.startFrac) / (1 - FALLOFF.startFrac);
  return 1 - t * (1 - FALLOFF.floorScale);
}

/** Apply falloff + powerup multiplier (capped) to a hit. */
export function scaledHitDamage({ damage, distanceM = 0, rangeM = 0, hand = 'ranged', powerupMult = 1 } = {}) {
  const mult = Math.max(0, Math.min(POWERUP_MULT_CAP, Number(powerupMult) || 1));
  const raw = (Number(damage) || 0) * falloffScale(distanceM, rangeM, hand) * mult;
  return raw > 0 ? Math.max(1, Math.round(raw)) : 0;
}

/** One companion bite in a realm whose base may differ. */
export function companionBiteDamage(base = BASE_DAMAGE) {
  return Math.max(1, Math.round(base * COMPANION_LAW.damageRatio));
}
