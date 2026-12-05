// lib/hub-glider/wraps.js — the hub glider's texture wraps (Merlin, Dec 4, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// Gold solar panels on the SAILS, scrolling DOWN; glowing blue grid on the
// BOARD (the white hull under the sail), scrolling TOWARD the user. Both
// mirrored in every edge (the standing wrap rule) so the graphic's sides
// connect with no seam where the texture repeats. Database entries
// 'solar-sail-gold-panels' + 'solar-sail-blue-grid' (lib/textures/catalog.js).
//
//   DIRECTIONS (verified against the house's own sign conventions):
//   - DOWN (sail): the beacon (lib/fortress/blue-light.js) proves
//     raising offset.y moves the sampled pattern to lower v, and on
//     the sail v=0 is the foot — so offset.y RISING = the pattern
//     falls. Gold scrolls down: offset.y += SAIL_SCROLL_DOWN * dt.
//   - TOWARD THE USER (board): the chase camera sits behind the
//     board looking forward over the rider (lib/hub-glider-camera.js,
//     gliderCameraPose: cz = pos.z - fz * d), so toward the viewer is
//     toward the tail (-Z). On the board's sphere top the nose
//     (u=0.25) to tail (u=0.75) run is increasing u, and (the mirror
//     of the beacon rule) lowering the offset moves the pattern
//     toward higher u — so offset.x FALLING = the pattern flows
//     toward the viewer. Blue scrolls toward the user:
//     offset.x -= HULL_SCROLL_TOWARD_USER * dt.
//
//   The photo carries the colour, so both materials go white (the
//   ocean idiom, lib/textures/ocean.js) — the variant sail/board
//   colours are superseded by the wraps; variants still differ in
//   sailAccent, trim and rig.

import { texturePath } from '../textures/catalog.js';

/** Gold wrap image (database entry 'solar-sail-gold-panels'). */
export const SAIL_WRAP_ID = 'solar-sail-gold-panels';
export const SAIL_WRAP_MAP = texturePath(SAIL_WRAP_ID);

/** Blue wrap image (database entry 'solar-sail-blue-grid'). */
export const HULL_WRAP_ID = 'solar-sail-blue-grid';
export const HULL_WRAP_MAP = texturePath(HULL_WRAP_ID);

// Sail: PlaneGeometry 4.0 x 5.2; the gold photo is 704x1524 (0.46
// w/h). Two mirrored columns, one row — the cells read near-square.
export const SAIL_WRAP_REPEAT_X = 2;
export const SAIL_WRAP_REPEAT_Y = 1;

// Board: SphereGeometry ellipsoid, ~11 m around the rim, ~8 m pole
// to pole. Four mirrored columns, two rows — the grid reads
// near-square on the top face. The sphere UVs pinch at the poles, so
// the grid converges at the board's centre-top; it reads as the hub
// of the glow, not a seam (mirrored wrapping has no seam anywhere).
export const HULL_WRAP_REPEAT_X = 4;
export const HULL_WRAP_REPEAT_Y = 2;

/** Calm scroll speeds, texture-offset units per second. */
export const SAIL_SCROLL_DOWN = 0.05;
export const HULL_SCROLL_TOWARD_USER = 0.05;

function wrap01(x) {
  return (((x % 1) + 1) % 1);
}

/** Load one wrap texture: mirrored in every edge, at its repeat. */
export function makeGliderWrapTexture(THREE, loader, map, repeatX, repeatY) {
  const tex = loader.load(map);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Dress a glider's sail + board materials with the wraps. `materials`
 * is { sailMat, boardMat }; `loader` may be null (no document, e.g.
 * node tests) — the colours still go white and the maps stay null.
 * Returns { sailTex, hullTex } (either null when not loaded).
 */
export function dressGliderWithWraps(materials, THREE, loader) {
  const { sailMat, boardMat } = materials || {};
  let sailTex = null;
  let hullTex = null;
  if (sailMat) {
    sailMat.color.set(0xffffff);
    if (loader) {
      sailTex = makeGliderWrapTexture(
        THREE, loader, SAIL_WRAP_MAP, SAIL_WRAP_REPEAT_X, SAIL_WRAP_REPEAT_Y,
      );
      sailMat.map = sailTex;
    }
  }
  if (boardMat) {
    boardMat.color.set(0xffffff);
    if (loader) {
      hullTex = makeGliderWrapTexture(
        THREE, loader, HULL_WRAP_MAP, HULL_WRAP_REPEAT_X, HULL_WRAP_REPEAT_Y,
      );
      boardMat.map = hullTex;
    }
  }
  return { sailTex, hullTex };
}

/**
 * Animate the wraps: gold falls down the sail, blue flows toward the
 * viewer across the board. `wraps` is the { sailTex, hullTex } pair
 * from dressGliderWithWraps (null-safe — a null texture is skipped).
 * Pure in (wraps, dt); offsets wrap mod 1 so the motion loops forever.
 */
export function scrollGliderWraps(wraps, dt) {
  if (!wraps || !dt) return;
  if (wraps.sailTex && wraps.sailTex.offset) {
    wraps.sailTex.offset.y = wrap01(wraps.sailTex.offset.y + SAIL_SCROLL_DOWN * dt);
  }
  if (wraps.hullTex && wraps.hullTex.offset) {
    wraps.hullTex.offset.x = wrap01(wraps.hullTex.offset.x - HULL_SCROLL_TOWARD_USER * dt);
  }
}
