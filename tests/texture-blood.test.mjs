// Blood wrap (Dec 2, 2026): Merlin's dark red veiny blood/flesh —
// a wrap for blood, "all the same" as the other wraps: mirrored in
// every edge, and the light animates on it so it feels alive. The
// only known use so far is the blood orbs in Earth 2 (the blood sacs).
//
// Verifies lib/textures/blood.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL): the map comes from the database entry, the
// material keeps the sacs' dull red glow with the photo carrying the
// red (colour white), and scrollBlood drifts the texture slowly,
// wrapping into [0, 1).
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath } from '../lib/textures/catalog.js';
import {
  BLOOD_MAP,
  BLOOD_EMISSIVE,
  BLOOD_EMISSIVE_INTENSITY,
  BLOOD_ROUGHNESS,
  BLOOD_SCROLL_X,
  BLOOD_SCROLL_Y,
  makeBloodTexture,
  makeBloodMaterial,
  scrollBlood,
} from '../lib/textures/blood.js';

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

test('blood map comes from the texture database', () => {
  assert.equal(BLOOD_MAP, '/textures/blood/blood.jpg');
  assert.equal(BLOOD_MAP, texturePath('blood-flesh'));
});

test('blood texture: mirrored in every edge', () => {
  const tex = makeBloodTexture(THREE, stubLoader());
  assert.equal(tex.url, BLOOD_MAP);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
});

test('blood material: the photo carries the red, the dull glow stays', () => {
  const mat = makeBloodMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, BLOOD_MAP);
  assert.equal(mat.color, 0xffffff, 'no tint — the veins are the red');
  assert.equal(mat.emissive, BLOOD_EMISSIVE);
  assert.equal(mat.emissive, 0x8a0a0a);
  assert.equal(mat.emissiveIntensity, BLOOD_EMISSIVE_INTENSITY);
  assert.equal(mat.roughness, BLOOD_ROUGHNESS);
});

test('scrollBlood drifts slowly, wrapping into [0, 1)', () => {
  const tex = makeBloodTexture(THREE, stubLoader());
  tex.offset.x = 0.5;
  tex.offset.y = 0.5;
  scrollBlood(tex, 1);
  assert.ok(Math.abs(tex.offset.x - (0.5 + BLOOD_SCROLL_X)) < 1e-9);
  assert.ok(Math.abs(tex.offset.y - (0.5 + BLOOD_SCROLL_Y)) < 1e-9);
  assert.ok(BLOOD_SCROLL_X > 0 && BLOOD_SCROLL_Y > 0, 'diagonal drift');
  assert.ok(BLOOD_SCROLL_X < 0.05 && BLOOD_SCROLL_Y < 0.05, 'slow — the light moves, it does not race');
  tex.offset.x = 0.99;
  scrollBlood(tex, 1);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'x wraps');
});

test('scrollBlood tolerates a missing texture', () => {
  assert.doesNotThrow(() => scrollBlood(null, 1));
  assert.doesNotThrow(() => scrollBlood({}, 1));
});
