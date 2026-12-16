// lib/nyc/interiors.js — landmark walk-in interiors + building
// entrances (Merlin Dec 16 2026, phases 2-4 task add). Landmark
// entrances are walk-in where feasible: Grand Central, Penn /
// Moynihan, the Met, NYPL, Times Square, the UN, Yankee Stadium,
// and simple lobbies for Flatiron / Woolworth / Empire / Chrysler.
// Walls are solid on three sides with a real entrance gap —
// nothing invisible is solid, no barriers anywhere. Fabric
// buildings get entrances, stoops and storefronts on their
// frontage. Pure data, node-testable; the scene renders it.
import { NYC_LANDMARKS } from './geography.js';

export const INTERIOR_WRAP_CATALOG = Object.freeze({
  'grand-central': 'public/textures/nyc/nyc-grand-central-facade.jpg',
  flatiron: 'public/textures/nyc/nyc-flatiron-limestone.jpg',
  woolworth: 'public/textures/nyc/nyc-woolworth-terracotta.jpg',
  'un-headquarters': 'public/textures/nyc/nyc-un-glass-slab.jpg',
  storefront: 'public/textures/nyc/nyc-bodega-storefront.jpg',
  marquee: 'public/textures/nyc/nyc-theatre-marquee-glow.jpg',
  // Phases 2-4 pack (12 wraps, prepared for relay Dec 16):
  'grand-central-interior': 'public/textures/nyc/nyc-grand-central-concourse.jpg',
  'penn-station-interior': 'public/textures/nyc/nyc-penn-moynihan-concourse.jpg',
  'met-museum-interior': 'public/textures/nyc/nyc-met-great-hall.jpg',
  'nypl-interior': 'public/textures/nyc/nyc-nypl-reading-room.jpg',
  'artdeco-lobby': 'public/textures/nyc/nyc-artdeco-lobby.jpg',
  'yankee-stadium-interior': 'public/textures/nyc/nyc-yankee-seats.jpg',
  'un-headquarters-interior': 'public/textures/nyc/nyc-un-lobby-flags.jpg',
  'times-square-steps': 'public/textures/nyc/nyc-times-square-steps.jpg',
  'cafe-frontage': 'public/textures/nyc/nyc-cafe-frontage.jpg',
});

// Walk-in landmark interiors. entrance: which face the gap is on
// ('south' = +z street face for all of these at mirror layout),
// gapW metres, roomH interior ceiling, furnish: furnishing kinds
// the scene instances inside (columns, benches, desks, counters,
// booths, flags, lions, steps, boards, seats, field, elevators).
export const LANDMARK_INTERIORS = Object.freeze({
  'grand-central': { kind: 'concourse', gapW: 12, roomH: 15,
    furnish: ['columns', 'info-booth', 'benches', 'boards', 'ramps'] },
  'penn-station': { kind: 'concourse', gapW: 14, roomH: 13,
    furnish: ['columns', 'benches', 'boards', 'counters'] },
  'met-museum': { kind: 'museum', gapW: 10, roomH: 12,
    furnish: ['columns', 'steps', 'benches', 'plinths'] },
  nypl: { kind: 'library', gapW: 10, roomH: 12,
    furnish: ['columns', 'lions', 'desks', 'benches'] },
  'times-square': { kind: 'plaza', gapW: 30, roomH: 0,
    furnish: ['steps', 'panels', 'benches'] },
  'un-headquarters': { kind: 'lobby', gapW: 10, roomH: 11,
    furnish: ['flags', 'desks', 'columns'] },
  'yankee-stadium': { kind: 'stadium', gapW: 14, roomH: 0,
    furnish: ['field', 'seats', 'dugouts'] },
  flatiron: { kind: 'lobby', gapW: 6, roomH: 9,
    furnish: ['desks', 'elevators', 'columns'] },
  woolworth: { kind: 'lobby', gapW: 7, roomH: 11,
    furnish: ['desks', 'elevators', 'columns', 'arches'] },
  empire: { kind: 'lobby', gapW: 9, roomH: 12,
    furnish: ['desks', 'elevators', 'columns', 'murals'] },
  chrysler: { kind: 'lobby', gapW: 7, roomH: 11,
    furnish: ['desks', 'elevators', 'columns', 'murals'] },
});
export const isWalkInLandmark = (id) => id in LANDMARK_INTERIORS;
const landmarkById = (id) => NYC_LANDMARKS.find((L) => L.id === id);

// Wall segments for a walk-in landmark: solid north/east/west,
// south wall split around the entrance gap. Stadium: ring
// segments with a south gap. Plaza: open, no walls.
export function interiorSolids(id) {
  const L = landmarkById(id);
  const spec = LANDMARK_INTERIORS[id];
  if (!L || !spec) return [];
  if (spec.kind === 'plaza') return [];
  const w = L.w; const d = L.d || L.w;
  const solids = [];
  const wall = (x, z, ww, dd, rot = 0) => solids.push({ x, z, w: ww, d: dd, rot, solid: true, landmark: id });
  if (spec.kind === 'stadium') {
    const r = w / 2;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      // Gap on the south side (a near PI/2 in x/z terms: +z).
      const gx = Math.cos(a); const gz = Math.sin(a);
      if (gz > 0.86 && Math.abs(gx) < 0.42) continue;
      wall(L.x + gx * r, L.z + gz * r, 13.5, 3, Math.atan2(gx, -gz));
    }
    return solids;
  }
  const t = 1.4; // wall thickness
  wall(L.x, L.z - d / 2, w, t); // north
  wall(L.x - w / 2, L.z, t, d); // west
  wall(L.x + w / 2, L.z, t, d); // east
  const segW = (w - spec.gapW) / 2;
  wall(L.x - spec.gapW / 2 - segW / 2, L.z + d / 2, segW, t); // south-west of gap
  wall(L.x + spec.gapW / 2 + segW / 2, L.z + d / 2, segW, t); // south-east of gap
  // Interior columns are solid too (visible, honest).
  for (const fx of [-0.32, 0.32]) for (const fz of [-0.3, 0, 0.3])
    wall(L.x + fx * w, L.z + fz * d, 1.1, 1.1);
  return solids;
}
export function allInteriorSolids() {
  return Object.keys(LANDMARK_INTERIORS).flatMap(interiorSolids);
}
// Entrance point + proof the gap is really open: a point in the
// gap must not be inside any interior solid.
export function entrancePoint(id) {
  const L = landmarkById(id);
  const spec = LANDMARK_INTERIORS[id];
  if (!L || !spec) return null;
  return { x: L.x, z: L.z + (L.d || L.w) / 2, gapW: spec.gapW };
}
export function pointInSolids(x, z, solids, radius = 0.4) {
  return solids.some((s) => {
    const rot = s.rot || 0;
    const cos = Math.cos(rot); const sin = Math.sin(rot);
    const dx = x - s.x; const dz = z - s.z;
    const lx = dx * cos + dz * sin; const lz = -dx * sin + dz * cos;
    return Math.abs(lx) < s.w / 2 + radius && Math.abs(lz) < s.d / 2 + radius;
  });
}
// Furnishing placements inside a walk-in landmark (deterministic).
export function interiorFurnishings(id) {
  const L = landmarkById(id);
  const spec = LANDMARK_INTERIORS[id];
  if (!L || !spec) return [];
  const w = L.w; const d = L.d || L.w;
  const out = [];
  const add = (kind, fx, fz, ww, dd, h) => out.push({
    kind, x: L.x + fx * w, z: L.z + fz * d, w: ww, d: dd, h, rot: 0,
    solid: kind !== 'field' && kind !== 'panels', landmark: id,
  });
  for (const kind of spec.furnish) {
    if (kind === 'columns')
      for (const fx of [-0.32, 0.32]) for (const fz of [-0.3, 0, 0.3])
        add('column', fx, fz, 1.1, 1.1, spec.roomH);
    else if (kind === 'benches')
      for (const fx of [-0.18, 0.18]) for (const fz of [-0.18, 0.12])
        add('bench', fx, fz, 4.5, 0.9, 0.6);
    else if (kind === 'desks')
      for (const fx of [-0.2, 0, 0.2]) add('desk', fx, -0.05, 3.4, 1.1, 1.05);
    else if (kind === 'counters')
      for (const fx of [-0.28, 0.28]) add('counter', fx, 0.28, 7, 1.2, 1.15);
    else if (kind === 'info-booth') add('booth', 0, 0, 4.5, 4.5, 3.4);
    else if (kind === 'boards')
      for (const fx of [-0.3, 0.3]) add('board', fx, -0.42, 9, 0.5, 4.2);
    else if (kind === 'ramps')
      for (const fx of [-0.42, 0.42]) add('ramp', fx, 0.3, 3, 10, 1.6);
    else if (kind === 'steps') add('steps', 0, 0.62, w * 0.7, 5, 1.8);
    else if (kind === 'plinths')
      for (const fx of [-0.25, 0, 0.25]) add('plinth', fx, -0.1, 1.6, 1.6, 2.4);
    else if (kind === 'lions')
      for (const fx of [-0.22, 0.22]) add('lion', fx, 0.66, 3.6, 1.6, 2.2);
    else if (kind === 'flags')
      for (let i = 0; i < 9; i++) add('flag', -0.4 + i * 0.1, 0.58, 0.18, 0.18, 6.5);
    else if (kind === 'elevators')
      for (const fx of [-0.3, -0.12, 0.12, 0.3]) add('elevator', fx, -0.46, 2.4, 0.6, 3.2);
    else if (kind === 'arches' || kind === 'murals')
      for (const fx of [-0.35, 0.35]) add('mural', fx, -0.2, 0.5, 8, 6);
    else if (kind === 'field') add('field', 0, 0, w * 0.62, d * 0.62, 0.2);
    else if (kind === 'seats') add('seats', 0, -0.36, w * 0.8, 6, 5);
    else if (kind === 'dugouts')
      for (const fx of [-0.3, 0.3]) add('dugout', fx, 0.3, 8, 2, 2.4);
    else if (kind === 'panels')
      for (let i = 0; i < 6; i++) add('panel', i % 2 ? -0.46 : 0.46, -0.4 + i * 0.16, 2, 9, 13);
  }
  return out;
}

// ---- Fabric building entrances / storefronts / stoops ------------
// Every near building gets a frontage treatment on its street
// face: door always, storefront glass + awning for commercial
// shapes/zones, stoop steps for brownstone/limestone rows. The
// building stays solid on all sides (entrance is the visual door
// on the frontage; walk-in interiors are the landmarks above).
const STOREFRONT_SHAPES = ['loft', 'slab', 'glass', 'setback', 'warehouse'];
export function buildingEntrances(buildings) {
  const out = [];
  for (const b of buildings) {
    if (b.kind !== 'building') continue;
    const rot = b.rot || 0;
    const cos = Math.cos(rot); const sin = Math.sin(rot);
    // South face centre in world space (frontage side).
    const fx = b.x - sin * (b.d / 2 + 0.12);
    const fz = b.z + cos * (b.d / 2 + 0.12);
    const commercial = STOREFRONT_SHAPES.includes(b.shape)
      || ['midtown', 'downtown', 'lower-grid'].includes(b.zone);
    out.push({ kind: 'door', x: fx, z: fz, rot, w: 1.6, d: 0.24, h: 2.6, solid: false });
    if (commercial) {
      out.push({ kind: 'storefront', x: fx, z: fz, rot, w: Math.min(b.w * 0.78, 11),
        d: 0.2, h: 3.4, solid: false });
      out.push({ kind: 'awning', x: b.x - sin * (b.d / 2 + 0.85),
        z: b.z + cos * (b.d / 2 + 0.85), rot, w: Math.min(b.w * 0.78, 11),
        d: 1.5, h: 0.18, y: 3.1, solid: false });
    }
    if (b.shape === 'brownstone' || b.shape === 'limestone')
      out.push({ kind: 'stoop', x: b.x - sin * (b.d / 2 + 0.55),
        z: b.z + cos * (b.d / 2 + 0.55), rot, w: 2.2, d: 1.1, h: 1.15,
        solid: true, zone: 'frontage' });
  }
  return out;
}
