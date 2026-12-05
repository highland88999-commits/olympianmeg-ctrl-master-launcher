// Stone wrap (Dec 4, 2026): Merlin's grey speckled granite — a wrap
// for petrified models. The Medusa statues in the Nether Realm (Hades)
// wear it on the cone body + sphere head; the light plays across the
// granite, drifting slow (the acid-pools rate).
//
// Verifies lib/textures/stone.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL): the map comes from the database entry, the
// material is a solid standard stone surface with the photo's own
// grey (colour white), and scrollStone drifts the texture slowly,
// wrapping into [0, 1). The last test pins the wiring in
// app/nether-realm/world3d.js: Statues loads the photo wrap and the
// procedural statueStoneTexture is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { texturePath } from '../lib/textures/catalog.js';
import {
  STONE_MAP,
  STONE_ROUGHNESS,
  STONE_SCROLL_X,
  STONE_SCROLL_Y,
  makeStoneTexture,
  makeStoneMaterial,
  scrollStone,
} from '../lib/textures/stone.js';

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

test('stone map comes from the texture database', () => {
  assert.equal(STONE_MAP, '/textures/rock/stone.jpg');
  assert.equal(STONE_MAP, texturePath('rock-stone'));
});

test('stone texture: mirrored in every edge, repeat as asked', () => {
  const tex = makeStoneTexture(THREE, stubLoader());
  assert.equal(tex.url, STONE_MAP);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [1, 1]);
  const tiled = makeStoneTexture(THREE, stubLoader(), 3);
  assert.deepEqual([tiled.repeat.x, tiled.repeat.y], [3, 3]);
});

test('stone material: solid stone, the photo carries the grey', () => {
  const mat = makeStoneMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, STONE_MAP);
  assert.equal(mat.color, 0xffffff, 'no tint — the photo is the grey');
  assert.equal(mat.transparent, undefined, 'solid, not translucent');
  assert.equal(mat.roughness, STONE_ROUGHNESS);
  assert.equal(STONE_ROUGHNESS, 0.95, 'matches the statues\' old procedural stone');
  assert.equal(mat.metalness, 0);
});

test('scrollStone drifts slowly, wrapping into [0, 1)', () => {
  const tex = makeStoneTexture(THREE, stubLoader());
  tex.offset.x = 0.5;
  tex.offset.y = 0.5;
  scrollStone(tex, 1);
  assert.ok(Math.abs(tex.offset.x - (0.5 + STONE_SCROLL_X)) < 1e-9, 'x drifts');
  assert.ok(Math.abs(tex.offset.y - (0.5 + STONE_SCROLL_Y)) < 1e-9, 'y drifts');
  assert.ok(Math.abs(STONE_SCROLL_X - 0.01) < 1e-9, 'acid-pools rate on x');
  assert.ok(Math.abs(STONE_SCROLL_Y - 0.008) < 1e-9, 'acid-pools rate on y');
  assert.ok(STONE_SCROLL_X < 0.05 && STONE_SCROLL_Y < 0.05, 'slow — a light play, not a current');
  tex.offset.x = 0.995;
  scrollStone(tex, 1);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'x wraps');
});

test('scrollStone tolerates a missing texture', () => {
  assert.doesNotThrow(() => scrollStone(null, 1));
  assert.doesNotThrow(() => scrollStone({}, 1));
});

test('wiring: Statues wears the photo wrap, procedural stone is gone', () => {
  const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
  const src = readFileSync(join(REPO, 'app/nether-realm/world3d.js'), 'utf8');
  assert.ok(src.includes("from '@/lib/textures/stone'"),
    'world3d imports the stone helper from the catalog-backed module');
  assert.ok(src.includes('makeStoneTexture(THREE, new THREE.TextureLoader())'),
    'Statues loads the photo texture through the house pattern');
  assert.ok(src.includes('scrollStone(stoneTex,'),
    'Statues drifts the wrap so the light plays across the granite');
  assert.ok(!src.includes('statueStoneTexture'),
    'the procedural canvas texture is gone — nothing references it');
  // Dec 5 (Merlin, Dec 4 ~23:55): the statue IS the victim's own
  // model in granite — no longer a generic cone body + sphere
  // head. The robed figure wears the photo on all four of its
  // meshes (robe, shoulders, head, hood); the shade figure wears
  // it on body + shoulders + hood (body + hood DoubleSide, so
  // they don't match the plain-material pattern below).
  const whiteStone = src.match(/map=\{stoneTex\} color="#ffffff" roughness=\{0\.95\} \/>/g) || [];
  assert.equal(whiteStone.length, 5,
    'robed 4 (robe + shoulders + head + hood) + shade shoulders 1 wear the photo at white, roughness 0.95');
  const doubleSided = src.match(/map=\{stoneTex\} color="#ffffff" roughness=\{0\.95\} side=\{THREE\.DoubleSide\} \/>/g) || [];
  assert.equal(doubleSided.length, 2,
    'shade body + hood wear the photo double-sided (the draped shroud reads from both sides)');
  assert.ok(!src.includes('coneGeometry args={[0.55, 2.4, 8]}'),
    'the generic cone body is gone');
  assert.ok(src.includes('coneGeometry args={[0.5, 2.2, 8]}'),
    'the robe cone is the victim’s own figure');
  assert.ok(src.includes("kind === 'robed'"), 'the robed figure branch exists');
  assert.ok(src.includes("kind === 'shade'"), 'the shade figure branch exists');
  assert.ok(src.includes('color="#3a3a42"'),
    'the plinth is untouched — still the monument base, not the petrified model');
});
