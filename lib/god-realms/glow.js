// lib/god-realms/glow.js — the ONE shared god-planet glow /
// graphic-lighting treatment (Merlin, Dec 16 2026). All 24 god
// realms + their concourse/hub exteriors read from here; there
// are no per-god copies.
//
// STANDING GLOW LAW (Dec 8, lib/glow-distance.js): everything
// that glows ramps floor -> max MOVING AWAY, one shared
// brightness for everything, suns slightly brighter, nothing
// fully dark (ambient floor). This module delegates to that
// shared ramp — it does not invent its own numbers. (The old
// portal-border ramp ran the other way, max up close; fixed
// Dec 16 to delegate here — see portal-media.js.)
//
// EXTERIORS (verified Dec 16, components/GodOrbitRings.jsx):
// every one of the 24 planets already wears the same treatment
// in the shared satellite component — hull graphic as map AND
// emissiveMap registered on the distance ramp, additive glow
// shell (1.04x, god colour), equatorial accent ring, fog:false.
// No realm is missing exterior glow; that shell was declared
// phone-perfect and is NOT touched by this round.
//
// IN-REALM (components/god-realms/GodRealmPage.jsx, one shared
// page for all 24): portal arch + frame on this ramp, shimmer /
// plaza / threshold / mist / starfield shared wraps (catalogued
// Dec 15 as 'unassigned', wired now), hemisphere + rim light in
// the god's accent, ambient floor so no surface goes black,
// mirrored tiling on every tiled wrap, wrap light animates by
// scrolling the mirrored shimmer (emissive stays on the law).
//
// Pure module: no THREE, no DOM — node tests pin it.

import {
  AMBIENT_FLOOR,
  GLOW_MAX,
  GLOW_MIN,
  distanceGlowIntensity,
  glowDistanceT,
} from '../glow-distance.js';
import { GOD_BANDS } from '../god-orbits.js';

export { AMBIENT_FLOOR, GLOW_MAX, GLOW_MIN };

/** The god-realm glow brightness at a distance — the shared law. */
export function godGlowForDistance(distanceM) {
  return distanceGlowIntensity(distanceM, 1);
}

/** 0 near -> 1 far, for halo/shimmer opacity that follows the law. */
export function godGlowT(distanceM) {
  return glowDistanceT(distanceM);
}

/** Portal halo opacity: a floor so the arch always reads, rising
 *  with distance per the law, never washing the doorway out. */
export const GOD_HALO_OPACITY_FLOOR = 0.14;
export const GOD_HALO_OPACITY_MAX = 0.38;
export function godHaloOpacity(distanceM) {
  return GOD_HALO_OPACITY_FLOOR
    + (GOD_HALO_OPACITY_MAX - GOD_HALO_OPACITY_FLOOR) * godGlowT(distanceM);
}

/** In-realm light rig (one for all 24; tint comes from the god).
 *  Ambient stays well above AMBIENT_FLOOR — nothing fully dark —
 *  and the rim light is the graphic-lighting edge in accent. */
export const GOD_REALM_LIGHTING = Object.freeze({
  ambient: 0.55,
  hemisphereSky: 0.5, // sky tint = god accent, ground = warm dark
  hemisphereGround: '#2a1a08',
  key: 1.2, // warm directional, as before
  keyColor: '#ffe6b0',
  rim: 0.65, // accent directional from behind the portal ring
  fogDensity: 0.0008,
});

/** A god's glow tint (its band colour), gold fallback. */
export function godGlowTint(god) {
  const band = GOD_BANDS.find((b) => b.god === god);
  return band ? band.color : '#e8b64c';
}

/** Per-element tints for the shared glow graphics: the graphic
 *  is neutral light, the tint is applied in code per god, so one
 *  file serves all 24 (no 24 recolours to commission). */
export const GOD_GLOW_ELEMENTS = Object.freeze([
  'halo', 'portal-arch', 'shimmer', 'plaza-ring', 'threshold',
  'mist', 'starfield', 'centrepiece-halo', 'ground-pool',
  'rim-gradient', 'column-marble', 'path-stone',
]);

/**
 * The shared glow graphics registry. `reuse` entries already
 * exist in public/textures/god-planets/ (catalogued, were
 * unassigned — wired Dec 16, no new art needed). `file` entries
 * are the new commission in public/textures/god-planets/glow/;
 * until they land the procedural fallback (accent-tinted
 * gradient/sprite in code) carries the surface — never white,
 * never magenta, never black.
 */
export const GOD_GLOW_WRAPS = Object.freeze([
  { id: 'halo', surface: 'Planet + portal halo (radial light bleed sprite)', file: 'glow/halo.jpg', width: 1024, height: 1024, tile: 'cover', animate: 'opacity follows distance law', reuse: null, fallback: 'procedural radial gradient sprite, accent tint' },
  { id: 'portal-arch', surface: 'Portal arch trim over the lintel (all doorways)', file: 'glow/portal-arch.jpg', width: 1024, height: 512, tile: 'mirrored', animate: 'mirrored shimmer scroll', reuse: null, fallback: 'per-god border wrap + accent emissive' },
  { id: 'shimmer', surface: 'Doorway shimmer veil over the paused poster', file: null, width: 1024, height: 1024, tile: 'mirrored', animate: 'mirrored offset scroll', reuse: 'shared-portal-shimmer', reuseFile: 'shared-portal-shimmer.jpg', fallback: 'accent veil at 0.28 opacity' },
  { id: 'plaza-ring', surface: 'Portal-ring plaza band on the ground', file: null, width: 1024, height: 1024, tile: 'mirrored', animate: 'slow rotation', reuse: 'shared-plaza-ring', reuseFile: 'shared-plaza-ring.jpg', fallback: 'accent ring at 0.5 opacity' },
  { id: 'threshold', surface: 'Threshold disc under each doorway', file: null, width: 1024, height: 1024, tile: 'cover', animate: 'halo opacity law', reuse: 'shared-threshold', reuseFile: 'shared-threshold.jpg', fallback: 'accent ground ring' },
  { id: 'mist', surface: 'Ground mist overlay (whole realm floor)', file: null, width: 1024, height: 1024, tile: 'mirrored', animate: 'slow mirrored drift + rotation', reuse: 'shared-mist-overlay', reuseFile: 'shared-mist-overlay.jpg', fallback: 'none — fog carries it' },
  { id: 'starfield', surface: 'Starfield shell inside the sky graphic', file: null, width: 2048, height: 1024, tile: 'mirrored', animate: 'very slow rotation', reuse: 'shared-starfield', reuseFile: 'shared-starfield.jpg', fallback: 'sky graphic alone' },
  { id: 'centrepiece-halo', surface: 'Centrepiece dais halo ring', file: 'glow/centrepiece-halo.jpg', width: 1024, height: 1024, tile: 'cover', animate: 'distance-law emissive', reuse: null, fallback: 'accent ring + dais emissive on the ramp' },
  { id: 'ground-pool', surface: 'Light pool disc around the centrepiece', file: 'glow/ground-pool.jpg', width: 1024, height: 1024, tile: 'cover', animate: 'opacity follows distance law', reuse: null, fallback: 'procedural radial gradient disc, accent tint' },
  { id: 'rim-gradient', surface: 'Rim-light gradient (graphic lighting edge card)', file: 'glow/rim-gradient.jpg', width: 1024, height: 512, tile: 'mirrored', animate: 'static — light rig does the work', reuse: null, fallback: 'accent rim directional light' },
  { id: 'column-marble', surface: 'Portal plinth / column marble', file: null, width: 1024, height: 1024, tile: 'mirrored', animate: 'distance-law emissive', reuse: 'shared-column-marble', reuseFile: 'shared-column-marble.jpg', fallback: 'per-god border wrap on plinth' },
  { id: 'path-stone', surface: 'Path stones spawn -> centrepiece', file: null, width: 1024, height: 1024, tile: 'mirrored', animate: 'static, ambient floor lit', reuse: 'shared-path-stone', reuseFile: 'shared-path-stone.jpg', fallback: 'ground wrap alone' },
].map((w) => Object.freeze({
  ...w,
  path: w.file ? `/textures/god-planets/${w.file}`
    : `/textures/god-planets/${w.reuseFile}`,
})));

const BY_ID = new Map(GOD_GLOW_WRAPS.map((w) => [w.id, w]));
export function godGlowWrap(id) {
  return BY_ID.get(id) || null;
}
