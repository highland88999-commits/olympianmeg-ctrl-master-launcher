// tests/jupiter1-mining.test.mjs
// JUPITER 1 HELIUM MINING — PART A (Dec 8, 2026): pure lib +
// persistence + tests. Plots, costs, rates, caps, offline credit,
// collect, claims save/merge, client shape, route + SQL shape.
// Run: node --test tests/jupiter1-mining.test.mjs
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  JUPITER1_PLOTS,
  JUPITER1_PLOT_IDS,
  JUPITER1_AREAS,
  JUPITER1_STORAGE_KEY,
  HELIUM_MATERIAL_ID,
  EXTRA_MINE_COST,
  CREW_RECRUIT_COST,
  heliumBuildCost,
  upgradeCost,
  depotStorageBonus,
  mineCapacity,
  mineFullness,
  mineOutputPerMin,
  emptyBuildState,
  sanitizeBuildState,
  loadBuildState,
  saveBuildState,
  buildingById,
  buildingOnPlot,
  minesInArea,
  crewDeckCapacity,
  crewIdle,
  crewAssignedTotal,
  buildHeliumMine,
  buildCrewDeck,
  buildDepot,
  upgradeBuilding,
  recruitCrew,
  assignCrew,
  tickBuildings,
  creditOfflineBuildings,
  mineClaimsForSave,
  mergeServerMineClaims,
  collectBuilding,
  collectAllBuildings,
  autoCollect,
  walletHas,
  walletSpend,
  walletAdd,
  heliumMineRate,
  heliumMineCrewSlots,
} from '../lib/jupiter1/build-mode.js';
import { heliumPlotIds } from '../lib/ships/helium.js';
import { fetchMyHeliumClaims, saveMyHeliumClaims } from '../lib/jupiter1/mines-client.js';

const T0 = 1_700_000_000_000;
const MIN = 60_000;
const RICH = {
  'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000,
};

function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

describe('plots', () => {
  it('has 18 plots: 12 helium mines + 4 crew decks + 2 depots', () => {
    assert.equal(JUPITER1_PLOTS.length, 18);
    assert.equal(JUPITER1_PLOTS.filter((p) => p.kind === 'mine').length, 12);
    assert.equal(JUPITER1_PLOTS.filter((p) => p.kind === 'crew-deck').length, 4);
    assert.equal(JUPITER1_PLOTS.filter((p) => p.kind === 'depot').length, 2);
    assert.equal(new Set(JUPITER1_PLOTS.map((p) => p.id)).size, 18);
  });

  it('mine plot ids match helium.js exactly, 3 per area across 4 areas', () => {
    const mineIds = JUPITER1_PLOTS.filter((p) => p.kind === 'mine').map((p) => p.id);
    assert.deepEqual([...mineIds].sort(), [...heliumPlotIds()].sort());
    assert.equal(JUPITER1_AREAS.length, 4);
    for (const area of JUPITER1_AREAS) {
      const inArea = JUPITER1_PLOTS.filter((p) => p.areaId === area.id && p.kind === 'mine');
      assert.equal(inArea.length, 3, `${area.id} should have 3 mine plots`);
    }
    assert.deepEqual([...JUPITER1_PLOT_IDS].sort(), [...JUPITER1_PLOTS.map((p) => p.id)].sort());
  });

  it('plots sit at fixed 3D coords around their station', () => {
    for (const plot of JUPITER1_PLOTS) {
      assert.ok(Number.isFinite(plot.x) && Number.isFinite(plot.y) && Number.isFinite(plot.z));
      const area = JUPITER1_AREAS.find((a) => a.id === plot.areaId);
      assert.ok(area, `plot ${plot.id} has a known area`);
      const d = dist3(plot, area.station);
      if (plot.kind === 'mine') assert.ok(Math.abs(d - 14) < 0.05, `${plot.id} ~14 m from station, got ${d}`);
      if (plot.kind === 'crew-deck') assert.ok(Math.abs(d - 26) < 0.05, `${plot.id} ~26 m from station, got ${d}`);
      if (plot.kind === 'depot') assert.ok(Math.abs(d - 26) < 0.05, `${plot.id} ~26 m from station, got ${d}`);
      assert.equal(plot.y, area.station.y);
    }
    // Depots live on the Great Red Spot and Io stations only.
    const depotAreas = JUPITER1_PLOTS.filter((p) => p.kind === 'depot').map((p) => p.areaId).sort();
    assert.deepEqual(depotAreas, ['great-red-spot', 'io-approach']);
  });

  it('station coords are the fixed ones from the header', () => {
    const byId = Object.fromEntries(JUPITER1_AREAS.map((a) => [a.id, a.station]));
    assert.deepEqual(byId['great-red-spot'], { x: 0, y: 40, z: -120 });
    assert.deepEqual(byId['europa-approach'], { x: -160, y: 60, z: 60 });
    assert.deepEqual(byId['ganymede-approach'], { x: 160, y: 60, z: 60 });
    assert.deepEqual(byId['io-approach'], { x: 0, y: 80, z: 180 });
  });
});

describe('build costs (PROPOSED per PLAN.md §4)', () => {
  it('heliumBuildCost mirrors the Mars-2 numbers', () => {
    assert.deepEqual(heliumBuildCost('mine', 1), []);
    assert.deepEqual(heliumBuildCost('mine', 2), [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }]);
    assert.deepEqual(heliumBuildCost('mine', 3), [
      { id: 'iron-ore', qty: 100 }, { id: 'silicon', qty: 50 }, { id: 'titanium-ore', qty: 25 },
    ]);
    assert.deepEqual(heliumBuildCost('crew-deck', 1), [{ id: 'iron-ore', qty: 30 }, { id: 'silicon', qty: 15 }]);
    assert.deepEqual(heliumBuildCost('crew-deck', 2), [{ id: 'iron-ore', qty: 40 }, { id: 'water-ice', qty: 20 }]);
    assert.deepEqual(heliumBuildCost('crew-deck', 3), [
      { id: 'iron-ore', qty: 80 }, { id: 'silicon', qty: 40 }, { id: 'titanium-ore', qty: 20 },
    ]);
    assert.deepEqual(heliumBuildCost('depot', 1), [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }]);
    assert.deepEqual(heliumBuildCost('depot', 2), [
      { id: 'iron-ore', qty: 60 }, { id: 'silicon', qty: 30 }, { id: 'water-ice', qty: 20 },
    ]);
    assert.deepEqual(heliumBuildCost('depot', 3), [
      { id: 'iron-ore', qty: 100 }, { id: 'silicon', qty: 50 }, { id: 'titanium-ore', qty: 25 },
    ]);
    assert.equal(heliumBuildCost('mine', 4), null);
    assert.equal(heliumBuildCost('outpost', 1), null);
  });

  it('first helium mine per area is free; extra mine in the same area costs 20 iron-ore', () => {
    const empty = {};
    const first = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', empty, T0);
    assert.equal(first.ok, true);
    assert.deepEqual(first.wallet, {});
    // A second mine in the SAME area needs 20 iron-ore.
    const broke = buildHeliumMine(first.state, JUPITER1_PLOTS, 'helium-great-red-spot-2', {}, T0);
    assert.equal(broke.ok, false);
    const paid = buildHeliumMine(first.state, JUPITER1_PLOTS, 'helium-great-red-spot-2', { 'iron-ore': 20 }, T0);
    assert.equal(paid.ok, true);
    assert.equal(paid.wallet['iron-ore'], 0);
    assert.deepEqual(EXTRA_MINE_COST, [{ id: 'iron-ore', qty: 20 }]);
    // A first mine in a DIFFERENT area is still free.
    const other = buildHeliumMine(paid.state, JUPITER1_PLOTS, 'helium-europa-approach-1', {}, T0);
    assert.equal(other.ok, true);
    assert.equal(minesInArea(other.state, JUPITER1_PLOTS, 'great-red-spot').length, 2);
    assert.equal(minesInArea(other.state, JUPITER1_PLOTS, 'europa-approach').length, 1);
  });

  it('building on the wrong plot kind or an occupied plot fails', () => {
    const s0 = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    assert.equal(buildHeliumMine(s0, JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).ok, false);
    assert.equal(buildHeliumMine(s0, JUPITER1_PLOTS, 'crew-deck-1', {}, T0).ok, false);
    assert.equal(buildCrewDeck(s0, JUPITER1_PLOTS, 'helium-great-red-spot-2', {}, T0).ok, false);
    assert.equal(buildDepot(s0, JUPITER1_PLOTS, 'helium-great-red-spot-2', {}, T0).ok, false);
    assert.equal(buildHeliumMine(s0, JUPITER1_PLOTS, 'helium-nope-1', {}, T0).ok, false);
  });

  it('upgrades cost the Mars-2 numbers and stop at tier 3', () => {
    let r = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0);
    const mineId = r.building.id;
    assert.deepEqual(upgradeCost(r.building), [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }]);
    r = upgradeBuilding(r.state, mineId, { 'iron-ore': 40, silicon: 20 }, T0);
    assert.equal(r.ok, true);
    assert.equal(r.wallet['iron-ore'], 0);
    assert.equal(buildingById(r.state, mineId).tier, 2);
    assert.deepEqual(upgradeCost(buildingById(r.state, mineId)), [
      { id: 'iron-ore', qty: 100 }, { id: 'silicon', qty: 50 }, { id: 'titanium-ore', qty: 25 },
    ]);
    r = upgradeBuilding(r.state, mineId, RICH, T0);
    assert.equal(buildingById(r.state, mineId).tier, 3);
    assert.equal(upgradeCost(buildingById(r.state, mineId)), null);
    assert.equal(upgradeBuilding(r.state, mineId, RICH, T0).ok, false);
  });

  it('first crew deck is free, later ones cost 30 iron-ore + 15 silicon', () => {
    let r = buildCrewDeck(emptyBuildState(), JUPITER1_PLOTS, 'crew-deck-1', {}, T0);
    assert.equal(r.ok, true);
    assert.equal(r.free, true);
    assert.deepEqual(r.wallet, {});
    const broke = buildCrewDeck(r.state, JUPITER1_PLOTS, 'crew-deck-2', {}, T0);
    assert.equal(broke.ok, false);
    r = buildCrewDeck(r.state, JUPITER1_PLOTS, 'crew-deck-2', { 'iron-ore': 30, silicon: 15 }, T0);
    assert.equal(r.ok, true);
    assert.equal(r.free, false);
    assert.equal(r.wallet['iron-ore'], 0);
    assert.equal(r.wallet.silicon, 0);
    // Crew-deck upgrades mirror barracks: T2 = 40 iron + 20 water-ice.
    const deckId = r.building.id;
    const up = upgradeBuilding(r.state, deckId, { 'iron-ore': 40, 'water-ice': 20 }, T0);
    assert.equal(up.ok, true);
    assert.equal(buildingById(up.state, deckId).tier, 2);
  });

  it('depot costs 40 + 20, then 60 + 30 + 20 water-ice, then 100 + 50 + 25 titanium', () => {
    let r = buildDepot(emptyBuildState(), JUPITER1_PLOTS, 'depot-1', { 'iron-ore': 40, silicon: 20 }, T0);
    assert.equal(r.ok, true);
    assert.equal(r.wallet['iron-ore'], 0);
    const depotId = r.building.id;
    r = upgradeBuilding(r.state, depotId, { 'iron-ore': 60, silicon: 30, 'water-ice': 20 }, T0);
    assert.equal(r.ok, true);
    assert.equal(buildingById(r.state, depotId).tier, 2);
    r = upgradeBuilding(r.state, depotId, RICH, T0);
    assert.equal(buildingById(r.state, depotId).tier, 3);
  });

  it('crew recruit costs 10 water-ice + 5 iron-ore and needs a crew deck with room', () => {
    assert.deepEqual(CREW_RECRUIT_COST, [{ id: 'water-ice', qty: 10 }, { id: 'iron-ore', qty: 5 }]);
    assert.equal(recruitCrew(emptyBuildState(), RICH).ok, false);
    let st = buildCrewDeck(emptyBuildState(), JUPITER1_PLOTS, 'crew-deck-1', {}, T0).state;
    assert.equal(crewDeckCapacity(st), 4);
    let wallet = { ...RICH };
    for (let i = 0; i < 4; i++) {
      const r = recruitCrew(st, wallet);
      assert.equal(r.ok, true);
      st = r.state;
      wallet = r.wallet;
    }
    assert.equal(wallet['water-ice'], 1000 - 40);
    assert.equal(wallet['iron-ore'], 1000 - 20);
    assert.equal(recruitCrew(st, wallet).ok, false, 'a tier-1 crew deck holds 4');
    assert.equal(crewIdle(st), 4);
  });
});

describe('rates, caps, crew', () => {
  it('rate is T1 2/min + 1/min per crew (helium.js tables, not re-derived)', () => {
    assert.equal(heliumMineRate(1, 0), 2);
    assert.equal(heliumMineRate(1, 2), 4);
    assert.equal(heliumMineRate(2, 0), 5);
    assert.equal(heliumMineRate(3, 6), 16);
    assert.equal(heliumMineCrewSlots(1), 2);
    assert.equal(heliumMineCrewSlots(2), 4);
    assert.equal(heliumMineCrewSlots(3), 6);
    const mine = { kind: 'mine', tier: 1, crew: 1 };
    assert.equal(mineOutputPerMin(mine), 3);
    assert.equal(mineOutputPerMin({ kind: 'crew-deck', tier: 1, crew: 0 }), 0);
  });

  it('assignCrew respects tier slots and the idle pool', () => {
    let st = buildCrewDeck(emptyBuildState(), JUPITER1_PLOTS, 'crew-deck-1', {}, T0).state;
    let wallet = { ...RICH };
    for (let i = 0; i < 2; i++) {
      const r = recruitCrew(st, wallet);
      st = r.state;
      wallet = r.wallet;
    }
    const mine = buildHeliumMine(st, JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0);
    st = mine.state;
    const mineId = mine.building.id;
    assert.equal(assignCrew(st, mineId, 3).ok, false, 'tier 1 holds 2 crew');
    let r = assignCrew(st, mineId, 2);
    assert.equal(r.ok, true);
    st = r.state;
    assert.equal(crewAssignedTotal(st), 2);
    assert.equal(crewIdle(st), 0);
    assert.equal(assignCrew(st, mineId, 1).ok, false, 'no idle crew left');
    r = upgradeBuilding(st, mineId, RICH, T0);
    st = r.state;
    r = assignCrew(st, mineId, 1);
    assert.equal(r.ok, false, 'still only 2 recruited');
    assert.equal(assignCrew(st, mineId, -2).ok, true);
    assert.equal(buildingById(assignCrew(st, mineId, -2).state, mineId).crew, 0);
  });

  it('live tick accrues at the rate and stops at the tier cap', () => {
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    st = tickBuildings(st, T0 + 10 * MIN);
    assert.equal(buildingOnPlot(st, 'helium-great-red-spot-1').accrued, 20);
    st = tickBuildings(st, T0 + 60 * MIN);
    assert.equal(buildingOnPlot(st, 'helium-great-red-spot-1').accrued, 60);
    const full = mineFullness(buildingOnPlot(st, 'helium-great-red-spot-1'), 0);
    assert.deepEqual(full, { stored: 60, cap: 60, pct: 1, full: true });
    assert.equal(mineCapacity(buildingOnPlot(st, 'helium-great-red-spot-1'), 0), 60);
  });

  it('a Depot raises the cap: tier-1 mine goes 60 -> 110', () => {
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    const d = buildDepot(st, JUPITER1_PLOTS, 'depot-1', { 'iron-ore': 40, silicon: 20 }, T0);
    st = d.state;
    assert.equal(depotStorageBonus(st), 50);
    st = tickBuildings(st, T0 + 60 * MIN);
    assert.equal(buildingOnPlot(st, 'helium-great-red-spot-1').accrued, 110);
    const full = mineFullness(buildingOnPlot(st, 'helium-great-red-spot-1'), depotStorageBonus(st));
    assert.deepEqual(full, { stored: 110, cap: 110, pct: 1, full: true });
  });
});

describe('offline credit', () => {
  it('pays 1/8th live speed and never past the cap', () => {
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    // 80 min away at 2/min = 160 live, 20 offline.
    st = creditOfflineBuildings(st, T0 + 80 * MIN);
    assert.equal(buildingOnPlot(st, 'helium-great-red-spot-1').accrued, 20);
    // A long absence still stops at the cap (60).
    st = creditOfflineBuildings(st, T0 + 80 * MIN + 600 * MIN);
    assert.equal(buildingOnPlot(st, 'helium-great-red-spot-1').accrued, 60);
  });

  it('offline credit includes crew in the rate', () => {
    let st = buildCrewDeck(emptyBuildState(), JUPITER1_PLOTS, 'crew-deck-1', {}, T0).state;
    const rec = recruitCrew(st, RICH);
    st = rec.state;
    const mine = buildHeliumMine(st, JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0);
    st = mine.state;
    st = assignCrew(st, mine.building.id, 1).state;
    // 40 min away at 3/min = 120 live, 15 offline.
    st = creditOfflineBuildings(st, T0 + 40 * MIN);
    assert.equal(buildingOnPlot(st, 'helium-great-red-spot-1').accrued, 15);
  });
});

describe('collect', () => {
  it('collect banks helium (material id helium) and keeps the fraction', () => {
    assert.equal(HELIUM_MATERIAL_ID, 'helium');
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    st = tickBuildings(st, T0 + 45 * 1000); // 1.5 helium
    const mineId = buildingOnPlot(st, 'helium-great-red-spot-1').id;
    assert.equal(collectBuilding(st, 'nope').ok, false);
    const r = collectBuilding(st, mineId);
    assert.equal(r.ok, true);
    assert.equal(r.qty, 1);
    assert.deepEqual(r.yields, [{ id: 'helium', qty: 1 }]);
    assert.equal(buildingById(r.state, mineId).accrued, 0.5);
    // walletAdd banks it like any Mars-mined material.
    assert.equal(walletAdd({}, r.yields).helium, 1);
    assert.equal(collectBuilding(r.state, mineId).ok, false, 'nothing left but a fraction');
  });

  it('collect-all groups helium across mines and empties them', () => {
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    st = buildHeliumMine(st, JUPITER1_PLOTS, 'helium-europa-approach-1', {}, T0).state;
    assert.equal(collectAllBuildings(st).ok, false, 'nothing accrued yet');
    st = tickBuildings(st, T0 + 10 * MIN);
    const r = collectAllBuildings(st);
    assert.equal(r.ok, true);
    assert.deepEqual(r.yields, [{ id: 'helium', qty: 40 }]);
    assert.equal(r.collected.length, 2);
    assert.equal(buildingOnPlot(r.state, 'helium-great-red-spot-1').accrued, 0);
    assert.equal(buildingOnPlot(r.state, 'helium-europa-approach-1').accrued, 0);
  });

  it('auto-collect sweeps only mines with crew', () => {
    let st = buildCrewDeck(emptyBuildState(), JUPITER1_PLOTS, 'crew-deck-1', {}, T0).state;
    const rec = recruitCrew(st, RICH);
    st = rec.state;
    const a = buildHeliumMine(st, JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0);
    st = a.state;
    const b = buildHeliumMine(st, JUPITER1_PLOTS, 'helium-europa-approach-1', {}, T0);
    st = b.state;
    st = assignCrew(st, a.building.id, 1).state;
    st = tickBuildings(st, T0 + 10 * MIN); // crewed: 30, uncrewed: 20
    const r = autoCollect(st);
    assert.deepEqual(r.yields, [{ id: 'helium', qty: 30 }]);
    assert.equal(r.collected.length, 1);
    assert.equal(buildingOnPlot(r.state, 'helium-great-red-spot-1').accrued, 0);
    assert.equal(buildingOnPlot(r.state, 'helium-europa-approach-1').accrued, 20);
  });
});

describe('claims save / merge', () => {
  it('mineClaimsForSave shapes one row per mine keyed by plot', () => {
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    st = tickBuildings(st, T0 + 5 * MIN);
    const claims = mineClaimsForSave(st);
    assert.equal(claims.length, 1);
    assert.deepEqual(claims[0], {
      plotId: 'helium-great-red-spot-1', tier: 1, crew: 0, accrued: 10, lastSeenMs: T0 + 5 * MIN,
    });
  });

  it('merge restores a server-only mine with 1/8th credit, capped', () => {
    const claims = [{ plotId: 'helium-io-approach-1', tier: 1, crew: 0, accrued: 10, lastSeenMs: T0 }];
    const st = mergeServerMineClaims(emptyBuildState(), claims, JUPITER1_PLOTS, T0 + 80 * MIN);
    const mine = buildingOnPlot(st, 'helium-io-approach-1');
    assert.ok(mine, 'mine restored');
    assert.equal(mine.id, 'b-srv-helium-io-approach-1');
    assert.equal(mine.accrued, 30); // 10 + (2/min * 80 min / 8)
    assert.equal(mine.lastTickMs, T0 + 80 * MIN);
  });

  it('newer lastSeen wins for tier/crew/accrued; older server record loses', () => {
    let local = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    local = tickBuildings(local, T0 + 10 * MIN); // accrued 20, lastTick T0+10m
    // Server is NEWER (T0+40m) at tier 2: wins, then 40 min at 5/min / 8 = 25.
    const newer = mergeServerMineClaims(local, [
      { plotId: 'helium-great-red-spot-1', tier: 2, crew: 0, accrued: 30, lastSeenMs: T0 + 40 * MIN },
    ], JUPITER1_PLOTS, T0 + 80 * MIN);
    const won = buildingOnPlot(newer, 'helium-great-red-spot-1');
    assert.equal(won.tier, 2);
    assert.equal(won.accrued, 55); // max(20, 30 + 25)
    // Server is OLDER (T0): local wins, 70 min at 2/min / 8 = 17.5.
    const older = mergeServerMineClaims(local, [
      { plotId: 'helium-great-red-spot-1', tier: 2, crew: 0, accrued: 30, lastSeenMs: T0 },
    ], JUPITER1_PLOTS, T0 + 80 * MIN);
    const kept = buildingOnPlot(older, 'helium-great-red-spot-1');
    assert.equal(kept.tier, 1);
    assert.equal(kept.accrued, 37.5); // max(20, 20 + 17.5)
  });

  it('merging the same claims twice never double-credits', () => {
    const claims = [{ plotId: 'helium-io-approach-1', tier: 1, crew: 0, accrued: 10, lastSeenMs: T0 }];
    const once = mergeServerMineClaims(emptyBuildState(), claims, JUPITER1_PLOTS, T0 + 80 * MIN);
    assert.equal(buildingOnPlot(once, 'helium-io-approach-1').accrued, 30);
    const twice = mergeServerMineClaims(once, claims, JUPITER1_PLOTS, T0 + 80 * MIN);
    assert.equal(buildingOnPlot(twice, 'helium-io-approach-1').accrued, 30);
    // A later merge credits only the NEW span (60 min at 2/min / 8 = 15).
    const later = mergeServerMineClaims(twice, claims, JUPITER1_PLOTS, T0 + 140 * MIN);
    assert.equal(buildingOnPlot(later, 'helium-io-approach-1').accrued, 45);
  });

  it('server claims for unknown plots are dropped; empty claims change nothing', () => {
    const st = mergeServerMineClaims(emptyBuildState(), [
      { plotId: 'helium-great-red-spot-99', tier: 1, crew: 0, accrued: 5, lastSeenMs: T0 },
    ], JUPITER1_PLOTS, T0 + 10 * MIN);
    assert.equal(st.buildings.length, 0);
    assert.deepEqual(mergeServerMineClaims(emptyBuildState(), [], JUPITER1_PLOTS, T0).buildings, []);
  });

  it('sanitize drops wrong-kind buildings and unknown plots', () => {
    const raw = {
      v: 1, crewTotal: 0, nextBuilding: 9,
      buildings: [
        { id: 'b-1', plotId: 'helium-great-red-spot-1', kind: 'mine', tier: 1, crew: 0, accrued: 3, lastTickMs: T0 },
        { id: 'b-2', plotId: 'crew-deck-1', kind: 'mine', tier: 1, crew: 0, accrued: 3, lastTickMs: T0 },
        { id: 'b-3', plotId: 'helium-nope-1', kind: 'mine', tier: 1, crew: 0, accrued: 3, lastTickMs: T0 },
        { id: 'b-4', plotId: 'depot-1', kind: 'outpost', tier: 1, crew: 0, accrued: 0, lastTickMs: T0 },
      ],
    };
    const clean = sanitizeBuildState(raw, JUPITER1_PLOTS);
    assert.deepEqual(clean.buildings.map((b) => b.id), ['b-1']);
  });
});

describe('persistence', () => {
  it('storage key is jupiter1:build-mode:v1 and empty state shape matches Mars 2', () => {
    assert.equal(JUPITER1_STORAGE_KEY, 'jupiter1:build-mode:v1');
    assert.deepEqual(emptyBuildState(), { v: 1, buildings: [], crewTotal: 0, nextBuilding: 1 });
  });

  it('save/load round-trips through localStorage', () => {
    const store = new Map();
    const realStorage = globalThis.localStorage;
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    };
    try {
      const now = Date.now();
      let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, now).state;
      saveBuildState(st);
      assert.ok(store.get(JUPITER1_STORAGE_KEY).includes('helium-great-red-spot-1'));
      const loaded = loadBuildState(JUPITER1_PLOTS);
      assert.equal(loaded.buildings.length, 1);
      assert.equal(loaded.buildings[0].plotId, 'helium-great-red-spot-1');
      assert.ok(loaded.buildings[0].accrued < 1, 'reopened just now — almost nothing accrued');
    } finally {
      if (realStorage === undefined) delete globalThis.localStorage;
      else globalThis.localStorage = realStorage;
    }
  });
});

describe('mines client', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('exports fetchMyHeliumClaims and saveMyHeliumClaims', () => {
    assert.equal(typeof fetchMyHeliumClaims, 'function');
    assert.equal(typeof saveMyHeliumClaims, 'function');
  });

  it('fetch hits /api/jupiter1/mines and returns the claims', async () => {
    const calls = [];
    globalThis.fetch = async (path, opts) => {
      calls.push({ path, opts });
      return { ok: true, status: 200, json: async () => ({ ok: true, claims: [{ plotId: 'helium-great-red-spot-1', tier: 1, crew: 0, accrued: 4, lastSeenMs: T0 }] }) };
    };
    const claims = await fetchMyHeliumClaims('tok-123');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, '/api/jupiter1/mines');
    assert.equal(calls[0].opts.method, 'GET');
    assert.equal(calls[0].opts.headers.Authorization, 'Bearer tok-123');
    assert.deepEqual(claims, [{ plotId: 'helium-great-red-spot-1', tier: 1, crew: 0, accrued: 4, lastSeenMs: T0 }]);
  });

  it('save POSTs the claims and returns the server answer', async () => {
    const calls = [];
    globalThis.fetch = async (path, opts) => {
      calls.push({ path, opts });
      return { ok: true, status: 200, json: async () => ({ ok: true, saved: 1 }) };
    };
    const claims = [{ plotId: 'helium-great-red-spot-1', tier: 1, crew: 0, accrued: 4, lastSeenMs: T0 }];
    const r = await saveMyHeliumClaims('tok-123', claims);
    assert.deepEqual(r, { ok: true, saved: 1 });
    assert.equal(calls[0].opts.method, 'POST');
    assert.deepEqual(JSON.parse(calls[0].opts.body), { claims });
  });

  it('503 means "no server record", never an error to show', async () => {
    globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({ ok: false, error: 'Helium mine claims are not set up yet.' }) });
    assert.deepEqual(await fetchMyHeliumClaims('tok-123'), []);
    assert.deepEqual(
      await saveMyHeliumClaims('tok-123', [{ plotId: 'helium-great-red-spot-1', tier: 1, crew: 0, accrued: 0, lastSeenMs: T0 }]),
      { ok: false, unavailable: true, error: 'Helium mine claims are not set up yet.' },
    );
  });

  it('no token means no fetch; empty claims save locally without a call', async () => {
    let called = 0;
    globalThis.fetch = async () => { called += 1; return { ok: true, status: 200, json: async () => ({ ok: true, claims: [] }) }; };
    assert.deepEqual(await fetchMyHeliumClaims(null), []);
    assert.deepEqual(await saveMyHeliumClaims(null, [{ plotId: 'helium-great-red-spot-1', tier: 1, crew: 0, accrued: 0, lastSeenMs: T0 }]), { ok: false, unavailable: true, error: 'Not signed in.' });
    assert.deepEqual(await saveMyHeliumClaims('tok-123', []), { ok: true, saved: 0 });
    assert.equal(called, 0);
  });
});

describe('route + SQL shape (text checks — no server, no SQL run)', () => {
  const routeSrc = fs.readFileSync(new URL('../app/api/jupiter1/mines/route.js', import.meta.url), 'utf8');
  const sqlSrc = fs.readFileSync(new URL('../supabase/jupiter1-mine-claims.sql', import.meta.url), 'utf8');

  it('route exports only handlers + route config, talks to the jupiter1 table', () => {
    const exports = routeSrc.match(/^export const \w+/gm) || [];
    assert.deepEqual(exports, ['export const dynamic', 'export const GET', 'export const POST']);
    assert.match(routeSrc, /export const dynamic = 'force-dynamic'/);
    assert.match(routeSrc, /from\('jupiter1_mine_claims'\)/);
    assert.match(routeSrc, /save_jupiter1_mine_claims/);
    assert.match(routeSrc, /claims\.length > 12/);
    assert.match(routeSrc, /\^helium-\[a-z0-9-\]\+-\[0-9\]\+\$/);
    assert.match(routeSrc, /42P01/);
    assert.match(routeSrc, /42883/);
    assert.doesNotMatch(routeSrc, /mars2_mine_claims/);
  });

  it('SQL is staged-not-run, own-row RLS only, upsert function skips bad rows', () => {
    assert.match(sqlSrc, /STAGED Dec 8, 2026 — NOT RUN/);
    assert.match(sqlSrc, /Merlin's green light/);
    assert.match(sqlSrc, /pjslctbyigtapvblbjao/);
    assert.match(sqlSrc, /create table if not exists public\.jupiter1_mine_claims/);
    assert.match(sqlSrc, /plot_id ~ '\^helium-\[a-z0-9-\]\+-\[0-9\]\+\$'/);
    assert.match(sqlSrc, /primary key \(user_id, plot_id\)/);
    assert.match(sqlSrc, /enable row level security/);
    assert.match(sqlSrc, /for select/);
    assert.doesNotMatch(sqlSrc, /for insert/);
    assert.doesNotMatch(sqlSrc, /for update/);
    assert.doesNotMatch(sqlSrc, /for delete/);
    assert.match(sqlSrc, /save_jupiter1_mine_claims/);
    assert.match(sqlSrc, /security definer/);
  });
});

describe('wallet helpers are the Mars-2 ones, reused not duplicated', () => {
  it('walletHas / walletSpend / walletAdd behave like the Mars-2 originals', () => {
    assert.equal(walletHas({ 'iron-ore': 20 }, [{ id: 'iron-ore', qty: 20 }]), true);
    assert.equal(walletHas({ 'iron-ore': 19 }, [{ id: 'iron-ore', qty: 20 }]), false);
    assert.equal(walletSpend({ 'iron-ore': 5 }, [{ id: 'iron-ore', qty: 20 }]), null);
    assert.deepEqual(walletSpend({ 'iron-ore': 25 }, [{ id: 'iron-ore', qty: 20 }]), { 'iron-ore': 5 });
    assert.deepEqual(walletAdd({}, [{ id: 'helium', qty: 7 }]), { helium: 7 });
  });
});
