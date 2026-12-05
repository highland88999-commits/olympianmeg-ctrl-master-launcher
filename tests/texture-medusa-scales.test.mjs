// Snake scales wrap (Dec 4, 2026): Merlin's green hexagonal scales —
// a wrap for Medusa's hair snakes (Medusa herself + the held head)
// and her serpent coil. The snakes' heads blend in naturally: the
// snout carries the same wrap as the head, the eyes sit inset.
//
// Verifies lib/textures/medusa-scales.js with stubbed THREE /
// TextureLoader (no DOM, no WebGL): the map comes from the database
// entry, the material is a solid standard surface with the photo's
// own green (colour white), and scrollSnakeScales drifts the texture
// very slowly, wrapping into [0, 1). The last test pins the wiring
// in app/nether-realm/world3d.js: SnakeSegments + the coil load the
// photo wrap, the procedural medusaScaleTexture is gone, the snout
// wears the wrap (no solid-colour break), and the eyes are inset.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { texturePath } from '../lib/textures/catalog.js';
import {
  SCALES_MAP,
  SCALES_ROUGHNESS,
  SCALES_COIL_ROUGHNESS,
  SCALES_SCROLL_X,
  SCALES_SCROLL_Y,
  makeSnakeScaleTexture,
  makeSnakeScaleMaterial,
  scrollSnakeScales,
} from '../lib/textures/medusa-scales.js';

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

test('scales map comes from the texture database', () => {
  assert.equal(SCALES_MAP, '/textures/medusa/snake-scales.jpg');
  assert.equal(SCALES_MAP, texturePath('medusa-snake-scales'));
});

test('scales texture: mirrored in every edge, repeat as asked', () => {
  const tex = makeSnakeScaleTexture(THREE, stubLoader());
  assert.equal(tex.url, SCALES_MAP);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [1, 1]);
  const tiled = makeSnakeScaleTexture(THREE, stubLoader(), 2);
  assert.deepEqual([tiled.repeat.x, tiled.repeat.y], [2, 2]);
});

test('scales material: solid, the photo carries the green', () => {
  const mat = makeSnakeScaleMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, SCALES_MAP);
  assert.equal(mat.color, 0xffffff, 'no tint — the photo is the green');
  assert.equal(mat.transparent, undefined, 'solid, not translucent');
  assert.equal(mat.roughness, SCALES_ROUGHNESS);
  assert.equal(SCALES_ROUGHNESS, 0.7, 'matches the snakes\' old procedural scales');
  assert.equal(mat.metalness, 0);
  const coil = makeSnakeScaleMaterial(THREE, stubLoader(), SCALES_COIL_ROUGHNESS);
  assert.equal(coil.roughness, 0.8, 'the coil keeps its 0.8');
});

test('scrollSnakeScales drifts very slowly, wrapping into [0, 1)', () => {
  const tex = makeSnakeScaleTexture(THREE, stubLoader());
  tex.offset.x = 0.5;
  tex.offset.y = 0.5;
  scrollSnakeScales(tex, 1);
  assert.ok(Math.abs(tex.offset.x - (0.5 + SCALES_SCROLL_X)) < 1e-9, 'x drifts');
  assert.ok(Math.abs(tex.offset.y - (0.5 + SCALES_SCROLL_Y)) < 1e-9, 'y drifts');
  assert.ok(Math.abs(SCALES_SCROLL_X - 0.01) < 1e-9, 'acid-pools rate on x');
  assert.ok(Math.abs(SCALES_SCROLL_Y - 0.008) < 1e-9, 'acid-pools rate on y');
  assert.ok(SCALES_SCROLL_X < 0.05 && SCALES_SCROLL_Y < 0.05, 'slow — a light play, not a current');
  tex.offset.x = 0.995;
  scrollSnakeScales(tex, 1);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'x wraps');
});

test('scrollSnakeScales tolerates a missing texture', () => {
  assert.doesNotThrow(() => scrollSnakeScales(null, 1));
  assert.doesNotThrow(() => scrollSnakeScales({}, 1));
});

test('wiring: snakes + coil wear the photo wrap, heads blend in', () => {
  const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
  const src = readFileSync(join(REPO, 'app/nether-realm/world3d.js'), 'utf8');
  assert.ok(src.includes("from '@/lib/textures/medusa-scales'"),
    'world3d imports the scales helper from the catalog-backed module');
  assert.equal(
    (src.match(/makeSnakeScaleTexture\(THREE, new THREE\.TextureLoader\(\)\)/g) || []).length,
    2, 'SnakeSegments + the coil both load the photo texture through the house pattern');
  assert.ok(src.includes('scrollSnakeScales(scaleTex,'),
    'the wrap drifts so the light plays across the scales');
  assert.ok(!src.includes('medusaScaleTexture'),
    'the procedural canvas texture is gone — nothing references it');
  assert.ok(src.includes('map={scaleTex} color="#ffffff" roughness={0.6}'),
    'the snout carries the SAME scale wrap as the head — no solid-colour break at the join');
  assert.ok(!src.includes('color="#3dff7a"'),
    'no solid bright-green snout left anywhere');
  assert.ok(src.includes('[-0.035 * size, 0.32 * size, 0.058 * size]'),
    'left eye is inset (z 0.058, below 0.07)');
  assert.ok(src.includes('[0.035 * size, 0.32 * size, 0.058 * size]'),
    'right eye is inset (z 0.058, below 0.07)');
  assert.ok(src.includes("from '@/lib/textures/medusa-floor'"),
    'the lair floor has its own photo wrap (separate round) — not clobbered here');
});
