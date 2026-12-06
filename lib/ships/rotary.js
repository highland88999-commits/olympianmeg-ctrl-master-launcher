// lib/ships/rotary.js
// CIRCULAR ROTARY-PROPULSION SHIP — procedural CGI spec (Blade
// Runner / spacecraft push, Merlin Dec 6, 2026).
//
// Concept (Dec 6 ~02:18, 5 images + 5 videos — a cardboard sketch
// and launch footage): a circular starship. Fixed glass-dome cockpit
// in the center — it does NOT rotate. Four halls (spokes) run from
// the cockpit out to the ring. The exterior layer is a ring of four
// giant curved propeller pods that ORBIT CLOCKWISE around the hull
// on a magnetic track — held by magnetic levitation, no physical
// connection, the pods keep FIXED orientation like planets around a
// star (they do not spin on their own axis). The orbital motion makes
// the magnetic lift and thrust. Gunmetal panelled hull, blue glowing
// energy arcs between the pods, rocket flames on launch.
//
// Two versions: small (exploring worlds, in-system — launches from
// the tower) and long-distance (interstellar — launches from the
// Venus port platform). The two differ in size, launch point and
// where they can fly. Pure spec, node-safe; components/ships/
// RotaryShip.jsx renders it.

/** Pod orbit direction: clockwise seen from above (-Y rotation). */
export const POD_ORBIT_DIRECTION = -1;

/** Pod orbit speed in radians per second. */
export const POD_ORBIT_SPEED = 0.35;

/** Number of propeller pods on the magnetic track. */
export const POD_COUNT = 4;

/** Number of halls (spokes) from cockpit to ring. */
export const HALL_COUNT = 4;

/** Size + launch spec per version. */
export const ROTARY_VERSIONS = Object.freeze({
  small: Object.freeze({
    shipId: 'ixion-small', ringRadius: 18, cockpitRadius: 4.5,
    podRadius: 22, podLength: 10, hallWidth: 2.4,
    launchPoint: 'tower', range: 'in-system',
    note: 'Exploring worlds and such, in-system',
  }),
  long: Object.freeze({
    shipId: 'ixion-long', ringRadius: 60, cockpitRadius: 13,
    podRadius: 74, podLength: 30, hallWidth: 7,
    launchPoint: 'venus-port', range: 'interstellar',
    note: 'Big ship for interstellar travel, between systems',
  }),
});

/** The version spec for 'small' or 'long', or null. */
export function rotaryVersion(version) {
  if (typeof version !== 'string') return null;
  return ROTARY_VERSIONS[version] || null;
}

/**
 * A pod's orbit angle at time t (seconds), for pod index 0..3.
 * Clockwise from above: the angle DECREASES with time. Pods start
 * evenly spaced (90 degrees apart).
 */
export function podAngleAt(t, index) {
  const start = (index * Math.PI * 2) / POD_COUNT;
  return start + POD_ORBIT_DIRECTION * POD_ORBIT_SPEED * Math.max(0, Number(t) || 0);
}

/**
 * A pod's position on the magnetic track at time t. The pod keeps
 * FIXED orientation (rotation 0) — it orbits like a planet around
 * a star, it does not spin on its own axis.
 */
export function podPositionAt(t, index, version = 'small') {
  const spec = rotaryVersion(version) || ROTARY_VERSIONS.small;
  const angle = podAngleAt(t, index);
  return {
    x: Math.cos(angle) * spec.podRadius,
    y: 0,
    z: Math.sin(angle) * spec.podRadius,
    rotationY: 0,
  };
}

/** The four hall angles (spokes) — fixed, 90 degrees apart. */
export function hallAngles() {
  return [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
}

/** Cockpit interior spec — glass dome, consoles, pilot seat, space through the windows. */
export const ROTARY_COCKPIT = Object.freeze({
  glass: true,
  consoles: 4,
  pilotSeats: 1,
  note: 'Fixed glass-dome cockpit in the center — it does NOT rotate; space through the windows',
});
