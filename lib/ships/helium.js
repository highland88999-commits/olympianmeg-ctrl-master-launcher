// lib/ships/helium.js
// HELIUM — the birthing cost (Blade Runner / spacecraft push,
// Merlin Dec 6, 2026).
//
// Helium is what a star costs to birth, and the gate to leave the
// hub: build a ship AND mine enough helium to cover the cost of the
// MOST EXPENSIVE star (blue giant, 500). Two paths in:
//   · FAST: Jupiter 1 gets a mining system like Mars 2 — plots,
//     mines, crew, upgrades, the SAME pattern (same rate/cap
//     tables, same Depot storage helpers, same 1/8th offline
//     credit). This module reuses lib/mars2/build-mode.js helpers
//     and lib/economy/offline-mining.js — it does not reinvent them.
//   · SLOW: time spent in your solar base in the hub mines helium
//     at 1/minute.
// Each created star generates its own helium for mining — a star is
// a helium source, and its helium can fund the next star.
//
// Helium is a registered material (lib/economy/materials.js), so it
// banks into the backpack like any Mars-mined material. Pure,
// node-safe.

import {
  MINE_OUTPUT_PER_MIN,
  MINE_CAPACITY,
  MINE_CREW_SLOTS,
  CREW_OUTPUT_PER_MIN,
  MAX_TIER,
  depotBonusForLevels,
  storageCap,
} from '../mars2/build-mode.js';
import { offlineAccrual } from '../economy/offline-mining.js';
import { STAR_TYPES, mostExpensiveStarCost } from '../solar/stars.js';

/** Slow path: helium per minute while in your solar base in the hub. */
export const HELIUM_PASSIVE_PER_MIN = 1;

/** The gate: enough helium to cover the most expensive star. */
export const LEAVE_HUB_HELIUM = mostExpensiveStarCost();

/**
 * Jupiter 1 helium mining areas — the Mars-2 pattern, four areas,
 * three plots each. Jupiter 1 is the gas giant: helium is skimmed
 * from its atmosphere at named approach plots.
 */
export const JUPITER_HELIUM_AREAS = Object.freeze([
  Object.freeze({ id: 'great-red-spot', name: 'Great Red Spot', plots: 3 }),
  Object.freeze({ id: 'europa-approach', name: 'Europa Approach', plots: 3 }),
  Object.freeze({ id: 'ganymede-approach', name: 'Ganymede Approach', plots: 3 }),
  Object.freeze({ id: 'io-approach', name: 'Io Approach', plots: 3 }),
]);

/** Plot ids for Jupiter 1 helium mining ('helium-<area>-<n>'). */
export function heliumPlotIds() {
  const ids = [];
  for (const area of JUPITER_HELIUM_AREAS) {
    for (let n = 1; n <= area.plots; n++) ids.push(`helium-${area.id}-${n}`);
  }
  return ids;
}

/**
 * A helium mine's live output per minute at a tier with a crew
 * count — the Mars-2 formula exactly: tier base rate + 1/min per
 * crew member.
 */
export function heliumMineRate(tier, crew = 0) {
  const t = [1, 2, 3].includes(tier) ? tier : 1;
  const crewCount = Math.max(0, Math.floor(crew || 0));
  return MINE_OUTPUT_PER_MIN[t - 1] + crewCount * CREW_OUTPUT_PER_MIN;
}

/** Crew slots on a helium mine at a tier (Mars-2 pattern). */
export function heliumMineCrewSlots(tier) {
  const t = [1, 2, 3].includes(tier) ? tier : 1;
  return MINE_CREW_SLOTS[t - 1];
}

/**
 * A helium mine's storage cap: its tier base cap PLUS the Depot
 * bonus — the shared storageCap formula, same as Mars 2.
 * depotLevels is a list of Depot tiers (one per Depot).
 */
export function heliumMineCapacity(tier, depotLevels = []) {
  const t = [1, 2, 3].includes(tier) ? tier : 1;
  return storageCap(MINE_CAPACITY[t - 1], depotLevels);
}

/** The Depot storage bonus for a list of Depot tiers (reused helper). */
export function heliumDepotBonus(depotLevels) {
  return depotBonusForLevels(depotLevels);
}

/** Max mine tier (Mars-2 pattern). */
export const HELIUM_MAX_TIER = MAX_TIER;

/**
 * Offline credit for one helium mine — the shared 1/8th-speed
 * accrual, never past the mine's CURRENT tier cap.
 */
export function heliumOfflineCredit({ ratePerMin, cap, accrued, lastSeenMs, nowMs }) {
  return offlineAccrual({ ratePerMin, cap, accrued, lastSeenMs, nowMs });
}

/**
 * Helium a created star generates per minute for mining.
 * PROVISIONAL (Muse's numbers, for Merlin to correct): bigger,
 * hotter stars give more. A star is a helium source — its helium
 * can fund the next star.
 */
export const STAR_HELIUM_PER_MIN = Object.freeze({
  'red-dwarf': 1,
  'orange-dwarf': 1,
  'yellow': 2,
  'white-dwarf': 2,
  'red-giant': 4,
  'blue-giant': 5,
  'f-yellow-white': 2,
  'a-white': 3,
  'o-blue-white': 6,
});

/** Helium per minute from one created star of a type. */
export function heliumFromStar(starType) {
  return STAR_HELIUM_PER_MIN[starType] || 0;
}

/** Helium per minute from a whole system (all its stars). */
export function heliumFromSystem(stars) {
  let total = 0;
  for (const star of stars || []) total += heliumFromStar(star.type);
  return total;
}

/**
 * The gate to leave the hub: you must have BUILT a ship (at the
 * Venus port platform) AND mined enough helium to cover the cost
 * of the most expensive star. Returns { ok, hasShip, helium,
 * needed, missingShip, missingHelium }.
 */
export function canLeaveHub({ hasShip, helium }) {
  const have = Math.max(0, Math.floor(Number(helium) || 0));
  const needed = LEAVE_HUB_HELIUM;
  const missingHelium = Math.max(0, needed - have);
  const ok = !!hasShip && missingHelium === 0;
  return { ok, hasShip: !!hasShip, helium: have, needed, missingShip: !hasShip, missingHelium };
}

/** Minutes of slow-path (1/min) base time to afford a star type. */
export function passiveMinutesForStar(starType) {
  const star = STAR_TYPES.find((s) => s.id === starType);
  if (!star) return null;
  return Math.ceil(star.heliumCost / HELIUM_PASSIVE_PER_MIN);
}
