// lib/earth2/compass-targets.js
// EARTH 2 COMPASS TARGETS (Merlin, Dec 2, 2026).
//
// The Mars 2 compass strip (lib/mars2/compass.js) is world-agnostic:
// it takes targets { id, kind, label, name, x, z } and a pose. This
// module builds Earth 2's target list — the same things Mars 2's
// compass points at, but in Earth 2:
//   · home base — GOLDEN marker
//   · friends' bases — BLUE marker
//   · John Hammond (Royal Tyrrell Museum, Drumheller) — SILVER
//   · Transylvania (Castle Transylvania, South Pole, E2-2476) — RED
//   · the ocean — the rim IS the sea, so the marker points at the
//     nearest coastline (nearest point on the square rim).
// Pure, node-safe: no DOM, no React, no THREE.
import { HAMMOND_NPC } from './museum.js';
import { draculaCourt, WORLD_HALF_M } from './world.js';

/** The ocean marker's world: the rim square's half-size. */
export const E2_COMPASS_OCEAN_HALF_M = WORLD_HALF_M;

/**
 * Nearest point on the square rim (the coastline) from a position.
 * Inside the square: the nearest edge. Outside (past the rim, over
 * the sea): the position clamped back onto the rim.
 */
export function nearestOceanPoint(position, halfM = WORLD_HALF_M) {
  const { x, z } = position;
  const cx = Math.max(-halfM, Math.min(halfM, x));
  const cz = Math.max(-halfM, Math.min(halfM, z));
  if (cx === x && cz === z) {
    // Inside (or on the rim): project to the nearest edge.
    const dWest = x + halfM;
    const dEast = halfM - x;
    const dNorth = z + halfM;
    const dSouth = halfM - z;
    const m = Math.min(dWest, dEast, dNorth, dSouth);
    if (m === dWest) return { x: -halfM, z };
    if (m === dEast) return { x: halfM, z };
    if (m === dNorth) return { x, z: -halfM };
    return { x, z: halfM };
  }
  return { x: cx, z: cz };
}

/**
 * Earth 2's compass targets for lib/mars2/compass.js's
 * compassMarkers: { home: {x, z} | null, friends: [{ user_id,
 * display_name, username, x, z }], position: {x, z} | null }.
 * The ocean target needs the player's position (nearest coast) and
 * is left out when there is no pose yet.
 */
export function earth2CompassTargets({ home = null, friends = [], position = null }) {
  const list = [];
  if (home) {
    list.push({ id: 'home', kind: 'home', label: 'HOME — your base', name: 'Home', x: home.x, z: home.z });
  }
  for (const f of friends || []) {
    list.push({
      id: `friend-${f.user_id}`,
      kind: 'friend',
      label: `${f.display_name || f.username || 'Friend'}'s base`,
      name: f.display_name || f.username || 'Friend',
      userId: f.user_id,
      x: f.x,
      z: f.z,
    });
  }
  const h = HAMMOND_NPC.stand;
  list.push({
    id: 'hammond',
    kind: 'hammond',
    label: 'John Hammond — Royal Tyrrell Museum',
    name: 'Hammond',
    x: h.x,
    z: h.z,
  });
  const court = draculaCourt();
  list.push({
    id: 'transylvania',
    kind: 'transylvania',
    label: 'Transylvania — Castle Dracula',
    name: 'Transylvania',
    x: court.castle.x,
    z: court.castle.z,
  });
  if (position) {
    const o = nearestOceanPoint(position);
    list.push({ id: 'ocean', kind: 'ocean', label: 'Ocean — nearest coast', name: 'Ocean', x: o.x, z: o.z });
  }
  return list;
}
