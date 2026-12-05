// lib/textures/medusa-scales.js — Medusa's hair snake scales wrap
// (Merlin, Dec 4, 2026). Pure module: takes THREE + a TextureLoader
// so node tests can stub both.
//
// Green hexagonal scales — a wrap FOR Medusa's hair snakes and her
// serpent coil. Merlin's photo, Dec 4: "Medusas hair snake scales
// pattern for the next build as well." Home: the hair snakes in the
// Nether Realm (Hades, app/nether-realm/world3d.js SnakeSegments —
// Medusa herself and the held head alike) and her serpent coil lower
// half (MedusaFigure). The snakes' heads blend into the hair with
// CGI: the snout carries the same wrap, the eyes sit inset.
//
//   MIRRORED IN EVERY EDGE: the standing wrap rule — the texture
//     tiles mirrored on S and T so it runs on seamlessly, no seams.
//   LIGHT MAKES IT FEEL ALIVE: the light plays across the scales.
//     The texture drifts very slowly (SCALES_SCROLL_X /
//     SCALES_SCROLL_Y offset units per second — the acid-pools rate)
//     so the scales slide under the fixed lair light. The photo
//     itself carries the green, so the material colour goes white.
//     Roughness 0.7 on the snakes, 0.8 on the coil — as before.

import { texturePath } from './catalog.js';

/** Snake scales wrap image (database entry 'medusa-snake-scales'). */
export const SCALES_MAP = texturePath('medusa-snake-scales');

/** Roughness on the hair snakes (matches the old procedural scales). */
export const SCALES_ROUGHNESS = 0.7;

/** Roughness on the serpent coil (matches the old procedural scales). */
export const SCALES_COIL_ROUGHNESS = 0.8;

/** Very slow drift: the light plays across the scales (acid-pools rate). */
export const SCALES_SCROLL_X = 0.01;
export const SCALES_SCROLL_Y = 0.008;

// Load the snake-scales texture, mirrored in every edge, at the given repeat.
export function makeSnakeScaleTexture(THREE, loader, repeat = 1) {
  const tex = loader.load(SCALES_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// Build one snake-scales material. The photo carries the green, so
// the colour stays white. `roughness` is 0.7 on the hair snakes, 0.8
// on the coil.
export function makeSnakeScaleMaterial(THREE, loader, roughness = SCALES_ROUGHNESS) {
  return new THREE.MeshStandardMaterial({
    map: makeSnakeScaleTexture(THREE, loader),
    color: 0xffffff,
    roughness,
    metalness: 0,
  });
}

// Animate the scales: drift the texture very slowly, so the light
// plays across them. Pure in (dt): the offset advances and wraps
// into [0, 1).
export function scrollSnakeScales(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.x = (((tex.offset.x + SCALES_SCROLL_X * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + SCALES_SCROLL_Y * dt) % 1) + 1) % 1;
}
