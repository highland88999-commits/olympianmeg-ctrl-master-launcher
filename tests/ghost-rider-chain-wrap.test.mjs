// Ghost Rider chain wrap (Dec 4, 2026): Merlin's hot orange brushed
// metal wraps the chain, and the flame texture flows outward around
// it as a transparent shell.
//
// Verifies lib/textures/hot-metal.js with stubbed THREE (no DOM, no
// WebGL): the map comes from the database entry, the material is
// mirrored on both edges, metal + ember, and scrollHotMetal crawls
// the texture while the ember breathes. Plus the catalog entries
// for the chain wrap and the flame's new home.
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath, textureById } from '../lib/textures/catalog.js';
import {
  HOT_METAL_MAP,
  HOT_METAL_METALNESS,
  HOT_METAL_ROUGHNESS,
  HOT_METAL_EMISSIVE,
  HOT_METAL_SCROLL,
  HOT_METAL_BREATHE_SPEED,
  HOT_METAL_BREATHE_AMPLITUDE,
  makeHotMetalMaterial,
  scrollHotMetal,
} from '../lib/textures/hot-metal.js';

const THREE = {
  MirroredRepeatWrapping: 1001,
  MeshStandardMaterial: class {
    constructor(props) {
      Object.assign(this, props);
      this.userData = {};
    }
  },
};

function stubTexture() {
  return {
    wrapS: 0,
    wrapT: 0,
    repeat: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } },
    offset: { x: 0, y: 0 },
  };
}

test('hot-metal map comes from the texture database', () => {
  assert.equal(HOT_METAL_MAP, '/textures/ghost-rider/hot-metal.jpg');
  assert.equal(HOT_METAL_MAP, texturePath('ghost-rider-hot-metal'));
});

test('catalog: the chain wrap is current, the flame has its home', () => {
  const hot = textureById('ghost-rider-hot-metal');
  assert.equal(hot.status, 'current');
  assert.equal(hot.file, '/textures/ghost-rider/hot-metal.jpg');
  assert.equal(hot.width, 1170);
  assert.equal(hot.height, 638);
  assert.equal(hot.bytes, 217299);
  assert.equal(hot.md5, 'e1c4ebf46f7a8893b27fb5fd8c089209');
  const fire = textureById('fire-flames');
  assert.equal(fire.status, 'current', 'the fire lives on the Ghost Rider chain now');
  assert.ok(fire.use.includes('Ghost Rider'), 'the use line names the home');
});

test('hot-metal material: mirrored on both edges, metal, ember glow', () => {
  const tex = stubTexture();
  const mat = makeHotMetalMaterial(THREE, tex, { emissiveIntensity: 0.5 });
  assert.equal(mat.map, tex);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored S — no seam around a link');
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping, 'mirrored T — no seam around a link');
  assert.equal(mat.metalness, HOT_METAL_METALNESS);
  assert.equal(mat.roughness, HOT_METAL_ROUGHNESS);
  assert.equal(mat.emissive, HOT_METAL_EMISSIVE);
  assert.equal(mat.emissiveIntensity, 0.5);
  assert.equal(mat.color, '#ffffff');
});

test('hot-metal material defaults to the chest chain emissive', () => {
  const mat = makeHotMetalMaterial(THREE, stubTexture());
  assert.equal(mat.emissiveIntensity, 0.25);
});

test('scrollHotMetal crawls the texture and breathes the ember', () => {
  const tex = stubTexture();
  const mat = makeHotMetalMaterial(THREE, tex, { emissiveIntensity: 0.5 });
  scrollHotMetal(mat, 1, 0);
  assert.ok(Math.abs(tex.offset.x - HOT_METAL_SCROLL) < 1e-9, `offset crawled to ${tex.offset.x}`);
  assert.ok(Math.abs(mat.emissiveIntensity - 0.5) < 1e-9, 'no breathing at t=0');
  const peak = 0.5 * (1 + HOT_METAL_BREATHE_AMPLITUDE);
  const trough = 0.5 * (1 - HOT_METAL_BREATHE_AMPLITUDE);
  for (let t = 0; t < 10; t += 0.37) {
    scrollHotMetal(mat, 0, t);
    assert.ok(mat.emissiveIntensity <= peak + 1e-9 && mat.emissiveIntensity >= trough - 1e-9,
      `emissive ${mat.emissiveIntensity} stays in [${trough}, ${peak}]`);
  }
  assert.ok(HOT_METAL_BREATHE_SPEED > 0 && HOT_METAL_BREATHE_AMPLITUDE > 0);
});

test('scrollHotMetal wraps offset.x into [0, 1) so the crawl loops forever', () => {
  const tex = stubTexture();
  tex.offset.x = 0.99;
  const mat = makeHotMetalMaterial(THREE, tex);
  scrollHotMetal(mat, 1, 0);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, `offset wrapped to ${tex.offset.x}`);
});
