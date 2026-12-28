// lib/blade-runner/compass-targets.js — Blade Runner compass targets
// (Merlin, Dec 6, 2026 — compass addition to the camera+light round).
//
// Mars 2's compass strip, adapted to Blade Runner (the Earth 2
// adaptation is the template: lib/earth2/compass-targets.js). The
// compass points to the three cities — their centres are the
// targets, so the strip always reads where the cities are relative
// to the heading — AND (Dec 7, 2026 — roofs round, Merlin: "put
// building markers on the compass for the big 3") to the three big
// buildings: Tyrell HQ, the Bradbury and Wallace Tower (the two
// walkable interiors + the tallest tower, 143 m — the coordinator's
// reading, Merlin can correct it). Building markers are a different
// SHAPE from the city diamonds (round pins, not diamonds) and carry
// the building name, so the two never read as each other. Pure,
// node-safe: the scene and the tests share these numbers.

import { CITIES, cityByKey, makeCityBuildings } from './world.js';
import { umbrellaSites } from './zombies.js';

/** Umbrella red — the same red the building wears, every city. */
export const BR_UMBRELLA_MARKER_COLOR = '#ff2a1e';

/** Marker colours, one per city temperature — colour is the map. */
export const BR_COMPASS_MARKER_COLORS = {
  'teal-city': '#00e5ff',
  'gold-city': '#d4af37',
  'orange-city': '#ff7a1a',
};

/** Short pin labels under the markers. */
export const BR_COMPASS_MARKER_NAMES = {
  'teal-city': 'TEAL',
  'gold-city': 'GOLD',
  'orange-city': 'ORANGE',
};

/** The big 3 buildings (Dec 7, 2026): id, name, label, city, x, z.
 *  Tyrell HQ = the near pyramid (interiors.js TYRELL_PYRAMID);
 *  the Bradbury = teal-city-b100, Teal City's tallest (143 m);
 *  Wallace Tower = the Gold City centre slab (650, 420). */
export function bladeRunnerBuildingTargets() {
  const teal = cityByKey('teal-city');
  const bradbury = makeCityBuildings(teal).find((b) => b.id === 'teal-city-b100');
  const gold = cityByKey('gold-city');
  return [
    {
      id: 'building-tyrell-hq',
      kind: 'building',
      label: 'Tyrell HQ',
      name: 'TYRELL',
      city: 'teal-city',
      x: -580,
      z: 380,
    },
    {
      id: 'building-bradbury',
      kind: 'building',
      label: 'the Bradbury',
      name: 'BRADBURY',
      city: 'teal-city',
      x: bradbury ? bradbury.x : -582.13,
      z: bradbury ? bradbury.z : 452.43,
    },
    {
      id: 'building-wallace-tower',
      kind: 'building',
      label: 'Wallace Tower',
      name: 'WALLACE',
      city: 'gold-city',
      x: gold.cx,
      z: gold.cz,
    },
  ];
}

/** Umbrella Corp in EVERY city (Merlin, Dec 28 2026: findable in
 *  every city/district): one red marker per Umbrella site, at the
 *  building itself, so the compass always points to it. */
export function bladeRunnerUmbrellaTargets() {
  return umbrellaSites().map((s) => ({
    id: `umbrella-${s.city}`,
    kind: 'umbrella',
    label: `Umbrella Corp — ${s.cityName}`,
    name: 'UMBRELLA',
    city: s.city,
    x: s.x,
    z: s.z,
  }));
}

/** The three city targets + the three building targets + Umbrella
 *  in every city: id, kind (city key, 'building' or 'umbrella'),
 *  label, name, x, z. Cities first, so the city diamonds keep
 *  their order; Umbrella last (highest deconfliction priority). */
export function bladeRunnerCompassTargets() {
  const cities = CITIES.map((c) => ({
    id: `city-${c.key}`,
    kind: c.key,
    label: c.fullName,
    name: BR_COMPASS_MARKER_NAMES[c.key] || c.name.toUpperCase(),
    x: c.cx,
    z: c.cz,
  }));
  return [...cities, ...bladeRunnerBuildingTargets(), ...bladeRunnerUmbrellaTargets()];
}

/** The colour a marker wears on the strip: a city's own colour; a
 *  building wears its city's colour. */
export function brCompassMarkerColor(target) {
  if (!target) return '#00e5ff';
  if (target.kind === 'umbrella') return BR_UMBRELLA_MARKER_COLOR;
  if (target.kind === 'building') return BR_COMPASS_MARKER_COLORS[target.city] || '#00e5ff';
  return BR_COMPASS_MARKER_COLORS[target.kind] || '#00e5ff';
}

/** The shape a marker wears on the strip: cities are diamonds,
 *  buildings are round pins — never the same shape. */
export function brCompassMarkerShape(target) {
  if (target && target.kind === 'umbrella') return 'umbrella';
  return target && target.kind === 'building' ? 'circle' : 'diamond';
}
