// lib/light-sources.js — light sources, bigger scale (Merlin, Dec 6, 2026).
//
// Extends the Mars 2 night-lighting round (lib/mars2/night-lighting.js):
// the user, the windows and the hologram projections are light sources
// too — the same glow-up concept, one scale bigger. Pure, node-safe:
// the scenes and the tests share these numbers. No three.js here —
// only registries + deterministic math.
//
// WHY: the night-lighting round proved Mars 2 reads at night once
// buildings, vehicles and the ground carry light. What was left
// dark: the walker themself (the ground at their feet went dark
// away from structures), the windows (bright planes that threw no
// light on anything), and the holograms (bright neon that lit
// nothing around it). This module is the light for those three.
//
// PERFORMANCE (the phone matters): windows and projections are
// numerous — a real point light on every one would choke the
// phone. So the pools are SMALL and DISTANCE-GATED, the previous
// round's pattern: a handful of real lights (3 per pool) that snap
// to the nearest sources within 70 m of the camera and fade with
// distance; anything out of range gets visible=false, and three.js
// drops invisible lights from the shader's light count
// (projectObject skips them), so the shader never carries the
// whole city at once, only the neighbourhood. The user light is
// one light that follows the walker.
//
// BLADE RUNNER has no day/night cycle (fixed lighting), so its
// lights are always on. Mars 2 lights are nightF-gated like the
// previous round (0 by day, max at night).

const clamp01 = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
};

// ── the user as a light source ───────────────────────────────────────
// A lantern/headlamp glow that rides with the walker, so the ground
// and things around them are lit at night even away from structures.

/** User light: warm, like a lantern. */
export const USER_LIGHT_COLOR = '#ffb37a';
/** Mars 2: night-gated intensity at full night (0 by day). */
export const USER_LIGHT_MARS2_MAX = 14;
export const USER_LIGHT_MARS2_DIST = 25;
/** Blade Runner: always on (no day to gate against). Raised
 *  10/22 -> 20/30 Dec 15, 2026 (street darkness round). */
export const USER_LIGHT_BR_MAX = 20;
export const USER_LIGHT_BR_DIST = 30;
export const USER_LIGHT_DECAY = 2;

/** User-light intensity for a night factor (0 day → 1 night). */
export function userLightIntensity(nightF, maxIntensity) {
  return clamp01(nightF) * Number(maxIntensity || 0);
}

// ── nearest-source pools (windows + holograms) ───────────────────────
// The pool pattern: keep a few real lights, snap them to the
// nearest sources, fade with distance, hide the rest.

/** Window pool: one pool per Blade Runner city (3 lights each). */
export const WINDOW_LIGHT_POOL = 3;
/** Hologram pool: one pool for all 50 projections + 6 HoloAds. */
export const HOLO_LIGHT_POOL = 3;
/** Sources only count inside this range of the camera (same 70 m rule as the structure lights). */
export const POOL_LIGHT_MAX_DIST_M = 70;
/** Window lights: modest — they sit 1.6 m off a facade. */
export const WINDOW_LIGHT_MAX = 8;
export const WINDOW_LIGHT_DIST = 12;
/** Hologram lights: stronger + longer reach, so the glow catches
 *  the facade and the street below the plane. */
export const HOLO_LIGHT_MAX = 30;
export const HOLO_LIGHT_DIST = 45;
export const HOLO_LIGHT_DECAY = 1.6;
/** Window light colours: warm gold / cool blue, matching the
 *  instanced windows' own colours. */
export const WINDOW_LIGHT_WARM = '#ffb37a';
export const WINDOW_LIGHT_COOL = '#9fd8ff';

/**
 * The N nearest sources to the camera inside maxDistM.
 * Sources are { x, y, z, ... } (any extra fields ride along);
 * cam is { x, y, z }. Returns the picks sorted nearest-first,
 * each with distM attached. Pure + deterministic — same input,
 * same picks, so the lights never flicker between frames.
 */
export function nearestSources(sources, cam, maxN, maxDistM) {
  const list = Array.isArray(sources) ? sources : [];
  const cx = Number(cam && cam.x) || 0;
  const cy = Number(cam && cam.y) || 0;
  const cz = Number(cam && cam.z) || 0;
  const n = Math.max(0, Math.floor(Number(maxN) || 0));
  const maxD = Number(maxDistM);
  const scored = [];
  for (const s of list) {
    if (!s || !Number.isFinite(Number(s.x)) || !Number.isFinite(Number(s.y)) || !Number.isFinite(Number(s.z))) continue;
    const d = Math.hypot(Number(s.x) - cx, Number(s.y) - cy, Number(s.z) - cz);
    if (Number.isFinite(maxD) && d > maxD) continue;
    scored.push({ source: s, distM: d });
  }
  scored.sort((a, b) => a.distM - b.distM);
  return scored.slice(0, n).map(({ source, distM }) => ({ ...source, distM }));
}

/**
 * A pool light's intensity at a distance: full up close, fading
 * linearly to 0 at maxDistM, 0 beyond. The fade is what keeps the
 * lights from popping as the walker moves and the pool re-picks.
 */
export function poolLightIntensity(distM, maxDistM, maxIntensity) {
  const d = Number(distM);
  const maxD = Number(maxDistM);
  const maxI = Number(maxIntensity);
  if (!Number.isFinite(d) || !Number.isFinite(maxD) || maxD <= 0 || !Number.isFinite(maxI)) return 0;
  if (d >= maxD) return 0;
  return maxI * (1 - d / maxD);
}

/**
 * Outward normal of a plane rotated [0, ry, 0]: a plane's geometry
 * faces +Z, so after the yaw its normal is (sin ry, 0, cos ry).
 * Used to place a holo light 2 m in front of its plane.
 */
export function planeNormalFromRy(ry) {
  const r = Number(ry) || 0;
  return { nx: Math.sin(r), nz: Math.cos(r) };
}

// ── the spinner spotlight (Fortress beam wrap addition) ──────────────
// The spinner's double-cone beacon wears the Fortress beam wrap
// (lib/fortress/blue-light.js) and already has a pulsing point
// light — but its headlights were a FAKE meshBasicMaterial sphere,
// the same class of bug the rover headlights were. This round
// gives it a real forward spotlight + beam cone, the rover
// headlight pattern, so the beam throws ahead of the craft.
// Blade Runner has no day, so the spotlight is always on.

/** Spinner spotlight: warm-white, like the rover headlights. */
export const SPINNER_SPOT_COLOR = '#fff3c4';
export const SPINNER_SPOT_INTENSITY = 60;
export const SPINNER_SPOT_DIST = 30;
export const SPINNER_SPOT_ANGLE = 0.5;
export const SPINNER_SPOT_PENUMBRA = 0.5;
export const SPINNER_SPOT_DECAY = 2;
/** The spotlight sits at the nose and throws this far ahead. */
export const SPINNER_SPOT_TARGET_AHEAD_M = 15;

// ── the train headlights (Blade Runner, Merlin Dec 7, 2026) ───────────
// The Blade Runner train gets the rover headlight pattern — one real
// forward spotlight + beam cone + lamp spheres on the lead car — only
// with more distance covered: the train runs the per-city loops at
// 14 m/s and must light the track ahead. Rover numbers for comparison
// (lib/mars2/night-lighting.js): distance 35 m, target 12 m ahead,
// intensity 80, angle 0.45, beam cone 6 m long / 1.6 m radius.
// Blade Runner has no day, so the lights are always on (like the
// spinner's), not night-gated like the rover's.

/** Train headlights: warm white, the rover's lamp colour. */
export const TRAIN_HEADLIGHT_COLOR = '#fff2c8';
/** Brighter than the rover (80) so the pool still reads at 80 m with decay 2. */
export const TRAIN_HEADLIGHT_INTENSITY = 200;
/** 80 m — more than double the rover's 35 m. */
export const TRAIN_HEADLIGHT_DISTANCE = 80;
/** Slightly tighter than the rover's 0.45 — a beam down the track. */
export const TRAIN_HEADLIGHT_ANGLE = 0.4;
export const TRAIN_HEADLIGHT_PENUMBRA = 0.5;
export const TRAIN_HEADLIGHT_DECAY = 2;
/** The spotlight target sits this far ahead of the lead car (rover: 12 m). */
export const TRAIN_HEADLIGHT_TARGET_AHEAD_M = 30;
/** Beam cone: 24 m long, 2.2 m base radius (rover: 6 m / 1.6 m). */
export const TRAIN_BEAM_LENGTH_M = 24;
export const TRAIN_BEAM_RADIUS_M = 2.2;
/** Beam opacity (rover: 0.06 x nightF; Blade Runner has no day). */
export const TRAIN_BEAM_OPACITY = 0.06;
/** Lamp spheres on the lead car's front face (car is 4.4 m wide). */
export const TRAIN_LAMP_OFFSET_X = 1.2;
export const TRAIN_LAMP_Y = 0.9;

// ── the outpost window spill (Mars 2) ────────────────────────────────
// The dome windows are warm planes that throw no light outside.
// Two spill lights, one per dome, just outside the shell at the
// window band, night-gated in the Outpost useFrame like the porch
// light — so the ground in front of the windows is lit at night.

/** Outpost window spill: warm, same strength as a structure light. */
export const OUTPOST_WINDOW_SPILL_COLOR = '#ffb37a';
export const OUTPOST_WINDOW_SPILL_INTENSITY = 6;
export const OUTPOST_WINDOW_SPILL_DIST = 10;
export const OUTPOST_WINDOW_SPILL_DECAY = 2;

/** Window-spill intensity for a night factor (0 by day). */
export function outpostWindowSpillIntensity(nightF) {
  return clamp01(nightF) * OUTPOST_WINDOW_SPILL_INTENSITY;
}
