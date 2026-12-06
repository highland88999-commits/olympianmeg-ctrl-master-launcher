// MARS 2 MINE ADDITIONS (Merlin, Dec 6, 2026 — "All of the above").
// Run: node --test tests/mars2-mine-additions.test.mjs
//
// Pins the six additions against the engine in
// lib/mars2/build-mode.js:
//   1. collect-all empties every mine in one tap (per-mine collect
//      still works);
//   2. rate + fullness reads the right cap (base tier cap + Depot
//      bonus);
//   3. boost doubles output for its duration, then ends;
//   4. rich veins yield more (or two resources) on a few
//      deterministic plots only;
//   5. trade converts at the proposed 3 → 1 rate, in existing
//      resources only;
//   6. crew auto-collect empties assigned mines and leaves
//      unassigned mines alone.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { generateMarsProfile } from '../lib/mars/engine.js';
import { MARS2_SEED } from '../lib/mars2/world.js';
import {
  MINE_OUTPUT_PER_MIN, MINE_CAPACITY,
  miningAreasFor, plotsFor,
  emptyBuildState, sanitizeBuildState,
  buildingById,
  mineCapacity, mineFullness,
  richVeinFor, mineSecondaryMaterialId,
  mineBaseOutputPerMin, mineSecondaryOutputPerMin, mineOutputPerMin,
  isBoosted, BOOST_DURATION_MS, BOOST_COST,
  TRADE_RATE_IN, TRADE_RATE_OUT, tradeMaterials,
  buildMine, buildBarracks, recruitCrew, assignCrew,
  tickBuildings, collectBuilding, collectAllBuildings,
  boostMine, autoCollect,
} from '../lib/mars2/build-mode.js';

const profile = generateMarsProfile(MARS2_SEED);
const areas = miningAreasFor(profile);
const plots = plotsFor(profile);
const MIN = 60000;

function richWallet() {
  return { 'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000 };
}

function mineOn(plotId, nowMs = 0) {
  let st = emptyBuildState();
  const res = buildMine(st, plots, plotId, richWallet(), nowMs);
  assert.equal(res.ok, true, res.reason);
  return res.state;
}

function mineWithCrew(plotId, nowMs = 0) {
  let st = mineOn(plotId, nowMs);
  const barracksPlot = plots.find((p) => p.kind === 'barracks');
  st = buildBarracks(st, plots, barracksPlot.id, richWallet(), nowMs).state;
  st = recruitCrew(st, richWallet()).state;
  const mine = st.buildings.find((b) => b.kind === 'mine');
  st = assignCrew(st, mine.id, 1).state;
  return st;
}

describe('rich veins — deterministic, few, one per area', () => {
  it('exactly 4 of the 20 mine plots are rich, one per area', () => {
    const minePlots = plots.filter((p) => p.kind === 'mine');
    assert.equal(minePlots.length, 20);
    const rich = minePlots.filter((p) => richVeinFor(p.id));
    assert.equal(rich.length, 4);
    const areasRich = new Set(rich.map((p) => p.areaId));
    assert.equal(areasRich.size, 4);
  });

  it('pins the four rich plots (same plot, same vein, every run)', () => {
    assert.deepEqual(richVeinFor('mine-iron-ore-5'), { kind: 'dual', secondaryId: 'silicon' });
    assert.deepEqual(richVeinFor('mine-silicon-2'), { kind: 'rich', secondaryId: null });
    assert.deepEqual(richVeinFor('mine-titanium-ore-4'), { kind: 'rich', secondaryId: null });
    assert.deepEqual(richVeinFor('mine-water-ice-2'), { kind: 'dual', secondaryId: 'iron-ore' });
    assert.equal(richVeinFor('mine-iron-ore-1'), null);
    assert.equal(richVeinFor('mine-silicon-1'), null);
    assert.equal(richVeinFor('barracks-1'), null);
    assert.equal(richVeinFor(null), null);
    // Deterministic: the same call twice gives the same vein.
    assert.deepEqual(richVeinFor('mine-silicon-2'), richVeinFor('mine-silicon-2'));
  });

  it('a rich mine earns double; a dual mine earns a second resource too', () => {
    const rich = mineOn('mine-silicon-2', 0);
    const richMine = rich.buildings[0];
    assert.equal(mineBaseOutputPerMin(richMine), MINE_OUTPUT_PER_MIN[0] * 2);
    assert.equal(mineSecondaryOutputPerMin(richMine), 0);
    const ticked = tickBuildings(rich, 10 * MIN);
    assert.equal(buildingById(ticked, richMine.id).accrued, MINE_OUTPUT_PER_MIN[0] * 2 * 10);

    const dual = mineOn('mine-iron-ore-5', 0);
    const dualMine = dual.buildings[0];
    assert.equal(mineBaseOutputPerMin(dualMine), MINE_OUTPUT_PER_MIN[0]);
    assert.equal(mineSecondaryOutputPerMin(dualMine), 1);
    assert.equal(mineSecondaryMaterialId(dualMine), 'silicon');
    const tickedDual = tickBuildings(dual, 10 * MIN);
    assert.equal(buildingById(tickedDual, dualMine.id).accrued, MINE_OUTPUT_PER_MIN[0] * 10);
    assert.equal(buildingById(tickedDual, dualMine.id).accrued2, 10);
  });

  it('an old save without a vein recomputes it from the plot id', () => {
    const st = sanitizeBuildState({
      buildings: [
        { id: 'b-1', plotId: 'mine-silicon-2', kind: 'mine', tier: 1, crew: 0, accrued: 0, lastTickMs: 0 },
        { id: 'b-2', plotId: 'mine-iron-ore-1', kind: 'mine', tier: 1, crew: 0, accrued: 0, lastTickMs: 0 },
      ],
      crewTotal: 0, nextBuilding: 3,
    });
    assert.deepEqual(buildingById(st, 'b-1').vein, { kind: 'rich', secondaryId: null });
    assert.equal(buildingById(st, 'b-2').vein, null);
  });
});

describe('collect-all — one tap empties every mine', () => {
  it('collects every mine at once and groups yields by material', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    st = buildMine(st, plots, 'mine-silicon-1', richWallet(), 0).state;
    st = buildMine(st, plots, 'mine-titanium-ore-1', richWallet(), 0).state;
    st = tickBuildings(st, 10 * MIN);
    const res = collectAllBuildings(st, plots);
    assert.equal(res.ok, true);
    assert.equal(res.collected.length, 3);
    const byId = Object.fromEntries(res.yields.map((y) => [y.id, y.qty]));
    assert.equal(byId['iron-ore'], MINE_OUTPUT_PER_MIN[0] * 10);
    assert.equal(byId.silicon, MINE_OUTPUT_PER_MIN[0] * 10);
    assert.equal(byId['titanium-ore'], MINE_OUTPUT_PER_MIN[0] * 10);
    for (const b of res.state.buildings) assert.equal(b.accrued, 0);
  });

  it('a dual vein banks both resources in one collect-all', () => {
    let st = mineOn('mine-iron-ore-5', 0);
    st = tickBuildings(st, 10 * MIN);
    const res = collectAllBuildings(st, plots);
    assert.equal(res.ok, true);
    const byId = Object.fromEntries(res.yields.map((y) => [y.id, y.qty]));
    assert.equal(byId['iron-ore'], MINE_OUTPUT_PER_MIN[0] * 10);
    assert.equal(byId.silicon, 10);
  });

  it('refuses when nothing is stored, and per-mine collect still works after', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    assert.equal(collectAllBuildings(st, plots).ok, false);
    st = tickBuildings(st, 10 * MIN);
    const one = collectBuilding(st, st.buildings[0].id, plots);
    assert.equal(one.ok, true);
    assert.equal(one.qty, MINE_OUTPUT_PER_MIN[0] * 10);
    assert.equal(collectAllBuildings(one.state, plots).ok, false);
  });

  it('collect keeps its old shape (qty = primary qty) with yields added', () => {
    let st = mineOn('mine-iron-ore-5', 0);
    st = tickBuildings(st, 10 * MIN);
    const res = collectBuilding(st, st.buildings[0].id, plots);
    assert.equal(res.ok, true);
    assert.equal(res.qty, MINE_OUTPUT_PER_MIN[0] * 10);
    assert.deepEqual(res.yields, [
      { id: 'iron-ore', qty: MINE_OUTPUT_PER_MIN[0] * 10 },
      { id: 'silicon', qty: 10 },
    ]);
    // Without a plots list the plot id still resolves the material.
    const res2 = collectBuilding(st, st.buildings[0].id);
    assert.deepEqual(res2.yields, res.yields);
  });
});

describe('rate + fullness — the cap is base tier cap + Depot bonus', () => {
  it('mineCapacity adds the Depot bonus to the tier cap', () => {
    const b = { kind: 'mine', tier: 1 };
    assert.equal(mineCapacity(b, 0), MINE_CAPACITY[0]);
    assert.equal(mineCapacity(b, 50), MINE_CAPACITY[0] + 50);
    assert.equal(mineCapacity({ kind: 'mine', tier: 3 }, 100), MINE_CAPACITY[2] + 100);
    assert.equal(mineCapacity({ kind: 'barracks', tier: 1 }, 50), 0);
  });

  it('fullness reads stored / cap and flags FULL at the cap', () => {
    const b = { kind: 'mine', tier: 1, accrued: 30 };
    assert.deepEqual(mineFullness(b, 0), { stored: 30, cap: 60, pct: 0.5, full: false });
    assert.deepEqual(mineFullness({ ...b, accrued: 60 }, 0), { stored: 60, cap: 60, pct: 1, full: true });
    assert.deepEqual(mineFullness({ ...b, accrued: 60 }, 50), { stored: 60, cap: 110, pct: 60 / 110, full: false });
  });

  it('the tick caps accrual at the Depot-bonused cap, not the base cap', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    const capped = tickBuildings(st, 1000 * MIN, 50);
    assert.equal(buildingById(capped, st.buildings[0].id).accrued, MINE_CAPACITY[0] + 50);
    const base = tickBuildings(st, 1000 * MIN, 0);
    assert.equal(buildingById(base, st.buildings[0].id).accrued, MINE_CAPACITY[0]);
  });
});

describe('boost — double output for its duration, then it ends', () => {
  it('boost costs resources, doubles the rate, and ends on its own', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    const mine = st.buildings[0];
    const wallet = richWallet();
    const res = boostMine(st, mine.id, wallet, 0);
    assert.equal(res.ok, true);
    assert.equal(res.boostUntilMs, BOOST_DURATION_MS);
    assert.deepEqual(BOOST_COST, [{ id: 'water-ice', qty: 10 }, { id: 'silicon', qty: 10 }]);
    assert.equal(res.wallet['water-ice'], wallet['water-ice'] - 10);
    assert.equal(res.wallet.silicon, wallet.silicon - 10);
    assert.equal(res.wallet['iron-ore'], wallet['iron-ore']);
    assert.equal(isBoosted(buildingById(res.state, mine.id), 5 * MIN), true);
    assert.equal(mineOutputPerMin(buildingById(res.state, mine.id), 5 * MIN), MINE_OUTPUT_PER_MIN[0] * 2);
    // Ten boosted minutes earn double.
    const ticked = tickBuildings(res.state, 10 * MIN);
    assert.equal(buildingById(ticked, mine.id).accrued, MINE_OUTPUT_PER_MIN[0] * 2 * 10);
    // After the duration the rate is base again.
    assert.equal(isBoosted(buildingById(ticked, mine.id), 11 * MIN), false);
    assert.equal(mineOutputPerMin(buildingById(ticked, mine.id), 11 * MIN), MINE_OUTPUT_PER_MIN[0]);
  });

  it('a boost ending mid-interval only doubles the minutes before it ends', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    const mine = st.buildings[0];
    st = boostMine(st, mine.id, richWallet(), 0).state;
    // Boost runs 0–10 min; the tick runs 0–15 min: 10 doubled + 5 base.
    const ticked = tickBuildings(st, 15 * MIN);
    assert.equal(
      buildingById(ticked, mine.id).accrued,
      MINE_OUTPUT_PER_MIN[0] * 2 * 10 + MINE_OUTPUT_PER_MIN[0] * 5,
    );
  });

  it('one boosted mine at a time, and no double-boost on the same mine', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    st = buildMine(st, plots, 'mine-silicon-1', richWallet(), 0).state;
    const [first, second] = st.buildings;
    st = boostMine(st, first.id, richWallet(), 0).state;
    assert.equal(boostMine(st, first.id, richWallet(), 0).ok, false);
    const other = boostMine(st, second.id, richWallet(), 0);
    assert.equal(other.ok, false);
    assert.match(other.reason, /Only one mine/);
    // After the first boost ends, the second mine can boost.
    const later = boostMine(st, second.id, richWallet(), 11 * MIN);
    assert.equal(later.ok, true);
  });

  it('boost refuses when the wallet cannot pay, and the wallet is untouched', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    const poor = { 'iron-ore': 1000, silicon: 0, 'titanium-ore': 1000, 'water-ice': 5 };
    const res = boostMine(st, st.buildings[0].id, poor, 0);
    assert.equal(res.ok, false);
    assert.deepEqual(res.wallet, poor);
  });

  it('a boost survives sanitize (wall-clock stamp, reload-safe)', () => {
    const st = sanitizeBuildState({
      buildings: [
        { id: 'b-1', plotId: 'mine-iron-ore-1', kind: 'mine', tier: 1, crew: 0, accrued: 0, boostUntilMs: 123456789, lastTickMs: 0 },
      ],
      crewTotal: 0, nextBuilding: 2,
    });
    assert.equal(buildingById(st, 'b-1').boostUntilMs, 123456789);
  });
});

describe('trade — 3 of one resource into 1 of another', () => {
  it('converts at 3 → 1 and touches only the two materials', () => {
    assert.equal(TRADE_RATE_IN, 3);
    assert.equal(TRADE_RATE_OUT, 1);
    const before = { 'iron-ore': 10, silicon: 5, 'titanium-ore': 7, 'water-ice': 3 };
    const res = tradeMaterials(before, 'iron-ore', 'silicon', 2);
    assert.equal(res.ok, true);
    assert.deepEqual(res.wallet, { 'iron-ore': 4, silicon: 7, 'titanium-ore': 7, 'water-ice': 3 });
    assert.deepEqual(res.spent, { id: 'iron-ore', qty: 6 });
    assert.deepEqual(res.gained, { id: 'silicon', qty: 2 });
  });

  it('refuses same-material, unknown, zero and unaffordable trades', () => {
    const w = { 'iron-ore': 5, silicon: 5, 'titanium-ore': 5, 'water-ice': 5 };
    assert.equal(tradeMaterials(w, 'iron-ore', 'iron-ore', 1).ok, false);
    assert.equal(tradeMaterials(w, 'iron-ore', 'gold', 1).ok, false);
    assert.equal(tradeMaterials(w, 'gold', 'silicon', 1).ok, false);
    assert.equal(tradeMaterials(w, 'iron-ore', 'silicon', 0).ok, false);
    assert.equal(tradeMaterials(w, 'iron-ore', 'silicon', 2).ok, false); // needs 6, has 5
    // A refused trade leaves the wallet exactly as it was.
    assert.deepEqual(tradeMaterials(w, 'iron-ore', 'silicon', 2).wallet, w);
  });
});

describe('crew auto-collect — assigned mines empty, unassigned mines fill', () => {
  it('sweeps a crewed mine into yields and leaves the mine empty', () => {
    let st = mineWithCrew('mine-iron-ore-1', 0);
    st = tickBuildings(st, 10 * MIN);
    const mine = st.buildings.find((b) => b.kind === 'mine');
    assert.ok(buildingById(st, mine.id).accrued >= 10);
    const res = autoCollect(st, plots);
    assert.equal(res.collected.length, 1);
    assert.equal(res.collected[0].buildingId, mine.id);
    const byId = Object.fromEntries(res.yields.map((y) => [y.id, y.qty]));
    assert.equal(byId['iron-ore'], Math.floor(buildingById(st, mine.id).accrued));
    assert.equal(buildingById(res.state, mine.id).accrued, 0);
  });

  it('leaves a mine with no crew assigned completely alone', () => {
    let st = mineOn('mine-iron-ore-1', 0);
    st = tickBuildings(st, 10 * MIN);
    const before = buildingById(st, st.buildings[0].id).accrued;
    const res = autoCollect(st, plots);
    assert.deepEqual(res.yields, []);
    assert.deepEqual(res.collected, []);
    assert.equal(buildingById(res.state, st.buildings[0].id).accrued, before);
  });

  it('sweeps the second resource of a dual vein too, and never exceeds the cap', () => {
    let st = mineWithCrew('mine-iron-ore-5', 0);
    st = tickBuildings(st, 10 * MIN);
    const mine = st.buildings.find((b) => b.kind === 'mine');
    const stored = buildingById(st, mine.id).accrued;
    const stored2 = buildingById(st, mine.id).accrued2;
    assert.ok(stored <= MINE_CAPACITY[0]);
    assert.ok(stored2 <= MINE_CAPACITY[0]);
    const res = autoCollect(st, plots);
    const byId = Object.fromEntries(res.yields.map((y) => [y.id, y.qty]));
    assert.equal(byId['iron-ore'], Math.floor(stored));
    assert.equal(byId.silicon, Math.floor(stored2));
    assert.equal(buildingById(res.state, mine.id).accrued2, 0);
  });

  it('pulling the crew off stops the auto-collect', () => {
    let st = mineWithCrew('mine-iron-ore-1', 0);
    const mine = st.buildings.find((b) => b.kind === 'mine');
    st = assignCrew(st, mine.id, -1).state;
    st = tickBuildings(st, 10 * MIN);
    const res = autoCollect(st, plots);
    assert.deepEqual(res.yields, []);
    assert.ok(buildingById(res.state, mine.id).accrued > 0);
  });
});
