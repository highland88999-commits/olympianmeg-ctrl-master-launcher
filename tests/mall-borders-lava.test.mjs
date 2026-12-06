// Tests for the Hermes magenta-borders lava wrap (Merlin, Dec 4 ~23:23).
//
// The neon magenta frames around every storefront frontage wear the
// Rider's lava-crack graphic — the SAME image as the Rider's floors
// (one graphic, two uses) — mirrored, spiralling slowly around each
// frame, with the Rider's light-underneath emissive effect (shared
// lib/textures/lava-rock.js). THREE and the loader are stubbed; the
// MallWorld.jsx wiring is pinned source-level (the module builds a
// live Three.js scene and cannot run in node).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  MALL_BORDER_TEXTURE_ID,
  mallBorderTexturePath,
  mallBorderTexture,
  MALL_BORDER_BEAM_REPEAT,
  MALL_BORDER_POST_REPEAT,
  MALL_BORDER_SPIRAL,
  MALL_BORDER_SPIRAL_BEAM,
  MALL_BORDER_SPIRAL_POST,
} from '../lib/mall/wraps.js';
import { textureById, texturePath } from '../lib/textures/catalog.js';
import { scrollLava, LAVA_EMISSIVE_INTENSITY } from '../lib/textures/lava-rock.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const MALL_WORLD = readFileSync(join(REPO, 'components/mall/MallWorld.jsx'), 'utf8');

const THREE = {
  MirroredRepeatWrapping: 1008,
  RepeatWrapping: 1000,
  SRGBColorSpace: 'srgb',
};

function stubTexture() {
  return {
    wrapS: null,
    wrapT: null,
    colorSpace: null,
    repeat: { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } },
    offset: { x: 0, y: 0 },
    userData: {},
  };
}

const md5 = (path) => createHash('md5').update(readFileSync(path)).digest('hex');

test('the border texture is the Rider floors image — one graphic, two uses', () => {
  // The re-upload Merlin sent for the borders (050A542F...jpg) is
  // pixel-identical to the Rider floors original (C4ED2070...jpg),
  // so the repo carries ONE file, not two copies.
  const reupload = '/home/hatch/workspace/user/files/050A542F-CB86-48E3-9A24-71D64F912D20-photo-D3CC7820-52DC-46E1-8B74-8921C0769B6F.jpg';
  const original = '/home/hatch/workspace/user/files/C4ED2070-BDA5-4329-904D-08453A436DD4-photo-5F13E3A2-9CCF-421B-BE1D-B85E2F94A963.jpg';
  assert.equal(md5(reupload), '4a353ec50f8452a5233e3238756d3b05', 'the border upload md5 is as recorded');
  assert.equal(md5(original), '59b8de90c0f72bbfdb76e9e7c3e96587', 'the Rider floors md5 is as recorded');
  assert.ok(!existsSync(join(REPO, 'public/textures/mall/lava-borders.jpg')),
    'the re-upload was NOT copied into the tree as a second file');
  const entry = textureById(MALL_BORDER_TEXTURE_ID);
  assert.equal(entry.id, 'ghost-rider-lava-floors', 'the border id IS the Rider floors entry');
  assert.equal(entry.file, '/textures/ghost-rider/lava-floors.jpg');
  assert.equal(entry.status, 'current');
  assert.equal(entry.md5, '59b8de90c0f72bbfdb76e9e7c3e96587', 'the entry md5 is the Rider file');
  assert.equal(md5(join(REPO, 'public', entry.file)), entry.md5, 'tree file matches the entry');
  assert.ok(entry.use.includes('Hermes Mall'), 'the entry records the second use: the mall borders');
});

test('wraps: the border texture id resolves through the catalog', () => {
  assert.equal(MALL_BORDER_TEXTURE_ID, 'ghost-rider-lava-floors');
  assert.equal(mallBorderTexturePath(), texturePath('ghost-rider-lava-floors'));
  assert.equal(mallBorderTexturePath(), '/textures/ghost-rider/lava-floors.jpg');
});

test('wraps: the border loader mirrors S+T, sRGB, honours the repeat', () => {
  let loadedUrl = null;
  const loader = { load: (url) => { loadedUrl = url; return stubTexture(); } };
  const beam = mallBorderTexture(THREE, loader, '/textures/ghost-rider/lava-floors.jpg', MALL_BORDER_BEAM_REPEAT);
  assert.equal(loadedUrl, '/textures/ghost-rider/lava-floors.jpg', 'loads the catalog path');
  assert.equal(beam.wrapS, THREE.MirroredRepeatWrapping, 'mirrored in S');
  assert.equal(beam.wrapT, THREE.MirroredRepeatWrapping, 'mirrored in T');
  assert.equal(beam.colorSpace, THREE.SRGBColorSpace, 'sRGB photo decode');
  assert.deepEqual([beam.repeat.x, beam.repeat.y], [18, 1], 'beam: ~1 m tiles along the 18.6 m beam');
  const post = mallBorderTexture(THREE, loader, '/textures/ghost-rider/lava-floors.jpg', MALL_BORDER_POST_REPEAT);
  assert.deepEqual([post.repeat.x, post.repeat.y], [1, 7], 'post: ~1 m tiles up the 7.2 m post');
});

test('wraps: the spiral is slow, and the flow signs spiral around the frame', () => {
  assert.equal(MALL_BORDER_SPIRAL, 0.02, 'one tile (~1 m) every 50 s — slow');
  // A falling offset moves the pattern toward +U/+V (pattern position =
  // (sample - offset) / repeat): beam offset.x falls -> the pattern
  // travels +U, left to right across the top beam; post offset.y falls
  // -> the pattern travels +V, up the left post. The right post is
  // X-flipped in MallWorld, so the same fall reads as DOWN there.
  assert.deepEqual(MALL_BORDER_SPIRAL_BEAM, { x: -0.02, y: 0 }, 'beam: offset.x falls (left to right)');
  assert.deepEqual(MALL_BORDER_SPIRAL_POST, { x: 0, y: -0.02 }, 'post: offset.y falls (up the left post)');
  assert.equal(MALL_BORDER_BEAM_REPEAT.x, 18, 'beam tiles match the 18.6 m storefront beam');
  assert.equal(MALL_BORDER_POST_REPEAT.y, 7, 'post tiles match the 7.2 m post');
});

test('MallWorld: the flat magenta frame material is gone; beams + posts wear lava', () => {
  assert.ok(!/\bframeMat\b/.test(MALL_WORLD),
    'no bare frameMat remains (the flat magenta MeshBasicMaterial is gone)');
  assert.ok(MALL_WORLD.includes("import { makeLavaRockMaterial, scrollLava } from '@/lib/textures/lava-rock'"),
    'the shared Rider light-effect helpers are imported');
  assert.ok(MALL_WORLD.includes('makeLavaRockMaterial(THREE, frameBeamTex, { repeat: MALL_BORDER_BEAM_REPEAT })'), 'beam material is lava, tiled (18,1)');
  assert.ok(MALL_WORLD.includes('makeLavaRockMaterial(THREE, framePostTex, { repeat: MALL_BORDER_POST_REPEAT })'), 'post material is lava, tiled (1,7)');
  assert.ok(MALL_WORLD.includes('frameBeamMat.fog = false'), 'beam keeps the neon fog:false');
  assert.ok(MALL_WORLD.includes('framePostMat.fog = false'), 'post keeps the neon fog:false');
  assert.ok(MALL_WORLD.includes('frameBeamMat.userData.shared = true'), 'beam material is shared');
  assert.ok(MALL_WORLD.includes('framePostMat.userData.shared = true'), 'post material is shared');
  // The frame beams (storefront top beam, in-fill top beam, cell top
  // edge) wear the beam material; the posts wear the post material.
  // The two doorway arches wear it too now (Merlin, Dec 5 ~18:25 —
  // every magenta border): the old count pinned 4 beam meshes; the
  // pink-border rule adds the doorway arch + the return arch.
  assert.equal((MALL_WORLD.match(/frameBeamMat\)/g) || []).length, 6,
    'beam material on the 6 beam meshes: storefront top beam + in-fill top beam + 2 cell top-edge beams + doorway arch + return arch');
  assert.ok(MALL_WORLD.includes('new THREE.BoxGeometry(0.25, H + 0.2, 0.3), framePostMat'),
    'side posts wear the post material');
  // The doorway arch + return arch wear the beam lava now (Merlin,
  // Dec 5 ~18:25 — every magenta border): the old assert pinned the
  // arch's magenta emissive identity; the pink-border rule supersedes
  // it. The glow discs keep their colours — they are light, not borders.
  assert.ok(MALL_WORLD.includes('new THREE.TorusGeometry(2.2, 0.14, 8, 40), frameBeamMat'),
    'both arches wear the beam lava');
});

test('MallWorld: the right post is X-flipped so one offset spirals both ways', () => {
  assert.equal((MALL_WORLD.match(/post\.rotation\.x = Math\.PI/g) || []).length, 2,
    'the right post is flipped in the storefront AND the in-fill builders');
  assert.ok(MALL_WORLD.includes('if (s === 1) post.rotation.x = Math.PI;'),
    'only the s = +1 post (the walker\'s right, both rows) is flipped');
});

test('MallWorld: update() spirals both border materials every frame', () => {
  assert.ok(MALL_WORLD.includes('scrollLava(frameBeamMat, 0.016, timeSec, MALL_BORDER_SPIRAL_BEAM);'),
    'the beam spirals every frame');
  assert.ok(MALL_WORLD.includes('scrollLava(framePostMat, 0.016, timeSec, MALL_BORDER_SPIRAL_POST);'),
    'the post spirals every frame');
});

test('the shared scroll helper moves the offsets the spiral assumes', () => {
  // scrollLava (lib/textures/lava-rock.js, shared with the Rider round):
  // a negative flow must DECREASE the offset (the spiral's falling
  // offset), and the emissive must breathe around the 0.5 base.
  const tex = stubTexture();
  const mat = { emissiveMap: tex, emissiveIntensity: LAVA_EMISSIVE_INTENSITY };
  scrollLava(mat, 10, 0, MALL_BORDER_SPIRAL_BEAM);
  assert.ok(Math.abs(tex.offset.x - 0.8) < 1e-9, 'beam offset.x falls 0.02 * 10s (mod 1)');
  assert.equal(tex.offset.y, 0, 'beam offset.y untouched');
  scrollLava(mat, 10, 0, MALL_BORDER_SPIRAL_POST);
  assert.ok(Math.abs(tex.offset.y - 0.8) < 1e-9, 'post offset.y falls 0.02 * 10s (mod 1)');
  const base = LAVA_EMISSIVE_INTENSITY;
  scrollLava(mat, 0, Math.PI / 12, MALL_BORDER_SPIRAL_BEAM);
  assert.ok(Math.abs(mat.emissiveIntensity - base * 1.12) < 1e-9, 'emissive breathes +12% at the pulse peak');
});
