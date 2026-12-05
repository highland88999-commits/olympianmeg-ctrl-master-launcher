// Tests for the Hermes Mall gold-streaks floor (Merlin, Dec 4 ~23:02).
//
// Pins the floor foundation: the catalog entry, the mirrored loader,
// the one-instance-per-tile rule, and the away-from-the-user scroll
// direction. THREE and the loader are stubbed — lib/mall/wraps.js
// takes both, so node tests can prove the wrap without a GL context.
//
// The direction, derived (not assumed): the floor plane is rotated
// x=-PI/2, so the texture's V axis runs down the corridor toward -Z
// — the way the spawn faces (layout.js MALL_SPAWN, yaw 0, "facing -Z
// down the mall"). A texture feature at fixed texture-V v_s appears
// at floor V-coordinate v = (v_s - offset.y) / repeat.y, so a
// DECREASING offset.y moves the pattern toward +V, i.e. toward -Z:
// away from where the user stands. MALL_FLOOR_DRIFT.y is therefore
// negative, and x is 0 — the streaks never drift sideways.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  MALL_FLOOR_TEXTURE_ID,
  MALL_FLOOR_TEXTURE_REPEAT,
  MALL_FLOOR_DRIFT,
  mallFloorTexture,
  mallFloorTexturePath,
  scrollTexture,
} from '../lib/mall/wraps.js';
import { textureById, texturePath } from '../lib/textures/catalog.js';

// A minimal THREE stub: just the constants the loader uses.
const THREE = {
  MirroredRepeatWrapping: 1008,
  RepeatWrapping: 1000,
  SRGBColorSpace: 'srgb',
};

function stubTexture() {
  return {
    wrapS: null,
    wrapT: null,
    repeat: { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } },
    offset: { x: 0, y: 0 },
    colorSpace: null,
    userData: {},
  };
}

const mallWorldSrc = readFileSync(
  new URL('../components/mall/MallWorld.jsx', import.meta.url), 'utf8');

test('the floor texture has a catalog entry, current, with the right file', () => {
  assert.equal(MALL_FLOOR_TEXTURE_ID, 'hermes-mall-gold-floor');
  const entry = textureById(MALL_FLOOR_TEXTURE_ID);
  assert.ok(entry, 'catalog entry exists');
  assert.equal(entry.file, '/textures/mall/hermes-gold-floor.jpg');
  assert.equal(entry.status, 'current', 'the gold floor has its home: the mall concourse');
  assert.equal(entry.width, 768);
  assert.equal(entry.height, 1376);
  assert.equal(entry.bytes, 527372);
  assert.equal(entry.md5, 'd4e3b1aa96aad8a58c7dbffc18f8a615');
  assert.equal(texturePath(MALL_FLOOR_TEXTURE_ID), '/textures/mall/hermes-gold-floor.jpg');
});

test('mallFloorTexturePath resolves through the catalog, never a bare string', () => {
  assert.equal(mallFloorTexturePath(), texturePath('hermes-mall-gold-floor'));
});

test('mallFloorTexture: mirrored on both edges, tiled 7x6, sRGB photo', () => {
  let loadedUrl = null;
  const loader = { load: (url) => { loadedUrl = url; return stubTexture(); } };
  const tex = mallFloorTexture(THREE, loader, '/textures/mall/hermes-gold-floor.jpg');
  assert.equal(loadedUrl, '/textures/mall/hermes-gold-floor.jpg', 'loads the given url');
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored in S');
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping, 'mirrored in T');
  assert.deepEqual(
    [tex.repeat.x, tex.repeat.y],
    [MALL_FLOOR_TEXTURE_REPEAT.x, MALL_FLOOR_TEXTURE_REPEAT.y],
    'tiled by the repeat');
  assert.deepEqual([MALL_FLOOR_TEXTURE_REPEAT.x, MALL_FLOOR_TEXTURE_REPEAT.y], [7, 6],
    'one instance per tile: 7 across, 6 along each segment');
  assert.equal(tex.colorSpace, THREE.SRGBColorSpace, 'a photo texture decodes as sRGB');
  // A custom repeat is honoured.
  const tex2 = mallFloorTexture(THREE, loader, '/textures/mall/hermes-gold-floor.jpg', { x: 3, y: 2 });
  assert.deepEqual([tex2.repeat.x, tex2.repeat.y], [3, 2]);
});

test('MALL_FLOOR_DRIFT points away from the user: negative on V, zero sideways', () => {
  assert.equal(MALL_FLOOR_DRIFT.x, 0, 'no sideways drift across the corridor');
  assert.ok(MALL_FLOOR_DRIFT.y < 0, 'negative V drift = pattern travels toward -Z, away from the user');
});

test('scrollTexture with the floor drift moves the pattern away from the user', () => {
  const tex = stubTexture();
  tex.offset.y = 0.5;
  scrollTexture(tex, 10, MALL_FLOOR_DRIFT);
  assert.ok(tex.offset.y < 0.5, 'offset.y decreases — the pattern moves toward +V, toward -Z, away');
  assert.ok(Math.abs(tex.offset.y - 0.3) < 1e-9, 'drifts y by rate * dt');
  assert.equal(tex.offset.x, 0, 'x never moves');
});

test('MallWorld: ONE floor texture instance, copied across tiles (source-level)', () => {
  // One loader call — one instance for the whole floor, not one per tile.
  const calls = mallWorldSrc.match(/mallFloorTexture\(/g) || [];
  assert.equal(calls.length, 1, 'the floor texture is loaded exactly once');
  // The old procedural floor is gone.
  assert.ok(!mallWorldSrc.includes('makeFloorTexture'), 'the procedural magenta floor is replaced');
  // The single shared material + geometry is what the streamed segments copy.
  assert.ok(mallWorldSrc.includes('new THREE.Mesh(floorGeo, floorMat)'),
    'segments share one geometry + one material');
  // The repeat lives in the loader (wraps.js), not re-set in the world.
  assert.ok(!mallWorldSrc.includes('floorTex.repeat.set'), 'no second repeat in the world');
  // The floor plane is rotated x=-PI/2 — the premise the V-runs-to--Z
  // direction rests on.
  assert.ok(mallWorldSrc.includes('mesh.rotation.x = -Math.PI / 2'),
    'floor segments lie flat, V down the corridor');
  // The floor still is the light source: the texture doubles as the emissive map.
  assert.ok(mallWorldSrc.includes('map: floorTex, emissiveMap: floorTex'),
    'floor texture is map + emissive map');
});

test('MallWorld: update() drifts the floor away from the user, once per frame', () => {
  const drifts = mallWorldSrc.match(/scrollTexture\(floorTex, 0\.016, MALL_FLOOR_DRIFT\)/g) || [];
  assert.equal(drifts.length, 1, 'the floor drifts once per frame, with the away drift');
});
