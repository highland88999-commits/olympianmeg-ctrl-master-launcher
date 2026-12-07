// lib/mars2/night-lighting.js — Mars 2 night lighting (Merlin, Dec 6, 2026).
//
// Pure, node-safe: the scene and the tests share these numbers.
// No three.js here — only registries + deterministic math. The
// canvas/TextureLoader mounting lives in the scene components.
//
// WHY THIS EXISTS — the root cause, proven with the repo's own law
// (lib/day-night.js, node): Dec 6 2026 was a NEW MOON (illum 0.05)
// and the moon sat 49° BELOW the horizon at 21:00 Edmonton (33°
// below even at the slider's Sydney 21:00) — so the rig's moonlight
// moonI = night × illum × clamp01(alt/20) × 0.85 × 2.5 = 0.000.
// The 2.5× multiplier multiplies zero. Mars 2's night light was
// 100% moon-dependent; when the moon gives nothing, nothing takes
// over — the only remaining light was the rig ambient (0.246) plus
// the fill directional (0.18), and MeshStandard terrain/buildings
// read black on a phone. The "night never black" design had no
// floor. This module is the floor: a night-gated red light that
// lifts the world whenever the moon is absent, and the structure /
// vehicle lights that make Mars 2 readable at night.
//
// NIGHT-ONLY: every intensity below is a function of nightF
// (1 - mars2DayFactor(timeOfDay)) and is ZERO at full day, so the
// day look is exactly unchanged. The shared DayNightRig is never
// touched — Mars 2 only.
//
// BORDERS (Merlin, Dec 6 ~22:28–22:30): in build mode every plot
// type and every building type wears its OWN Blade Runner graphic
// on its border, one graphic per type, glowing at night; built
// mines wear their border always (their night presence). The
// graphics are the texture-wrap round's WRAP panels (tall, the
// right shape for thin border strips), picked from the pot by the
// builder — see MARS2_BORDER_GRAPHICS. The motion is the Hermes
// building-border spiral (lib/mall/wraps.js): 0.02 offset units/s,
// beams flow along x, posts along y, mirrored on every edge, the
// photo as both map and emissiveMap so the graphic IS the light.

import { mars2DayFactor } from './world.js';
import { texturePath } from '../textures/catalog.js';
import {
  MALL_BORDER_SPIRAL_BEAM,
  MALL_BORDER_SPIRAL_POST,
} from '../mall/wraps.js';

export { MALL_BORDER_SPIRAL_BEAM, MALL_BORDER_SPIRAL_POST };

/** Night factor 0..1 for a day factor (0 night → 1 day). */
export function nightFactor(dayF) {
  const d = Number(dayF);
  if (!Number.isFinite(d)) return 0;
  return Math.max(0, Math.min(1, 1 - d));
}

/** Night factor straight from a time-of-day 0..1. */
export function nightFactorForTime(timeOfDay) {
  return nightFactor(mars2DayFactor(timeOfDay));
}

// The intensity helpers below take a NIGHT factor (already 1 -
// dayF) and clamp it — they do NOT invert it again.

// ── the night floor (Mars 2 only) ────────────────────────────────────
// Red-tinted, like the red moonlight it replaces on moonless
// nights — the red night look is kept, the black is not.

/** Hemisphere sky / ground colours for the night floor light. */
export const NIGHT_FLOOR_HEMI_SKY = '#431408';
export const NIGHT_FLOOR_HEMI_GROUND = '#150a06';
/** Hemisphere intensity at full night (0 by day). */
export const NIGHT_FLOOR_HEMI_MAX = 0.55;
/** Ambient colour + intensity at full night (0 by day). */
export const NIGHT_FLOOR_AMBIENT_COLOR = '#ff6a4a';
export const NIGHT_FLOOR_AMBIENT_MAX = 0.14;
/** The existing cool fill directional: 0.18 by day, lifted at night. */
export const NIGHT_FILL_DAY = 0.18;
export const NIGHT_FILL_NIGHT_LIFT = 0.12;

const clampNightF = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
};

export function nightFloorHemiIntensity(nightF) {
  return clampNightF(nightF) * NIGHT_FLOOR_HEMI_MAX;
}
export function nightFloorAmbientIntensity(nightF) {
  return clampNightF(nightF) * NIGHT_FLOOR_AMBIENT_MAX;
}
export function nightFillIntensity(nightF) {
  return NIGHT_FILL_DAY + clampNightF(nightF) * NIGHT_FILL_NIGHT_LIFT;
}

// ── ground glow ──────────────────────────────────────────────────────
// The terrain's own faint red emissive at night — enough to read
// the dune shapes at the walker's feet, never a wash. The fog
// stays: a sandstorm SHOULD limit visibility; this fixes the near
// field inside the storm's range, it does not defog the storm.

/** Terrain emissive colour (dark red) + intensity at full night. */
export const TERRAIN_GLOW_COLOR = '#2a0a05';
export const TERRAIN_GLOW_MAX = 0.32;

export function terrainGlowIntensity(nightF) {
  return clampNightF(nightF) * TERRAIN_GLOW_MAX;
}

// ── outpost ──────────────────────────────────────────────────────────

/** Dome emissive colour + intensity at full night (0 by day). */
export const OUTPOST_DOME_EMISSIVE = '#431808';
export const OUTPOST_DOME_EMISSIVE_MAX = 1.0;
/** Porch light, strengthened: was 6 / distance 10. */
export const OUTPOST_PORCH_INTENSITY = 16;
export const OUTPOST_PORCH_DISTANCE = 18;

export function domeEmissiveIntensity(nightF) {
  return clampNightF(nightF) * OUTPOST_DOME_EMISSIVE_MAX;
}

// ── vehicle lights ───────────────────────────────────────────────────

/** Rover headlights: one spotlight, night-gated (0 by day). */
export const ROVER_HEADLIGHT_INTENSITY = 80;
export const ROVER_HEADLIGHT_DISTANCE = 35;
export const ROVER_HEADLIGHT_ANGLE = 0.45;
export const ROVER_HEADLIGHT_PENUMBRA = 0.5;
export const ROVER_HEADLIGHT_DECAY = 2;

export function roverHeadlightIntensity(nightF) {
  return clampNightF(nightF) * ROVER_HEADLIGHT_INTENSITY;
}

/** Orb spaceship cabin light: warm point light, night-gated. */
export const SHIP_LIGHT_INTENSITY = 25;
export const SHIP_LIGHT_DISTANCE = 30;
export const SHIP_LIGHT_DECAY = 2;

export function shipLightIntensity(nightF) {
  return clampNightF(nightF) * SHIP_LIGHT_INTENSITY;
}

// ── structure lights ─────────────────────────────────────────────────
// One warm point light per built structure (mine / barracks /
// depot), gated to night AND to 70 m from the camera — a light
// with visible=false drops out of three.js's light count
// (projectObject skips invisible objects), so the shader never
// carries the whole settlement at once, only the neighbourhood.

/** Structure lights read only at night and within this range. */
export const STRUCTURE_LIGHT_MAX_DIST_M = 70;
export const STRUCTURE_LIGHT_NIGHT_MIN = 0.05;
/** Mine / barracks / depot light strength + reach. */
export const STRUCTURE_LIGHT_INTENSITY = 6;
export const STRUCTURE_LIGHT_DISTANCE = 10;
export const STRUCTURE_LIGHT_DECAY = 2;
export const DEPOT_LIGHT_INTENSITY = 8;
export const DEPOT_LIGHT_DISTANCE = 12;

export function structureLightVisible(nightF, distM) {
  return clampNightF(nightF) > STRUCTURE_LIGHT_NIGHT_MIN
    && Number(distM) < STRUCTURE_LIGHT_MAX_DIST_M;
}

// ── border graphics (build mode + built-mine borders) ───────────────
// One Blade Runner wrap panel per type. The picks are the builder's
// (Merlin: pick from the pot, no need to ask): iron burns orange
// (phoenix), silicon is pale crystal (wave), titanium is dark metal
// (panther), water-ice is pale blue (jellyfish), barracks are warm
// and homely (tea house), the depot is cranes + cargo (harbor),
// the outpost wears the hero (gold dragon). Files + catalog entries
// are the texture-wrap round's, copied at the same public paths,
// md5-verified — see STATE.md.

export const MARS2_BORDER_GRAPHICS = Object.freeze({
  'iron-ore': Object.freeze({
    type: 'iron-ore', label: 'Iron mine',
    textureId: 'blade-runner-wrap-phoenix',
    file: '/textures/blade-runner/wrap-phoenix.jpg',
    md5: '2ec6a53c4746f0de100a401bf249d18a',
  }),
  silicon: Object.freeze({
    type: 'silicon', label: 'Silicon mine',
    textureId: 'blade-runner-wrap-wave',
    file: '/textures/blade-runner/wrap-wave.jpg',
    md5: '037a1250366d308999d5794e287285ae',
  }),
  'titanium-ore': Object.freeze({
    type: 'titanium-ore', label: 'Titanium mine',
    textureId: 'blade-runner-wrap-panther',
    file: '/textures/blade-runner/wrap-panther.jpg',
    md5: 'c8266e1cb9e4b8004c69c0a8a89cf3ac',
  }),
  'water-ice': Object.freeze({
    type: 'water-ice', label: 'Water-ice mine',
    textureId: 'blade-runner-wrap-jellyfish',
    file: '/textures/blade-runner/wrap-jellyfish.jpg',
    md5: 'a16ae952dd8d56af6fbb202f3e082f13',
  }),
  barracks: Object.freeze({
    type: 'barracks', label: 'Barracks',
    textureId: 'blade-runner-wrap-tea-house',
    file: '/textures/blade-runner/wrap-tea-house.jpg',
    md5: 'd8bd0610363599452e6ea374d3e0e736',
  }),
  depot: Object.freeze({
    type: 'depot', label: 'Depot',
    textureId: 'blade-runner-wrap-harbor',
    file: '/textures/blade-runner/wrap-harbor.jpg',
    md5: '033767271b2441ac8cef4f0dee07810a',
  }),
  outpost: Object.freeze({
    type: 'outpost', label: 'ARES outpost',
    textureId: 'blade-runner-wrap-dragon',
    file: '/textures/blade-runner/wrap-dragon.jpg',
    md5: 'a130cf03fa11ca0aeab77777fd1e49a9',
  }),
});

/** The border graphic for a type, or null when the type has none. */
export function borderGraphicFor(type) {
  return MARS2_BORDER_GRAPHICS[type] || null;
}

/** The border graphic for a mine's material id (iron-ore fallback, like the mine wraps). */
export function borderGraphicForMaterial(materialId) {
  return MARS2_BORDER_GRAPHICS[materialId] || MARS2_BORDER_GRAPHICS['iron-ore'];
}

/** The catalog path for a border type (through texturePath, never a bare string). */
export function borderGraphicPath(type) {
  const g = borderGraphicFor(type);
  return g ? texturePath(g.textureId) : null;
}

/** Every border type (7): each reads distinct by its graphic. */
export function borderGraphicTypes() {
  return Object.keys(MARS2_BORDER_GRAPHICS);
}

/**
 * Texture repeat for one border frame side: one tile per metre of
 * bar, like the mall borders (MALL_BORDER_BEAM_REPEAT). A beam runs
 * along the frame's width (tiles across U), a post along its depth
 * (tiles across V) — the repeat swaps with the orientation, or the
 * art stretches along the bar.
 */
export function borderRepeatFor(lengthM, orientation = 'beam') {
  const n = Math.max(1, Math.round(Number(lengthM) || 1));
  return orientation === 'post' ? { x: 1, y: n } : { x: n, y: 1 };
}

/**
 * The border material's emissive strength: vivid by day (the map
 * carries the colour in daylight) and fully glowing at night, so
 * the border IS a light source after dark.
 */
export const BORDER_EMISSIVE_DAY = 0.25;
export const BORDER_EMISSIVE_NIGHT = 1.0;

export function borderEmissiveIntensity(nightF) {
  const n = clampNightF(nightF);
  return BORDER_EMISSIVE_DAY + n * (BORDER_EMISSIVE_NIGHT - BORDER_EMISSIVE_DAY);
}
