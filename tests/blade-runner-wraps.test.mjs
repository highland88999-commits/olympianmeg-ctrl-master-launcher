// tests/blade-runner-wraps.test.mjs — BLADE RUNNER building wraps (WRAPS part, Dec 6, 2026).
// Wrap specs deterministic per seed, mirrored on every face, no
// pure-black materials; the scene mounts the wraps and routes signs +
// windows through facePoint (the old math buried ~half the windows
// inside the boxes and faced the ±x signs into the building).
// Run: node --test tests/blade-runner-wraps.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CITIES,
  makeCityBuildings,
  makeWorld,
} from '../lib/blade-runner/world.js';
import {
  WRAP_LIT_RATIO,
  WRAP_PALETTE,
  WRAP_REPEAT_Y,
  WRAP_TEXTURE_COLS,
  WRAP_TEXTURE_ROWS,
  WRAP_VARIANTS,
  facePoint,
  isPureBlack,
  makeBuildingWraps,
  secondTallestBuilding,
  wrapHeightBucket,
  wrapPaletteHasNoPureBlack,
  wrapWarmBias,
} from '../lib/blade-runner/wraps.js';

const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const wrapsSrc = readFileSync('lib/blade-runner/wraps.js', 'utf8');

// --- wrap specs: deterministic, one per building, mirrored ----------------

test('wrap specs are deterministic per seed', () => {
  for (const city of CITIES) {
    const buildings = makeCityBuildings(city);
    const fake = { ...city, buildings };
    assert.deepEqual(makeBuildingWraps(fake), makeBuildingWraps(fake));
  }
  const w = makeWorld();
  const w2 = makeWorld();
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(makeBuildingWraps(w.cities[i]), makeBuildingWraps(w2.cities[i]));
  }
});

test('every building gets a wrap on all four faces', () => {
  const w = makeWorld();
  let totalFaces = 0;
  for (const city of w.cities) {
    const specs = makeBuildingWraps(city);
    assert.equal(specs.length, city.buildings.length, `${city.key}: one wrap per building`);
    for (const s of specs) {
      assert.ok(WRAP_VARIANTS.includes(s.variant), `known variant: ${s.variant}`);
      assert.deepEqual(s.faces, [0, 1, 2, 3], `${s.id}: mirrored in every edge`);
      assert.equal(s.bucket, wrapHeightBucket(city.buildings.find((b) => b.id === s.id).h));
      totalFaces += s.faces.length;
    }
    // 2049 sparse feel, not a uniform grid: all three variants appear.
    const variants = new Set(specs.map((s) => s.variant));
    assert.deepEqual([...variants].sort(), ['dark', 'dense', 'mixed'], `${city.key}: all three variants in play`);
  }
  assert.equal(totalFaces, w.cities.reduce((a, c) => a + c.buildings.length * 4, 0));
  assert.ok(totalFaces >= 1700, `the whole skyline is wrapped: ${totalFaces} faces`);
});

test('height buckets keep a ~3 m floor on any tower', () => {
  assert.deepEqual([wrapHeightBucket(30), wrapHeightBucket(54), wrapHeightBucket(55), wrapHeightBucket(109), wrapHeightBucket(110), wrapHeightBucket(170)], [0, 0, 1, 1, 2, 2]);
  assert.deepEqual(WRAP_REPEAT_Y, [1, 2, 4]);
  const w = makeWorld();
  for (const city of w.cities) {
    for (const b of city.buildings) {
      const bucket = wrapHeightBucket(b.h);
      const floors = WRAP_TEXTURE_ROWS * WRAP_REPEAT_Y[bucket];
      const floorH = b.h / floors;
      assert.ok(floorH >= 1.5 && floorH <= 3.5, `${b.id}: floor reads ${floorH.toFixed(2)} m, not stretched`);
      // Window columns: 8 across a 14–28 m face reads 1.75–3.5 m wide.
      const winW = b.w / WRAP_TEXTURE_COLS;
      assert.ok(winW >= 1.5 && winW <= 4, `${b.id}: window reads ${winW.toFixed(2)} m wide`);
    }
  }
});

test('warm-window bias follows the city temperature', () => {
  assert.ok(wrapWarmBias('teal') < wrapWarmBias('gold'), 'teal LA runs cool cyan');
  assert.ok(wrapWarmBias('gold') < wrapWarmBias('orange'), 'orange Vegas runs warmest');
  assert.equal(wrapWarmBias('unknown'), 0.6, 'unknown temperature falls back to mixed');
  const w = makeWorld();
  for (const city of w.cities) {
    for (const s of makeBuildingWraps(city)) {
      assert.equal(s.warmBias, wrapWarmBias(city.temp));
    }
  }
  // Lit ratios: dense stays brightest, dark stays mostly dead.
  assert.ok(WRAP_LIT_RATIO.dense > WRAP_LIT_RATIO.mixed && WRAP_LIT_RATIO.mixed > WRAP_LIT_RATIO.dark);
});

// --- no pure black -----------------------------------------------------------

test('no pure-black materials anywhere in the wraps', () => {
  assert.ok(!wrapsSrc.includes('#000000'), 'wraps.js: no #000000');
  assert.ok(!sceneSrc.includes('#000000'), 'world3d.js: no #000000');
  assert.ok(wrapPaletteHasNoPureBlack(), 'every palette colour is a tinted dark');
  assert.ok(isPureBlack('#000000') && isPureBlack('#000000'.toUpperCase()));
  assert.ok(!isPureBlack('#0b1016') && !isPureBlack('#171208') && !isPureBlack('#ffffff'));
  // The palette is all hex colours, all dark-tinted, none pure black.
  const walk = (v, out) => {
    if (typeof v === 'string') out.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach((x) => walk(x, out));
  };
  const colours = [];
  walk(WRAP_PALETTE, colours);
  assert.ok(colours.length >= 15, 'the palette is enumerated in one place');
  for (const c of colours) assert.match(c, /^#[0-9a-f]{6}$/i, `${c} is a hex colour`);
});

// --- face math: flush on the face, facing out --------------------------------

test('facePoint lands on the face with the outward normal (rot 0)', () => {
  const b = { x: 100, z: -50, w: 20, d: 28, h: 80, rot: 0 };
  const cases = [
    { face: 0, x: 100, z: -50 - 14 - 0.22, ry: Math.PI },
    { face: 1, x: 100, z: -50 + 14 + 0.22, ry: 0 },
    { face: 2, x: 100 - 10 - 0.22, z: -50, ry: -Math.PI / 2 },
    { face: 3, x: 100 + 10 + 0.22, z: -50, ry: Math.PI / 2 },
  ];
  for (const c of cases) {
    const p = facePoint(b, c.face, 0.22, 0);
    assert.ok(Math.abs(p.x - c.x) < 1e-9, `face ${c.face}: x ${p.x} ≈ ${c.x}`);
    assert.ok(Math.abs(p.z - c.z) < 1e-9, `face ${c.face}: z ${p.z} ≈ ${c.z}`);
    assert.ok(Math.abs(p.ry - c.ry) < 1e-9, `face ${c.face}: ry ${p.ry} ≈ ${c.ry}`);
  }
  // Along the face: a window 5 m off centre moves 5 m along the face.
  assert.ok(Math.abs(facePoint(b, 0, 0.22, 5).x - 105) < 1e-9, 'face 0 along moves in x');
  assert.ok(Math.abs(facePoint(b, 2, 0.22, -4).z - (-54)) < 1e-9, 'face 2 along moves in z');
  // Along clamps inside the face so nothing hangs past a corner.
  assert.ok(Math.abs(facePoint(b, 0, 0.22, 999).x - (100 + 9)) < 1e-9, 'along clamps to half-width minus 1');
});

test('facePoint rotates with the building and always faces out', () => {
  // A quarter turn: the -z face is now the -x face.
  const b = { x: 0, z: 0, w: 20, d: 28, h: 80, rot: Math.PI / 2 };
  const p = facePoint(b, 0, 0.22, 0);
  assert.ok(Math.abs(p.x - (-14.22)) < 1e-9, `rotated face 0 sits at -x: ${p.x}`);
  assert.ok(Math.abs(p.z) < 1e-9, `rotated face 0 centred in z: ${p.z}`);
  // General rule, every face, several yaws: the plane normal points
  // away from the building centre (dot product with the offset > 0),
  // and the point sits outside the footprint.
  const w = makeWorld();
  for (const city of w.cities) {
    for (const bld of city.buildings.slice(0, 20)) {
      for (let face = 0; face < 4; face++) {
        const pt = facePoint(bld, face, 0.22, 0);
        const dx = pt.x - bld.x;
        const dz = pt.z - bld.z;
        const nx = Math.sin(pt.ry);
        const nz = Math.cos(pt.ry);
        assert.ok(dx * nx + dz * nz > 0, `${bld.id} face ${face}: normal points out`);
        assert.ok(Math.hypot(dx, dz) >= Math.min(bld.w, bld.d) / 2 + 0.22 - 1e-9, `${bld.id} face ${face}: outside the box`);
      }
    }
  }
});

// --- second holo facade ------------------------------------------------------

test('secondTallestBuilding picks the runner-up', () => {
  assert.equal(secondTallestBuilding([]), null);
  assert.equal(secondTallestBuilding([{ h: 10 }]), null);
  const list = [{ id: 'a', h: 40 }, { id: 'b', h: 120 }, { id: 'c', h: 90 }, { id: 'd', h: 120 }];
  const second = secondTallestBuilding(list);
  assert.ok(second.h === 120 && second.id !== 'b' || second.h === 90, `runner-up is a 120 m twin or the 90 m tower: ${second.id}`);
  const w = makeWorld();
  for (const city of w.cities) {
    const s = secondTallestBuilding(city.buildings);
    assert.ok(s && s.h < city.tallest.h + 1e-9, `${city.key}: a real second tower for the second holo`);
    assert.ok(s.h >= 60, `${city.key}: the second holo hangs on a tall tower`);
  }
});

// --- the scene mounts the wraps ----------------------------------------------

test('the scene mounts wraps, textured signs, second holos, pad glow', () => {
  for (const piece of [
    'buildingWrapTexture',
    'makeBuildingWraps',
    'wrapSlots',
    'neonSignTexture',
    'map={signTex}',
    'awningTexture',
    'map={awnTex}',
    'wallaceTowerTexture',
    'vegasRuinTexture',
    // Merge: the second holo now reads city.secondTallest (computed
    // once in lib/blade-runner/world.js) instead of calling
    // secondTallestBuilding in the component — same building, one
    // computation. The helper still lives in world.js + wraps.js.
    'city.secondTallest',
    'mat2Ref',
    'StationPads',
    'tierTexs',
  ]) {
    assert.ok(sceneSrc.includes(piece), `world3d.js builds ${piece}`);
  }
  // The station pads glow in each city's own neon, not one flat yellow.
  assert.ok(sceneSrc.includes('city.neon[0]'), 'pad glow takes the city neon');
  // The old buried / backface-culled placement math is gone.
  assert.ok(!sceneSrc.includes('w.z - w.d / 2'), 'no window measured from the interior point');
  assert.ok(!sceneSrc.includes('w.x - w.w / 2'), 'no window measured from the interior point (x faces)');
  assert.ok(!sceneSrc.includes('pz = b.z - b.d / 2'), 'no sign measured from the raw face');
  assert.ok(!sceneSrc.includes("ry = Math.PI / 2; }"), 'no swapped ±x sign normal');
  // The pyramid texture is seeded now, not Math.random per mount.
  assert.ok(sceneSrc.includes('-PYRAMID'), 'pyramid texture seeded');
  assert.ok(!sceneSrc.includes("const lit = Math.random() < 0.55"), 'pyramid windows no longer random per mount');
  // Living light: the wraps breathe and the second holo has its own phase.
  assert.ok(sceneSrc.includes('setScalar(0.9 + 0.1'), 'wrap materials breathe');
  // Merge: the merged second holo flickers on environment's phase
  // (9.3 + 2.4, harder flicker + tex2 scroll) instead of wraps' 11.3 + 2.1.
  assert.ok(sceneSrc.includes('9.3 + 2.4'), 'second holo flickers on its own phase');
  // Wraps are instanced, not one mesh per building: the box fabric
  // keeps its per-instance colour and the wrap planes share textures.
  assert.ok(sceneSrc.includes('wrap-${city.key}-${key}'), 'one instanced mesh per wrap slot');
  assert.ok(sceneSrc.includes('setColorAt(i, _c)'), 'per-instance colour stays');
});
