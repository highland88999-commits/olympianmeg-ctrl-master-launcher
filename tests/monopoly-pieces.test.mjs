// tests/monopoly-pieces.test.mjs — token definitions + hop-path helpers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYER_TOKENS, tokenForPlayer, forwardDistance, hopPath, isDiceWalk, TOKEN_HOP_MS,
} from '../lib/monopoly/pieces.js';
import { TOKEN_COLORS } from '../lib/monopoly/engine.js';

test('pieces: one distinct token per player, colours match the engine order', () => {
  assert.equal(PLAYER_TOKENS.length, 4);
  assert.deepEqual(PLAYER_TOKENS.map((t) => t.color), TOKEN_COLORS);
  assert.equal(new Set(PLAYER_TOKENS.map((t) => t.key)).size, 4);
  assert.equal(new Set(PLAYER_TOKENS.map((t) => t.label)).size, 4);
  for (const t of PLAYER_TOKENS) assert.ok(t.label.length > 0, `${t.key} has no label`);
});

test('pieces: tokenForPlayer wraps past the fourth player', () => {
  assert.equal(tokenForPlayer(0).key, 'tophat');
  assert.equal(tokenForPlayer(1).key, 'car');
  assert.equal(tokenForPlayer(2).key, 'dog');
  assert.equal(tokenForPlayer(3).key, 'thimble');
  assert.equal(tokenForPlayer(4).key, 'tophat');
});

test('pieces: forwardDistance walks the board path, wrapping past Go', () => {
  assert.equal(forwardDistance(0, 7), 7);
  assert.equal(forwardDistance(38, 2), 4);
  assert.equal(forwardDistance(39, 0), 1);
  assert.equal(forwardDistance(10, 10), 0);
  assert.equal(forwardDistance(0, 39), 39);
});

test('pieces: hopPath steps one tile at a time along the path', () => {
  assert.deepEqual(hopPath(0, 2), [1, 2]);
  assert.deepEqual(hopPath(38, 4), [39, 0, 1, 2]);
  assert.deepEqual(hopPath(39, 1), [0]);
  assert.deepEqual(hopPath(5, 0), []);
  assert.equal(hopPath(0, 12).length, 12);
});

test('pieces: isDiceWalk accepts only an exact dice walk, teleports snap', () => {
  assert.equal(isDiceWalk(0, 7, 7), true);
  assert.equal(isDiceWalk(38, 2, 4), true);
  assert.equal(isDiceWalk(0, 7, 6), false);
  assert.equal(isDiceWalk(0, 7, 8), false);
  // Jail teleport: 28 -> 10 is 22 forward, never a dice walk.
  assert.equal(isDiceWalk(28, 10, 8), false);
  assert.equal(isDiceWalk(28, 10, 22), false);
  // Back-3 card: 37 forward is not a dice walk either.
  assert.equal(isDiceWalk(5, 2, 3), false);
  // Dice totals outside 2..12 are never a walk.
  assert.equal(isDiceWalk(0, 1, 1), false);
  assert.equal(isDiceWalk(0, 0, 12), false);
  assert.equal(isDiceWalk(0, 12, 12), true);
});

test('pieces: hop cadence is 180 ms', () => {
  assert.equal(TOKEN_HOP_MS, 180);
});
