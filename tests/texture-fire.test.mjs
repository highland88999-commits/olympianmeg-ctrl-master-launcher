// Fire wrap (Dec 2, 2026): Merlin's orange wavy flames — a
// semi-transparent wrap for fire elements, home TBD. The light inside
// it moves VERTICALLY, rising/flickering upward like real flames.
//
// Verifies lib/textures/fire.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL): the map comes from the database entry, the
// material is additive + semi-transparent, and scrollFire moves the
// flames UP (offset.y falls) while the opacity breathes.
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath } from '../lib/textures/catalog.js';
import {
  FIRE_MAP,
  FIRE_OPACITY,
  FIRE_REPEAT_X,
  FIRE_REPEAT_Y,
  FIRE_SCROLL_UP,
  FIRE_FLICKER_SPEED,
  FIRE_FLICKER_AMPLITUDE,
  makeFireMaterial,
  scrollFire,
} from '../lib/textures/fire.js';

const THREE = {
  MirroredRepeatWrapping: 1001,
  AdditiveBlending: 2,
  DoubleSide: 2,
  MeshBasicMaterial: class {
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

test('fire map comes from the texture database', () => {
  assert.equal(FIRE_MAP, '/textures/fire/fire.jpg');
  assert.equal(FIRE_MAP, texturePath('fire-flames'));
});

test('fire material: mirrored banner, additive, semi-transparent', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, FIRE_MAP);
  assert.equal(mat.map.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(mat.map.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([mat.map.repeat.x, mat.map.repeat.y], [FIRE_REPEAT_X, FIRE_REPEAT_Y]);
  assert.equal(mat.transparent, true);
  assert.equal(mat.opacity, FIRE_OPACITY);
  assert.ok(FIRE_OPACITY > 0 && FIRE_OPACITY < 1, 'semi-transparent, not washed out');
  assert.equal(mat.blending, THREE.AdditiveBlending, 'fire is light: never darkens behind it');
  assert.equal(mat.depthWrite, false);
  assert.equal(mat.side, THREE.DoubleSide);
});

test('scrollFire moves the flames UP: offset.y falls with time', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  mat.map.offset.y = 0.5;
  scrollFire(mat, 1, 0);
  assert.ok(Math.abs(mat.map.offset.y - (0.5 - FIRE_SCROLL_UP)) < 1e-9,
    `offset fell to ${mat.map.offset.y}`);
  scrollFire(mat, 1, 0);
  assert.ok(Math.abs(mat.map.offset.y - (0.5 - 2 * FIRE_SCROLL_UP)) < 1e-9);
});

test('scrollFire wraps offset.y into [0, 1) so the rise loops forever', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  mat.map.offset.y = 0.05;
  scrollFire(mat, 1, 0);
  assert.ok(mat.map.offset.y >= 0 && mat.map.offset.y < 1,
    `offset wrapped to ${mat.map.offset.y}`);
});

test('scrollFire flickers the opacity around the base, never outside its band', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  scrollFire(mat, 0, 0);
  assert.ok(Math.abs(mat.opacity - FIRE_OPACITY) < 1e-9, 'no flicker at t=0');
  const peak = FIRE_OPACITY * (1 + FIRE_FLICKER_AMPLITUDE);
  const trough = FIRE_OPACITY * (1 - FIRE_FLICKER_AMPLITUDE);
  for (let t = 0; t < 10; t += 0.37) {
    scrollFire(mat, 0, t);
    assert.ok(mat.opacity <= peak + 1e-9 && mat.opacity >= trough - 1e-9,
      `opacity ${mat.opacity} stays in [${trough}, ${peak}]`);
  }
  assert.ok(FIRE_FLICKER_SPEED > 0 && FIRE_FLICKER_AMPLITUDE > 0);
});
