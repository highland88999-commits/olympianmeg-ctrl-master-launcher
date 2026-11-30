/* THE SUMMONED TRAINING PORTAL (Merlin, Nov 28 ~17:00).
 *
 * The entrance to the training ground is SUMMONED, not fixed: a
 * TRAINING orb in the controls (the glider SUMMON orb is the
 * precedent) spawns the portal doorway IN FRONT of the user,
 * anchored to the NEAREST SURFACE ahead of them.
 *
 * THE SURFACE RULE: the portal lays FLUSH with that surface —
 * flat against it, no floating, no gap, no clipping into it.
 *  - Wall ahead: the portal STANDS in the wall (vertical, its
 *    plane on the wall's face, a hair proud so it never z-fights).
 *  - Open ground ahead: it LIES on the ground plane (flat, like
 *    the floor portal discs).
 *  - No surface near (open sky / void): it FALLS BACK to standing
 *    on the ground plane beneath the user, a few metres ahead.
 * The spawned portal stays until the user walks through it or
 * dismisses it — it does not vanish on its own.
 *
 * Pure seat math: the page raycasts and hands the hit in; this
 * decides the placement. No THREE import. */

export const TRAINING_PORTAL_RANGE_M = 40;
export const TRAINING_PORTAL_FALLBACK_DIST_M = 4;
export const TRAINING_PORTAL_TRIGGER_R = 2.2;
/** How proud of the surface the portal sits (no z-fighting, no gap you can see). */
export const TRAINING_PORTAL_FLUSH_M = 0.06;

/**
 * Seat the portal from a raycast hit (or null when nothing was
 * hit). hit: { point: {x,y,z}, normal: {x,y,z} } — the nearest
 * surface ahead. user: { x, z, yaw, groundY } for the fallback.
 * Returns { mode: 'wall' | 'ground' | 'fallback', position, rotY, rotX }.
 * The portal group is built facing +z; rotY turns it to face the
 * user, rotX lays it flat for the ground case.
 */
export function seatTrainingPortal(hit, user) {
  const u = user || { x: 0, z: 0, yaw: 0, groundY: 0 };
  if (hit && hit.point && hit.normal) {
    const n = hit.normal;
    const len = Math.hypot(n.x, n.y, n.z) || 1;
    const ny = n.y / len;
    if (Math.abs(ny) > 0.7) {
      // ground ahead: lie flat on the ground plane.
      return {
        mode: 'ground',
        position: { x: hit.point.x, y: hit.point.y + TRAINING_PORTAL_FLUSH_M, z: hit.point.z },
        rotY: u.yaw || 0,
        rotX: -Math.PI / 2,
      };
    }
    // wall ahead: stand in the wall, facing out of it.
    const nx = n.x / len, nz = n.z / len;
    return {
      mode: 'wall',
      position: {
        x: hit.point.x + nx * TRAINING_PORTAL_FLUSH_M,
        y: hit.point.y,
        z: hit.point.z + nz * TRAINING_PORTAL_FLUSH_M,
      },
      rotY: Math.atan2(nx, nz),
      rotX: 0,
    };
  }
  // fallback: no surface near — stand it on the ground plane
  // beneath the user, a few metres ahead of them. Yaw convention
  // (verified from the teleports): 0 = north (-z), -π/2 = east
  // (+x), π/2 = west (-x), π = south (+z) — so forward is
  // (-sin yaw, 0, -cos yaw), and the portal faces back at the user.
  const fx = -Math.sin(u.yaw || 0), fz = -Math.cos(u.yaw || 0);
  return {
    mode: 'fallback',
    position: {
      x: u.x + fx * TRAINING_PORTAL_FALLBACK_DIST_M,
      y: u.groundY || 0,
      z: u.z + fz * TRAINING_PORTAL_FALLBACK_DIST_M,
    },
    rotY: u.yaw || 0,
    rotX: 0,
  };
}

/** True when the walker is standing in the portal's mouth (walk-through).
 * `radius` overrides the shared 2.2 m mouth — the pickaxe portal
 * passes its own tighter radius (see pickaxe-portal.js). */
export function isInsideTrainingPortal(walker, portal, radius) {
  if (!walker || !portal || !portal.position) return false;
  const dx = walker.x - portal.position.x;
  const dz = walker.z - portal.position.z;
  const r = typeof radius === 'number' && radius > 0 ? radius : TRAINING_PORTAL_TRIGGER_R;
  return dx * dx + dz * dz < r * r;
}
