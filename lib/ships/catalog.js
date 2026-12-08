// lib/ships/catalog.js
// LONG-DISTANCE SHIPS — the ship catalogue (Blade Runner / spacecraft
// push, Merlin Dec 6, 2026).
//
// Ships are bought with Mars-2 resources (iron-ore, silicon,
// titanium-ore, water-ice) — the same shared materials Mars 2 mines
// yield — and built at the Venus port platform (components/ships/
// VenusPort.jsx). Greek names, multiple versions. Pure, node-safe:
// no DOM, no React, no THREE. The scene modules (OdysseyShip,
// RotaryShip) render these definitions; tests drive the catalogue
// directly.
//
// PROVISIONAL NAMES (need Merlin's word): the first long-range ship
// is the ASTRAEUS class ("Odyssey's End" v1). "Dreadnought" is NOT
// kept — it is also the ARES capture agent's name. The circular
// rotary ship is the IXION class — Ixion was bound to a spinning
// wheel, which fits a rotary-propulsion ship.
//
// NAMES CONFIRMED (Merlin, Dec 7, 2026): Astraeus + Ixion approved
// earlier; Placeus (the seed ship) confirmed Dec 7. The "NEEDS HIS
// WORD" flags are gone.
//
// ONE PRICE (Merlin, Dec 7, 2026): every ship costs the same —
// 500 iron-ore, 300 silicon, 200 titanium-ore, 150 water-ice.
// Paid in Mars-2 resources only; no helium.

import { MARS_MINE_MATERIAL_IDS } from '../economy/materials.js';

/** Greek name of the first long-range ship — confirmed. */
export const ASTRAEUS_CLASS_NAME = 'Astraeus';

/** Greek name of the circular rotary ship — confirmed. */
export const IXION_CLASS_NAME = 'Ixion';

/** Name of the seed ship — confirmed Dec 7, 2026 ("Placeus?"). */
export const PLACEUS_CLASS_NAME = 'Placeus';

/** The single price for every ship — Mars-2 resources only, no helium. */
export const SHIP_COST = Object.freeze([
  { id: 'iron-ore', qty: 500 },
  { id: 'silicon', qty: 300 },
  { id: 'titanium-ore', qty: 200 },
  { id: 'water-ice', qty: 150 },
]);

/** Where a ship launches from (coordinator defaults — flagged). */
export const LAUNCH_POINTS = Object.freeze({
  TOWER: 'tower',
  VENUS_PORT: 'venus-port',
});

/** Where a ship can fly. */
export const SHIP_RANGES = Object.freeze({
  IN_SYSTEM: 'in-system',
  INTERSTELLAR: 'interstellar',
});

/**
 * Every ship in the catalogue. Cost is Mars-2 resources, paid at the
 * Venus port platform. `sections` are the walkable interior sections —
 * each one matches an exterior part (coordinator default, flagged).
 * `lengthM` is the hull length in metres; the Astraeus is HUGE.
 */
export const SHIP_CLASSES = Object.freeze([
  Object.freeze({
    id: 'astraeus',
    className: ASTRAEUS_CLASS_NAME,
    displayName: "Odyssey's End",
    version: 1,
    kind: 'long-range',
    range: SHIP_RANGES.INTERSTELLAR,
    launchPoint: LAUNCH_POINTS.VENUS_PORT,
    lengthM: 340,
    cost: SHIP_COST,
    sections: Object.freeze([
      'bow-dome', 'forward-decks', 'habitat-ring', 'spine',
      'reactor-core', 'engine-ring',
    ]),
    exteriorRef: 'Odyssey\'s End concept image — glass bow dome with orange ring, rotating habitat ring, glowing orange reactor core, engine ring with blue-flame exhaust, long spine, dark hull with visible decks',
  }),
  Object.freeze({
    id: 'ixion-small',
    className: IXION_CLASS_NAME,
    displayName: 'Ixion (small)',
    version: 1,
    kind: 'rotary',
    range: SHIP_RANGES.IN_SYSTEM,
    launchPoint: LAUNCH_POINTS.TOWER,
    lengthM: 36,
    cost: SHIP_COST,
    sections: Object.freeze([
      'cockpit', 'hall-1', 'hall-2', 'hall-3', 'hall-4', 'ring-deck',
    ]),
    exteriorRef: 'Circular rotary-propulsion ship — fixed glass-dome cockpit, four halls to the ring, four propeller pods orbiting clockwise on a magnetic track',
  }),
  Object.freeze({
    id: 'ixion-long',
    className: IXION_CLASS_NAME,
    displayName: 'Ixion (long-distance)',
    version: 1,
    kind: 'rotary',
    range: SHIP_RANGES.INTERSTELLAR,
    launchPoint: LAUNCH_POINTS.VENUS_PORT,
    lengthM: 120,
    cost: SHIP_COST,
    sections: Object.freeze([
      'cockpit', 'hall-1', 'hall-2', 'hall-3', 'hall-4', 'ring-deck',
      'habitat-ring',
    ]),
    exteriorRef: 'Circular rotary-propulsion ship, long-distance version — same rotary class, scaled up for interstellar travel',
  }),
  Object.freeze({
    id: 'placeus',
    className: PLACEUS_CLASS_NAME,
    displayName: 'Placeus',
    version: 1,
    kind: 'seed',
    range: SHIP_RANGES.IN_SYSTEM,
    launchPoint: LAUNCH_POINTS.VENUS_PORT,
    lengthM: 120,
    cost: SHIP_COST,
    sections: Object.freeze([
      'cockpit', 'farm-botany', 'food-court', 'med-bay', 'engine-room',
    ]),
    exteriorRef: 'Seed-shaped ship — pointed nose, rounded rear, cockpit canopy at the nose, rows of round portholes, gold centre disc top and bottom, jets at the rear; black and gold, glass sections showing the three decks',
  }),
]);

/** The ship definition for an id, or null. */
export function shipById(id) {
  if (typeof id !== 'string') return null;
  return SHIP_CLASSES.find((s) => s.id === id) || null;
}

/** The build cost of a ship id, or null for an unknown ship. */
export function shipCost(id) {
  const ship = shipById(id);
  return ship ? ship.cost : null;
}

/** True when every cost line names a Mars-2 material id. */
export function shipCostUsesMarsMaterials(id) {
  const cost = shipCost(id);
  if (!cost) return false;
  return cost.every((c) => MARS_MINE_MATERIAL_IDS.includes(c.id));
}

/** The launch point for a ship id ('tower' or 'venus-port'), or null. */
export function launchPointFor(id) {
  const ship = shipById(id);
  return ship ? ship.launchPoint : null;
}

/** The long-range (interstellar) ships — the ones that leave the hub. */
export function longRangeShips() {
  return SHIP_CLASSES.filter((s) => s.range === SHIP_RANGES.INTERSTELLAR);
}

/** The in-system ship — the solar ship for inside a system (default, flagged). */
export function solarShip() {
  return shipById('ixion-small');
}
