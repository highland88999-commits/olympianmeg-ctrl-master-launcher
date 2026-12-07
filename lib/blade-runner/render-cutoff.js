// lib/blade-runner/render-cutoff.js — Wasteland render cutoff border
// (Merlin, Dec 7, 2026): halfway through the wastelands between the
// three cities, an invisible spawn cutoff border for rendering, so
// only ONE city renders at a time — plus a grace section on BOTH sides
// of the border where transitional rendering occurs.
//
// Why: Merlin's Dec 7 phone video shows the page going WHITE and
// reloading three times mid-walk in the wasteland (~14 s, ~27 s, ~34 s)
// — consistent with all three cities' geometry (451 buildings, wraps,
// panels, holos, 96 photo-textured ruins) loaded at once overwhelming
// the phone. Cutting the two cities the walker is not in leaves the
// phone rendering one city plus the shared wasteland.
//
// The border is RENDERING-ONLY and invisible. It never blocks movement
// — no barrier, wall, clamp or turn-back, ever. The walker, the train
// and the spinner cross it freely; only what the renderer mounts
// changes. The sky, rain, street/ground, train, spinner, walker,
// compass and HUD/orbs are never cut.
//
// Geometry (from lib/blade-runner/world.js): the three cities form a
// triangle — Teal (-650, 420, r 260), Gold (650, 420, r 260), Orange
// (0, -680, r 260). Centre-centre: Teal-Gold 1300 m, Teal-Orange and
// Gold-Orange ~1278 m. The wasteland gap between perimeters is
// ~758-780 m, so the border for each pair is the perpendicular
// bisector of the centre-centre segment (the Voronoi edge of the
// triangle), and the active city is the nearest city centre.
//
// Grace band: CUTOFF_GRACE_M = 150 m on EACH side of each border
// (300 m band). The border sits 390 m outside each city's edge, so a
// city mounts/unmounts when the walker is 540 m from that city's edge
// (390 + 150) and 800 m from its centre — outside the city's 320 m
// point-light reach, beyond the 70 m rain box, and far enough that the
// fog has already hazed the detail. The band is ~38% of the ~780 m
// wasteland gap, so ~480 m of a crossing (240 m out of each city)
// renders one city only. At walk 4 m/s the walker takes 75 s to cross
// the band (37.5 s at run 8 m/s) — the mount settles long before the
// city matters.
//
// Far skyline: a CHEAP LOW-DETAIL SILHOUETTE is kept for every city
// that is off — one instanced mesh of its 24 tallest buildings at
// their real positions plus its megastructure mass, dark, untextured,
// no lights. The horizon keeps its Blade Runner skyline-in-haze, and
// the mount/unmount swaps detail in behind a shape that is already
// there instead of a whole city popping out of existence. The
// silhouette hides while its city renders.
//
// Pure, node-safe: the scene and the tests share these numbers. No
// three.js here — only seeded data + distance math.

import { BLADE_RUNNER_SEED, CITIES, makeCityBuildings, nearestCity } from './world.js';

// --- the border ------------------------------------------------------------

// Grace band half-width (m) on EACH side of a border.
export const CUTOFF_GRACE_M = 150;

// How many of a city's tallest buildings form its far silhouette.
export const SILHOUETTE_BUILDINGS = 24;

// The city whose centre is nearest to (x, z) — the Voronoi cell the
// point stands in. Null when the world has no cities.
export function cutoffCellKey(x, z) {
  const near = nearestCity(x, z);
  return near ? near.city.key : null;
}

// The border between two city keys: the perpendicular bisector of the
// centre-centre segment — { mx, mz } the midpoint, { nx, nz } the unit
// normal pointing from A toward B. Null for an unknown key.
export function borderBetween(keyA, keyB) {
  const a = CITIES.find((c) => c.key === keyA);
  const b = CITIES.find((c) => c.key === keyB);
  if (!a || !b) return null;
  const dx = b.cx - a.cx;
  const dz = b.cz - a.cz;
  const len = Math.hypot(dx, dz);
  if (len === 0) return null;
  return {
    mx: (a.cx + b.cx) / 2,
    mz: (a.cz + b.cz) / 2,
    nx: dx / len,
    nz: dz / len,
  };
}

// Signed distance (m) from (x, z) to the border between A and B:
// negative on A's side, positive on B's side, 0 on the border itself.
export function borderDistance(x, z, keyA, keyB) {
  const border = borderBetween(keyA, keyB);
  if (!border) return null;
  return (x - border.mx) * border.nx + (z - border.mz) * border.nz;
}

// Render state at (x, z): the nearest city always renders; any other
// city renders while the point is inside the grace band of its border
// with the nearest city (within CUTOFF_GRACE_M of the bisector).
// Returns { nearest, render, grace, off, borderDist } where render is
// the keys that mount, grace the keys rendering only because they are
// in the band, off the keys showing only their silhouette, and
// borderDist maps every other city key to its signed border distance.
export function activeCitiesAt(x, z) {
  const nearest = cutoffCellKey(x, z);
  const render = nearest ? [nearest] : [];
  const grace = [];
  const off = [];
  const borderDist = {};
  for (const city of CITIES) {
    if (city.key === nearest) continue;
    const d = borderDistance(x, z, nearest, city.key);
    borderDist[city.key] = d;
    if (d !== null && Math.abs(d) <= CUTOFF_GRACE_M) {
      render.push(city.key);
      grace.push(city.key);
    } else {
      off.push(city.key);
    }
  }
  return { nearest, render, grace, off, borderDist };
}

// The keys that render at (x, z) — nearest city plus any city in the
// grace band. Pure convenience over activeCitiesAt.
export function renderSetAt(x, z) {
  return activeCitiesAt(x, z).render;
}

// True when (x, z) is inside the grace band of the border between the
// two keys (both cities render there).
export function inGraceBand(x, z, keyA, keyB) {
  const d = borderDistance(x, z, keyA, keyB);
  return d !== null && Math.abs(d) <= CUTOFF_GRACE_M;
}

// --- the far skyline (cheap silhouette) ------------------------------------

// Darken a #rrggbb hex by a factor (0..1). Pure — the silhouette
// colours are computed here, not in the scene.
export function darkenHex(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 0xff) * factor);
  const g = Math.round(((n >> 8) & 0xff) * factor);
  const b = Math.round((n & 0xff) * factor);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

// The silhouette's building colour: the city's fog colour, darkened —
// a hazy mass, not a black hole.
export function silhouetteColor(city) {
  return darkenHex(city.fog, 0.55);
}

// The silhouette's megastructure colour: the city's holo colour,
// darkened — the landmark still reads in its own temperature.
export function silhouetteMegaColor(city) {
  return darkenHex(city.holo, 0.45);
}

// Cheap skyline boxes for a city: its SILHOUETTE_BUILDINGS tallest
// seeded buildings at their real positions and sizes, plus its
// megastructure as one or two masses at its real position. Each box is
// { x, z, w, d, h, rot, kind } with kind 'building' | 'mega'. The
// scene renders them as ONE instanced mesh per city, dark, untextured,
// no lights — so the horizon keeps its skyline while the full city is
// cut. Deterministic per seed.
export function silhouetteBoxes(city, seed = BLADE_RUNNER_SEED) {
  const buildings = makeCityBuildings(city, seed)
    .slice()
    .sort((a, b) => b.h - a.h)
    .slice(0, SILHOUETTE_BUILDINGS);
  const boxes = buildings.map((b) => ({
    x: b.x,
    z: b.z,
    w: b.w,
    d: b.d,
    h: b.h,
    rot: b.rot,
    kind: 'building',
  }));
  // Megastructure masses at their real positions (measured from
  // app/blade-runner/world3d.js): Tyrell twin pyramids (base tier
  // 86x86, 126 m tall) at cx +/- 70, cz - 40; Wallace slab 58x140x58
  // at the centre; Vegas statue torso 26x52x16 at the centre.
  if (city.megastructure === 'tyrell') {
    for (const ox of [-70, 70]) {
      boxes.push({ x: city.cx + ox, z: city.cz - 40, w: 86, d: 86, h: 126, rot: 0, kind: 'mega' });
    }
  } else if (city.megastructure === 'wallace-tower') {
    boxes.push({ x: city.cx, z: city.cz, w: 58, d: 58, h: 140, rot: 0, kind: 'mega' });
  } else if (city.megastructure === 'vegas-statue') {
    boxes.push({ x: city.cx, z: city.cz, w: 26, d: 16, h: 52, rot: 0.4, kind: 'mega' });
  }
  return boxes;
}

// --- wasteland dressing, split by cell -------------------------------------
// Ruins and their ground dressing live in the wasteland, not in any
// city — but the border cuts them too, by the Voronoi cell they stand
// in, so a wreck never floats in an empty field where its ground disc
// was cut (or the reverse). Each ruin keeps its GLOBAL index, so its
// photo texture (ruinTextureForIndex) never changes when its cell
// mounts or unmounts.

// Ruins grouped by nearest-city cell: { [cityKey]: [{ r, i }] } where
// i is the ruin's index in the full list (its texture index).
export function ruinsByCell(ruins) {
  const cells = {};
  for (const city of CITIES) cells[city.key] = [];
  ruins.forEach((r, i) => {
    const key = cutoffCellKey(r.x, r.z);
    if (key && cells[key]) cells[key].push({ r, i });
  });
  return cells;
}

// A ruin-ground list ({ scorch, ash, patches }, each entry with x, z)
// split by the cell each entry stands in: { [cityKey]: { scorch, ash,
// patches } }. Entries outside every cell (none in practice — the
// cells tile the plane) are dropped.
export function partitionRuinGround(ground) {
  const cells = {};
  for (const city of CITIES) cells[city.key] = { scorch: [], ash: [], patches: [] };
  for (const kind of ['scorch', 'ash', 'patches']) {
    for (const entry of ground[kind] || []) {
      const key = cutoffCellKey(entry.x, entry.z);
      if (key && cells[key]) cells[key][kind].push(entry);
    }
  }
  return cells;
}
