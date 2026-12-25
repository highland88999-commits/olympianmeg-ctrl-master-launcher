// lib/argo/world.js — ARGO as one combined 3D world (Merlin,
// Dec 24 2026): no map tiling. Every city Olympus has built is
// placed on one continuous landmass, the lands between them blend
// city into city, creatures roam those lands, and the Argo carries
// cargo between cities while space-pirate crews made of roster
// characters try to raid it.
//
// Soul law (Merlin): fall and you die, respawn back where you
// were, and lose 10 souls from your wallet/backpack. No souls?
// You owe Olympus — negative balances enter the ecosystem in a
// non-costing, funny, friendly way, Jack Sparrow owing Davy Jones
// 99 souls in place of his own.

export const FALL_SOUL_COST = 10;
// Derived, Merlin to ratify: a delivered cargo pays souls back so
// a debt can always be sailed off.
export const CARGO_SOUL_PAY = 5;
export const DAVY_JONES_DEBT = 99;

// Every built city, placed on the one landmass. x/z in metres on
// the shared ground; `wrap` is the city's own facade graphic,
// copied as it is; `landmark` names the silhouette raised there.
export const ARGO_CITIES = [
  { key: 'new-york', name: 'New York', route: '/new-york-city', x: -520, z: -380, biome: 'harbour', landmark: 'liberty', wrap: '/textures/nyc/nyc-brownstone-stoop.jpg', accent: '#7dd3fc' },
  { key: 'paris', name: 'Paris', route: '/paris', x: -140, z: -560, biome: 'meadow', landmark: 'eiffel', wrap: '/textures/paris/haussmann-facade.jpg', accent: '#fda4af' },
  { key: 'london', name: 'London', route: '/london', x: 300, z: -520, biome: 'mist', landmark: 'big-ben', wrap: '/textures/nyc/nyc-flatiron-limestone.jpg', accent: '#fbbf24' },
  { key: 'moscow', name: 'Moscow', route: '/moscow', x: 620, z: -260, biome: 'snow', landmark: 'kremlin', wrap: '/textures/nyc/nyc-un-glass-slab.jpg', accent: '#f87171' },
  { key: 'babel', name: 'Babel', route: '/babel', x: 560, z: 220, biome: 'desert', landmark: 'babel-tower', wrap: '/textures/nyc/nyc-brooklyn-limestone-row.jpg', accent: '#f59e0b' },
  { key: 'mega-city', name: 'Mega City', route: '/mega-city', x: 180, z: 520, biome: 'neon', landmark: 'mega-towers', wrap: '/textures/nyc/nyc-432-park-facade.jpg', accent: '#22d3ee' },
  { key: 'truman', name: 'Truman', route: '/truman', x: -300, z: 500, biome: 'pastel', landmark: 'truman-dome', wrap: '/textures/worlds-cities-places/truman-panel.jpg', accent: '#a7f3d0' },
  { key: 'hawkins', name: 'Hawkins', route: '/hawkins', x: -640, z: 140, biome: 'pine-dark', landmark: 'hawkins-sign', wrap: '/textures/worlds-seasonal-play/hawkins-letter.jpg', accent: '#ef4444' },
  { key: 'atlantis', name: 'Atlantis', route: '/atlantis', x: 40, z: 40, biome: 'lagoon', landmark: 'aegis-dome', wrap: '/textures/ocean/ocean.jpg', accent: '#2dd4bf' },
];

export function cityByKey(key) {
  return ARGO_CITIES.find((c) => c.key === key) || ARGO_CITIES[0];
}

// Causeways blend neighbour into neighbour — the lands between
// cities are shared ground, never a loading screen or a tile seam.
export const ARGO_CAUSEWAYS = [
  ['new-york', 'paris'], ['paris', 'london'], ['london', 'moscow'],
  ['moscow', 'babel'], ['babel', 'mega-city'], ['mega-city', 'truman'],
  ['truman', 'hawkins'], ['hawkins', 'new-york'],
  ['atlantis', 'paris'], ['atlantis', 'mega-city'],
  ['atlantis', 'hawkins'], ['atlantis', 'babel'],
];

// Creatures roaming the blended lands between cities.
export const ARGO_CREATURES = [
  { key: 'raptor', name: 'Swift Raptor', count: 14, speed: 7, scale: 1 },
  { key: 'demogorgon', name: 'Demogorgon', count: 8, speed: 4, scale: 1.4 },
  { key: 'xenomorph', name: 'Xenomorph', count: 8, speed: 6, scale: 1.2 },
  { key: 't-rex', name: 'T-Rex', count: 3, speed: 3.5, scale: 3.2 },
  { key: 'slimer', name: 'Slimer', count: 10, speed: 5, scale: 0.9 },
];

// Space-pirate crews are made of roster characters. Captain first.
export const PIRATE_CREWS = [
  { ship: 'The Black Comet', captain: 'q034-deadpool', crew: ['q035-wolverine', 'q052-bounty-hunter', 'q001-freddy-krueger'] },
  { ship: 'Void Reaver', captain: 'q013-darth-vader', crew: ['q017-t-800-terminator', 'q012-predator', 'q053-cybernetic-soldier'] },
  { ship: 'The Kraken Star', captain: 'q047-vecna', crew: ['q048-demogorgon', 'q005-pennywise', 'q008-pinhead'] },
  { ship: 'Gilded Menace', captain: 'q036-thanos', crew: ['q038-cloud-strife', 'q039-sephiroth', 'q054-cyberpunk-operative'] },
];

export function pirateCrewForVoyage(voyageNumber) {
  const n = Math.abs(Math.floor(voyageNumber) || 0);
  return PIRATE_CREWS[n % PIRATE_CREWS.length];
}

// A raid meets most voyages, never the very first leg out of a
// brand-new harbour run — derived pacing, Merlin to ratify.
export function raidOnVoyage(voyageNumber, roll) {
  if (voyageNumber <= 0) return false;
  return roll < 0.8;
}

// --- Soul debt law -------------------------------------------------
// Balance may go negative. Negative means: you owe Olympus souls.
// It costs nothing real, ever — it is a funny, friendly ledger.
export function applyFallToSouls(balance) {
  const before = Math.floor(Number(balance) || 0);
  const after = before - FALL_SOUL_COST;
  return {
    before,
    after,
    lost: FALL_SOUL_COST,
    owedToOlympus: Math.max(0, -after),
    wentIntoDebt: before >= 0 && after < 0,
  };
}

export function applyCargoPayToSouls(balance) {
  const before = Math.floor(Number(balance) || 0);
  const after = before + CARGO_SOUL_PAY;
  return { before, after, paid: CARGO_SOUL_PAY, owedToOlympus: Math.max(0, -after) };
}

export function soulDebtLine(balance) {
  const b = Math.floor(Number(balance) || 0);
  if (b >= 0) return `${b} soul${b === 1 ? '' : 's'} in your pack`;
  const owed = -b;
  if (owed >= DAVY_JONES_DEBT) {
    return `You owe Olympus ${owed} souls — Davy Jones is taking notes.`;
  }
  return `You owe Olympus ${owed} soul${owed === 1 ? '' : 's'} — sail it off, no rush.`;
}

// Fight law: fighting on your own deck is safer; grappling over
// to theirs risks the fall but doubles the cargo pay.
export const FIGHT_LAW = {
  ownDeck: { fallChancePerHit: 0.04, payMultiplier: 1 },
  theirDeck: { fallChancePerHit: 0.12, payMultiplier: 2 },
  pirateHealth: 60,
  playerHealth: 100,
  playerHit: 14,
  pirateHit: 9,
};
