// lib/world/ecosystem-vehicles.js — EVERY street vehicle in the
// Olympus ecosystem, one catalog (Merlin Dec 21 2026: "Replace the
// cars in New York City and Paris with all vehicles we have in our
// ecosystem"). NYC + Paris traffic, parked rows and the spawn list
// all draw from this roster: the Earth 1 GLB fleet (19), the
// Star Wars landspeeder, the lightcycle, and the city machines
// (yellow/green taxis, Paris taxi, bus, truck, scooter). Ships,
// ferries, boats, trains and the Métro stay in their own realms —
// they are not street cars. Pure data + weighted pick; scenes
// render traffic as wrapped/coloured bodies and the DRIVEN vehicle
// as its actual GLB (lib/world/ecosystem-vehicle-model.js).
import { VEHICLES as EARTH_VEHICLES } from '../earth/vehicles.js';

const COLOURS = {
  'wedge-supercar': 0xd8d8dc, 'blue-sports-car': 0x2456c8,
  'sports-car': 0xc82828, 'street-racer': 0x282828,
  'luxury-gt-1': 0x30343c, 'luxury-gt-2': 0x6a1e2e,
  'luxury-car': 0xe8e4da, 'teardrop-coupe': 0x2e7d6a,
  'muscle-car': 0x1e1e24, 'lifted-pickup': 0x8a4a1e,
  'pickup-hd': 0x3a4a5a, 'cruiser-bike': 0x24242c,
  'sport-bike': 0xc82828, rover: 0xd8d0c0, 'tatooine-rover': 0xc8a878,
  hauler: 0x5a6068, skiff: 0xb8c4cc, 'long-haul-rover': 0x7a6a4a,
  'ghost-throttle': 0x101014,
};
function dimsFor(v) {
  if (v.id.includes('bike') || v.id === 'ghost-throttle')
    return { w: 0.7, h: 1.15 };
  if (v.id.includes('pickup')) return { w: 2.1, h: 1.85 };
  if (v.id === 'hauler') return { w: 2.5, h: 2.6 };
  if (v.id.includes('rover')) return { w: 2.2, h: 1.8 };
  if (v.id === 'skiff') return { w: 2.0, h: 1.0 };
  return { w: 1.9, h: 1.1 };
}

const earthFleet = EARTH_VEHICLES.map((v) => ({
  id: v.id, label: v.name.toUpperCase(), name: v.name,
  len: v.lengthM, ...dimsFor(v),
  // City top speed from the craft's own tuning, scaled to street
  // metres/second (Aventador fastest, rovers slowest).
  topSpeed: Math.max(18, Math.min(42, v.tuning.maxSpeed * 0.22)),
  cruise: Math.max(7, Math.min(11.5, v.tuning.maxSpeed * 0.055)),
  colour: COLOURS[v.id] ?? 0x8a929c,
  glbUrl: v.glbUrl, noseReversed: !!v.noseReversed,
  hoverM: v.hoverM || 0, kind: 'earth',
}));

const cityFleet = [
  { id: 'taxi-yellow', label: 'TAXI', name: 'Yellow Taxi', len: 4.6, w: 1.9, h: 1.05, topSpeed: 34, cruise: 11, colour: 0xf5b81e, sign: true, kind: 'city' },
  { id: 'taxi-green', label: 'TAXI G', name: 'Green Boro Taxi', len: 4.6, w: 1.9, h: 1.05, topSpeed: 34, cruise: 11, colour: 0x7ac43a, sign: true, kind: 'city' },
  { id: 'taxi', label: 'TAXI PARIS', name: 'Paris Taxi', len: 4.6, w: 1.9, h: 1.5, topSpeed: 34, cruise: 9.5, colour: 0xf0ece2, sign: true, kind: 'city' },
  { id: 'bus', label: 'BUS', name: 'City Bus', len: 11, w: 2.5, h: 2.9, topSpeed: 24, cruise: 8.5, colour: 0xe8ecf0, kind: 'city' },
  { id: 'truck', label: 'TRUCK', name: 'Delivery Truck', len: 8, w: 2.4, h: 2.9, topSpeed: 26, cruise: 9, colour: 0xdcd8d0, kind: 'city' },
  { id: 'scooter', label: 'SCOOTER', name: 'Scooter', len: 1.9, w: 0.7, h: 1.25, topSpeed: 26, cruise: 11, colour: 0x2e7d6a, kind: 'city' },
  { id: 'lightcycle', label: 'LIGHTCYCLE', name: 'Lightcycle', len: 2.6, w: 0.6, h: 1.1, topSpeed: 44, cruise: 12, colour: 0x101820, glow: 0x35c8e8, kind: 'tron' },
  { id: 'landspeeder', label: 'LANDSPEEDER', name: 'Landspeeder', len: 3.4, w: 1.8, h: 0.9, topSpeed: 36, cruise: 10, colour: 0xc8a878, glbUrl: '/models/star-wars/landspeeder.glb', hoverM: 0.5, kind: 'star-wars' },
];

export const ECOSYSTEM_VEHICLES = Object.freeze([...cityFleet, ...earthFleet]);
const BY_ID = new Map(ECOSYSTEM_VEHICLES.map((v) => [v.id, v]));
export function ecosystemVehicle(id) {
  return BY_ID.get(id) || ECOSYSTEM_VEHICLES[0];
}
export function isEcosystemVehicle(id) { return BY_ID.has(id); }

// Traffic weights per city. City machines stay common (a street
// still reads as NYC/Paris), every ecosystem vehicle runs.
// Manhattan keeps its law: yellow taxis, NO green boro taxis.
export function vehicleWeight(spec, city, manhattan = false) {
  if (city === 'nyc') {
    if (spec.id === 'taxi-yellow') return manhattan ? 0.30 : 0.04;
    if (spec.id === 'taxi-green') return manhattan ? 0 : 0.16;
    if (spec.id === 'taxi') return 0.02;
    if (spec.id === 'bus') return 0.07;
    if (spec.id === 'truck') return 0.08;
    if (spec.id === 'scooter') return 0.03;
  } else {
    if (spec.id === 'taxi') return 0.16;
    if (spec.id === 'scooter') return 0.15;
    if (spec.id === 'bus') return 0.08;
    if (spec.id === 'truck') return 0.05;
    if (spec.id === 'taxi-yellow' || spec.id === 'taxi-green') return 0.015;
  }
  if (spec.id === 'lightcycle') return 0.03;
  if (spec.id === 'landspeeder') return 0.015;
  return 0.02; // each Earth fleet vehicle
}

export function pickEcosystemVehicle(rand, city, manhattan = false) {
  let total = 0;
  for (const v of ECOSYSTEM_VEHICLES) total += vehicleWeight(v, city, manhattan);
  let roll = rand() * total;
  for (const v of ECOSYSTEM_VEHICLES) {
    roll -= vehicleWeight(v, city, manhattan);
    if (roll <= 0) return v;
  }
  return ECOSYSTEM_VEHICLES[0];
}

/** Parked-row pick: curb spacing fits len <= 6 m machines. */
export function pickParkedVehicle(rand, city, manhattan = false) {
  for (let i = 0; i < 8; i++) {
    const spec = pickEcosystemVehicle(rand, city, manhattan);
    if (spec.len <= 6) return spec;
  }
  return ecosystemVehicle(city === 'paris' ? 'taxi' : 'taxi-yellow');
}
