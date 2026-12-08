// lib/hub-venus-port-view.js
// The Venus Port direct-link view spot (Merlin, Dec 8, 2026): when the
// user arrives at the hub with ?to=venus-port (the PORT orb on Mars 2 /
// Jupiter 1), the camera lands facing the Venus Port platform — and, if
// the user owns ships, facing their docked ships too. Pure math, no
// three.js, no DOM — the hub scene (components/HomeScene.jsx) calls it
// on the hub_intro -> hub_freeroam landing edge and sets the camera.
//
// Geometry (lib/ships/dock.js): the port sticks out of its anchor
// along the outward direction; the platform sits at the end of the
// arm; the dock is DOCK_OUTWARD (60) further out, ships spread
// laterally (Astraeus -90, Ixion 0, Placeus +90, Ixion long
// +180). The camera lands BEYOND the dock (further out from the
// anchor), looking back toward the platform — so the docked ships
// are in front, the platform behind them, the port behind the ships.
// (Symmetry round, Dec 8, 2026: the anchor used to be Venus's
// centre — the port grew out of Venus. Now the anchor is the
// reference port's slot centre on ring 4; the geometry is the same.)
//
// The anchor (lookAt) is the centroid of the platform + the owned dock
// ships, so the port and the ships share the frame. The distance grows
// with the lateral spread of the owned ships, so a wide dock still
// frames — clamped so the camera never lands absurdly far. fov is the
// repo default (52), same as the hub landing spot (lib/hub-landing-spot.js).

import { lateralVector } from './ships/dock.js';

/** Landing fov — the repo default (Canvas camera fov 52). */
export const VENUS_PORT_VIEW_FOV = 52;
/** Base camera distance from the anchor (no owned ships). */
export const VENUS_PORT_VIEW_BASE_DISTANCE = 200;
/** How far the camera sits above the anchor. */
export const VENUS_PORT_VIEW_LIFT = 30;
/** The camera never lands further than this from the anchor. */
export const VENUS_PORT_VIEW_MAX_DISTANCE = 450;

/**
 * The Venus Port view spot for a platform position, a port anchor
 * (the reference port's slot centre), and the owned dock ship
 * positions (array of {x,y,z}, may be empty).
 * Returns { position: [x,y,z], lookAt: [x,y,z], fov } — or null when
 * the inputs are unusable (the caller keeps the default landing spot).
 */
export function venusPortViewSpot(platformPosition, portAnchor, dockPositions) {
  const p = platformPosition;
  const c = portAnchor;
  if (!p || !c) return null;
  const px = Number(p.x);
  const py = Number(p.y);
  const pz = Number(p.z);
  const cx = Number(c.x);
  const cy = Number(c.y);
  const cz = Number(c.z);
  if (![px, py, pz, cx, cy, cz].every((n) => Number.isFinite(n))) return null;
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  const len = Math.hypot(dx, dy, dz);
  if (!len) return null;
  const outward = { x: dx / len, y: dy / len, z: dz / len };
  const lateral = lateralVector(outward);
  // Anchor: the centroid of the platform + the owned dock ships, so
  // the port and the ships share the frame. No ships: the platform.
  const points = [{ x: px, y: py, z: pz }];
  const dock = Array.isArray(dockPositions) ? dockPositions : [];
  for (const d of dock) {
    if (!d) continue;
    const x = Number(d.x);
    const y = Number(d.y);
    const z = Number(d.z);
    if ([x, y, z].every((n) => Number.isFinite(n))) points.push({ x, y, z });
  }
  const anchor = {
    x: points.reduce((s, q) => s + q.x, 0) / points.length,
    y: points.reduce((s, q) => s + q.y, 0) / points.length,
    z: points.reduce((s, q) => s + q.z, 0) / points.length,
  };
  // Lateral spread of the owned ships from the anchor: a wide dock
  // pushes the camera back so it still frames. The platform itself
  // is at the anchor, so it never adds spread.
  let spread = 0;
  for (let i = 1; i < points.length; i += 1) {
    const off = (points[i].x - anchor.x) * lateral.x
      + (points[i].y - anchor.y) * lateral.y
      + (points[i].z - anchor.z) * lateral.z;
    spread = Math.max(spread, Math.abs(off));
  }
  const distance = Math.min(
    VENUS_PORT_VIEW_MAX_DISTANCE,
    VENUS_PORT_VIEW_BASE_DISTANCE + spread * 1.5,
  );
  return {
    position: [
      anchor.x + outward.x * distance,
      anchor.y + outward.y * distance + VENUS_PORT_VIEW_LIFT,
      anchor.z + outward.z * distance,
    ],
    lookAt: [anchor.x, anchor.y, anchor.z],
    fov: VENUS_PORT_VIEW_FOV,
  };
}
