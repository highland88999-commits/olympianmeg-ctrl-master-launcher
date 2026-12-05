// Lava-rock wraps (Dec 4, 2026): the Rider's world walls + floors —
// black rock, glowing orange cracks lit from underneath. The photo is
// both map and emissiveMap, so the cracks glow while the dark rock
// stays dark; the shared texture offset drifts so the lava flows
// underneath (down the walls, across the floor) and the emissive
// breathes.
//
// Verifies lib/textures/lava-rock.js with stubbed THREE (no DOM, no
// WebGL): the maps come from the database entries, the material is
// mirrored + emissive, and scrollLava moves the glow DOWN on walls /
// ACROSS on floors while the intensity pulses. Also verifies
// ensureRepeatWrap (lib/afterlife/streaming.js) preserves mirrored
// textures — the seamless edge-to-edge tiling Merlin ordered.
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath, textureById } from '../lib/textures/catalog.js';
import {
  LAVA_WALLS_MAP,
  LAVA_FLOORS_MAP,
  LAVA_EMISSIVE,
  LAVA_EMISSIVE_INTENSITY,
  LAVA_FLOW_SPEED,
  LAVA_FLOOR_REPEAT,
  LAVA_PULSE_SPEED,
  LAVA_PULSE_AMPLITUDE,
  LAVA_WALL_FLOW,
  LAVA_FLOOR_FLOW,
  configureLavaTexture,
  makeLavaRockMaterial,
  scrollLava,
} from '../lib/textures/lava-rock.js';
import { ensureRepeatWrap } from '../lib/afterlife/streaming.js';

const THREE = {
  SRGBColorSpace: 'srgb',
  MirroredRepeatWrapping: 1002,
  RepeatWrapping: 1000,
  ClampToEdgeWrapping: 1001,
  MeshStandardMaterial: class {
    constructor(props) {
      Object.assign(this, props);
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

test('lava maps come from the texture database, both current', () => {
  assert.equal(LAVA_WALLS_MAP, '/textures/ghost-rider/lava-walls.jpg');
  assert.equal(LAVA_WALLS_MAP, texturePath('ghost-rider-lava-walls'));
  assert.equal(LAVA_FLOORS_MAP, '/textures/ghost-rider/lava-floors.jpg');
  assert.equal(LAVA_FLOORS_MAP, texturePath('ghost-rider-lava-floors'));
  assert.equal(textureById('ghost-rider-lava-walls').status, 'current');
  assert.equal(textureById('ghost-rider-lava-floors').status, 'current');
});

test('lava material: mirrored, one texture as map + emissiveMap, glow from underneath', () => {
  const tex = stubTexture();
  const mat = makeLavaRockMaterial(THREE, tex);
  assert.equal(mat.map, tex);
  assert.equal(mat.emissiveMap, tex, 'same instance — the glow stays on the cracks');
  assert.equal(mat.map.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(mat.map.wrapT, THREE.MirroredRepeatWrapping);
  assert.equal(mat.map.repeat.x, LAVA_FLOOR_REPEAT);
  assert.equal(mat.map.repeat.y, LAVA_FLOOR_REPEAT);
  assert.equal(mat.emissive, LAVA_EMISSIVE);
  assert.equal(mat.emissiveIntensity, LAVA_EMISSIVE_INTENSITY);
  assert.equal(mat.roughness, 0.9);
  assert.equal(mat.metalness, 0);
});

test('configureLavaTexture: sRGB + mirrored + floor repeat by default, custom repeat on request', () => {
  const tex = stubTexture();
  configureLavaTexture(THREE, tex);
  assert.equal(tex.colorSpace, THREE.SRGBColorSpace);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.equal(tex.repeat.x, 6, 'floor default matches the canvas floor (6,6)');
  assert.equal(tex.repeat.y, 6);

  const wallTex = stubTexture();
  configureLavaTexture(THREE, wallTex, { repeat: 2 });
  assert.equal(wallTex.repeat.x, 2);
  assert.equal(wallTex.repeat.y, 2);
});

test('configureLavaTexture + makeLavaRockMaterial: repeat takes an {x, y} pair too (mall borders)', () => {
  // The Hermes borders tile (18,1) on the beams and (1,7) on the posts;
  // a square-only repeat would reset both to the (6,6) floor default
  // and flatten the spiral (push-all-4 merge fix, Dec 5 2026).
  const beamTex = stubTexture();
  configureLavaTexture(THREE, beamTex, { repeat: { x: 18, y: 1 } });
  assert.equal(beamTex.repeat.x, 18);
  assert.equal(beamTex.repeat.y, 1);

  const postMat = makeLavaRockMaterial(THREE, stubTexture(), { repeat: { x: 1, y: 7 } });
  assert.equal(postMat.map.repeat.x, 1);
  assert.equal(postMat.map.repeat.y, 7);
});

test('scrollLava: floors flow ACROSS (offset.x drifts, offset.y still)', () => {
  const tex = stubTexture();
  const mat = makeLavaRockMaterial(THREE, tex);
  scrollLava(mat, 1, 0, LAVA_FLOOR_FLOW);
  assert.ok(Math.abs(mat.emissiveMap.offset.x - LAVA_FLOW_SPEED) < 1e-9,
    `floor offset.x ${mat.emissiveMap.offset.x} ≈ ${LAVA_FLOW_SPEED}`);
  assert.equal(mat.emissiveMap.offset.y, 0);
  assert.ok(Math.abs(mat.map.offset.x - LAVA_FLOW_SPEED) < 1e-9,
    'map drifts with emissiveMap — one texture');
});

test('scrollLava: walls flow DOWN (offset.y rises, offset.x still)', () => {
  const tex = stubTexture();
  const mat = makeLavaRockMaterial(THREE, tex);
  scrollLava(mat, 1, 0, LAVA_WALL_FLOW);
  assert.equal(mat.emissiveMap.offset.x, 0);
  assert.ok(Math.abs(mat.emissiveMap.offset.y - LAVA_FLOW_SPEED) < 1e-9,
    `wall offset.y ${mat.emissiveMap.offset.y} ≈ ${LAVA_FLOW_SPEED}`);
});

test('scrollLava: emissive breathes ~1 Hz around the base', () => {
  const tex = stubTexture();
  const mat = makeLavaRockMaterial(THREE, tex);
  scrollLava(mat, 0, 0, LAVA_FLOOR_FLOW);
  assert.equal(mat.emissiveIntensity, LAVA_EMISSIVE_INTENSITY);
  const peakT = Math.PI / (2 * LAVA_PULSE_SPEED);
  scrollLava(mat, 0, peakT, LAVA_FLOOR_FLOW);
  const expected = LAVA_EMISSIVE_INTENSITY * (1 + LAVA_PULSE_AMPLITUDE);
  assert.ok(Math.abs(mat.emissiveIntensity - expected) < 1e-9,
    `peak pulse ${mat.emissiveIntensity} ≈ ${expected}`);
});

test('scrollLava: no-ops on null material or a material with no emissiveMap', () => {
  assert.doesNotThrow(() => scrollLava(null, 1, 0, LAVA_FLOOR_FLOW));
  assert.doesNotThrow(() => scrollLava({ emissiveMap: null }, 1, 0, LAVA_FLOOR_FLOW));
});

test('ensureRepeatWrap: Clamp flips to Repeat, Repeat + Mirrored are left alone', () => {
  const clamp = stubTexture();
  clamp.wrapS = THREE.ClampToEdgeWrapping;
  clamp.wrapT = THREE.ClampToEdgeWrapping;
  ensureRepeatWrap(clamp);
  assert.equal(clamp.wrapS, THREE.RepeatWrapping);
  assert.equal(clamp.wrapT, THREE.RepeatWrapping);

  const repeat = stubTexture();
  repeat.wrapS = THREE.RepeatWrapping;
  repeat.wrapT = THREE.RepeatWrapping;
  ensureRepeatWrap(repeat);
  assert.equal(repeat.wrapS, THREE.RepeatWrapping);
  assert.equal(repeat.wrapT, THREE.RepeatWrapping);

  const mirrored = stubTexture();
  mirrored.wrapS = THREE.MirroredRepeatWrapping;
  mirrored.wrapT = THREE.MirroredRepeatWrapping;
  ensureRepeatWrap(mirrored);
  assert.equal(mirrored.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(mirrored.wrapT, THREE.MirroredRepeatWrapping);

  const mixed = stubTexture();
  mixed.wrapS = THREE.ClampToEdgeWrapping;
  mixed.wrapT = THREE.MirroredRepeatWrapping;
  ensureRepeatWrap(mixed);
  assert.equal(mixed.wrapS, THREE.RepeatWrapping);
  assert.equal(mixed.wrapT, THREE.MirroredRepeatWrapping);

  assert.doesNotThrow(() => ensureRepeatWrap(null));
  assert.doesNotThrow(() => ensureRepeatWrap(undefined));
});
