// tests/texture-ghost-aura.test.mjs
// THE GHOST AURA (Merlin, Dec 5, 2026): the round designed the
// ghost-aura wrap itself — "Let the round try..." — from the Land
// of the Dead's Dust theme: a Dust-pale wisp, pale lavender-white
// veil, faint Dust-rose tendrils rising like breath, grave-pale
// speckles. Procedural (lib/textures/ghost-aura.js): a DataTexture
// over a generated RGBA buffer, no DOM canvas, no image file.
// Run: node --test tests/texture-ghost-aura.test.mjs
//   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  GHOST_AURA_BYTES,
  GHOST_AURA_EMISSIVE,
  GHOST_AURA_EMISSIVE_INTENSITY,
  GHOST_AURA_HEIGHT,
  GHOST_AURA_OPACITY,
  GHOST_AURA_ROSE_DEEP,
  GHOST_AURA_ROSE_LIGHT,
  GHOST_AURA_SCROLL_Y,
  GHOST_AURA_WIDTH,
  makeGhostAuraMaterial,
  makeGhostAuraTexture,
  paintGhostAuraData,
  scrollGhostAura,
} from '../lib/textures/ghost-aura.js';
import { textureById, texturePath } from '../lib/textures/catalog.js';

// A minimal THREE stub: the module takes THREE so node can stub it.
const THREE = {
  RGBAFormat: 1023,
  MirroredRepeatWrapping: 1002,
  SRGBColorSpace: 'srgb',
  DoubleSide: 2,
  DataTexture: class {
    constructor(data, width, height, format) {
      this.data = data;
      this.width = width;
      this.height = height;
      this.format = format;
      this.wrapS = null;
      this.wrapT = null;
      this.colorSpace = null;
      this.needsUpdate = false;
      this.offset = { x: 0, y: 0 };
    }
  },
  MeshStandardMaterial: class {
    constructor(params) { Object.assign(this, params); }
  },
};

function pixel(data, width, x, y) {
  const o = (y * width + x) * 4;
  return [data[o], data[o + 1], data[o + 2], data[o + 3]];
}

function meanAlpha(data, width, y) {
  let sum = 0;
  for (let x = 0; x < width; x += 1) sum += pixel(data, width, x, y)[3];
  return sum / width;
}

describe('the wisp is painted, pale and Dust-rose', () => {
  it('is 128×256 RGBA, deterministic per seed, different per seed', () => {
    assert.equal(GHOST_AURA_WIDTH, 128);
    assert.equal(GHOST_AURA_HEIGHT, 256);
    assert.equal(GHOST_AURA_BYTES, 128 * 256 * 4);
    const a = paintGhostAuraData();
    const b = paintGhostAuraData();
    const c = paintGhostAuraData(128, 256, 8);
    assert.equal(a.length, GHOST_AURA_BYTES);
    assert.deepEqual(a, b, 'the same seed paints the same wisp on every device');
    assert.notDeepEqual(a, c, 'a different seed paints a different wisp');
  });

  it('is a pale lavender-white veil — no dark pixels, no solid pixels', () => {
    const data = paintGhostAuraData();
    for (let o = 0; o < data.length; o += 4) {
      assert.ok(data[o] >= 200 && data[o] <= 246, `r stays pale, got ${data[o]}`);
      assert.ok(data[o + 1] >= 160 && data[o + 1] <= 246, `g stays pale, got ${data[o + 1]}`);
      assert.ok(data[o + 2] >= 192 && data[o + 2] <= 246, `b stays pale, got ${data[o + 2]}`);
      assert.ok(data[o + 3] >= 100 && data[o + 3] <= 235, `alpha stays a veil, got ${data[o + 3]}`);
    }
  });

  it('carries Dust-rose tendrils — some pixel is pulled rose', () => {
    assert.equal(GHOST_AURA_ROSE_LIGHT, '#e8c8d8');
    assert.equal(GHOST_AURA_ROSE_DEEP, '#d9a0c0');
    const data = paintGhostAuraData();
    let rose = 0;
    for (let o = 0; o < data.length; o += 4) {
      if (data[o + 1] < 210) rose += 1; // a tendril pulls green down toward rose
    }
    assert.ok(rose > 100, `tendrils show rose, found ${rose} rose pixels`);
  });

  it('thins toward the top, like breath fading upward', () => {
    const data = paintGhostAuraData();
    const hem = meanAlpha(data, GHOST_AURA_WIDTH, 0);
    const top = meanAlpha(data, GHOST_AURA_WIDTH, GHOST_AURA_HEIGHT - 1);
    assert.ok(top < hem, `top (${top.toFixed(1)}) is thinner than the hem (${hem.toFixed(1)})`);
  });

  it('carries grave-pale speckles', () => {
    const data = paintGhostAuraData();
    let speckles = 0;
    for (let o = 0; o < data.length; o += 4) {
      if (data[o] === 200 && data[o + 1] === 195 && data[o + 2] === 215 && data[o + 3] === 150) speckles += 1;
    }
    assert.ok(speckles > 100, `speckles present, found ${speckles}`);
  });
});

describe('the texture and the material', () => {
  it('builds a mirrored DataTexture, no file', () => {
    const tex = makeGhostAuraTexture(THREE);
    assert.equal(tex.width, 128);
    assert.equal(tex.height, 256);
    assert.equal(tex.format, THREE.RGBAFormat);
    assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored in every edge (the standing wrap rule)');
    assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
    assert.equal(tex.colorSpace, THREE.SRGBColorSpace);
    assert.equal(tex.needsUpdate, true);
  });

  it('builds a pale-lavender emissive veil material', () => {
    const mat = makeGhostAuraMaterial(THREE);
    assert.equal(mat.emissive, GHOST_AURA_EMISSIVE);
    assert.equal(mat.emissive, 0xcfc4e8);
    assert.equal(mat.emissiveIntensity, GHOST_AURA_EMISSIVE_INTENSITY);
    assert.equal(mat.emissiveIntensity, 0.35);
    assert.equal(mat.transparent, true);
    assert.equal(mat.opacity, GHOST_AURA_OPACITY);
    assert.equal(mat.opacity, 0.85);
    assert.equal(mat.side, THREE.DoubleSide);
    assert.ok(mat.map instanceof THREE.DataTexture, 'the material wears the painted wisp');
  });

  it('drifts upward 0.01/s, wrapping into [0, 1); never throws', () => {
    assert.equal(GHOST_AURA_SCROLL_Y, 0.01);
    const tex = makeGhostAuraTexture(THREE);
    tex.offset.y = 0.5;
    scrollGhostAura(tex, 1);
    assert.ok(Math.abs(tex.offset.y - 0.49) < 1e-9);
    tex.offset.y = 0.005;
    scrollGhostAura(tex, 1);
    assert.ok(tex.offset.y >= 0 && tex.offset.y < 1, 'wraps instead of going negative');
    assert.doesNotThrow(() => scrollGhostAura(null, 1));
    assert.doesNotThrow(() => scrollGhostAura({}, 1));
  });
});

describe('the catalog entry', () => {
  it('is entry 19: procedural, current, no file, no md5', () => {
    const entry = textureById('ghost-aura');
    assert.ok(entry, 'ghost-aura is in the database');
    assert.equal(entry.procedural, true);
    assert.equal(entry.file, null);
    assert.equal(entry.md5, null);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 128);
    assert.equal(entry.height, 256);
    assert.equal(entry.bytes, GHOST_AURA_BYTES);
    assert.equal(texturePath('ghost-aura'), null, 'a procedural wrap has no path to load');
  });
});
