// lib/ships/sections.js — SHIP INTERIOR SECTIONS (sectional
// rendering, Venus Port round, Merlin Dec 8 ~06:02).
//
// Pure, node-safe: the scene and the tests share these numbers. No
// three.js here — only room ids and adjacency.
//
// WHY SECTIONS: a ship interior is bigger than its hull (the pocket
// does not have to fit inside the exterior shell — the Blade Runner
// interiors rule). Rendering every room of a 7–10 room interior at
// once wastes GPU on rooms the walker cannot see. So each interior
// is divided into sections (by deck / zone), and the scene renders
// only the section the walker is in PLUS the adjacent sections —
// the rest stays unloaded/hidden until the walker moves into it.
// The sections still respect the seal rule: the interior is not
// visible from outside, no interior object accepts input while the
// walker is outside, and the portal cross works both ways. The exit
// (exit frame, tap exit pane, console Home) still returns the
// walker to the exact dock spot facing out, from any section —
// console Home works from anywhere; the physical exit frame lives
// in the first room's section, so the walker walks back to it.
//
// SECTIONS (rooms grouped by deck / zone):
//   Astraeus (7 rooms, one level, a row along x):
//     fore [dome, bridge] — mid [spine, hub] — aft [ring,
//     engineering, reactor]. Linear: fore<->mid<->aft.
//   Ixion (10 rooms, one level + below deck):
//     centre [cockpit, hall-east, hall-west, hall-north, hall-south]
//     — ring [ring-east, ring-west, ring-north, pod-room] — below
//     [drive-room]. centre<->ring (halls meet the ring), centre<->below
//     (the cockpit stairs down to the drive room).
//   Placeus (6 rooms, four decks):
//     top [farm] — middle [food-court, cockpit, pod-room] — bottom
//     [med-bay] — below [engine-room]. Linear down the stairs:
//     top<->middle<->bottom<->below.
//
// RENDERING RULE: visible = the walker's section + its adjacent
// sections. The walker section comes from the walker's position
// (roomAtPosition): the room containing the point, or the nearest
// room when the walker stands between rooms (an archway, a stair).
// Stairs render when either endpoint's section is visible.

import { shipInteriorRooms, shipInterior } from './interiors.js';

/** Sections per interior: [{ id, label, rooms: [room ids] }]. */
export const SHIP_INTERIOR_SECTIONS = Object.freeze({
  astraeus: Object.freeze([
    Object.freeze({ id: 'fore', label: 'Fore — dome + bridge', rooms: Object.freeze(['dome', 'bridge']) }),
    Object.freeze({ id: 'mid', label: 'Mid — spine + hub', rooms: Object.freeze(['spine', 'hub']) }),
    Object.freeze({ id: 'aft', label: 'Aft — ring + engineering + reactor', rooms: Object.freeze(['ring', 'engineering', 'reactor']) }),
  ]),
  ixion: Object.freeze([
    Object.freeze({ id: 'centre', label: 'Centre — cockpit + halls', rooms: Object.freeze(['cockpit', 'hall-east', 'hall-west', 'hall-north', 'hall-south']) }),
    Object.freeze({ id: 'ring', label: 'Ring — ring deck + pods', rooms: Object.freeze(['ring-east', 'ring-west', 'ring-north', 'pod-room']) }),
    Object.freeze({ id: 'below', label: 'Below — drive room', rooms: Object.freeze(['drive-room']) }),
  ]),
  placeus: Object.freeze([
    Object.freeze({ id: 'top', label: 'Top deck — farm', rooms: Object.freeze(['farm']) }),
    Object.freeze({ id: 'middle', label: 'Middle deck — food, cockpit, pods', rooms: Object.freeze(['food-court', 'cockpit', 'pod-room']) }),
    Object.freeze({ id: 'bottom', label: 'Bottom deck — med bay', rooms: Object.freeze(['med-bay']) }),
    Object.freeze({ id: 'below', label: 'Below — engine room', rooms: Object.freeze(['engine-room']) }),
  ]),
});

/** Adjacent sections (sharing an archway or a stair). */
export const SHIP_SECTION_ADJACENCY = Object.freeze({
  astraeus: Object.freeze({
    fore: Object.freeze(['mid']),
    mid: Object.freeze(['fore', 'aft']),
    aft: Object.freeze(['mid']),
  }),
  ixion: Object.freeze({
    centre: Object.freeze(['ring', 'below']),
    ring: Object.freeze(['centre']),
    below: Object.freeze(['centre']),
  }),
  placeus: Object.freeze({
    top: Object.freeze(['middle']),
    middle: Object.freeze(['top', 'bottom']),
    bottom: Object.freeze(['middle', 'below']),
    below: Object.freeze(['bottom']),
  }),
});

/** The sections of a ship's interior (copy). */
export function shipInteriorSections(interiorId) {
  return (SHIP_INTERIOR_SECTIONS[interiorId] || []).map((s) => ({
    id: s.id, label: s.label, rooms: [...s.rooms],
  }));
}

/** The section a room belongs to, or null. */
export function sectionForRoom(interiorId, roomId) {
  for (const s of SHIP_INTERIOR_SECTIONS[interiorId] || []) {
    if (s.rooms.includes(roomId)) return s.id;
  }
  return null;
}

/** The sections adjacent to a section (copy, [] when unknown). */
export function adjacentSections(interiorId, sectionId) {
  const adj = (SHIP_SECTION_ADJACENCY[interiorId] || {})[sectionId];
  return adj ? [...adj] : [];
}

/** The room containing (x, z) at height y, or the nearest room
 *  when the walker stands between rooms (an archway, a stair).
 *  Containment is the room rect expanded 1 m, on its floor level
 *  (y within [y0, y0+h]); the fallback is the nearest room centre
 *  in 3D. Returns the room id, or null when the interior is unknown. */
export function roomAtPosition(interiorId, x, y, z) {
  const rooms = shipInteriorRooms(interiorId);
  if (!rooms.length) return null;
  for (const r of rooms) {
    const inX = x >= r.x - r.w / 2 - 1 && x <= r.x + r.w / 2 + 1;
    const inZ = z >= r.z - r.d / 2 - 1 && z <= r.z + r.d / 2 + 1;
    const inY = y >= r.y0 && y <= r.y0 + r.h;
    if (inX && inZ && inY) return r.id;
  }
  let best = null;
  let bestD = Infinity;
  for (const r of rooms) {
    const dx = x - r.x;
    const dy = y - (r.y0 + r.h / 2);
    const dz = z - r.z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bestD) { bestD = d; best = r.id; }
  }
  return best;
}

/** The sections to render for a walker at (x, y, z) in the
 *  interior local frame: the walker's section + its adjacents.
 *  Never empty when the interior is known. */
export function visibleSectionsForPosition(interiorId, x, y, z) {
  const room = roomAtPosition(interiorId, x, y, z);
  if (!room) return [];
  const section = sectionForRoom(interiorId, room);
  if (!section) return [];
  const out = [section];
  for (const adj of adjacentSections(interiorId, section)) {
    if (!out.includes(adj)) out.push(adj);
  }
  return out;
}

/** Every room of an interior belongs to exactly one section —
 *  the coverage check the tests pin (a room in no section, or in
 *  two, is a hole in the rendering rule). */
export function sectionsCoverRooms(interiorId) {
  const rooms = shipInteriorRooms(interiorId);
  const seen = {};
  for (const s of SHIP_INTERIOR_SECTIONS[interiorId] || []) {
    for (const roomId of s.rooms) {
      if (seen[roomId]) return false;
      seen[roomId] = true;
    }
  }
  return rooms.every((r) => seen[r.id]);
}

/** The interior model (re-exported for the scene's stair lookup). */
export { shipInterior };
