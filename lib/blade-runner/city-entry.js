// lib/blade-runner/city-entry.js
// City entry points (entry/loading brief decision 1: the city selection
// scene grants entry). Each city is entered at its plaza, facing west
// toward its megastructure. The Teal City entry IS the existing SPAWN —
// centre + 305 m east, yaw PI/2 — and the same geometry generalizes to
// Gold and Orange, so all three entries are one rule, not three
// hand-picked spots. Pure, node-safe.
import { CITIES, SPAWN } from './world.js';

export const BR_CITY_KEYS = ['teal-city', 'gold-city', 'orange-city'];

// East offset of every city entry from its centre (m). SPAWN is
// Teal's centre (-650, 420) + 305 east; the rule reproduces it exactly.
export const CITY_ENTRY_EAST_M = 305;
export const CITY_ENTRY_YAW = Math.PI / 2; // face west, toward the megastructure

// { x, z, yaw } for a city key, or null for an unknown key.
export function cityEntryPoint(cityKey) {
  const city = CITIES.find((c) => c.key === cityKey);
  if (!city) return null;
  if (cityKey === 'teal-city') return { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw };
  return { x: city.cx + CITY_ENTRY_EAST_M, z: city.cz, yaw: CITY_ENTRY_YAW };
}

// The city whose centre is nearest to (x, z) — the city the walker is
// standing in, for the saved state. Null when the world has no cities.
export function cityAt(x, z) {
  if (!CITIES.length) return null;
  let best = null;
  let bestD = Infinity;
  for (const city of CITIES) {
    const d = Math.hypot(x - city.cx, z - city.cz);
    if (d < bestD) {
      best = city.key;
      bestD = d;
    }
  }
  return best;
}
