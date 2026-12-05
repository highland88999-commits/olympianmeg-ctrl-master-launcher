// Hub glider wraps (Dec 4, 2026): Merlin's gold solar panels on the
// SAILS, scrolling DOWN, and the glowing blue grid on the BOARD (the
// white hull), scrolling TOWARD the user — both mirrored in every edge
// so the graphic's sides connect with no seam.
//
// Verifies lib/hub-glider/wraps.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL): the maps come from the database entries, both
// textures are MirroredRepeatWrapping on S and T, the dressing sets
// both materials white and assigns the maps, and the scroll moves the
// gold DOWN (offset.y rises) and the blue TOWARD the viewer
// (offset.x falls) — the directions pinned by the beacon rule
// (lib/fortress/blue-light.js) and the behind-the-board chase camera
// (lib/hub-glider-camera.js).
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath } from '../lib/textures/catalog.js';
import {
  SAIL_WRAP_ID,
  SAIL_WRAP_MAP,
  HULL_WRAP_ID,
  HULL_WRAP_MAP,
  SAIL_WRAP_REPEAT_X,
  SAIL_WRAP_REPEAT_Y,
  HULL_WRAP_REPEAT_X,
  HULL_WRAP_REPEAT_Y,
  SAIL_SCROLL_DOWN,
  HULL_SCROLL_TOWARD_USER,
  dressGliderWithWraps,
  scrollGliderWraps,
} from '../lib/hub-glider/wraps.js';

const THREE = {
  MirroredRepeatWrapping: 1001,
};

function stubTexture(url) {
  return {
    url,
    wrapS: 0,
    wrapT: 0,
    repeat: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } },
    offset: { x: 0, y: 0 },
  };
}

function stubLoader() {
  return { load(url) { return stubTexture(url); } };
}

function stubMaterial(hex) {
  return {
    color: {
      hex,
      set(v) { this.hex = v.toString(16).padStart(6, '0'); },
      getHexString() { return this.hex; },
    },
    map: null,
  };
}

test('wrap maps come from the texture database', () => {
  assert.equal(SAIL_WRAP_ID, 'solar-sail-gold-panels');
  assert.equal(SAIL_WRAP_MAP, '/textures/solar-sail/gold-panels.jpg');
  assert.equal(SAIL_WRAP_MAP, texturePath('solar-sail-gold-panels'));
  assert.equal(HULL_WRAP_ID, 'solar-sail-blue-grid');
  assert.equal(HULL_WRAP_MAP, '/textures/solar-sail/blue-grid.jpg');
  assert.equal(HULL_WRAP_MAP, texturePath('solar-sail-blue-grid'));
});

test('dressing: gold on the sail, blue on the board, both mirrored, both white', () => {
  const sailMat = stubMaterial('00ff88');
  const boardMat = stubMaterial('10181f');
  const wraps = dressGliderWithWraps({ sailMat, boardMat }, THREE, stubLoader());
  assert.equal(wraps.sailTex.url, SAIL_WRAP_MAP);
  assert.equal(wraps.hullTex.url, HULL_WRAP_MAP);
  for (const tex of [wraps.sailTex, wraps.hullTex]) {
    assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored on S — sides connect');
    assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping, 'mirrored on T — sides connect');
  }
  assert.deepEqual(
    [wraps.sailTex.repeat.x, wraps.sailTex.repeat.y],
    [SAIL_WRAP_REPEAT_X, SAIL_WRAP_REPEAT_Y]);
  assert.deepEqual(
    [wraps.hullTex.repeat.x, wraps.hullTex.repeat.y],
    [HULL_WRAP_REPEAT_X, HULL_WRAP_REPEAT_Y]);
  assert.equal(sailMat.map, wraps.sailTex, 'gold is the sail map');
  assert.equal(boardMat.map, wraps.hullTex, 'blue is the board map');
  assert.equal(sailMat.color.getHexString(), 'ffffff', 'photo carries the gold — material goes white');
  assert.equal(boardMat.color.getHexString(), 'ffffff', 'photo carries the blue — material goes white');
});

test('dressing with no loader (node): colours still go white, maps stay null', () => {
  const sailMat = stubMaterial('ff3b30');
  const boardMat = stubMaterial('1f1210');
  const wraps = dressGliderWithWraps({ sailMat, boardMat }, THREE, null);
  assert.deepEqual(wraps, { sailTex: null, hullTex: null });
  assert.equal(sailMat.map, null);
  assert.equal(boardMat.map, null);
  assert.equal(sailMat.color.getHexString(), 'ffffff');
  assert.equal(boardMat.color.getHexString(), 'ffffff');
});

test('scroll: gold falls DOWN the sail (offset.y rises), blue flows TOWARD the user (offset.x falls)', () => {
  const wraps = dressGliderWithWraps(
    { sailMat: stubMaterial('00ff88'), boardMat: stubMaterial('10181f') },
    THREE, stubLoader(),
  );
  assert.equal(SAIL_SCROLL_DOWN, 0.05);
  assert.equal(HULL_SCROLL_TOWARD_USER, 0.05);
  scrollGliderWraps(wraps, 1);
  // Approximate: the wrap01 idiom (x % 1 + 1) % 1 carries float noise.
  const close = (v, e, msg) => assert.ok(Math.abs(v - e) < 1e-9, `${msg}: offset ${v} ≈ ${e}`);
  close(wraps.sailTex.offset.y, 0.05, 'one second down the sail');
  close(wraps.hullTex.offset.x, 0.95, 'one second toward the viewer (wraps mod 1)');
  // A full tile in one call loops back exactly (0.05 * 20 === 1).
  const wraps2 = dressGliderWithWraps(
    { sailMat: stubMaterial('00ff88'), boardMat: stubMaterial('10181f') },
    THREE, stubLoader(),
  );
  scrollGliderWraps(wraps2, 20);
  assert.equal(wraps2.sailTex.offset.y, 0, 'a full tile down loops back');
  assert.equal(wraps2.hullTex.offset.x, 0, 'a full tile toward the viewer loops back');
});

test('scroll is null-safe and still when dt is zero', () => {
  const wraps = dressGliderWithWraps(
    { sailMat: stubMaterial('00ff88'), boardMat: stubMaterial('10181f') },
    THREE, stubLoader(),
  );
  scrollGliderWraps(null, 1);
  scrollGliderWraps({ sailTex: null, hullTex: null }, 1);
  scrollGliderWraps(wraps, 0);
  assert.equal(wraps.sailTex.offset.y, 0);
  assert.equal(wraps.hullTex.offset.x, 0);
});
