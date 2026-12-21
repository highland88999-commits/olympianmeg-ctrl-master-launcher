// lib/coney-island/water-slides.js — Coney Island water-slide
// plaza (Merlin, Dec 16 2026): MORE slides, different lengths,
// world-inspired environments, all wrapped and glowing, actual
// water, and every flume an OPEN U-shaped channel — never a
// fully enclosed tube (his explicit correction).
//
// Pure data + physics so the scene, HUD and tests cannot disagree.
// Speed is sane and honest: gravity from the drop, friction-capped
// at MAX_SPEED_KMH (real body slides top out around 30-40 km/h —
// no 972 km/h nonsense). The HUD reads tabular digits.

export const MAX_SPEED_KMH = 76;
export const FLUME = Object.freeze({
  halfWidth: 0.85, // U-channel half width (m) — open top, always
  wallHeight: 0.62, // raised U walls either side of the water
  waterDepth: 0.16, // flowing water ribbon inside the channel
  openTop: true, // Merlin: U-shaped, NOT fully enclosed
});

// Six slides, six worlds, six lengths. turns = full spirals on the
// way down; heightM/lengthM are the honest advertised numbers the
// picker shows; glow = emissive rim/light colour (god-planet glow
// treatment: floor near, max away — applied in the scene).
export const WATER_SLIDES = Object.freeze([
  { id: 'jungle-falls', name: 'Jungle Falls', world: 'Jungle canopy', short: 'JUNGLE',
    heightM: 14, lengthM: 68, turns: 1.6, radius: 7,
    flume: '#1fae6b', accent: '#0d6e42', glow: '#7dffb0', water: '#35e0c8',
    wrap: 'slide-jungle-flume', envWrap: 'slide-jungle-env',
    blurb: 'Short green spiral through palms and mist, splash pool in the leaves.' },
  { id: 'mars-canyon', name: 'Mars Canyon Run', world: 'Mars 2 canyon', short: 'MARS',
    heightM: 19, lengthM: 104, turns: 2.4, radius: 9,
    flume: '#e0642a', accent: '#8a2f14', glow: '#ffb37d', water: '#7fe8ff',
    wrap: 'slide-mars-flume', envWrap: 'slide-mars-env',
    blurb: 'Long rust-red canyon flume past rock spires, blue water on red stone.' },
  { id: 'olympus-gold', name: 'Olympus Gold', world: 'Olympus summit', short: 'GOLD',
    heightM: 24, lengthM: 132, turns: 3.0, radius: 11,
    flume: '#f2c94c', accent: '#9a7414', glow: '#ffe98a', water: '#bdf3ff',
    wrap: 'slide-olympus-flume', envWrap: 'slide-olympus-env',
    blurb: 'The tall one: gold flume spiralling marble columns to the summit pool.' },
  { id: 'ice-queen', name: 'Ice Queen', world: 'Frozen north', short: 'ICE',
    heightM: 16, lengthM: 86, turns: 2.0, radius: 8,
    flume: '#bfe9ff', accent: '#4a90c4', glow: '#dff6ff', water: '#8fe3ff',
    wrap: 'slide-ice-flume', envWrap: 'slide-ice-env',
    blurb: 'Pale ice chute between crystal spires, cold spray, bright splash.' },
  { id: 'neon-reef', name: 'Neon Reef', world: 'Neon reef night', short: 'NEON',
    heightM: 12, lengthM: 57, turns: 1.3, radius: 6.5,
    flume: '#23304d', accent: '#ff4fd8', glow: '#4fe8ff', water: '#37f2ff',
    wrap: 'slide-neon-flume', envWrap: 'slide-neon-env',
    blurb: 'Shortest and brightest: dark flume, neon rails, glowing reef water.' },
  { id: 'volcano-drop', name: 'Volcano Drop', world: 'Volcano caldera', short: 'LAVA',
    heightM: 21, lengthM: 96, turns: 0.8, radius: 8.5,
    flume: '#3a2a2e', accent: '#ff5a1f', glow: '#ff9a3d', water: '#aef4ff',
    wrap: 'slide-volcano-flume', envWrap: 'slide-volcano-env',
    blurb: 'Steep near-straight drop down black rock, lava glow either side.' },
]);

export const slideById = (id) => WATER_SLIDES.find((s) => s.id === id) || WATER_SLIDES[0];

// Honest speed at a point on the slide: v = sqrt(2 g drop) with
// water friction, capped sane. dropM = metres descended so far.
export function slideSpeedKmh(dropM, slide) {
  const g = 9.81;
  const friction = 0.42; // water + body drag on an open flume
  const v = Math.sqrt(Math.max(0, 2 * g * Math.max(0, dropM))) * (1 - friction);
  const cap = Math.min(MAX_SPEED_KMH, 18 + (slide ? slide.heightM : 16));
  return Math.round(Math.min(cap, v * 3.6));
}

// Ride duration from length + average speed (picker honesty).
export function slideSeconds(slide) {
  const avgKmh = Math.max(10, slideSpeedKmh(slide.heightM, slide) * 0.55);
  return Math.round(slide.lengthM / (avgKmh / 3.6));
}

// Spiral path points (local to the slide tower): start platform at
// heightM, open U-flume winding `turns` spirals out to radius, then
// a straight run-out into the splash pool. y descends monotonically
// (water only flows downhill — test-pinned).
export function slidePathPoints(slide, steps = 64) {
  const pts = [];
  const spiralSteps = Math.floor(steps * 0.82);
  for (let i = 0; i <= spiralSteps; i++) {
    const t = i / spiralSteps;
    const a = t * slide.turns * Math.PI * 2 + Math.PI / 2;
    const r = 2.2 + (slide.radius - 2.2) * Math.min(1, t * 1.6);
    // Ease the drop: gentle at the top, steepest mid-slide, flat run-out.
    const drop = slide.heightM * (t * t * (3 - 2 * t)) * 0.94;
    pts.push({ x: Math.cos(a) * r, y: slide.heightM - drop, z: Math.sin(a) * r });
  }
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const dx = last.x - prev.x; const dz = last.z - prev.z;
  const len = Math.hypot(dx, dz) || 1;
  for (let i = 1; i <= steps - spiralSteps; i++) {
    const t = i / (steps - spiralSteps);
    pts.push({
      x: last.x + (dx / len) * t * 9,
      y: Math.max(0.55, last.y - t * (last.y - 0.55)),
      z: last.z + (dz / len) * t * 9,
    });
  }
  return pts;
}
