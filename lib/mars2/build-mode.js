// lib/mars2/build-mode.js
// MARS 2 — BUILD MODE (Merlin, Nov 17, 2026).
//
// Enter build mode and the land shows its plots: claimable squares
// you build on. Mines go ONLY in the designated mining areas —
// four seeded areas, one material each — barracks go anywhere else.
// Barracks recruit crew; crew work the mines and raise output.
// A Depot (Merlin, Dec 6, 2026) raises max storage: every mine's
// cap is its tier cap PLUS the Depot bonus, so a Depot upgrade
// raises storage everywhere at once. The Depot is storage only —
// it does not mine, recruit, or produce anything. Every building
// upgrades: bigger, better output. The materials are the SHARED
// ones (lib/economy/materials.js) — the same ids the rest of the
// ecosystem collects — banked into the backpack, spent from the
// backpack. Costs are materials only (no server gold moves here);
// the loop is device-local, like the orb wallets, and honest
// about it. OFFLINE MINING (Merlin, Dec 6, 2026): a claimed mine
// keeps working while its owner is away, at 1/8th live speed,
// never past its tier cap — the cap is per-tier and rises with
// each upgrade, so the credit reads the mine's CURRENT tier.
// Claims + last-seen timestamps also save to Supabase
// (supabase/mars2-mine-claims.sql) so a mine claimed on one
// device accrues on another; the credit itself still runs in the
// client, on reopen — there is no server-side tick.
//
// Pure, node-safe: no DOM, no React, no THREE. The scene and the
// page share these numbers; tests drive the engine directly.
//
// Mine additions (Merlin, Dec 6, 2026): collect-all, rate +
// fullness, boost, rich veins, trade, crew auto-collect — the
// engine additions live below the wallet helpers; all six ride
// this device-local state and the shared backpack materials.

import { getTerrainHeight } from '../mars/engine.js';
import { monsSite, MONS_RADIUS } from '../mars/cgi.js';
import { outpostSite, WORLD_RADIUS, WALKER_SPAWN } from './world.js';
import { materialById } from '../economy/materials.js';
import { offlineAccrual } from '../economy/offline-mining.js';

/** localStorage key for the build state (device-local). */
export const BUILD_MODE_STORAGE_KEY = 'mars2:build-mode:v1';

/** One plot is an 8×8 m square; one building per plot. */
export const PLOT_SIZE_M = 8;
/** A mining area is a 12 m radius disc of one material. */
export const MINING_AREA_RADIUS_M = 12;

// ── Mining areas ─────────────────────────────────────────────────
// Four seeded areas, one material each. Candidates are fixed
// angles/distances; the first clear slot per material wins —
// clear of the basins, the outpost, the walker spawn, Olympus
// Mons and the other areas, inside the world rim. Deterministic
// per profile, so the areas never move under a builder.
const MINING_AREA_CANDIDATES = Object.freeze([
  Object.freeze({
    id: 'iron-flats', name: 'Iron Flats', materialId: 'iron-ore',
    slots: Object.freeze([[3.9, 58], [4.2, 55], [3.5, 60], [4.5, 52]]),
  }),
  Object.freeze({
    id: 'silica-dunes', name: 'Silica Dunes', materialId: 'silicon',
    slots: Object.freeze([[5.5, 55], [5.9, 52], [0.3, 58], [5.2, 58]]),
  }),
  Object.freeze({
    id: 'titanium-ridge', name: 'Titanium Ridge', materialId: 'titanium-ore',
    slots: Object.freeze([[1.2, 56], [0.9, 58], [1.6, 54], [0.6, 60]]),
  }),
  Object.freeze({
    id: 'ice-cap', name: 'Ice Cap', materialId: 'water-ice',
    slots: Object.freeze([[2.2, 54], [2.6, 52], [1.9, 58], [2.9, 50]]),
  }),
]);

function dist2(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

function slotClear(x, z, profile, outpost, mons, taken) {
  if (Math.hypot(x, z) + MINING_AREA_RADIUS_M > WORLD_RADIUS - 2) return false;
  if (dist2(x, z, outpost.x, outpost.z) < MINING_AREA_RADIUS_M + 22) return false;
  if (dist2(x, z, WALKER_SPAWN.x, WALKER_SPAWN.z) < MINING_AREA_RADIUS_M + 4) return false;
  if (dist2(x, z, mons.x, mons.z) < MONS_RADIUS + MINING_AREA_RADIUS_M) return false;
  for (const b of profile.basins || []) {
    if (dist2(x, z, b.x, b.z) < b.radius * 1.1 + MINING_AREA_RADIUS_M) return false;
  }
  for (const t of taken) {
    if (dist2(x, z, t.x, t.z) < MINING_AREA_RADIUS_M * 2 + 4) return false;
  }
  return true;
}

/** The four designated mining areas for one profile. */
export function miningAreasFor(profile) {
  const outpost = outpostSite(profile);
  const mons = monsSite(profile);
  const areas = [];
  for (const cand of MINING_AREA_CANDIDATES) {
    let placed = null;
    for (const [angle, dist] of cand.slots) {
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (slotClear(x, z, profile, outpost, mons, areas)) {
        placed = {
          id: cand.id, name: cand.name, materialId: cand.materialId,
          x, z, y: getTerrainHeight(x, z, profile),
          radius: MINING_AREA_RADIUS_M,
        };
        break;
      }
    }
    // A material with no clear slot still exists as an area at
    // its first slot — the world must always offer all four
    // materials; the slot is the least-bad ground, never a crash.
    if (!placed) {
      const [angle, dist] = cand.slots[0];
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      placed = {
        id: cand.id, name: cand.name, materialId: cand.materialId,
        x, z, y: getTerrainHeight(x, z, profile),
        radius: MINING_AREA_RADIUS_M,
      };
    }
    areas.push(placed);
  }
  return areas;
}

/** The mining area a point stands in, or null. */
export function miningAreaAt(x, z, areas) {
  for (const a of areas || []) {
    if (dist2(x, z, a.x, a.z) <= a.radius) return a;
  }
  return null;
}

// ── Plots ────────────────────────────────────────────────────────
// Mine plots live inside the mining areas (5 per area: 3 inner + 2 outer); barracks
// plots are the first clear ground on concentric candidate rings
// around the world centre — the outpost sits between two basins,
// so a ring around it leaves too little clear ground. Six plots,
// spread out, each clear of the basins, the Mons, the mining
// areas, the outpost and the spawn. One building per plot.
// Depot plots (Merlin, Dec 6, 2026) are two plots on the outer
// rings, same clearance rules as barracks plots — a Depot is a
// storage structure, so it lives outside the mining areas with
// the barracks. Plots are deterministic per profile — the land
// never reshuffles.
const BARRACKS_PLOT_COUNT = 6;
const BARRACKS_RING_RADII_M = Object.freeze([24, 30, 36, 42, 48, 54]);
const DEPOT_PLOT_COUNT = 2;
const DEPOT_RING_RADII_M = Object.freeze([60, 66, 72]);

/** All build plots for one profile: mine plots + barracks plots + depot plots. */
export function plotsFor(profile) {
  const areas = miningAreasFor(profile);
  const outpost = outpostSite(profile);
  const mons = monsSite(profile);
  const plots = [];
  for (const area of areas) {
    for (let i = 0; i < 3; i++) {
      const angle = (Math.PI / 2) + (i * (Math.PI * 2 / 3));
      const x = area.x + Math.cos(angle) * 6;
      const z = area.z + Math.sin(angle) * 6;
      plots.push({
        id: `mine-${area.materialId}-${i + 1}`,
        kind: 'mine', areaId: area.id,
        // Mine plots sit 6 m from the area centre — inside the 8 m
        // flat radius — so the levelled ground there is the area's
        // own height, not the raw slope (see mars2TerrainHeight).
        x, z, y: area.y,
        size: PLOT_SIZE_M,
      });
    }
  }
  const barracks = [];
  for (const ringR of BARRACKS_RING_RADII_M) {
    if (barracks.length >= BARRACKS_PLOT_COUNT) break;
    for (let step = 0; step < 12 && barracks.length < BARRACKS_PLOT_COUNT; step++) {
      const angle = step * (Math.PI * 2 / 12);
      const x = Math.cos(angle) * ringR;
      const z = Math.sin(angle) * ringR;
      if (Math.hypot(x, z) + PLOT_SIZE_M / 2 > WORLD_RADIUS - 2) continue;
      if (dist2(x, z, mons.x, mons.z) < MONS_RADIUS + PLOT_SIZE_M) continue;
      if (dist2(x, z, outpost.x, outpost.z) < 16) continue;
      if (dist2(x, z, WALKER_SPAWN.x, WALKER_SPAWN.z) < 6) continue;
      let inBasin = false;
      for (const b of profile.basins || []) {
        if (dist2(x, z, b.x, b.z) < b.radius * 1.1 + PLOT_SIZE_M / 2) { inBasin = true; break; }
      }
      if (inBasin) continue;
      if (miningAreaAt(x, z, areas)) continue;
      let tooClose = false;
      for (const p of [...plots, ...barracks]) {
        if (dist2(x, z, p.x, p.z) < 11) { tooClose = true; break; }
      }
      if (tooClose) continue;
      barracks.push({
        id: `barracks-${barracks.length + 1}`, kind: 'barracks', areaId: null,
        x, z, y: getTerrainHeight(x, z, profile),
        size: PLOT_SIZE_M,
      });
    }
  }
  // Outer mine plots (Merlin, Dec 3, 2026 — "more space for
  // mines"): two per area at 11.5 m, 150° and 270° (the inner
  // angles + 60°). The inner three never move — same angles,
  // radius and ids — and the barracks plots above were computed
  // from the inner plots only, so they are byte-identical to
  // today. An outer candidate overlapping any barracks plot is
  // skipped, so the no-overlap invariant holds for any profile.
  const outer = [];
  for (const area of areas) {
    for (const [angle, n] of [[(5 * Math.PI) / 6, 4], [(3 * Math.PI) / 2, 5]]) {
      const x = area.x + Math.cos(angle) * 11.5;
      const z = area.z + Math.sin(angle) * 11.5;
      let overlapsBarracks = false;
      for (const b of barracks) {
        if (Math.abs(x - b.x) < PLOT_SIZE_M && Math.abs(z - b.z) < PLOT_SIZE_M) { overlapsBarracks = true; break; }
      }
      if (overlapsBarracks) continue;
      outer.push({
        id: `mine-${area.materialId}-${n}`,
        kind: 'mine', areaId: area.id,
        // Outer plots sit 11.5 m from the area centre — past the
        // 8 m flat radius — so the ground under them is levelled
        // by the built-mine disc (see mars2TerrainHeight), and
        // the plot height is still the area's own height.
        x, z, y: area.y,
        size: PLOT_SIZE_M,
      });
    }
  }
  // Depot plots (Merlin, Dec 6, 2026): the first clear ground on
  // the outer rings, same clearance rules as the barracks plots
  // above — clear of the basins, the Mons, the mining areas, the
  // outpost, the spawn, and every mine, barracks and outer-mine
  // plot already placed. Two plots, so a builder can raise
  // storage twice over; each Depot's bonus adds to the cap.
  const depots = [];
  for (const ringR of DEPOT_RING_RADII_M) {
    if (depots.length >= DEPOT_PLOT_COUNT) break;
    for (let step = 0; step < 12 && depots.length < DEPOT_PLOT_COUNT; step++) {
      const angle = step * (Math.PI * 2 / 12);
      const x = Math.cos(angle) * ringR;
      const z = Math.sin(angle) * ringR;
      if (Math.hypot(x, z) + PLOT_SIZE_M / 2 > WORLD_RADIUS - 2) continue;
      if (dist2(x, z, mons.x, mons.z) < MONS_RADIUS + PLOT_SIZE_M) continue;
      if (dist2(x, z, outpost.x, outpost.z) < 16) continue;
      if (dist2(x, z, WALKER_SPAWN.x, WALKER_SPAWN.z) < 6) continue;
      let inBasin = false;
      for (const b of profile.basins || []) {
        if (dist2(x, z, b.x, b.z) < b.radius * 1.1 + PLOT_SIZE_M / 2) { inBasin = true; break; }
      }
      if (inBasin) continue;
      if (miningAreaAt(x, z, areas)) continue;
      let tooClose = false;
      for (const p of [...plots, ...barracks, ...outer]) {
        if (dist2(x, z, p.x, p.z) < 11) { tooClose = true; break; }
      }
      if (tooClose) continue;
      depots.push({
        id: `depot-${depots.length + 1}`, kind: 'depot', areaId: null,
        x, z, y: getTerrainHeight(x, z, profile),
        size: PLOT_SIZE_M,
      });
    }
  }
  return [...plots, ...barracks, ...outer, ...depots];
}

/** The plot a point stands on, or null. */
export function plotAt(x, z, plots) {
  for (const p of plots || []) {
    if (Math.abs(x - p.x) <= p.size / 2 && Math.abs(z - p.z) <= p.size / 2) return p;
  }
  return null;
}

// ── Buildings ────────────────────────────────────────────────────
// Mine output per minute by tier; capacity before it must be
// collected; crew slots per mine tier; barracks crew capacity
// per tier. Upgrades make the building bigger (scale) and raise
// output — the two numbers Merlin asked for.
export const MINE_OUTPUT_PER_MIN = Object.freeze([2, 5, 10]);
export const MINE_CAPACITY = Object.freeze([60, 150, 300]);
export const MINE_CREW_SLOTS = Object.freeze([2, 4, 6]);
export const BARRACKS_CREW_CAPACITY = Object.freeze([4, 8, 12]);
// Depot storage bonus by tier (Merlin, Dec 6, 2026 — PROVISIONAL,
// unconfirmed until he says so): each Depot adds this much to
// EVERY mine's cap, so the cap is base tier cap + Depot bonus.
// A level-1 Depot lifts a tier-1 mine from 60 to 110; a level-3
// Depot lifts it to 310. Two Depots add up.
export const DEPOT_STORAGE_BONUS = Object.freeze([50, 120, 250]);
export const BUILDING_SCALE = Object.freeze({
  mine: Object.freeze([1, 1.35, 1.7]),
  barracks: Object.freeze([1, 1.3, 1.6]),
  depot: Object.freeze([1, 1.3, 1.6]),
});
export const MAX_TIER = 3;
/** One crew member adds this much output per minute to its mine. */
export const CREW_OUTPUT_PER_MIN = 1;


// ── Mine additions (Merlin, Dec 6, 2026) ───────────────────────
// Collect-all, rate + fullness, boost, rich veins, trade, crew
// auto-collect. All six ride this device-local state and the
// shared backpack materials — no new currency, no SQL.

/** The cap a mine stores before it must be collected: the base
 * tier cap PLUS the Depot bonus (workstream O — the Depot raises
 * max storage). Today the bonus is 0; O plugs its number in at
 * the page, and every display and every tick reads this one
 * helper, so the cap can never disagree with itself. */
export function mineCapacity(building, depotBonus = 0) {
  if (!building || building.kind !== 'mine') return 0;
  const tier = [1, 2, 3].includes(building.tier) ? building.tier : 1;
  return MINE_CAPACITY[tier - 1] + Math.max(0, Number(depotBonus) || 0);
}

/** How full a mine is: { stored, cap, pct, full }. */
export function mineFullness(building, depotBonus = 0) {
  const cap = mineCapacity(building, depotBonus);
  const stored = Math.floor((building && building.accrued) || 0);
  return { stored, cap, pct: cap > 0 ? stored / cap : 0, full: cap > 0 && stored >= cap };
}

// ── Rich veins ─────────────────────────────────────────────────
// A FEW plots yield more, or two resources at once — deterministic
// per plot (seeded, same plot always the same vein), exactly one
// rich plot per area (4 of 20). 'rich' doubles the mine's own
// rate; 'dual' yields the area material at base rate plus a second
// resource at 1/min. The vein is derived from the plot id alone
// (FNV-1a hash of the area material), so it never moves and old
// saves recompute it on sanitize.
export function richVeinFor(plotId) {
  if (typeof plotId !== 'string') return null;
  const m = /^mine-(iron-ore|silicon|titanium-ore|water-ice)-([1-5])$/.exec(plotId);
  if (!m) return null;
  let h = 0x811c9dc5;
  for (let i = 0; i < m[1].length; i++) {
    h ^= m[1].charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const richN = (h % 5) + 1;
  if (Number(m[2]) !== richN) return null;
  const kind = (h >>> 3) % 2 === 0 ? 'rich' : 'dual';
  if (kind === 'rich') return { kind: 'rich', secondaryId: null };
  const ids = ['iron-ore', 'silicon', 'titanium-ore', 'water-ice'];
  return { kind: 'dual', secondaryId: ids[(ids.indexOf(m[1]) + 1) % ids.length] };
}

function isVeinShape(v) {
  if (!v || typeof v !== 'object') return false;
  if (v.kind === 'rich') return v.secondaryId == null;
  if (v.kind === 'dual') return typeof v.secondaryId === 'string' && !!materialById(v.secondaryId);
  return false;
}

/** The second resource a dual-vein mine yields, or null. */
export function mineSecondaryMaterialId(building) {
  if (!building || !building.vein || building.vein.kind !== 'dual') return null;
  return building.vein.secondaryId || null;
}

/** The material a mine on this plot yields — from the plot id
 * the engine itself generates (`mine-<material>-<n>`). The
 * plots-aware resolver (mineMaterialId) stays canonical; this
 * is the fallback when a caller has no plots list. */
function mineMaterialIdFromPlotId(plotId) {
  const m = typeof plotId === 'string'
    ? /^mine-(iron-ore|silicon|titanium-ore|water-ice)-[1-5]$/.exec(plotId)
    : null;
  return m ? m[1] : null;
}

// ── Boost ──────────────────────────────────────────────────────
// PROVISIONAL (Merlin has not confirmed these numbers): spend
// resources to double ONE mine's output for 10 minutes. One mine
// boosted at a time across the whole build.
export const BOOST_DURATION_MS = 10 * 60 * 1000;
export const BOOST_COST = Object.freeze([
  { id: 'water-ice', qty: 10 }, { id: 'silicon', qty: 10 },
]);

/** True while a boost is running on this building at nowMs. */
export function isBoosted(building, nowMs = Date.now()) {
  return !!(building && Number.isFinite(building.boostUntilMs) && building.boostUntilMs > nowMs);
}

// ── Trade ──────────────────────────────────────────────────────
// PROVISIONAL (Merlin has not confirmed this rate): 3 of one
// resource convert into 1 of another, any pair of the four Mars
// materials. Existing resources only — no new currency.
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

/** The build cost of a building at a tier (materials only). */
export function buildCost(kind, tier) {
  if (kind === 'mine') {
    if (tier === 1) return []; // the first mine in an area stakes a free claim
    if (tier === 2) return [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }];
    return [{ id: 'iron-ore', qty: 100 }, { id: 'silicon', qty: 50 }, { id: 'titanium-ore', qty: 25 }];
  }
  if (kind === 'barracks') {
    if (tier === 1) return [{ id: 'iron-ore', qty: 30 }, { id: 'silicon', qty: 15 }];
    if (tier === 2) return [{ id: 'iron-ore', qty: 40 }, { id: 'water-ice', qty: 20 }];
    return [{ id: 'iron-ore', qty: 80 }, { id: 'silicon', qty: 40 }, { id: 'titanium-ore', qty: 20 }];
  }
  if (kind === 'depot') {
    // Depot costs are PROVISIONAL (Dec 6, 2026 — unconfirmed
    // until Merlin says so), following the barracks pattern:
    // a level-1 Depot costs a little more than level-1 barracks,
    // and each upgrade costs more than the last.
    if (tier === 1) return [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }];
    if (tier === 2) return [{ id: 'iron-ore', qty: 60 }, { id: 'silicon', qty: 30 }, { id: 'water-ice', qty: 20 }];
    return [{ id: 'iron-ore', qty: 100 }, { id: 'silicon', qty: 50 }, { id: 'titanium-ore', qty: 25 }];
  }
  return null;
}

/** The cost of an extra mine in an area that already has one. */
export const EXTRA_MINE_COST = Object.freeze([{ id: 'iron-ore', qty: 20 }]);

/** The cost of recruiting one crew member. */
export const CREW_RECRUIT_COST = Object.freeze([
  { id: 'water-ice', qty: 10 }, { id: 'iron-ore', qty: 5 },
]);

/** The cost of upgrading a building from its current tier. */
export function upgradeCost(building) {
  if (!building || building.tier >= MAX_TIER) return null;
  return buildCost(building.kind, building.tier + 1);
}

// ── Storage cap — shared by Mars 2 and Jupiter 1 ───────────────
// The cap formula (Merlin, Dec 6, 2026): cap = base tier cap +
// Depot bonus. A mine's base cap is its tier cap; the Depot
// bonus is the sum of every Depot's tier bonus. The same formula
// carries to Jupiter 1's helium storage when that system lands —
// helium's base cap plus the same Depot bonus — so these helpers
// are pure and take no Mars state: storageCap(baseCap, levels)
// is the whole formula, depotBonusForLevels(levels) is the bonus
// half of it. Mars 2 calls them through depotStorageBonus(state)
// and mineCapacity(building, depotBonus) below; the offline-mining
// stop point caps at mineCapacity too, so a Depot upgrade moves
// the offline stop point with the on-page cap.

/** The storage bonus for a list of Depot tiers (one per Depot). */
export function depotBonusForLevels(levels) {
  let bonus = 0;
  for (const tier of levels || []) {
    if (tier >= 1 && tier <= MAX_TIER) bonus += DEPOT_STORAGE_BONUS[tier - 1];
  }
  return bonus;
}

/** The shared cap formula: base cap + Depot bonus. */
export function storageCap(baseCap, depotLevels) {
  return Math.max(0, baseCap || 0) + depotBonusForLevels(depotLevels);
}

/** The total storage bonus from every Depot in a build state. */
export function depotStorageBonus(state) {
  const levels = (state.buildings || [])
    .filter((b) => b.kind === 'depot')
    .map((b) => b.tier);
  return depotBonusForLevels(levels);
}

// ── Wallet helpers (plain { materialId: qty } maps) ─────────────
export function walletHas(wallet, costs) {
  const w = wallet || {};
  return (costs || []).every((c) => (w[c.id] || 0) >= c.qty);
}

export function walletSpend(wallet, costs) {
  if (!walletHas(wallet, costs)) return null;
  const next = { ...(wallet || {}) };
  for (const c of costs || []) next[c.id] = (next[c.id] || 0) - c.qty;
  return next;
}

export function walletAdd(wallet, yields) {
  const next = { ...(wallet || {}) };
  for (const y of yields || []) {
    if (!y || !materialById(y.id) || !(y.qty > 0)) continue;
    next[y.id] = (next[y.id] || 0) + y.qty;
  }
  return next;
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
    if (b.kind !== 'mine' && b.kind !== 'barracks' && b.kind !== 'depot') continue;
    if (typeof b.plotId !== 'string' || typeof b.id !== 'string') continue;
    // When the land is known, a building on a plot that no longer
    // exists (or of the wrong kind for that plot) is stale data —
    // drop it, or a mine with no plot would accrue yield that can
    // never be banked.
    if (plots) {
      const plot = plots.find((p) => p.id === b.plotId);
      if (!plot || plot.kind !== b.kind) continue;
    }
    const tier = [1, 2, 3].includes(b.tier) ? b.tier : 1;
    // Rich veins are deterministic per plot, so an old save (or a
    // hand-edited one) recomputes its vein from the plot id — a
    // mine never loses its vein, and a vein never moves.
    const vein = b.kind === 'mine'
      ? (isVeinShape(b.vein) ? b.vein : richVeinFor(b.plotId))
      : null;
    clean.push({
      id: b.id, plotId: b.plotId, kind: b.kind, tier,
      crew: Math.max(0, Math.floor(b.crew || 0)),
      accrued: Math.max(0, Number(b.accrued) || 0),
      accrued2: Math.max(0, Number(b.accrued2) || 0),
      boostUntilMs: Number.isFinite(b.boostUntilMs) && b.boostUntilMs > 0 ? b.boostUntilMs : 0,
      vein,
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
    const raw = localStorage.getItem(BUILD_MODE_STORAGE_KEY);
    if (!raw) return emptyBuildState();
    const st = sanitizeBuildState(JSON.parse(raw), plots);
    // OFFLINE MINING (Merlin, Dec 6, 2026): a load is a reopen, not
    // a new session — the absence pays at 1/8th live speed, never
    // past the mine's CURRENT tier cap, and the clock restarts now
    // so the same span can never pay twice. (Before this round the
    // clocks restarted here and the absence paid nothing.)
    return creditOfflineBuildings(st, Date.now());
  } catch {
    return emptyBuildState();
  }
}

export function saveBuildState(state) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(BUILD_MODE_STORAGE_KEY, JSON.stringify(sanitizeBuildState(state)));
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

/**
 * One level disc per built mine — the ground under it flattens
 * to the plot height (see mars2TerrainHeight in terrain.js).
 * Returns [{ x, z, y }] with y = the plot height (= area height).
 */
export function mineLevelDiscs(state, plots) {
  const discs = [];
  for (const b of (state.buildings || [])) {
    if (b.kind !== 'mine') continue;
    const plot = (plots || []).find((p) => p.id === b.plotId);
    if (!plot) continue;
    discs.push({ x: plot.x, z: plot.z, y: plot.y });
  }
  return discs;
}

export function barracksCapacity(state) {
  return (state.buildings || [])
    .filter((b) => b.kind === 'barracks')
    .reduce((sum, b) => sum + BARRACKS_CREW_CAPACITY[b.tier - 1], 0);
}

export function crewAssignedTotal(state) {
  return (state.buildings || []).reduce((sum, b) => sum + (b.crew || 0), 0);
}

export function crewIdle(state) {
  return Math.max(0, (state.crewTotal || 0) - crewAssignedTotal(state));
}

/** The mine's base rate per minute: tier rate + crew, ×2 on a rich vein. No boost — see mineOutputPerMin. */
export function mineBaseOutputPerMin(building) {
  if (!building || building.kind !== 'mine') return 0;
  const base = MINE_OUTPUT_PER_MIN[building.tier - 1] + (building.crew || 0) * CREW_OUTPUT_PER_MIN;
  return building.vein && building.vein.kind === 'rich' ? base * 2 : base;
}

/** The second resource a dual-vein mine yields per minute (1/min), or 0. */
export function mineSecondaryOutputPerMin(building) {
  if (!building || building.kind !== 'mine') return 0;
  return building.vein && building.vein.kind === 'dual' ? 1 : 0;
}

/** The mine's live rate per minute at nowMs — base, doubled while a boost runs. */
export function mineOutputPerMin(building, nowMs = Date.now()) {
  if (!building || building.kind !== 'mine') return 0;
  const base = mineBaseOutputPerMin(building);
  return isBoosted(building, nowMs) ? base * 2 : base;
}

// ── Actions (pure: each returns { ok, reason?, state, wallet? }) ─
function fail(reason, state, wallet) {
  return { ok: false, reason, state, wallet };
}

/** Place a mine on a plot inside a mining area. */
export function buildMine(state, plots, plotId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const plot = (plots || []).find((p) => p.id === plotId);
  if (!plot) return fail('No such plot.', st, wallet);
  if (plot.kind !== 'mine') return fail('Mines go in a mining area — this plot is for barracks.', st, wallet);
  if (buildingOnPlot(st, plotId)) return fail('That plot already has a building.', st, wallet);
  const existing = minesInArea(st, plots, plot.areaId);
  const cost = existing.length === 0 ? [] : [...EXTRA_MINE_COST];
  if (!walletHas(wallet, cost)) {
    return fail('Not enough iron ore for another mine here — the first claim in an area is free.', st, wallet);
  }
  const nextWallet = walletSpend(wallet, cost);
  const building = {
    id: `b-${st.nextBuilding}`, plotId, kind: 'mine', tier: 1,
    crew: 0, accrued: 0, accrued2: 0, boostUntilMs: 0,
    vein: richVeinFor(plotId), lastTickMs: nowMs,
  };
  return {
    ok: true, state: { ...st, buildings: [...st.buildings, building], nextBuilding: st.nextBuilding + 1 },
    wallet: nextWallet, building,
  };
}

/** Place barracks on a non-mining plot. The FIRST barracks is
 * FREE (Merlin, Dec 3, 2026 — the first barracks should be free
 * so a new user with zero materials can house their first
 * recruit); later barracks cost buildCost('barracks', 1) = 30
 * iron ore + 15 silicon. buildCost itself is untouched — tier
 * upgrades still price through it. Returns additive free:
 * true/false so the page can say so. */
export function buildBarracks(state, plots, plotId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const plot = (plots || []).find((p) => p.id === plotId);
  if (!plot) return fail('No such plot.', st, wallet);
  if (plot.kind !== 'barracks') return fail('Barracks go outside the mining areas — this plot is for a mine.', st, wallet);
  if (buildingOnPlot(st, plotId)) return fail('That plot already has a building.', st, wallet);
  const hasBarracks = (st.buildings || []).some((b) => b.kind === 'barracks');
  const cost = hasBarracks ? buildCost('barracks', 1) : [];
  if (!walletHas(wallet, cost)) return fail('Not enough materials for barracks — 30 iron ore and 15 silicon.', st, wallet);
  const nextWallet = walletSpend(wallet, cost);
  const building = {
    id: `b-${st.nextBuilding}`, plotId, kind: 'barracks', tier: 1,
    crew: 0, accrued: 0, lastTickMs: nowMs,
  };
  return {
    ok: true, state: { ...st, buildings: [...st.buildings, building], nextBuilding: st.nextBuilding + 1 },
    wallet: nextWallet, building, free: !hasBarracks,
  };
}

/** Place a Depot on a depot plot. A Depot is storage only — it
 * raises every mine's max storage by DEPOT_STORAGE_BONUS[tier-1]
 * and never mines, recruits, or produces anything. It starts at
 * level 1 and upgrades through the shared upgrade path. The
 * build cost is PROVISIONAL (Dec 6, 2026 — unconfirmed until
 * Merlin says so): 40 iron ore + 20 silicon. */
export function buildDepot(state, plots, plotId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const plot = (plots || []).find((p) => p.id === plotId);
  if (!plot) return fail('No such plot.', st, wallet);
  if (plot.kind !== 'depot') return fail('A Depot goes on a gold depot plot — this plot is for something else.', st, wallet);
  if (buildingOnPlot(st, plotId)) return fail('That plot already has a building.', st, wallet);
  const cost = buildCost('depot', 1);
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

/** Recruit one crew member at the barracks. */
export function recruitCrew(state, wallet) {
  const st = sanitizeBuildState(state);
  if (barracksCapacity(st) <= 0) return fail('Build barracks first — crew need somewhere to live.', st, wallet);
  if (st.crewTotal >= barracksCapacity(st)) return fail('The barracks are full — upgrade them for more crew.', st, wallet);
  if (!walletHas(wallet, CREW_RECRUIT_COST)) return fail('Not enough materials to recruit — 10 water ice and 5 iron ore per crew.', st, wallet);
  const nextWallet = walletSpend(wallet, CREW_RECRUIT_COST);
  return { ok: true, state: { ...st, crewTotal: st.crewTotal + 1 }, wallet: nextWallet };
}

/** Assign idle crew to a mine (+1 output/min each) or pull them off. */
export function assignCrew(state, buildingId, delta) {
  const st = sanitizeBuildState(state);
  const building = buildingById(st, buildingId);
  if (!building) return fail('No such building.', st);
  if (building.kind !== 'mine') return fail('Crew work the mines — barracks only house them.', st);
  const want = (building.crew || 0) + delta;
  if (want < 0) return fail('No crew to pull off that mine.', st);
  if (want > MINE_CREW_SLOTS[building.tier - 1]) {
    return fail(`That mine holds ${MINE_CREW_SLOTS[building.tier - 1]} crew — upgrade it for more hands.`, st);
  }
  if (delta > 0 && crewIdle(st) < delta) return fail('No idle crew — recruit more at the barracks.', st);
  const next = {
    ...st,
    buildings: st.buildings.map((b) => (b.id === buildingId ? { ...b, crew: want } : b)),
  };
  return { ok: true, state: next };
}

/**
 * Advance every mine's accrued output to nowMs. Output accrues
 * only while the page is open — the tick runs on the live page,
 * never offline. Each mine stops at its cap — its tier cap PLUS
 * the Depot bonus (mineCapacity) — so a Depot upgrade moves the
 * stop point with the on-page cap, and the offline-mining stop
 * point must cap at the same number.
 */
export function tickBuildings(state, nowMs = Date.now(), depotBonus = 0) {
  const st = sanitizeBuildState(state);
  // The Depot bonus: the page passes it explicitly (P's thread), but
  // a direct caller (tests, offline credit) may not — derive it from
  // the state itself when the passed bonus is 0, so the stop point
  // always moves with the Depot level (workstream O).
  const bonus = Number(depotBonus) > 0 ? depotBonus : depotStorageBonus(st);
  const buildings = st.buildings.map((b) => {
    if (b.kind !== 'mine') return b;
    const lastTick = Number.isFinite(b.lastTickMs) ? b.lastTickMs : nowMs;
    const elapsedMin = Math.max(0, (nowMs - lastTick) / 60000);
    const cap = mineCapacity(b, bonus);
    // A boost that ends mid-interval only doubles the minutes
    // before it ends — the rest accrues at base rate.
    const base = mineBaseOutputPerMin(b);
    const boostedMin = Number.isFinite(b.boostUntilMs) && b.boostUntilMs > lastTick
      ? Math.max(0, Math.min((Math.min(nowMs, b.boostUntilMs) - lastTick) / 60000, elapsedMin))
      : 0;
    const gain = base * (elapsedMin - boostedMin) + base * 2 * boostedMin;
    const secondaryBase = mineSecondaryOutputPerMin(b);
    const gain2 = secondaryBase * (elapsedMin - boostedMin) + secondaryBase * 2 * boostedMin;
    return {
      ...b,
      accrued: Math.min(cap, b.accrued + gain),
      accrued2: Math.min(cap, (b.accrued2 || 0) + gain2),
      lastTickMs: nowMs,
    };
  });
  return { ...st, buildings };
}

/** Credit OFFLINE mining for every mine in the state: the time
 * since each mine's lastTickMs pays at 1/8th live speed, never past
 * that mine's CURRENT tier cap (mineCapacity — the tier cap plus
 * the Depot bonus — the cap rises with each upgrade, so an upgrade
 * mid-absence raises the ceiling for the remainder). The rate is
 * the live one, crew
 * included (mineOutputPerMin). Barracks hold nothing, so they are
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

/** The mine claims to save to the server: one row per mine, keyed
 * by plotId — the stable mine key (building ids are device-local
 * counters, not stable across devices). */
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
 * Merge server mine claims into the local state (offline mining,
 * cross-device). serverClaims are [{ plotId, tier, crew, accrued,
 * lastSeenMs }] from /api/mars2/mines. Claims are keyed by plotId;
 * a server claim for a plot that no longer exists is dropped, the
 * same rule as sanitizeBuildState.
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
        ratePerMin: MINE_OUTPUT_PER_MIN[tier - 1] + serverCrew * CREW_OUTPUT_PER_MIN,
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
      ratePerMin: MINE_OUTPUT_PER_MIN[base.tier - 1] + (base.crew || 0) * CREW_OUTPUT_PER_MIN,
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

/** Collect a mine's accrued output into yields (backpack-bound).
 * Yields carry every material the mine holds — its own, plus the
 * second resource on a dual vein. `qty` stays the primary qty
 * for the callers that already read it. */
export function collectBuilding(state, buildingId, plots = null) {
  const st = sanitizeBuildState(state);
  const building = buildingById(st, buildingId);
  if (!building) return fail('No such building.', st);
  if (building.kind !== 'mine') return fail('Only mines hold materials to collect.', st);
  const qty = Math.floor(building.accrued || 0);
  const qty2 = Math.floor(building.accrued2 || 0);
  if (qty < 1 && qty2 < 1) return fail('Nothing to collect yet — give the mine time to work.', st);
  const yields = [];
  const matId = (plots ? mineMaterialId(building, plots) : null)
    || mineMaterialIdFromPlotId(building.plotId);
  if (qty >= 1 && matId) yields.push({ id: matId, qty });
  const secondaryId = mineSecondaryMaterialId(building);
  if (qty2 >= 1 && secondaryId) yields.push({ id: secondaryId, qty: qty2 });
  const next = {
    ...st,
    buildings: st.buildings.map((b) => (b.id === buildingId
      ? { ...b, accrued: (b.accrued || 0) - qty, accrued2: (b.accrued2 || 0) - qty2 }
      : b)),
  };
  return { ok: true, state: next, qty, yields };
}

/** Collect EVERY mine's stored output at once — one tap, all
 * mines emptied into yields (grouped by material for the
 * backpack). Per-mine collect still works. */
export function collectAllBuildings(state, plots) {
  const st = sanitizeBuildState(state);
  const yieldsById = new Map();
  const collected = [];
  const nextBuildings = st.buildings.map((b) => {
    if (b.kind !== 'mine') return b;
    const qty = Math.floor(b.accrued || 0);
    const qty2 = Math.floor(b.accrued2 || 0);
    if (qty < 1 && qty2 < 1) return b;
    const yields = [];
    const matId = (plots ? mineMaterialId(b, plots) : null) || mineMaterialIdFromPlotId(b.plotId);
    if (qty >= 1 && matId) yields.push({ id: matId, qty });
    const secondaryId = mineSecondaryMaterialId(b);
    if (qty2 >= 1 && secondaryId) yields.push({ id: secondaryId, qty: qty2 });
    if (yields.length === 0) return b;
    for (const y of yields) yieldsById.set(y.id, (yieldsById.get(y.id) || 0) + y.qty);
    collected.push({ buildingId: b.id, yields });
    return { ...b, accrued: (b.accrued || 0) - qty, accrued2: (b.accrued2 || 0) - qty2 };
  });
  if (collected.length === 0) return fail('Nothing to collect yet — give the mines time to work.', st);
  const yields = [...yieldsById.entries()].map(([id, qty]) => ({ id, qty }));
  return { ok: true, state: { ...st, buildings: nextBuildings }, yields, collected };
}

/** Boost one mine: double its output for BOOST_DURATION_MS, at
 * BOOST_COST. One mine boosted at a time across the whole build. */
export function boostMine(state, buildingId, wallet, nowMs = Date.now()) {
  const st = sanitizeBuildState(state);
  const building = buildingById(st, buildingId);
  if (!building) return fail('No such building.', st, wallet);
  if (building.kind !== 'mine') return fail('Only mines can be boosted.', st, wallet);
  if (isBoosted(building, nowMs)) return fail('That mine is already boosted.', st, wallet);
  const other = (st.buildings || []).find(
    (b) => b.kind === 'mine' && b.id !== buildingId && isBoosted(b, nowMs),
  );
  if (other) return fail('Only one mine can be boosted at a time — wait for the other boost to end.', st, wallet);
  if (!walletHas(wallet, BOOST_COST)) {
    return fail('Not enough materials to boost — 10 water ice and 10 silicon.', st, wallet);
  }
  const nextWallet = walletSpend(wallet, BOOST_COST);
  const boostUntilMs = nowMs + BOOST_DURATION_MS;
  const next = {
    ...st,
    buildings: st.buildings.map((b) => (b.id === buildingId ? { ...b, boostUntilMs } : b)),
  };
  return { ok: true, state: next, wallet: nextWallet, boostUntilMs };
}

/**
 * Crew auto-collect: every mine with crew assigned sweeps its
 * stored output into yields; mines with NO crew are left alone
 * and keep accruing to the cap. The sweep moves what is stored
 * — it never creates output — so it respects the cap by
 * construction. The page runs it after every live tick AND on
 * load: the live tick is what keeps crew mines empty minute to
 * minute; the on-load sweep banks whatever was stored when the
 * page closed — and, once workstream N lands offline accrual,
 * the same sweep banks the away-accrual too. Auto-collect is the
 * consumer of N's accrual, not a second accrual system.
 */
export function autoCollect(state, plots) {
  const st = sanitizeBuildState(state);
  const yieldsById = new Map();
  const collected = [];
  const nextBuildings = st.buildings.map((b) => {
    if (b.kind !== 'mine' || (b.crew || 0) < 1) return b;
    const qty = Math.floor(b.accrued || 0);
    const qty2 = Math.floor(b.accrued2 || 0);
    if (qty < 1 && qty2 < 1) return b;
    const yields = [];
    const matId = (plots ? mineMaterialId(b, plots) : null) || mineMaterialIdFromPlotId(b.plotId);
    if (qty >= 1 && matId) yields.push({ id: matId, qty });
    const secondaryId = mineSecondaryMaterialId(b);
    if (qty2 >= 1 && secondaryId) yields.push({ id: secondaryId, qty: qty2 });
    if (yields.length === 0) return b;
    for (const y of yields) yieldsById.set(y.id, (yieldsById.get(y.id) || 0) + y.qty);
    collected.push({ buildingId: b.id, yields });
    return { ...b, accrued: (b.accrued || 0) - qty, accrued2: (b.accrued2 || 0) - qty2 };
  });
  const yields = [...yieldsById.entries()].map(([id, qty]) => ({ id, qty }));
  return { state: { ...st, buildings: nextBuildings }, yields, collected };
}

/** The material a mine yields — from its plot's mining area. */
export function mineMaterialId(building, plots) {
  if (!building || building.kind !== 'mine') return null;
  const plot = (plots || []).find((p) => p.id === building.plotId);
  if (!plot || !plot.areaId) return null;
  const area = MINING_AREA_CANDIDATES.find((a) => a.id === plot.areaId);
  return area ? area.materialId : null;
}
