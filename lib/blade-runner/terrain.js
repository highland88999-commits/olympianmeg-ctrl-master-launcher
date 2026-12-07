// lib/blade-runner/terrain.js — Blade Runner ground texture data (Merlin, Dec 6, 2026).
//
// Node-safe: the scene (app/blade-runner/world3d.js) and the tests share
// these numbers. All randomness comes from the seeded RNG, so the ground
// textures are deterministic per seed — the canvas painters in world3d.js
// only execute the draw lists built here, they never roll their own dice.
//
// The video (Dec 6, 22 s, Merlin's phone) proves the ground reads as a
// pure black void below the skyline. The fix is texture, not geometry:
//  - streets: wet asphalt on the 34 m building grid, with lane dashes,
//    crosswalks, drains, curb edges, puddle stains and neon streaks —
//    plus plaza paving at the city centre and a paved station ring,
//    where the walker spawns.
//  - wasteland: a tileable cracked-earth tile (ash drifts, scorch,
//    rubble speckle) repeated over the 6000 m plane, with scorch discs
//    and ash drifts around the ruins.
// Tinted blacks throughout — never pure black (style guide item 10).
// 2049 = fields of colour in haze; the ground carries the city's
// temperature, so colour is the map even underfoot.

import {
  BLADE_RUNNER_SEED,
  BUILDING_GRID_SPACING,
  CITIES,
  PLAZA_RADIUS,
  STATIONS,
  TRAIN_LOOP_OFFSET,
  hashSeed,
  mulberry32,
} from './world.js';

// --- sizes -----------------------------------------------------------------

export const STREET_TEXTURE_SIZE = 2048; // px per city ground canvas (3.2 px/m over the 640 m disc)
export const STREET_WIDTH = 12; // m, asphalt band centred on each grid line
// Merlin's street photo tiles the ground at 3 grid cells (102 m) per
// tile, so the photo's three gold dash bands land on street lines
// (34 m apart) instead of crossing building plots. One tile per grid
// cell would squeeze the photo's dashes to every 11 m; one tile per
// disc would stretch them past recognition.
export const STREET_PHOTO_TILE_METERS = 3 * BUILDING_GRID_SPACING; // 102 m per photo tile
export const WASTE_TILE_SIZE = 512; // px per wasteland repeat tile
export const WASTE_TILE_METERS = 250; // world metres per tile repeat
export const WASTE_TILE_REPEAT = 24; // 6000 / 250 — the plane repeats the tile 24x per side

// --- palette: tinted only, never pure black --------------------------------

export const TERRAIN_PALETTE = {
  wasteBase: '#191410', // nuclear-plain ash brown; the city discs fade into this at their edge
  wasteAsh: '#6b5d4a', // pale ash drifts on the plain
  wasteAshSoft: '#7a6f5c',
  wasteScorch: '#0d0a07', // scorched earth — near-black brown, never pure black
  wasteCrack: 'rgba(8, 6, 5, 0.65)',
  wasteSpeckleLight: '#5a4f40',
  wasteSpeckleDark: '#0d0a07',
  drain: '#0a0e13', // storm-drain grate — tinted near-black
  curb: 'rgba(190, 200, 210, 0.28)', // worn curb edge
  laneDash: 'rgba(216, 196, 138, 0.5)', // faded amber-white centre dashes
  crosswalk: 'rgba(232, 230, 222, 0.5)', // worn zebra white
  pavingRing: 'rgba(200, 190, 170, 0.25)', // plaza paving rings + seams
  stationGold: 'rgba(255, 210, 122, 0.6)', // station pad ring
  crack: 'rgba(6, 9, 12, 0.6)', // asphalt cracks — tinted, never pure black
  puddleStain: 'rgba(10, 16, 24, 0.5)', // dark wet patch under a neon puddle
};

// --- colour helpers (pure) --------------------------------------------------

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

/** Lighten (f > 0, toward white) or darken (f < 0, toward black) a hex. */
export function lightenHex(hex, f) {
  const { r, g, b } = hexToRgb(hex);
  const mix = (c) => (f >= 0 ? c + (255 - c) * f : c * (1 + f));
  const to = (c) => Math.max(0, Math.min(255, Math.round(mix(c)))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function hexToRgba(hex, a) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// --- mapping: world <-> canvas ----------------------------------------------
//
// The city ground is a circleGeometry (radius = city.radius + 60) rotated
// -PI/2 about X, so local +y maps to world -z. With three.js circle UVs
// (u = (x_local / R + 1) / 2, v = (y_local / R + 1) / 2) and CanvasTexture
// flipY, canvas px = (0.5 + (x - cx) / (2R)) * size and
// canvas py = (0.5 + (z - cz) / (2R)) * size — a plain linear map, no mirror.

export function cityDiscRadius(city) {
  return city.radius + 60;
}

export function cityWorldToCanvas(city, x, z, size = STREET_TEXTURE_SIZE) {
  const R = cityDiscRadius(city);
  return {
    x: (0.5 + (x - city.cx) / (2 * R)) * size,
    y: (0.5 + (z - city.cz) / (2 * R)) * size,
  };
}

export function cityCanvasToWorld(city, px, py, size = STREET_TEXTURE_SIZE) {
  const R = cityDiscRadius(city);
  return {
    x: city.cx + (px / size - 0.5) * 2 * R,
    z: city.cz + (py / size - 0.5) * 2 * R,
  };
}

export function wasteUnitToCanvas(u, v, size = WASTE_TILE_SIZE) {
  return { x: u * size, y: v * size };
}

// --- street plan (per city) -------------------------------------------------

export function streetGridLines(city) {
  const half = Math.ceil((city.radius - 20) / BUILDING_GRID_SPACING);
  const lines = [];
  for (let k = -half; k <= half; k++) lines.push(k);
  return lines;
}

/** Distance from a world coordinate to the nearest street centre line. */
export function distanceToStreetLine(v, centre) {
  const rel = v - centre; // grid is symmetric, so x and z share the spacing
  const k = Math.round(rel / BUILDING_GRID_SPACING);
  return Math.abs(rel - k * BUILDING_GRID_SPACING);
}

export function makeStreetPlan(city, seed = BLADE_RUNNER_SEED) {
  const rng = mulberry32(hashSeed(`${seed}-${city.key}-TERRAIN`));
  const station = STATIONS.find((s) => s.city === city.key);
  const grid = streetGridLines(city);
  const plan = {
    city: city.key,
    size: STREET_TEXTURE_SIZE,
    discR: cityDiscRadius(city),
    grid,
    streetWidth: STREET_WIDTH,
    crosswalks: [],
    drains: [],
    cracks: [],
    puddleStains: [],
    neonStreaks: [],
    mottle: [],
    plaza: { r: PLAZA_RADIUS },
    // Merlin's street photo is the ground surface now: the photo
    // carries the asphalt AND the gold dashes, so the plan's own
    // asphalt bands + centre dashes are dropped where it covers
    // (streetDrawList) and the painter tiles the photo as the base.
    // Curbs, crosswalks, drains, cracks, puddle stains, neon
    // streaks, plaza + station paving stay — the photo has none of
    // those, and the painter falls back to the painted base until
    // the photo loads.
    photoBase: true,
    stationRing: { r: city.radius + TRAIN_LOOP_OFFSET, width: 16 },
    station: station ? { x: station.x, z: station.z } : null,
    // The station crosswalk: a zebra across the ring road at the station
    // itself, so the walker spawns standing on a crosswalk.
    stationCrosswalk: station ? { x: station.x, z: station.z } : null,
    blend: { from: city.radius, to: cityDiscRadius(city) },
  };

  // Crosswalks: every intersection on the two central avenues (the
  // station avenue z = cz and the plaza avenue x = cx) plus a seeded
  // scatter elsewhere — never inside the open plaza, never past the
  // paved disc edge.
  for (const kx of grid) {
    for (const kz of grid) {
      const x = city.cx + kx * BUILDING_GRID_SPACING;
      const z = city.cz + kz * BUILDING_GRID_SPACING;
      if (Math.hypot(x - city.cx, z - city.cz) < PLAZA_RADIUS + 8) continue;
      if (Math.hypot(x - city.cx, z - city.cz) > cityDiscRadius(city)) continue;
      const onAvenue = kx === 0 || kz === 0;
      if (!onAvenue && rng() >= 0.18) continue;
      plan.crosswalks.push({
        x,
        z,
        // Alternate which street the zebra crosses, so both directions read.
        crossNs: (kx + kz) % 2 === 0,
        offset: rng() < 0.5 ? 7 : -7,
      });
    }
  }

  // Drains: storm grates near intersections, tucked to the curb, on the
  // paved disc.
  let drainGuard = 0;
  while (plan.drains.length < 10 && drainGuard < 200) {
    drainGuard++;
    const kx = grid[Math.floor(rng() * grid.length)];
    const kz = grid[Math.floor(rng() * grid.length)];
    const along = rng() < 0.5 ? 'x' : 'z';
    const x = city.cx + kx * BUILDING_GRID_SPACING + (along === 'x' ? (rng() - 0.5) * 10 : (rng() < 0.5 ? 4.5 : -4.5));
    const z = city.cz + kz * BUILDING_GRID_SPACING + (along === 'z' ? (rng() - 0.5) * 10 : (rng() < 0.5 ? 4.5 : -4.5));
    if (Math.hypot(x - city.cx, z - city.cz) > cityDiscRadius(city)) continue;
    plan.drains.push({ x, z, rot: along === 'x' ? 0 : Math.PI / 2 });
  }

  // Cracks: short jagged walks in the asphalt, kept inside the city.
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * (city.radius - 15);
    let x = city.cx + Math.cos(a) * r;
    let z = city.cz + Math.sin(a) * r;
    let heading = rng() * Math.PI * 2;
    const pts = [[x, z]];
    const steps = 4 + Math.floor(rng() * 4);
    for (let s = 0; s < steps; s++) {
      heading += (rng() - 0.5) * 1.8;
      const len = 2 + rng() * 3;
      const nx = x + Math.cos(heading) * len;
      const nz = z + Math.sin(heading) * len;
      if (Math.hypot(nx - city.cx, nz - city.cz) > city.radius - 10) break;
      x = nx;
      z = nz;
      pts.push([x, z]);
    }
    if (pts.length > 1) plan.cracks.push({ pts });
  }

  // Puddle stains: dark wet ellipses the neon puddles sit in.
  for (let i = 0; i < 24; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * (city.radius - 25);
    plan.puddleStains.push({
      x: city.cx + Math.cos(a) * r,
      z: city.cz + Math.sin(a) * r,
      rx: 2 + rng() * 4,
      rz: 1.5 + rng() * 2.5,
      rot: rng() * Math.PI,
    });
  }

  // Neon streaks: long faint reflections of the signs in wet asphalt,
  // laid along the streets in the city's own neon colours, inside the
  // dense city where the signs are.
  let streakGuard = 0;
  while (plan.neonStreaks.length < 18 && streakGuard < 200) {
    streakGuard++;
    const alongX = rng() < 0.5;
    const k = grid[Math.floor(rng() * grid.length)];
    const at = (rng() * 2 - 1) * (city.radius - 20);
    const off = (rng() < 0.5 ? 1 : -1) * (1.5 + rng() * 1.5);
    const x = alongX ? city.cx + at : city.cx + k * BUILDING_GRID_SPACING + off;
    const z = alongX ? city.cz + k * BUILDING_GRID_SPACING + off : city.cz + at;
    if (Math.hypot(x - city.cx, z - city.cz) > city.radius - 10) continue;
    plan.neonStreaks.push({
      x,
      z,
      len: 6 + rng() * 10,
      axis: alongX ? 'x' : 'z',
      color: city.neon[plan.neonStreaks.length % city.neon.length],
      alpha: 0.14 + rng() * 0.12,
      width: 1.5 + rng() * 1.5,
    });
  }

  // Mottle: large soft blotches so the asphalt base is never flat.
  for (let i = 0; i < 40; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * (city.radius + 40);
    plan.mottle.push({
      x: city.cx + Math.cos(a) * r,
      z: city.cz + Math.sin(a) * r,
      r: 8 + rng() * 22,
      light: rng() < 0.5,
    });
  }

  return plan;
}

// --- street draw list -------------------------------------------------------
//
// Ops executed by paintGroundTexture in world3d.js (canvas coords, px):
//  fill    { style }                              whole-canvas fill
//  rect    { x, y, w, h, style, rot? }            centre-based rect
//  circle  { x, y, r, style }                     filled disc
//  ellipse { x, y, rx, ry, rot, style }           filled ellipse
//  ring    { x, y, r, width, style }              stroked circle
//  line    { x1, y1, x2, y2, width, style }        stroked segment
//  polyline{ pts: [[x,y],...], width, style }     stroked path
//  radial  { x, y, r, stops: [[offset, color]] }  radial-gradient disc
//  photo   { tile }                               Merlin's street photo,
//                                                 tiled across the canvas
//                                                 (painter mirrors it per
//                                                 tile); skipped when the
//                                                 photo has not loaded yet

export function streetDrawList(city, plan, size = STREET_TEXTURE_SIZE) {
  const S = size / (2 * plan.discR); // px per metre
  const P = (wx, wz) => cityWorldToCanvas(city, wx, wz, size);
  const ops = [];
  const streetTone = lightenHex(city.ground, 0.14);
  const plazaTone = lightenHex(city.ground, 0.1);

  ops.push({ kind: 'fill', style: city.ground });

  // The photo is the asphalt: tiled over the whole disc right after
  // the fill, so the painted base shows through only until it loads
  // (the painter skips a photo op with no image). The tile is
  // STREET_PHOTO_TILE_METERS wide in world metres.
  if (plan.photoBase) {
    ops.push({ kind: 'photo', tile: STREET_PHOTO_TILE_METERS * S });
  }

  // Mottle: soft light/dark blotches over the base.
  for (const m of plan.mottle) {
    const p = P(m.x, m.z);
    const tone = m.light ? lightenHex(city.ground, 0.1) : lightenHex(city.ground, -0.4);
    ops.push({
      kind: 'radial',
      x: p.x,
      y: p.y,
      r: m.r * S,
      stops: [[0, hexToRgba(tone, 0.1)], [1, hexToRgba(tone, 0)]],
    });
  }

  // Street bands + curb edges + centre dashes, on the grid lines.
  // With the photo base the photo IS the asphalt and the dashes, so
  // the plan's own bands + dashes are dropped (they would double up
  // under/over the photo); the curb edges stay — the photo has no
  // curbs, and the streets still need their edges to read.
  for (const k of plan.grid) {
    const vLine = city.cx + k * BUILDING_GRID_SPACING;
    const hLine = city.cz + k * BUILDING_GRID_SPACING;
    const vP = P(vLine, city.cz);
    const hP = P(city.cx, hLine);
    if (!plan.photoBase) {
      // Asphalt band, 12 m wide, running the whole disc.
      ops.push({ kind: 'rect', x: vP.x, y: size / 2, w: STREET_WIDTH * S, h: size, style: streetTone });
      ops.push({ kind: 'rect', x: size / 2, y: hP.y, w: size, h: STREET_WIDTH * S, style: streetTone });
    }
    // Curb edges.
    const half = (STREET_WIDTH / 2) * S;
    ops.push({ kind: 'line', x1: vP.x - half, y1: 0, x2: vP.x - half, y2: size, width: 1.5, style: TERRAIN_PALETTE.curb });
    ops.push({ kind: 'line', x1: vP.x + half, y1: 0, x2: vP.x + half, y2: size, width: 1.5, style: TERRAIN_PALETTE.curb });
    ops.push({ kind: 'line', x1: 0, y1: hP.y - half, x2: size, y2: hP.y - half, width: 1.5, style: TERRAIN_PALETTE.curb });
    ops.push({ kind: 'line', x1: 0, y1: hP.y + half, x2: size, y2: hP.y + half, width: 1.5, style: TERRAIN_PALETTE.curb });
    if (!plan.photoBase) {
      // Centre dashes: 3 m dash, 4 m gap, along each street.
      for (let d = -plan.discR; d < plan.discR; d += 7) {
        const a = P(vLine, city.cz + d);
        const b = P(vLine, city.cz + d + 3);
        ops.push({ kind: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, width: 2, style: TERRAIN_PALETTE.laneDash });
        const c = P(city.cx + d, hLine);
        const e = P(city.cx + d + 3, hLine);
        ops.push({ kind: 'line', x1: c.x, y1: c.y, x2: e.x, y2: e.y, width: 2, style: TERRAIN_PALETTE.laneDash });
      }
    }
  }

  // Plaza: a paved disc over the street grid at the centre, with paving
  // rings + radial seams. Drawn after the streets so no lane dashes
  // cross the open plaza.
  const centre = P(city.cx, city.cz);
  ops.push({ kind: 'circle', x: centre.x, y: centre.y, r: plan.plaza.r * S, style: plazaTone });
  for (const rr of [12, 24, 36, 48]) {
    ops.push({ kind: 'ring', x: centre.x, y: centre.y, r: rr * S, width: 1.5, style: TERRAIN_PALETTE.pavingRing });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p1 = P(city.cx + Math.cos(a) * 8, city.cz + Math.sin(a) * 8);
    const p2 = P(city.cx + Math.cos(a) * 48, city.cz + Math.sin(a) * 48);
    ops.push({ kind: 'line', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, width: 1, style: TERRAIN_PALETTE.pavingRing });
  }

  // Crosswalks: 8 worn zebra bars across the street, offset from the
  // intersection centre along the avenue.
  for (const cw of plan.crosswalks) {
    for (let i = 0; i < 8; i++) {
      const across = -5.25 + i * 1.5;
      if (cw.crossNs) {
        // Crossing the north-south street: bars long in z, spaced in x.
        const p = P(cw.x + across, cw.z + cw.offset);
        ops.push({ kind: 'rect', x: p.x, y: p.y, w: 0.6 * S, h: 3.2 * S, style: TERRAIN_PALETTE.crosswalk });
      } else {
        // Crossing the east-west street: bars long in x, spaced in z.
        const p = P(cw.x + cw.offset, cw.z + across);
        ops.push({ kind: 'rect', x: p.x, y: p.y, w: 3.2 * S, h: 0.6 * S, style: TERRAIN_PALETTE.crosswalk });
      }
    }
  }

  // Drains: dark grates with slats across the short side.
  for (const d of plan.drains) {
    const p = P(d.x, d.z);
    ops.push({ kind: 'rect', x: p.x, y: p.y, w: 1.2 * S, h: 0.8 * S, style: TERRAIN_PALETTE.drain, rot: d.rot });
    // Two slat lines across the grate's short side.
    for (const off of [-0.25, 0.25]) {
      if (d.rot === 0) {
        ops.push({
          kind: 'line',
          x1: p.x + off * S, y1: p.y - 0.3 * S,
          x2: p.x + off * S, y2: p.y + 0.3 * S,
          width: 1, style: 'rgba(120, 130, 140, 0.5)',
        });
      } else {
        ops.push({
          kind: 'line',
          x1: p.x - 0.3 * S, y1: p.y + off * S,
          x2: p.x + 0.3 * S, y2: p.y + off * S,
          width: 1, style: 'rgba(120, 130, 140, 0.5)',
        });
      }
    }
  }

  // Cracks.
  for (const crack of plan.cracks) {
    ops.push({
      kind: 'polyline',
      pts: crack.pts.map(([wx, wz]) => {
        const p = P(wx, wz);
        return [p.x, p.y];
      }),
      width: 2,
      style: TERRAIN_PALETTE.crack,
    });
  }

  // Puddle stains.
  for (const stain of plan.puddleStains) {
    const p = P(stain.x, stain.z);
    ops.push({
      kind: 'ellipse',
      x: p.x,
      y: p.y,
      rx: stain.rx * S,
      ry: stain.rz * S,
      rot: stain.rot,
      style: TERRAIN_PALETTE.puddleStain,
    });
  }

  // Neon streaks: faint coloured reflections along the streets.
  for (const streak of plan.neonStreaks) {
    const a = P(streak.x, streak.z);
    const b = streak.axis === 'x'
      ? P(streak.x + streak.len, streak.z)
      : P(streak.x, streak.z + streak.len);
    ops.push({
      kind: 'line',
      x1: a.x, y1: a.y, x2: b.x, y2: b.y,
      width: streak.width * S,
      style: hexToRgba(streak.color, streak.alpha),
    });
  }

  // Blend band: fade the disc edge into the wasteland tone, so the city
  // circle meets the plain with no hard edge. Drawn after the streets,
  // before the station ring (which stays crisp — it is where you spawn).
  ops.push({
    kind: 'radial',
    x: centre.x,
    y: centre.y,
    r: plan.blend.to * S,
    stops: [
      [plan.blend.from / plan.blend.to, hexToRgba(TERRAIN_PALETTE.wasteBase, 0)],
      [1, hexToRgba(TERRAIN_PALETTE.wasteBase, 1)],
    ],
  });

  // Station ring: a paved band under the train loop + a pad at the
  // station itself, so the spawn ground reads as a station forecourt.
  ops.push({
    kind: 'ring',
    x: centre.x, y: centre.y,
    r: plan.stationRing.r * S,
    width: plan.stationRing.width * S,
    style: lightenHex(city.ground, 0.2),
  });
  for (const edge of [-8, 8]) {
    ops.push({
      kind: 'ring',
      x: centre.x, y: centre.y,
      r: (plan.stationRing.r + edge) * S,
      width: 2,
      style: TERRAIN_PALETTE.curb,
    });
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const p1 = P(city.cx + Math.cos(a) * (plan.stationRing.r - 8), city.cz + Math.sin(a) * (plan.stationRing.r - 8));
    const p2 = P(city.cx + Math.cos(a) * (plan.stationRing.r + 8), city.cz + Math.sin(a) * (plan.stationRing.r + 8));
    ops.push({ kind: 'line', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, width: 1, style: TERRAIN_PALETTE.curb });
  }
  if (plan.station) {
    const sp = P(plan.station.x, plan.station.z);
    ops.push({ kind: 'circle', x: sp.x, y: sp.y, r: 10 * S, style: '#33291a' });
    ops.push({ kind: 'ring', x: sp.x, y: sp.y, r: 10 * S, width: 2, style: TERRAIN_PALETTE.stationGold });
  }
  // Station crosswalk: a zebra across the ring road at the station, drawn
  // after the pad so it reads on top of it. The ring road runs north-south
  // here (tangent at angle 0), so the bars run east-west (radial), spaced
  // across the road. This is the crosswalk the walker spawns on.
  if (plan.stationCrosswalk) {
    for (let i = 0; i < 8; i++) {
      const across = -5.25 + i * 1.5;
      const p = P(plan.stationCrosswalk.x, plan.stationCrosswalk.z + across);
      ops.push({ kind: 'rect', x: p.x, y: p.y, w: 3.2 * S, h: 0.6 * S, style: TERRAIN_PALETTE.crosswalk });
    }
  }

  return ops;
}

// --- wasteland plan (tileable) ----------------------------------------------

export function makeWastelandPlan(seed = BLADE_RUNNER_SEED) {
  const rng = mulberry32(hashSeed(`${seed}-WASTELAND`));
  const plan = {
    tileMeters: WASTE_TILE_METERS,
    size: WASTE_TILE_SIZE,
    base: TERRAIN_PALETTE.wasteBase,
    cracks: [],
    ashDrifts: [],
    scorch: [],
    speckle: [],
    streaks: [],
  };
  // Crack network: jagged random walks in tile-unit coords [0, 1).
  for (let i = 0; i < 26; i++) {
    let u = rng();
    let v = rng();
    let heading = rng() * Math.PI * 2;
    const pts = [[u, v]];
    const steps = 5 + Math.floor(rng() * 4);
    for (let s = 0; s < steps; s++) {
      heading += (rng() - 0.5) * 1.6;
      const len = 0.02 + rng() * 0.03;
      u += Math.cos(heading) * len;
      v += Math.sin(heading) * len;
      pts.push([u, v]);
    }
    plan.cracks.push({ pts });
  }
  for (let i = 0; i < 14; i++) {
    plan.ashDrifts.push({
      u: rng(), v: rng(),
      r: 0.04 + rng() * 0.08,
      tone: rng() < 0.5 ? TERRAIN_PALETTE.wasteAsh : TERRAIN_PALETTE.wasteAshSoft,
      alpha: 0.1 + rng() * 0.08,
    });
  }
  for (let i = 0; i < 8; i++) {
    plan.scorch.push({ u: rng(), v: rng(), r: 0.03 + rng() * 0.06, alpha: 0.5 + rng() * 0.2 });
  }
  for (let i = 0; i < 220; i++) {
    plan.speckle.push({
      u: rng(), v: rng(),
      r: 0.002 + rng() * 0.003,
      light: rng() < 0.5,
    });
  }
  // Wind-blown ash streaks.
  for (let i = 0; i < 16; i++) {
    const angle = rng() * Math.PI;
    const len = 0.08 + rng() * 0.16;
    plan.streaks.push({
      u: rng(), v: rng(),
      du: Math.cos(angle) * len,
      dv: Math.sin(angle) * len,
      width: 0.004 + rng() * 0.004,
    });
  }
  return plan;
}

// Shift one draw op by (dx, dy) px — used to wrap tile ops across edges.
// Exported so tests can verify the tile's periodicity exactly.
export function shiftOp(op, dx, dy) {
  switch (op.kind) {
    case 'rect':
    case 'circle':
    case 'ellipse':
    case 'radial':
      return { ...op, x: op.x + dx, y: op.y + dy };
    case 'ring':
      return { ...op, x: op.x + dx, y: op.y + dy };
    case 'line':
      return { ...op, x1: op.x1 + dx, y1: op.y1 + dy, x2: op.x2 + dx, y2: op.y2 + dy };
    case 'polyline':
      return { ...op, pts: op.pts.map(([x, y]) => [x + dx, y + dy]) };
    default:
      return { ...op };
  }
}

export function opBBox(op) {
  switch (op.kind) {
    case 'rect':
      return { x0: op.x - op.w / 2, y0: op.y - op.h / 2, x1: op.x + op.w / 2, y1: op.y + op.h / 2 };
    case 'circle':
    case 'radial':
      return { x0: op.x - op.r, y0: op.y - op.r, x1: op.x + op.r, y1: op.y + op.r };
    case 'ellipse':
      return { x0: op.x - op.rx, y0: op.y - op.ry, x1: op.x + op.rx, y1: op.y + op.ry };
    case 'ring':
      return { x0: op.x - op.r, y0: op.y - op.r, x1: op.x + op.r, y1: op.y + op.r };
    case 'line': {
      return {
        x0: Math.min(op.x1, op.x2), y0: Math.min(op.y1, op.y2),
        x1: Math.max(op.x1, op.x2), y1: Math.max(op.y1, op.y2),
      };
    }
    case 'polyline': {
      const xs = op.pts.map(([x]) => x);
      const ys = op.pts.map(([, y]) => y);
      return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    }
    default:
      return { x0: 0, y0: 0, x1: 0, y1: 0 };
  }
}

// Every wrap mirrored in every edge (house rule): any op whose bbox comes
// within MARGIN of a tile edge is copied shifted by a full tile in the
// matching direction(s), so the pattern continues seamlessly across the
// repeat — cracks that leave the right edge re-enter at the left.
const WRAP_MARGIN = 24;

export function wasteDrawList(plan, size = WASTE_TILE_SIZE) {
  const P = (u, v) => wasteUnitToCanvas(u, v, size);
  const ops = [];
  ops.push({ kind: 'fill', style: plan.base });
  for (const d of plan.ashDrifts) {
    const p = P(d.u, d.v);
    ops.push({
      kind: 'radial',
      x: p.x, y: p.y, r: d.r * size,
      stops: [[0, hexToRgba(d.tone, d.alpha)], [1, hexToRgba(d.tone, 0)]],
    });
  }
  for (const s of plan.scorch) {
    const p = P(s.u, s.v);
    ops.push({
      kind: 'radial',
      x: p.x, y: p.y, r: s.r * size,
      stops: [[0, hexToRgba(TERRAIN_PALETTE.wasteScorch, s.alpha)], [1, hexToRgba(TERRAIN_PALETTE.wasteScorch, 0)]],
    });
  }
  for (const crack of plan.cracks) {
    ops.push({
      kind: 'polyline',
      pts: crack.pts.map(([u, v]) => {
        const p = P(u, v);
        return [p.x, p.y];
      }),
      width: 2,
      style: TERRAIN_PALETTE.wasteCrack,
    });
  }
  for (const dot of plan.speckle) {
    const p = P(dot.u, dot.v);
    ops.push({
      kind: 'circle',
      x: p.x, y: p.y, r: dot.r * size,
      style: hexToRgba(dot.light ? TERRAIN_PALETTE.wasteSpeckleLight : TERRAIN_PALETTE.wasteSpeckleDark, 0.5),
    });
  }
  for (const streak of plan.streaks) {
    const a = P(streak.u, streak.v);
    const b = P(streak.u + streak.du, streak.v + streak.dv);
    ops.push({
      kind: 'line',
      x1: a.x, y1: a.y, x2: b.x, y2: b.y,
      width: Math.max(1, streak.width * size),
      style: hexToRgba(TERRAIN_PALETTE.wasteAsh, 0.12),
    });
  }

  // Wrap expansion: copy every near-edge op across the matching edge(s).
  const base = ops.slice(1); // the fill never wraps
  const extra = [];
  for (const op of base) {
    const bb = opBBox(op);
    const shifts = [];
    if (bb.x0 < WRAP_MARGIN) shifts.push([size, 0]);
    if (bb.x1 > size - WRAP_MARGIN) shifts.push([-size, 0]);
    if (bb.y0 < WRAP_MARGIN) shifts.push([0, size]);
    if (bb.y1 > size - WRAP_MARGIN) shifts.push([0, -size]);
    // Corners need the diagonal copy too.
    if (bb.x0 < WRAP_MARGIN && bb.y0 < WRAP_MARGIN) shifts.push([size, size]);
    if (bb.x0 < WRAP_MARGIN && bb.y1 > size - WRAP_MARGIN) shifts.push([size, -size]);
    if (bb.x1 > size - WRAP_MARGIN && bb.y0 < WRAP_MARGIN) shifts.push([-size, size]);
    if (bb.x1 > size - WRAP_MARGIN && bb.y1 > size - WRAP_MARGIN) shifts.push([-size, -size]);
    for (const [dx, dy] of shifts) extra.push(shiftOp(op, dx, dy));
  }
  return [ops[0], ...base, ...extra];
}

// --- ruin ground: scorch + ash around the wrecks ----------------------------
// Dead refineries and burnt hulls scorch the plain; rubble mounds and
// collapsed towers leave pale ash drifts. World coords, for instanced
// flat discs in the scene (y just above the wasteland plane).

export function makeRuinGround(ruins, seed = BLADE_RUNNER_SEED) {
  const scorch = [];
  const ash = [];
  for (const r of ruins) {
    if (r.type === 'dead-refinery' || r.type === 'burnt-hull') {
      scorch.push({ x: r.x, z: r.z, r: r.w * 0.9 });
    } else {
      ash.push({ x: r.x, z: r.z, rx: r.w * 0.8, rz: r.w * 0.5, rot: r.rot });
    }
  }
  // Floor patches (Dec 6): Merlin's mosaic + ash photos as flat
  // ground surfaces in the wasteland — mosaic on the floors of
  // fallen structures (rubble mounds, collapsed towers), ash on the
  // charred ground by the burnt wrecks (refineries, hulls). Eight
  // of each, seeded, so a later batch adds patch kinds by extending
  // the host list, not by touching this function. These are floor
  // extras, outside the ruin 50 — they wear the ground, not the
  // ruin objects.
  const rng = mulberry32(hashSeed(`${seed}-RUIN-GROUND-PATCHES`));
  const patches = [];
  const hosts = [
    [ruins.filter((r) => r.type === 'rubble-mound' || r.type === 'collapsed-tower'), 'blade-runner-floor-mosaic'],
    [ruins.filter((r) => r.type === 'dead-refinery' || r.type === 'burnt-hull'), 'blade-runner-floor-ash'],
  ];
  for (const [list, texture] of hosts) {
    const pool = list.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (const host of pool.slice(0, 8)) {
      const r = 6 + rng() * 6;
      const a = rng() * Math.PI * 2;
      const d = host.w * 0.5 + r * 0.5 + 2;
      patches.push({ x: host.x + Math.cos(a) * d, z: host.z + Math.sin(a) * d, r, texture });
    }
  }
  return { scorch, ash, patches };
}

// --- the whole terrain, deterministic ---------------------------------------

export function makeTerrain(seed = BLADE_RUNNER_SEED) {
  return {
    seed,
    cities: CITIES.map((city) => ({
      key: city.key,
      plan: makeStreetPlan(city, seed),
    })),
    wasteland: makeWastelandPlan(seed),
  };
}
