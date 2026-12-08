// lib/ships/mount.js — SHIP INTERIOR MOUNT (ship interior mount,
// Merlin Dec 8, 2026). Pure, node-safe: the mount math the manager
// (components/ships/ShipInteriors.jsx) and the hub camera
// (components/HomeScene.jsx, SequenceController) share. No three.js,
// no React, no DOM except the fade helper (guarded).
//
// WHY A FAR POCKET: the dock-scale hulls are far too small to walk
// inside, and a full-scale interior cannot sit at the dock ship (it
// would stick out of the tiny hull and overlap the Venus Port
// platform). The interior scene lives in a far pocket below the hub
// (y = -3000, fogged out from the hub, sealed box from inside) and
// the walker teleports there through the airlock. The pocket has NO
// rotation, so the interior local frame IS the world frame translated
// by the pocket offset — the walker's local yaw is the camera yaw.
//
// RULES (Blade Runner interiors pattern, same numbers):
//   · one ship interior at a time; approach within 30 m preloads;
//   · exterior cached + hidden while inside (the pocket + sealed
//     box stand in for hiding — the hub is fogged out from the
//     pocket and the interior is a closed box from inside);
//   · interior cached 30 s after exit; entering a different ship
//     unloads the prior interior first; two interiors never in
//     memory together; each texture loads once;
//   · exit returns the walker to the exact dock spot facing out;
//     look stays where left (pitch kept, yaw set by the portal).
//   · seal rule: interior invisible/untouchable from outside; the
//     portal is the only way in.
//
// The walker is the hub camera (feet = camera position in the hub;
// feet + EYE_HEIGHT inside). Inside, the walker WALKS (4 m/s,
// grounded, walls block) — the hub free-fly climb is off; moveY is
// always forward/back.

import { dockLayout } from './dock.js';
import {
  SHIP_INTERIOR_PRELOAD_M,
  SHIP_INTERIOR_CACHE_S,
  SHIP_INTERIORS,
  shipInterior,
  shipInteriorRooms,
} from './interiors.js';

export { SHIP_INTERIOR_PRELOAD_M, SHIP_INTERIOR_CACHE_S };

/** The far pocket the mounted interior scene sits in (hub units). */
export const SHIP_INTERIOR_POCKET = Object.freeze([0, -3000, 0]);

/** Walk speed inside a ship interior (m/s) — a walk, not a fly. */
export const SHIP_INTERIOR_WALK_SPEED_M_S = 4;

/** Eye height above the walker's feet, inside (BR EYE_HEIGHT). */
export const SHIP_INTERIOR_EYE_HEIGHT_M = 1.7;

/** Airlock portal frame: 3 m wide x 4 m tall (BR portal size). */
export const SHIP_PORTAL_WIDTH_M = 3;
export const SHIP_PORTAL_HEIGHT_M = 4;

/** Walker body radius for interior wall push-out (BR default). */
export const SHIP_BODY_R_M = 0.4;

/** Wall thickness in the interior scene (ShipInteriorScene). */
export const SHIP_WALL_THICKNESS_M = 0.2;

/** The dock ship id -> interior id ('ixion-small' lives in 'ixion'). */
export function interiorIdForDockShip(dockShipId) {
  if (dockShipId === 'ixion-small' || dockShipId === 'ixion-long') return 'ixion';
  return dockShipId;
}

/** The dock ship id for an interior id (inverse of the above). */
export function dockShipIdForInterior(interiorId) {
  if (interiorId === 'ixion') return 'ixion-small';
  return interiorId;
}

/**
 * Rotate a horizontal (x, z) vector by rotationY about Y, Three.js
 * convention: +x -> (cos, -sin), +z -> (sin, cos). Same as the Blade
 * Runner localToWorld.
 */
export function rotateY2D(x, z, rotY) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return { x: x * cos + z * sin, z: -x * sin + z * cos };
}

/** The yaw whose forward (-sin, -cos) equals direction (dx, dz). */
export function yawForDirection(dx, dz) {
  return Math.atan2(-dx, -dz);
}

/**
 * The airlock portal for ONE dock layout entry, in hub world coords.
 * The manager uses this per entry (its frames sit exactly on the
 * rendered ships); shipAirlockPortals below loops the whole layout
 * through it. A portal is:
 *   { shipId (dock id), interiorId, x, y, z, normal: {x, z},
 *     entryYaw, exitYaw, y0, y1, width }
 * (x, z) is the portal centre on the ship's side; y is the airlock
 * height (the dock y); the frame spans y0..y1 (centred on the
 * airlock); normal points OUT of the ship, toward the dock/walker.
 * entryYaw faces INTO the ship (-normal); exitYaw faces OUT (+normal).
 */
export function airlockPortalForEntry(entry) {
  const interiorId = interiorIdForDockShip(entry.shipId);
  const interior = shipInterior(interiorId);
  if (!interior || !interior.airlock) return null;
  const local = interior.airlock.localPosition;
  const off = rotateY2D(local[0] * entry.scale, local[2] * entry.scale, entry.rotationY);
  const x = entry.position.x + off.x;
  const z = entry.position.z + off.z;
  const y = entry.position.y + (local[1] || 0) * entry.scale;
  // Outward normal: the horizontal direction from the ship centre
  // to the airlock, rotated into world space.
  const nLen = Math.hypot(local[0], local[2]) || 1;
  const nLocal = { x: local[0] / nLen, z: local[2] / nLen };
  const normal = rotateY2D(nLocal.x, nLocal.z, entry.rotationY);
  const halfH = SHIP_PORTAL_HEIGHT_M / 2;
  return {
    shipId: entry.shipId,
    interiorId,
    label: interior.airlock.label,
    x, y, z,
    normal,
    entryYaw: yawForDirection(-normal.x, -normal.z),
    exitYaw: yawForDirection(normal.x, normal.z),
    y0: y - halfH,
    y1: y + halfH,
    width: SHIP_PORTAL_WIDTH_M,
  };
}

/**
 * The airlock portals in hub world coords, one per docked ship.
 * Takes the platform position + Venus centre (the same inputs
 * ShipsDock uses) — the callers pass them in, so this module stays
 * pure and node-safe (no hub constants, no THREE). shipIds is an
 * optional list of ship ids to include (null = all) — the Venus
 * Port round passes the owned ids, so portals only exist for
 * ships actually rendered in the dock.
 */
export function shipAirlockPortals(platformPosition, venusCenter, shipIds = null) {
  if (!platformPosition || !venusCenter) return [];
  const layout = dockLayout(platformPosition, venusCenter, shipIds);
  const portals = [];
  for (const entry of layout) {
    const portal = airlockPortalForEntry(entry);
    if (portal) portals.push(portal);
  }
  return portals;
}

/**
 * The entry landing in the interior local frame: just inside the
 * first room's west wall, facing east (+x, into the ship). The exit
 * frame sits 1.5 m west of here, so the walker enters east of the
 * frame and walks back west through it to leave.
 */
export function shipInteriorEntry(interiorId) {
  const rooms = shipInteriorRooms(interiorId);
  const first = rooms[0];
  if (!first) return null;
  return {
    x: first.x - first.w / 2 + 3,
    y: first.y0,
    z: first.z,
    yaw: -Math.PI / 2, // facing +x (east, into the interior)
  };
}

/**
 * The cockpit room per interior + the yaw that faces OUT
 * through the one-way mirror (click-to-enter spawn, Venus
 * Port round, Merlin Dec 8 ~05:58):
 *  - Astraeus: the bridge (-12, 0), nose/bow dome at -x —
 *    facing -x (yaw +PI/2) looks out through the dome.
 *  - Ixion: the cockpit (0, 0), airlock side at +x — facing
 *    +x (yaw -PI/2) looks out toward the ring-deck airlock
 *    (the mirror dome is overhead).
 *  - Placeus: the cockpit (-28, 0, y0 4), nose/canopy at -x
 *    — facing -x (yaw +PI/2) looks out through the canopy.
 * The consoles are right there in the room (a step away);
 * the walker spawns at the room centre, on the floor.
 */
export const SHIP_COCKPIT_ENTRY = Object.freeze({
  astraeus: Object.freeze({ room: 'bridge', yaw: Math.PI / 2 }),
  ixion: Object.freeze({ room: 'cockpit', yaw: -Math.PI / 2 }),
  placeus: Object.freeze({ room: 'cockpit', yaw: Math.PI / 2 }),
});

/**
 * The click-to-enter landing in the interior local frame: the
 * cockpit room centre, on its floor, facing out through the
 * one-way mirror. Portal entry keeps shipInteriorEntry (the
 * decks at the airlock); this is the second path in.
 */
export function shipCockpitEntry(interiorId) {
  const spec = SHIP_COCKPIT_ENTRY[interiorId];
  if (!spec) return null;
  const room = shipInteriorRooms(interiorId).find((r) => r.id === spec.room);
  if (!room) return null;
  return { x: room.x, y: room.y0, z: room.z, yaw: spec.yaw };
}

/**
 * The exit frame in the interior local frame — the same spot the
 * scene renders (first room's west wall + 1.5 m, at the room centre
 * z, spanning the room floor to +4 m).
 */
export function shipInteriorExitFrame(interiorId) {
  const rooms = shipInteriorRooms(interiorId);
  const first = rooms[0];
  if (!first) return null;
  return {
    x: first.x - first.w / 2 + 1.5,
    z: first.z,
    y0: first.y0,
    y1: first.y0 + SHIP_PORTAL_HEIGHT_M,
    width: SHIP_PORTAL_WIDTH_M,
  };
}

/**
 * Crossing test: did the walker step through the airlock portal
 * plane this frame? prev/next are {x, y, z} hub world positions;
 * the portal is a 3 m wide segment on its face line, spanning
 * y0..y1. Returns 'enter' or null. Pure. (Blade Runner
 * portalCrossing + a height check — the walker must be at frame
 * height, not flying over it.)
 */
export function shipAirlockCrossing(prev, next, portal) {
  const n = portal.normal;
  const dPrev = (prev.x - portal.x) * n.x + (prev.z - portal.z) * n.z;
  const dNext = (next.x - portal.x) * n.x + (next.z - portal.z) * n.z;
  if (dPrev <= 0 || dNext >= 0) return null; // no outside->inside crossing
  const t = dPrev / (dPrev - dNext);
  const cx = prev.x + (next.x - prev.x) * t;
  const cz = prev.z + (next.z - prev.z) * t;
  const cy = prev.y + (next.y - prev.y) * t;
  const along = Math.abs(n.x) > 0 ? cz - portal.z : cx - portal.x;
  if (Math.abs(along) > portal.width / 2) return null;
  if (cy < portal.y0 || cy > portal.y1) return null;
  return 'enter';
}

/**
 * Exit crossing: did the walker step west through the exit frame
 * plane this frame? prev/next are {x, y, z} in the interior local
 * frame; the frame is a 3 m wide segment at x = frame.x. Returns
 * 'exit' or null. (The raw step, tested before the wall collision
 * — the wall would stop the walker at the plane.)
 */
export function shipExitCrossing(prevLocal, nextLocal, exitFrame) {
  const wall = exitFrame.x;
  const dPrev = prevLocal.x - wall;
  const dNext = nextLocal.x - wall;
  if (dPrev <= 0 || dNext >= 0) return null; // no inside->outside crossing (westward)
  const t = dPrev / (dPrev - dNext);
  const atZ = prevLocal.z + (nextLocal.z - prevLocal.z) * t;
  const atY = prevLocal.y + (nextLocal.y - prevLocal.y) * t;
  if (Math.abs(atZ - exitFrame.z) > exitFrame.width / 2) return null;
  if (atY < exitFrame.y0 || atY > exitFrame.y1) return null;
  return 'exit';
}

// --- interior collision (mirrors the scene's RoomWalls) ---------------------

/** Split a wall of `length` into solid segments around a gap centred
 *  at `at` with `gapWidth` (or the whole wall when no gap). Same math
 *  as the scene's wallSegments — the collision matches the meshes. */
export function wallSegments(length, gapAt, gapWidth) {
  if (gapAt === null || gapAt === undefined) return [{ centre: 0, len: length }];
  const half = length / 2;
  const g0 = gapAt - gapWidth / 2;
  const g1 = gapAt + gapWidth / 2;
  const segs = [];
  if (g0 > -half) segs.push({ centre: (-half + g0) / 2, len: g0 - -half });
  if (g1 < half) segs.push({ centre: (g1 + half) / 2, len: half - g1 });
  return segs;
}

/** The archway gap on a wall, or null. */
function gapFor(room, wall) {
  const found = (room.archways || []).find((a) => a.wall === wall);
  return found ? found.at : null;
}

/**
 * The interior's wall boxes in the local frame: one AABB per solid
 * wall segment (the archway gaps are open), {minX, maxX, minZ, maxZ,
 * minY, maxY}. The box y-range is the room's [y0, y0+h]; the wall
 * thickness matches the scene (0.2 m).
 */
export function shipInteriorCollisionBoxes(interiorId) {
  const rooms = shipInteriorRooms(interiorId);
  const boxes = [];
  const t = SHIP_WALL_THICKNESS_M / 2;
  for (const room of rooms) {
    // North + south walls run along x (length = room.w).
    for (const [wall, z] of [['north', -room.d / 2], ['south', room.d / 2]]) {
      for (const seg of wallSegments(room.w, gapFor(room, wall), 3)) {
        const cx = room.x + seg.centre;
        boxes.push({
          minX: cx - seg.len / 2, maxX: cx + seg.len / 2,
          minZ: room.z + z - t, maxZ: room.z + z + t,
          minY: room.y0, maxY: room.y0 + room.h,
        });
      }
    }
    // West + east walls run along z (length = room.d).
    for (const [wall, x] of [['west', -room.w / 2], ['east', room.w / 2]]) {
      for (const seg of wallSegments(room.d, gapFor(room, wall), 3)) {
        const cz = room.z + seg.centre;
        boxes.push({
          minX: room.x + x - t, maxX: room.x + x + t,
          minZ: cz - seg.len / 2, maxZ: cz + seg.len / 2,
          minY: room.y0, maxY: room.y0 + room.h,
        });
      }
    }
  }
  return boxes;
}

/**
 * The interior's ground: room floor slabs + stair flights, in the
 * local frame. A floor is {minX, maxX, minZ, maxZ, y}. A flight is
 * {x0, x1, z0, z1, y0, y1, axis} — the ramp runs along +x from
 * (x0, z0) at y0 (the HIGH end) to (x1, z1) at y1 (the LOW end);
 * y0/y1 are the two rooms' floor levels (min/max, so the ramp spans
 * the decks it joins). The scene renders the same span (fixed in
 * the mount round — the interiors round rendered the ramp one rise
 * too high).
 */
export function shipInteriorGround(interiorId) {
  const interior = shipInterior(interiorId);
  if (!interior) return { floors: [], flights: [] };
  const floors = interior.rooms.map((r) => ({
    minX: r.x - r.w / 2, maxX: r.x + r.w / 2,
    minZ: r.z - r.d / 2, maxZ: r.z + r.d / 2,
    y: r.y0,
  }));
  const flights = [];
  for (const s of interior.stairs || []) {
    const fromRoom = interior.rooms.find((r) => r.id === s.from);
    const toRoom = interior.rooms.find((r) => r.id === s.to);
    if (!fromRoom || !toRoom) continue;
    const yHigh = Math.max(fromRoom.y0, toRoom.y0);
    const yLow = Math.min(fromRoom.y0, toRoom.y0);
    flights.push({
      x0: s.x, x1: s.x + s.len,
      z0: s.z - s.w / 2, z1: s.z + s.w / 2,
      y0: yHigh, y1: yLow, axis: 'x',
    });
  }
  return { floors, flights };
}

/**
 * The ground height under (x, z) at the walker's height y, or null
 * when there is no ground (a drop). Mirrors the Blade Runner
 * groundYAt band: a surface counts when it is within 0.3 m above
 * or 0.6 m below the walker, and the highest such surface wins.
 */
export function shipInteriorGroundY(x, z, y, interiorId) {
  const { floors, flights } = shipInteriorGround(interiorId);
  let best = null;
  for (const s of floors) {
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      if (s.y <= y + 0.3 && s.y >= y - 0.6) {
        if (best === null || s.y > best) best = s.y;
      }
    }
  }
  for (const f of flights) {
    const inX = x >= Math.min(f.x0, f.x1) && x <= Math.max(f.x0, f.x1);
    const inZ = z >= f.z0 && z <= f.z1;
    if (!inX || !inZ) continue;
    const span = f.x1 - f.x0;
    const t = span === 0 ? 0 : (x - f.x0) / span;
    if (t < 0 || t > 1) continue;
    const fy = f.y0 + (f.y1 - f.y0) * t;
    if (fy <= y + 0.3 && fy >= y - 0.6) {
      if (best === null || fy > best) best = fy;
    }
  }
  return best;
}

/**
 * 2D push-out against interior wall boxes whose y-range contains
 * the walker (BR collideInteriorBoxes, same rule: a wall whose top
 * is exactly at the walker's feet — or whose bottom is exactly at
 * their head — does not overlap the body).
 */
export function collideShipInteriorBoxes(x, z, y, boxes, bodyR = SHIP_BODY_R_M) {
  let px = x;
  let pz = z;
  for (const b of boxes) {
    if (y + 1.7 <= b.minY + 0.002 || y >= b.maxY - 0.002) continue;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const hx = (b.maxX - b.minX) / 2 + bodyR;
    const hz = (b.maxZ - b.minZ) / 2 + bodyR;
    const dx = px - cx;
    const dz = pz - cz;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      const ox = hx - Math.abs(dx);
      const oz = hz - Math.abs(dz);
      if (ox < oz) px = cx + Math.sign(dx || 1) * hx;
      else pz = cz + Math.sign(dz || 1) * hz;
    }
  }
  return { x: px, z: pz };
}

/** The bounding box of all rooms (the hard clamp backstop). */
export function shipInteriorBounds(interiorId) {
  const rooms = shipInteriorRooms(interiorId);
  if (!rooms.length) return null;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const r of rooms) {
    minX = Math.min(minX, r.x - r.w / 2);
    maxX = Math.max(maxX, r.x + r.w / 2);
    minZ = Math.min(minZ, r.z - r.d / 2);
    maxZ = Math.max(maxZ, r.z + r.d / 2);
  }
  return { minX, maxX, minZ, maxZ };
}

/**
 * One interior step: move in local-frame XZ, resolve walls, resolve
 * ground. pos: {x, z, y, vy}; dx/dz in metres (already scaled by
 * the caller). Returns the new pos. Falls when there is no ground
 * (no barriers — a gap is a drop); never falls below the deepest
 * built floor.
 */
export function stepShipInterior(pos, dx, dz, interiorId) {
  const bounds = shipInteriorBounds(interiorId);
  const boxes = shipInteriorCollisionBoxes(interiorId);
  let nx = pos.x + dx;
  let nz = pos.z + dz;
  if (bounds) {
    nx = Math.max(bounds.minX, Math.min(bounds.maxX, nx));
    nz = Math.max(bounds.minZ, Math.min(bounds.maxZ, nz));
  }
  const resolved = collideShipInteriorBoxes(nx, nz, pos.y, boxes);
  nx = resolved.x;
  nz = resolved.z;
  const ground = shipInteriorGroundY(nx, nz, pos.y, interiorId);
  let ny = pos.y;
  let vy = pos.vy || 0;
  let grounded = false;
  if (ground !== null) {
    ny = ground;
    vy = 0;
    grounded = true;
  } else {
    vy -= 22 * 0.016;
    ny = pos.y + vy * 0.016;
    const rooms = shipInteriorRooms(interiorId);
    const floor = rooms.length ? Math.min(...rooms.map((r) => r.y0)) : 0;
    if (ny < floor) { ny = floor; vy = 0; grounded = true; }
  }
  return { x: nx, z: nz, y: ny, vy, grounded };
}

// --- fade helper (DOM, guarded) ----------------------------------------------

/**
 * The 0.3 s entry/exit fade: black in over ~150 ms, run `done`
 * (the teleport) at the peak, black out over ~150 ms. The fade
 * element is the HomeScene wrapper's overlay div (opacity transition
 * 150 ms in CSS). When there is no element, run `done` at once.
 */
export function startShipFade(fadeEl, done) {
  if (!fadeEl || typeof done !== 'function') {
    if (typeof done === 'function') done();
    return;
  }
  fadeEl.style.opacity = '1';
  setTimeout(() => {
    done();
    fadeEl.style.opacity = '0';
  }, 160);
}
