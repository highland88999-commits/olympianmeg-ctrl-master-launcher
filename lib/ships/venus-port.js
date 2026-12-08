// lib/ships/venus-port.js — the Venus Port wrap plan, platform spawn
// and dock ownership (Merlin, Dec 8, 2026).
//
// Pure, node-safe: no DOM, no React, no THREE. The component
// (components/ships/VenusPort.jsx) passes in the fleet and renders
// the result; the dock (components/ships/ShipsDock.jsx) and the hub
// entry test (components/HomeScene.jsx) filter the same layout, so
// the rendered ships, the portal frames and the entry test can never
// drift apart.
//
// The four wraps are dark blue metallic (Merlin, Dec 8 ~04:54). The
// beacon stays a glowing light and the dome door stays invisible —
// neither ever gets a texture.

import { dockLayout, DOCK_SHIPS } from './dock.js';
import { ownsShip } from './fleet.js';
import { ORBIT_CENTER } from '../god-orbits.js';
import { hubOrbitRingRadius } from '../hub-orbit-rings.js';

/** The port's dock arm length, in hub units, out from the surface.
 * Single source of truth — components/ships/VenusPort.jsx reads it
 * from here (it used to live in the component). */
export const VENUS_PORT_ARM_LENGTH = 70;

/** The port wrap plan — one row per surface (4 rows from the
 *  graphics Muse's filled map, venus-port-map.csv). The hab graphic
 *  serves BOTH hab modules (identical cylinders) — one catalog
 *  entry, wired to each module in the component. */
export const VENUS_PORT_WRAP_PLAN = [
  { surface: 'arm', promptId: 'venus-port-arm.jpg', catalogId: 'venus-port-arm', status: 'delivered' },
  { surface: 'dome', promptId: 'venus-port-dome.jpg', catalogId: 'venus-port-dome', status: 'delivered' },
  { surface: 'hab', promptId: 'venus-port-hab.jpg', catalogId: 'venus-port-hab', status: 'delivered' }, // Shared wrap: one graphic for both hab modules.
  { surface: 'platform', promptId: 'venus-port-platform.jpg', catalogId: 'venus-port-platform', status: 'delivered' },
];

/** The catalog texture id for a port surface, or null when unknown. */
export function portWrapTextureId(surface) {
  const row = VENUS_PORT_WRAP_PLAN.find((r) => r.surface === surface);
  return row ? row.catalogId : null;
}

/** Every wrapped port surface id. */
export function portWrapSurfaces() {
  return VENUS_PORT_WRAP_PLAN.map((r) => r.surface);
}

/** Port surfaces whose catalog entry is missing — the port
 *  equivalent of missingGraphics(). Takes the catalog's textureById
 *  so this module stays decoupled from it. */
export function missingPortGraphics(textureById) {
  const missing = [];
  for (const row of VENUS_PORT_WRAP_PLAN) {
    if (!textureById(row.catalogId)) missing.push(`venus-port:${row.surface}`);
  }
  return missing;
}

/** The platform top in the port's local frame: arm 70 + platform
 *  centre 2 + half-height 1.5 (platform cylinder height 3). */
export const PLATFORM_TOP_LOCAL_Y = 70 + 2 + 1.5;

/** Platform spawn per ship: render scale (the dock scale) and the
 *  bottom offset in metres — the distance from the ship's origin
 *  down to its lowest point, MEASURED from the specs (not guessed):
 *  Astraeus 50 m (habitat ring radius, odyssey.js), Ixion 1.4 m
 *  (belly bottom, RotaryShip.jsx), Placeus 18 m (seed-part min y,
 *  seed.js). The spawn centre sits at platform top + offset x scale
 *  so the ship rests on the pad. */
export const PLATFORM_SPAWN_SHIPS = Object.freeze({
  astraeus: Object.freeze({ scale: 0.2, bottomOffsetM: 50 }),
  'ixion-small': Object.freeze({ scale: 1, bottomOffsetM: 1.4 }),
  'ixion-long': Object.freeze({ scale: 0.4, bottomOffsetM: 1.4 }),
  placeus: Object.freeze({ scale: 0.45, bottomOffsetM: 18 }),
});

/** The platform spawn for a ship id, in the port's local frame —
 *  { position: [0, y, 0], rotationY, scale } — or null when the
 *  ship has no spawn. The long axis lies along the port's local X
 *  (the platform is circular, r26, so local X is as good as any
 *  yaw); the Ixion is a disc, so its orientation does not matter. */
export function platformSpawn(shipId) {
  const cfg = PLATFORM_SPAWN_SHIPS[shipId];
  if (!cfg) return null;
  return {
    position: [0, PLATFORM_TOP_LOCAL_Y + cfg.bottomOffsetM * cfg.scale, 0],
    rotationY: 0,
    scale: cfg.scale,
  };
}

/** The dock ship ids a fleet owns, minus the ship currently spawned
 *  on the platform (one of each class — it must not appear twice).
 *  Unknown ids are dropped (only DOCK_SHIPS can show in the dock). */
export function visibleDockShipIds(fleet, platformShipId = null) {
  const out = [];
  for (const ship of DOCK_SHIPS) {
    if (ship.shipId === platformShipId) continue;
    if (ownsShip(fleet, ship.shipId)) out.push(ship.shipId);
  }
  return out;
}

/** The dock layout filtered to owned ships (minus the platform-
 *  spawned one) — the layout the dock, the portal frames and the
 *  entry test all share. */
export function visibleDockLayout(platformPosition, venusCenter, fleet, platformShipId = null) {
  return dockLayout(platformPosition, venusCenter, visibleDockShipIds(fleet, platformShipId));
}

// --- THE SPACE PORTS (symmetry round, Dec 8, 2026) ---
// The space port sits on the LAST ring (ring 4, 3931.2): 4 port
// structures, evenly spaced, 90° apart. Port #1 (index 0) is the
// reference port — straight ahead on -Z, the confirmed "first"
// direction — and carries the ONE dock row (the fleet is global;
// 4 docks would show each ship 4 times). The other ports have
// platforms but no dock row. venusPortPlatformPosition() in
// components/ships/VenusPort.jsx returns port #1's platform, so
// the dock and the /?to=venus-port landing keep working unchanged.
/** Which ring the space ports sit on. */
export const SPACE_PORT_RING_INDEX = 4;
/** How many port structures share the last ring. */
export const SPACE_PORT_COUNT = 4;

/**
 * The anchor for space port `index` (0–3): the slot centre on ring
 * 4 + the outward (radial) direction. Ports sit at -90°, 0°, 90°,
 * 180° — port 0 straight ahead on -Z. Returns
 * { position: {x,y,z}, outward: {x,y,z} }.
 */
export function spacePortAnchor(index) {
  const n = SPACE_PORT_COUNT;
  const i = ((Number(index) || 0) % n + n) % n;
  const angle = -Math.PI / 2 + i * (Math.PI / 2);
  const radius = hubOrbitRingRadius(SPACE_PORT_RING_INDEX);
  const outward = { x: Math.cos(angle), y: 0, z: Math.sin(angle) };
  return {
    position: {
      x: ORBIT_CENTER.x + outward.x * radius,
      y: ORBIT_CENTER.y,
      z: ORBIT_CENTER.z + outward.z * radius,
    },
    outward,
  };
}

/**
 * The platform position for space port `index` — the arm end
 * (anchor + outward × arm length), the same reference point
 * venusPortPlatformPosition() returns for the Venus mount.
 */
export function spacePortPlatformPosition(index) {
  const anchor = spacePortAnchor(index);
  return {
    x: anchor.position.x + anchor.outward.x * VENUS_PORT_ARM_LENGTH,
    y: anchor.position.y + anchor.outward.y * VENUS_PORT_ARM_LENGTH,
    z: anchor.position.z + anchor.outward.z * VENUS_PORT_ARM_LENGTH,
  };
}
