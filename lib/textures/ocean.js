// lib/textures/ocean.js — the ocean wrap (Merlin, Dec 2, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// Blue rippling water — a wrap FOR oceans, everywhere (standing rule,
// repo-wide, Dec 2 ~03:12). Earth 2 wears it on the water plane and
// the horizon sea ring (components/earth2/Earth2World.jsx); oceans in
// other worlds still need the wrap (see STATE.md).
//
//   MIRRORED IN EVERY EDGE: the standing wrap rule — the texture
//     tiles mirrored on S and T so it runs on seamlessly, no seams,
//     "an endless feel".
//   LIGHT MAKES IT FEEL ALIVE: the light shimmers across the ripples.
//     The texture drifts diagonally, slow (OCEAN_SCROLL_X /
//     OCEAN_SCROLL_Y offset units per second) — the ripples slide
//     under the fixed sun, so the glint plays across the water the
//     way the fire's rising motion makes the fire alive. The low
//     roughness (0.12) keeps the sun glint sharp; the photo itself
//     carries the blue, so the material colour goes white (the old
//     Earth 2 water tinted a pale canvas texture deep blue — the
//     photo needs no tint).
//   REPEAT: the Earth 2 plane tiles once per 46.67 m (repeat 30 over
//     its 1400 m span — the tile the plane already snapped to, so
//     the texture never swims as the plane follows the camera). The
//     horizon ring spans 4600 m across, so it repeats 98 times for
//     the same tile scale — the sea reads the same to the horizon.

import { texturePath } from './catalog.js';

/** Ocean wrap image (database entry 'ocean-water'). */
export const OCEAN_MAP = texturePath('ocean-water');

/** Translucent, so the swimmers read beneath it (as before) — but
 * solid enough that the photo's blue reads even over a bright
 * underlay: 0.5 washed out to a faint tint on the probe's ice
 * floor. */
export const OCEAN_OPACITY = 0.65;

/** Low roughness keeps the sun glint on the ripples. */
export const OCEAN_ROUGHNESS = 0.12;

/** Repeat for the Earth 2 water plane: one tile per 46.67 m. */
export const OCEAN_REPEAT = 30;

/** Repeat for the horizon sea ring (4600 m across, same tile scale). */
export const OCEAN_RING_REPEAT = 98;

/** Shimmer drift: the light slides across the ripples, slow diagonal. */
export const OCEAN_SCROLL_X = 0.008;
export const OCEAN_SCROLL_Y = 0.005;

// Load the ocean texture, mirrored in every edge, at the given repeat.
export function makeOceanTexture(THREE, loader, repeat = OCEAN_REPEAT) {
  const tex = loader.load(OCEAN_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// Build one ocean-wrap material (a water surface). The photo carries
// the blue, so the colour stays white.
export function makeOceanMaterial(THREE, loader, repeat = OCEAN_REPEAT) {
  return new THREE.MeshStandardMaterial({
    map: makeOceanTexture(THREE, loader, repeat),
    color: 0xffffff,
    transparent: true,
    opacity: OCEAN_OPACITY,
    roughness: OCEAN_ROUGHNESS,
    metalness: 0,
    depthWrite: false,
  });
}

// Animate the ocean: drift the texture diagonally, slow, so the light
// shimmers across the ripples. `tex` is the texture (not the material)
// — the plane and the ring share the drift rate; call once per texture
// per frame. Pure in (dt): the offset advances and wraps into [0, 1).
export function scrollOcean(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.x = (((tex.offset.x + OCEAN_SCROLL_X * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + OCEAN_SCROLL_Y * dt) % 1) + 1) % 1;
}
