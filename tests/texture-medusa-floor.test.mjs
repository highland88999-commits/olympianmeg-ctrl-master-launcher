// Lair floor wrap (Dec 4, 2026): Merlin's dark stone floor with
// Medusa faces and coiled snakes — a wrap for the chamber floor of
// Medusa's lair. "Mitred" is his word for MIRRORED: the image
// connects edge to edge, tiling seamlessly with no seam.
//
// Verifies lib/textures/medusa-floor.js with stubbed THREE /
// TextureLoader (no DOM, no WebGL): the map comes from the database
// entry, the texture is mirrored in every edge at repeat (5, 5) —
// one tile per 16 m across the 80 m floor, as before — and
// scrollLairFloor drifts it very slowly, wrapping into [0, 1). The
// last test pins the wiring in app/nether-realm/world3d.js: the
// MedusaLair floor mesh applies the photo wrap (map AND emissiveMap)
// and the procedural lairFloorTexture is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { texturePath } from '../lib/textures/catalog.js';
import {
  FLOOR_MAP,
  FLOOR_REPEAT,
  FLOOR_SCROLL_X,
  FLOOR_SCROLL_Y,
  makeLairFloorTexture,
  scrollLairFloor,
} from '../lib/textures/medusa-floor.js';

const THREE = {
  MirroredRepeatWrapping: 1001,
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

test('floor map comes from the texture database', () => {
  assert.equal(FLOOR_MAP, '/textures/medusa/lair-floor.jpg');
  assert.equal(FLOOR_MAP, texturePath('medusa-lair-floor'));
});

test('floor texture: mirrored in every edge, repeat (5, 5)', () => {
  const tex = makeLairFloorTexture(THREE, stubLoader());
  assert.equal(tex.url, FLOOR_MAP);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [FLOOR_REPEAT, FLOOR_REPEAT]);
  assert.equal(FLOOR_REPEAT, 5, 'one tile per 16 m across the 80 m floor, as before');
});

test('scrollLairFloor drifts very slowly, wrapping into [0, 1)', () => {
  const tex = makeLairFloorTexture(THREE, stubLoader());
  tex.offset.x = 0.5;
  tex.offset.y = 0.5;
  scrollLairFloor(tex, 1);
  assert.ok(Math.abs(tex.offset.x - (0.5 + FLOOR_SCROLL_X)) < 1e-9, 'x drifts');
  assert.ok(Math.abs(tex.offset.y - (0.5 + FLOOR_SCROLL_Y)) < 1e-9, 'y drifts');
  assert.ok(Math.abs(FLOOR_SCROLL_X - 0.01) < 1e-9, 'acid-pools rate on x');
  assert.ok(Math.abs(FLOOR_SCROLL_Y - 0.008) < 1e-9, 'acid-pools rate on y');
  assert.ok(FLOOR_SCROLL_X < 0.05 && FLOOR_SCROLL_Y < 0.05, 'slow — a light play, not a current');
  tex.offset.x = 0.995;
  scrollLairFloor(tex, 1);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'x wraps');
});

test('scrollLairFloor tolerates a missing texture', () => {
  assert.doesNotThrow(() => scrollLairFloor(null, 1));
  assert.doesNotThrow(() => scrollLairFloor({}, 1));
});

test('wiring: the lair floor wears the photo wrap', () => {
  const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
  const src = readFileSync(join(REPO, 'app/nether-realm/world3d.js'), 'utf8');
  assert.ok(src.includes("from '@/lib/textures/medusa-floor'"),
    'world3d imports the floor helper from the catalog-backed module');
  assert.ok(src.includes('makeLairFloorTexture(THREE, new THREE.TextureLoader())'),
    'MedusaLair loads the photo texture through the house pattern');
  assert.ok(src.includes('scrollLairFloor(floorTex,'),
    'the floor wrap drifts so the light plays across the stone');
  assert.ok(!src.includes('lairFloorTexture'),
    'the procedural canvas texture is gone — nothing references it');
  assert.ok(src.includes('map={floorTex} emissiveMap={floorTex} emissive={LAIR_GREEN} emissiveIntensity={0.35} color="#ffffff" roughness={1}'),
    'the chamber floor keeps its material props — only the map source changes');
  assert.ok(src.includes('Medusa&apos;s Lair') || src.includes("Medusa's Lair"),
    'the lair itself is untouched as a place');
});
