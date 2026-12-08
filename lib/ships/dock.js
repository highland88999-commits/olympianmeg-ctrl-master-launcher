// lib/ships/dock.js
// SHIPS DOCK — where the three ships park in the hub (ships
// foundation, Merlin Dec 7, 2026).
//
// The dock is a showroom row near the Venus Port platform: the
// three ships parked in a line so the player can see what they
// are building toward. Positions are computed from the Venus Port
// platform position (single source of truth —
// components/ships/VenusPort.jsx) plus the Venus centre, so the
// dock moves with the port if Venus ever moves.
//
// Layout (hub units, measured from the environment):
//   · Outward 60 from the platform along the Venus-outward
//     direction (away from Venus, so no ship touches the planet
//     or the platform).
//   · Lateral spread 90 apart (Astraeus -90, Ixion 0, Placeus
//     +90) — the ships render 68 / 44 / 54 units long, so the
//     gaps between neighbours are 34 and 41 units.
//   · Long-axis ships (Astraeus, Placeus) align their X axis
//     with the lateral direction; the Ixion is a disc, so its
//     orientation does not matter.
// Render scales (build side's call, from the environment):
//   · Astraeus 0.2 — 340 m x 0.2 = 68 units, Venus's diameter.
//     The biggest ship in the hub, as the plan demands.
//   · Placeus 0.45 — 120 m x 0.45 = 54 units. Second largest.
//   · Ixion small 1 — 44 units across (pod radius 22). Already
//     hub-sized; no scaling needed.
//   · Ixion long (NOT mounted in this foundation) would take
//     0.4 — 120 m ring diameter x 0.4 = 60 units across, staying
//     smaller than the Astraeus (68).
//
// Pure, node-safe: no DOM, no React, no THREE. The component
// (components/ships/ShipsDock.jsx) passes in the platform
// position and the Venus centre and renders the result.

/** Outward offset from the platform, hub units. */
export const DOCK_OUTWARD = 60;

/** Lateral spacing between neighbouring docked ships, hub units. */
export const DOCK_LATERAL_SPACING = 90;

/** The three docked ships — ship id, render scale, lateral offset. */
export const DOCK_SHIPS = Object.freeze([
  Object.freeze({ shipId: 'astraeus', scale: 0.2, lateral: -90, alignLateral: true }),
  Object.freeze({ shipId: 'ixion-small', scale: 1, lateral: 0, alignLateral: false }),
  Object.freeze({ shipId: 'placeus', scale: 0.45, lateral: 90, alignLateral: true }),
]);

/** The lateral direction for a Venus-outward direction — the unit vector perpendicular to it in the horizontal plane. */
export function lateralVector(direction) {
  const dx = Number(direction && direction.x) || 0;
  const dz = Number(direction && direction.z) || 0;
  const len = Math.hypot(dx, dz) || 1;
  // The + 0 normalises -0 to 0 (-0 / 1 is -0, and strict
  // deepEqual treats -0 as different from 0).
  return { x: dz / len + 0, y: 0, z: -dx / len + 0 };
}

/** The rotation about Y that aligns a ship's +X axis with the lateral direction. */
export function lateralRotationY(lateral) {
  const r = Math.atan2(-(lateral.z || 0), lateral.x || 0);
  return r === 0 ? 0 : r; // atan2(-0, 1) is -0; normalise it to 0.
}

/**
 * The dock layout for a platform position and a Venus centre.
 * Returns [{ shipId, position: {x,y,z}, rotationY, scale }] — one
 * entry per docked ship, in DOCK_SHIPS order. Returns [] when the
 * inputs are unusable.
 */
export function dockLayout(platformPosition, venusCenter) {
  if (!platformPosition || !venusCenter) return [];
  const dx = Number(platformPosition.x) - Number(venusCenter.x);
  const dy = Number(platformPosition.y) - Number(venusCenter.y);
  const dz = Number(platformPosition.z) - Number(venusCenter.z);
  const len = Math.hypot(dx, dy, dz);
  if (!len) return [];
  const dir = { x: dx / len, y: dy / len, z: dz / len };
  const lateral = lateralVector(dir);
  const rotationY = lateralRotationY(lateral);
  return DOCK_SHIPS.map((ship) => ({
    shipId: ship.shipId,
    position: {
      // The + 0 normalises -0 to 0 (0 * -90 is -0, and strict
      // deepEqual treats -0 as different from 0).
      x: Number(platformPosition.x) + dir.x * DOCK_OUTWARD + lateral.x * ship.lateral + 0,
      y: Number(platformPosition.y) + dir.y * DOCK_OUTWARD + lateral.y * ship.lateral + 0,
      z: Number(platformPosition.z) + dir.z * DOCK_OUTWARD + lateral.z * ship.lateral + 0,
    },
    rotationY: ship.alignLateral ? rotationY : 0,
    scale: ship.scale,
  }));
}
