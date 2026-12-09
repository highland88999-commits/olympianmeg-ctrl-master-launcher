// lib/ships/speed.js
// LONG-RANGE SHIP SPEED — Merlin Dec 9, 2026: "long range ships
// should move at triple the speed as the solar sail when outside the
// boundary of any solar system."
//
// WHAT THE SOLAR SAIL IS: the hub glider. The glider IS a solar sail
// — "Mounted solar-sail glider flight kinematics" (lib/
// hub-glider-flight.js), and the sail mesh is "the reflective star
// of the show" (lib/hub-glider/meshes.js). Its full-throttle cruise
// is GLIDER_TUNING.maxSpeed = 110 hub units/s. That is the baseline
// this law triples. It is NOT the "solar ship" — that is a different
// thing, the in-system ship (Ixion-small, catalog.js solarShip()).
// The sail itself is untouched by this law: the glider still flies
// at 110, inside and outside every boundary.
//
// WHICH SHIPS ARE LONG-RANGE: Astraeus + Ixion-long — the ships
// whose range is INTERSTELLAR (catalog.js longRangeShips()), "the
// ones that leave the hub". Ixion-small + Placeus are in-system and
// this law does not set their speed.
//
// THE SPEEDS (hub units/s): a long-range ship runs at 3 x 110 = 330
// outside the boundary of every solar system, and at the normal
// speed — the sail's 110, the hub's standard travel speed, same as
// the free-fly — inside any system's boundary. Inside means inside
// the hub boundary (radius 1500) or inside any registered user
// system's boundary; outside means outside them ALL (interstellar
// space, isOutsideEverySystemBoundary in lib/solar/systems.js).
//
// CONSUMER: no ship flight exists in the hub today — ships are
// docked at the Venus Port, boarding is the interior pocket, fast
// travel is instant — so nothing calls this yet. The suite Round 3
// travel sequence (the flight from the hub to a system's edge, plan
// §9) is the consumer: it flies the long-range ship at the speed
// this law returns. This module is the contract that round calls.
//
// Pure, node-safe: no DOM, no React, no THREE. Tests drive it
// directly (tests/ship-speed.test.mjs).

import { GLIDER_TUNING } from '../hub-glider-flight.js';
import { SHIP_RANGES, shipById } from './catalog.js';
import { isOutsideEverySystemBoundary } from '../solar/systems.js';

/** The solar sail's full-throttle cruise speed (hub units/s) — the baseline. */
export const SOLAR_SAIL_SPEED = GLIDER_TUNING.maxSpeed; // 110

/** Long-range speed multiplier outside every system's boundary (Merlin Dec 9, 2026). */
export const LONG_RANGE_OUTSIDE_MULTIPLIER = 3;

/** A long-range ship's speed outside every boundary: triple the sail (hub units/s). */
export const LONG_RANGE_OUTSIDE_SPEED = SOLAR_SAIL_SPEED * LONG_RANGE_OUTSIDE_MULTIPLIER; // 330

/** True when a ship id is a long-range (interstellar) ship — Astraeus or Ixion-long. */
export function isLongRangeShip(shipId) {
  const ship = shipById(shipId);
  return !!ship && ship.range === SHIP_RANGES.INTERSTELLAR;
}

/**
 * Cruise speed for a ship at a position, given the system registry
 * (hub units/s). `systems` may be the store ({ systems: [...] }) or
 * a plain list; null/undefined means "the hub only" (the current
 * case — no user systems exist yet). Long-range ships: triple the
 * sail outside every boundary, the sail's speed inside any boundary.
 * Any other ship: null — this law does not set its speed (in-system
 * ships never travel between systems). Unknown ship id: null.
 */
export function shipCruiseSpeed(shipId, position, systems) {
  if (!isLongRangeShip(shipId)) return null;
  return isOutsideEverySystemBoundary(position, systems)
    ? LONG_RANGE_OUTSIDE_SPEED
    : SOLAR_SAIL_SPEED;
}
