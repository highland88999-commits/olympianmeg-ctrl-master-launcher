// lib/enyo/wraps.js — Enyo texture-wrap register.
// Merlin, Dec 23 2026: "Replace the characters in enyo with our
// characters. Wrap the world and maps". Every surface in the arena
// wears a catalog wrap, mirrored in every edge — all three maps
// (ground, sky, obstacles), the goddess monument and her dressing,
// the fallback soldier, the weapons and the team rings. Tint rides
// on top of the wrap (team colours, neon, bronze) — never instead
// of it. The roster characters themselves keep their own modelled
// GLB textures.

import * as THREE from 'three';

export const ENYO_WRAPS = {
  // Ruined Plaza
  plazaGround: '/textures/excalibur/courtyard-stone.jpg',
  plazaSky: '/textures/coney-island/sky-day.jpg',
  stone: '/textures/blade-runner/ruin-mossy-stone.jpg',
  stoneDark: '/textures/blade-runner/ruin-marble.jpg',
  crate: '/textures/perfect-storm/ps-harbour-crates-barrels-gear.jpg',
  // Neon Depot
  depotGround: '/textures/blade-runner/track-asphalt.jpg',
  depotSky: '/textures/christmas-light-drive/night-sky.jpg',
  container: '/textures/blade-runner/ruin-corrugated.jpg',
  containerRust: '/textures/blade-runner/ruin-corrugated-rusted.jpg',
  neonPylon: '/textures/blade-runner/ruin-neon-sign.jpg',
  // Dust Hollow
  hollowGround: '/textures/coney-island/beach-sand.jpg',
  hollowSky: '/textures/calendar/calendar-bg-desert-dusk.jpg',
  rock: '/textures/solar-suite/solar-canyon-rock.jpg',
  canyon: '/textures/music-arena/arena-canyon.jpg',
  // The goddess + dressing
  bronze: '/textures/agora/bronze.jpg',
  bloodCloth: '/textures/blood/blood.jpg',
  gold: '/textures/gold/gold-scratched.jpg',
  monumentStone: '/textures/excalibur/stone-anvil.jpg',
  raven: '/textures/blade-runner/proj-raven.jpg',
  // Fallback soldier + weapons + team ring
  armor: '/textures/quidditch/bludger-iron.jpg',
  cloth: '/textures/agora/tunic-cloth.jpg',
  trim: '/textures/gold/gold-scratched.jpg',
  weaponDark: '/textures/quidditch/bludger-iron.jpg',
  weaponPoly: '/textures/perfect-storm/ps-crew-oilskins.jpg',
  weaponSteel: '/textures/excalibur/excalibur-blade.jpg',
};

const cache = new Map();

/** Load a catalog wrap, mirrored in every edge. Null off-browser. */
export function loadEnyoWrap(file, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') {
    // Headless (node tests): a mirrored placeholder so materials
    // still carry a wrap; the browser loads the real catalog art.
    const data = new Uint8Array([200, 190, 175, 255]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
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

/** A fresh wrapped standard material (tint rides over the wrap). */
export function enyoWrapMaterial(file, opts = {}, repeatX = 1, repeatY = 1) {
  return new THREE.MeshStandardMaterial({
    map: loadEnyoWrap(file, repeatX, repeatY) || undefined,
    roughness: 0.85,
    metalness: 0.05,
    ...opts,
  });
}
