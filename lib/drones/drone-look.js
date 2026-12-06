// lib/drones/drone-look.js — the streaming drone's look (Merlin, Dec 5–6, 2026).
//
// The VIDEO is the standard: dark panelled spheres above the player,
// glowing gold omega double-arch inlays, centre lens = a dark disc with
// a SMALLER GOLD OMEGA inside it, gold streaks flaring upward.
//
//   Body: dark gunmetal sphere with panel lines.
//   Omega: GOLD over the omega archway — glowing gold double-arch inlays
//     (emissive), NOT indentations (the video wins over the sketch here).
//   Lens: a glossy black disc acting as a ONE-WAY MIRROR (high metalness,
//     low roughness) with a smaller gold omega inside it.
//   NO antennas. NO propellers. (The geometry spec below is the testable
//     form of that rule — see DRONE_GEOMETRY_SPEC.)
//   Gold wrap: Merlin's gold-streaks photo (database entry
//     'streaming-drones-gold-streaks'), mirrored in every edge (the
//     standing wrap rule), scrolling UP RAPIDLY — the living wrap.
//     Scroll direction follows the house fire convention
//     (lib/textures/fire.js): scrolling UP means offset.y FALLS.
//
// Pure module + material factory: takes THREE + a TextureLoader so node
// tests can stub both (the lava-rock / fire shape).

import { texturePath } from '../textures/catalog.js';

/** Gold-streaks wrap image (database entry 'streaming-drones-gold-streaks'). */
export const DRONE_GOLD_MAP = texturePath('streaming-drones-gold-streaks');

/** Body radius, in metres — a hand-sized camera sphere, not a vehicle. */
export const DRONE_BODY_RADIUS_M = 0.28;

/** Dark gunmetal body colour. */
export const DRONE_BODY_COLOR = '#2a2d33';

/** Panel-line colour: darker than the body, so the seams read. */
export const DRONE_PANEL_COLOR = '#14161a';

/** Gold inlay colour (the omega arches + the lens omega). */
export const DRONE_GOLD = '#d4af37';

/** Lens colour: near-black gloss, the one-way mirror. */
export const DRONE_LENS_COLOR = '#050505';

/** Lens radius, in metres — the circle in the centre of the body. */
export const DRONE_LENS_RADIUS_M = 0.11;

/** Lens omega radius, in metres — smaller than the lens, inside it. */
export const DRONE_LENS_OMEGA_RADIUS_M = 0.06;

/** Lens mirror finish: high metalness, low roughness. */
export const DRONE_LENS_METALNESS = 1.0;
export const DRONE_LENS_ROUGHNESS = 0.08;

/** Gold glow strength for the omega inlays (emissive intensity). */
export const DRONE_GOLD_EMISSIVE_INTENSITY = 1.6;

/**
 * Gold scroll speed, texture-offset units per second. RAPID — four
 * times the fire wrap's rise (0.15) — the streaks race upward, the
 * wrap feels alive. Direction: offset.y FALLS, the fire convention
 * for scrolling UP (see scrollDroneGold).
 */
export const DRONE_SCROLL_UP = 0.6;

/** Gold wrap repeat across the sphere (mirrored both edges). */
export const DRONE_GOLD_REPEAT = 2;

/**
 * The geometry spec — the testable form of the look rules. The swarm
 * builds exactly these parts and nothing else: a sphere body, panel
 * lines, gold omega double-arch inlays, a lens, a gold omega inside
 * the lens. NO antennas, NO propellers — ever.
 */
export const DRONE_GEOMETRY_SPEC = Object.freeze({
  body: 'sphere',
  antennas: false,
  propellers: false,
  parts: Object.freeze(['body', 'panel-lines', 'omega-arch-inlays', 'lens', 'lens-omega']),
});

// Load the gold-streaks wrap, mirrored in every edge, at the given repeat.
export function makeDroneGoldTexture(THREE, loader, repeat = DRONE_GOLD_REPEAT) {
  const tex = loader.load(DRONE_GOLD_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, 1);
  return tex;
}

// The body material: the gold photo is BOTH the map AND the emissiveMap
// (the lava-rock shape) — the bright gold streaks glow at their own
// colour while the near-black ground emits ~nothing.
export function makeDroneBodyMaterial(THREE, loader) {
  const tex = makeDroneGoldTexture(THREE, loader);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: '#ffffff',
    emissiveIntensity: 0.9,
    color: DRONE_BODY_COLOR,
    metalness: 0.85,
    roughness: 0.35,
  });
}

// The lens material: the one-way mirror — glossy black, high metalness,
// low roughness, so it reads as glass over darkness, not paint.
export function makeDroneLensMaterial(THREE) {
  return new THREE.MeshStandardMaterial({
    color: DRONE_LENS_COLOR,
    metalness: DRONE_LENS_METALNESS,
    roughness: DRONE_LENS_ROUGHNESS,
  });
}

// The gold inlay material: the omega arches glow gold on their own.
export function makeDroneGoldMaterial(THREE) {
  return new THREE.MeshStandardMaterial({
    color: DRONE_GOLD,
    emissive: DRONE_GOLD,
    emissiveIntensity: DRONE_GOLD_EMISSIVE_INTENSITY,
    metalness: 0.6,
    roughness: 0.3,
  });
}

// Animate the gold wrap: the streaks scroll UP RAPIDLY — offset.y
// FALLS, the house fire convention (lib/textures/fire.js scrollFire).
// Pure in (tex, dt): the offset advances and wraps into [0, 1).
export function scrollDroneGold(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.y = (((tex.offset.y - DRONE_SCROLL_UP * dt) % 1) + 1) % 1;
}
