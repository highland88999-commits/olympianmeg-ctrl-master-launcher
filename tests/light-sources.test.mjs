// Light sources, bigger scale (Merlin, Dec 6, 2026): the user, the
// windows and the hologram projections are light sources too — the
// same glow-up concept as the Mars 2 night-lighting round, one
// scale bigger. The night-lighting round proved Mars 2 reads at
// night once buildings, vehicles and the ground carry light. What
// was left dark: the walker themself (the ground at their feet
// went dark away from structures), the windows (bright planes
// that threw no light on anything), and the holograms (bright
// neon that lit nothing around it).
//
// These tests pin lib/light-sources.js (pure, node-safe): the user
// light follows the walker and is night-gated on Mars 2 (0 by
// day); the window/hologram pools pick the nearest sources inside
// 70 m and fade with distance (nothing pops as the walker moves);
// the spinner's Fortress-wrap beacon gets a real forward
// spotlight (the rover headlight pattern). The scene wiring is
// pinned by reading the scene files as text — the night-lighting
// round's pattern. No browser, no WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  nearestSources,
  poolLightIntensity,
  userLightIntensity,
  outpostWindowSpillIntensity,
  planeNormalFromRy,
  USER_LIGHT_COLOR,
  USER_LIGHT_MARS2_MAX,
  USER_LIGHT_MARS2_DIST,
  USER_LIGHT_BR_MAX,
  USER_LIGHT_BR_DIST,
  WINDOW_LIGHT_POOL,
  HOLO_LIGHT_POOL,
  POOL_LIGHT_MAX_DIST_M,
  WINDOW_LIGHT_MAX,
  WINDOW_LIGHT_DIST,
  HOLO_LIGHT_MAX,
  HOLO_LIGHT_DIST,
  SPINNER_SPOT_COLOR,
  SPINNER_SPOT_INTENSITY,
  SPINNER_SPOT_DIST,
  SPINNER_SPOT_ANGLE,
  SPINNER_SPOT_PENUMBRA,
  TRAIN_BEAM_LENGTH_M,
  TRAIN_BEAM_OPACITY,
  TRAIN_BEAM_RADIUS_M,
  TRAIN_HEADLIGHT_ANGLE,
  TRAIN_HEADLIGHT_COLOR,
  TRAIN_HEADLIGHT_DECAY,
  TRAIN_HEADLIGHT_DISTANCE,
  TRAIN_HEADLIGHT_INTENSITY,
  TRAIN_HEADLIGHT_PENUMBRA,
  TRAIN_HEADLIGHT_TARGET_AHEAD_M,
  TRAIN_LAMP_OFFSET_X,
  TRAIN_LAMP_Y,
  OUTPOST_WINDOW_SPILL_INTENSITY,
  OUTPOST_WINDOW_SPILL_DIST,
} from '../lib/light-sources.js';
import {
  ROVER_HEADLIGHT_ANGLE,
  ROVER_HEADLIGHT_DECAY,
  ROVER_HEADLIGHT_DISTANCE,
  ROVER_HEADLIGHT_INTENSITY,
  ROVER_HEADLIGHT_PENUMBRA,
} from '../lib/mars2/night-lighting.js';
import {
  PROJECTION_TEXTURE_IDS,
  RUIN_TEXTURE_SLOTS,
  makeProjections,
} from '../lib/blade-runner/textures.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

// ── the user light ───────────────────────────────────────────────────

test('user light is 0 by day and max at night on Mars 2', () => {
  assert.equal(userLightIntensity(0, USER_LIGHT_MARS2_MAX), 0);
  assert.equal(userLightIntensity(1, USER_LIGHT_MARS2_MAX), USER_LIGHT_MARS2_MAX);
  assert.equal(userLightIntensity(0.5, USER_LIGHT_MARS2_MAX), USER_LIGHT_MARS2_MAX / 2);
  assert.equal(userLightIntensity(2, USER_LIGHT_MARS2_MAX), USER_LIGHT_MARS2_MAX);
  assert.equal(userLightIntensity(-1, USER_LIGHT_MARS2_MAX), 0);
  assert.equal(userLightIntensity(NaN, USER_LIGHT_MARS2_MAX), 0);
});

test('user light constants: warm lantern, one light that follows the walker', () => {
  assert.equal(USER_LIGHT_COLOR, '#ffb37a');
  assert.ok(USER_LIGHT_MARS2_MAX > 0 && USER_LIGHT_MARS2_DIST > 0);
  assert.ok(USER_LIGHT_BR_MAX > 0 && USER_LIGHT_BR_DIST > 0);
  // Blade Runner has no day/night cycle, so its user light is
  // always on — the intensity is a constant, not night-gated.
  assert.equal(USER_LIGHT_BR_MAX, 20); // raised Dec 15, 2026 (darkness round)
  assert.equal(USER_LIGHT_BR_DIST, 30);
});

// ── the pools: nearest sources inside 70 m ──────────────────────────

const cam = { x: 0, y: 2, z: 0 };
const sources = [
  { id: 'near', x: 3, y: 2, z: 0 },
  { id: 'mid', x: 20, y: 2, z: 0 },
  { id: 'far', x: 60, y: 2, z: 0 },
  { id: 'out', x: 100, y: 2, z: 0 },
  { id: 'bad', x: NaN, y: 2, z: 0 },
];

test('nearestSources picks the N nearest inside range, nearest-first', () => {
  const picks = nearestSources(sources, cam, 3, POOL_LIGHT_MAX_DIST_M);
  assert.deepEqual(picks.map((p) => p.id), ['near', 'mid', 'far']);
  assert.equal(picks[0].distM, 3);
  assert.equal(picks[1].distM, 20);
  assert.equal(picks[2].distM, 60);
});

test('nearestSources drops out-of-range and malformed sources, and is deterministic', () => {
  assert.deepEqual(nearestSources(sources, cam, 10, POOL_LIGHT_MAX_DIST_M).map((p) => p.id), ['near', 'mid', 'far']);
  assert.deepEqual(nearestSources([], cam, 3, POOL_LIGHT_MAX_DIST_M), []);
  assert.deepEqual(nearestSources(null, cam, 3, POOL_LIGHT_MAX_DIST_M), []);
  const a = nearestSources(sources, cam, 2, POOL_LIGHT_MAX_DIST_M);
  const b = nearestSources(sources, cam, 2, POOL_LIGHT_MAX_DIST_M);
  assert.deepEqual(a, b);
});

test('pool intensity fades 1 to 0 across the range, never pops', () => {
  assert.equal(poolLightIntensity(0, 70, 8), 8);
  assert.equal(poolLightIntensity(35, 70, 8), 4);
  assert.equal(poolLightIntensity(70, 70, 8), 0);
  assert.equal(poolLightIntensity(71, 70, 8), 0);
  assert.equal(poolLightIntensity(0, 70, 30), 30);
  assert.ok(poolLightIntensity(10, 70, 8) > poolLightIntensity(20, 70, 8));
});

test('pool sizes stay small: 3 lights per pool, 70 m range', () => {
  assert.equal(WINDOW_LIGHT_POOL, 3);
  assert.equal(HOLO_LIGHT_POOL, 3);
  assert.equal(POOL_LIGHT_MAX_DIST_M, 70);
  assert.equal(WINDOW_LIGHT_MAX, 8);
  assert.equal(WINDOW_LIGHT_DIST, 12);
  assert.equal(HOLO_LIGHT_MAX, 30);
  assert.equal(HOLO_LIGHT_DIST, 45);
});

// ── plane normals (holo lights sit 2 m in front of the plane) ───────

test('planeNormalFromRy: a plane rotated [0, ry, 0] faces (sin ry, cos ry)', () => {
  assert.deepEqual(planeNormalFromRy(0), { nx: 0, nz: 1 });
  const half = planeNormalFromRy(Math.PI / 2);
  assert.ok(Math.abs(half.nx - 1) < 1e-9 && Math.abs(half.nz) < 1e-9);
  const pi = planeNormalFromRy(Math.PI);
  assert.ok(Math.abs(pi.nx) < 1e-9 && Math.abs(pi.nz + 1) < 1e-9);
});

// ── the spinner spotlight (Fortress beam wrap addition) ──────────────

test('spinner spotlight mirrors the rover headlight pattern', () => {
  assert.equal(SPINNER_SPOT_COLOR, '#fff3c4');
  assert.equal(SPINNER_SPOT_INTENSITY, 60);
  assert.equal(SPINNER_SPOT_DIST, 30);
  assert.equal(SPINNER_SPOT_ANGLE, 0.5);
  assert.equal(SPINNER_SPOT_PENUMBRA, 0.5);
});

// ── the train headlights (Blade Runner, Merlin Dec 7, 2026) ──────────

test('train headlights mirror the rover pattern with longer reach', () => {
  // Same lamp colour and decay as the rover; everything about reach
  // is longer (the train runs the loops at 14 m/s and lights the
  // track ahead). The numbers are the build-side picks — Merlin can
  // correct the range (see STATE.md).
  assert.equal(TRAIN_HEADLIGHT_COLOR, '#fff2c8');
  assert.equal(TRAIN_HEADLIGHT_DECAY, ROVER_HEADLIGHT_DECAY);
  assert.equal(TRAIN_HEADLIGHT_PENUMBRA, ROVER_HEADLIGHT_PENUMBRA);
  assert.ok(TRAIN_HEADLIGHT_DISTANCE > ROVER_HEADLIGHT_DISTANCE, 'train throws further than the rover');
  assert.equal(TRAIN_HEADLIGHT_DISTANCE, 80);
  assert.equal(ROVER_HEADLIGHT_DISTANCE, 35);
  assert.ok(TRAIN_HEADLIGHT_TARGET_AHEAD_M > 12, 'target further ahead than the rover 12 m');
  assert.equal(TRAIN_HEADLIGHT_TARGET_AHEAD_M, 30);
  assert.ok(TRAIN_HEADLIGHT_INTENSITY > ROVER_HEADLIGHT_INTENSITY, 'brighter so the pool reads at 80 m');
  assert.equal(TRAIN_HEADLIGHT_INTENSITY, 200);
  assert.ok(TRAIN_HEADLIGHT_ANGLE < ROVER_HEADLIGHT_ANGLE, 'tighter beam down the track');
  assert.equal(TRAIN_HEADLIGHT_ANGLE, 0.4);
  assert.ok(TRAIN_BEAM_LENGTH_M > 6, 'beam cone longer than the rover 6 m');
  assert.equal(TRAIN_BEAM_LENGTH_M, 24);
  assert.equal(TRAIN_BEAM_RADIUS_M, 2.2);
  assert.equal(TRAIN_BEAM_OPACITY, 0.06);
  assert.equal(TRAIN_LAMP_OFFSET_X, 1.2);
  assert.equal(TRAIN_LAMP_Y, 0.9);
});

// ── the outpost window spill (Mars 2) ────────────────────────────────

test('outpost window spill is 0 by day, 6 at night', () => {
  assert.equal(outpostWindowSpillIntensity(0), 0);
  assert.equal(outpostWindowSpillIntensity(1), OUTPOST_WINDOW_SPILL_INTENSITY);
  assert.equal(OUTPOST_WINDOW_SPILL_INTENSITY, 6);
  assert.equal(OUTPOST_WINDOW_SPILL_DIST, 10);
});

// ── the 50 projections exist to light ────────────────────────────────

test('the texture round carries 50 projection graphics and 50 ruin slots', () => {
  assert.equal(PROJECTION_TEXTURE_IDS.length, 50);
  assert.equal(RUIN_TEXTURE_SLOTS.length, 50);
  assert.equal(new Set(PROJECTION_TEXTURE_IDS).size, 50);
});

function fakeCity(key, cx, cz) {
  const buildings = [];
  for (let i = 0; i < 8; i++) {
    buildings.push({
      id: `${key}-b${i}`, x: cx + (i - 4) * 40, z: cz + (i % 2) * 60 - 30,
      h: 65 + i * 5, w: 30, d: 30, signFace: 0, rot: 0,
    });
  }
  return {
    key, cx, cz, radius: 300, buildings,
    tallest: buildings[7], secondTallest: buildings[6],
  };
}

test('makeProjections places 50 holograms, 17/17/16 across three cities', () => {
  const cities = [fakeCity('a', 0, 0), fakeCity('b', 800, 0), fakeCity('c', 0, 800)];
  const specs = makeProjections(cities);
  assert.equal(specs.length, 50);
  const perCity = {};
  for (const s of specs) perCity[s.city] = (perCity[s.city] || 0) + 1;
  assert.deepEqual(perCity, { a: 17, b: 17, c: 16 });
  for (const s of specs) {
    assert.ok(s.plane && Number.isFinite(s.plane.x) && Number.isFinite(s.plane.z));
    assert.ok(Number.isFinite(s.y) && s.y >= 11);
    assert.ok(s.projector && Number.isFinite(s.projector.x) && Number.isFinite(s.projector.y));
    assert.ok(s.beamLength > 0);
    assert.ok(PROJECTION_TEXTURE_IDS.includes(s.textureId));
  }
  // Deterministic: same cities, same specs — the lights never jump.
  assert.deepEqual(makeProjections(cities), specs);
});

// ── wiring pins (the scene files carry the new lights) ───────────────

test('Mars 2 wires the user light + outpost window spill', () => {
  const src = read('components/mars2/Mars2Scene.jsx');
  assert.ok(src.includes("from '@/lib/light-sources'"), 'imports lib/light-sources');
  assert.ok(src.includes('UserLight'), 'UserLight component exists');
  assert.ok(src.includes('<UserLight'), 'UserLight mounted in the scene');
  assert.ok(src.includes('userLightIntensity'), 'user light is night-gated');
  assert.ok(src.includes('USER_LIGHT_MARS2_MAX'), 'uses the user-light constant');
  assert.ok(src.includes('outpostWindowSpillIntensity'), 'window spill is night-gated');
  assert.ok(src.includes('OUTPOST_WINDOW_SPILL_INTENSITY'), 'uses the spill constant');
  assert.ok(src.includes('windowSpillRef'), 'spill lights are refs driven in the Outpost useFrame');
});

test('Blade Runner wires the user light, window pool, holo pool and spinner spotlight', () => {
  const src = read('app/blade-runner/world3d.js');
  assert.ok(src.includes("from '@/lib/light-sources'"), 'imports lib/light-sources');
  assert.ok(src.includes('UserLight'), 'UserLight component exists');
  assert.ok(src.includes('<UserLight'), 'UserLight mounted in the scene');
  assert.ok(src.includes('USER_LIGHT_BR_MAX'), 'uses the Blade Runner user-light constant');
  assert.ok(src.includes('WindowLights'), 'WindowLights pool exists');
  assert.ok(src.includes('WINDOW_LIGHT_POOL'), 'uses the window pool constant');
  assert.ok(src.includes('nearestSources'), 'window pool picks the nearest windows');
  assert.ok(src.includes('ProjectionLights'), 'ProjectionLights pool exists');
  assert.ok(src.includes('HOLO_LIGHT_POOL'), 'uses the holo pool constant');
  assert.ok(src.includes('makeProjections'), 'holo pool reads the 50 projection specs');
  assert.ok(src.includes('SPINNER_SPOT_INTENSITY'), 'spinner spotlight uses its constant');
  assert.ok(src.includes('<spotLight'), 'spinner carries a real spotlight');
  assert.ok(src.includes('useMemo(() => new THREE.Object3D(), [])'), 'spotlight target exists at render time (a ref is null on first render and three.js throws)');
  assert.ok(src.includes('<primitive object={spotTarget}'), 'spotlight target rides with the craft');
  assert.ok(src.includes('target={spotTarget}'), 'spotlight aims at its target');
});

test('Blade Runner wires train headlights on the lead car only', () => {
  const src = read('app/blade-runner/world3d.js');
  assert.ok(src.includes("from '@/lib/light-sources'"), 'imports lib/light-sources');
  assert.ok(src.includes('TRAIN_HEADLIGHT_DISTANCE'), 'uses the train headlight constant');
  assert.ok(src.includes('headTargets'), 'one spotlight target per city');
  assert.ok(src.includes('{car === 0 && ('), 'headlights ride the lead car only');
  assert.ok(src.includes('target={headTargets[ci]}'), 'spotlight aims at its per-city target');
  assert.ok(src.includes('<primitive object={headTargets[ci]}'), 'target rides with the lead car');
  assert.ok(src.includes('TRAIN_CAR_LENGTH / 2 + TRAIN_BEAM_LENGTH_M / 2'), 'beam cone spans ahead of the lead car');
});
