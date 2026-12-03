// lib/fortress/northern-lights.js — the Northern Lights lookout's pure
// facts (Merlin, Dec 1, 2026): the deck geometry, the ground height,
// the telescope layout, the aurora ribbon specs, the return portal
// seat. Pure: no DOM, no React, no three.js — node tests drive this
// module directly, and components/northern-lights/NorthernLightsWorld.jsx
// builds from it.

/** The deck top sits this far above the snow — clear of the ground
 * plane, so the two never z-fight (the torn brown/white strips in
 * Merlin's Dec 2 video were the deck top and the snow ground exactly
 * coplanar at y=0). */
export const DECK_TOP_Y = 0.06;
/** Deck half-width (the deck is 16 wide, centred at x=0). */
export const DECK_HALF_W = 8;
/** Deck footprint in z (the deck is 12 deep, centred at z=4). */
export const DECK_Z_MIN = -2;
export const DECK_Z_MAX = 10;

/** Ground height under the walker: the deck top inside the deck rect,
 * the snow (0) outside it. The 6 cm step at the deck edge is walked
 * over, never tripped on. */
export function northernLightsGroundHeight(x, z) {
  return (Math.abs(x) <= DECK_HALF_W && z >= DECK_Z_MIN && z <= DECK_Z_MAX) ? DECK_TOP_Y : 0;
}

/** The telescope tube tilt from vertical (rad) — the tube points up
 * and north at the aurora. The eyepiece aim follows from it:
 * aim = (0, sin(tilt), -cos(tilt)). */
export const TELESCOPE_TILT = 0.6;
/** Where the two telescopes stand on the deck. */
export const TELESCOPE_POSITIONS = Object.freeze([[-5, 1], [5, 1]]);

/** The return portal stands here — on the snow just north of the
 * deck, in the first view from spawn (0, 8), facing the walker.
 * Nearly straight ahead of spawn (12° off-axis): a portrait phone's
 * horizontal half-FOV is only ~18°, so a portal further to the side
 * is out of frame on arrival. */
export const RETURN_PORTAL_POS = Object.freeze({ x: 3, z: -6 });

/** The aurora ribbons: the three north ones Merlin saw, plus one high
 * overhead, one east, one west — so the sky is alive in every
 * direction, not just north. tex picks the gradient: 'green' is the
 * green/teal/violet curtain, 'violet' the violet-dominant one. */
export const AURORA_RIBBON_SPECS = Object.freeze([
  { w: 230, h: 42, y: 78, z: -110, phase: 0.0, tilt: 0.12, tex: 'green' },
  { w: 190, h: 30, y: 62, z: -95, phase: 1.7, tilt: -0.08, tex: 'green' },
  { w: 260, h: 36, y: 92, z: -130, phase: 3.4, tilt: 0.05, tex: 'green' },
  { w: 280, h: 46, y: 130, z: -30, phase: 4.6, tilt: 0.55, tex: 'violet' },
  { w: 200, h: 34, y: 85, x: 120, z: -20, phase: 5.8, tilt: 0.1, rotY: -Math.PI / 2, tex: 'violet' },
  { w: 210, h: 38, y: 70, x: -125, z: -40, phase: 2.9, tilt: -0.06, rotY: Math.PI / 2, tex: 'green' },
]);
