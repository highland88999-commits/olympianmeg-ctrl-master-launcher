// lib/fortress/return-portal.js — the way back to the Fortress
// (Merlin, Dec 2, 2026): every world reached through a Fortress
// mountain-face portal carries a visible, labeled return portal —
// the Fortress's own portal language (cyan ring + glow disc + gold
// foot ring + FORTRESS name plate) — standing in the world, walked
// through to travel back. Pure: no DOM, no React, no three.js —
// node tests drive this module directly.
//
// The return portal wears the Fortress's own door colour (cyan
// #00f2ff, the FORTRESS mountain portal's hue) so it reads as the
// same door, from the other side.

/** The walk-through trigger: within this of the portal, travel fires. */
export const RETURN_PORTAL_TRIGGER_R_M = 1.5;
/** Arch torus radius — a walker passes under it standing. */
export const RETURN_PORTAL_ARCH_R_M = 2.2;
/** Glow disc radius, filling the arch. */
export const RETURN_PORTAL_DISC_R_M = 2.0;
/** Gold foot-ring radius on the ground. */
export const RETURN_PORTAL_GROUND_RING_R_M = 2.6;
/** The return portal's hue: Fortress cyan, the FORTRESS door's colour. */
export const RETURN_PORTAL_HUE = '#00f2ff';
/** The return portal's name plate. */
export const RETURN_PORTAL_LABEL = 'FORTRESS';

/** True while the walker stands close enough to the return portal to travel. */
export function isWithinReturnPortal(walkerX, walkerZ, portal, radius = RETURN_PORTAL_TRIGGER_R_M) {
  return Math.hypot(walkerX - portal.x, walkerZ - portal.z) <= radius;
}

/**
 * The yaw that turns a 3D object to face (tx, tz) from (x, z). A
 * THREE group with rotation.y = yaw carries its local +z axis to
 * world (sin yaw, 0, cos yaw) — so facing the target is yaw
 * atan2(tx - x, tz - z). (This is NOT the walker convention: a
 * walker faces (-sin yaw, -cos yaw), the opposite sign. Using the
 * walker yaw on a portal turns its name plate AWAY from the
 * approach — the label reads mirrored, as the Fortress's own winter
 * portals do today from the centre. The return portals face the
 * spawn, so their plates read correctly on arrival.)
 */
export function yawFacing(x, z, tx, tz) {
  return Math.atan2(tx - x, tz - z);
}
