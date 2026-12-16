// lib/nyc/city.js — deterministic chunk generator for the NYC
// mirror (Phases 0-4: buildings inset for Phase 2 sidewalks,
// outer roads both ways for Phase 3 traffic, walk-in landmark
// solids from interiors.js). Geography lives in ./geography.js, the
// subway graph in ./subway.js; this module turns that data into
// per-chunk buildings / trees / roads / water / park ground that
// the renderer and collision share, so they can never disagree.
//
// Manhattan uses the true 1811 proportions (avenues 10 m, streets
// 6 m, blocks 54 x 20 m at mirror scale, Broadway diagonal cut
// through, pre-grid angled web south of Houston). Each outer
// borough has its own grid angle and fabric: Brooklyn brownstone /
// limestone / warehouse, Queens brick elevator + garden apartments,
// Bronx art-deco walkups, Staten Island detached houses, New Jersey
// backdrop towers. Most buildings are LOW (research: only 0.82%
// pass 100 ft) with tower clusters downtown, midtown, Downtown
// Brooklyn, Long Island City and Jersey City.
import {
  NYC_AVENUES, NYC_CHUNK_M, NYC_FAR_RADIUS, NYC_GRID, NYC_HEIGHT_SCALE,
  NYC_LANDMARKS, NYC_STREAM_RADIUS, broadwayDistance, broadwayXAtZ,
  isWaterZone, nycZone, parkAt, streetNumberAtZ, streetZ, streetWidthM,
} from './geography.js';
import { allInteriorSolids, isWalkInLandmark } from './interiors.js';
export * from './geography.js';

function seedInt(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Fabric per zone: real-metre height range (pre x0.55), shape mix.
const FABRIC = {
  downtown: { h: [14, 92], shapes: ['loft', 'loft', 'setback', 'glass', 'walkup'], skip: 0.05 },
  'lower-grid': { h: [12, 78], shapes: ['loft', 'walkup', 'setback', 'glass', 'brownstone'], skip: 0.05 },
  midtown: { h: [14, 108], shapes: ['setback', 'glass', 'slab', 'setback', 'loft'], skip: 0.04 },
  upper: { h: [10, 46], shapes: ['brownstone', 'walkup', 'walkup', 'slab', 'limestone'], skip: 0.06 },
  harlem: { h: [9, 36], shapes: ['brownstone', 'brownstone', 'walkup', 'limestone'], skip: 0.08 },
  uptown: { h: [9, 40], shapes: ['walkup', 'brownstone', 'walkup', 'slab'], skip: 0.08 },
  brooklyn: { h: [8, 34], shapes: ['brownstone', 'limestone', 'brownstone', 'walkup', 'warehouse'], skip: 0.09 },
  queens: { h: [8, 30], shapes: ['queens-brick', 'garden-apartment', 'queens-brick', 'walkup'], skip: 0.1 },
  bronx: { h: [9, 38], shapes: ['bronx-deco', 'walkup', 'bronx-deco', 'walkup'], skip: 0.08 },
  'staten-island': { h: [6, 12], shapes: ['staten-house'], skip: 0.34 },
  'new-jersey': { h: [9, 62], shapes: ['jersey-tower', 'slab', 'walkup', 'glass'], skip: 0.12 },
};
// Tower clusters: [x, z, radius, extra real metres at centre].
const CLUSTERS = [
  [-40, 140, 300, 190], // Lower Manhattan
  [0, streetZ(42), 430, 210], // Midtown
  [-60, streetZ(57), 240, 150], // Billionaires' Row
  [615, 130, 300, 150], // Downtown Brooklyn
  [585, streetZ(44), 320, 160], // Long Island City
  [-645, 60, 320, 170], // Jersey City
  [1500, -1400, 360, 60], // Flushing
  [90, -4500, 420, 40], // Grand Concourse
];
function clusterBoost(x, z) {
  let boost = 0;
  for (const [cx, cz, r, extra] of CLUSTERS) {
    const d = Math.hypot(x - cx, z - cz);
    if (d < r) boost = Math.max(boost, extra * (1 - d / r));
  }
  return boost;
}
function buildingHeight(zone, x, z, rand) {
  const f = FABRIC[zone] || FABRIC.brooklyn;
  const roll = Math.pow(rand(), 3.1); // most low, few tall (0.82% over 100 ft)
  const real = f.h[0] + roll * (f.h[1] - f.h[0]) + clusterBoost(x, z) * Math.pow(rand(), 2.8);
  return real * NYC_HEIGHT_SCALE;
}
function pickShape(zone, hScaled, x, rand) {
  const f = FABRIC[zone] || FABRIC.brooklyn;
  if (hScaled > 55) return zone === 'new-jersey' ? 'jersey-tower' : (rand() < 0.55 ? 'glass' : 'setback');
  if (zone === 'brooklyn' && x < 600 && rand() < 0.45) return 'warehouse'; // waterfront
  return f.shapes[Math.floor(rand() * f.shapes.length)];
}
const nearLandmark = (x, z, pad = 0) => NYC_LANDMARKS.some((L) =>
  L.shape !== 'plaza' && Math.hypot(L.x - x, L.z - z) < Math.max(L.w, L.d || 0) * 0.62 + 14 + pad);

// Outer-borough / pre-grid rotated grids. Each borough's street
// angle differs from Manhattan's — that difference is the mirror.
export const ROTATED_GRIDS = [
  { zone: 'downtown', angle: -0.32, pitchU: 46, pitchV: 22, lots: 2 },
  { zone: 'brooklyn', angle: -0.21, pitchU: 58, pitchV: 24, lots: 3 },
  { zone: 'queens', angle: 0.14, pitchU: 62, pitchV: 26, lots: 3 },
  { zone: 'bronx', angle: 0.18, pitchU: 56, pitchV: 24, lots: 3 },
  { zone: 'staten-island', angle: -0.35, pitchU: 64, pitchV: 34, lots: 2 },
  { zone: 'new-jersey', angle: 0.1, pitchU: 60, pitchV: 26, lots: 2 },
];
const GRID_ZONES = ['lower-grid', 'midtown', 'upper', 'harlem', 'uptown'];

function generateChunk(cx, cz, far) {
  const out = [];
  const x0 = cx * NYC_CHUNK_M; const z0 = cz * NYC_CHUNK_M;
  const x1 = x0 + NYC_CHUNK_M; const z1 = z0 + NYC_CHUNK_M;
  const inChunk = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;

  // Ground tiles: true water shapes (rivers, harbour, Atlantic)
  // and park green, sampled on a fixed world grid so neighbouring
  // chunks agree at the seams. Near 16 m, far 32 m.
  const tile = far ? 32 : 16;
  for (let tx = Math.floor(x0 / tile) * tile; tx < x1; tx += tile)
    for (let tz = Math.floor(z0 / tile) * tile; tz < z1; tz += tile) {
      const gx = tx + tile / 2; const gz = tz + tile / 2;
      if (!inChunk(gx, gz)) continue;
      const zone = nycZone(gx, gz);
      if (isWaterZone(zone)) out.push({ kind: 'water', x: gx, z: gz, w: tile + 0.4, d: tile + 0.4, zone, solid: false });
      else if (parkAt(gx, gz)) out.push({ kind: 'park-ground', x: gx, z: gz, w: tile + 0.4, d: tile + 0.4, zone, solid: false });
    }

  // Park trees (+ Staten Island yard trees below).
  if (!far) {
    const rand = rng32(seedInt(`NYC-trees-${cx},${cz}`));
    for (let i = 0; i < 42; i++) {
      const x = x0 + rand() * NYC_CHUNK_M; const z = z0 + rand() * NYC_CHUNK_M;
      if (parkAt(x, z)) out.push({ kind: 'tree', x, z, h: 7 + rand() * 6, w: 2.4, solid: true });
    }
  }

  // Manhattan 1811 grid: blocks between avenues and cross streets.
  const nSouth = Math.max(1, Math.floor(streetNumberAtZ(z1)) - 1);
  const nNorth = Math.ceil(streetNumberAtZ(z0)) + 1;
  for (let ai = 0; ai < NYC_AVENUES.length - 1; ai++) {
    const ax0 = NYC_AVENUES[ai].x; const ax1 = NYC_AVENUES[ai + 1].x;
    const blockCx = (ax0 + ax1) / 2;
    if (blockCx < x0 - 80 || blockCx > x1 + 80) continue;
    for (let n = nSouth; n <= nNorth; n++) {
      const blockCz = streetZ(n) - NYC_GRID.streetPitchM / 2; // between street n and n+1
      if (blockCz < z0 - 40 || blockCz > z1 + 40) continue;
      const zone = nycZone(blockCx, blockCz);
      if (!GRID_ZONES.includes(zone)) continue;
      const rand = rng32(seedInt(`NYC-block-${ai}-${n}`));
      if (!far) {
        // Road segments: cross street south of the block, avenue east.
        const sw = streetWidthM(n);
        if (inChunk(blockCx, streetZ(n))) out.push({ kind: 'road', x: blockCx, z: streetZ(n), w: NYC_GRID.avenuePitchM, d: sw, solid: false });
        if (inChunk(ax1, blockCz)) out.push({ kind: 'road', x: ax1, z: blockCz, w: NYC_GRID.avenueWidthM, d: NYC_GRID.streetPitchM, solid: false });
      }
      const lots = far ? 1 : 3;
      for (let lot = 0; lot < lots; lot++) {
        const lx = far ? blockCx : ax0 + 9 + (lot + 0.5) * (46 / lots); // 4 m sidewalks each side (Phase 2)
        const lz = blockCz;
        const skipRoll = rand(); const h = buildingHeight(zone, lx, lz, rand);
        const shape = pickShape(zone, h, lx, rand); const tone = rand();
        const waterTower = h > 18 && rand() < 0.32;
        if (!inChunk(lx, lz)) continue;
        if (skipRoll < (FABRIC[zone].skip || 0.06)) continue; // pocket park / lot
        if (broadwayDistance(lx, lz) < 13) continue; // Broadway diagonal cuts through
        if (nearLandmark(lx, lz)) continue;
        out.push({
          kind: 'building', x: lx, z: lz, rot: 0,
          w: far ? NYC_GRID.blockLengthM : 46 / lots - 1.2,
          d: far ? NYC_GRID.blockDepthM - 4 : 11, h, shape, zone, tone, waterTower, solid: true,
        });
      }
    }
  }
  // Broadway road ribbon through grid + downtown chunks.
  if (!far) {
    const midZ = (z0 + z1) / 2; const bx = broadwayXAtZ(midZ);
    if (bx > x0 - 30 && bx < x1 + 30 && midZ < 270 && midZ > -4350 && !parkAt(bx, midZ)) {
      const slope = (broadwayXAtZ(z0) - broadwayXAtZ(z1)) / NYC_CHUNK_M;
      out.push({ kind: 'road', x: bx, z: midZ, w: 11, d: NYC_CHUNK_M + 8, rot: -Math.atan(slope), solid: false });
    }
  }

  // Rotated borough grids (incl. pre-grid downtown).
  for (const grid of ROTATED_GRIDS) {
    const cos = Math.cos(grid.angle); const sin = Math.sin(grid.angle);
    const ccx = (x0 + x1) / 2; const ccz = (z0 + z1) / 2;
    // Chunk centre in grid-local (u, v); scan cells covering chunk.
    const cu = ccx * cos + ccz * sin; const cv = -ccx * sin + ccz * cos;
    const reach = 105;
    const iu0 = Math.floor((cu - reach) / grid.pitchU); const iu1 = Math.floor((cu + reach) / grid.pitchU);
    const iv0 = Math.floor((cv - reach) / grid.pitchV); const iv1 = Math.floor((cv + reach) / grid.pitchV);
    for (let iu = iu0; iu <= iu1; iu++) for (let iv = iv0; iv <= iv1; iv++) {
      const u = (iu + 0.5) * grid.pitchU; const v = (iv + 0.5) * grid.pitchV;
      const cellX = u * cos - v * sin; const cellZ = u * sin + v * cos;
      const rand = rng32(seedInt(`NYC-${grid.zone}-${iu},${iv}`));
      if (!far && nycZone(cellX, cellZ) === grid.zone) {
        const rv = v + grid.pitchV / 2;
        const rx = u * cos - rv * sin; const rz = u * sin + rv * cos;
        if (inChunk(rx, rz)) out.push({ kind: 'road', x: rx, z: rz, w: grid.pitchU, d: 8, rot: grid.angle, solid: false });
        const ru = u + grid.pitchU / 2;
        const vx = ru * cos - v * sin; const vz = ru * sin + v * cos;
        if (inChunk(vx, vz)) out.push({ kind: 'road', x: vx, z: vz, w: 8, d: grid.pitchV, rot: grid.angle, solid: false });
      }
      const lots = far ? 1 : grid.lots;
      for (let lot = 0; lot < lots; lot++) {
        const lotU = u + (far ? 0 : (lot - (lots - 1) / 2) * ((grid.pitchU - 12) / lots));
        const lx = lotU * cos - v * sin; const lz = lotU * sin + v * cos;
        const skipRoll = rand(); const h = buildingHeight(grid.zone, lx, lz, rand);
        const shape = pickShape(grid.zone, h, lx, rand); const tone = rand();
        const waterTower = h > 18 && rand() < 0.3; const yardTree = rand();
        if (!inChunk(lx, lz)) continue;
        if (nycZone(lx, lz) !== grid.zone) continue;
        if (skipRoll < (FABRIC[grid.zone].skip || 0.08)) {
          if (!far && grid.zone === 'staten-island' && yardTree < 0.8)
            out.push({ kind: 'tree', x: lx, z: lz, h: 6 + yardTree * 5, w: 2.4, solid: true });
          continue;
        }
        if (grid.zone === 'downtown' && broadwayDistance(lx, lz) < 12) continue;
        if (nearLandmark(lx, lz)) continue;
        out.push({
          kind: 'building', x: lx, z: lz, rot: grid.angle,
          w: far ? grid.pitchU - 10
            : Math.min((grid.pitchU - 12) / lots - 1.4, grid.zone === 'staten-island' ? 15 : 99),
          d: far ? grid.pitchV - 9 : grid.pitchV - 12, h, shape, zone: grid.zone, tone, waterTower, solid: true,
        });
      }
    }
  }
  return out;
}

export const nycChunkBuildings = (cx, cz) => generateChunk(cx, cz, false);
// Far-ring skyline impostors: one silhouette box per block/cell,
// coarse water/park tiles, no roads/trees/collision use.
export const nycFarChunkBuildings = (cx, cz) => generateChunk(cx, cz, true);

export function nycChunksAround(x, z, radius = NYC_STREAM_RADIUS) {
  const cx = Math.floor(x / NYC_CHUNK_M); const cz = Math.floor(z / NYC_CHUNK_M);
  const out = [];
  for (let dx = -radius; dx <= radius; dx++)
    for (let dz = -radius; dz <= radius; dz++) out.push([cx + dx, cz + dz]);
  return out;
}
export function nycFarChunksAround(x, z) {
  const cx = Math.floor(x / NYC_CHUNK_M); const cz = Math.floor(z / NYC_CHUNK_M);
  const out = [];
  for (let dx = -NYC_FAR_RADIUS; dx <= NYC_FAR_RADIUS; dx++)
    for (let dz = -NYC_FAR_RADIUS; dz <= NYC_FAR_RADIUS; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) <= NYC_STREAM_RADIUS) continue;
      out.push([cx + dx, cz + dz]);
    }
  return out;
}
export const nycLandmarkSolids = () => NYC_LANDMARKS
  .filter((L) => L.shape !== 'plaza' && !isWalkInLandmark(L.id))
  .map((L) => ({ x: L.x, z: L.z, w: L.shape === 'wheel' || L.shape === 'globe' ? 8 : L.w, d: L.d || L.w, rot: 0, solid: true }))
  .concat(allInteriorSolids());

// Solid collision, shared renderer<->physics. AABB in city-local
// space (grid-aligned, exact), OBB via local-frame transform for
// rotated borough/downtown frontages. Nothing invisible is solid;
// nothing solid is invisible; no barriers anywhere.
export function nycCollide(pos, radius, solids) {
  let { x, z } = pos;
  for (const s of solids) {
    if (!s.solid && s.kind) continue;
    const rot = s.rot || 0;
    const cos = Math.cos(rot); const sin = Math.sin(rot);
    let dx = x - s.x; let dz = z - s.z;
    // World -> solid-local frame.
    let lx = dx * cos + dz * sin; let lz = -dx * sin + dz * cos;
    const hw = (s.w || 4) / 2 + radius; const hd = (s.d || s.w || 4) / 2 + radius;
    if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
      if (hw - Math.abs(lx) < hd - Math.abs(lz)) lx = Math.sign(lx || 1) * hw;
      else lz = Math.sign(lz || 1) * hd;
      dx = lx * cos - lz * sin; dz = lx * sin + lz * cos;
      x = s.x + dx; z = s.z + dz;
    }
  }
  return { x, z };
}
// Swept movement: substep so fly/horse speed cannot tunnel walls.
export function nycMove(pos, delta, radius, solids) {
  const dist = Math.hypot(delta.x, delta.z);
  const steps = Math.max(1, Math.ceil(dist / 0.35));
  let cur = { x: pos.x, z: pos.z };
  for (let i = 1; i <= steps; i++) {
    const target = { x: pos.x + delta.x * (i / steps), z: pos.z + delta.z * (i / steps) };
    cur = nycCollide(target, radius, solids);
    // If pushed back to (near) the previous substep, we are against
    // a wall face-on; remaining substeps would only grind.
    if (Math.hypot(cur.x - target.x, cur.z - target.z) > dist / steps + radius) break;
  }
  return cur;
}
