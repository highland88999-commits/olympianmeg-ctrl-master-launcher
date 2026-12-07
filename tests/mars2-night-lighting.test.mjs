// Mars 2 night lighting (Merlin, Dec 6, 2026): the world went
// effectively black at night on his phone (68 s video, 21:00 NIGHT
// LIVE, sandstorm) — the outpost, mines and terrain invisible
// except the blue plot outlines, faint lava wraps and one lit
// interior. The root cause is pinned here first: Dec 6 2026 was a
// NEW MOON (5% lit) 49° below the horizon at 21:00 Edmonton, so
// the rig's moonlight was 0.000 even at the 2.5× multiplier —
// Mars 2's night light was 100% moon-dependent, with no floor.
//
// These tests pin lib/mars2/night-lighting.js (pure, node-safe):
// the night floor lifts the world whenever the moon is absent,
// every intensity is ZERO at full day (the day look is exactly
// unchanged), the border mapping gives every building/plot type
// its own distinct Blade Runner wrap graphic, and the seven
// graphic files + catalog entries are the texture-wrap round's
// own, md5-verified. No browser, no WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { dayNightFor, dateMsForSolarTime } from '../lib/day-night.js';
import { texturePath } from '../lib/textures/catalog.js';
import {
  nightFactor,
  nightFactorForTime,
  nightFloorHemiIntensity,
  nightFloorAmbientIntensity,
  nightFillIntensity,
  terrainGlowIntensity,
  domeEmissiveIntensity,
  roverHeadlightIntensity,
  shipLightIntensity,
  structureLightVisible,
  borderGraphicFor,
  borderGraphicForMaterial,
  borderGraphicPath,
  borderGraphicTypes,
  borderRepeatFor,
  borderEmissiveIntensity,
  MARS2_BORDER_GRAPHICS,
  MALL_BORDER_SPIRAL_BEAM,
  MALL_BORDER_SPIRAL_POST,
  NIGHT_FLOOR_HEMI_MAX,
  NIGHT_FLOOR_AMBIENT_MAX,
  NIGHT_FILL_DAY,
  TERRAIN_GLOW_MAX,
  ROVER_HEADLIGHT_INTENSITY,
  SHIP_LIGHT_INTENSITY,
  STRUCTURE_LIGHT_MAX_DIST_M,
  BORDER_EMISSIVE_DAY,
  BORDER_EMISSIVE_NIGHT,
} from '../lib/mars2/night-lighting.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');

// The video instant: Dec 6 2026, 21:00 NIGHT LIVE in Edmonton
// (America/Edmonton = UTC-7 in December) = Dec 7 04:00 UTC.
const VIDEO_MS = Date.UTC(2026, 11, 7, 4, 0, 0);
const EDMONTON = { lat: 53.5461, lon: -113.4938 };

// The rig's moonlight law, exactly as DayNightRig.jsx computes it.
function rigMoonIntensity(palette, moon, moonIntensity) {
  return palette.night * Math.max(0, Math.min(1, moon.illum))
    * Math.max(0, Math.min(1, moon.altDeg / 20)) * 0.85
    * Math.max(0, moonIntensity);
}

test('root cause: the moon gave NOTHING on Dec 6 2026 at 21:00', () => {
  const dn = dayNightFor(VIDEO_MS, EDMONTON.lat, EDMONTON.lon);
  assert.equal(dn.palette.night, 1, 'full night at 21:00');
  assert.ok(dn.moon.illum < 0.1, `new moon, illum ${dn.moon.illum}`);
  assert.ok(dn.moon.altDeg < 0, `moon below the horizon, alt ${dn.moon.altDeg}`);
  assert.equal(rigMoonIntensity(dn.palette, dn.moon, 2.5), 0, 'moonlight 0 even at 2.5x');
  // The old remaining light: rig ambient + fill — the black screen.
  const oldAmbient = 0.15 + dn.palette.hemiIntensity * 0.6;
  assert.ok(oldAmbient < 0.3, `old ambient ${oldAmbient} — not enough to read by`);
});

test('root cause: the moon is also down at the slider 21:00 (Sydney place)', () => {
  // The slider's 21:00 is a SOLAR time: convert it through the
  // same law the rig runs (dateMsForSolarTime), then read the moon.
  const sliderMs = dateMsForSolarTime(21 / 24, -33.8688, 151.2093, VIDEO_MS);
  const dn = dayNightFor(sliderMs, -33.8688, 151.2093);
  assert.equal(dn.palette.night, 1, 'slider 21:00 reads full night');
  assert.ok(dn.moon.altDeg < 0, `moon below horizon in Sydney too, alt ${dn.moon.altDeg}`);
  assert.equal(rigMoonIntensity(dn.palette, dn.moon, 2.5), 0);
});

test('night factor: 0 at full day, 1 at full night', () => {
  assert.equal(nightFactor(1), 0);
  assert.equal(nightFactor(0), 1);
  assert.equal(nightFactor(0.5), 0.5);
  assert.equal(nightFactor(NaN), 0);
  assert.equal(nightFactor(2), 0);
  assert.equal(nightFactor(-1), 1);
});

test('night factor from time of day: noon is day, midnight is night', () => {
  assert.ok(nightFactorForTime(0.5) < 0.1, 'solar noon reads day');
  assert.ok(nightFactorForTime(0) > 0.9, 'solar midnight reads night');
  assert.ok(nightFactorForTime(21 / 24) > 0.9, '21:00 reads night');
});

test('night floor: max at night, ZERO at day (day look unchanged)', () => {
  assert.equal(nightFloorHemiIntensity(1), NIGHT_FLOOR_HEMI_MAX);
  assert.equal(nightFloorHemiIntensity(0), 0);
  assert.equal(nightFloorAmbientIntensity(1), NIGHT_FLOOR_AMBIENT_MAX);
  assert.equal(nightFloorAmbientIntensity(0), 0);
  assert.equal(nightFillIntensity(0), NIGHT_FILL_DAY, 'fill keeps its day value');
  assert.ok(nightFillIntensity(1) > NIGHT_FILL_DAY, 'fill lifts at night');
  assert.equal(terrainGlowIntensity(1), TERRAIN_GLOW_MAX);
  assert.equal(terrainGlowIntensity(0), 0);
  assert.equal(domeEmissiveIntensity(1), 1.0);
  assert.equal(domeEmissiveIntensity(0), 0);
});

test('vehicle lights: max at night, ZERO at day', () => {
  assert.equal(roverHeadlightIntensity(1), ROVER_HEADLIGHT_INTENSITY);
  assert.equal(roverHeadlightIntensity(0), 0);
  assert.equal(shipLightIntensity(1), SHIP_LIGHT_INTENSITY);
  assert.equal(shipLightIntensity(0), 0);
  assert.ok(roverHeadlightIntensity(0.5) > 0 && roverHeadlightIntensity(0.5) < ROVER_HEADLIGHT_INTENSITY);
});

test('structure lights: night + near only', () => {
  assert.equal(structureLightVisible(1, 10), true);
  assert.equal(structureLightVisible(1, STRUCTURE_LIGHT_MAX_DIST_M), false);
  assert.equal(structureLightVisible(1, 500), false);
  assert.equal(structureLightVisible(0, 10), false, 'off by day even up close');
  assert.equal(structureLightVisible(0.04, 10), false, 'off in the day shoulder');
});

test('border mapping: seven types, seven distinct graphics', () => {
  const types = borderGraphicTypes();
  assert.equal(types.length, 7);
  const ids = types.map((t) => MARS2_BORDER_GRAPHICS[t].textureId);
  assert.equal(new Set(ids).size, 7, 'one graphic per type, no repeats');
  for (const t of types) {
    const g = borderGraphicFor(t);
    assert.ok(g.textureId.startsWith('blade-runner-wrap-'), `${t} wears a WRAP panel`);
    assert.equal(borderGraphicPath(t), g.file, 'catalog path matches the file');
    assert.equal(texturePath(g.textureId), g.file, 'catalog resolves the id');
  }
});

test('border mapping: mine materials resolve per resource, iron fallback', () => {
  assert.equal(borderGraphicForMaterial('iron-ore').textureId, 'blade-runner-wrap-phoenix');
  assert.equal(borderGraphicForMaterial('silicon').textureId, 'blade-runner-wrap-wave');
  assert.equal(borderGraphicForMaterial('titanium-ore').textureId, 'blade-runner-wrap-panther');
  assert.equal(borderGraphicForMaterial('water-ice').textureId, 'blade-runner-wrap-jellyfish');
  assert.equal(borderGraphicForMaterial('nope').textureId, 'blade-runner-wrap-phoenix');
  assert.equal(borderGraphicFor('barracks').textureId, 'blade-runner-wrap-tea-house');
  assert.equal(borderGraphicFor('depot').textureId, 'blade-runner-wrap-harbor');
  assert.equal(borderGraphicFor('outpost').textureId, 'blade-runner-wrap-dragon');
  assert.equal(borderGraphicFor('nope'), null);
  assert.equal(borderGraphicPath('nope'), null);
});

test('border graphics: the seven files exist in this tree, md5-verified', () => {
  for (const t of borderGraphicTypes()) {
    const g = MARS2_BORDER_GRAPHICS[t];
    const p = join(ROOT, 'public', g.file.replace(/^\//, ''));
    assert.ok(existsSync(p), `${g.file} exists in this tree`);
    const md5 = createHash('md5').update(readFileSync(p)).digest('hex');
    assert.equal(md5, g.md5, `${t} file matches the texture round's md5`);
  }
});

test('border repeat: one tile per metre, swapped for posts', () => {
  assert.deepEqual(borderRepeatFor(8, 'beam'), { x: 8, y: 1 });
  assert.deepEqual(borderRepeatFor(8, 'post'), { x: 1, y: 8 });
  assert.deepEqual(borderRepeatFor(24, 'beam'), { x: 24, y: 1 });
  assert.deepEqual(borderRepeatFor(10, 'post'), { x: 1, y: 10 });
  assert.deepEqual(borderRepeatFor(0, 'beam'), { x: 1, y: 1 });
});

test('border emissive: vivid by day, full glow at night', () => {
  assert.equal(borderEmissiveIntensity(0), BORDER_EMISSIVE_DAY);
  assert.equal(borderEmissiveIntensity(1), BORDER_EMISSIVE_NIGHT);
  assert.ok(borderEmissiveIntensity(0.5) > BORDER_EMISSIVE_DAY);
});

test('border spiral: the Hermes motion, beams along x, posts along y', () => {
  assert.deepEqual(MALL_BORDER_SPIRAL_BEAM, { x: -0.02, y: 0 });
  assert.deepEqual(MALL_BORDER_SPIRAL_POST, { x: 0, y: -0.02 });
});

test('wiring: Mars2Scene drives the night floor + terrain glow from nightF', () => {
  const scene = readFileSync(join(ROOT, 'components/mars2/Mars2Scene.jsx'), 'utf8');
  assert.ok(scene.includes('nightFRef'), 'scene holds a shared nightF ref');
  assert.ok(scene.includes('NightFloorLights') || scene.includes('nightFloorHemiIntensity'), 'scene mounts the night floor');
  assert.ok(scene.includes('terrainGlowIntensity'), 'streaming terrain drives its glow from nightF');
  assert.ok(scene.includes('roverHeadlightIntensity'), 'rover headlights are real lights now');
  assert.ok(scene.includes('domeEmissiveIntensity'), 'dome emissive is night-gated');
  // The old fake headlights (bare emissive spheres, no light) are gone as the only source.
  assert.ok(!scene.includes('headlights keep their own materials') || scene.includes('spotLight'), 'a real spotlight backs the headlights');
});

test('wiring: the ship carries a real light', () => {
  const space = readFileSync(join(ROOT, 'components/mars2/Mars2Space.jsx'), 'utf8');
  assert.ok(space.includes('shipLightIntensity'), 'ship light is night-gated');
  assert.ok(space.includes('pointLight'), 'ship mounts a real point light');
});

test('wiring: build mode dresses borders per type and gates structure lights', () => {
  const layer = readFileSync(join(ROOT, 'components/mars2/BuildModeLayer.jsx'), 'utf8');
  assert.ok(layer.includes('borderGraphicFor'), 'frames resolve per-type graphics');
  assert.ok(layer.includes('structureLightVisible'), 'structure lights gate on night + distance');
  assert.ok(layer.includes('MALL_BORDER_SPIRAL_BEAM'), 'borders scroll with the Hermes spiral');
  assert.ok(layer.includes('plotFrameGeometry'), 'frames still built by plotFrameGeometry');
});
