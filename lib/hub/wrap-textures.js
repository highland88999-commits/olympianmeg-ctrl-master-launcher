// lib/hub/wrap-textures.js — the imperative hub wrap path (Merlin, Dec 8, 2026).
//
// The Christmas world builders (components/christmas-market/,
// components/santas-workshop/, components/christmas-light-drive/,
// components/candy-cane-village/, components/snowman-village/,
// components/krampus/) and the Christmas tree (lib/seasonal/tree.js)
// build imperatively — they take (THREE, scene) and create materials
// directly, so they cannot use useTexture (which suspends inside
// R3F). These builders load their wraps with a THREE.TextureLoader
// and apply them when they land (the DroneSwarm pattern): the world
// builds plain first and the wraps pop in as they load — never a hole,
// never a blank mesh, and a failed load leaves the plain colour.
//
// The glow/tint rules live in lib/hub/wraps.js (the plan) and are
// applied by applyWrapToMaterial():
//  - map = the wrap texture, always.
//  - tint=false -> colour set white so the graphic reads true;
//    tint=true -> the material colour is kept (it is the tint).
//  - glow=true on a standard material -> emissiveMap = the texture;
//    emissive white when tint=false (the graphic IS the colour), or
//    the existing emissive colour when tint=true (the material's
//    emissive is already its tint colour). emissiveIntensity is set
//    only when the row carries one (0.6 = PLANET_SURFACE_EMISSIVE_
//    INTENSITY, the planets-light constant); a null row keeps the
//    material's existing intensity.
//  - glow=true on a basic material -> the map itself is the light
//    (basic materials are unlit); no emissiveMap exists there.
//  - glow=false -> no emissiveMap is set (snow, wood, stone, tower
//    backing, menu pills and the rest never glow).
//
// No real point lights are added per wrap — emissive only, the same
// as the planets-light round (lib/ships/glow.js).

import { texturePath } from '../textures/catalog.js';
import { hubWrapRow } from './wraps.js';

/** Apply a loaded wrap texture to a material, following the plan
 *  row's glow/tint metadata. Pure — safe to unit test with a stub
 *  material. Returns the material. */
export function applyWrapToMaterial(material, texture, row) {
  if (!material || !texture || !row) return material;
  material.map = texture;
  if (!row.tint) {
    // The graphic is the colour — read it true.
    if (material.color && typeof material.color.set === 'function') {
      material.color.set(0xffffff);
    }
  }
  if (row.glow && !material.isMeshBasicMaterial) {
    // A standard material that is a light source: the texture is
    // the light under the wrap (planets-light principle).
    material.emissiveMap = texture;
    if (material.emissive && typeof material.emissive.set === 'function') {
      if (row.tint) {
        // Tinted glow: the emissive is the tint colour. If the
        // material never had an emissive (black), use its colour
        // (the tint); otherwise keep the emissive it already has.
        const emissiveHex = typeof material.emissive.getHex === 'function'
          ? material.emissive.getHex()
          : 0;
        if (emissiveHex === 0 && material.color && typeof material.emissive.copy === 'function') {
          material.emissive.copy(material.color);
        }
      } else {
        material.emissive.set(0xffffff);
      }
    }
    if (row.emissiveIntensity !== null && row.emissiveIntensity !== undefined) {
      material.emissiveIntensity = row.emissiveIntensity;
    }
  }
  if (typeof material.needsUpdate !== 'undefined') {
    material.needsUpdate = true;
  }
  return material;
}

/** Load a hub wrap texture and apply it to a material when it lands.
 *  THREE and the loader are passed in so the builder owns them.
 *  `track` (optional) receives the loaded texture so the builder
 *  can dispose it with the rest of the world. A failed load calls
 *  nothing — the material keeps its plain colour. */
export function wireWrapTexture(THREE, loader, material, surface, track, repeat) {
  const row = hubWrapRow(surface);
  if (!row) return;
  const url = texturePath(row.catalogId);
  if (!url) return;
  // A builder in a minimal-THREE environment (tests, SSR) may have no
  // TextureLoader — the material keeps its plain colour, never a hole.
  if (!loader || typeof loader.load !== 'function') return;
  loader.load(
    url,
    (tex) => {
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      // Mirrored repeat (Merlin wrap law): big surfaces tile the
      // graphic instead of stretching one copy flat/invisible.
      if (Array.isArray(repeat) && tex.repeat) tex.repeat.set(repeat[0], repeat[1]);
      if ('anisotropy' in tex) tex.anisotropy = 4;
      tex.colorSpace = THREE.SRGBColorSpace;
      applyWrapToMaterial(material, tex, row);
      if (typeof track === 'function') track(tex);
    },
    undefined,
    () => {
      // Leave the material plain on a failed load — never a hole.
    },
  );
}

/** The plan row (glow / tint / emissiveIntensity) for a hub surface,
 *  or null. Re-exported so builders read the metadata from one place. */
export function hubRow(surface) {
  return hubWrapRow(surface);
}
