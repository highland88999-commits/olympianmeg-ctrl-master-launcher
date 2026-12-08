// lib/jupiter1/build-mode.js
// JUPITER 1 — HELIUM MINING BUILD MODE (spacecraft push, Dec 8, 2026).
//
// The Mars 2 mining pattern, helium-only: claim a plot in Jupiter's
// atmosphere, place a helium-skimming mine, recruit crew on a crew
// deck, raise storage with a Depot, upgrade, bank helium. Helium is
// the star-birthing cost and the leave-hub gate (lib/ships/helium.js)
// — it is NOT a ship cost. Ships cost Mars-2 resources only.
//
// COSTS ARE PROPOSED (PLAN.md §4 — Merlin's call, open question 4):
// first helium mine per area FREE; extra mine in an area that
// already has one = 20 iron-ore; upgrades T2 = 40 iron-ore + 20
// silicon, T3 = 100 iron-ore + 50 silicon + 25 titanium-ore; first
// crew deck FREE, later ones 30 iron-ore + 15 silicon, upgrades
// T2 = 40 iron-ore + 20 water-ice, T3 = 80 iron-ore + 40 silicon +
// 20 titanium-ore (mirror of barracks); depot T1 = 40 iron-ore +
// 20 silicon, T2 = 60 iron-ore + 30 silicon + 20 water-ice,
// T3 = 100 iron-ore + 50 silicon + 25 titanium-ore (PROVISIONAL,
// same as Mars 2); crew recruit = 10 water-ice + 5 iron-ore. All
// costs are Mars-2 materials — never helium, because a new miner
// has no helium yet.
//
// NO outpost equivalent in this round (PLAN.md open question 7 —
// Merlin's call). There is NO x1.5 multiplier here.
//
// Rates, caps and crew slots are NOT re-derived here: they come
// from lib/ships/helium.js (which reuses the Mars-2 tables), and
// the wallet helpers, Depot bonus and cap formula come from
// lib/mars2/build-mode.js; offline accrual is the shared
// lib/economy/offline-mining.js 1/8th helper.
//
// PLOTS — 18, fixed 3D coords (Jupiter's cloud deck is y = 0;
// stations float above it). Station positions:
//   Great Red Spot    (0, 40, -120)
//   Europa Approach   (-160, 60, 60)
//   Ganymede Approach (160, 60, 60)
//   Io Approach       (0, 80, 180)
// Mine plots sit ~14 m from their station centre (angles 90°,
// 210°, 330°); crew-deck plots ~26 m out (angle 0°); depot plots
// ~26 m out on the other side (angle 180°). Computed coords:
//   helium-great-red-spot-1    (0, 40, -106)     helium-great-red-spot-2  (-12.12, 40, -127)
//   helium-great-red-spot-3    (12.12, 40, -127) crew-deck-1             (26, 40, -120)
//   depot-1                    (-26, 40, -120)
//   helium-europa-approach-1   (-160, 60, 74)    helium-europa-approach-2 (-172.12, 60, 53)
//   helium-europa-approach-3   (-147.88, 60, 53) crew-deck-2             (-134, 60, 60)
//   helium-ganymede-approach-1 (160, 60, 74)     helium-ganymede-approach-2 (147.88, 60, 53)
//   helium-ganymede-approach-3 (172.12, 60, 53)  crew-deck-3             (186, 60, 60)
//   helium-io-approach-1       (0, 80, 194)      helium-io-approach-2     (-12.12, 80, 173)
//   helium-io-approach-3       (12.12, 80, 173)  crew-deck-4             (26, 80, 180)
//   depot-2                    (-26, 80, 180)
//
// Pure, node-safe: no DOM, no React, no THREE. The scene and the
// page share these numbers; tests drive the engine directly.

import {
  BARRACKS_CREW_CAPACITY,
  MAX_TIER,
  EXTRA_MINE_COST,
  CREW_RECRUIT_COST,
  depotBonusForLevels,
  storageCap,
  walletHas,
  walletSpend,
  walletAdd,
} from '../mars2/build-mode.js';
import {
  heliumMineRate,
  heliumMineCrewSlots,
  heliumMineCapacity,
} from '../ships/helium.js';
import { offlineAccrual } from '../economy/offline-mining.js';
import { materialById } from '../economy/materials.js';

/** localStorage key for the build state (device-local). */
export const JUPITER1_STORAGE_KEY = 'jupiter1:build-mode:v1';

/** The material a helium mine yields — the only resource here. */
export const HELIUM_MATERIAL_ID = 'helium';

/** Re-exported Mars-2 helpers — used, never duplicated. */
export {
  EXTRA_MINE_COST,
  CREW_RECRUIT_COST,
  walletHas,
  walletSpend,
  walletAdd,
  depotBonusForLevels,
  storageCap,
  offlineAccrual,
  heliumMineRate,
  heliumMineCrewSlots,
  heliumMineCapacity,
};

// ── Areas & plots ────────────────────────────────────────────────
// Four approach stations in Jupiter's atmosphere, three helium
// plots each. Deterministic — fixed numbers, no profile — so the
// plots never move under a builder.

/** The four Jupiter 1 helium mining areas, with their stations. */
export const JUPITER1_AREAS = Object.freeze([
  Object.freeze({ id: 'great-red-spot', name: 'Great Red Spot', station: Object.freeze({ x: 0, y: 40, z: -120 }) }),
  Object.freeze({ id: 'europa-approach', name: 'Europa Approach', station: Object.freeze({ x: -160, y: 60, z: 60 }) }),
  Object.freeze({ id: 'ganymede-approach', name: 'Ganymede Approach', station: Object.freeze({ x: 160, y: 60, z: 60 }) }),
  Object.freeze({ id: 'io-approach', name: 'Io Approach', station: Object.freeze({ x: 0, y: 80, z: 180 }) }),
]);

/** Mine plots sit this far from their station centre. */
const MINE_RING_M = 14;
/** Crew-deck plots sit this far from their station centre. */
const CREW_DECK_RING_M = 26;
/** Depot plots sit this far from their station centre, opposite side. */
const DEPOT_RING_M = 26;
/** Mine plot angles around a station: 90°, 210°, 330°. */
const MINE_ANGLES = Object.freeze([Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6]);
/** Crew-deck angle around a station: 0° (east side). */
const CREW_DECK_ANGLE = 0;
/** Depot angle around a station: 180° (west side). */
const DEPOT_ANGLE = Math.PI;
/** Which stations carry a depot plot (Great Red Spot, Io). */
const DEPOT_STATIONS = Object.freeze(['great-red-spot', 'io-approach']);

function round2(v) {
  return Math.round(v * 100) / 100;
}

function ringPlot(station, angle, radius) {
  return {
    x: round2(station.x + radius * Math.cos(angle)),
    y: station.y,
    z: round2(station.z + radius * Math.sin(angle)),
  };
}

function buildPlots() {
  const plots = [];
  let crewDeckN = 0;
  let depotN = 0;
  for (const area of JUPITER1_AREAS) {
    const s = area.station;
    for (let i = 0; i < 3; i++) {
      const at = ringPlot(s, MINE_ANGLES[i], MINE_RING_M);
      plots.push(Object.freeze({
        id: `helium-${area.id}-${i + 1}`, kind: 'mine', areaId: area.id,
        x: at.x, y: at.y, z: at.z,
      }));
    }
    crewDeckN += 1;
    const deckAt = ringPlot(s, CREW_DECK_ANGLE, CREW_DECK_RING_M);
    plots.push(Object.freeze({
      id: `crew-deck-${crewDeckN}`, kind: 'crew-deck', areaId: area.id,
      x: deckAt.x, y: deckAt.y, z: deckAt.z,
    }));
    if (DEPOT_STATIONS.includes(area.id)) {
      depotN += 1;
      const depotAt = ringPlot(s, DEPOT_ANGLE, DEPOT_RING_M);
      plots.push(Object.freeze({
        id: `depot-${depotN}`, kind: 'depot', areaId: area.id,
        x: depotAt.x, y: depotAt.y, z: depotAt.z,
      }));
    }
  }
  return Object.freeze(plots);
}

/** All 18 build plots: 12 helium mine plots + 4 crew decks + 2 depots. */
export const JUPITER1_PLOTS = buildPlots();

/** Every plot id, in area order. */
export const JUPITER1_PLOT_IDS = Object.freeze(JUPITER1_PLOTS.map((p) => p.id));

/** Crew a crew deck houses per tier — the Mars-2 barracks table, reused. */
export const CREW_DECK_CAPACITY = BARRACKS_CREW_CAPACITY;

// ── Costs (PROPOSED — PLAN.md §4, Merlin's call) ────────────────
/** The build cost of a building at a tier (Mars-2 materials only, never helium). */
export function heliumBuildCost(kind, tier) {
  if (kind === 'mine') {
    if (tier === 1) return []; // the first mine in an area stakes a free claim
    if (tier === 2) return [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }];
    if (tier === 3) return [{ id: 'iron-ore', qty: 100 }, { id: 'silicon', qty: 50 }, { id: 'titanium-ore', qty: 25 }];
    return null;
  }
  if (kind === 'crew-deck') {
    // Mirror of the Mars-2 barracks costs.
    if (tier === 1) return [{ id: 'iron-ore', qty: 30 }, { id: 'silicon', qty: 15 }];
    if (tier === 2) return [{ id: 'iron-ore', qty: 40 }, { id: 'water-ice', qty: 20 }];
    if (tier === 3) return [{ id: 'iron-ore', qty: 80 }, { id: 'silicon', qty: 40 }, { id: 'titanium-ore', qty: 20 }];
    return null;
  }
  if (kind === 'depot') {
    // Depot costs are PROVISIONAL (same as Mars 2 — unconfirmed
    // until Merlin says so).
    if (tier === 1) return [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }];
    if (tier === 2) return [{ id: 'iron-ore', qty: 60 }, { id: 'silicon', qty: 30 }, { id: 'water-ice', qty: 20 }];
    if (tier === 3) return [{ id: 'iron-ore', qty: 100 }, { id: 'silicon', qty: 50 }, { id: 'titanium-ore', qty: 25 }];
    return null;
  }
  return null;
}

/** The cost of upgrading a building from its current tier. */
export function upgradeCost(building) {
  if (!building || building.tier >= MAX_TIER) return null;
  return heliumBuildCost(building.kind, building.tier + 1);
}

// ── Storage cap — shared formula ─────────────────────────────────
/** The total storage bonus from every Depot in a build state. */
export function depotStorageBonus(state) {
  const levels = (state.buildings || [])
    .filter((b) => b.kind === 'depot')
    .map((b) => b.tier);
  return depotBonusForLevels(levels);
}

/** The cap a helium mine stores before it must be collected: its
 * tier base cap PLUS the Depot bonus. */
export function mineCapacity(building, depotBonus = 0) {
  if (!building || building.kind !== 'mine') return 0;
  const tier = [1, 2, 3].includes(building.tier) ? building.tier : 1;
  return heliumMineCapacity(tier, []) + Math.max(0, Number(depotBonus) || 0);
}

/** How full a helium mine is: { stored, cap, pct, full }. */
export function mineFullness(building, depotBonus = 0) {
  const cap = mineCapacity(building, depotBonus);
  const stored = Math.floor((building && building.accrued) || 0);
  return { stored, cap, pct: cap > 0 ? stored / cap : 0, full: cap > 0 && stored >= cap };
}

// ── State ────────────────────────────────────────────────────────
export function emptyBuildState() {
  return { v: 1, buildings: [], crewTotal: 0, nextBuilding: 1 };
}

export function sanitizeBuildState(raw, plots) {
  const st = (raw && typeof raw === 'object') ? raw : {};
  const buildings = Array.isArray(st.buildings) ? st.buildings : [];
  const clean = [];
  for (const b of buildings) {
    if (!b || typeof b !== 'object') continue;
    if (b.kind !== 'mine' && b.kind !== 'crew-deck' && b.kind !== 'depot') continue;
    if (typeof b.plotId !== 'string' || typeof b.id !== 'string') continue;
    // When the plots are known, a building on a plot that no
    // longer exists (or of the wrong kind for that plot) is stale
    // data — drop it, or a mine with no plot would accrue helium
    // that can never be banked.
    if (plots) {
      const plot = plots.find((p) => p.id === b.plotId);
      if (!plot || plot.kind !== b.kind) continue;
    }
    const tier = [1, 2, 3].includes(b.tier) ? b.tier : 1;
    clean.push({
      id: b.id, plotId: b.plotId, kind: b.kind, tier,
      crew: Math.max(0, Math.floor(b.crew || 0)),
      accrued: Math.max(0, Number(b.accrued) || 0),
      lastTickMs: Number.isFinite(b.lastTickMs) ? b.lastTickMs : Date.now(),
    });
  }
  return {
    v: 1,
    buildings: clean,
    crewTotal: Math.max(0, Math.floor(st.crewTotal || 0)),
    nextBuilding: Math.max(1, Math.floor(st.nextBuilding || 1)),
  };
}

export function loadBuildState(plots) {
  try {
    if (typeof localStorage === 'undefined') return emptyBuildState();
    const raw = localStorage.getItem(JUPITER1_STORAGE_KEY);
    if (!raw) return emptyBuildState();
    const st = sanitizeBuildState(JSON.parse(raw), plots);
    // A load is a reopen, not a new session — the absence pays at
    // 1/8th live speed, never past the mine's CURRENT tier cap,
    // and the clock restarts now so the same span can never pay
    // twice.
    return creditOfflineBuildings(st, Date.now());
  } catch {
    return emptyBuildState();
  }
}

export function saveBuildState(state) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(JUPITER1_STORAGE_KEY, JSON.stringify(sanitizeBuildState(state)));
  } catch {
    // storage unavailable — the build just won't persist on-device
  }
}

// ── Queries ──────────────────────────────────────────────────────
export function buildingById(state, id) {
  return (state.buildings || []).find((b) => b.id === id) || null;
}

export function buildingOnPlot(state, plotId) {
  return (state.buildings || []).find((b) => b.plotId === plotId) || null;
}

export function minesInArea(state, plots, areaId) {
  const plotIds = new Set((plots || []).filter((p) => p.areaId === areaId).map((p) => p.id));
  return (state.buildings || []).filter((b) => b.kind === 'mine' && plotIds.has(b.plotId));
}

export function crewDeckCapacity(state) {
  return (state.buildings || [])
    .filter((b) => b.kind === 'crew-deck')
    .reduce((sum, b) => sum + CREW_DECK_CAPACITY[b.tier - 1], 0);
}

export function crewAssignedTotal(state) {
  return (state.buildings || []).reduce((sum, b) => sum + (b.crew || 0), 0);
}

export function crewIdle(state) {
  return Math.max(0, (state.crewTotal || 0) - crewAssignedTotal(state));
}

/** A helium mine's live rate per minute: tier base + 1/min per crew member. */
export function mineOutputPerMin(building) {
  if (!building || building.kind !== 'mine') return 0;
  return heliumMineRate(building.tier, building.crew || 0);
}

// ── Actions (pure: each returns { ok, reason?, state, wallet? }) ─
function fail(reason, state, wallet) {
  return { ok: false, reason, state, wallet };
}

/** Place a helium mine on a helium plot. The first mine in an
 * area stakes a FREE claim; an extra mine in an area that
 * already has one costs EXTRA_MINE_COST (20 iron-ore). */
export function buildHeliumMine(state, plots, plotId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const plot = (plots || []).find((p) => p.id === plotId);
  if (!plot) return fail('No such plot.', st, wallet);
  if (plot.kind !== 'mine') return fail('Helium mines go on a helium plot — this plot is for a crew deck or a Depot.', st, wallet);
  if (buildingOnPlot(st, plotId)) return fail('That plot already has a building.', st, wallet);
  const existing = minesInArea(st, plots, plot.areaId);
  const cost = existing.length === 0 ? [] : [...EXTRA_MINE_COST];
  if (!walletHas(wallet, cost)) {
    return fail('Not enough iron ore for another mine here — the first claim in an area is free.', st, wallet);
  }
  const nextWallet = walletSpend(wallet, cost);
  const building = {
    id: `b-${st.nextBuilding}`, plotId, kind: 'mine', tier: 1,
    crew: 0, accrued: 0, lastTickMs: nowMs,
  };
  return {
    ok: true, state: { ...st, buildings: [...st.buildings, building], nextBuilding: st.nextBuilding + 1 },
    wallet: nextWallet, building,
  };
}

/** Place a crew deck on a crew-deck plot. The FIRST crew deck is
 * FREE, so a new miner with zero materials can house their first
 * recruit; later crew decks cost heliumBuildCost('crew-deck', 1)
 * = 30 iron ore + 15 silicon. Returns free: true/false so the
 * page can say so. */
export function buildCrewDeck(state, plots, plotId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const plot = (plots || []).find((p) => p.id === plotId);
  if (!plot) return fail('No such plot.', st, wallet);
  if (plot.kind !== 'crew-deck') return fail('Crew decks go on a crew-deck plot — this plot is for a helium mine or a Depot.', st, wallet);
  if (buildingOnPlot(st, plotId)) return fail('That plot already has a building.', st, wallet);
  const hasCrewDeck = (st.buildings || []).some((b) => b.kind === 'crew-deck');
  const cost = hasCrewDeck ? heliumBuildCost('crew-deck', 1) : [];
  if (!walletHas(wallet, cost)) return fail('Not enough materials for a crew deck — 30 iron ore and 15 silicon.', st, wallet);
  const nextWallet = walletSpend(wallet, cost);
  const building = {
    id: `b-${st.nextBuilding}`, plotId, kind: 'crew-deck', tier: 1,
    crew: 0, accrued: 0, lastTickMs: nowMs,
  };
  return {
    ok: true, state: { ...st, buildings: [...st.buildings, building], nextBuilding: st.nextBuilding + 1 },
    wallet: nextWallet, building, free: !hasCrewDeck,
  };
}

/** Place a Depot on a depot plot. A Depot is storage only — it
 * raises every helium mine's max storage by the Depot bonus and
 * never mines, recruits, or produces anything. It starts at
 * level 1 and upgrades through the shared upgrade path. The
 * build cost is PROVISIONAL (same as Mars 2 — unconfirmed until
 * Merlin says so): 40 iron ore + 20 silicon. */
export function buildDepot(state, plots, plotId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const plot = (plots || []).find((p) => p.id === plotId);
  if (!plot) return fail('No such plot.', st, wallet);
  if (plot.kind !== 'depot') return fail('A Depot goes on a depot plot — this plot is for a helium mine or a crew deck.', st, wallet);
  if (buildingOnPlot(st, plotId)) return fail('That plot already has a building.', st, wallet);
  const cost = heliumBuildCost('depot', 1);
  if (!walletHas(wallet, cost)) return fail('Not enough materials for a Depot — 40 iron ore and 20 silicon.', st, wallet);
  const nextWallet = walletSpend(wallet, cost);
  const building = {
    id: `b-${st.nextBuilding}`, plotId, kind: 'depot', tier: 1,
    crew: 0, accrued: 0, lastTickMs: nowMs,
  };
  return {
    ok: true, state: { ...st, buildings: [...st.buildings, building], nextBuilding: st.nextBuilding + 1 },
    wallet: nextWallet, building,
  };
}

/** Upgrade a building one tier — bigger, better output. */
export function upgradeBuilding(state, buildingId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const building = buildingById(st, buildingId);
  if (!building) return fail('No such building.', st, wallet);
  const cost = upgradeCost(building);
  if (!cost) return fail('Already at the top tier.', st, wallet);
  if (!walletHas(wallet, cost)) return fail('Not enough materials for that upgrade.', st, wallet);
  const nextWallet = walletSpend(wallet, cost);
  const next = {
    ...st,
    buildings: st.buildings.map((b) => (b.id === buildingId ? { ...b, tier: b.tier + 1, lastTickMs: nowMs } : b)),
  };
  return { ok: true, state: next, wallet: nextWallet };
}

/** Recruit one crew member at a crew deck. */
export function recruitCrew(state, wallet) {
  const st = sanitizeBuildState(state);
  if (crewDeckCapacity(st) <= 0) return fail('Build a crew deck first — crew need somewhere to live.', st, wallet);
  if (st.crewTotal >= crewDeckCapacity(st)) return fail('The crew decks are full — upgrade them for more crew.', st, wallet);
  if (!walletHas(wallet, CREW_RECRUIT_COST)) return fail('Not enough materials to recruit — 10 water ice and 5 iron ore per crew.', st, wallet);
  const nextWallet = walletSpend(wallet, CREW_RECRUIT_COST);
  return { ok: true, state: { ...st, crewTotal: st.crewTotal + 1 }, wallet: nextWallet };
}

/** Assign idle crew to a helium mine (+1 output/min each) or pull them off. */
export function assignCrew(state, buildingId, delta) {
  const st = sanitizeBuildState(state);
  const building = buildingById(st, buildingId);
  if (!building) return fail('No such building.', st);
  if (building.kind !== 'mine') return fail('Crew work the helium mines — crew decks only house them.', st);
  const want = (building.crew || 0) + delta;
  if (want < 0) return fail('No crew to pull off that mine.', st);
  if (want > heliumMineCrewSlots(building.tier)) {
    return fail(`That mine holds ${heliumMineCrewSlots(building.tier)} crew — upgrade it for more hands.`, st);
  }
  if (delta > 0 && crewIdle(st) < delta) return fail('No idle crew — recruit more at a crew deck.', st);
  const next = {
    ...st,
    buildings: st.buildings.map((b) => (b.id === buildingId ? { ...b, crew: want } : b)),
  };
  return { ok: true, state: next };
}

/**
 * Advance every helium mine's accrued output to nowMs. Output
 * accrues only while the page is open — the tick runs on the live
 * page, never offline. Each mine stops at its cap — its tier cap
 * PLUS the Depot bonus (mineCapacity) — so a Depot upgrade moves
 * the stop point with the on-page cap, and the offline-mining stop
 * point must cap at the same number.
 */
export function tickBuildings(state, nowMs = Date.now(), depotBonus = 0) {
  const st = sanitizeBuildState(state);
  // The Depot bonus: the page passes it explicitly, but a direct
  // caller (tests, offline credit) may not — derive it from the
  // state itself when the passed bonus is 0, so the stop point
  // always moves with the Depot level.
  const bonus = Number(depotBonus) > 0 ? depotBonus : depotStorageBonus(st);
  const buildings = st.buildings.map((b) => {
    if (b.kind !== 'mine') return b;
    const lastTick = Number.isFinite(b.lastTickMs) ? b.lastTickMs : nowMs;
    const elapsedMin = Math.max(0, (nowMs - lastTick) / 60000);
    const cap = mineCapacity(b, bonus);
    const gain = mineOutputPerMin(b) * elapsedMin;
    return {
      ...b,
      accrued: Math.min(cap, b.accrued + gain),
      lastTickMs: nowMs,
    };
  });
  return { ...st, buildings };
}

/** Credit OFFLINE mining for every helium mine in the state: the
 * time since each mine's lastTickMs pays at 1/8th live speed,
 * never past that mine's CURRENT tier cap (mineCapacity — the
 * tier cap plus the Depot bonus — the cap rises with each
 * upgrade, so an upgrade mid-absence raises the ceiling for the
 * remainder). The rate is the live one, crew included
 * (mineOutputPerMin). Crew decks hold nothing, so they are
 * untouched. Every mine's clock restarts at nowMs, so the same
 * span can never pay twice. Returns the new state. */
export function creditOfflineBuildings(state, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const buildings = st.buildings.map((b) => {
    if (b.kind !== 'mine') return b;
    const { accrued } = offlineAccrual({
      ratePerMin: mineOutputPerMin(b),
      cap: mineCapacity(b, depotStorageBonus(st)),
      accrued: b.accrued,
      lastSeenMs: b.lastTickMs,
      nowMs,
    });
    return { ...b, accrued, lastTickMs: nowMs };
  });
  return { ...st, buildings };
}

/** The helium mine claims to save to the server: one row per
 * mine, keyed by plotId — the stable mine key (building ids are
 * device-local counters, not stable across devices). */
export function mineClaimsForSave(state) {
  const st = sanitizeBuildState(state);
  return st.buildings
    .filter((b) => b.kind === 'mine')
    .map((b) => ({
      plotId: b.plotId,
      tier: b.tier,
      crew: b.crew || 0,
      accrued: b.accrued || 0,
      lastSeenMs: Number.isFinite(b.lastTickMs) ? b.lastTickMs : Date.now(),
    }));
}

/**
 * Merge server helium mine claims into the local state (offline
 * mining, cross-device). serverClaims are [{ plotId, tier, crew,
 * accrued, lastSeenMs }] from /api/jupiter1/mines. Claims are
 * keyed by plotId; a server claim for a plot that no longer
 * exists is dropped, the same rule as sanitizeBuildState.
 *
 * - Mine already local on that plot: the NEWER record wins for
 *   tier/crew/accrued-base (by lastSeen), then the time from that
 *   lastSeen to now pays once at 1/8th, capped at the winning
 *   tier's cap. The final holding is the max of the local holding
 *   (already credited at load) and the server-credited one — one
 *   of the two capped paths, never both, never over the cap.
 * - Mine only on the server (claimed on another device): it is
 *   restored here with a synthetic id (`b-srv-<plotId>`, never
 *   colliding with the local `b-N` counter), its server tier/crew,
 *   and its server holding plus 1/8th from its lastSeen, capped.
 * Every touched mine's clock restarts at nowMs. Returns the new
 * state; the input state is untouched when there is nothing to
 * merge.
 */
export function mergeServerMineClaims(state, serverClaims, plots, nowMs = Date.now()) {
  const st = sanitizeBuildState(state, plots);
  if (!Array.isArray(serverClaims) || serverClaims.length === 0) return st;
  const depotBonus = depotStorageBonus(st);
  const buildings = [...st.buildings];
  for (const c of serverClaims) {
    if (!c || typeof c.plotId !== 'string') continue;
    const plot = (plots || []).find((p) => p.id === c.plotId);
    if (!plot || plot.kind !== 'mine') continue;
    const tier = [1, 2, 3].includes(c.tier) ? c.tier : 1;
    const serverCrew = Math.max(0, Math.floor(c.crew || 0));
    const serverLast = Number.isFinite(c.lastSeenMs) ? c.lastSeenMs : null;
    const idx = buildings.findIndex((b) => b.kind === 'mine' && b.plotId === c.plotId);
    if (idx === -1) {
      // Claimed on another device: restore it, credited to now.
      const { accrued } = offlineAccrual({
        ratePerMin: heliumMineRate(tier, serverCrew),
        cap: mineCapacity({ kind: 'mine', tier }, depotBonus),
        accrued: c.accrued,
        lastSeenMs: serverLast === null ? nowMs : serverLast,
        nowMs,
      });
      buildings.push({
        id: `b-srv-${c.plotId}`, plotId: c.plotId, kind: 'mine', tier,
        crew: serverCrew, accrued, lastTickMs: nowMs,
      });
      continue;
    }
    const local = buildings[idx];
    const localLast = Number.isFinite(local.lastTickMs) ? local.lastTickMs : null;
    const serverNewer = serverLast !== null && (localLast === null || serverLast > localLast);
    const base = serverNewer
      ? { tier, crew: serverCrew, accrued: Math.max(0, Number(c.accrued) || 0), lastSeen: serverLast }
      : { tier: local.tier, crew: local.crew || 0, accrued: local.accrued || 0, lastSeen: localLast === null ? nowMs : localLast };
    const { accrued } = offlineAccrual({
      ratePerMin: heliumMineRate(base.tier, base.crew),
      cap: mineCapacity({ kind: 'mine', tier: base.tier }, depotBonus),
      accrued: base.accrued,
      lastSeenMs: base.lastSeen,
      nowMs,
    });
    buildings[idx] = {
      ...local, tier: base.tier, crew: base.crew,
      accrued: Math.max(local.accrued || 0, accrued), lastTickMs: nowMs,
    };
  }
  return { ...st, buildings };
}

/** Collect a helium mine's accrued helium into yields
 * (backpack-bound). */
export function collectBuilding(state, buildingId) {
  const st = sanitizeBuildState(state);
  const building = buildingById(st, buildingId);
  if (!building) return fail('No such building.', st);
  if (building.kind !== 'mine') return fail('Only helium mines hold helium to collect.', st);
  const qty = Math.floor(building.accrued || 0);
  if (qty < 1) return fail('Nothing to collect yet — give the mine time to work.', st);
  const yields = [{ id: HELIUM_MATERIAL_ID, qty }];
  const next = {
    ...st,
    buildings: st.buildings.map((b) => (b.id === buildingId
      ? { ...b, accrued: (b.accrued || 0) - qty }
      : b)),
  };
  return { ok: true, state: next, qty, yields };
}

/** Collect EVERY helium mine's stored output at once — one tap,
 * all mines emptied into yields (grouped by material for the
 * backpack). Per-mine collect still works. */
export function collectAllBuildings(state) {
  const st = sanitizeBuildState(state);
  const yieldsById = new Map();
  const collected = [];
  const nextBuildings = st.buildings.map((b) => {
    if (b.kind !== 'mine') return b;
    const qty = Math.floor(b.accrued || 0);
    if (qty < 1) return b;
    const yields = [{ id: HELIUM_MATERIAL_ID, qty }];
    for (const y of yields) yieldsById.set(y.id, (yieldsById.get(y.id) || 0) + y.qty);
    collected.push({ buildingId: b.id, yields });
    return { ...b, accrued: (b.accrued || 0) - qty };
  });
  if (collected.length === 0) return fail('Nothing to collect yet — give the mines time to work.', st);
  const yields = [...yieldsById.entries()].map(([id, qty]) => ({ id, qty }));
  return { ok: true, state: { ...st, buildings: nextBuildings }, yields, collected };
}

/**
 * Crew auto-collect: every helium mine with crew assigned sweeps
 * its stored helium into yields; mines with NO crew are left
 * alone and keep accruing to the cap. The sweep moves what is
 * stored — it never creates output — so it respects the cap by
 * construction. The page runs it after every live tick AND on
 * load: the live tick is what keeps crew mines empty minute to
 * minute; the on-load sweep banks whatever was stored when the
 * page closed — and the same sweep banks the away-accrual too.
 * Auto-collect is the consumer of offline accrual, not a second
 * accrual system.
 */
export function autoCollect(state) {
  const st = sanitizeBuildState(state);
  const yieldsById = new Map();
  const collected = [];
  const nextBuildings = st.buildings.map((b) => {
    if (b.kind !== 'mine' || (b.crew || 0) < 1) return b;
    const qty = Math.floor(b.accrued || 0);
    if (qty < 1) return b;
    const yields = [{ id: HELIUM_MATERIAL_ID, qty }];
    for (const y of yields) yieldsById.set(y.id, (yieldsById.get(y.id) || 0) + y.qty);
    collected.push({ buildingId: b.id, yields });
    return { ...b, accrued: (b.accrued || 0) - qty };
  });
  const yields = [...yieldsById.entries()].map(([id, qty]) => ({ id, qty }));
  return { state: { ...st, buildings: nextBuildings }, yields, collected };
}

// ── Trade (resource swap) ────────────────────────────────────────────
// PROVISIONAL (Merlin has not confirmed this rate): 3 of one
// resource convert into 1 of another, any pair of the four Mars
// materials — the exact mirror of Mars 2's tradeMaterials
// (lib/mars2/build-mode.js). Existing resources only — no new
// currency. Helium is NOT in the trade list (same as Mars 2);
// whether helium should be tradable is Merlin's call — the
// leave-hub gate needs 500 helium, so trading it away at 3:1
// is a real economic choice, not a default.
export const TRADE_RATE_IN = 3;
export const TRADE_RATE_OUT = 1;

/** Convert `units` of fromId into toId at the trade rate. A pure
 * wallet function — the page banks the returned wallet. */
export function tradeMaterials(wallet, fromId, toId, units) {
  const w = wallet || {};
  const n = Math.floor(Number(units) || 0);
  if (!materialById(fromId) || !materialById(toId)) {
    return { ok: false, reason: 'Trade only runs between known materials.', wallet: w };
  }
  if (fromId === toId) {
    return { ok: false, reason: 'Pick two different materials to trade between.', wallet: w };
  }
  if (n < 1) {
    return { ok: false, reason: 'Trade at least one unit — 3 in for 1 out.', wallet: w };
  }
  const cost = n * TRADE_RATE_IN;
  if ((w[fromId] || 0) < cost) {
    return { ok: false, reason: `Not enough ${materialById(fromId).name} — ${cost} needed for ${n}.`, wallet: w };
  }
  const next = { ...w };
  next[fromId] = (next[fromId] || 0) - cost;
  next[toId] = (next[toId] || 0) + n * TRADE_RATE_OUT;
  return {
    ok: true, wallet: next,
    spent: { id: fromId, qty: cost },
    gained: { id: toId, qty: n * TRADE_RATE_OUT },
  };
}
