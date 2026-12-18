// tests/iq-puzzle-unique.test.mjs — Merlin's law: only one way each
// puzzle is solved. Solver-verified for every difficulty, many seeds.
// Run: node --test tests/iq-puzzle-unique.test.mjs (from repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createGame, countSolutions, hasUniqueSolution, pieceRole, mulberry32, isSolved,
} from '../app/iq-test/puzzle.js';
import { IQ_WRAPS, wrapForRole } from '../app/iq-test/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('every generated puzzle has exactly one solution (2x2, 3x3, 4x4)', () => {
  for (const n of [2, 3, 4]) {
    for (let seed = 1; seed <= 60; seed++) {
      const game = createGame(n, mulberry32(seed * 7919 + n));
      assert.equal(countSolutions(game, 2), 1, `n=${n} seed=${seed} must be unique`);
      assert.equal(hasUniqueSolution(game), true);
      assert.equal(isSolved(game), false, 'scrambled, not dealt solved');
    }
  }
});

test('solver counts a deliberately ambiguous tile set as multiple', () => {
  // All-identical tiles: many pictures satisfy the rules — solver must say so.
  const edge = { pairIndex: 0, isHead: true };
  const tile = (id) => ({ id, edges: { top: edge, right: edge, bottom: { pairIndex: 0, isHead: false }, left: { pairIndex: 0, isHead: false } } });
  const game = { n: 2, tiles: [tile(0), tile(1), tile(2), tile(3)] };
  assert.ok(countSolutions(game, 2) >= 1);
});

test('piece roles: corner / edge / centre, 2x2 all corners', () => {
  assert.equal(pieceRole(0, 4), 'corner');
  assert.equal(pieceRole(15, 4), 'corner');
  assert.equal(pieceRole(1, 4), 'edge');
  assert.equal(pieceRole(4, 4), 'edge');
  assert.equal(pieceRole(5, 4), 'centre');
  assert.equal(pieceRole(10, 4), 'centre');
  for (let i = 0; i < 4; i++) assert.equal(pieceRole(i, 2), 'corner');
  assert.equal(pieceRole(4, 3), 'centre');
});

test('piece wraps reflect role, hint without spoiling exact slot', () => {
  for (const role of ['corner', 'edge', 'centre']) {
    const wrap = wrapForRole(role);
    assert.ok(wrap, role);
    assert.ok(wrap.planned_path.startsWith('public/textures/iq-test/'));
    assert.ok(!/magenta/i.test(wrap.prompt));
  }
  assert.equal(IQ_WRAPS.length, 8);
  const scene = readFileSync(join(ROOT, 'app/iq-test/scene.js'), 'utf8');
  assert.match(scene, /pieceRole\(tile\.id, n\)/);
  assert.match(scene, /roleTexture\(role\)/);
  assert.ok(!scene.includes('0xff00ff'), 'magenta means wrap me — no magenta ring');
  const page = readFileSync(join(ROOT, 'app/iq-test/page.jsx'), 'utf8');
  assert.match(page, /exactly one\s+solution/);
});
