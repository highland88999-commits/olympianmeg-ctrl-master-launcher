// Fortress blue-light wrap (Dec 2, 2026): Merlin's third image — deep
// blue with bright cyan vertical streaks — wraps the beacon (the tall
// cyan pillar + its inner core), mirrored, stacked in two layers,
// semi-transparent like the crystals, scrolling downwards like power
// from the sky.
//
// Verifies lib/fortress/blue-light.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL), and that the texture asset is in the tree,
// non-empty, and byte-identical to the file Merlin sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BLUE_LIGHT_IMAGE } from '../lib/fortress/frost-textures.js';
import {
  BLUE_LIGHT_MAP,
  BLUE_LIGHT_OPACITY_OUTER,
  BLUE_LIGHT_OPACITY_INNER,
  BLUE_LIGHT_REPEAT_X_OUTER,
  BLUE_LIGHT_REPEAT_X_INNER,
  BLUE_LIGHT_REPEAT_Y,
  BLUE_LIGHT_SCROLL_OUTER,
  BLUE_LIGHT_SCROLL_INNER,
  makeBlueLightMaterial,
  scrollBlueLight,
} from '../lib/fortress/blue-light.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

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
  const loads = [];
  return {
    loads,
    load(url) {
      const tex = {
        url,
        wrapS: 0,
        wrapT: 0,
        repeat: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } },
        offset: { x: 0, y: 0 },
      };
      loads.push(tex);
      return tex;
    },
  };
}

const md5 = (path) => createHash('md5').update(readFileSync(path)).digest('hex');

test('blue-light image path is the texture-database entry', () => {
  assert.equal(BLUE_LIGHT_IMAGE, '/textures/fortress/blue-light.jpg');
  assert.equal(BLUE_LIGHT_MAP, BLUE_LIGHT_IMAGE);
});

test('blue-light asset is in the tree, non-empty, byte-identical to the original', () => {
  const treePath = join(REPO, 'public/textures/fortress/blue-light.jpg');
  const origPath = '/home/hatch/workspace/user/files/05DC3A7A-BACE-4480-8CE4-04644D27E340-photo-2D180FB8-C4EA-44E0-93F5-E009F75BBD26.jpg';
  assert.ok(existsSync(treePath), 'blue-light.jpg exists in the tree');
  assert.ok(statSync(treePath).size > 1000, 'blue-light.jpg is non-empty');
  assert.equal(md5(treePath), md5(origPath), 'blue-light.jpg matches Merlin\'s original byte-for-byte');
});

test('beacon layer: mirrored wrap, additive, semi-transparent', () => {
  const loader = stubLoader();
  const mat = makeBlueLightMaterial(THREE, loader, BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_OPACITY_OUTER);
  assert.equal(mat.map.url, BLUE_LIGHT_IMAGE);
  assert.equal(mat.map.wrapS, THREE.MirroredRepeatWrapping, 'mirrored so no seam shows');
  assert.equal(mat.map.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([mat.map.repeat.x, mat.map.repeat.y],
    [BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_REPEAT_Y]);
  assert.equal(mat.transparent, true);
  assert.equal(mat.opacity, BLUE_LIGHT_OPACITY_OUTER);
  // Same calibration BAR as the crystals (light through, streaks read,
  // not washed out) — a lower number, because additive light stacks
  // front + back of both layers; 0.85 clipped the beam to solid white.
  assert.ok(BLUE_LIGHT_OPACITY_OUTER > 0 && BLUE_LIGHT_OPACITY_OUTER < 1);
  assert.ok(BLUE_LIGHT_OPACITY_INNER > 0 && BLUE_LIGHT_OPACITY_INNER < 1);
  assert.equal(mat.blending, THREE.AdditiveBlending, 'light: never darkens what is behind it');
  assert.equal(mat.depthWrite, false);
  assert.equal(mat.side, THREE.DoubleSide);
});

test('stacked layers: outer wraps twice around, inner core once', () => {
  assert.equal(BLUE_LIGHT_REPEAT_X_OUTER, 2);
  assert.equal(BLUE_LIGHT_REPEAT_X_INNER, 1);
  assert.equal(BLUE_LIGHT_REPEAT_Y, 3);
  const loader = stubLoader();
  const outer = makeBlueLightMaterial(THREE, loader, BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_OPACITY_OUTER);
  const inner = makeBlueLightMaterial(THREE, loader, BLUE_LIGHT_REPEAT_X_INNER, BLUE_LIGHT_OPACITY_INNER);
  assert.equal(loader.loads.length, 2, 'two layers load the same image');
  assert.equal(outer.map.url, inner.map.url);
  assert.notEqual(outer.map.repeat.x, inner.map.repeat.x);
});

test('scroll moves the graphics downwards: offset.y rises with time', () => {
  const loader = stubLoader();
  const mat = makeBlueLightMaterial(THREE, loader, BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_OPACITY_OUTER);
  assert.equal(mat.map.offset.y, 0);
  scrollBlueLight(mat, 1, BLUE_LIGHT_SCROLL_OUTER);
  assert.ok(Math.abs(mat.map.offset.y - BLUE_LIGHT_SCROLL_OUTER) < 1e-9);
  scrollBlueLight(mat, 1, BLUE_LIGHT_SCROLL_OUTER);
  assert.ok(Math.abs(mat.map.offset.y - 2 * BLUE_LIGHT_SCROLL_OUTER) < 1e-9);
});

test('scroll wraps mod 1 so the fall loops forever', () => {
  const loader = stubLoader();
  const mat = makeBlueLightMaterial(THREE, loader, BLUE_LIGHT_REPEAT_X_OUTER, BLUE_LIGHT_OPACITY_OUTER);
  mat.map.offset.y = 0.95;
  scrollBlueLight(mat, 1, BLUE_LIGHT_SCROLL_OUTER);
  assert.ok(mat.map.offset.y < 0.2 && mat.map.offset.y >= 0,
    `offset wrapped to ${mat.map.offset.y}`);
});

test('the two layers fall at different speeds', () => {
  assert.notEqual(BLUE_LIGHT_SCROLL_OUTER, BLUE_LIGHT_SCROLL_INNER);
  assert.ok(BLUE_LIGHT_SCROLL_OUTER > 0 && BLUE_LIGHT_SCROLL_INNER > 0);
});
