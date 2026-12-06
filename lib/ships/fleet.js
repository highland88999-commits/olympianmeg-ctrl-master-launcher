// lib/ships/fleet.js
// FLEET — the ships a user owns (Blade Runner / spacecraft push,
// Merlin Dec 6, 2026).
//
// Device-local first, like Mars 2 mining: the fleet lives in
// localStorage on this device. Building a ship spends Mars-2
// resources from the backpack (the wallet is the truth — see
// components/ships/VenusPort.jsx). No SQL, no API routes. Pure
// except for the localStorage read/write, which are guarded.

import { shipById, shipCost } from './catalog.js';
import { walletHas, walletSpend } from '../mars2/build-mode.js';

/** localStorage key for the fleet (device-local). */
export const FLEET_STORAGE_KEY = 'ships:fleet:v1';

/** An empty fleet. */
export function emptyFleet() {
  return { v: 1, ships: [] };
}

/** True when the fleet shape is a fleet (defensive, for old saves). */
export function isFleetShape(raw) {
  return !!raw && typeof raw === 'object' && Array.isArray(raw.ships);
}

/** Clean a raw save into a fleet; unknown ship ids are dropped. */
export function sanitizeFleet(raw) {
  const ships = isFleetShape(raw) ? raw.ships : [];
  const clean = [];
  for (const entry of ships) {
    if (!entry || typeof entry !== 'object') continue;
    if (!shipById(entry.shipId)) continue;
    clean.push({
      shipId: entry.shipId,
      builtAtMs: Number.isFinite(entry.builtAtMs) ? entry.builtAtMs : Date.now(),
      builtAt: entry.builtAt || 'venus-port',
    });
  }
  return { v: 1, ships: clean };
}

/** Load the fleet from localStorage; empty when absent or broken. */
export function loadFleet() {
  try {
    if (typeof localStorage === 'undefined') return emptyFleet();
    const raw = localStorage.getItem(FLEET_STORAGE_KEY);
    if (!raw) return emptyFleet();
    return sanitizeFleet(JSON.parse(raw));
  } catch {
    return emptyFleet();
  }
}

/** Save the fleet to localStorage; silent when storage is unavailable. */
export function saveFleet(fleet) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FLEET_STORAGE_KEY, JSON.stringify(sanitizeFleet(fleet)));
  } catch {
    // storage unavailable — the fleet just won't persist on-device
  }
}

/** True when the fleet owns a ship of this class. */
export function ownsShip(fleet, shipId) {
  return (fleet && Array.isArray(fleet.ships) && fleet.ships.some((s) => s.shipId === shipId)) || false;
}

/** True when the fleet owns ANY ship (the first half of the hub gate). */
export function ownsAnyShip(fleet) {
  return !!(fleet && Array.isArray(fleet.ships) && fleet.ships.length > 0);
}

/**
 * Build a ship: spends its Mars-2 resource cost from the wallet
 * and adds it to the fleet. One of each class — building a second
 * of the same class is refused (buy the other versions instead).
 * Returns { fleet, wallet } on success, or { error } on failure.
 */
export function buildShip(fleet, wallet, shipId, nowMs = Date.now()) {
  const ship = shipById(shipId);
  if (!ship) return { error: 'unknown-ship' };
  const clean = sanitizeFleet(fleet);
  if (ownsShip(clean, shipId)) return { error: 'already-owned' };
  const cost = shipCost(shipId);
  if (!walletHas(wallet, cost)) return { error: 'not-enough-materials' };
  const nextWallet = walletSpend(wallet, cost);
  if (!nextWallet) return { error: 'not-enough-materials' };
  const nextFleet = {
    v: 1,
    ships: [...clean.ships, { shipId, builtAtMs: nowMs, builtAt: ship.launchPoint }],
  };
  return { fleet: nextFleet, wallet: nextWallet };
}
