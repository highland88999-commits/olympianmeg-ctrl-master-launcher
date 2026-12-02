// Acid wrap (Dec 2, 2026): Merlin's bubbling green acid with amber
// patches — a wrap for acid wherever it exists ("where applicable"),
// same standing treatment as the rest: mirrored in every edge, and
// the light animates on it so it feels alive. Hollow Earth wears it
// on the acid rivers + ooze pools.
//
// Verifies lib/textures/acid.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL): the map comes from the database entry, the
// material carries the photo's green + amber (colour white), and
// scrollAcid drifts the texture slowly, wrapping into [0, 1).
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath } from '../lib/textures/catalog.js';
import {
  ACID_MAP,
  ACID_ROUGHNESS,
  ACID_SCROLL_X,
  ACID_SCROLL_Y,
  makeAcidTexture,
  makeAcidMaterial,
  scrollAcid,
} from '../lib/textures/acid.js';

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

test('acid map comes from the texture database', () => {
  assert.equal(ACID_MAP, '/textures/acid/acid.jpg');
  assert.equal(ACID_MAP, texturePath('acid-bubbling'));
});

test('acid texture: mirrored in every edge, repeat as asked', () => {
  const tex = makeAcidTexture(THREE, stubLoader());
  assert.equal(tex.url, ACID_MAP);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [1, 1]);
});

test('acid material: the photo carries the green + amber', () => {
  const mat = makeAcidMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, ACID_MAP);
  assert.equal(mat.color, 0xffffff, 'no tint — the bubbles are the green');
  assert.equal(mat.roughness, ACID_ROUGHNESS);
});

test('scrollAcid drifts slowly, wrapping into [0, 1)', () => {
  const tex = makeAcidTexture(THREE, stubLoader());
  tex.offset.x = 0.5;
  tex.offset.y = 0.5;
  scrollAcid(tex, 1);
  assert.ok(Math.abs(tex.offset.x - (0.5 + ACID_SCROLL_X)) < 1e-9);
  assert.ok(Math.abs(tex.offset.y - (0.5 + ACID_SCROLL_Y)) < 1e-9);
  assert.ok(ACID_SCROLL_X > 0 && ACID_SCROLL_Y > 0, 'diagonal drift');
  assert.ok(ACID_SCROLL_X < 0.05 && ACID_SCROLL_Y < 0.05, 'slow — a shimmer, not a current');
  tex.offset.x = 0.995;
  scrollAcid(tex, 1);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'x wraps');
});

test('scrollAcid tolerates a missing texture', () => {
  assert.doesNotThrow(() => scrollAcid(null, 1));
  assert.doesNotThrow(() => scrollAcid({}, 1));
});
