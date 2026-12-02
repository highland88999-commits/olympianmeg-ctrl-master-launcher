// lib/textures/acid.js — the acid wrap (Merlin, Dec 2, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// Bubbling green acid with amber patches — a wrap for acid wherever
// it exists ("where applicable", his words, Dec 2 ~03:14), same
// standing treatment as the rest: mirrored in every edge, and the
// light animates on it so it feels alive. Hollow Earth wears it on
// the acid rivers + ooze pools (app/hollow-earth/textures.js — the
// river keeps its existing per-frame scroll, the pools drift via
// scrollAcid in the zone update). Acid in other worlds still needs
// the wrap (see STATE.md).
//
//   The photo carries the green + amber, so the material colour goes
//   white (the old ooze-pool texture carried the green the same way
//   — colour white, texture does the talking). The pools' emissive
//   (0x4a7a28 @ 0.6 on the inner disc) is set where the pool is
//   built, not here — this module is the wrap + the drift.

import { texturePath } from './catalog.js';

/** Acid wrap image (database entry 'acid-bubbling'). */
export const ACID_MAP = texturePath('acid-bubbling');

/** Acid is wet liquid, not glass. */
export const ACID_ROUGHNESS = 0.3;

/** Slow drift: the light moves on the acid, bubbles shimmering. */
export const ACID_SCROLL_X = 0.01;
export const ACID_SCROLL_Y = 0.008;

// Load the acid texture, mirrored in every edge, at the given repeat.
export function makeAcidTexture(THREE, loader, repeat = 1) {
  const tex = loader.load(ACID_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// Build one acid-wrap material. The photo carries the green + amber,
// so the colour stays white.
export function makeAcidMaterial(THREE, loader, repeat = 1) {
  return new THREE.MeshStandardMaterial({
    map: makeAcidTexture(THREE, loader, repeat),
    color: 0xffffff,
    roughness: ACID_ROUGHNESS,
  });
}

// Animate the acid: drift the texture slowly, so the light moves on
// it. `tex` is the texture — call once per frame. Pure in (dt).
export function scrollAcid(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.x = (((tex.offset.x + ACID_SCROLL_X * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + ACID_SCROLL_Y * dt) % 1) + 1) % 1;
}
