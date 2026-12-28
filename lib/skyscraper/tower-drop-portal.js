// Omega Tower drop + door portals (Merlin Dec 28 2026):
// "add drop portal circled right side of Omega Tower — users
// drop to main floor; door portal wrap to re-enter tower."
//
// DROP PORTAL: right side of every tower hall (+X, the right
// hand of the inside-door spawn facing the elevator), on the
// spawn row z=10, clear of the guide NPC (14, 8), the room-
// portal planes (rows z=-14/-2) and the hall bounds (+-28).
// Step on it or tap it and you DROP to the main floor: the
// city floor below at the same x/z, south of the tower
// collision box (front face z=-5), open street, 26 m clear of
// the door/ascension ring so landing never auto re-enters.
// A teleport, never a fall: no damage path runs, no trap.
//
// DOOR PORTAL: the ENTER TOWER door outside (city ring at
// (0, -4.5) + cloud panel) wears the wrap; walk onto the
// ring or tap the door to re-enter Floor 1 inside the door
// facing the elevator (TOWER_SPAWN law).
//
// ARM-ON-EXIT: both walk triggers start DISARMED and only
// arm once the walker has been seen OUTSIDE the ring, so a
// spawn/restore/landing that finds itself inside a ring can
// never auto-fire — exit and step back in, or tap (a tap is
// deliberate and always fires). Firing disarms again.
export const TOWER_DROP_PORTAL = Object.freeze({
    x: 22, z: 10, r: 3.2,
    label: 'DROP TO MAIN FLOOR',
    accent: '#00ffff',
    // Existing catalog graphics (lib/skyscraper/plaza-portals):
    // Omega hero body, lightning-orbs disc (Descension kin).
    wrap: '/textures/hub-olympus-omega/omega-hero.jpg',
    wrapAlt: '/textures/worlds-water-nature/lightning-bolt-orbs.jpg',
});

export const TOWER_DROP_LANDING = Object.freeze({
    floor: 0,
    player: Object.freeze([22, -478.3, 10]),
    camera: Object.freeze([22, -476.4, 16.5]),
    yaw: 0, // facing -Z, at the tower front / door to the left
});

export const TOWER_DOOR_PORTAL = Object.freeze({
    x: 0, z: -4.5, r: 4,
    label: 'ENTER TOWER',
    accent: '#ff00ff',
    // Omega background panel + hero ring/disc, mirrored glow.
    wrap: '/textures/hub-olympus-omega/omega-background.jpg',
    wrapAlt: '/textures/hub-olympus-omega/omega-hero.jpg',
});

/** The drop portal stands in every tower hall (not outside). */
export function dropPortalOnFloor(floor) {
    return Number.isInteger(floor) && floor !== 0;
}

export function insidePortal(portal, x, z) {
    const dx = x - portal.x;
    const dz = z - portal.z;
    return dx * dx + dz * dz < portal.r * portal.r;
}

/** Fresh walk trigger: disarmed until seen outside the ring. */
export function createPortalTrigger() {
    return { armed: false };
}

/**
 * One frame of a walk-on portal trigger.
 * - outside: arms (spawn/restore outside is ready to enter)
 * - inside while armed: fires once, then disarms
 * - inside while disarmed (spawn/restore/landing in the
 *   ring): never fires until the walker exits and re-enters
 */
export function stepPortalTrigger(state, inside) {
    const armed = !!(state && state.armed);
    if (!inside) return { state: { armed: true }, fire: false };
    if (armed) return { state: { armed: false }, fire: true };
    return { state: { armed: false }, fire: false };
}
