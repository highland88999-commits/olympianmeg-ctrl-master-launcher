// lib/blade-runner/compass-targets.js — Blade Runner compass targets
// (Merlin, Dec 6, 2026 — compass addition to the camera+light round).
//
// Mars 2's compass strip, adapted to Blade Runner (the Earth 2
// adaptation is the template: lib/earth2/compass-targets.js). The
// compass points to the three cities — their centres are the
// targets, so the strip always reads where the cities are relative
// to the heading. Pure, node-safe: the scene and the tests share
// these numbers.

import { CITIES } from './world.js';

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

/** The three city targets: id, kind (city key), label, name, x, z. */
export function bladeRunnerCompassTargets() {
  return CITIES.map((c) => ({
    id: `city-${c.key}`,
    kind: c.key,
    label: c.fullName,
    name: BR_COMPASS_MARKER_NAMES[c.key] || c.name.toUpperCase(),
    x: c.cx,
    z: c.cz,
  }));
}
