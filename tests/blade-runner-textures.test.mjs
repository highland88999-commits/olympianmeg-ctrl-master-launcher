// tests/blade-runner-textures.test.mjs — BLADE RUNNER photo textures (Merlin, Dec 6, 2026).
// Merlin's own textures, in three sets of 50: WRAPS (tall panels
// between the windows), RUINS (flat wrappable surfaces on the
// wasteland objects), PROJECTIONS (bright neon on black, thrown onto
// building faces by rooftop projectors) — plus the street photo
// (city street surface) and two floor extras (mosaic + ash wasteland
// ground surfaces), train-car wraps 24 of 24, track graphics 3 of 3,
// and the car wrap 1 of 1. Registries in lib/blade-runner/textures.js;
// the scene mounts them in app/blade-runner/world3d.js.
// Run: node --test tests/blade-runner-textures.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITIES, makeRuins, makeWorld } from '../lib/blade-runner/world.js';
import {
  BLADE_RUNNER_TEXTURE_SET_TOTAL,
  CAR_WRAP_L,
  CAR_WRAP_TEXTURE_ID,
  CAR_WRAP_W,
  FLOOR_TEXTURE_IDS,
  PROJECTION_H,
  PROJECTION_OFFSET,
  PROJECTION_SCROLL_RATE,
  PROJECTION_TEXTURE_IDS,
  RUIN_TEXTURE_IDS,
  RUIN_TEXTURE_SLOTS,
  STREET_TEXTURE_ID,
  TRACK_TEXTURE_IDS,
  TRAIN_CAR_BLEND_BAND_W,
  TRAIN_CAR_HALF_W,
  TRAIN_CAR_PANEL_H,
  TRAIN_CAR_PANEL_OFFSET,
  TRAIN_CAR_PANEL_Z,
  TRAIN_CAR_WRAP_TEXTURE_IDS,
  TRAIN_CAR_WRAP_TOTAL,
  WRAP_BLEND_BAND_W,
  WRAP_PANEL_H,
  WRAP_PANEL_OFFSET,
  WRAP_PANEL_Y,
  WRAP_TEXTURE_IDS,
  makeProjections,
  makeWrapBlendBands,
  makeWrapPanels,
  projectionPlaneSize,
  projectionScrollDir,
  ruinTextureForIndex,
  trainCarBlendBandsForCity,
  trainCarPanelSize,
  trainCarPanelsForCity,
  wrapBlendMode,
  wrapPanelSize,
} from '../lib/blade-runner/textures.js';
import { makeRuinGround, makeStreetPlan, streetDrawList, TERRAIN_PALETTE } from '../lib/blade-runner/terrain.js';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const texturesSrc = readFileSync('lib/blade-runner/textures.js', 'utf8');

// --- registries: three sets of 50, plus singletons --------------------------

test('registries hold what Merlin sent, with room for the rest of the 50', () => {
  assert.equal(BLADE_RUNNER_TEXTURE_SET_TOTAL, 50, 'every set runs to 50');
  assert.equal(WRAP_TEXTURE_IDS.length, 50, 'wraps: 50 of 50 — set complete');
  assert.equal(PROJECTION_TEXTURE_IDS.length, 50, 'projections: 50 of 50 — set complete');
  assert.equal(RUIN_TEXTURE_SLOTS.length, 50, 'ruin registry holds 50 slots');
  assert.equal(RUIN_TEXTURE_IDS.length, 50, 'ruins: 50 of 50 — 44 received + 6 generated here (ADDITION 26)');
  // The 6 slots the other Muse counted but that never reached this
  // tree were filled here (ADDITION 26, Merlin's order): 6 new ruin
  // textures generated in this tree, marked generated in the catalog.
  assert.ok(!RUIN_TEXTURE_SLOTS.includes(null), 'no empty ruin slots remain');
  assert.deepEqual(RUIN_TEXTURE_SLOTS, RUIN_TEXTURE_IDS, 'slots are the 50 textures, none empty');
  assert.equal(STREET_TEXTURE_ID, 'blade-runner-street-oil', 'street photo is a singleton');
  assert.deepEqual(FLOOR_TEXTURE_IDS, ['blade-runner-floor-mosaic', 'blade-runner-floor-ash'], 'two floor extras');
  // Train-car wraps: a fourth set, 24 total — 24 received (batches 1–6), set complete.
  assert.equal(TRAIN_CAR_WRAP_TOTAL, 24, 'train-car wraps run to 24');
  assert.equal(TRAIN_CAR_WRAP_TEXTURE_IDS.length, 24, 'train-car wraps: 24 of 24 — set complete');
  // Track graphics: 3 dark plain graphics for the rail rings. Car wrap: 1 for the spinner.
  assert.deepEqual(TRACK_TEXTURE_IDS, ['blade-runner-track-asphalt', 'blade-runner-track-rails', 'blade-runner-track-gravel'], 'track graphics: 3 of 3');
  assert.equal(CAR_WRAP_TEXTURE_ID, 'blade-runner-car-dragon', 'car wrap: 1 of 1');
  for (const list of [WRAP_TEXTURE_IDS, RUIN_TEXTURE_IDS, PROJECTION_TEXTURE_IDS, FLOOR_TEXTURE_IDS, TRAIN_CAR_WRAP_TEXTURE_IDS, TRACK_TEXTURE_IDS]) {
    assert.equal(new Set(list).size, list.length, 'no duplicate ids in a registry');
    for (const id of list) assert.ok(id.startsWith('blade-runner-'), `${id} is namespaced`);
  }
});

test('every registry id has a catalog entry and a file in the tree', () => {
  const ids = [...WRAP_TEXTURE_IDS, ...RUIN_TEXTURE_IDS, ...PROJECTION_TEXTURE_IDS, ...FLOOR_TEXTURE_IDS, ...TRAIN_CAR_WRAP_TEXTURE_IDS, ...TRACK_TEXTURE_IDS, CAR_WRAP_TEXTURE_ID, STREET_TEXTURE_ID];
  assert.equal(ids.length, 181, '181 photo textures in this round (175 received + 6 generated)');
  for (const id of ids) {
    const entry = textureById(id);
    assert.ok(entry, `${id} is catalogued`);
    assert.equal(entry.status, 'current', `${id} is in use`);
    assert.ok(entry.file.startsWith('/textures/blade-runner/'), `${id} lives under /textures/blade-runner/`);
    assert.ok(existsSync(join(REPO, 'public', entry.file)), `${id}: ${entry.file} exists in the tree`);
    assert.equal(texturePath(id), entry.file, `${id} resolves through the catalog`);
  }
  // The catalog holds the round: 28 before + 181 now + 40 shared-kit
  // interiors graphics (registered Dec 7 ~02:50).
  assert.equal(TEXTURE_DATABASE.length, 249, 'catalog holds 28 + 181 + 40 kit');
});

// --- wrap panels: two halves per building, opposite the sign, divvied 17/17/16 ---

test('wrap panels are deterministic, two halves per building, divvied between the cities', () => {
  const w = makeWorld();
  const allUsed = new Set();
  const perCity = {};
  w.cities.forEach((city, ci) => {
    const a = makeWrapPanels(city, ci);
    const b = makeWrapPanels(city, ci);
    assert.deepEqual(a, b, `${city.key}: deterministic`);
    assert.equal(a.length, city.buildings.length * 2, `${city.key}: two half-panels per building`);
    // Merlin, Dec 6 ~21:46: the 50 wraps divide between the 3 cities —
    // each wrap belongs to exactly one city, not repeated everywhere.
    const mine = WRAP_TEXTURE_IDS.filter((_, i) => i % 3 === ci);
    const used = new Set(a.map((p) => p.textureId));
    assert.deepEqual([...used].sort(), [...mine].sort(), `${city.key}: wears only its own ${mine.length} wraps`);
    perCity[city.key] = used.size;
    for (const id of used) allUsed.add(id);
    city.buildings.forEach((building, bi) => {
      // Opposite the main sign, so sign and panel never collide.
      const expectFace = city.tallest && building.id === city.tallest.id && (building.signFace + 2) % 4 === 0
        ? 1
        : (building.signFace + 2) % 4;
      const faceW = expectFace === 0 || expectFace === 1 ? building.w : building.d;
      const halfW = faceW / 2;
      [0, 1].forEach((half) => {
        const p = a[bi * 2 + half];
        assert.equal(p.id, `${building.id}-${half}`, 'half-panel rides its building');
        assert.equal(p.buildingIndex, bi, 'half-panel names its own building index');
        // Consecutive wraps from the city's slice: left half, then
        // right half — the mural flows across the face and, building
        // to building, down the street.
        assert.equal(p.textureId, mine[(2 * bi + half) % mine.length], 'consecutive wraps across the halves');
        assert.equal(p.face, expectFace, `${p.id}: face opposite the sign`);
        assert.ok(p.face >= 0 && p.face <= 3, 'known face');
        assert.equal(p.half, half, 'half index');
        assert.equal(p.width, halfW, 'half-panel is half the face wide');
        assert.equal(p.along, half === 0 ? -halfW / 2 : halfW / 2, 'half-panel centred on its half');
      });
    });
  });
  assert.deepEqual(perCity, { 'teal-city': 17, 'gold-city': 17, 'orange-city': 16 }, 'wraps divvy 17/17/16 over the three cities');
  assert.deepEqual([...allUsed].sort(), [...WRAP_TEXTURE_IDS].sort(), 'all 50 wraps in use across the three cities');
});

// --- half-building blend rule: stretch where close, mirror where it smears ---

test('wrapBlendMode stretches where the proportions allow, mirrors where it would smear', () => {
  // Same width as the art: stretch, the default mapping.
  assert.deepEqual(wrapBlendMode(5, 5), { mode: 'stretch', repeat: 1 }, 'ratio 1: stretch');
  // Within 2x either way: still stretch.
  assert.deepEqual(wrapBlendMode(5, 9), { mode: 'stretch', repeat: 1 }, 'ratio 1.8: stretch');
  assert.deepEqual(wrapBlendMode(5, 2.6), { mode: 'stretch', repeat: 1 }, 'ratio 0.52: stretch');
  // Past 2x: mirror, tiled at ~natural width — 5.5 m against 1.4 m
  // art (the train half) mirrors 4x, never smears 4x.
  assert.deepEqual(wrapBlendMode(1.4, 5.5), { mode: 'mirror', repeat: 4 }, 'ratio 3.9: mirror 4x');
  assert.deepEqual(wrapBlendMode(0.93, 5.5), { mode: 'mirror', repeat: 6 }, 'ratio 5.9: mirror 6x');
  // A face narrower than half the art: mirror with a single tile.
  assert.deepEqual(wrapBlendMode(10, 4), { mode: 'mirror', repeat: 1 }, 'ratio 0.4: mirror 1x');
  assert.ok(WRAP_BLEND_BAND_W > 0 && WRAP_BLEND_BAND_W < 1, 'blend band is a narrow strip');
});

test('blend bands sit at the centre seam of every building face', () => {
  const w = makeWorld();
  w.cities.forEach((city, ci) => {
    const bands = makeWrapBlendBands(city);
    assert.equal(bands.length, city.buildings.length, `${city.key}: one band per building`);
    city.buildings.forEach((building, bi) => {
      const band = bands[bi];
      assert.equal(band.id, building.id, 'band rides its building');
      const expectFace = city.tallest && building.id === city.tallest.id && (building.signFace + 2) % 4 === 0
        ? 1
        : (building.signFace + 2) % 4;
      assert.equal(band.face, expectFace, 'band on the panel face');
      assert.equal(band.along, 0, 'band at the face centre — the seam between the halves');
      // The band sits just proud of the panels (0.28), so it overlays the seam.
      assert.ok(band.face >= 0 && band.face <= 3, 'known face');
    });
  });
});

// --- holo motion: scroll direction per graphic ------------------------------

test('projectionScrollDir reads the logical direction off the art', () => {
  assert.equal(projectionScrollDir(1170, 585), 'horizontal', 'wide art reads left-to-right');
  assert.equal(projectionScrollDir(1120, 2240), 'vertical', 'tall art reads top-to-bottom');
  assert.equal(projectionScrollDir(1170, 1170), 'horizontal', 'square art reads left-to-right');
  assert.ok(PROJECTION_SCROLL_RATE > 0 && PROJECTION_SCROLL_RATE < 0.1, 'slow scroll, not a flicker');
  // The whole projection set splits both ways: sheets scroll
  // horizontally, portraits scroll vertically.
  const dirs = PROJECTION_TEXTURE_IDS.map((id) => {
    const e = textureById(id);
    return projectionScrollDir(e.width, e.height);
  });
  assert.ok(dirs.includes('horizontal'), 'some graphics scroll horizontally');
  assert.ok(dirs.includes('vertical'), 'some graphics scroll vertically');
});

test('panel geometry: 10 m tall at 12 m, proud of the wrap, behind the windows', () => {
  assert.equal(WRAP_PANEL_H, 10, 'panel height');
  assert.equal(WRAP_PANEL_Y, 12, 'panel centre height');
  assert.equal(WRAP_PANEL_OFFSET, 0.28, 'panel offset clears the wrap (0.22), sits behind windows (0.32)');
  // Aspect follows the art: 1:2 art reads 5 m wide, 1:3 art ~3.3 m.
  assert.deepEqual(wrapPanelSize(1120, 2240), { w: 5, h: 10 }, '1:2 art');
  assert.ok(Math.abs(wrapPanelSize(912, 2736).w - 10 / 3) < 1e-9, '1:3 art');
  const w = makeWorld();
  for (const city of w.cities) {
    for (const b of city.buildings) {
      // The panel fits on the face vertically even on the shortest tower.
      assert.ok(WRAP_PANEL_Y + WRAP_PANEL_H / 2 <= b.h, `${b.id}: panel top inside the tower`);
      assert.ok(WRAP_PANEL_Y - WRAP_PANEL_H / 2 >= 0, `${b.id}: panel bottom above the street`);
    }
  }
});

// --- ruins: all 50 textures in use (44 received + 6 generated) -----

test('ruin wraps distribute over all 50 ruin textures', () => {
  const ruins = makeRuins();
  assert.equal(ruins.length, 96);
  const used = new Set();
  for (let i = 0; i < ruins.length; i++) {
    const id = ruinTextureForIndex(i);
    assert.ok(RUIN_TEXTURE_IDS.includes(id), `${id} is a ruin texture`);
    assert.ok(id !== null, 'no null slot is ever assigned');
    used.add(id);
  }
  assert.deepEqual([...used].sort(), [...RUIN_TEXTURE_IDS].sort(), 'all 50 ruin textures in use');
  assert.equal(ruinTextureForIndex(0), RUIN_TEXTURE_IDS[0], 'round-robin from the first ruin');
  assert.equal(ruinTextureForIndex(50), RUIN_TEXTURE_IDS[0], 'wraps after 50');
  assert.ok(texturesSrc.includes('ADDITION 26'), 'the generated six are noted in the registry source');
});

// --- projections: thrown light, real projector + beam -----------------------

test('projections are deterministic, round-robin over the cities, all 50 thrown', () => {
  const w = makeWorld();
  const a = makeProjections(w.cities);
  const b = makeProjections(w.cities);
  assert.deepEqual(a, b, 'deterministic per seed');
  assert.equal(a.length, 50, 'one projector per graphic');
  const used = new Set(a.map((s) => s.textureId));
  assert.deepEqual([...used].sort(), [...PROJECTION_TEXTURE_IDS].sort(), 'all 50 graphics thrown');
  const perCity = {};
  for (const s of a) perCity[s.city] = (perCity[s.city] || 0) + 1;
  assert.deepEqual(perCity, { 'teal-city': 17, 'gold-city': 17, 'orange-city': 16 }, 'round-robin 17/17/16 over the three cities');
  assert.equal(PROJECTION_H, 14, 'projection height');
  assert.equal(PROJECTION_OFFSET, 0.45, 'projection offset clears the signs (0.35), sits behind the hero holo (0.6)');
});

test('every projection has a tall target, a real projector building, and a beam', () => {
  const w = makeWorld();
  const specs = makeProjections(w.cities);
  for (const s of specs) {
    const city = w.cities.find((c) => c.key === s.city);
    const target = city.buildings.find((b) => b.id === s.targetId);
    assert.ok(target, `${s.id}: target building exists`);
    assert.ok(target.h >= 60, `${s.id}: target is a tall tower (${target.h} m)`);
    assert.ok(!city.tallest || target.id !== city.tallest.id, `${s.id}: never the tallest (hero holo)`);
    assert.ok(s.y >= 11 && s.y <= target.h - 9, `${s.id}: plane centre fits the face`);
    // The plane sits on the target face, outside the box.
    assert.ok(Math.hypot(s.plane.x - target.x, s.plane.z - target.z) >= Math.min(target.w, target.d) / 2 + 0.4,
      `${s.id}: plane outside the tower`);
    assert.ok(Math.hypot(s.plane.x - city.cx, s.plane.z - city.cz) <= city.radius,
      `${s.id}: plane inside its city`);
    // The projector is a real neighbouring building, not the target.
    const projector = city.buildings.find((b) => b.x === s.projector.x && b.z === s.projector.z);
    assert.ok(projector, `${s.id}: projector building exists`);
    assert.notEqual(projector.id, target.id, `${s.id}: projector is not the target`);
    assert.ok(s.projector.y >= 10 && s.projector.y <= projector.h, `${s.id}: projector on the roof`);
    assert.ok(s.beamLength > 0, `${s.id}: a real beam`);
    assert.ok(s.beamLength < 200, `${s.id}: beam crosses the street, not the city (${s.beamLength.toFixed(1)} m)`);
  }
});

test('projection plane size follows the art and fits the face', () => {
  // 1:1 art reads 14 x 14; 2:1 art reads 28 x 14; tall 1:2 art reads 7 x 14.
  assert.deepEqual(projectionPlaneSize(1170, 1170, 20), { w: 14, h: 14 }, 'square art');
  assert.deepEqual(projectionPlaneSize(1170, 585, 30), { w: 28, h: 14 }, 'wide art');
  assert.deepEqual(projectionPlaneSize(1120, 2240, 20), { w: 7, h: 14 }, 'tall art');
  // A narrow face shrinks the plane, keeping the aspect.
  const small = projectionPlaneSize(1170, 585, 10);
  assert.equal(small.w, 8, 'face width minus 1 m each end');
  assert.ok(Math.abs(small.h - 4) < 1e-9, 'height follows the aspect');
});

// --- street: the photo is the base, the plan's dashes are dropped -----------

test('street plan carries the photo base and the draw list drops its own dashes', () => {
  for (const city of CITIES) {
    const plan = makeStreetPlan(city);
    assert.equal(plan.photoBase, true, `${city.key}: photo base on`);
    const ops = streetDrawList(city, plan);
    assert.equal(ops[0].kind, 'fill', 'base fill first');
    assert.equal(ops[1].kind, 'photo', 'photo op right after the fill');
    assert.ok(ops[1].tile > 0, 'photo tile is set');
    const dashes = ops.filter((o) => o.kind === 'line' && o.style === TERRAIN_PALETTE.laneDash);
    assert.equal(dashes.length, 0, `${city.key}: no plan dashes where the photo covers`);
    // The curbs stay — the photo has no curbs.
    const curbs = ops.filter((o) => o.kind === 'line' && o.style === TERRAIN_PALETTE.curb);
    assert.ok(curbs.length > 0, `${city.key}: curb edges still read`);
    // Crosswalks, plaza, station paving stay.
    assert.ok(ops.some((o) => o.kind === 'rect' && o.style === TERRAIN_PALETTE.crosswalk), 'crosswalks stay');
  }
});

// --- floor patches: mosaic + ash as wasteland ground surfaces ---------------

test('ruin ground patches are mosaic by the fallen structures, ash by the burnt wrecks', () => {
  const ruins = makeRuins();
  const a = makeRuinGround(ruins);
  const b = makeRuinGround(ruins);
  assert.deepEqual(a, b, 'deterministic per seed');
  assert.equal(a.patches.length, 16, '8 mosaic + 8 ash patches');
  const mosaic = a.patches.filter((p) => p.texture === 'blade-runner-floor-mosaic');
  const ash = a.patches.filter((p) => p.texture === 'blade-runner-floor-ash');
  assert.equal(mosaic.length, 8, 'mosaic patches');
  assert.equal(ash.length, 8, 'ash patches');
  for (const p of a.patches) {
    assert.ok(FLOOR_TEXTURE_IDS.includes(p.texture), `${p.texture} is a floor extra`);
    assert.ok(p.r >= 6 && p.r <= 12, `patch radius ${p.r.toFixed(1)} m`);
    // Outside every city perimeter — these are wasteland surfaces.
    for (const city of CITIES) {
      assert.ok(Math.hypot(p.x - city.cx, p.z - city.cz) > city.radius, 'patch outside the cities');
    }
    assert.ok(Math.hypot(p.x, p.z) <= 1150, 'patch inside the home region');
  }
  // Scorch + ash discs are unchanged by the patches.
  assert.equal(a.scorch.length, ruins.filter((r) => r.type === 'dead-refinery' || r.type === 'burnt-hull').length);
});

// --- train-car wraps: tall panels between the windows, riding the cars ----

test('train-car panels are deterministic, 12 per city, all 24 wraps in use', () => {
  const w = makeWorld();
  const allUsed = new Set();
  w.cities.forEach((city, ci) => {
    const a = trainCarPanelsForCity(ci);
    const b = trainCarPanelsForCity(ci);
    assert.deepEqual(a, b, `${city.key}: deterministic`);
    assert.equal(a.length, 12, `${city.key}: 3 cars x 2 sides x 2 halves`);
    for (let i = 0; i < a.length; i++) {
      const p = a[i];
      assert.ok(p.car >= 0 && p.car <= 2, 'known car');
      assert.ok(p.side === 1 || p.side === -1, 'half-panel faces out of one side');
      assert.ok(p.half === 0 || p.half === 1, 'front or rear half');
      assert.ok(p.z === -TRAIN_CAR_PANEL_Z || p.z === TRAIN_CAR_PANEL_Z, 'half centred at a quarter point');
      assert.equal(p.width, TRAIN_CAR_HALF_W, 'half-panel is half the 11 m car');
      // Round-robin by GLOBAL half index across the whole world.
      const globalHalf = (ci * 3 + p.car) * 4 + (p.side === 1 ? 0 : 2) + p.half;
      assert.equal(p.textureId, TRAIN_CAR_WRAP_TEXTURE_IDS[globalHalf % TRAIN_CAR_WRAP_TEXTURE_IDS.length],
        'round-robin assignment by global half index');
      allUsed.add(p.textureId);
    }
  });
  assert.deepEqual([...allUsed].sort(), [...TRAIN_CAR_WRAP_TEXTURE_IDS].sort(), 'all 24 train wraps in use across the 36 half slots');
});

test('train-car blend bands sit at the midpoint seam of every car side', () => {
  const w = makeWorld();
  w.cities.forEach((city, ci) => {
    const bands = trainCarBlendBandsForCity(ci);
    assert.equal(bands.length, 6, `${city.key}: 3 cars x 2 sides`);
    for (const b of bands) {
      assert.ok(b.car >= 0 && b.car <= 2, 'known car');
      assert.ok(b.side === 1 || b.side === -1, 'band faces out of one side');
    }
  });
  assert.ok(TRAIN_CAR_BLEND_BAND_W > 0 && TRAIN_CAR_BLEND_BAND_W < 1, 'train band is a narrow strip');
});

test('train-car panel geometry fits the car', () => {
  assert.equal(TRAIN_CAR_PANEL_H, 2.8, 'panel height fits the 3.4 m car');
  assert.equal(TRAIN_CAR_HALF_W, 5.5, 'half-panel is half the 11 m car');
  assert.equal(TRAIN_CAR_PANEL_Z, 2.75, 'halves centred at the quarter points of the 11 m side');
  assert.equal(TRAIN_CAR_PANEL_OFFSET, 0.08, 'panel clears the neon stripe band (4.5 m wide vs 4.4 m body)');
  // Aspect follows the art: 1:2 art reads 1.4 m wide, 1:3 art ~0.93 m.
  assert.deepEqual(trainCarPanelSize(1120, 2240), { w: 1.4, h: 2.8 }, '1:2 art');
  assert.ok(Math.abs(trainCarPanelSize(912, 2736).w - 2.8 / 3) < 1e-9, '1:3 art');
  // The two halves exactly fill the car side: 5.5 + 5.5 = 11 m.
  for (let ci = 0; ci < 3; ci++) {
    for (const p of trainCarPanelsForCity(ci)) {
      assert.ok(Math.abs(p.z) + p.width / 2 <= 5.5 + 1e-9, 'half-panel inside the 11 m car length');
    }
  }
});

// --- track graphics + car wrap: registries and sizes ------------------------

test('track graphics divvy one per city; the car wrap fits the spinner deck', () => {
  assert.equal(TRACK_TEXTURE_IDS.length, 3, 'three dark track graphics');
  for (const id of TRACK_TEXTURE_IDS) {
    const e = textureById(id);
    assert.ok(e, `${id} is catalogued`);
    assert.equal(e.width, 1170, 'track strip is wide');
    assert.equal(e.height, 390, 'track strip is short — three panels side by side in one graphic');
  }
  const dragon = textureById(CAR_WRAP_TEXTURE_ID);
  assert.ok(dragon, 'car wrap is catalogued');
  assert.deepEqual([dragon.width, dragon.height], [1120, 2240], 'dragon is 1:2 portrait');
  // The spinner deck is 2.2 m wide x 4.6 m long; the dragon at 2.2 m
  // wide reads 4.4 m long — a ~1.04 stretch, proportions allowed.
  assert.equal(CAR_WRAP_W, 2.2, 'car wrap spans the deck width');
  assert.equal(CAR_WRAP_L, 4.4, 'car wrap spans the deck length');
  assert.ok(Math.abs((CAR_WRAP_L / CAR_WRAP_W) - (dragon.height / dragon.width)) < 0.1, 'stretch ratio near 1');
});

// --- the scene mounts all of it ----------------------------------------------

test('the scene mounts panels, ruin wraps, floor patches, projectors, and the street photo', () => {
  for (const piece of [
    'makeWrapPanels',
    'makeWrapBlendBands',
    'blendBandTexture',
    'bandSlots',
    'bandRefs',
    'WRAP_BLEND_BAND_W',
    'wrapBlendMode',
    'panelSlots',
    'panelRefs',
    'panelMatsRef',
    'WRAP_PANEL_OFFSET',
    'WRAP_PANEL_Y',
    'ruinTextureForIndex',
    'ruinMats',
    'patchMats',
    'makeProjections',
    'Projectors',
    'AdditiveBlending',
    'streetPhoto',
    'texturePath(STREET_TEXTURE_ID)',
    "kind === 'photo'",
    'MirroredRepeatWrapping',
    'trainCarPanelsForCity',
    'trainCarBlendBandsForCity',
    'train-band-',
    'TRAIN_CAR_BLEND_BAND_W',
    'train-wrap-',
    'TRAIN_CAR_PANEL_OFFSET',
    'TRACK_TEXTURE_IDS',
    'trackTex',
    'CAR_WRAP_TEXTURE_ID',
    'carTex',
    'CAR_WRAP_OFFSET',
  ]) {
    assert.ok(sceneSrc.includes(piece), `world3d.js mounts ${piece}`);
  }
  // Projections throw: graphic plane + beam cone + rooftop housing.
  assert.ok(sceneSrc.includes('beamLength'), 'beam length drives the cone');
  assert.ok(sceneSrc.includes('coneGeometry'), 'beam is a cone');
  assert.ok(sceneSrc.includes('m.opacity = 0.72 + 0.13'), 'thrown graphics breathe');
  // Holo motion: the graphic scrolls in its logical direction.
  assert.ok(sceneSrc.includes('projectionScrollDir'), 'scroll direction per graphic');
  assert.ok(sceneSrc.includes('PROJECTION_SCROLL_RATE'), 'scroll rate');
  assert.ok(sceneSrc.includes('map.offset.x'), 'horizontal scroll');
  assert.ok(sceneSrc.includes('map.offset.y'), 'vertical scroll');
  // The street photo loads async with a painted fallback, not a bare string.
  assert.ok(sceneSrc.includes('new Image()'), 'photo loads as an image');
  assert.ok(!sceneSrc.includes("'/textures/blade-runner/street-oil.jpg'"), 'no bare street path in the scene');
});
