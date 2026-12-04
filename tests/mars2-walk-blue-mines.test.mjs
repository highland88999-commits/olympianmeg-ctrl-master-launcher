// tests/mars2-walk-blue-mines.test.mjs
// MARS 2 WALK + BLUE MINES ROUND, Dec 4, 2026 (Merlin, from his 45 s
// phone video of /mars-2 in build mode):
//   1. Walking holds 10 km/h (3 m/s) even below 20 fps — fixed-timestep
//      substeps in the walk path (the old dt clamp lost real time in
//      a sandstorm: 1.8 m/s at 12 fps).
//   2. Mines available to be built get a BLUE outline (pulsing =
//      the first mine in that area is FREE, solid = it costs 20 iron);
//      barracks plots stay amber; built plots keep no frame.
//   3. One mine per resource type free to start — proven for ALL FOUR
//      areas here (the Dec 3 test pinned only iron + ice).
//   4. Build-panel orb labels no longer clip (action orbs 52/56 -> 64).
// Run: node --test tests/mars2-walk-blue-mines.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateMarsProfile } from '../lib/mars/engine.js';
import { MARS2_SEED } from '../lib/mars2/world.js';
import {
  miningAreasFor, plotsFor,
  buildMine, emptyBuildState, EXTRA_MINE_COST,
} from '../lib/mars2/build-mode.js';
import { WALK_SPEED_MPS } from '../lib/mars2/rovers.js';
import { stepFlatWalker, planetParams } from '../lib/planet-walker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(repo, p), 'utf8');

const profile = generateMarsProfile(MARS2_SEED);
const areas = miningAreasFor(profile);
const plots = plotsFor(profile);
const mars = planetParams('mars');
const flatGround = () => 0;

function walkerStart() {
  return { pos: { x: 0, y: mars.eyeHeight, z: 0 }, vy: 0, grounded: true };
}
function walkInput() {
  return { fwd: 1, strafe: 0, jump: false, yaw: 0 };
}
// The WalkerRig substep loop (components/mars2/Mars2Scene.jsx),
// replicated here so the engine-level behaviour is pinned:
// raw dt clamped to 0.25 s, split into <=0.05 s substeps.
function stepFrameSubstepped(state, rawDt) {
  const walkDt = Math.min(rawDt, 0.25);
  const n = Math.max(1, Math.ceil(walkDt / 0.05));
  const stepDt = walkDt / n;
  let s = state;
  for (let i = 0; i < n; i++) {
    s = stepFlatWalker(
      { pos: { ...s.pos }, vy: s.vy, grounded: s.grounded },
      walkInput(), stepDt, mars, flatGround,
    );
  }
  return s;
}
// The OLD behaviour: one clamped step per frame.
function stepFrameOld(state, rawDt) {
  return stepFlatWalker(
    { pos: { ...state.pos }, vy: state.vy, grounded: state.grounded },
    walkInput(), Math.min(rawDt, 0.05), mars, flatGround,
  );
}

describe('1 — walking holds 3.0 m/s (10.8 km/h) at any frame rate', () => {
  it('the speed constant is still 3.0 m/s — his 10 km/h', () => {
    assert.equal(WALK_SPEED_MPS, 3.0);
    assert.equal(mars.walkSpeed, 3.0);
  });

  it('full stick forward advances exactly 3.0 m over 1.0 s of simulated time (60 x 1/60)', () => {
    let s = walkerStart();
    for (let i = 0; i < 60; i++) s = stepFrameSubstepped(s, 1 / 60);
    assert.ok(Math.abs(s.pos.x - 0) < 1e-9, 'no strafe drift');
    assert.ok(Math.abs(s.pos.z + 3.0) < 1e-9, `1 s at 3 m/s, got z=${s.pos.z}`);
  });

  it('a 0.2 s frame advances the same as 4 x 0.05 s frames (0.6 m), not one clamped step (0.15 m)', () => {
    const oneBig = stepFrameSubstepped(walkerStart(), 0.2);
    let fourSmall = walkerStart();
    for (let i = 0; i < 4; i++) fourSmall = stepFrameSubstepped(fourSmall, 0.05);
    assert.ok(Math.abs(oneBig.pos.z + 0.6) < 1e-9, `0.2 s frame, got z=${oneBig.pos.z}`);
    assert.ok(Math.abs(fourSmall.pos.z + 0.6) < 1e-9, `4 x 0.05 s, got z=${fourSmall.pos.z}`);
    const oldWay = stepFrameOld(walkerStart(), 0.2);
    assert.ok(Math.abs(oldWay.pos.z + 0.15) < 1e-9, `old clamped step, got z=${oldWay.pos.z}`);
  });

  it('at 12 fps (a sandstorm phone) the walker still covers 3.0 m in 1 s — the old code covered 1.8 m', () => {
    let s = walkerStart();
    for (let i = 0; i < 12; i++) s = stepFrameSubstepped(s, 1 / 12);
    assert.ok(Math.abs(s.pos.z + 3.0) < 1e-9, `12 fps substepped, got z=${s.pos.z}`);
    let old = walkerStart();
    for (let i = 0; i < 12; i++) old = stepFrameOld(old, 1 / 12);
    assert.ok(Math.abs(old.pos.z + 1.8) < 1e-9, `12 fps old, got z=${old.pos.z}`);
  });

  it('a tab-away frame never teleports the walker (raw dt clamped to 0.25 s)', () => {
    const s = stepFrameSubstepped(walkerStart(), 5.0);
    assert.ok(Math.abs(s.pos.z + 0.75) < 1e-9, `5 s frame capped at 0.25 s, got z=${s.pos.z}`);
  });

  it('the WalkerRig walk path substeps in the scene (source pin)', () => {
    const scene = read('components/mars2/Mars2Scene.jsx');
    assert.ok(scene.includes('Math.min(rawDt, 0.25)'), 'raw dt clamped to 0.25 s');
    assert.ok(scene.includes('walkSubsteps'), 'substep count computed');
    assert.ok(scene.includes('Math.ceil(walkDt / 0.05)'), 'substeps are <= 0.05 s each');
    assert.ok(scene.includes('i === 0 && jumpThisFrame'), 'jump fires on the first substep only');
    assert.ok(scene.includes('WALK_SPEED_MPS stays') || scene.includes('walk path only'), 'walk-path-only comment');
  });

  it('the rover keeps the clamped dt — it is NOT substepped', () => {
    const scene = read('components/mars2/Mars2Scene.jsx');
    assert.ok(scene.includes('updateRover(rover, k, dt, groundHeight)'), 'rover still takes the clamped dt');
  });
});

describe('3 — one free mine per resource: ALL FOUR areas', () => {
  it('every mine plot carries the areaId of its own area', () => {
    const areaIds = new Set(areas.map((a) => a.id));
    assert.equal(areas.length, 4, 'four mining areas');
    for (const p of plots.filter((x) => x.kind === 'mine')) {
      assert.ok(areaIds.has(p.areaId), `${p.id} has a real areaId`);
      const area = areas.find((a) => a.id === p.areaId);
      // The material rides in the plot id (mine-<material>-<n>)
      // and the area carries it as materialId — they must agree.
      const materialFromId = p.id.replace(/^mine-/, '').replace(/-\d+$/, '');
      assert.equal(area.materialId, materialFromId, `${p.id} yields its area's material`);
    }
    assert.equal(plots.filter((p) => p.kind === 'mine').length, 20, '5 plots x 4 areas');
  });

  it("the first mine in EACH area is free from a fresh state, with an empty wallet", () => {
    let st = emptyBuildState();
    let wallet = {};
    const areaNames = ['iron-flats', 'silica-dunes', 'titanium-ridge', 'ice-cap'];
    for (const areaId of areaNames) {
      const plot = plots.find((p) => p.areaId === areaId && p.kind === 'mine');
      const res = buildMine(st, plots, plot.id, wallet, 0);
      assert.equal(res.ok, true, `${areaId} first mine builds`);
      assert.deepEqual(res.wallet, {}, `${areaId} first mine costs nothing`);
      st = res.state;
      wallet = res.wallet;
    }
    assert.equal(st.buildings.length, 4, 'four free mines staked');
    assert.deepEqual(
      st.buildings.map((b) => b.plotId).sort(),
      ['mine-iron-ore-1', 'mine-silicon-1', 'mine-titanium-ore-1', 'mine-water-ice-1'].sort(),
      'one mine per resource type',
    );
  });

  it('the SECOND mine in each area costs 20 iron ore and refuses a broke wallet', () => {
    let st = emptyBuildState();
    let wallet = {};
    for (const areaId of ['iron-flats', 'silica-dunes', 'titanium-ridge', 'ice-cap']) {
      const first = plots.find((p) => p.areaId === areaId && p.kind === 'mine');
      st = buildMine(st, plots, first.id, wallet, 0).state;
      const second = plots.find((p) => p.areaId === areaId && p.kind === 'mine' && p.id !== first.id);
      const res = buildMine(st, plots, second.id, wallet, 0);
      assert.equal(res.ok, false, `${areaId} second mine refuses an empty wallet`);
      assert.match(res.reason, /20 iron ore|first claim in an area is free/);
      const rich = buildMine(st, plots, second.id, { 'iron-ore': 20 }, 0);
      assert.equal(rich.ok, true, `${areaId} second mine builds with 20 iron`);
      assert.deepEqual(rich.wallet, { 'iron-ore': 0 });
      st = rich.state;
    }
    assert.deepEqual([...EXTRA_MINE_COST], [{ id: 'iron-ore', qty: 20 }]);
  });

  it('the panel prices the first mine in an area FREE and the next one 20 iron', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    assert.ok(panel.includes('FREE — stake a claim'), 'FREE label exists');
    assert.ok(panel.includes('areaHasMine ? [...EXTRA_MINE_COST] : []'), 'panel prices the real cost');
    assert.ok(panel.includes('This area already has a mine — another costs 20 iron ore.'), 'second-mine note');
  });
});

describe('2 — blue outlines on available mine plots', () => {
  it('unbuilt mine plots draw strong sky blue #2f9dff, solid 0.9, wider bars', () => {
    const layer = read('components/mars2/BuildModeLayer.jsx');
    assert.ok(layer.includes("'#2f9dff'"), 'mine frame colour is sky blue');
    assert.ok(layer.includes('opacity: 0.9'), 'mine frame solid 0.9');
    assert.ok(layer.includes('bar: 0.35'), 'mine bars widened to 0.35 m');
  });

  it('FREE plots pulse blue and EXTRA plots sit solid — per area, not per world', () => {
    const layer = read('components/mars2/BuildModeLayer.jsx');
    assert.ok(layer.includes('areasWithMine'), 'per-area mine tracking');
    assert.ok(layer.includes('pulse={!areasWithMine.has(plot.areaId)}'), 'pulse = area has no mine yet');
    assert.ok(layer.includes('baseOpacity={0.9}'), 'solid blue at 0.9 when the area has a mine');
    assert.ok(!layer.includes('hasAnyMine'), 'the old world-wide pulse flag is gone');
    assert.ok(layer.includes('0.65 + 0.3'), 'free pulse range 0.65-0.95');
  });

  it('barracks plots stay amber and built plots keep no frame', () => {
    const layer = read('components/mars2/BuildModeLayer.jsx');
    assert.ok(layer.includes("color = '#ffb37a'"), 'amber default kept for barracks');
    assert.ok(layer.includes('if (occupied.has(plot.id))'), 'occupied plots skip the frame');
  });
});

describe('4 — build-panel orb labels fit whole', () => {
  it('every action orb is 64 px (MINE / BARRACKS / RECRUIT / COLLECT / CREW+ / CREW- / UPGRADE)', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    for (const label of [
      'Build a mine here', 'Build barracks here', 'Recruit one crew member',
      'Collect mined materials', 'Assign one crew to this mine',
      'Pull one crew off this mine',
    ]) {
      const idx = panel.indexOf(`ariaLabel="${label}"`);
      assert.ok(idx > 0, `${label} exists`);
      assert.ok(panel.slice(Math.max(0, idx - 160), idx).includes('size={64}'), `${label} orb is 64 px`);
    }
    assert.ok(panel.includes('Upgrade to tier'), 'upgrade orb exists');
    const upIdx = panel.indexOf('Upgrade to tier');
    assert.ok(panel.slice(Math.max(0, upIdx - 200), upIdx).includes('size={64}'), 'UPGRADE orb is 64 px');
  });

  it('no 52 px or 56 px action orbs remain in the panel', () => {
    const panel = read('components/mars2/BuildPanel.jsx');
    assert.ok(!panel.includes('size={52}'), 'no 52 px orbs left');
    assert.ok(!panel.includes('size={56}'), 'no 56 px orbs left');
  });
});
