// Ocean wrap (Dec 2, 2026): Merlin's blue rippling water — a wrap
// for oceans, everywhere (standing rule, repo-wide). The light
// shimmers across the ripples: the texture drifts diagonally, slow.
//
// Verifies lib/textures/ocean.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL): the map comes from the database entry, the
// material is a translucent standard water surface with the photo's
// own blue (colour white), and scrollOcean drifts the texture
// diagonally, wrapping into [0, 1).
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath } from '../lib/textures/catalog.js';
import {
  OCEAN_MAP,
  OCEAN_OPACITY,
  OCEAN_ROUGHNESS,
  OCEAN_REPEAT,
  OCEAN_RING_REPEAT,
  OCEAN_SCROLL_X,
  OCEAN_SCROLL_Y,
  makeOceanTexture,
  makeOceanMaterial,
  scrollOcean,
} from '../lib/textures/ocean.js';

const THREE = {
  MirroredRepeatWrapping: 1001,
  MeshStandardMaterial: class {
    constructor(props) {
      Object.assign(this, props);
    }
  },
};

function stubLoader() {
  return {
    load(url) {
      return {
        url,
        wrapS: 0,
        wrapT: 0,
        repeat: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } },
        offset: { x: 0, y: 0 },
      };
    },
  };
}

test('ocean map comes from the texture database', () => {
  assert.equal(OCEAN_MAP, '/textures/ocean/ocean.jpg');
  assert.equal(OCEAN_MAP, texturePath('ocean-water'));
});

test('ocean texture: mirrored in every edge, repeat as asked', () => {
  const tex = makeOceanTexture(THREE, stubLoader(), OCEAN_REPEAT);
  assert.equal(tex.url, OCEAN_MAP);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [OCEAN_REPEAT, OCEAN_REPEAT]);
  const ring = makeOceanTexture(THREE, stubLoader(), OCEAN_RING_REPEAT);
  assert.deepEqual([ring.repeat.x, ring.repeat.y], [OCEAN_RING_REPEAT, OCEAN_RING_REPEAT]);
  assert.ok(OCEAN_RING_REPEAT > OCEAN_REPEAT, 'ring repeats more — same tile scale over its wider span');
});

test('ocean material: translucent water, the photo carries the blue', () => {
  const mat = makeOceanMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, OCEAN_MAP);
  assert.equal(mat.color, 0xffffff, 'no tint — the photo is the blue');
  assert.equal(mat.transparent, true);
  assert.equal(mat.opacity, OCEAN_OPACITY);
  assert.ok(OCEAN_OPACITY > 0 && OCEAN_OPACITY < 1, 'swimmers read beneath it');
  assert.equal(mat.roughness, OCEAN_ROUGHNESS);
  assert.ok(OCEAN_ROUGHNESS < 0.2, 'low roughness keeps the sun glint');
  assert.equal(mat.depthWrite, false);
});

test('scrollOcean drifts diagonally, slow, wrapping into [0, 1)', () => {
  const tex = makeOceanTexture(THREE, stubLoader());
  tex.offset.x = 0.5;
  tex.offset.y = 0.5;
  scrollOcean(tex, 1);
  assert.ok(Math.abs(tex.offset.x - (0.5 + OCEAN_SCROLL_X)) < 1e-9, 'x drifts');
  assert.ok(Math.abs(tex.offset.y - (0.5 + OCEAN_SCROLL_Y)) < 1e-9, 'y drifts');
  assert.ok(OCEAN_SCROLL_X > 0 && OCEAN_SCROLL_Y > 0, 'diagonal, not straight');
  assert.ok(OCEAN_SCROLL_X < 0.05 && OCEAN_SCROLL_Y < 0.05, 'slow — a shimmer, not a current');
  tex.offset.x = 0.995;
  scrollOcean(tex, 1);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'x wraps');
});

test('scrollOcean tolerates a missing texture', () => {
  assert.doesNotThrow(() => scrollOcean(null, 1));
  assert.doesNotThrow(() => scrollOcean({}, 1));
});
