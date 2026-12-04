// lib/mall/wraps.js — the Hermes Mall's texture wraps (Merlin, Dec 3).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// The mall's black space — the flat-coloured shopfronts, the gaps
// between them, the dark store interiors — is wrapped in the house
// rock textures (lib/textures/catalog.js), mirrored on every edge
// by the standing wrap rule, with the light animating slowly across
// them (living light). The cycle runs through the four dark rocks
// that fit the neon mall: obsidian, granite, grey-green, and the
// fortress mountain blue rock — dark enough to keep the neon the
// star, textured enough that nothing reads as a black void.
//
// The texture INDEX for a building comes from lib/mall/layout.js
// (storefrontTextureIndex / infillTextureIndex); this module maps
// the index to a catalog id and loads it mirrored.

import { texturePath } from '../textures/catalog.js';

/** The wall cycle, in order: the four dark rocks that fit the neon mall. */
export const MALL_WALL_TEXTURE_IDS = Object.freeze([
  'rock-obsidian',
  'rock-granite',
  'rock-grey-green',
  'fortress-mountain-blue-rock',
]);

/** The catalog id for a wall-cycle index (wraps defensively). */
export function wallTextureId(index) {
  const ids = MALL_WALL_TEXTURE_IDS;
  return ids[((index % ids.length) + ids.length) % ids.length];
}

/** The public path for a wall-cycle index. */
export function wallTexturePath(index) {
  return texturePath(wallTextureId(index));
}

/** How many times the wall texture tiles across one building face (x) and up it (y). */
export const MALL_WALL_TEXTURE_REPEAT = Object.freeze({ x: 2, y: 1 });

/** Living-light drift for the wall wraps, texture-offset units per second. */
export const MALL_WALL_DRIFT = Object.freeze({ x: 0.008, y: 0.005 });

/** Living-light drift for the mall sky (nebula), texture-offset units per second. */
export const MALL_SKY_DRIFT = Object.freeze({ x: 0.004, y: 0.003 });

/**
 * Load a wall texture mirrored on both edges (the standing wrap rule:
 * every wrap is mirrored in every edge), tiled `repeat` times.
 * Follows the house frostTexture pattern exactly (no colour-space
 * override — the Fortress wraps don't set one either).
 * `loader` is a THREE.TextureLoader (or a stub in node tests).
 * Returns the texture; the caller keeps it and drifts it with
 * scrollTexture below.
 */
export function mallWallTexture(THREE, loader, url, repeat = MALL_WALL_TEXTURE_REPEAT) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat.x, repeat.y);
  return tex;
}

/**
 * Scroll one texture's offset by its drift rate — the living light.
 * The offset wraps mod 1 so the drift loops forever without growing.
 */
export function scrollTexture(tex, dt, rate) {
  tex.offset.x = (tex.offset.x + rate.x * dt) % 1;
  tex.offset.y = (tex.offset.y + rate.y * dt) % 1;
}
