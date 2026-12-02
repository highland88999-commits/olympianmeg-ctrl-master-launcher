// lib/textures/blood.js — the blood wrap (Merlin, Dec 2, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// Dark red veiny blood/flesh — a wrap for blood, "all the same" as
// the other wraps (his words, Dec 2 ~03:13): mirrored in every edge,
// and the light animates on it so it feels alive. The only known use
// so far is the blood orbs in Earth 2 — the blood sacs, the 🩸
// collectibles Dracula trades for gifts (components/earth2/
// Earth2World.jsx: one shared material + texture for every sac core,
// scrolled in the frame tick).
//
//   The photo carries the red, so the material colour goes white
//   (the old sac tinted a flat red 0xc01414 — the veins and the
//   flesh tones are the texture now). The emissive stays: the sacs
//   glow dull red (0x8a0a0a @ 0.9) and pulse by scale, as before —
//   the wrap is the skin, the pulse is the life; the slow texture
//   drift is the light moving on the blood.

import { texturePath } from './catalog.js';

/** Blood wrap image (database entry 'blood-flesh'). */
export const BLOOD_MAP = texturePath('blood-flesh');

/** The sacs' dull red glow (as before). */
export const BLOOD_EMISSIVE = 0x8a0a0a;
export const BLOOD_EMISSIVE_INTENSITY = 0.9;

/** Blood is wet skin, not glass. */
export const BLOOD_ROUGHNESS = 0.35;

/** Slow drift: the light moves on the blood. */
export const BLOOD_SCROLL_X = 0.015;
export const BLOOD_SCROLL_Y = 0.01;

// Load the blood texture, mirrored in every edge.
export function makeBloodTexture(THREE, loader) {
  const tex = loader.load(BLOOD_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  return tex;
}

// Build one blood-wrap material. The photo carries the red, so the
// colour stays white; the emissive keeps the dull red glow.
export function makeBloodMaterial(THREE, loader) {
  return new THREE.MeshStandardMaterial({
    map: makeBloodTexture(THREE, loader),
    color: 0xffffff,
    emissive: BLOOD_EMISSIVE,
    emissiveIntensity: BLOOD_EMISSIVE_INTENSITY,
    roughness: BLOOD_ROUGHNESS,
  });
}

// Animate the blood: drift the texture slowly, so the light moves on
// it. `tex` is the texture — call once per frame. Pure in (dt).
export function scrollBlood(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.x = (((tex.offset.x + BLOOD_SCROLL_X * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + BLOOD_SCROLL_Y * dt) % 1) + 1) % 1;
}
