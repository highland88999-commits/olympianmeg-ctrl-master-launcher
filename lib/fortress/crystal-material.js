// lib/fortress/crystal-material.js — the Fortress crystal material
// (Dec 2, 2026). One source of truth for the crystal look, so the ring
// build, the add-crystal path and the save pulse all agree.
//
//   map (Dec 2 ~02:44): Merlin's frosted-ice image as the texture map.
//     Mirrored in every edge (the standing wrap rule, Dec 2 ~03:12).
//   colour (Dec 2 ~02:44): from a SUBTLE emissive glow, icy blue,
//     matching the image — subtle, not loud. The crystal's own colour
//     (the vault matrix / the user's pick) still tints the frost map
//     through `color`; the emissive stays icy blue whatever the tint.
//   transparency (Dec 2 ~02:45): the wrap is SEMI-TRANSPARENT so the
//     crystals stay glassy and the light reads through them. The bar
//     (Merlin's words): "Enough for light to get through but not
//     enough that they are washed out." Calibration by eye on the
//     preview screenshots (probe-fortress-floor vs preview-shot):
//     0.78 first — the side crystals washed pale against the bright
//     floor, the fern frost barely read. 0.85 chosen — the frost and
//     the ice blue read, the glow still shows, and the light still
//     passes through. Final value below.
//
// The user's own recolour (handleColorChange in the page) still sets
// color + emissive to their pick — that is their choice, and it keeps
// the resting intensity below, so it stays subtle.

import { CRYSTAL_FROST_IMAGE } from './frost-textures.js';

/** Crystal wrap image (re-exported for the page's loader call). */
export const CRYSTAL_MAP = CRYSTAL_FROST_IMAGE;

/** Icy-blue emissive, matching the frost image. */
export const CRYSTAL_EMISSIVE = 0x8fc8e8;

/** Resting emissive intensity — subtle, not loud. */
export const CRYSTAL_EMISSIVE_INTENSITY = 0.3;

/** Semi-transparent wrap opacity (calibrated by eye, see above). */
export const CRYSTAL_OPACITY = 0.85;

export const CRYSTAL_METALNESS = 0.25;
export const CRYSTAL_ROUGHNESS = 0.15;

// Build the shared crystal material for a crystal of the given colour.
// `loader` is a THREE.TextureLoader. The material is transparent so
// the light reads through the frost; depthWrite stays on (the default)
// so the ring of crystals occludes correctly. The map is mirrored in
// every edge (the standing wrap rule).
export function makeCrystalMaterial(THREE, loader, color) {
  const map = loader.load(CRYSTAL_MAP);
  map.wrapS = THREE.MirroredRepeatWrapping;
  map.wrapT = THREE.MirroredRepeatWrapping;
  return new THREE.MeshStandardMaterial({
    map,
    color,
    emissive: CRYSTAL_EMISSIVE,
    emissiveIntensity: CRYSTAL_EMISSIVE_INTENSITY,
    metalness: CRYSTAL_METALNESS,
    roughness: CRYSTAL_ROUGHNESS,
    transparent: true,
    opacity: CRYSTAL_OPACITY,
  });
}
