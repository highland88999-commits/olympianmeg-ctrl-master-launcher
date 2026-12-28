// lib/god-realms/sky-scroll.js — god-planet sky wraps scroll
// OPPOSITE the portal wraps (Merlin, Dec 28 2026), by cheap GPU
// shader scroll: one vec2 uniform per sky layer, offset added to
// the map UV in the vertex shader. No video texture (no decode,
// no per-frame texture upload), no new real lights, no new draw
// calls — the same two sky spheres every god realm already draws
// (per-god <slug>-sky dome + shared starfield shell inside it).
//
// DIRECTION: the portal doorway shimmer wrap scrolls +offset.y
// (GodRealmPage useFrame, +0.03/s) and the starfield shell used
// to rotate +Y. The sky wraps now scroll NEGATIVE u — visibly
// against the portal flow — so sky and portals counter-move.
//
// EDGES: both sky textures use MirroredRepeatWrapping (wrap rule:
// mirrored in every edge, never a visible seam), so the scroll
// wraps with period 2 UV units, not 1 — at offset 1 the mirrored
// image is showing, and wrapping to 0 there would jump.
//
// GLOW LAW (Dec 8, lib/glow-distance.js via lib/god-realms/
// glow.js): the sky dome stays full-bright (it is always far —
// the law's max — fog off, toneMapped off, one brightness). The
// starfield shell is additive glow, so its opacity ramps floor
// near -> max moving away from realm centre on the shared ramp,
// never fully dark. Emissive/frame glow is untouched.
//
// Pure module: no THREE, no DOM — node tests pin it. Speeds are
// build-side derived numbers, Merlin's to correct from his phone.

import { godGlowT } from './glow.js';

/** Portal shimmer scroll sign (existing +offset.y flow). */
export const PORTAL_SHIMMER_DIRECTION = 1;

/** Sky wraps counter-scroll against the portal flow. */
export const SKY_SCROLL_DIRECTION = -1;
export const STAR_SCROLL_DIRECTION = -1;

/** UV units per second (derived, to ratify): the sky dome makes
 *  one full mirrored wrap in ~9.5 min; the starfield shell runs
 *  a little faster so the two layers parallax against each
 *  other while both move opposite the portals. */
export const SKY_SCROLL_SPEED = 0.0035;
export const STAR_SCROLL_SPEED = 0.006;

/** Mirrored-repeat period in UV units. */
export const SKY_SCROLL_PERIOD = 2;

/**
 * Scroll offset (u) for a sky layer at time t seconds. Always in
 * [0, SKY_SCROLL_PERIOD); continuous across the wrap because the
 * texture is mirrored. Direction defaults to the sky counter-
 * scroll; speed is UV/s.
 */
export function skyScrollOffset(t, speed = SKY_SCROLL_SPEED, direction = SKY_SCROLL_DIRECTION) {
  const raw = direction * speed * (Number.isFinite(t) ? t : 0);
  return ((raw % SKY_SCROLL_PERIOD) + SKY_SCROLL_PERIOD) % SKY_SCROLL_PERIOD;
}

/** Starfield shell opacity: glow-law floor near realm centre,
 *  max moving away, never zero (nothing fully dark). */
export const STAR_OPACITY_FLOOR = 0.22;
export const STAR_OPACITY_MAX = 0.38;
export function starOpacityForDistance(distanceM) {
  return STAR_OPACITY_FLOOR
    + (STAR_OPACITY_MAX - STAR_OPACITY_FLOOR) * godGlowT(distanceM);
}

/**
 * Vertex-shader patch injected after `#include <uv_vertex>` in
 * the stock MeshBasicMaterial shader (three 0.164: vMapUv is set
 * there from mapTransform). One vec2 add — the whole GPU cost
 * of the scroll; the texture sample itself is unchanged.
 */
export const SKY_SCROLL_UNIFORM = 'uSkyScroll';
export const SKY_SCROLL_VERTEX_PATCH = [
  `#ifdef USE_MAP`,
  `  vMapUv += ${SKY_SCROLL_UNIFORM};`,
  `#endif`,
].join('\n');
export const SKY_SCROLL_VERTEX_DECL = `uniform vec2 ${SKY_SCROLL_UNIFORM};`;
