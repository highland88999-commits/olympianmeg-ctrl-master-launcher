// lib/hub/solar-orb-menu.js
// HUB SOLAR ORB MENU (Merlin, Dec 15, 2026): the hub orb that
// brings users to solar system creation. Tap the orb and the
// options appear: Create Solar System (the orb's original job,
// top/primary), Mars 2 for ship-resource mining, Jupiter 1 for
// helium mining, Go to Ship. Go to Ship with more than one
// ship opens an invisibly-collapsed submenu of their ships so
// they choose which one spawns them outside (cockpit boarding,
// the existing airlock flow). Pure, node-safe: no DOM, no
// React — SolarSuite renders, this decides.

import { shipById, SHIP_COST } from '../ships/catalog.js';

/** House event: hub menu asks HomeScene to board a ship. */
export const GO_TO_SHIP_EVENT = 'olympus:hub-go-to-ship';

/** The four options, top (primary) to bottom. */
export const SOLAR_ORB_OPTIONS = Object.freeze([
  Object.freeze({
    id: 'create', glyph: '✦', label: 'Create Solar System',
    sub: 'Birth your own star system',
  }),
  Object.freeze({
    id: 'mars-2', glyph: '♂', label: 'Mars 2',
    sub: 'Mine ship resources', route: '/mars-2',
  }),
  Object.freeze({
    id: 'jupiter-1', glyph: '♃', label: 'Jupiter 1',
    sub: 'Mine helium', route: '/jupiter-1',
  }),
  Object.freeze({
    id: 'ship', glyph: '⚓', label: 'Go to Ship',
    sub: 'Spawn outside your ship',
  }),
]);

/** Option by id, or null. */
export function solarOrbOption(id) {
  return SOLAR_ORB_OPTIONS.find((o) => o.id === id) || null;
}

/**
 * Owned ships as menu entries, in fleet order, unknown ids
 * dropped, duplicates collapsed (one of each class is canon).
 */
export function shipMenuEntries(fleet) {
  const ships = fleet && Array.isArray(fleet.ships) ? fleet.ships : [];
  const seen = new Set();
  const entries = [];
  for (const entry of ships) {
    const ship = entry && shipById(entry.shipId);
    if (!ship || seen.has(ship.id)) continue;
    seen.add(ship.id);
    entries.push({
      shipId: ship.id,
      label: ship.displayName,
      sub: `${ship.className} class`,
    });
  }
  return entries;
}

/**
 * What tapping Go to Ship does:
 *  - signed out -> 'sign-in' (honest state, no fake ship)
 *  - no ships   -> 'no-ship' (build path + canon cost)
 *  - one ship   -> 'board' that ship directly
 *  - many       -> 'submenu' (invisibly collapsed until now)
 */
export function goToShipAction({ signedIn, fleet } = {}) {
  if (!signedIn) return { kind: 'sign-in', entries: [] };
  const entries = shipMenuEntries(fleet);
  if (entries.length === 0) return { kind: 'no-ship', entries };
  if (entries.length === 1) return { kind: 'board', entries, shipId: entries[0].shipId };
  return { kind: 'submenu', entries };
}

/** Canon ship cost as one honest line (existing prices only). */
export function shipCostLine() {
  const names = {
    'iron-ore': 'iron', silicon: 'silicon',
    'titanium-ore': 'titanium', 'water-ice': 'water-ice',
  };
  return SHIP_COST.map((c) => `${c.qty} ${names[c.id] || c.id}`).join(' · ');
}

/**
 * Create option sub-line: gate state honestly, from
 * canLeaveHub's shape. Signed out reads sign-in first.
 */
export function createGateLine({ signedIn, gate } = {}) {
  if (!signedIn) return 'Sign in to create';
  if (!gate) return 'Birth your own star system';
  if (gate.ok) return 'Ready — ship and helium set';
  if (gate.missingShip && gate.missingHelium > 0) {
    return `Needs a ship + ${gate.missingHelium} helium`;
  }
  if (gate.missingShip) return 'Needs a built ship';
  return `Helium ${gate.helium} of ${gate.needed} — Jupiter 1`;
}
