// lib/argon/world.js — ARGON (Merlin, Dec 24 2026): a fresh
// combined 3D world pulling the Argo logic in and stretching it.
// Every city Olympus has built stands on one landmass, blended by
// the lands between them, creatures roaming those lands. Trips are
// SIGNIFICANTLY longer than the old Argo runs so space-pirate
// fights have room to happen — a long crossing meets more than
// one raid wave.
//
// Ships (Merlin): transport ships are BIG ones. The smaller ones
// carry a vehicle gun with UNLIMITED ship ammunition in gun mode.
// Argon is an open-world PvP lobby: anyone can mess around in
// here, shoot other ships, and mess with other players' routes —
// a hit slows a ship and knocks it off its line.
//
// Soul law carries over from Argo: fall and you die, respawn back
// where you were, lose 10 souls; no souls, you owe Olympus,
// negative balance, funny and friendly, Davy Jones line at 99.

import {
  ARGO_CITIES, ARGO_CAUSEWAYS, ARGO_CREATURES, PIRATE_CREWS,
  FIGHT_LAW, FALL_SOUL_COST, DAVY_JONES_DEBT,
  pirateCrewForVoyage, applyFallToSouls, soulDebtLine,
} from '../argo/world.js';

export {
  ARGO_CAUSEWAYS, ARGO_CREATURES, PIRATE_CREWS, FIGHT_LAW,
  FALL_SOUL_COST, DAVY_JONES_DEBT, pirateCrewForVoyage,
  applyFallToSouls, soulDebtLine,
};

// The fresh world is spread three times wider than the Argo
// landmass — that distance is what makes the trips long.
export const ARGON_WORLD_SCALE = 3;
export const ARGON_CITIES = ARGO_CITIES.map((c) => ({
  ...c,
  x: c.x * ARGON_WORLD_SCALE,
  z: c.z * ARGON_WORLD_SCALE,
}));
export const ARGON_LAND_RADIUS = 980 * ARGON_WORLD_SCALE;

export function argonCityByKey(key) {
  return ARGON_CITIES.find((c) => c.key === key) || ARGON_CITIES[0];
}

export function routeDistanceM(fromKey, toKey) {
  const a = argonCityByKey(fromKey);
  const b = argonCityByKey(toKey);
  return Math.hypot(b.x - a.x, b.z - a.z);
}

// --- Ship classes --------------------------------------------------
// Transport: the big ones. Gunship: the smaller ones, with the
// vehicle gun. Numbers derived, Merlin to ratify.
export const SHIP_CLASSES = {
  transport: {
    key: 'transport', name: 'Big Transport', scale: 2.7,
    hull: 900, speedMps: 16, cargo: true, gun: false,
    blurb: 'Big cargo hauler. Long crossings, pirate raids, fight on deck or grapple over.',
  },
  gunship: {
    key: 'gunship', name: 'Gunship', scale: 1,
    hull: 320, speedMps: 46, cargo: false, gun: true,
    blurb: 'Small and quick, vehicle gun aboard, unlimited ship ammunition. Free-sail the lobby and mess with other ships.',
  },
};

// The vehicle gun on the smaller ships. Ammunition never runs
// out — that is the law Merlin set, not a balance number.
export const SHIP_GUN = {
  ammo: 'unlimited',
  cooldownMs: 220,
  damage: 34,
  projectileSpeedMps: 260,
  rangeM: 620,
};

// --- Long trips ----------------------------------------------------
// Old Argo crossings ran a flat ~26 seconds. Argon crossings are
// sailed at real ship speed across the wider world, so a normal
// city-to-city run takes minutes, and the longest crossings run
// past three minutes — room for pirate fights to breathe.
export function voyageSeconds(fromKey, toKey, shipClass = 'transport') {
  const speed = (SHIP_CLASSES[shipClass] || SHIP_CLASSES.transport).speedMps;
  return Math.max(45, Math.round(routeDistanceM(fromKey, toKey) / speed));
}

// Longer trip, more raid waves. Never on the very first voyage.
export function raidWavesForVoyage(voyageNumber, seconds) {
  if (voyageNumber <= 0) return [];
  const count = Math.min(3, Math.max(1, Math.round(seconds / 55)));
  if (count === 1) return [0.5];
  if (count === 2) return [0.32, 0.68];
  return [0.24, 0.5, 0.76];
}

// Cargo pay grows with the crossing so a long haul (and a soul
// debt) is always worth sailing. Derived, Merlin to ratify.
export function cargoSoulPay(fromKey, toKey) {
  return Math.max(5, Math.round(routeDistanceM(fromKey, toKey) / 300));
}

export function applyArgonCargoPay(balance, fromKey, toKey, multiplier = 1) {
  const before = Math.floor(Number(balance) || 0);
  const paid = cargoSoulPay(fromKey, toKey) * Math.max(1, Math.floor(multiplier) || 1);
  const after = before + paid;
  return { before, after, paid, owedToOlympus: Math.max(0, -after) };
}

// --- PvP / messing with routes -------------------------------------
// One open lobby for everyone. A gun hit does three things: hull
// damage, a speed penalty while the crew sorts themselves out,
// and a knock off the route line. That is how you mess with
// another player's crossing without sinking them outright.
export const ARGON_LOBBY_CHANNEL = 'argon-open-world';
export const ROUTE_HIT_LAW = {
  hullDamage: SHIP_GUN.damage,
  speedFactor: 0.45,
  slowSeconds: 8,
  driftM: 55,
};

export function applyRouteHit(ship) {
  const hull = Math.max(0, (Number(ship.hull) || 0) - ROUTE_HIT_LAW.hullDamage);
  return {
    hull,
    sunk: hull <= 0,
    speedFactor: ROUTE_HIT_LAW.speedFactor,
    slowSeconds: ROUTE_HIT_LAW.slowSeconds,
    driftM: ROUTE_HIT_LAW.driftM,
  };
}

// NPC traffic keeps the lanes alive when the lobby is quiet:
// haulers running city to city that anyone can shoot at, slow
// down, and knock off line. They respawn and run again.
export const NPC_TRAFFIC = [
  { name: 'Hauler Brine', from: 'new-york', to: 'london', accent: '#7dd3fc' },
  { name: 'Hauler Petal', from: 'paris', to: 'mega-city', accent: '#fda4af' },
  { name: 'Hauler Frost', from: 'moscow', to: 'truman', accent: '#f87171' },
  { name: 'Hauler Dune', from: 'babel', to: 'hawkins', accent: '#f59e0b' },
  { name: 'Hauler Mist', from: 'london', to: 'atlantis', accent: '#fbbf24' },
  { name: 'Hauler Neon', from: 'mega-city', to: 'new-york', accent: '#22d3ee' },
];
export const NPC_HULL = 260;
