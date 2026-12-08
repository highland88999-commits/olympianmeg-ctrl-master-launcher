// lib/ships/seed.js
// PLACEUS — the seed ship, procedural CGI spec (ships foundation,
// Merlin Dec 7, 2026).
//
// The seed-shaped ship, designed on a paper plate next to a pizza
// ("in a place, in a plate, next to pizza"): a pointed oval, like a
// leaf or a seed. Pointed nose, rounded rear. The cockpit sits at
// the pointed nose. Rows of round portholes run along both sides.
// Three decks, top to bottom: Farm & Botany, Food Court, Med Bay.
// Jets at the rear. Black and gold, glass sections showing the
// decks. A round gold disc at the dead centre of the hull (the
// pepperoni), flush with the hull, in the Olympus gold — one disc,
// top and bottom.
//
// This module is the pure spec: part list with geometry, size and
// material — no THREE, no DOM, node-safe. components/ships/
// PlaceusShip.jsx renders it. Ship forward is -X (bow at -X,
// engines at +X). All lengths in metres; the ship is 120 m long,
// 24 m beam. Deck height is 4 m (the Blade Runner floor height):
// 3 decks x 4 m = 12 m + engine room 4 m = 16 m of deck stack
// inside a 24 m hull diameter — a sleek leaf, 5:1 length:beam.
//
// The hull encloses all three decks; each exterior part maps to
// the interior section it serves (by location / function). The
// full deck-by-deck interior is the design-first brief (see
// ~/workspace/ships-foundation/surface-assignments.md) — interiors
// construction is the next stage, not this round.

/** Hull length in metres (matches the catalogue entry). */
export const SEED_LENGTH_M = 120;

/** Hull beam (max width) in metres — the mid-hull diameter. */
export const SEED_BEAM_M = 24;

/** Deck height in metres (the Blade Runner floor height). */
export const SEED_DECK_HEIGHT_M = 4;

/** Number of decks (Farm & Botany, Food Court, Med Bay). */
export const SEED_DECK_COUNT = 3;

/** Jet exhaust glow colour — warm, not blue (blue is the long-range ship's flame). */
export const SEED_JET_GLOW_COLOR = '#ff9a3c';

/** The gold centre disc colour — Olympus gold. */
export const SEED_GOLD_COLOR = '#c9a227';

/**
 * The exterior parts, bow to stern. Each part names its geometry
 * (a three.js primitive the renderer maps to a mesh), its centre
 * on the ship's X axis, its size, and its material. `section` is
 * the walkable interior section that part serves.
 */
export const SEED_PARTS = Object.freeze([
  Object.freeze({
    id: 'nose-cone', section: 'cockpit', geometry: 'cone', position: [-45, 0, 0],
    size: { radius: 11, length: 30 }, material: 'hull-dark', rotation: [0, 0, Math.PI / 2],
    note: 'Pointed nose — the seed point; the cockpit canopy is set into it',
  }),
  Object.freeze({
    id: 'cockpit-canopy', section: 'cockpit', geometry: 'sphere', position: [-52, 2, 0],
    size: { radius: 4 }, material: 'glass',
    note: 'Dark glass canopy at the nose point — the pilot\'s view',
  }),
  Object.freeze({
    id: 'mid-hull', section: 'farm-botany', geometry: 'cylinder', position: [3, 0, 0],
    size: { radius: 12, length: 66 }, material: 'hull-dark', rotation: [0, 0, Math.PI / 2],
    note: 'The fat middle of the seed — encloses all three decks',
  }),
  Object.freeze({
    id: 'rear-hull', section: 'engine-room', geometry: 'sphere', position: [48, 0, 0],
    size: { radius: 12 }, material: 'hull-dark',
    note: 'Rounded rear — the engineering level sits below it',
  }),
  Object.freeze({
    id: 'gold-disc-top', section: 'farm-botany', geometry: 'cylinder', position: [0, 12, 0],
    size: { radius: 6, height: 1 }, material: 'gold',
    note: 'The pepperoni — round gold disc at the dead centre, top',
  }),
  Object.freeze({
    id: 'gold-disc-bottom', section: 'med-bay', geometry: 'cylinder', position: [0, -12, 0],
    size: { radius: 6, height: 1 }, material: 'gold',
    note: 'The pepperoni — round gold disc at the dead centre, bottom',
  }),
  Object.freeze({
    id: 'sensor-array', section: 'cockpit', geometry: 'sphere', position: [-58, 0, 0],
    size: { radius: 1.5 }, material: 'sensor',
    note: 'Sensor array set into the pointed nose',
  }),
  Object.freeze({
    id: 'antenna', section: 'cockpit', geometry: 'cylinder', position: [0, 13, 0],
    size: { radius: 0.6, height: 5 }, material: 'antenna',
    note: 'Antenna array on the top of the hull',
  }),
  // Portholes — rows of round portholes along both sides, real
  // glass set into the hull, evenly spaced, all the same size.
  ...[-24, -12, 0, 12, 24].map((x, i) => Object.freeze({
    id: `porthole-port-${i + 1}`, section: 'food-court', geometry: 'sphere',
    position: [x, 0, -12], size: { radius: 1 }, material: 'glass',
    note: 'Round porthole, port side — warm light from inside at night',
  })),
  ...[-24, -12, 0, 12, 24].map((x, i) => Object.freeze({
    id: `porthole-starboard-${i + 1}`, section: 'food-court', geometry: 'sphere',
    position: [x, 0, 12], size: { radius: 1 }, material: 'glass',
    note: 'Round porthole, starboard side — warm light from inside at night',
  })),
  // Jets — rear-mounted, dark nozzles with a warm glow when running.
  ...[-5, 0, 5].map((y, i) => Object.freeze({
    id: `jet-${i + 1}`, section: 'engine-room', geometry: 'cylinder',
    position: [57, y, 0], size: { radius: 2.5, length: 6 }, material: 'jet', rotation: [0, 0, Math.PI / 2],
    note: 'Rear jet nozzle — dark metal, heat-darkened around the mouth',
  })),
  Object.freeze({
    id: 'jet-glow', section: 'engine-room', geometry: 'cone', position: [64, 0, 0],
    size: { radius: 4, length: 8 }, material: 'exhaust-warm', rotation: [0, 0, -Math.PI / 2],
    note: 'Warm jet glow when running — dim at rest, bright at lift',
  }),
]);

/** The part spec for an id, or null. */
export function seedPartById(id) {
  if (typeof id !== 'string') return null;
  return SEED_PARTS.find((p) => p.id === id) || null;
}

/** The porthole parts (both rows). */
export function seedPortholes() {
  return SEED_PARTS.filter((p) => p.id.startsWith('porthole-'));
}

/** The jet nozzle parts (jet-1..3 — not the jet-glow plume). */
export function seedJets() {
  return SEED_PARTS.filter((p) => /^jet-\d+$/.test(p.id));
}

/**
 * Walkable interior sections — the three decks plus the cockpit
 * and the engine room. Each deck is one long room following the
 * seed shape — wide in the middle, narrowing to the pointed nose
 * and the rounded rear.
 */
export const SEED_SECTIONS = Object.freeze([
  Object.freeze({ id: 'cockpit', label: 'Cockpit', viewport: 'front', note: 'Pointed nose — the pilot\'s view through the glass canopy' }),
  Object.freeze({ id: 'farm-botany', label: 'Farm & Botany', viewport: 'side', note: 'Top deck — grow racks, water tanks, seed vault' }),
  Object.freeze({ id: 'food-court', label: 'Food Court', viewport: 'side', note: 'Middle deck — galley, dining hall, cold storage' }),
  Object.freeze({ id: 'med-bay', label: 'Med Bay', viewport: 'side', note: 'Bottom deck — ward, surgical suite, medical console, therapy rooms' }),
  Object.freeze({ id: 'engine-room', label: 'Engine Room', viewport: 'aft', note: 'Below the bottom deck, rear — jets, fuel tanks, fusion core' }),
]);

/** The interior section for an id, or null. */
export function seedSectionById(id) {
  if (typeof id !== 'string') return null;
  return SEED_SECTIONS.find((s) => s.id === id) || null;
}
