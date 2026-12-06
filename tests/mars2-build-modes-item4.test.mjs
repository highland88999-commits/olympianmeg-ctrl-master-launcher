// tests/mars2-build-modes-item4.test.mjs
// MARS 2 BUILD + MINING MODES — DIVE ROUND ITEM 4 (Merlin, Nov 24, 2026).
// Pins the flows the dive verified end to end, and the three defects
// it found in the device-local design (at the time there was no Mars
// 2 mining SQL in supabase/ and no /api/mars2 route — the loop was
// device-local by design, like the orb wallets; see STATE.md):
//   1. OFFLINE MINING (Merlin, Dec 6, 2026 — SUPERSEDES the old
//      no-offline rule): a load is a reopen — the absence pays at
//      1/8th live speed, never past the mine's CURRENT tier cap,
//      and the clock restarts at load so the span cannot pay twice.
//      (Before the order the clocks restarted here and the absence
//      paid nothing.) Full coverage lives in
//      tests/mars2-offline-mining.test.mjs.
//   2. FIRST-FREE LABEL: the MINE button shows the real cost —
//      FREE only for the first claim in an area, 20 iron ore after.
//   3. OCCUPIED PLOTS STAY TAPPABLE: tapping a built mine/barracks
//      in the 3D scene selects it (before the fix only empty plots
//      had raycast frames, so a built plot was dead ground).
//   4. FULLSCREEN CLEARANCE: in fullscreen the build panel caps
//      its height clear of the fullscreen controls strip (before
//      the fix a tall panel ran under it).
// Run: node --test tests/mars2-build-modes-item4.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateMarsProfile } from '../lib/mars/engine.js';
import { MARS2_SEED } from '../lib/mars2/world.js';
import {
  plotsFor, buildMine, tickBuildings, emptyBuildState,
  loadBuildState, saveBuildState, BUILD_MODE_STORAGE_KEY,
  MINE_CAPACITY, MINE_OUTPUT_PER_MIN, EXTRA_MINE_COST,
} from '../lib/mars2/build-mode.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');

const profile = generateMarsProfile(MARS2_SEED);
const plots = plotsFor(profile);
const minePlot = plots.find((p) => p.kind === 'mine').id;

// A minimal localStorage stand-in: the engine only touches
// getItem/setItem under its own key.
function stubStorage(initial = {}) {
  const store = { ...initial };
  globalThis.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
  return store;
}

describe('offline mining — a load is a reopen (Merlin, Dec 6, 2026)', () => {
  it('loadBuildState credits the absence at 1/8th and restarts the clock', () => {
    const built = buildMine(emptyBuildState(), plots, minePlot, {}, 1_000_000);
    assert.ok(built.ok);
    const stale = {
      ...built.state,
      buildings: built.state.buildings.map((b) => ({ ...b, lastTickMs: 1_000_000 })),
    };
    const store = stubStorage({ [BUILD_MODE_STORAGE_KEY]: JSON.stringify(stale) });
    const before = Date.now();
    const loaded = loadBuildState(plots);
    const after = Date.now();
    assert.equal(loaded.buildings.length, 1, 'the building survives the load');
    assert.ok(loaded.buildings[0].lastTickMs >= before, 'clock restarted at load, not restored stale');
    assert.ok(loaded.buildings[0].lastTickMs <= after, 'clock is now, not the future');
    assert.ok(loaded.buildings[0].accrued > 0, 'the absence pays at 1/8th — the old no-offline rule is gone');
    assert.ok(loaded.buildings[0].accrued <= MINE_CAPACITY[0], 'never past the tier cap');
    assert.equal(store[BUILD_MODE_STORAGE_KEY], JSON.stringify(stale), 'load does not rewrite storage');
  });

  it('a day closed pays 1/8th up to the cap on load — never more', () => {
    const built = buildMine(emptyBuildState(), plots, minePlot, {}, 1_000_000);
    const stale = {
      ...built.state,
      buildings: built.state.buildings.map((b) => ({ ...b, lastTickMs: 1_000_000, accrued: 0 })),
    };
    stubStorage({ [BUILD_MODE_STORAGE_KEY]: JSON.stringify(stale) });
    const loaded = loadBuildState(plots);
    assert.equal(loaded.buildings[0].accrued, MINE_CAPACITY[0], 'a day closed stops at the T1 cap of 60');
  });

  it('the live tick still credits time while the page is open', () => {
    const built = buildMine(emptyBuildState(), plots, minePlot, {}, 1_000_000);
    const ticked = tickBuildings(built.state, 1_000_000 + 30 * 60 * 1000);
    assert.equal(ticked.buildings[0].accrued, MINE_OUTPUT_PER_MIN[0] * 30, '30 min open pays 30 min of T1 output');
  });

  it('save/load round-trips a fresh session — a near-zero gap pays near-zero', () => {
    const built = buildMine(emptyBuildState(), plots, minePlot, {}, Date.now());
    const store = stubStorage();
    saveBuildState(built.state);
    const loaded = loadBuildState(plots);
    assert.equal(loaded.buildings.length, 1);
    assert.ok(Math.abs(loaded.buildings[0].lastTickMs - Date.now()) < 5_000);
    assert.ok(loaded.buildings[0].accrued < 1, 'seconds away pay less than a unit');
    assert.equal(store[BUILD_MODE_STORAGE_KEY] !== undefined, true);
  });
});

describe('first-free label — the MINE button shows the real cost', () => {
  it('the panel prices the mine from whether the area already has one', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    assert.ok(panel.includes('EXTRA_MINE_COST'), 'the panel knows the second-mine cost');
    // The MINE button row prices from the area state, not a constant FREE.
    assert.ok(!panel.includes("costText([])"), 'no hard FREE label on the mine button row');
    assert.ok(panel.includes('areaHasMine'), 'the panel tracks whether the area already has a mine');
  });

  it('the engine charges the second mine in an area 20 iron ore', () => {
    const rich = { 'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000 };
    const first = buildMine(emptyBuildState(), plots, minePlot, rich, 1_000_000);
    assert.ok(first.ok);
    assert.deepEqual(first.wallet['iron-ore'], 1000, 'first claim in an area is free');
    const secondPlot = plots.find((p) => p.kind === 'mine' && p.areaId === plots.find((q) => q.id === minePlot).areaId && p.id !== minePlot).id;
    const second = buildMine(first.state, plots, secondPlot, first.wallet, 1_000_000);
    assert.ok(second.ok);
    assert.equal(second.wallet['iron-ore'], 1000 - EXTRA_MINE_COST[0].qty, 'second mine costs the extra-mine price');
  });
});

describe('occupied plots stay tappable in the 3D scene', () => {
  it('the layer registers a tap target for occupied plots too', () => {
    const layer = read('components/mars2/BuildModeLayer.jsx');
    // Occupied plots used to render nothing (no frame, no raycast
    // target), so tapping a built mine selected nothing.
    assert.ok(layer.includes('occupied'), 'the layer branches on occupied plots');
    assert.ok(/opacity=\{0\}/.test(layer), 'the occupied tap target is invisible, not a visible frame');
    assert.ok(layer.includes('plotMeshes.current.set(plot.id'), 'the occupied target registers in the raycast map');
  });

  it('the occupied target still carries the plot id for the tap walk-up', () => {
    const layer = read('components/mars2/BuildModeLayer.jsx');
    const idx = layer.indexOf('opacity={0}');
    assert.ok(idx !== -1);
    const window = layer.slice(Math.max(0, idx - 1200), idx + 600);
    assert.ok(window.includes('userData.plotId'), 'the invisible target names its plot');
  });
});

describe('fullscreen clearance — the controls strip steps aside while building', () => {
  it('the page hides the fullscreen controls strip while build mode is on', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(page.includes('{fullscreen && !buildMode && ('), 'the fs-controls block is gated on build mode off');
    assert.ok(page.includes('className="fs-controls"'), 'the strip itself is kept, only gated');
  });

  it('the strip comes back when build mode exits — the panel owns the exit', () => {
    const page = read('app/mars-2/page.jsx');
    const panel = read('components/mars2/BuildPanel.jsx');
    // The BUILD orb lives in the strip, so while it hides, the
    // panel's own ✕ is the way out: collapse, then the chip's ✕.
    assert.ok(page.includes('onCollapse={() => setBuildPanelCollapsed(true)}'), 'panel ✕ collapses to the chip');
    assert.ok(page.includes('onClose={() => { setBuildMode(false);'), 'chip ✕ exits build mode, which un-hides the strip');
    assert.ok(panel.includes('ariaLabel="Exit build mode"'), 'the collapsed chip carries the build-mode exit');
  });

  it('the panel keeps its boxed cap — the joystick row stays clear', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    assert.ok(panel.includes("maxHeight: 'calc(100% - 300px)'"), 'boxed cap kept');
  });
});

describe('wiring — the live tick needs no API route; claims sync, the tick stays local', () => {
  it('the page never fetches a mars2 MINING route — mining is localStorage + backpack', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(!page.includes('/api/mars2/mining'), 'no mars2 mining route is called');
    assert.ok(!page.includes('/api/mars2/build'), 'no mars2 build route is called');
    assert.ok(page.includes('loadBuildState'), 'build state loads from localStorage');
    assert.ok(page.includes('saveBuildState'), 'build state saves to localStorage');
    assert.ok(page.includes('updateBackpack'), 'materials land in the backpack');
  });

  it('the mars2 fetches are the OUTPOST site + the MINE CLAIMS — never the live tick', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(page.includes('fetchMyOutpost'), 'the outpost site comes from the server');
    assert.ok(fs.existsSync(path.join(repo, 'app/api/mars2/outpost/route.js')), 'outpost route exists');
    assert.ok(page.includes('fetchMyMineClaims'), 'mine claims also come from the server (offline mining, Dec 6)');
    assert.ok(fs.existsSync(path.join(repo, 'app/api/mars2/mines/route.js')), 'mines route exists');
    assert.ok(!fs.existsSync(path.join(repo, 'app/api/mars2/mining')), 'no mining-tick route dir exists — the tick stays local');
  });

  it('there is no mars2 mining table to read — the loop is localStorage + backpack', () => {
    const page = read('app/mars-2/page.jsx');
    assert.ok(page.includes('loadBuildState'), 'build state loads from localStorage');
    assert.ok(page.includes('saveBuildState'), 'build state saves to localStorage');
    assert.ok(page.includes('updateBackpack'), 'materials land in the backpack');
    // The outposts table is a different concern: it stores outpost
    // SITES (one row per user), never mining state or materials.
    const sql = read('supabase/mars2-outposts.sql');
    assert.ok(sql.includes('mars2_outposts'), 'outposts table is for sites only');
    assert.ok(!sql.includes('material'), 'no materials in the outposts table');
  });
});
