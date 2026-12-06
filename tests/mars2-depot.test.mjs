// tests/mars2-depot.test.mjs
// MARS 2 DEPOT (Merlin, Dec 6, 2026 — "we should put a Depot which
// raises max storage. Starts at level one..." + "The depot is for
// both mars 2 and Jupiter 1").
//
// A Depot is a buildable storage structure in Mars 2 build mode:
// it starts at level 1, upgrades to level 3, and each level raises
// every mine's max storage. The cap formula is cap = base tier cap
// + Depot bonus, and the same formula is shared with Jupiter 1's
// helium storage (storageCap / depotBonusForLevels are pure — no
// Mars state — so helium calls storageCap(its base cap, depot
// levels) when that system lands). The Depot is storage only: it
// does not mine, recruit, or produce anything.
//
// Covers the contract, not the pixels: depot plots, the build +
// upgrade costs (PROVISIONAL — unconfirmed until Merlin says so),
// the cap formula at every tier, the tick stop point moving with
// the Depot level, the storage-only rule, and the page/panel/layer
// wiring. Run: node --test tests/mars2-depot.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateMarsProfile } from '../lib/mars/engine.js';
import { MARS2_SEED, WORLD_RADIUS } from '../lib/mars2/world.js';
import {
  PLOT_SIZE_M,
  miningAreasFor, miningAreaAt, plotsFor,
  MINE_CAPACITY, DEPOT_STORAGE_BONUS, BUILDING_SCALE, MAX_TIER,
  buildCost, upgradeCost,
  depotBonusForLevels, storageCap, depotStorageBonus, mineCapacity,
  emptyBuildState, sanitizeBuildState,
  buildingById, mineOutputPerMin,
  buildMine, buildDepot, upgradeBuilding, assignCrew,
  tickBuildings, collectBuilding,
} from '../lib/mars2/build-mode.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');

const profile = generateMarsProfile(MARS2_SEED);
const areas = miningAreasFor(profile);
const plots = plotsFor(profile);

// A wallet rich enough for every test (materials are the currency).
function richWallet() {
  return { 'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000 };
}

describe('depot plots', () => {
  it('two depot plots, outside every mining area, inside the rim', () => {
    const depots = plots.filter((p) => p.kind === 'depot');
    assert.equal(depots.length, 2, '2 depot plots');
    for (const p of depots) {
      assert.equal(miningAreaAt(p.x, p.z, areas), null, 'depot plot outside mining areas');
      assert.ok(Math.hypot(p.x, p.z) + PLOT_SIZE_M / 2 <= WORLD_RADIUS, 'inside the rim');
      assert.equal(p.areaId, null);
      assert.equal(p.size, PLOT_SIZE_M);
    }
  });

  it('depot plots never overlap any other plot, and plots stay deterministic', () => {
    for (const p of plots) {
      for (const q of plots) {
        if (p === q) continue;
        const dx = Math.abs(p.x - q.x);
        const dz = Math.abs(p.z - q.z);
        assert.ok(dx >= PLOT_SIZE_M || dz >= PLOT_SIZE_M, `${p.id} clear of ${q.id}`);
      }
    }
    assert.deepEqual(plotsFor(generateMarsProfile(MARS2_SEED)), plots);
  });

  it('mine and barracks plots are untouched by the depot plots', () => {
    assert.equal(plots.filter((p) => p.kind === 'mine').length, 20, '20 mine plots total');
    assert.equal(plots.filter((p) => p.kind === 'barracks').length, 6, '6 barracks plots total');
  });
});

describe('the shared cap formula — cap = base tier cap + Depot bonus', () => {
  it('depotBonusForLevels sums the per-tier bonus, ignoring junk tiers', () => {
    assert.deepEqual(DEPOT_STORAGE_BONUS, [50, 120, 250]);
    assert.equal(depotBonusForLevels([]), 0);
    assert.equal(depotBonusForLevels([1]), 50);
    assert.equal(depotBonusForLevels([2]), 120);
    assert.equal(depotBonusForLevels([3]), 250);
    assert.equal(depotBonusForLevels([1, 3]), 300, 'two depots add up');
    assert.equal(depotBonusForLevels([3, 3]), 500, 'two level-3 depots add up');
    assert.equal(depotBonusForLevels([0, 4, 9]), 0, 'junk tiers add nothing');
    assert.equal(depotBonusForLevels(null), 0);
  });

  it('storageCap is the shared formula Jupiter 1 helium storage will call', () => {
    assert.equal(storageCap(60, []), 60, 'no depot, base cap stands');
    assert.equal(storageCap(60, [1]), 110, 'level-1 depot lifts a tier-1 cap 60 -> 110');
    assert.equal(storageCap(60, [2]), 180);
    assert.equal(storageCap(60, [3]), 310);
    assert.equal(storageCap(150, [3]), 400, 'tier-2 mine + level-3 depot');
    assert.equal(storageCap(300, [3]), 550, 'tier-3 mine + level-3 depot');
    // A helium base cap takes the same bonus — the formula is
    // world-agnostic, no Mars state involved.
    assert.equal(storageCap(80, [2]), 200, 'a foreign base cap takes the same bonus');
  });

  it('mineCapacity is base tier cap + Depot bonus at every tier', () => {
    const mineAt = (tier) => ({ kind: 'mine', tier });
    const withDepots = (levels) => ({
      buildings: levels.map((tier, i) => ({ id: `d-${i}`, kind: 'depot', tier })),
    });
    for (let tier = 1; tier <= MAX_TIER; tier++) {
      assert.equal(mineCapacity(mineAt(tier), depotStorageBonus(emptyBuildState())), MINE_CAPACITY[tier - 1]);
      assert.equal(
        mineCapacity(mineAt(tier), depotStorageBonus(withDepots([1]))),
        MINE_CAPACITY[tier - 1] + 50,
      );
      assert.equal(
        mineCapacity(mineAt(tier), depotStorageBonus(withDepots([3]))),
        MINE_CAPACITY[tier - 1] + 250,
      );
    }
    assert.equal(mineCapacity({ kind: 'depot', tier: 1 }, depotStorageBonus(emptyBuildState())), 0, 'a depot has no mine cap');
    assert.equal(mineCapacity(null, depotStorageBonus(emptyBuildState())), 0);
  });

  it('depotStorageBonus reads the bonus out of a build state', () => {
    assert.equal(depotStorageBonus(emptyBuildState()), 0);
    assert.equal(depotStorageBonus({ buildings: [{ kind: 'depot', tier: 2 }] }), 120);
  });
});

describe('building a Depot — starts at level one', () => {
  it('a Depot builds at level 1 on a depot plot for 40 iron ore + 20 silicon', () => {
    const st = emptyBuildState();
    const plot = plots.find((p) => p.kind === 'depot');
    const res = buildDepot(st, plots, plot.id, richWallet(), 1000);
    assert.equal(res.ok, true);
    assert.equal(res.state.buildings.length, 1);
    assert.equal(res.state.buildings[0].kind, 'depot');
    assert.equal(res.state.buildings[0].tier, 1, 'starts at level one');
    assert.equal(res.wallet['iron-ore'], 1000 - 40);
    assert.equal(res.wallet.silicon, 1000 - 20);
  });

  it('a Depot refuses a mine plot, a barracks plot, and a broke wallet', () => {
    const st = emptyBuildState();
    const minePlot = plots.find((p) => p.kind === 'mine');
    const mineRes = buildDepot(st, plots, minePlot.id, richWallet(), 1000);
    assert.equal(mineRes.ok, false);
    assert.match(mineRes.reason, /depot plot/);
    const barracksPlot = plots.find((p) => p.kind === 'barracks');
    const barracksRes = buildDepot(st, plots, barracksPlot.id, richWallet(), 1000);
    assert.equal(barracksRes.ok, false);
    const broke = buildDepot(st, plots, plots.find((p) => p.kind === 'depot').id, {}, 1000);
    assert.equal(broke.ok, false);
    assert.equal(broke.state.buildings.length, 0);
  });

  it('one building per depot plot — a second build on the same plot refuses', () => {
    let st = emptyBuildState();
    const plot = plots.find((p) => p.kind === 'depot');
    st = buildDepot(st, plots, plot.id, richWallet(), 1000).state;
    const res = buildDepot(st, plots, plot.id, richWallet(), 2000);
    assert.equal(res.ok, false);
    assert.equal(st.buildings.length, 1);
  });

  it('a second Depot builds on the second plot and both bonuses add', () => {
    let st = emptyBuildState();
    const [p1, p2] = plots.filter((p) => p.kind === 'depot');
    st = buildDepot(st, plots, p1.id, richWallet(), 1000).state;
    const second = buildDepot(st, plots, p2.id, richWallet(), 2000);
    assert.equal(second.ok, true);
    assert.equal(depotStorageBonus(second.state), 100, 'two level-1 depots: 50 + 50');
  });
});

describe('upgrading a Depot — each level raises max storage', () => {
  function withDepotAndMine() {
    let st = emptyBuildState();
    const depotPlot = plots.find((p) => p.kind === 'depot');
    st = buildDepot(st, plots, depotPlot.id, richWallet(), 1000).state;
    const minePlot = plots.find((p) => p.kind === 'mine');
    st = buildMine(st, plots, minePlot.id, richWallet(), 1000).state;
    return st;
  }

  it('upgrade L1->L2 costs 60 iron + 30 silicon + 20 water ice and raises the cap 110 -> 180', () => {
    let st = withDepotAndMine();
    const depot = st.buildings.find((b) => b.kind === 'depot');
    const mine = st.buildings.find((b) => b.kind === 'mine');
    assert.equal(mineCapacity(mine, depotStorageBonus(st)), 110, 'level-1 depot: tier-1 mine caps at 110');
    const up = upgradeBuilding(st, depot.id, richWallet(), 2000);
    assert.equal(up.ok, true);
    assert.equal(buildingById(up.state, depot.id).tier, 2);
    assert.equal(up.wallet['iron-ore'], 1000 - 60);
    assert.equal(up.wallet.silicon, 1000 - 30);
    assert.equal(up.wallet['water-ice'], 1000 - 20);
    assert.equal(mineCapacity(mine, depotStorageBonus(up.state)), 180, 'level-2 depot: cap rises to 180');
  });

  it('upgrade L2->L3 costs 100 iron + 50 silicon + 25 titanium and raises the cap 180 -> 310', () => {
    let st = withDepotAndMine();
    const depot = st.buildings.find((b) => b.kind === 'depot');
    const mine = st.buildings.find((b) => b.kind === 'mine');
    st = upgradeBuilding(st, depot.id, richWallet(), 2000).state;
    const up = upgradeBuilding(st, depot.id, richWallet(), 3000);
    assert.equal(up.ok, true);
    assert.equal(buildingById(up.state, depot.id).tier, 3);
    assert.equal(up.wallet['iron-ore'], 1000 - 100);
    assert.equal(up.wallet.silicon, 1000 - 50);
    assert.equal(up.wallet['titanium-ore'], 1000 - 25);
    assert.equal(mineCapacity(mine, depotStorageBonus(up.state)), 310, 'level-3 depot: cap rises to 310');
  });

  it('a Depot tops out at tier 3, like every building', () => {
    let st = withDepotAndMine();
    const depot = st.buildings.find((b) => b.kind === 'depot');
    st = upgradeBuilding(st, depot.id, richWallet(), 2000).state;
    st = upgradeBuilding(st, depot.id, richWallet(), 3000).state;
    assert.equal(buildingById(st, depot.id).tier, MAX_TIER);
    const top = upgradeBuilding(st, depot.id, richWallet(), 4000);
    assert.equal(top.ok, false);
    assert.match(top.reason, /top tier/);
  });

  it('upgrade costs come from buildCost, so the shared upgrade path prices the Depot', () => {
    assert.deepEqual(buildCost('depot', 1), [{ id: 'iron-ore', qty: 40 }, { id: 'silicon', qty: 20 }]);
    assert.deepEqual(upgradeCost({ kind: 'depot', tier: 1 }), buildCost('depot', 2));
    assert.deepEqual(upgradeCost({ kind: 'depot', tier: 2 }), buildCost('depot', 3));
    assert.equal(upgradeCost({ kind: 'depot', tier: 3 }), null);
    assert.deepEqual(BUILDING_SCALE.depot, [1, 1.3, 1.6], 'a Depot grows with its tier');
  });
});

describe('the stop point moves with the Depot level', () => {
  it('a mine ticks past its old cap once a Depot is built', () => {
    let st = emptyBuildState();
    const minePlot = plots.find((p) => p.kind === 'mine');
    st = buildMine(st, plots, minePlot.id, richWallet(), 0).state;
    const mine = st.buildings[0];
    // Without a Depot, 1000 minutes of tier-1 output stops at 60.
    const noDepot = tickBuildings(st, 1000 * 60000);
    assert.equal(buildingById(noDepot, mine.id).accrued, 60);
    // With a level-1 Depot, the same mine stops at 110.
    const depotPlot = plots.find((p) => p.kind === 'depot');
    st = buildDepot(st, plots, depotPlot.id, richWallet(), 0).state;
    const withDepot = tickBuildings(st, 1000 * 60000);
    assert.equal(buildingById(withDepot, mine.id).accrued, 110);
  });

  it('upgrading the Depot lifts the stop point again — the offline stop point moves with it', () => {
    let st = emptyBuildState();
    const minePlot = plots.find((p) => p.kind === 'mine');
    st = buildMine(st, plots, minePlot.id, richWallet(), 0).state;
    const depotPlot = plots.find((p) => p.kind === 'depot');
    st = buildDepot(st, plots, depotPlot.id, richWallet(), 0).state;
    const mine = st.buildings.find((b) => b.kind === 'mine');
    const depot = st.buildings.find((b) => b.kind === 'depot');
    // Fill the mine to the level-1 stop point (110).
    let ticked = tickBuildings(st, 1000 * 60000);
    assert.equal(buildingById(ticked, mine.id).accrued, 110);
    // Upgrade the Depot: the same mine now accrues to 180.
    st = upgradeBuilding(ticked, depot.id, richWallet(), 1000 * 60000).state;
    ticked = tickBuildings(st, 2000 * 60000);
    assert.equal(buildingById(ticked, mine.id).accrued, 180);
    // And to 310 at level 3.
    st = upgradeBuilding(ticked, depot.id, richWallet(), 2000 * 60000).state;
    ticked = tickBuildings(st, 3000 * 60000);
    assert.equal(buildingById(ticked, mine.id).accrued, 310);
  });

  it('the raised cap holds at every mine tier', () => {
    for (let tier = 1; tier <= MAX_TIER; tier++) {
      let st = emptyBuildState();
      const minePlot = plots.find((p) => p.kind === 'mine');
      st = buildMine(st, plots, minePlot.id, richWallet(), 0).state;
      const mine = st.buildings[0];
      for (let u = 1; u < tier; u++) st = upgradeBuilding(st, mine.id, richWallet(), u * 1000).state;
      const depotPlot = plots.find((p) => p.kind === 'depot');
      st = buildDepot(st, plots, depotPlot.id, richWallet(), 0).state;
      const ticked = tickBuildings(st, 10000 * 60000);
      assert.equal(
        buildingById(ticked, mine.id).accrued,
        MINE_CAPACITY[tier - 1] + 50,
        `tier-${tier} mine + level-1 depot stops at ${MINE_CAPACITY[tier - 1] + 50}`,
      );
    }
  });
});

describe('a Depot is storage only', () => {
  it('a Depot never accrues, never collects, never takes crew, never produces', () => {
    let st = emptyBuildState();
    const depotPlot = plots.find((p) => p.kind === 'depot');
    st = buildDepot(st, plots, depotPlot.id, richWallet(), 0).state;
    const depot = st.buildings[0];
    const ticked = tickBuildings(st, 1000 * 60000);
    assert.equal(buildingById(ticked, depot.id).accrued, 0, 'a Depot accrues nothing');
    assert.equal(mineOutputPerMin(depot), 0, 'a Depot produces nothing');
    const collect = collectBuilding(st, depot.id);
    assert.equal(collect.ok, false);
    assert.match(collect.reason, /Only mines/);
    const crew = assignCrew(st, depot.id, 1);
    assert.equal(crew.ok, false);
    assert.match(crew.reason, /Crew work the mines/);
  });
});

describe('state persistence', () => {
  it('sanitize keeps a Depot on a depot plot and drops one on a mine plot', () => {
    const st = sanitizeBuildState({
      buildings: [
        { id: 'b-1', plotId: 'depot-1', kind: 'depot', tier: 2, crew: 0, accrued: 0, lastTickMs: 123 },
        { id: 'b-2', plotId: 'mine-iron-ore-1', kind: 'depot', tier: 1, crew: 0, accrued: 0, lastTickMs: 123 },
      ],
    }, plots);
    assert.equal(st.buildings.length, 1);
    assert.equal(st.buildings[0].id, 'b-1');
    assert.equal(st.buildings[0].tier, 2);
  });
});

describe('wiring — page + panel + layer', () => {
  it('the page wires the Depot build handler and passes it to the panel', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(page.includes('buildDepot'), 'buildDepot imported + called');
    assert.ok(page.includes('handleBuildDepot'), 'Depot build handler');
    assert.ok(page.includes('onBuildDepot={handleBuildDepot}'), 'handler passed to the panel');
    assert.ok(page.includes('Depot up'), 'build notice names the Depot');
  });

  it('the panel shows the DEPOT build, the Depot row, and the raised cap', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    assert.ok(panel.includes('DEPOT'), 'DEPOT action orb');
    assert.ok(panel.includes('onBuildDepot'), 'Depot build callback');
    assert.ok(panel.includes('DEPOT PLOT'), 'depot plot label');
    assert.ok(panel.includes('mineFullness(building, depotBonus)'), 'mine row shows the raised cap');
    assert.ok(panel.includes('Depot storage +{depotBonus}'), 'Depot bonus shown');
    assert.ok(panel.includes('DEPOT_STORAGE_BONUS'), 'per-tier bonus shown');
  });

  it('the layer draws gold depot frames and a Depot mesh that grows with tier', () => {
    const layer = read('components/mars2/BuildModeLayer.jsx');
    assert.ok(layer.includes('DepotMesh'), 'Depot mesh');
    assert.ok(layer.includes('BUILDING_SCALE.depot'), 'tier scale applied');
    assert.ok(layer.includes('#ffd24d'), 'gold depot frames + tanks');
    assert.ok(layer.includes("b.kind === 'depot'"), 'depot branch in the buildings map');
  });
});
