// lib/colosseum/wraps.js — Colosseum texture-wrap register.
// Merlin, Dec 23 2026: "Wrap the world and make it epic".
// Every surface in the 3D pit wears a catalog wrap, mirrored in
// every edge — sky, sand, stone tiers, marble columns, banners,
// crowd stands, torches, gates, the Eye, effects. Tint rides on
// top of the wrap (enemy type colours, stagger gold, enrage red)
// — never instead of it. Zero bare flat colours, test-enforced.

import * as THREE from 'three';
// Merlin, Dec 28 2026: "wrap moves downwards" (the Colosseum).
// Downward flow at the Fortress beam rate: lib/wraps/flow.js
// BEAM_FLOW_SPEED = the Fortress outer beam (lib/fortress/
// blue-light.js BLUE_LIGHT_SCROLL_OUTER 0.12 offset/s, offset.y
// RISING = pattern falls). This is Merlin's explicit Colosseum
// direction, so it overrides the general flow law in
// lib/wraps/flow.js (water down / everything else up) HERE only.
import { BEAM_FLOW_SPEED } from '../wraps/flow.js';

export const COLOSSEUM_WRAP_FLOW_DOWN = BEAM_FLOW_SPEED; // 0.12/s

// The vertical arena wraps that flow. Floors (sand/cobble/mosaic/
// arenaFloor), the sky dome and the floor rings (goldGlow/orbs)
// stay still — a falling floor/sky reads as a bug, not energy.
export const COLOSSEUM_FLOWING_WRAPS = [
  'sandstone', 'ashlar', 'carved', 'plaster', 'crowd',
  'banner', 'panel', 'hero', 'marble', 'terracotta', 'cloth',
];

/** Scroll one wrap texture DOWNWARD at the Fortress beam rate. */
export function scrollColosseumWrap(tex, dt) {
  if (!tex || !tex.offset || !(dt > 0)) return;
  tex.offset.y = (tex.offset.y + COLOSSEUM_WRAP_FLOW_DOWN * dt) % 1;
}

export const COLOSSEUM_WRAPS = {
  sky: '/textures/worlds-cities-places/colosseum-background.jpg',
  hero: '/textures/worlds-cities-places/colosseum-hero.jpg',
  panel: '/textures/worlds-cities-places/colosseum-panel.jpg',
  orbs: '/textures/worlds-cities-places/colosseum-orbs.jpg',
  sand: '/textures/kombat/kombat-arena-floor.jpg',
  arenaFloor: '/textures/alien-predator/ap-crossover-arena-floor.jpg',
  sandstone: '/textures/rock/sandstone.jpg',
  stone: '/textures/rock/stone.jpg',
  ashlar: '/textures/blade-runner/kit/kit-stone-wall-ashlar.jpg',
  carved: '/textures/blade-runner/kit/kit-stone-wall-carved.jpg',
  marble: '/textures/god-planets/shared-column-marble.jpg',
  agoraMarble: '/textures/agora/marble.jpg',
  mosaic: '/textures/agora/mosaic.jpg',
  terracotta: '/textures/agora/terracotta.jpg',
  plaster: '/textures/agora/plaster.jpg',
  bronze: '/textures/agora/bronze.jpg',
  gold: '/textures/gold/gold-scratched.jpg',
  cloth: '/textures/agora/tunic-cloth.jpg',
  banner: '/textures/menus/ares/banner.jpg',
  crowd: '/textures/kombat/kombat-crowd-stand.jpg',
  fire: '/textures/fire/fire.jpg',
  iron: '/textures/quidditch/bludger-iron.jpg',
  blade: '/textures/blade-runner/ruin-marble.jpg',
  cobble: '/textures/agora/cobble.jpg',
};

const cache = new Map();

/** Load a catalog wrap, mirrored in every edge. Null off-browser. */
export function loadColosseumWrap(file, repeatX = 1, repeatY = 1) {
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

/** A fresh wrapped standard material (tint rides over the wrap). */
export function colosseumWrapMaterial(file, opts = {}, repeatX = 1, repeatY = 1) {
  return new THREE.MeshStandardMaterial({
    map: loadColosseumWrap(file, repeatX, repeatY) || undefined,
    roughness: 0.85,
    metalness: 0.05,
    ...opts,
  });
}

/** A fresh wrapped basic material (glows, rings, effects). */
export function colosseumWrapBasic(file, opts = {}, repeatX = 1, repeatY = 1) {
  return new THREE.MeshBasicMaterial({
    map: loadColosseumWrap(file, repeatX, repeatY) || undefined,
    ...opts,
  });
}
