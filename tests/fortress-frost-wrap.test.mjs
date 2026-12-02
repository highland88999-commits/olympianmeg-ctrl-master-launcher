// Fortress frost wrap (Dec 2, 2026): Merlin's frosted-ice images as
// texture maps — the floor + walls wear the second image, the crystals
// wear the first, semi-transparent with a subtle icy-blue glow.
//
// Verifies lib/fortress/frost-textures.js + lib/fortress/crystal-material.js
// with stubbed THREE / TextureLoader (no DOM, no WebGL), and that the two
// texture assets are in the tree, non-empty, and byte-identical to the
// files Merlin sent (they are hardlinks — cp -al — so the hashes must
// match the originals exactly).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CRYSTAL_FROST_IMAGE,
  FLOOR_WALL_FROST_IMAGE,
  ICE_PLAIN_REPEAT,
  FLOOR_DISC_REPEAT,
  WALL_REPEAT,
  SNOW_IMAGE,
  SNOW_SHELL_REPEAT,
  MOUNTAIN_BLUE_ROCK_IMAGE,
  frostTexture,
} from '../lib/fortress/frost-textures.js';
import {
  CRYSTAL_MAP,
  CRYSTAL_EMISSIVE,
  CRYSTAL_EMISSIVE_INTENSITY,
  CRYSTAL_OPACITY,
  CRYSTAL_METALNESS,
  CRYSTAL_ROUGHNESS,
  makeCrystalMaterial,
} from '../lib/fortress/crystal-material.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

// Minimal THREE stand-in: only what the two modules touch.
const THREE = {
  RepeatWrapping: 1000,
  MirroredRepeatWrapping: 1001,
  MeshStandardMaterial: class {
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
      };
      loads.push(tex);
      return tex;
    },
  };
}

const md5 = (path) => createHash('md5').update(readFileSync(path)).digest('hex');

test('frost image paths are the texture-database entries', () => {
  assert.equal(CRYSTAL_FROST_IMAGE, '/textures/fortress/crystal-frost.jpg');
  assert.equal(FLOOR_WALL_FROST_IMAGE, '/textures/fortress/frost-floor-walls.jpg');
  assert.equal(CRYSTAL_MAP, CRYSTAL_FROST_IMAGE);
  assert.equal(SNOW_IMAGE, '/textures/fortress/snow.jpg');
  assert.equal(MOUNTAIN_BLUE_ROCK_IMAGE, '/textures/fortress/mountain-blue-rock.jpg');
  assert.equal(SNOW_SHELL_REPEAT, 4);
});

test('texture assets are in the tree, non-empty, byte-identical to the originals', () => {
  const pairs = [
    ['public/textures/fortress/crystal-frost.jpg',
     '/home/hatch/workspace/user/files/02D8EC46-E256-450C-A5C1-4257E4C86A20-photo-3B257AB2-325C-4D2B-9454-71D54D0315AA.jpg'],
    ['public/textures/fortress/frost-floor-walls.jpg',
     '/home/hatch/workspace/user/files/A7D46355-AD0A-4046-9C3F-C2BE849F47AD-photo-D1BFFF71-85C2-4D10-A6D1-AE7EE14D5597.jpg'],
  ];
  for (const [treeRel, origAbs] of pairs) {
    const treePath = join(REPO, treeRel);
    assert.ok(existsSync(treePath), `${treeRel} exists in the tree`);
    assert.ok(statSync(treePath).size > 1000, `${treeRel} is non-empty`);
    assert.equal(md5(treePath), md5(origAbs), `${treeRel} matches Merlin's original byte-for-byte`);
  }
});

test('frostTexture wraps mirrored in every edge (the standing wrap rule) + repeats the image at the requested repeat', () => {
  const loader = stubLoader();
  const tex = frostTexture(THREE, loader, FLOOR_WALL_FROST_IMAGE, ICE_PLAIN_REPEAT);
  assert.equal(loader.loads.length, 1);
  assert.equal(tex.url, FLOOR_WALL_FROST_IMAGE);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored in every edge — no visible seams');
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [ICE_PLAIN_REPEAT, ICE_PLAIN_REPEAT]);
});

test('floor/wall repeats: plain tiles wide, disc + walls wear it once', () => {
  assert.equal(ICE_PLAIN_REPEAT, 6);
  assert.equal(FLOOR_DISC_REPEAT, 1);
  assert.equal(WALL_REPEAT, 1);
});

test('crystal material: frost map, icy-blue subtle glow, semi-transparent', () => {
  const loader = stubLoader();
  const mat = makeCrystalMaterial(THREE, loader, '#00f2ff');
  assert.equal(mat.map.url, CRYSTAL_FROST_IMAGE);
  assert.equal(mat.map.wrapS, THREE.MirroredRepeatWrapping, 'crystal map mirrored in every edge');
  assert.equal(mat.map.wrapT, THREE.MirroredRepeatWrapping);
  assert.equal(mat.color, '#00f2ff');
  assert.equal(mat.emissive, CRYSTAL_EMISSIVE);
  assert.equal(mat.emissive, 0x8fc8e8);
  assert.ok(CRYSTAL_EMISSIVE_INTENSITY <= 0.35, 'emissive stays subtle');
  assert.equal(mat.emissiveIntensity, CRYSTAL_EMISSIVE_INTENSITY);
  assert.equal(mat.transparent, true);
  assert.ok(CRYSTAL_OPACITY > 0.7 && CRYSTAL_OPACITY < 1,
    'semi-transparent: light through, not washed out');
  assert.equal(mat.opacity, CRYSTAL_OPACITY);
  assert.equal(mat.metalness, CRYSTAL_METALNESS);
  assert.equal(mat.roughness, CRYSTAL_ROUGHNESS);
});

test('crystal material keeps the crystal\'s own colour as its tint', () => {
  const loader = stubLoader();
  const mat = makeCrystalMaterial(THREE, loader, '#ff66cc');
  assert.equal(mat.color, '#ff66cc');
  assert.equal(mat.emissive, CRYSTAL_EMISSIVE, 'emissive stays icy blue whatever the tint');
});
