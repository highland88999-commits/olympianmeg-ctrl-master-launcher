// tests/mars2-build-round-dec3.test.mjs
// MARS 2 PROGRAM BUNDLE, Dec 3, 2026 (Merlin, from his ~4-min Mars 2
// phone video): PART 1 — the first barracks is FREE; PART 2 — more
// mine plots (5 per area), plot/area lines that blend with the
// land, and the ground flattening under a built mine, live.
// Run: node --test tests/mars2-build-round-dec3.test.mjs
//
// Covers the round, not the pixels: the free-first-barracks rule
// and its edges, the full zero-material loop (free mines -> free
// barracks -> first recruit -> earnings), the new outer plots and
// the barracks plots they must not move, the per-vertex alpha in
// the zone geometry and the softened layer, and the level discs
// in the terrain height (dead level under a built mine, blending
// back by 8 m, live through chunkHeightField).

import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateMarsProfile, getTerrainHeight } from '../lib/mars/engine.js';
import { MARS2_SEED, WORLD_RADIUS } from '../lib/mars2/world.js';
import {
  PLOT_SIZE_M,
  miningAreasFor, plotsFor,
  buildCost, upgradeCost, CREW_RECRUIT_COST, EXTRA_MINE_COST,
  emptyBuildState, sanitizeBuildState,
  buildMine, buildBarracks, recruitCrew, assignCrew,
  tickBuildings, collectBuilding, mineMaterialId, mineLevelDiscs,
  barracksCapacity, mineOutputPerMin,
} from '../lib/mars2/build-mode.js';
import {
  mars2TerrainHeight,
  setBuiltMineDiscs, getBuiltMineDiscs, discsSignature,
  MINE_LEVEL_FLAT_RADIUS_M, MINE_LEVEL_BLEND_M,
} from '../lib/mars2/terrain.js';
import { zoneDiscVertices, zoneRingVertices } from '../lib/mars2/zone-geometry.js';
import { chunkHeightField, CHUNK_M } from '../lib/mars2/streaming.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');

const profile = generateMarsProfile(MARS2_SEED);
const areas = miningAreasFor(profile);
const plots = plotsFor(profile);

// The module discs are global state: every test that sets them
// hands the terrain back clean.
afterEach(() => setBuiltMineDiscs([]));

function richWallet() {
  return { 'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000 };
}

function plotsInArea(areaId) {
  return plots.filter((p) => p.areaId === areaId);
}

describe('Part 1 — the first barracks is FREE', () => {
  it('builds with an EMPTY wallet and spends nothing', () => {
    const bp = plots.find((p) => p.kind === 'barracks');
    const res = buildBarracks(emptyBuildState(), plots, bp.id, {}, 1000);
    assert.equal(res.ok, true);
    assert.equal(res.free, true);
    assert.deepEqual(res.wallet, {});
    assert.equal(res.state.buildings.length, 1);
    assert.equal(res.state.buildings[0].kind, 'barracks');
  });

  it('the second barracks costs 30 iron ore + 15 silicon', () => {
    const bps = plots.filter((p) => p.kind === 'barracks');
    let st = buildBarracks(emptyBuildState(), plots, bps[0].id, {}, 1000).state;
    const second = buildBarracks(st, plots, bps[1].id, richWallet(), 2000);
    assert.equal(second.ok, true);
    assert.equal(second.free, false);
    assert.equal(second.wallet['iron-ore'], 1000 - 30);
    assert.equal(second.wallet.silicon, 1000 - 15);
  });

  it('the second barracks still refuses a broke wallet', () => {
    const bps = plots.filter((p) => p.kind === 'barracks');
    let st = buildBarracks(emptyBuildState(), plots, bps[0].id, {}, 1000).state;
    const res = buildBarracks(st, plots, bps[1].id, {}, 2000);
    assert.equal(res.ok, false);
    assert.match(res.reason, /Not enough materials/);
    assert.equal(res.state.buildings.length, 1);
  });

  it('buildCost(barracks, 1) is still 30/15 — the price list did not move', () => {
    assert.deepEqual(buildCost('barracks', 1), [{ id: 'iron-ore', qty: 30 }, { id: 'silicon', qty: 15 }]);
  });

  it('tier-2 barracks upgrade pricing is unchanged (still through buildCost)', () => {
    const bp = plots.find((p) => p.kind === 'barracks');
    const st = buildBarracks(emptyBuildState(), plots, bp.id, {}, 1000).state;
    const b = st.buildings[0];
    assert.deepEqual(upgradeCost(b), buildCost('barracks', 2));
    assert.deepEqual(upgradeCost(b), [{ id: 'iron-ore', qty: 40 }, { id: 'water-ice', qty: 20 }]);
  });

  it('recruit still costs 10 water ice + 5 iron ore — the recruit is NOT free', () => {
    assert.deepEqual([...CREW_RECRUIT_COST], [{ id: 'water-ice', qty: 10 }, { id: 'iron-ore', qty: 5 }]);
    const bp = plots.find((p) => p.kind === 'barracks');
    let st = buildBarracks(emptyBuildState(), plots, bp.id, {}, 1000).state;
    const broke = recruitCrew(st, {});
    assert.equal(broke.ok, false);
    assert.match(broke.reason, /10 water ice and 5 iron ore/);
    const res = recruitCrew(st, { 'water-ice': 10, 'iron-ore': 5 });
    assert.equal(res.ok, true);
    assert.deepEqual(res.wallet, { 'water-ice': 0, 'iron-ore': 0 });
  });

  it('the panel prices the first barracks FREE and later ones 30/15', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    assert.ok(panel.includes('FREE — your first barracks'), 'first-barracks FREE label');
    assert.ok(panel.includes('hasBarracks'), 'panel tracks whether barracks exist');
    assert.ok(panel.includes("costText(buildCost('barracks', 1))"), 'later barracks show the real cost');
  });

  it('the START HERE guidance teaches the loop: free mines -> free barracks -> first recruit -> earn', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    assert.ok(panel.includes('first mine'), 'first-mine wording kept');
    assert.ok(panel.includes('FREE'), 'free called out');
    assert.ok(panel.includes('no crew'), 'no crew needed stated');
    assert.ok(panel.includes('2/min'), 'the rate is stated');
    assert.ok(panel.includes('first barracks is FREE'), 'free first barracks in the guidance');
    assert.ok(panel.includes('recruit your first crew'), 'recruit step in the guidance');
    assert.ok(panel.includes('build and upgrade more'), 'build/upgrade loop closes the guidance');
  });

  it('the page notice says FREE when the first barracks is free', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(page.includes('res.free'), 'page reads the free flag');
    assert.ok(page.includes('First barracks FREE'), 'free notice wording');
  });
});

describe('Part 1 — the full loop from zero materials', () => {
  it('0 materials -> free iron + free ice mines -> 10 min -> collect -> free barracks -> recruit -> crew on the mine', () => {
    let wallet = {};
    let st = emptyBuildState();
    // Free iron mine + free ice mine (first claim in each area).
    const ironPlot = plotsInArea('iron-flats')[0];
    const icePlot = plotsInArea('ice-cap')[0];
    const ironMine = buildMine(st, plots, ironPlot.id, wallet, 0);
    assert.equal(ironMine.ok, true);
    st = ironMine.state;
    wallet = ironMine.wallet;
    const iceMine = buildMine(st, plots, icePlot.id, wallet, 0);
    assert.equal(iceMine.ok, true);
    st = iceMine.state;
    wallet = iceMine.wallet;
    assert.deepEqual(wallet, {}, 'both first mines free');
    // 10 minutes on the clock: 2/min each = 20 iron + 20 ice.
    st = tickBuildings(st, 10 * 60000);
    const ironB = st.buildings.find((b) => b.plotId === ironPlot.id);
    const iceB = st.buildings.find((b) => b.plotId === icePlot.id);
    const ironYield = collectBuilding(st, ironB.id);
    assert.equal(ironYield.ok, true);
    assert.equal(ironYield.qty, 20);
    assert.equal(mineMaterialId(ironB, plots), 'iron-ore');
    st = ironYield.state;
    wallet = { ...wallet, 'iron-ore': (wallet['iron-ore'] || 0) + ironYield.qty };
    const iceYield = collectBuilding(st, iceB.id);
    assert.equal(iceYield.ok, true);
    assert.equal(iceYield.qty, 20);
    assert.equal(mineMaterialId(iceB, plots), 'water-ice');
    st = iceYield.state;
    wallet = { ...wallet, 'water-ice': (wallet['water-ice'] || 0) + iceYield.qty };
    assert.deepEqual(wallet, { 'iron-ore': 20, 'water-ice': 20 });
    // Free barracks, then the first recruit: 10 ice + 5 iron.
    const bp = plots.find((p) => p.kind === 'barracks');
    const barr = buildBarracks(st, plots, bp.id, wallet, 10 * 60000);
    assert.equal(barr.ok, true);
    assert.equal(barr.free, true);
    st = barr.state;
    wallet = barr.wallet;
    const rec = recruitCrew(st, wallet);
    assert.equal(rec.ok, true);
    st = rec.state;
    wallet = rec.wallet;
    assert.deepEqual(wallet, { 'iron-ore': 15, 'water-ice': 10 });
    assert.equal(st.crewTotal, 1);
    assert.equal(barracksCapacity(st), 4);
    // Crew on the mine: output rises from 2/min to 3/min.
    const before = mineOutputPerMin(st.buildings.find((b) => b.plotId === ironPlot.id));
    assert.equal(before, 2);
    const assigned = assignCrew(st, ironB.id, 1);
    assert.equal(assigned.ok, true);
    const after = mineOutputPerMin(assigned.state.buildings.find((b) => b.plotId === ironPlot.id));
    assert.equal(after, 3);
  });
});

describe('Part 2a — more mine plots, five per area', () => {
  it('plots 1–3 did NOT move: same angles, radius and ids as before', () => {
    for (const a of areas) {
      const minePlots = plotsInArea(a.id);
      for (let i = 0; i < 3; i++) {
        const angle = (Math.PI / 2) + (i * (Math.PI * 2 / 3));
        const p = minePlots.find((pp) => pp.id === `mine-${a.materialId}-${i + 1}`);
        assert.ok(p, `${a.id} keeps plot ${i + 1}`);
        assert.ok(Math.abs(p.x - (a.x + Math.cos(angle) * 6)) < 1e-9, 'inner radius + angle unchanged');
        assert.ok(Math.abs(p.z - (a.z + Math.sin(angle) * 6)) < 1e-9, 'inner radius + angle unchanged');
        assert.equal(p.y, a.y, 'plot height is the area height');
      }
    }
  });

  it('plots 4–5 sit at 11.5 m, 150° and 270°', () => {
    for (const a of areas) {
      const p4 = plotsInArea(a.id).find((p) => p.id === `mine-${a.materialId}-4`);
      const p5 = plotsInArea(a.id).find((p) => p.id === `mine-${a.materialId}-5`);
      assert.ok(p4 && p5, `${a.id} has outer plots`);
      assert.ok(Math.abs(p4.x - (a.x + Math.cos((5 * Math.PI) / 6) * 11.5)) < 1e-9, 'plot 4 at 150°');
      assert.ok(Math.abs(p4.z - (a.z + Math.sin((5 * Math.PI) / 6) * 11.5)) < 1e-9, 'plot 4 at 150°');
      assert.ok(Math.abs(p5.x - (a.x + Math.cos((3 * Math.PI) / 2) * 11.5)) < 1e-9, 'plot 5 at 270°');
      assert.ok(Math.abs(p5.z - (a.z + Math.sin((3 * Math.PI) / 2) * 11.5)) < 1e-9, 'plot 5 at 270°');
      assert.equal(p4.y, a.y);
      assert.equal(p5.y, a.y);
    }
    assert.equal(plots.filter((p) => p.kind === 'mine').length, 20, '20 mine plots total');
  });

  it('no plot overlaps, over all 26 plots (same dx/dz rule as the suite)', () => {
    for (let i = 0; i < plots.length; i++) {
      for (let j = i + 1; j < plots.length; j++) {
        const dx = Math.abs(plots[i].x - plots[j].x);
        const dz = Math.abs(plots[i].z - plots[j].z);
        assert.ok(dx >= PLOT_SIZE_M || dz >= PLOT_SIZE_M, `${plots[i].id} clear of ${plots[j].id}`);
      }
    }
  });

  it('barracks plots are byte-identical to today', () => {
    const barracks = plots.filter((p) => p.kind === 'barracks');
    assert.equal(barracks.length, 6);
    // Today's coordinates (seeded profile), to float noise — the
    // design's rounded values, within 0.05 m (the ring math lands
    // e.g. -25.98 for the rounded -26).
    const want = [[0, -24], [-26, 15], [31.2, 18], [18, 31.2], [0, -36], [-36.4, 21]];
    for (let i = 0; i < 6; i++) {
      assert.equal(barracks[i].id, `barracks-${i + 1}`);
      assert.ok(Math.abs(barracks[i].x - want[i][0]) < 0.05, `${barracks[i].id} x unchanged`);
      assert.ok(Math.abs(barracks[i].z - want[i][1]) < 0.05, `${barracks[i].id} z unchanged`);
    }
  });

  it('an extra mine on an outer plot costs the same 20 iron ore', () => {
    let st = emptyBuildState();
    const areaPlots = plotsInArea(areas[0].id);
    st = buildMine(st, plots, areaPlots[0].id, richWallet(), 1000).state;
    const outer = buildMine(st, plots, areaPlots[4].id, richWallet(), 2000);
    assert.equal(outer.ok, true);
    assert.equal(outer.wallet['iron-ore'], 1000 - EXTRA_MINE_COST[0].qty);
  });

  it('sanitize keeps a building on a new outer plot', () => {
    const outerPlot = plotsInArea(areas[0].id).find((p) => p.id.endsWith('-5'));
    const st = sanitizeBuildState({
      buildings: [{ id: 'b-1', plotId: outerPlot.id, kind: 'mine', tier: 1, crew: 0, accrued: 5, lastTickMs: 123 }],
      crewTotal: 0, nextBuilding: 2,
    }, plots);
    assert.equal(st.buildings.length, 1);
    assert.equal(st.buildings[0].plotId, outerPlot.id);
  });

  it('plots are deterministic per seed', () => {
    assert.deepEqual(plotsFor(generateMarsProfile(MARS2_SEED)), plots);
  });

  it('the outer-plot guard lives in plotsFor', () => {
    const src = read('lib/mars2/build-mode.js');
    assert.ok(src.includes('overlapsBarracks'), 'outer candidate skipped on barracks overlap');
  });
});

describe('Part 2b — zone lines blend with the land', () => {
  it('the disc carries 4-component colors, alpha 1 at centre fading to 0 at the rim', () => {
    for (const a of areas) {
      const v = zoneDiscVertices(a, (x, z) => mars2TerrainHeight(x, z, profile, areas));
      const nVerts = v.positions.length / 3;
      assert.equal(v.colors.length, nVerts * 4, '4 floats per vertex');
      assert.deepEqual(v.colors.slice(0, 4), [1, 1, 1, 1], 'centre vertex full alpha');
      // Rim ring vertices (last ZONE_SEGMENTS) are fully faded.
      const rimStart = (nVerts - 48) * 4;
      for (let i = 0; i < 48; i++) {
        assert.equal(v.colors[rimStart + i * 4 + 3], 0, 'rim alpha is 0');
      }
      // Alpha never rises going outward.
      let prev = 2;
      for (let i = 0; i < nVerts; i++) {
        const alpha = v.colors[i * 4 + 3];
        assert.ok(alpha >= 0 && alpha <= 1, 'alpha in range');
        assert.ok(alpha <= prev + 1e-9, 'alpha fades outward');
        prev = alpha;
      }
    }
  });

  it('the ring carries 4-component colors, fading across its strip', () => {
    for (const a of areas) {
      const v = zoneRingVertices(a, (x, z) => mars2TerrainHeight(x, z, profile, areas));
      const nVerts = v.positions.length / 3;
      assert.equal(v.colors.length, nVerts * 4, '4 floats per vertex');
      for (let i = 0; i < nVerts; i += 2) {
        assert.equal(v.colors[i * 4 + 3], 1, 'inner edge full alpha');
        assert.equal(v.colors[(i + 1) * 4 + 3], 0, 'outer edge dissolved');
      }
    }
  });

  it('the layer uses the feathered geometry: vertexColors, softer opacities, terrain-tinted ring', () => {
    const layer = read('components/mars2/BuildModeLayer.jsx');
    assert.ok(layer.includes('vertexColors'), 'vertexColors on the zone materials');
    assert.ok(layer.includes('opacity={0.35}'), 'ring opacity 0.7 -> 0.35');
    assert.ok(layer.includes("lerp(dirt, 0.5)"), 'ring colour lerped 50% toward Mars dirt');
    assert.ok(layer.includes("opacity: 0.55"), 'plot frames 0.9 -> 0.55');
    assert.ok(layer.includes('0.35 + 0.25'), 'starter pulse peak 1.0 -> 0.6');
    assert.ok(!layer.includes('opacity={0.7}'), 'old ring opacity gone');
  });

  it('the geometry wires the color attribute through toGeometry', () => {
    const src = read('lib/mars2/zone-geometry.js');
    assert.ok(src.includes("setAttribute('color'"), 'color attribute set');
    assert.ok(src.includes('Float32BufferAttribute(v.colors, 4)'), '4-component color attribute');
  });
});

describe('Part 2c — the ground flattens under a built mine', () => {
  function outerPlot(areaId, n) {
    return plotsInArea(areaId).find((p) => p.id === `mine-${areas.find((a) => a.id === areaId).materialId}-${n}`);
  }

  it('mineLevelDiscs returns one disc per built mine, at plot height', () => {
    let st = emptyBuildState();
    const p1 = outerPlot('ice-cap', 5);
    const p2 = plotsInArea('iron-flats')[0];
    st = buildMine(st, plots, p1.id, richWallet(), 1000).state;
    st = buildMine(st, plots, p2.id, richWallet(), 2000).state;
    const discs = mineLevelDiscs(st, plots);
    assert.equal(discs.length, 2);
    assert.deepEqual(discs[0], { x: p1.x, z: p1.z, y: p1.y });
    assert.deepEqual(discs[1], { x: p2.x, z: p2.z, y: p2.y });
    assert.deepEqual(mineLevelDiscs(emptyBuildState(), plots), []);
  });

  it('with discs, a built outer mine sits dead level across its whole square, corners included', () => {
    const p = outerPlot('ice-cap', 5);
    const discs = [{ x: p.x, z: p.z, y: p.y }];
    for (let dx = -4; dx <= 4; dx += 1) {
      for (let dz = -4; dz <= 4; dz += 1) {
        const h = mars2TerrainHeight(p.x + dx, p.z + dz, profile, areas, discs);
        assert.equal(h, p.y, `level at (${dx}, ${dz})`);
      }
    }
  });

  it('without discs the same outer square is NOT level (it sits in the blend band)', () => {
    const p = outerPlot('ice-cap', 5);
    let lo = Infinity;
    let hi = -Infinity;
    for (let dx = -4; dx <= 4; dx += 1) {
      for (let dz = -4; dz <= 4; dz += 1) {
        const h = mars2TerrainHeight(p.x + dx, p.z + dz, profile, areas);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
    }
    assert.ok(hi - lo > 0.5, `raw spread ${hi - lo} proves the flattening is needed`);
  });

  it('the disc blends back to the underlying height by 8 m out', () => {
    const p = outerPlot('ice-cap', 5);
    const discs = [{ x: p.x, z: p.z, y: p.y }];
    // At 6 m: still level. At 8 m+: the un-disc height again.
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const h6 = mars2TerrainHeight(p.x + Math.cos(ang) * 6, p.z + Math.sin(ang) * 6, profile, areas, discs);
      assert.equal(h6, p.y, 'level at 6 m');
      const h8 = mars2TerrainHeight(p.x + Math.cos(ang) * 8, p.z + Math.sin(ang) * 8, profile, areas, discs);
      const raw8 = mars2TerrainHeight(p.x + Math.cos(ang) * 8, p.z + Math.sin(ang) * 8, profile, areas);
      assert.ok(Math.abs(h8 - raw8) < 1e-9, 'back to the underlying height at 8 m');
      // Mid-blend (7 m) sits between the level and the raw height.
      const h7 = mars2TerrainHeight(p.x + Math.cos(ang) * 7, p.z + Math.sin(ang) * 7, profile, areas, discs);
      const raw7 = mars2TerrainHeight(p.x + Math.cos(ang) * 7, p.z + Math.sin(ang) * 7, profile, areas);
      const lo = Math.min(p.y, raw7);
      const hi = Math.max(p.y, raw7);
      assert.ok(h7 >= lo - 1e-9 && h7 <= hi + 1e-9, 'smooth blend at 7 m');
    }
  });

  it('with no discs passed and none set, heights are exactly as before', () => {
    const p = outerPlot('ice-cap', 5);
    const h = mars2TerrainHeight(p.x, p.z, profile, areas);
    assert.equal(h, mars2TerrainHeight(p.x, p.z, profile, areas, []));
    assert.notEqual(h, p.y, 'the outer plot is not level without its disc');
  });

  it('the module discs drive chunkHeightField: rebuilt chunks come out level under a built mine', () => {
    const p = outerPlot('ice-cap', 5);
    setBuiltMineDiscs([{ x: p.x, z: p.z, y: p.y }]);
    const { cx, cz } = { cx: Math.floor(p.x / CHUNK_M), cz: Math.floor(p.z / CHUNK_M) };
    const field = chunkHeightField(profile, cx, cz);
    // Every vertex inside the 6 m level radius reads the plot height.
    const n = 33;
    let checked = 0;
    for (let iz = 0; iz < n; iz++) {
      for (let ix = 0; ix < n; ix++) {
        const wx = cx * CHUNK_M + ix * 2;
        const wz = cz * CHUNK_M + iz * 2;
        if (Math.hypot(wx - p.x, wz - p.z) <= MINE_LEVEL_FLAT_RADIUS_M) {
          const vy = field.positions[(iz * n + ix) * 3 + 1];
          // Float32 storage in the chunk field: level to 1e-4 m.
          assert.ok(Math.abs(vy - p.y) < 1e-4, `chunk vertex level at (${wx}, ${wz}): ${vy} vs ${p.y}`);
          checked++;
        }
      }
    }
    assert.ok(checked > 0, 'chunk vertices sampled under the disc');
  });

  it('discsSignature changes when a mine is built, and is stable otherwise', () => {
    assert.equal(discsSignature([]), '');
    assert.equal(discsSignature(getBuiltMineDiscs()), '');
    const d1 = [{ x: 1, z: 2, y: 3 }];
    const d2 = [{ x: 1, z: 2, y: 3 }, { x: 4, z: 5, y: 6 }];
    assert.notEqual(discsSignature(d1), discsSignature([]));
    assert.notEqual(discsSignature(d2), discsSignature(d1));
    assert.equal(discsSignature(d1), discsSignature([{ x: 1, z: 2, y: 3 }]));
  });
});

describe('Part 2c — live wiring (page + scene, no streaming.js change)', () => {
  it('the page syncs discs from build state', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(page.includes('setBuiltMineDiscs(mineLevelDiscs(buildState, plots))'), 'discs synced on buildState change');
    assert.ok(page.includes('mineLevelDiscs'), 'mineLevelDiscs imported');
  });

  it('the scene invalidates cached chunks when the discs change', () => {
    const scene = read('components/mars2/Mars2Scene.jsx');
    assert.ok(scene.includes('getBuiltMineDiscs()'), 'scene reads the module discs');
    assert.ok(scene.includes('discsSignature(discs)'), 'scene watches the signature');
    assert.ok(scene.includes('discsSigRef'), 'scene keeps the last signature');
    assert.ok(scene.includes('chunks.delete(key)'), 'intersecting chunks are dropped');
    assert.ok(scene.includes('CHUNK_M'), 'chunk bounds from CHUNK_M');
  });

  it('streaming.js is untouched: chunkHeightField still calls mars2TerrainHeight the same way', () => {
    const streaming = read('lib/mars2/streaming.js');
    assert.ok(streaming.includes('mars2TerrainHeight(wx, wz, profile)'), 'chunk height call text unchanged');
    assert.ok(!streaming.includes('setBuiltMineDiscs'), 'no disc plumbing in streaming.js');
    assert.ok(!streaming.includes('getBuiltMineDiscs'), 'no disc plumbing in streaming.js');
  });

  it('the zone disc/ring still drape at ground height + lift (2b did not break the drape)', () => {
    for (const a of areas) {
      const v = zoneDiscVertices(a, (x, z) => mars2TerrainHeight(x, z, profile, areas));
      for (let i = 0; i < v.positions.length; i += 3) {
        const want = mars2TerrainHeight(v.positions[i], v.positions[i + 2], profile, areas) + 0.08;
        assert.ok(Math.abs(v.positions[i + 1] - want) < 1e-6, 'disc vertex still flush');
      }
    }
  });
});
