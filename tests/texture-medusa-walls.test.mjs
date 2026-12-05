// Lair walls wrap (Dec 4, 2026): Merlin's dark wall of coiled
// snakes — a wrap for the standing stonework of Medusa's lair
// (pillar ring + entrance gate), same mirrored concept as the floor.
//
// HONEST NOTE: the lair itself has NO walls, by design — a marked
// disc, not a walled room, so the walker can always step back out.
// No wall ring is built here; the texture lives on the pillars +
// gate. If Merlin wants actual walls, that is a new structure + a
// law change, on his word.
//
// Verifies lib/textures/medusa-walls.js with stubbed THREE /
// TextureLoader (no DOM, no WebGL): the map comes from the database
// entry, the material is a solid standard surface with the photo's
// own dark (colour white — the old near-black #101a12 tint would
// crush it), and scrollLairWalls drifts the texture very slowly,
// wrapping into [0, 1). The last test pins the wiring in
// app/nether-realm/world3d.js: the pillar ring + gate apply the
// photo wrap, and no new wall structure exists (still 8 pillars).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { texturePath } from '../lib/textures/catalog.js';
import {
  WALLS_MAP,
  WALLS_ROUGHNESS,
  WALLS_REPEAT,
  WALLS_SCROLL_X,
  WALLS_SCROLL_Y,
  makeLairWallsTexture,
  makeLairWallsMaterial,
  scrollLairWalls,
} from '../lib/textures/medusa-walls.js';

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

test('walls map comes from the texture database', () => {
  assert.equal(WALLS_MAP, '/textures/medusa/lair-walls.jpg');
  assert.equal(WALLS_MAP, texturePath('medusa-lair-walls'));
});

test('walls texture: mirrored in every edge, repeat as asked', () => {
  const tex = makeLairWallsTexture(THREE, stubLoader());
  assert.equal(tex.url, WALLS_MAP);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [WALLS_REPEAT, WALLS_REPEAT]);
  assert.equal(WALLS_REPEAT, 2, 'starting point — probe decides');
});

test('walls material: solid, the photo carries the dark', () => {
  const mat = makeLairWallsMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, WALLS_MAP);
  assert.equal(mat.color, 0xffffff, 'no tint — the near-black #101a12 would crush the dark photo');
  assert.equal(mat.transparent, undefined, 'solid, not translucent');
  assert.equal(mat.roughness, WALLS_ROUGHNESS);
  assert.equal(WALLS_ROUGHNESS, 0.9, 'matches the stonework today');
  assert.equal(mat.metalness, 0);
});

test('scrollLairWalls drifts very slowly, wrapping into [0, 1)', () => {
  const tex = makeLairWallsTexture(THREE, stubLoader());
  tex.offset.x = 0.5;
  tex.offset.y = 0.5;
  scrollLairWalls(tex, 1);
  assert.ok(Math.abs(tex.offset.x - (0.5 + WALLS_SCROLL_X)) < 1e-9, 'x drifts');
  assert.ok(Math.abs(tex.offset.y - (0.5 + WALLS_SCROLL_Y)) < 1e-9, 'y drifts');
  assert.ok(Math.abs(WALLS_SCROLL_X - 0.01) < 1e-9, 'acid-pools rate on x');
  assert.ok(Math.abs(WALLS_SCROLL_Y - 0.008) < 1e-9, 'acid-pools rate on y');
  assert.ok(WALLS_SCROLL_X < 0.05 && WALLS_SCROLL_Y < 0.05, 'slow — a light play, not a current');
  tex.offset.x = 0.995;
  scrollLairWalls(tex, 1);
  assert.ok(tex.offset.x >= 0 && tex.offset.x < 1, 'x wraps');
});

test('scrollLairWalls tolerates a missing texture', () => {
  assert.doesNotThrow(() => scrollLairWalls(null, 1));
  assert.doesNotThrow(() => scrollLairWalls({}, 1));
});

test('wiring: pillars + gate wear the photo wrap, no wall ring built', () => {
  const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
  const src = readFileSync(join(REPO, 'app/nether-realm/world3d.js'), 'utf8');
  assert.ok(src.includes("from '@/lib/textures/medusa-walls'"),
    'world3d imports the walls helper from the catalog-backed module');
  assert.ok(src.includes('makeLairWallsTexture(THREE, new THREE.TextureLoader())'),
    'MedusaLair loads the photo texture through the house pattern');
  assert.ok(src.includes('scrollLairWalls(wallsTex,'),
    'the walls wrap drifts so the light plays across the stone');
  assert.equal(
    (src.match(/map=\{wallsTex\} color="#ffffff" roughness=\{0\.9\} \/>/g) || []).length,
    3, 'pillar ring + both gate posts + lintel — the three stonework meshes');
  assert.ok(!src.includes('color="#101a12"'),
    'the near-black stonework tint is gone from the lair stonework');
  // No wall ring: the pillar ring is still exactly 8 pillars, and no
  // new wall/cylinder-ring structure was added around the lair.
  assert.ok(/for \(let i = 0; i < 8; i \+= 1\)/.test(src), 'pillar ring is still 8');
  assert.ok(!/wallRing|perimeterWall/i.test(src), 'no wall-ring structure built');
  assert.ok(src.includes('not a walled room'), 'the lair law still says no walls');
});
