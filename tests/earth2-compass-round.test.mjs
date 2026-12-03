// tests/earth2-compass-round.test.mjs — the Earth 2 compass +
// companion dino round (Merlin, Dec 2, 2026): Mars 2's compass
// strip adapted to Earth 2 (home GOLDEN, friends BLUE, Hammond
// SILVER, Transylvania RED, ocean TEAL at the nearest coast), the
// companion dino brought onto the wild dinos' movement path
// (leg gait, travel-facing, blob shadow), and the other flaws in
// the same video (toast/label overlap, yellow ground line, backpack
// dino rows, "1 souls", bare ground, the blue white spruce).
// Run: node tests/earth2-compass-round.test.mjs (from the repo root)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
// GLTFLoader touches `self` (browser global) and `Image` when it
// loads the embedded textures; node has neither, so stub both
// first. The stub image reports 1x1 and fires onload at once —
// enough for GLTFLoader's WebP support probe (it resolves
// image.height === 1) and for the texture load to settle. The
// texture decodes in the browser, not here; geometry still parses.
globalThis.self = globalThis;
globalThis.Image = class {
  constructor() { this.width = 0; this.height = 0; }
  set src(_v) {
    this.width = 1;
    this.height = 1;
    queueMicrotask(() => { if (typeof this.onload === 'function') this.onload(); });
  }
};
globalThis.URL.createObjectURL = () => 'blob:stub';
globalThis.URL.revokeObjectURL = () => {};
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  nearestOceanPoint,
  earth2CompassTargets,
  E2_COMPASS_OCEAN_HALF_M,
} from '../lib/earth2/compass-targets.js';
import { HAMMOND_NPC } from '../lib/earth2/museum.js';
import { draculaCourt, WORLD_HALF_M } from '../lib/earth2/world.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

// ── 1. Ocean target: the nearest point on the square rim ────────

test('nearestOceanPoint: inside the square, the nearest edge', () => {
  assert.equal(E2_COMPASS_OCEAN_HALF_M, WORLD_HALF_M, 'the rim is the world edge');
  assert.deepEqual(nearestOceanPoint({ x: 0, z: 0 }), { x: -700, z: 0 }, 'centre: all edges tie, west wins');
  assert.deepEqual(nearestOceanPoint({ x: 650, z: 100 }), { x: 700, z: 100 }, 'near the east edge');
  assert.deepEqual(nearestOceanPoint({ x: -100, z: -680 }), { x: -100, z: -700 }, 'near the north edge');
  assert.deepEqual(nearestOceanPoint({ x: 200, z: 690 }), { x: 200, z: 700 }, 'near the south edge');
});

test('nearestOceanPoint: outside the square, clamped back onto the rim', () => {
  assert.deepEqual(nearestOceanPoint({ x: 900, z: 100 }), { x: 700, z: 100 }, 'past the east rim');
  assert.deepEqual(nearestOceanPoint({ x: -800, z: -800 }), { x: -700, z: -700 }, 'past the corner');
  assert.deepEqual(nearestOceanPoint({ x: 0, z: -750 }), { x: 0, z: -700 }, 'over the north sea');
});

test('nearestOceanPoint: on the rim, itself', () => {
  assert.deepEqual(nearestOceanPoint({ x: 700, z: 300 }), { x: 700, z: 300 });
  assert.deepEqual(nearestOceanPoint({ x: -700, z: -700 }), { x: -700, z: -700 });
});

// ── 2. Target list: home, friends, Hammond, Transylvania, ocean ─

test('earth2CompassTargets: all five kinds, in order', () => {
  const targets = earth2CompassTargets({
    home: { x: 10, z: 20 },
    friends: [
      { user_id: 'f1', display_name: 'Devan', username: 'devan', x: 100, z: 200 },
      { user_id: 'f2', username: 'no-name', x: -50, z: -60 },
    ],
    position: { x: 0, z: 0 },
  });
  assert.deepEqual(targets.map((t) => t.kind), ['home', 'friend', 'friend', 'hammond', 'transylvania', 'ocean']);
  assert.equal(targets[0].id, 'home');
  assert.deepEqual({ x: targets[0].x, z: targets[0].z }, { x: 10, z: 20 });
  assert.equal(targets[1].id, 'friend-f1');
  assert.equal(targets[1].name, 'Devan');
  assert.equal(targets[2].name, 'no-name', 'username falls back when no display name');
  assert.deepEqual({ x: targets[1].x, z: targets[1].z }, { x: 100, z: 200 });
});

test('earth2CompassTargets: Hammond stands at the museum, Transylvania at the castle', () => {
  const targets = earth2CompassTargets({ position: { x: 0, z: 0 } });
  const hammond = targets.find((t) => t.kind === 'hammond');
  assert.deepEqual(
    { x: hammond.x, z: hammond.z },
    { x: HAMMOND_NPC.stand.x, z: HAMMOND_NPC.stand.z },
    'Hammond — Royal Tyrrell Museum, Drumheller',
  );
  const transylvania = targets.find((t) => t.kind === 'transylvania');
  const court = draculaCourt();
  assert.deepEqual(
    { x: transylvania.x, z: transylvania.z },
    { x: court.castle.x, z: court.castle.z },
    'Transylvania — Castle Dracula, South Pole parcel E2-2476',
  );
});

test('earth2CompassTargets: no ocean without a pose; no home/friends when unknown', () => {
  const bare = earth2CompassTargets({});
  assert.deepEqual(bare.map((t) => t.kind), ['hammond', 'transylvania'], 'the fixed places always show');
  const withPose = earth2CompassTargets({ position: { x: 650, z: 100 } });
  const ocean = withPose.find((t) => t.kind === 'ocean');
  assert.deepEqual({ x: ocean.x, z: ocean.z }, { x: 700, z: 100 }, 'the ocean is the nearest coast');
});

// ── 3. The strip: Earth 2's markers and colours ────────────────

test('Earth2Compass: five marker colours — gold home, blue friends, silver Hammond, red Transylvania, teal ocean', () => {
  const src = read('components/earth2/Earth2Compass.jsx');
  assert.ok(src.includes("home: '#ffd97a'"), 'home GOLDEN');
  assert.ok(src.includes("friend: '#7fd4ff'"), 'friends BLUE');
  assert.ok(src.includes("hammond: '#d7dde8'"), 'Hammond SILVER');
  assert.ok(src.includes("transylvania: '#ff6b6b'"), 'Transylvania RED');
  assert.ok(src.includes("ocean: '#5eead4'"), 'ocean TEAL');
  assert.ok(src.includes("from '@/lib/mars2/compass'"), 'the strip reuses Mars 2 compass math — one shared implementation');
  assert.ok(src.includes('earth2CompassTargets'), 'the targets come from the Earth 2 targets module');
  assert.ok(src.includes('E2_COMPASS_H_PX = 46'), '46 px strip, like Mars 2');
  assert.ok(src.includes('E2_COMPASS_TOP_OFFSET_PX = 54'), 'top controls drop 54 px');
});

// ── 4. The world: compass wiring, companion gait, highlight ────

test('Earth2World: pose reporting, panel clamp and notice/steal moves', () => {
  const src = read('components/earth2/Earth2World.jsx');
  assert.ok(src.includes('camera.getWorldDirection(poseDir)'), 'the pose reads the CAMERA heading, not the walker');
  assert.ok(src.includes('setPose({ headingDeg, x: walker.x, z: walker.z })'), 'the pose reaches the strip');
  assert.ok(src.includes('<Earth2Compass'), 'the strip renders in the stage');
  assert.ok(src.includes('E2_COMPASS_TOP_OFFSET_PX + 8'), 'the panel clamp clears the strip');
  assert.ok(src.includes('bottom-[6rem]'), 'the notice moved to bottom-centre — off the creature labels');
  assert.ok(src.includes('top-[3.5rem]'), 'the steal button sits just under the strip');
});

test('Earth2World: companion dino on the wild path — facing, gait, shadow', () => {
  const src = read('components/earth2/Earth2World.jsx');
  assert.ok(src.includes('spin.rotation.y = allyFacingYaw'), 'spawnAlly measures the model facing and sets it (no more moonwalking)');
  assert.ok(src.includes('allyGaitStep(ally, step)'), 'the ally walks with the wild stride, bob and pitch');
  assert.ok(src.includes('relaxLegs(ally)'), 'idle allies settle back to bind pose');
  assert.ok(src.includes('makeBlobShadow(0.55 * adultScaleM)'), 'the ally wears a blob shadow');
  assert.ok(src.includes('root.add(makeBlobShadow(0.55 * entry.scaleM))'), 'the wild dinos wear one too');
});

test('Earth2World: parcel highlight dashed, subtle, hugging the ground', () => {
  const src = read('components/earth2/Earth2World.jsx');
  assert.ok(src.includes('LineDashedMaterial'), 'dashed, not solid — a boundary, not a scratch');
  assert.ok(src.includes('opacity: 0.5'), 'half the old opacity');
  assert.ok(src.includes('heightAt(x, z) + 0.12'), '0.12 m above the ground, not 0.35');
  assert.ok(src.includes('highlight.computeLineDistances()'), 'dashes need line distances');
});

test('Earth2World: white spruce override — Earth 2 only', () => {
  const src = read('components/earth2/Earth2World.jsx');
  const lib = read('lib/earth2/staged-objects.js');
  assert.ok(
    lib.includes("'e010-white-spruce': '/models/earth2/white-spruce-fixed.glb'"),
    'the blue-textured spruce swaps for the corrected local GLB — the path lives in lib (isolation law)',
  );
  assert.ok(!src.includes('/models/earth2'), 'no hard-coded public path in the scene — the sealed door only');
  assert.ok(src.includes('STAGED_SOURCE_OVERRIDES'), 'the scene applies the lib override');
  assert.ok(src.includes('STAGED_SOURCE_OVERRIDES[p.assetId]'), 'the override applies at grouping, before the bases load');
});

test('Earth2World: ground life near the spawn', () => {
  const src = read('components/earth2/Earth2World.jsx');
  assert.ok(src.includes('extraFoliage'), 'extra cover near the spawn');
  assert.ok(src.includes("slug: coverSlugs[Math.floor(brng() * coverSlugs.length)]"), 'fern-ground-cover / club-moss');
  assert.ok(src.includes("slug: tallSlugs[Math.floor(brng() * tallSlugs.length)]"), 'tree-fern / cycad-palm');
  assert.ok(src.includes('Math.abs(unit.parcel.col - spawnParcel.col)'), 'within 2 parcels of the spawn');
});

// ── 5. The page: friends fetch + compass props ──────────────────

test('earth-2 page: friends fetch once the gate opens, props passed down', () => {
  const src = read('app/earth-2/page.jsx');
  assert.ok(src.includes('/api/friends/of?user_id='), 'friends come from the existing friends route — no new SQL');
  assert.ok(src.includes('compassHome={compassHome}'), 'home passed to the world');
  assert.ok(src.includes('compassFriends={compassFriends}'), 'friends passed to the world');
  assert.ok(src.includes('parcelCenterWorld(homeParcel)'), 'home is the home parcel centre');
});

// ── 6. Backpack: dino rows + souls plural ───────────────────────

test('BackpackHud: dino note on its own line; 1 soul, N souls', () => {
  const src = read('components/backpack/BackpackHud.jsx');
  assert.ok(
    src.includes("{isDino && <span style={{ display: 'block', fontSize: 11, opacity: 0.7 }}>{dinoNote}{dinoHint}</span>}"),
    'the note + hint sit under the name instead of wrapping mid-phrase after it',
  );
  assert.ok(
    src.includes("trophies.souls === 1 ? 'soul' : 'souls'"),
    '1 soul, not 1 souls',
  );
});

// ── 7. The fixed white spruce GLB ───────────────────────────────

test('white-spruce-fixed.glb: valid GLB, decodes, same geometry as the original', async () => {
  const path = join(ROOT, 'public/models/earth2/white-spruce-fixed.glb');
  assert.ok(existsSync(path), 'the corrected GLB ships in the repo');
  const buf = readFileSync(path);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'GLB magic');
  assert.equal(buf.readUInt32LE(4), 2, 'GLB version 2');
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  assert.equal(json.meshes.length, 1, 'one mesh, like the original');
  assert.ok(json.images && json.images.length >= 1, 'carries its texture');

  const gltf = await loader.parseAsync(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '',
  );
  const group = gltf.scene;
  let verts = 0;
  let tris = 0;
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const p = o.geometry.attributes.position;
    verts += p.count;
    tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      box.expandByPoint(v);
    }
  });
  // The original's geometry, verified Dec 2 against the live
  // Supabase file (e010-white-spruce.glb, 267,676 bytes): same
  // verts, same tris, same bounds — the hue-shift touched only
  // the texture. If a rebuild changes the shape, this fails on
  // purpose.
  assert.equal(verts, 16419, '16,419 verts, unchanged');
  assert.equal(tris, 11389, '11,389 tris, unchanged');
  const size = new THREE.Vector3();
  box.getSize(size);
  const close = (a, b) => Math.abs(a - b) < 0.001;
  assert.ok(close(size.x, 1.3407) && close(size.y, 2) && close(size.z, 1.2685), `bounds unchanged, got [${size.x}, ${size.y}, ${size.z}]`);
});
