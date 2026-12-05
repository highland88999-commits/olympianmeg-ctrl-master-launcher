// lib/textures/stone.js — the stone / petrification wrap (Merlin, Dec 4, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// Grey speckled granite-like rock — a wrap FOR petrified models.
// Merlin's photo, Dec 4: "This is the stone texture to wrap around
// models when a user turns them to stone or when Medusa turns them
// to stone." Home: the Medusa statues in the Nether Realm (Hades,
// app/nether-realm/world3d.js Statues) — every model turned to stone
// by the Medusa head wears it on the cone body + sphere head.
//
//   MIRRORED IN EVERY EDGE: the standing wrap rule — the texture
//     tiles mirrored on S and T so it runs on seamlessly, no seams.
//   LIGHT MAKES IT FEEL ALIVE: the light plays across the granite.
//     The texture drifts slowly (STONE_SCROLL_X / STONE_SCROLL_Y
//     offset units per second — the acid-pools rate) so the speckle
//     slides under the fixed lair light. The photo itself carries
//     the grey, so the material colour goes white. Roughness 0.95
//     matches the statues' old procedural stone.

import { texturePath } from './catalog.js';

/** Stone wrap image (database entry 'rock-stone'). */
export const STONE_MAP = texturePath('rock-stone');

/** Roughness matches the statues' old procedural stone. */
export const STONE_ROUGHNESS = 0.95;

/** Slow drift: the light plays across the granite (acid-pools rate). */
export const STONE_SCROLL_X = 0.01;
export const STONE_SCROLL_Y = 0.008;

// Load the stone texture, mirrored in every edge, at the given repeat.
export function makeStoneTexture(THREE, loader, repeat = 1) {
  const tex = loader.load(STONE_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// Build one stone-wrap material (a petrified model). The photo carries
// the grey, so the colour stays white.
export function makeStoneMaterial(THREE, loader, repeat = 1) {
  return new THREE.MeshStandardMaterial({
    map: makeStoneTexture(THREE, loader, repeat),
    color: 0xffffff,
    roughness: STONE_ROUGHNESS,
    metalness: 0,
  });
}

// Animate the stone: drift the texture slowly, so the light plays
// across the granite. Pure in (dt): the offset advances and wraps
// into [0, 1).
export function scrollStone(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.x = (((tex.offset.x + STONE_SCROLL_X * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + STONE_SCROLL_Y * dt) % 1) + 1) % 1;
}
