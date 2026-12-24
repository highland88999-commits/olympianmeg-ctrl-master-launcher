import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ABYSSAL_WRAPS } from '../app/abyssal-voyage/wraps.js';
import { createGame, stepGame, WORLD } from '../app/abyssal-voyage/engine.js';
import { mergeGeometries } from '../app/abyssal-voyage/coral.js';
import * as THREE from 'three';
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

test('every abyssal wrap exists and is used mirrored', () => {
  for (const [k, url] of Object.entries(ABYSSAL_WRAPS)) {
    assert.ok(existsSync(join(root, 'public', url)), `${k} ${url}`);
  }
  const dive = read('app/abyssal-voyage/dive3d.js');
  const coral = read('app/abyssal-voyage/coral.js');
  const marine = read('app/abyssal-voyage/marine.js');
  assert.match(dive, /MirroredRepeatWrapping/);
  for (const k of ['backdrop','trenchWall','gateRock','gateRim','subHull','subDeck','canopy','pearl','debris','snow','flash']) {
    assert.ok(dive.includes(`ABYSSAL_WRAPS.${k}`), k);
  }
  assert.ok(coral.includes('ABYSSAL_WRAPS.coral') && coral.includes('ABYSSAL_WRAPS.polyp'));
  assert.ok(marine.includes('ABYSSAL_WRAPS.aura'));
  assert.ok(!/MeshStandardMaterial\(\{ color:/.test(dive), 'no bare flat standard materials in dive scene');
});

test('coral merge preserves uv for wraps', () => {
  const g = mergeGeometries([new THREE.CylinderGeometry(1, 1, 2, 6), new THREE.SphereGeometry(1, 6, 5)]);
  assert.ok(g.attributes.uv && g.attributes.uv.count === g.attributes.position.count);
});

test('pearls spawn in the slot and ride gate speed', () => {
  let found = null;
  for (let seed = 1; seed < 40 && !found; seed++) {
    const g = createGame('calm', seed); g.phase = 'playing'; g.nextSpawn = 0;
    stepGame(g, { targetX: null, keyboardAxis: 0 }, 0.016);
    const pearl = g.bits.find((b) => b.kind === 'pearl');
    if (pearl && g.obstacles[0]) found = { g, pearl, gate: g.obstacles[0] };
  }
  assert.ok(found, 'a pearl spawned');
  assert.ok(Math.abs(found.pearl.y - found.gate.gapY) < 30, 'pearl aligned with slot');
  const py = found.pearl.y, gy = found.gate.gapY;
  for (let i = 0; i < 30; i++) stepGame(found.g, { targetX: 0, keyboardAxis: 0 }, 0.016);
  assert.ok(Math.abs((found.pearl.y - py) - (found.gate.gapY - gy)) < 25, 'pearl stays with gate (magnet aside)');
});

test('consecutive gates are reachable', () => {
  const g = createGame('chaos', 99); g.phase = 'playing';
  let last = WORLD.width / 2;
  for (let i = 0; i < 4000; i++) {
    const before = g.obstacles.length;
    stepGame(g, { targetX: g.lastGateCenter, keyboardAxis: 0 }, 1 / 60);
    if (g.obstacles.length > before) {
      const o = g.obstacles[g.obstacles.length - 1];
      assert.ok(Math.abs(o.x + o.w / 2 - last) <= 620, 'gate centre reachable');
      last = o.x + o.w / 2;
    }
    g.hull = 100; g.invuln = 1;
  }
});

test('steering is smooth velocity, keyboard both ways', () => {
  const g = createGame('abyssal', 3); g.phase = 'playing';
  stepGame(g, { targetX: null, keyboardAxis: 1 }, 0.016);
  assert.ok(g.player.vx > 0 && g.player.vx < 620, 'accelerates, no snap');
  g.player.x = WORLD.width / 2; g.player.vx = 300;
  for (let i = 0; i < 30; i++) stepGame(g, { targetX: null, keyboardAxis: -1 }, 0.016);
  assert.ok(g.player.vx < 0, 'reverses');
});

test('fullscreen orbs, info, best, visibility pause; no rectangles', () => {
  const page = read('app/abyssal-voyage/page.jsx');
  assert.match(page, /position: "fixed", inset: 0/);
  assert.match(page, /borderRadius: "50%"/);
  assert.match(page, /visibilitychange/);
  assert.match(page, /abyssal-voyage-best/);
  assert.match(page, /HOW TO DIVE/);
  assert.ok(!page.includes('aspectRatio'), 'boxed play field deleted');
  assert.ok(!page.includes('keyboardAxis = inputRef.current.left ? 1'), 'old axis bug gone');
});
