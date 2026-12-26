// Paris + guillotine round (Merlin, Dec 20 2026): movement snap
// root cause, solid buildings slide, Middle-earth horse
// everywhere, Paris day/night, guillotine daylight/prone/basket,
// most-beheadings board led by King Louis the IV.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import {
  SPAWN, parisMove, parisCollide, parisLandmarkSolids,
  parisChunkBuildings, parisStreetChunk, parisChunksAround,
} from '../lib/paris/city.js';
import {
  GUILLOTINE_LEADER, beheadingBoard, mergeBeheadings,
  sanitizeBeheadings,
} from '../lib/guillotine/leaderboard.js';
import { isAccountSyncKey } from '../lib/account-sync.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

function spawnSolids() {
  const solids = parisLandmarkSolids();
  for (const [cx, cz] of parisChunksAround(SPAWN.x, SPAWN.z)) {
    solids.push(...parisChunkBuildings(cx, cz).filter((b) => b.solid));
    solids.push(...parisStreetChunk(cx, cz).filter((b) => b.solid));
  }
  return solids;
}

test('paris walk from spawn never snaps or teleports', () => {
  const solids = spawnSolids();
  let p = { x: SPAWN.x, z: SPAWN.z };
  const fx = -Math.sin(SPAWN.yaw); const fz = -Math.cos(SPAWN.yaw);
  for (let i = 0; i < 900; i++) {
    const n = parisMove(p, { x: fx * 8 / 60, z: fz * 8 / 60 }, 0.4, solids);
    assert.ok(Math.hypot(n.x - p.x, n.z - p.z) <= 8 / 60 + 0.05,
      `frame ${i} jumped`);
    p = n;
  }
  assert.ok(Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z) > 40, 'actually travelled');
});

test('buildings are solid: no pass-through, slide along walls', () => {
  const wall = [{ x: 0, z: 0, w: 20, d: 4, rot: 0, solid: true }];
  // Head-on: stops at the face, never crosses.
  let p = { x: 0, z: -10 };
  for (let i = 0; i < 300; i++) p = parisMove(p, { x: 0, z: 8 / 60 }, 0.4, wall);
  assert.ok(p.z < -2, `stopped at wall face, z=${p.z}`);
  // Diagonal: slides sideways along the wall.
  let q = { x: -6, z: -3 };
  for (let i = 0; i < 120; i++) q = parisMove(q, { x: 6 / 60, z: 6 / 60 }, 0.4, wall);
  assert.ok(q.x > 2, `slid along wall, x=${q.x}`);
  assert.ok(q.z < -2, 'never entered the wall');
  // A huge single delta cannot tunnel through.
  const tunneled = parisMove({ x: 0, z: -10 }, { x: 0, z: 30 }, 0.4, wall);
  assert.ok(tunneled.z < -2, 'no tunneling');
  // Obelisk base solid at Concorde.
  const pushed = parisCollide({ x: 1, z: 1 }, 0.4, parisLandmarkSolids());
  assert.ok(Math.hypot(pushed.x, pushed.z) > 3.5);
});

test('snap root cause fixed: scene effect cannot rebuild on render', () => {
  const page = read('app/paris/page.jsx');
  assert.match(page, /const registerFire = useCallback/);
  const scene = read('components/paris/ParisScene.jsx');
  assert.match(scene, /\}, \[\]\);/);
  assert.doesNotMatch(scene, /\[inputRef, modeRef, combatRef, registerFire/);
});

test('paris day/night: shared law, sky orb, lamps and stars', () => {
  const scene = read('components/paris/ParisScene.jsx');
  assert.match(scene, /dayNightFor/);
  assert.match(scene, /applyDayNightRig/);
  assert.match(scene, /dateMsForSolarTime/);
  assert.match(scene, /lampMat/);
  assert.match(scene, /starMat\.opacity/);
  assert.match(scene, /moonDisc/);
  const page = read('app/paris/page.jsx');
  assert.match(page, /cycleSky/);
  assert.match(page, /skyMode === 'auto' \? 'AUTO'/);
  // GUILLOTINE label fits its orb now.
  assert.match(page, /size=\{72\} href="\/guillotine"/);
});

test('middle-earth horse everywhere a horse can be summoned', () => {
  const fig = read('lib/horse/figure.js');
  assert.match(fig, /\/models\/middle-earth\/horse\.glb/);
  assert.match(fig, /attachMiddleEarthHorse/);
  assert.match(fig, /HORSE_MODEL_YAW_FIX = Math\.PI \/ 2/);
  assert.ok(existsSync(path.join(ROOT, 'public/models/middle-earth/horse.glb')));
  // Every summon surface goes through the shared figure.
  for (const f of [
    'components/paris/ParisScene.jsx', 'components/nyc/NycScene.jsx',
    'app/mega-city/gta-scene.js', 'components/earth2/Earth2World.jsx',
    'components/planet-surface/PlanetSurfaceScene.jsx',
    'components/horse/HorseMount.jsx',
  ]) {
    assert.match(read(f), /buildHorseFigure|HorseFigureR3F/, f);
  }
});

test('guillotine daylight, steel blade, prone face-down, basket', () => {
  const scene = read('app/guillotine/scene.js');
  // Machine construction lives in the shared builder now (Dec 26:
  // the same machine stands behind the Paris spawn).
  const machine = read('lib/guillotine/machine.js');
  assert.doesNotMatch(scene + machine, /0xff44cc|0xff66dd/);
  assert.match(machine, /ruin-steel-plates\.jpg/);
  assert.match(machine, /ruin-weathered-wood\.jpg/);
  assert.match(scene, /HemisphereLight\(0xcfe4ff/);
  assert.match(machine, /HEAD_PRONE = new THREE\.Euler\(Math\.PI \/ 2/);
  assert.match(machine, /basketWall/);
  assert.match(scene, /inBasket/);
  const painters = read('app/guillotine/painters.js');
  assert.match(painters, /#5f9fd8/); // daylight sky
  assert.doesNotMatch(painters, /255,68,204/); // no magenta energy
});

test('most-beheadings board: King Louis the IV leads', () => {
  assert.equal(GUILLOTINE_LEADER.name, 'King Louis the IV');
  const board = beheadingBoard(3);
  assert.equal(board[0].name, 'King Louis the IV');
  assert.equal(board[0].rank, 1);
  assert.equal(board[1].beheadings, 3);
  // Passing the record takes the crown.
  assert.equal(beheadingBoard(2000)[0].you, true);
  assert.equal(mergeBeheadings(5, 9), 9);
  assert.equal(mergeBeheadings(9, 5), 9);
  assert.equal(sanitizeBeheadings(-4), 0);
  assert.equal(isAccountSyncKey('guillotine'), true);
  const page = read('app/guillotine/page.jsx');
  assert.match(page, /recordBeheading\(\)/);
  assert.match(page, /Most beheadings/);
  assert.match(page, /saveAccountSync\('guillotine'/);
});
