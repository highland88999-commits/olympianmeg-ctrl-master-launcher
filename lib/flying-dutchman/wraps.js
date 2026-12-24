// lib/flying-dutchman/wraps.js — Flying Dutchman texture-wrap register.
// Merlin, Dec 23 2026: "Wrap the Flying Dutchman and perfect that
// world". Every surface in the world wears a catalog wrap, mirrored
// in every edge — sea, storm sky, hull, deck, masts, sails, cannons,
// crew, islands, docks, chests, kraken, gulls and sea life. Tint
// rides on top of the wrap (skins, ghost pallor) — never instead of
// it. The Dutchman's own default skin keeps Merlin's blue
// scratched-metal hull (Nov 15 2026); every other skin now wears
// the catalog hull wrap tinted, instead of going bare.

import * as THREE from 'three';

export const DUTCHMAN_WRAPS = {
  sea: '/textures/perfect-storm/ps-ocean-gale-sea.jpg',
  sky: '/textures/perfect-storm/ps-ocean-storm-sky.jpg',
  hull: '/textures/perfect-storm/ps-loop-sinking-hull.jpg',
  deck: '/textures/blade-runner/kit/kit-wood-floor-dark-oak.jpg',
  wood: '/textures/blade-runner/ruin-weathered-wood.jpg',
  darkWood: '/textures/blade-runner/ruin-charred-wood.jpg',
  sail: '/textures/excalibur/tent-canvas.jpg',
  trim: '/textures/gold/gold-scratched.jpg',
  iron: '/textures/quidditch/bludger-iron.jpg',
  crew: '/textures/perfect-storm/ps-crew-oilskins.jpg',
  robe: '/textures/agora/tunic-cloth.jpg',
  rock: '/textures/fortress/mountain-blue-rock.jpg',
  sand: '/textures/coney-island/beach-sand.jpg',
  dock: '/textures/perfect-storm/ps-harbour-dock-pilings.jpg',
  chest: '/textures/nyc/nyc-interior-wood-furniture.jpg',
  gold: '/textures/gold/gold-scratched.jpg',
  kraken: '/textures/medusa/snake-scales.jpg',
  feather: '/textures/agora/gull-feather.jpg',
  dolphin: '/textures/perfect-storm/ps-fish-mako-shark.jpg',
  fish: '/textures/perfect-storm/ps-fish-swordfish.jpg',
  weed: '/textures/alien-predator/ap-predator-jungle-canopy.jpg',
  rope: '/textures/perfect-storm/ps-boat-line-drum.jpg',
  barrel: '/textures/perfect-storm/ps-harbour-crates-barrels-gear.jpg',
};

const cache = new Map();

/** Load a catalog wrap, mirrored in every edge. Null off-browser. */
export function loadDutchmanWrap(file, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  if (!cache.has(file)) {
    let tex;
    try {
      tex = new THREE.TextureLoader().load(file);
    } catch {
      return null; // no image loader (node test stub) — bare fallback
    }
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cache.set(file, tex);
  }
  const tex = cache.get(file).clone();
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Put a mirrored catalog wrap on an existing material. */
export function applyDutchmanWrap(material, file, repeatX = 1, repeatY = 1) {
  if (!material) return material;
  const tex = loadDutchmanWrap(file, repeatX, repeatY);
  if (tex) {
    material.map = tex;
    material.needsUpdate = true;
  }
  return material;
}

/** A fresh wrapped standard material (tint rides over the wrap). */
export function dutchmanWrapMaterial(file, opts = {}, repeatX = 1, repeatY = 1) {
  return new THREE.MeshStandardMaterial({
    map: loadDutchmanWrap(file, repeatX, repeatY) || undefined,
    roughness: 0.85,
    metalness: 0.05,
    ...opts,
  });
}
