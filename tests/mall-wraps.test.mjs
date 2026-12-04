// Tests for lib/mall/wraps.js — the Hermes Mall's texture wraps (Merlin, Dec 3).
//
// Verifies the wall cycle (four dark rocks), the mirrored loader,
// and the living-light drift. THREE and the loader are stubbed —
// the module takes both, so node tests can prove the wrap without
// a GL context.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MALL_WALL_TEXTURE_IDS,
  wallTextureId,
  wallTexturePath,
  mallWallTexture,
  scrollTexture,
  MALL_WALL_TEXTURE_REPEAT,
  MALL_WALL_DRIFT,
  MALL_SKY_DRIFT,
} from '../lib/mall/wraps.js';
import { MALL_WALL_TEXTURE_COUNT } from '../lib/mall/layout.js';
import { texturePath } from '../lib/textures/catalog.js';

// A minimal THREE stub: just the wrapping constants.
const THREE = {
  MirroredRepeatWrapping: 1008,
  RepeatWrapping: 1000,
};

function stubTexture() {
  return {
    wrapS: null,
    wrapT: null,
    repeat: { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } },
    offset: { x: 0, y: 0 },
    userData: {},
  };
}

test('the wall cycle is the four dark rocks, and it agrees with the layout count', () => {
  assert.deepEqual(MALL_WALL_TEXTURE_IDS, [
    'rock-obsidian',
    'rock-granite',
    'rock-grey-green',
    'fortress-mountain-blue-rock',
  ]);
  assert.equal(MALL_WALL_TEXTURE_IDS.length, MALL_WALL_TEXTURE_COUNT, 'cycle length matches the layout count');
  // Every id resolves to a real catalog path.
  for (const id of MALL_WALL_TEXTURE_IDS) {
    assert.ok(texturePath(id).startsWith('/textures/'), `${id} resolves`);
  }
});

test('wallTextureId: the cycle wraps, defensively', () => {
  assert.equal(wallTextureId(0), 'rock-obsidian');
  assert.equal(wallTextureId(3), 'fortress-mountain-blue-rock');
  assert.equal(wallTextureId(4), 'rock-obsidian', 'the cycle wraps at 4');
  assert.equal(wallTextureId(-1), 'fortress-mountain-blue-rock', 'negative wraps too');
});

test('wallTexturePath: resolves through the catalog, never a bare string', () => {
  assert.equal(wallTexturePath(0), texturePath('rock-obsidian'));
  assert.equal(wallTexturePath(1), texturePath('rock-granite'));
});

test('mallWallTexture: mirrored on both edges, tiled by the repeat', () => {
  let loadedUrl = null;
  const loader = { load: (url) => { loadedUrl = url; return stubTexture(); } };
  const tex = mallWallTexture(THREE, loader, '/textures/rock/granite.jpg');
  assert.equal(loadedUrl, '/textures/rock/granite.jpg', 'loads the given url');
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored in S');
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping, 'mirrored in T');
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [MALL_WALL_TEXTURE_REPEAT.x, MALL_WALL_TEXTURE_REPEAT.y], 'tiled by the repeat');
  // A custom repeat is honoured.
  const tex2 = mallWallTexture(THREE, loader, '/textures/rock/granite.jpg', { x: 3, y: 2 });
  assert.deepEqual([tex2.repeat.x, tex2.repeat.y], [3, 2]);
});

test('scrollTexture: the living light drifts and wraps mod 1', () => {
  const tex = stubTexture();
  scrollTexture(tex, 10, MALL_WALL_DRIFT);
  assert.ok(Math.abs(tex.offset.x - 0.08) < 1e-9, 'drifts x by rate * dt');
  assert.ok(Math.abs(tex.offset.y - 0.05) < 1e-9, 'drifts y by rate * dt');
  // A long drift wraps instead of growing.
  scrollTexture(tex, 1000, MALL_WALL_DRIFT);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'offset stays in [0, 1)');
  assert.ok(tex.offset.y >= 0 && tex.offset.y < 1, 'offset stays in [0, 1)');
  // The sky drifts slower than the walls.
  assert.ok(MALL_SKY_DRIFT.x < MALL_WALL_DRIFT.x, 'sky drift is slower than wall drift');
});
