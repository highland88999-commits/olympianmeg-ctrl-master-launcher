/*
 * UNDULATUS wraps + lightning damage + furthest-distance board tests.
 * Merlin Dec 23 2026: "Give this a wrap job, lightning deals damage.
 * Too much damage user blows up, leaderboard for furthest distance
 * and give the elements of it a wrap too."
 * Run: node --test tests/undulatus-wraps-damage.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const mem = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
  },
};

const { createGame, startRun, updateGame, recordDistance, loadDistanceBoard, TUNE } =
  await import('../app/undulatus/game.js');
const { UNDULATUS_WRAPS } = await import('../app/undulatus/wraps.js');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function freshRun() {
  mem.clear();
  const s = startRun(createGame(800, 600), 0);
  s.nextWireAt = 1e9;
  s.nextThermalAt = 1e9;
  s.nextStormAt = 1e9;
  return s;
}
const idle = { pointerY: null, keyDir: 0 };

test('every wrap file exists in public/', () => {
  for (const [key, file] of Object.entries(UNDULATUS_WRAPS)) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', file)), `${key}: ${file}`);
  }
  assert.ok(Object.keys(UNDULATUS_WRAPS).length >= 18, 'all elements wrapped');
});

test('render wraps every element, mirrored every edge', () => {
  const render = read('app/undulatus/render.js');
  assert.match(render, /scale\(-1, 1\)/, 'mirrored tile horizontally');
  assert.match(render, /scale\(1, -1\)/, 'mirrored tile vertically');
  for (const key of [
    'sky', 'stormSky', 'farCloud', 'cloudSea', 'ripple', 'crest', 'wire',
    'pole', 'thermal', 'trees', 'rain', 'boltWarn', 'bolt', 'swimmer',
    'fin', 'particleGold', 'particleZap', 'particleThread',
    'particleTrail', 'particleBlast',
  ]) {
    assert.ok(render.includes(`'${key}'`), `render uses wrap ${key}`);
  }
});

test('a direct lightning strike deals bolt damage', () => {
  const s = freshRun();
  s.bolts.push({ y: s.py, timer: 0.001, struck: false, missed: false, flash: 0 });
  updateGame(s, idle, 1 / 60);
  assert.equal(s.health, TUNE.maxHealth - TUNE.boltDamage);
  assert.equal(s.phase, 'playing');
  assert.ok(s.events.some((e) => e.type === 'damage' && e.data.kind === 'bolt'));
});

test('too much lightning damage blows the swimmer up', () => {
  const s = freshRun();
  for (let i = 0; i < 3 && s.phase === 'playing'; i++) {
    s.bolts.push({ y: s.py, timer: 0.001, struck: false, missed: false, flash: 0 });
    updateGame(s, idle, 1 / 60);
    s.events.length = 0;
  }
  assert.equal(s.health, 0);
  assert.equal(s.blownUp, true);
  assert.equal(s.phase, 'over');
  assert.equal(s.overReason, 'lightning');
  const board = loadDistanceBoard();
  assert.equal(board.length, 1);
  assert.equal(board[0].cause, 'lightning');
  assert.equal(board[0].distance, Math.floor(s.distanceM));
});

test('clipping a wire deals wire damage, threading does not', () => {
  const s = freshRun();
  s.wires.push({ id: 0, wx: s.worldX, gapTop: 0, gapBottom: 40, passed: false, zapped: false });
  s.py = 300;
  updateGame(s, idle, 1 / 60);
  assert.equal(s.health, TUNE.maxHealth - TUNE.wireDamage);

  const s2 = freshRun();
  s2.wires.push({ id: 0, wx: s2.worldX, gapTop: 100, gapBottom: 500, passed: false, zapped: false });
  s2.py = 300;
  updateGame(s2, idle, 1 / 60);
  assert.equal(s2.health, TUNE.maxHealth);
  assert.equal(s2.combo, 1);
});

test('golden thermal mends health, capped at max', () => {
  const s = freshRun();
  s.health = 50;
  s.thermals.push({ wx: s.worldX, w: 120 });
  updateGame(s, idle, 1 / 60);
  assert.equal(s.health, 50 + TUNE.thermalHeal);
  const s2 = freshRun();
  s2.health = TUNE.maxHealth - 2;
  s2.thermals.push({ wx: s2.worldX, w: 120 });
  updateGame(s2, idle, 1 / 60);
  assert.equal(s2.health, TUNE.maxHealth);
});

test('distance is honest metres from world scroll', () => {
  const s = freshRun();
  for (let i = 0; i < 120; i++) updateGame(s, idle, 1 / 60);
  assert.ok(s.distanceM > 0);
  assert.ok(Math.abs(s.distanceM - s.worldX / TUNE.pxPerMetre) < 0.001);
});

test('furthest-distance board sorts, trims to 10, reports rank', () => {
  mem.clear();
  let rank = 0;
  for (let d = 100; d <= 1200; d += 100) {
    rank = recordDistance({ distance: d, score: d, cause: 'trees' }).rank;
  }
  const board = loadDistanceBoard();
  assert.equal(board.length, 10);
  assert.equal(board[0].distance, 1200);
  assert.equal(board[9].distance, 300);
  assert.equal(rank, 1);
  const low = recordDistance({ distance: 50, score: 1, cause: 'lightning' });
  assert.equal(low.rank, 0, 'below the board earns no rank');
});

test('page shows health, distance and the leaderboard', () => {
  const page = read('app/undulatus/page.jsx');
  assert.match(page, /DistanceBoard/);
  assert.match(page, /Furthest distance/);
  assert.match(page, /Blown up by lightning/);
  assert.match(page, /one strike blows you up/);
  assert.match(page, /UNDULATUS_WRAPS\.panel/, 'panels wear the wrap');
});
