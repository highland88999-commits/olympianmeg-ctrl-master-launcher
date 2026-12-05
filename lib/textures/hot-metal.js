// lib/textures/hot-metal.js — the Ghost Rider chain wrap (Merlin, Dec 4, 2026).
// Pure helpers take THREE (+ a texture) so node tests can stub both;
// the hook follows the gold-texture pattern (module cache,
// TextureLoader in useEffect, null until loaded — the chain never
// goes blank, the grey brushed canvas is the fallback until it lands).
//
// Hot orange brushed metal — Merlin's photo, Dec 4 ~22:15. It wraps
// the Ghost Rider's chain: the 7 torus links across his chest AND
// the thrown chain's extend + coil links (lib/ghost-rider/chain.js
// is the law; app/ghost-rider/world3d.js is the scene). Database
// entry 'ghost-rider-hot-metal' (lib/textures/catalog.js).
//
//   MIRRORED IN EVERY EDGE (the standing wrap rule): wrapS + wrapT
//   are MirroredRepeatWrapping, so the metal tiles with no seam
//   around a link.
//   LIVING LIGHT: the texture crawls slowly along the links and the
//   ember glow breathes at ~1 Hz, so the chain feels hot rather
//   than painted on (see scrollHotMetal).

import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { texturePath } from './catalog.js';

/** Hot-metal wrap image (database entry 'ghost-rider-hot-metal'). */
export const HOT_METAL_MAP = texturePath('ghost-rider-hot-metal');

/** Hot metal: mostly metal, fairly smooth — the light plays off it. */
export const HOT_METAL_METALNESS = 0.8;
export const HOT_METAL_ROUGHNESS = 0.35;

/** Ember glow the hot metal carries (the chain is always burning). */
export const HOT_METAL_EMISSIVE = '#ff5a00';

/** Living-light crawl: texture offset units per second along the links. */
export const HOT_METAL_SCROLL = 0.05;

/** Living-light breathing: emissive breathes at ~1 Hz, ±10%. */
export const HOT_METAL_BREATHE_SPEED = 6;
export const HOT_METAL_BREATHE_AMPLITUDE = 0.1;

// Build one hot-metal chain material from an already-loaded texture.
// `emissiveIntensity` is per use: the Rider's chest chain 0.25, a
// thrown chain flying 0.5, the coil around the target 0.9 — the
// emissive each phase already carried before the wrap.
export function makeHotMetalMaterial(THREE, texture, { emissiveIntensity = 0.25 } = {}) {
  texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.wrapT = THREE.MirroredRepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    color: '#ffffff',
    metalness: HOT_METAL_METALNESS,
    roughness: HOT_METAL_ROUGHNESS,
    emissive: HOT_METAL_EMISSIVE,
    emissiveIntensity,
  });
  mat.userData.hotMetalBaseEmissive = emissiveIntensity;
  return mat;
}

// Animate the hot metal: the texture crawls slowly along the links
// and the ember glow breathes, so the chain feels alive rather than
// painted on. `timeS` is the running clock in seconds; a pure
// function of (dt, timeS), so it is testable.
export function scrollHotMetal(material, dt, timeS) {
  material.map.offset.x =
    (((material.map.offset.x + HOT_METAL_SCROLL * dt) % 1) + 1) % 1;
  const base = material.userData && Number.isFinite(material.userData.hotMetalBaseEmissive)
    ? material.userData.hotMetalBaseEmissive
    : 0.25;
  material.emissiveIntensity =
    base * (1 + HOT_METAL_BREATHE_AMPLITUDE * Math.sin(timeS * HOT_METAL_BREATHE_SPEED));
}

// Module-level cache: the hot-metal texture loads once per session,
// however many chains ask for it.
let cachedHotMetalTex = null;

/**
 * useHotMetalTexture() — the shared hot-metal texture, or null until
 * it lands. Null is the honest "not yet" — callers fall back to the
 * grey brushed canvas, so a chain never goes blank.
 */
export function useHotMetalTexture() {
  const [tex, setTex] = useState(() => cachedHotMetalTex);

  useEffect(() => {
    if (cachedHotMetalTex) {
      setTex(cachedHotMetalTex);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      HOT_METAL_MAP,
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        cachedHotMetalTex = loaded;
        if (!cancelled) setTex(loaded);
      },
      undefined,
      () => { /* load failed — the grey canvas fallback stays */ },
    );
    return () => { cancelled = true; };
  }, []);
  return tex;
}
