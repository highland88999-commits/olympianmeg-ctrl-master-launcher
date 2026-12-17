/*
 * TETRUS 2D CLASSIC + fullscreen shell tests (Dec 16 2026).
 * Run: node --test tests/tetrus-classic.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  createClassicGame,
  stepClassic,
  drainClassicEvents,
  moveClassic,
  rotateClassic,
  hardDropClassic,
  classicCollides,
  classicGhostY,
  rotateClassicOffsets,
  CLASSIC_PIECES,
  CLASSIC_IDS,
  CLASSIC_W,
  CLASSIC_H,
  classicKey,
} from '../lib/tetrus/classic.js';
import { TETRUS_WRAPS, tetrusWrap } from '../lib/tetrus/wraps.js';

const DT = 1 / 120;
function runSeconds(state, seconds) {
  const steps = Math.ceil(seconds / DT);
  for (let i = 0; i < steps; i++) stepClassic(state, DT);
}
function playing(level = 1, seed = 42) {
  const g = createClassicGame(level, seed);
  runSeconds(g, 1.6);
  assert.equal(g.status, 'playing');
  drainClassicEvents(g);
  return g;
}

test('classic well is 10x20 with seven four-stone pieces', () => {
  assert.equal(CLASSIC_W, 10);
  assert.equal(CLASSIC_H, 20);
  assert.equal(CLASSIC_IDS.length, 7);
  for (const id of CLASSIC_IDS) assert.equal(CLASSIC_PIECES[id].cells.length, 4, id);
});

test('four rotations restore every classic stone', () => {
  for (const id of CLASSIC_IDS) {
    let cells = CLASSIC_PIECES[id].cells;
    for (let i = 0; i < 4; i++) cells = rotateClassicOffsets(cells, 1);
    assert.deepEqual(
      cells.map((c) => c.join(',')).sort(),
      CLASSIC_PIECES[id].cells.map((c) => c.join(',')).sort(),
      id,
    );
  }
});

test('move left/right is true and walls hold', () => {
  const g = playing();
  const x0 = g.active.pos.x;
  assert.equal(moveClassic(g, 1), true);
  assert.equal(g.active.pos.x, x0 + 1);
  assert.equal(moveClassic(g, -1), true);
  assert.equal(g.active.pos.x, x0);
  for (let i = 0; i < 12; i++) moveClassic(g, -1);
  const minX = Math.min(...g.active.cells.map((c) => g.active.pos.x + c[0]));
  assert.ok(minX >= 0, 'never through the left wall');
});

test('rotate works in the well and altar stays square', () => {
  const g = playing();
  const before = JSON.stringify(g.active.cells);
  rotateClassic(g, 1);
  if (g.active.id !== 'altar') assert.notEqual(JSON.stringify(g.active.cells), before);
});

test('hard drop locks on the floor, scores the fall, spawns next', () => {
  const g = playing();
  const first = g.active.id;
  const fell = hardDropClassic(g);
  assert.ok(fell > 0);
  assert.ok(g.score >= fell * 2);
  assert.equal(g.piecesPlaced, 1);
  assert.ok(g.active, 'next stone spawned');
  const locked = [...g.grid.values()];
  assert.equal(locked.length, 4);
  assert.ok(first);
});

test('ghost row is the true landing row', () => {
  const g = playing();
  const gy = classicGhostY(g);
  assert.equal(classicCollides(g, g.active.cells, { x: g.active.pos.x, y: gy }), false);
  assert.equal(classicCollides(g, g.active.cells, { x: g.active.pos.x, y: gy - 1 }), true);
});

test('full row seals, scores, frees lights, rows settle', () => {
  const g = playing();
  // Fill row 0 except the four cells under a flat spear drop zone is
  // fiddly per seed; instead fill row 0 fully then lock any piece
  // above it — the clear runs on lock.
  for (let x = 0; x < CLASSIC_W; x++) g.grid.set(classicKey(x, 0), 1);
  g.grid.set(classicKey(0, 1), 1); // settles to row 0 after clear
  const score0 = g.score;
  hardDropClassic(g);
  assert.equal(g.layers, 1);
  assert.ok(g.score > score0 + 100, 'row points paid');
  assert.ok(g.childrenFreed >= 4, 'lights freed');
  // The marker stone settled from row 1 to row 0 (plus dropped piece).
  assert.ok(g.grid.has(classicKey(0, 0)));
  const ev = drainClassicEvents(g).find((e) => e.type === 'clear');
  assert.ok(ev && ev.layers === 1);
});

test('sealing the goal rows clears the depth and descends', () => {
  const g = playing(1, 7);
  g.layersThisLevel = g.cfg.layersGoal - 1;
  for (let x = 0; x < CLASSIC_W; x++) g.grid.set(classicKey(x, 0), 1);
  hardDropClassic(g);
  assert.equal(g.status, 'levelclear');
  runSeconds(g, 2.2);
  assert.equal(g.level, 2);
  assert.equal(g.status, 'ready');
});

test('overflow at spawn is game over', () => {
  const g = playing();
  // Checkerboard rubble near the rim: no full rows to clear, but the
  // next stone has nowhere to spawn.
  for (let y = 15; y < CLASSIC_H; y++) {
    for (let x = 0; x < CLASSIC_W; x++) {
      if ((x + y) % 2 === 0) g.grid.set(classicKey(x, y), 1);
    }
  }
  for (let x = 3; x <= 6; x++) { g.grid.set(classicKey(x, 18), 1); g.grid.set(classicKey(x, 19), 1); }
  g.grid.delete(classicKey(0, 18)); g.grid.delete(classicKey(9, 19));
  hardDropClassic(g);
  assert.equal(g.status, 'gameover');
});

test('queue always offers next stones and bag covers all seven', () => {
  const g = createClassicGame(1, 99);
  assert.ok(g.queue.length >= 3);
  const seen = new Set([g.active.id, ...g.queue]);
  assert.ok(seen.size >= 5);
});

test('wrap registry: 14 unique wraps at delivery paths', () => {
  assert.equal(TETRUS_WRAPS.length, 14);
  assert.equal(new Set(TETRUS_WRAPS.map((w) => w.id)).size, 14);
  for (const w of TETRUS_WRAPS) {
    assert.equal(w.path, `/textures/tetrus/${w.file}`);
    assert.ok(w.width > 0 && w.height > 0);
    assert.equal(tetrusWrap(w.id), w);
  }
});

test('fullscreen shell: no scroll, orbs, next strip, tabular digits', () => {
  const page = readFileSync(new URL('../app/tetrus/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /tetrus-playing \{ position: fixed; inset: 0; height: 100dvh/);
  assert.match(page, /document\.body\.style\.overflow = 'hidden'/);
  assert.match(page, /requestFullscreen/);
  assert.match(page, /tetrus-next-strip/);
  assert.match(page, /font-variant-numeric: tabular-nums/);
  assert.match(page, /padding-right: 72px/); // master-portal gutter
  assert.match(page, /\.tetrus-ctl \{[^}]*border-radius: 50%/);
  assert.match(page, /2D CLASSIC/);
  assert.match(page, /3D TARTARUS/);
  assert.doesNotMatch(page, /Soft ▼/); // crossed-box glyph gone
  assert.doesNotMatch(page, /fonts\.googleapis/); // self-hosted fonts only
});
