// lib/nyc/street.js — Phases 2-3 data + simulation (Merlin Dec 16
// 2026, plan §7): DOT sidewalk zones with instanced furniture,
// pedestrians on sidewalk paths crossing zebras on the walk phase,
// and traffic on a lane graph derived from the grid (avenues and
// cross streets one-way alternating, Broadway two-way, outer
// boroughs on their own rotated grids). Pure + node-testable; the
// scene only renders what this module says. Signals share the one
// cycle clock from geography.js, so avenues get green waves and
// pedestrians cross with parallel traffic, the real city's logic.
import {
  NYC_AVENUES, NYC_CHUNK_M, NYC_GRID, broadwayXAtZ, crossStreetDir,
  isWaterZone, nycZone, parkAt, signalState, streetNumberAtZ, streetZ,
  streetWidthM,
} from './geography.js';
import { ROTATED_GRIDS } from './city.js';

function seedInt(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = Math.imul(t ^ (t >>> 7), 61 | t) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- DOT sidewalk zones (plan §1.7) ------------------------------
// Three zones from the curb: furnishing (lamps, hydrants, trees,
// shelters, docks), clear walking path (never blocked — the tests
// hold every solid furniture item out of it), building frontage
// (stoops, cafe tables, scaffold posts). Offsets are metres from
// the road centreline. Avenue roadway 10 m, sidewalks 4 m to the
// building face at 9 m. Cross streets: face at 7.5 m.
export const AVENUE_SIDEWALK = Object.freeze({
  roadHalf: 5, furnishing: 5.7, clear: Object.freeze([6.3, 8.1]),
  frontage: 8.55, face: 9, walkLine: 7.2,
});
export function crossSidewalk(n) {
  const roadHalf = streetWidthM(n) / 2;
  return {
    roadHalf, furnishing: roadHalf + 0.6,
    clear: [roadHalf + 1.2, 6.7], frontage: 7.1, face: 7.5,
    walkLine: roadHalf + 1.9,
  };
}
export const FURNITURE_KINDS = Object.freeze([
  'lamp', 'hydrant', 'basket', 'mailbox', 'bus-shelter', 'bike-dock',
  'scaffold-post', 'scaffold-roof', 'steam-stack', 'street-tree',
  'stoop', 'newsstand', 'cafe-table', 'subway-entrance',
]);
// Planned wrap paths (37-pack + 18-pack, art relayed Dec 16, not
// returned yet): wired by catalog path, procedural fallback until
// the art is back and verified. See NYC_DELIVERED_WRAPS in scene.
export const STREET_WRAP_CATALOG = Object.freeze({
  'bus-shelter': 'public/textures/nyc/nyc-street-furniture-row.jpg',
  'bike-dock': 'public/textures/nyc/nyc-bike-share-dock.jpg',
  'scaffold-roof': 'public/textures/nyc/nyc-scaffolding-shed.jpg',
  storefront: 'public/textures/nyc/nyc-bodega-storefront.jpg',
  marquee: 'public/textures/nyc/nyc-theatre-marquee-glow.jpg',
  'taxi-yellow': 'public/textures/nyc/nyc-taxi-side.jpg',
  'taxi-green': 'public/textures/nyc/nyc-green-boro-taxi-side.jpg',
  bus: 'public/textures/nyc/nyc-city-bus-side.jpg',
  truck: 'public/textures/nyc/nyc-delivery-truck-side.jpg',
  sidewalk: 'public/textures/nyc/nyc-sidewalk.jpg',
  asphalt: 'public/textures/nyc/nyc-asphalt-crosswalk.jpg',
  car: 'public/textures/nyc/nyc-generic-car-side.jpg',
  'signal-head': 'public/textures/nyc/nyc-signal-head.jpg',
});

const GRID_ZONES = ['lower-grid', 'midtown', 'upper', 'harlem', 'uptown'];
const isGridZone = (x, z) => GRID_ZONES.includes(nycZone(x, z));
// Avenues that border Central Park keep their sidewalks/traffic;
// avenues through the park do not exist there.
const parkAvenueBlocked = (ax, z) => {
  const p = parkAt(ax, z);
  return p && p.id === 'central-park';
};
const TRANSVERSE_STREETS = [65, 72, 79, 86, 96, 106, 110];

// ---- Phase 2: furniture + sidewalks + zebras + parked rows -------
// Deterministic per block segment, so chunk neighbours agree and
// collision (scene solids) matches the render exactly.
export function nycStreetChunk(cx, cz) {
  const out = [];
  const x0 = cx * NYC_CHUNK_M; const z0 = cz * NYC_CHUNK_M;
  const x1 = x0 + NYC_CHUNK_M; const z1 = z0 + NYC_CHUNK_M;
  const inChunk = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;
  const push = (item) => { if (inChunk(item.x, item.z)) out.push(item); };

  // Manhattan avenue segments (block between street n and n+1).
  const nSouth = Math.max(1, Math.floor(streetNumberAtZ(z1)) - 1);
  const nNorth = Math.ceil(streetNumberAtZ(z0)) + 1;
  NYC_AVENUES.forEach((avenue, ai) => {
    if (avenue.x < x0 - 30 || avenue.x > x1 + 30) return;
    for (let n = nSouth; n <= nNorth; n++) {
      const blockCz = streetZ(n) - NYC_GRID.streetPitchM / 2;
      if (blockCz < z0 - 40 || blockCz > z1 + 40) continue;
      if (!isGridZone(avenue.x + 12, blockCz) && !isGridZone(avenue.x - 12, blockCz)
        && !parkAt(avenue.x + 12, blockCz) && !parkAt(avenue.x - 12, blockCz)) continue;
      if (parkAvenueBlocked(avenue.x, blockCz)) continue;
      for (const side of [-1, 1]) {
        const rand = rng32(seedInt(`NYC-furn-${ai}-${n}-${side}`));
        const zone = nycZone(avenue.x + side * 14, blockCz);
        const parkSide = !!parkAt(avenue.x + side * 14, blockCz);
        const fx = avenue.x + side * AVENUE_SIDEWALK.furnishing;
        const gx = avenue.x + side * AVENUE_SIDEWALK.frontage;
        // Sidewalk slab (furnishing + clear + frontage in one strip).
        push({ kind: 'sidewalk', x: avenue.x + side * 7, z: blockCz, w: 4.1,
          d: NYC_GRID.streetPitchM, rot: 0, solid: false });
        // Lamps at both corners, furnishing zone.
        for (const dz of [-9.5, 9.5])
          push({ kind: 'lamp', x: fx, z: blockCz + dz, rot: 0, w: 0.35, d: 0.35, h: 6.2,
            solid: true, zone: 'furnishing' });
        if (rand() < 0.75)
          push({ kind: 'street-tree', x: fx, z: blockCz + (rand() - 0.5) * 10, rot: 0,
            w: 0.5, d: 0.5, h: 6 + rand() * 3, solid: true, zone: 'furnishing' });
        if (rand() < 0.55)
          push({ kind: 'hydrant', x: fx, z: blockCz + (rand() - 0.5) * 14, rot: 0,
            w: 0.45, d: 0.45, h: 0.75, solid: true, zone: 'furnishing' });
        if (rand() < 0.6)
          push({ kind: 'basket', x: fx, z: blockCz + (rand() - 0.5) * 14, rot: 0,
            w: 0.6, d: 0.6, h: 0.95, solid: true, zone: 'furnishing' });
        if (rand() < 0.3)
          push({ kind: 'mailbox', x: fx, z: blockCz + (rand() - 0.5) * 12, rot: 0,
            w: 0.65, d: 1.1, h: 1.25, solid: true, zone: 'furnishing' });
        if (n % 5 === 0 && !parkSide)
          push({ kind: 'bus-shelter', x: avenue.x + side * 5.6, z: blockCz + 4, rot: 0, w: 1.2, d: 5.5,
            h: 2.6, solid: true, zone: 'furnishing' });
        if (rand() < 0.16 && !parkSide)
          push({ kind: 'bike-dock', x: fx, z: blockCz - 5, rot: 0, w: 1.1, d: 7,
            h: 1.1, solid: true, zone: 'furnishing' });
        if (rand() < 0.1)
          push({ kind: 'newsstand', x: gx, z: blockCz + 7, rot: 0, w: 0.9, d: 3.2,
            h: 2.7, solid: true, zone: 'frontage' });
        if (rand() < 0.14 && !parkSide) {
          // Scaffolding shed: posts in furnishing + frontage, roof
          // over the clear path — you walk under it, path unblocked.
          for (const dz of [-7, -3.5, 0, 3.5, 7]) {
            push({ kind: 'scaffold-post', x: fx, z: blockCz + dz, rot: 0, w: 0.22,
              d: 0.22, h: 3.4, solid: true, zone: 'furnishing' });
            push({ kind: 'scaffold-post', x: gx, z: blockCz + dz, rot: 0, w: 0.22,
              d: 0.22, h: 3.4, solid: true, zone: 'frontage' });
          }
          push({ kind: 'scaffold-roof', x: avenue.x + side * 7.1, z: blockCz, rot: 0,
            w: 4.3, d: 15, h: 3.4, solid: false, zone: 'frontage' });
        }
        if (rand() < 0.13)
          push({ kind: 'steam-stack', x: avenue.x + side * 4.1, z: blockCz + (rand() - 0.5) * 12,
            rot: 0, w: 0.7, d: 0.7, h: 2.4, solid: false, zone: 'roadway' });
        if ((zone === 'upper' || zone === 'harlem') && rand() < 0.5)
          push({ kind: 'stoop', x: gx, z: blockCz + (rand() - 0.5) * 8, rot: 0,
            w: 0.9, d: 2.4, h: 1.1, solid: true, zone: 'frontage' });
        if ((zone === 'midtown' || zone === 'lower-grid') && rand() < 0.3)
          push({ kind: 'cafe-table', x: gx, z: blockCz + (rand() - 0.5) * 10, rot: 0,
            w: 0.85, d: 0.85, h: 0.8, solid: true, zone: 'frontage' });
        // Parked row at the curb (solid), gaps at corners/hydrants.
        for (let pz = blockCz - 8.5; pz <= blockCz + 8.5; pz += 5.6) {
          if (rand() < 0.22) continue;
          push({ kind: 'parked-car', x: avenue.x + side * 3.85, z: pz, rot: 0,
            w: 1.9, d: 4.6, h: 1.5, solid: true, zone: 'roadway', tone: rand() });
        }
        // Double-parked delivery truck — the most honest detail.
        if (rand() < 0.1 && !parkSide)
          push({ kind: 'double-parked-truck', x: avenue.x + side * 3.3, z: blockCz,
            rot: 0, w: 2.2, d: 7.5, h: 3.1, solid: true, zone: 'roadway', tone: rand() });
      }
    }
  });

  // Manhattan cross-street segments + intersections (zebras).
  for (let ai = 0; ai < NYC_AVENUES.length; ai++) {
    const avenue = NYC_AVENUES[ai];
    for (let n = nSouth; n <= nNorth; n++) {
      const iz = streetZ(n);
      if (!inChunk(avenue.x, iz)) continue;
      if (!isGridZone(avenue.x, iz) && !parkAt(avenue.x, iz)) continue;
      if (parkAvenueBlocked(avenue.x, iz)) continue;
      const sw = crossSidewalk(n);
      // Zebra stripes: across the avenue (both sides of the cross
      // street) and across the cross street (both sides of avenue).
      for (const sz of [-1, 1]) for (let s = -4; s <= 4; s += 1.6)
        push({ kind: 'zebra', x: avenue.x + s, z: iz + sz * sw.walkLine, w: 0.85,
          d: 2.6, rot: 0, solid: false });
      for (const sx of [-1, 1]) for (let s = -2.4; s <= 2.4; s += 1.6)
        push({ kind: 'zebra', x: avenue.x + sx * AVENUE_SIDEWALK.walkLine, z: iz + s,
          w: 2.6, d: 0.85, rot: 0, solid: false });
    }
    if (ai >= NYC_AVENUES.length - 1) continue;
    const blockCx = (avenue.x + NYC_AVENUES[ai + 1].x) / 2;
    for (let n = nSouth; n <= nNorth; n++) {
      const iz = streetZ(n);
      if (blockCx < x0 - 40 || blockCx > x1 + 40 || iz < z0 - 20 || iz > z1 + 20) continue;
      const zone = nycZone(blockCx, iz - 12);
      if (!GRID_ZONES.includes(zone) && !parkAt(blockCx, iz - 12)) continue;
      if (parkAt(blockCx, iz) && !TRANSVERSE_STREETS.includes(n)) continue;
      const sw = crossSidewalk(n);
      for (const side of [-1, 1]) {
        const rand = rng32(seedInt(`NYC-xfurn-${ai}-${n}-${side}`));
        push({ kind: 'sidewalk', x: blockCx, z: iz + side * (sw.roadHalf + 1.35),
          w: NYC_GRID.avenuePitchM, d: 2.9, rot: 0, solid: false });
        const fz = iz + side * sw.furnishing;
        if (rand() < 0.6)
          push({ kind: 'street-tree', x: blockCx + (rand() - 0.5) * 30, z: fz, rot: 0,
            w: 0.5, d: 0.5, h: 6 + rand() * 3, solid: true, zone: 'furnishing' });
        if (rand() < 0.4)
          push({ kind: 'basket', x: blockCx + (rand() - 0.5) * 34, z: fz, rot: 0,
            w: 0.6, d: 0.6, h: 0.95, solid: true, zone: 'furnishing' });
        if (rand() < 0.35)
          push({ kind: 'hydrant', x: blockCx + (rand() - 0.5) * 34, z: fz, rot: 0,
            w: 0.45, d: 0.45, h: 0.75, solid: true, zone: 'furnishing' });
        // Stoops on brownstone frontage, clear path kept clear.
        if (['upper', 'harlem', 'lower-grid'].includes(zone))
          for (let lx = blockCx - 20; lx <= blockCx + 20; lx += 15.3)
            if (rand() < 0.7)
              push({ kind: 'stoop', x: lx, z: iz + side * sw.frontage, rot: 0,
                w: 2.4, d: 0.85, h: 1.1, solid: true, zone: 'frontage' });
        // Parked row along the cross street.
        for (let px = blockCx - 24; px <= blockCx + 24; px += 5.6) {
          if (rand() < 0.3) continue;
          push({ kind: 'parked-car', x: px, z: iz + side * (sw.roadHalf - 1.05),
            rot: Math.PI / 2, w: 1.9, d: 4.6, h: 1.5, solid: true,
            zone: 'roadway', tone: rand() });
        }
      }
    }
  }

  // Outer boroughs + pre-grid downtown: furniture along the rotated
  // grid roads, same DOT zones in grid-local terms.
  for (const grid of ROTATED_GRIDS) {
    const cos = Math.cos(grid.angle); const sin = Math.sin(grid.angle);
    const ccx = (x0 + x1) / 2; const ccz = (z0 + z1) / 2;
    const cu = ccx * cos + ccz * sin; const cv = -ccx * sin + ccz * cos;
    const reach = 115;
    const iu0 = Math.floor((cu - reach) / grid.pitchU); const iu1 = Math.floor((cu + reach) / grid.pitchU);
    const iv0 = Math.floor((cv - reach) / grid.pitchV); const iv1 = Math.floor((cv + reach) / grid.pitchV);
    const toWorld = (u, v) => ({ x: u * cos - v * sin, z: u * sin + v * cos });
    for (let iu = iu0; iu <= iu1; iu++) for (let iv = iv0; iv <= iv1; iv++) {
      const rand = rng32(seedInt(`NYC-ofurn-${grid.zone}-${iu},${iv}`));
      // Road lines on cell boundaries; sidewalk strip each side.
      const roadV = (iv + 1) * grid.pitchV; const roadU = (iu + 1) * grid.pitchU;
      const midU = (iu + 0.5) * grid.pitchU; const midV = (iv + 0.5) * grid.pitchV;
      const centre = toWorld(midU, midV);
      if (nycZone(centre.x, centre.z) !== grid.zone) continue;
      for (const side of [-1, 1]) {
        const sw = toWorld(midU, roadV + side * 5.0);
        push({ kind: 'sidewalk', x: sw.x, z: sw.z, w: grid.pitchU, d: 2.1,
          rot: grid.angle, solid: false });
        const f = toWorld(midU + (rand() - 0.5) * grid.pitchU * 0.7, roadV + side * 4.55);
        if (rand() < 0.8)
          push({ kind: 'lamp', x: f.x, z: f.z, rot: grid.angle, w: 0.35, d: 0.35,
            h: 6, solid: true, zone: 'furnishing' });
        if (rand() < 0.55) {
          const t = toWorld(midU + (rand() - 0.5) * grid.pitchU * 0.7, roadV + side * 4.55);
          push({ kind: 'street-tree', x: t.x, z: t.z, rot: grid.angle, w: 0.5,
            d: 0.5, h: 6 + rand() * 3, solid: true, zone: 'furnishing' });
        }
        if (rand() < 0.35) {
          const b = toWorld(midU + (rand() - 0.5) * grid.pitchU * 0.7, roadV + side * 4.55);
          push({ kind: rand() < 0.5 ? 'basket' : 'hydrant', x: b.x, z: b.z,
            rot: grid.angle, w: 0.6, d: 0.6, h: 0.9, solid: true, zone: 'furnishing' });
        }
        if (grid.zone === 'brooklyn' && rand() < 0.6) {
          const s = toWorld(midU, roadV + side * 5.9);
          push({ kind: 'stoop', x: s.x, z: s.z, rot: grid.angle, w: 2.4, d: 0.85,
            h: 1.1, solid: true, zone: 'frontage' });
        }
        for (let pu = midU - grid.pitchU / 2 + 6; pu < midU + grid.pitchU / 2 - 4; pu += 5.8) {
          if (rand() < 0.38) continue;
          const p = toWorld(pu, roadV + side * 2.95);
          push({ kind: 'parked-car', x: p.x, z: p.z, rot: grid.angle + Math.PI / 2,
            w: 1.9, d: 4.6, h: 1.5, solid: true, zone: 'roadway', tone: rand() });
        }
      }
      // Zebras at the grid intersection corner of this cell.
      const corner = toWorld(roadU, roadV);
      if (inChunk(corner.x, corner.z))
        for (let s = -2.4; s <= 2.4; s += 1.6) {
          const a = toWorld(roadU + s, roadV - 5.3);
          push({ kind: 'zebra', x: a.x, z: a.z, w: 0.85, d: 2.4, rot: grid.angle, solid: false });
          const b = toWorld(roadU - 5.3, roadV + s);
          push({ kind: 'zebra', x: b.x, z: b.z, w: 2.4, d: 0.85, rot: grid.angle, solid: false });
        }
    }
  }
  return out;
}

// Clear-path proof helper: is a solid item inside a clear band?
// Manhattan avenue/cross bands checked exactly; outer items carry
// their zone tag from placement (furnishing/frontage only).
export function furnitureBlocksClearPath(item) {
  if (!item.solid) return false;
  if (item.zone && item.zone !== 'clear') {
    // Verify the tag against Manhattan geometry where it applies.
    for (const avenue of NYC_AVENUES) {
      const off = Math.abs(item.x - avenue.x);
      if (off < 12 && isGridZone(item.x, item.z)) {
        const [a, b] = AVENUE_SIDEWALK.clear;
        if (off + (item.w || 0.5) / 2 > a && off - (item.w || 0.5) / 2 < b
          && Math.abs(item.z - streetZ(Math.round(streetNumberAtZ(item.z)))) > 7)
          return true;
      }
    }
    return false;
  }
  return true;
}

// ---- Signals: mast arms + pedestrian heads -----------------------
// One shared cycle (geography.signalState): avenue green, then
// cross green, green-wave offset by street number. Pedestrian
// walk runs with parallel traffic; don't-walk otherwise.
export function pedWalkState(timeS, streetNumber, crossing) {
  const s = signalState(timeS, streetNumber);
  if (crossing === 'cross-street') // walking parallel to the avenue
    return s.avenue === 'green' && s.phase < 11 ? 'walk' : 'dont-walk';
  return s.cross === 'green' && s.phase < 22 ? 'walk' : 'dont-walk';
}
export function nycSignalsAround(x, z, radius = 300) {
  const out = [];
  const nC = Math.round(streetNumberAtZ(z));
  NYC_AVENUES.forEach((avenue, ai) => {
    if (Math.abs(avenue.x - x) > radius) return;
    for (let n = Math.max(1, nC - 14); n <= nC + 14; n++) {
      const iz = streetZ(n);
      if (Math.abs(iz - z) > radius) continue;
      if (!isGridZone(avenue.x, iz) && !parkAt(avenue.x, iz)) continue;
      if (parkAvenueBlocked(avenue.x, iz)) continue;
      // Mast arm for avenue traffic (approach corner), one for
      // cross traffic, ped heads on two corners.
      out.push({ x: avenue.x + 6.2, z: iz + 6.2, rot: 0, axis: 'avenue', street: n, ai });
      out.push({ x: avenue.x - 6.2, z: iz - 6.2, rot: Math.PI, axis: 'avenue', street: n, ai });
      out.push({ x: avenue.x + 6.2, z: iz - 6.2, rot: Math.PI / 2, axis: 'cross', street: n, ai });
      out.push({ x: avenue.x - 6.2, z: iz + 6.2, rot: -Math.PI / 2, axis: 'cross', street: n, ai });
    }
  });
  return out;
}
export function signalColour(timeS, signal) {
  const s = signalState(timeS, signal.street);
  return signal.axis === 'avenue' ? s.avenue : s.cross;
}

// ---- Phase 3: lane graph + traffic -------------------------------
// Directed edges between intersection nodes. Manhattan: avenues
// one-way alternating (Park two-way), cross streets one-way
// alternating (wide streets two-way), Broadway two-way diagonal.
// Outer boroughs: rotated-grid roads, directions alternating by
// row/column parity. Vehicles never leave an edge, so never enter
// a building; they stop at red and queue behind each other.
export const TRAFFIC_CAPS = Object.freeze({
  midtown: 88, downtown: 72, 'lower-grid': 76, upper: 56, harlem: 48,
  uptown: 44, brooklyn: 54, queens: 44, bronx: 44, 'staten-island': 18,
  'new-jersey': 30, 'central-park': 26, 'battery-park': 40,
});
export const trafficCapFor = (x, z) => TRAFFIC_CAPS[nycZone(x, z)] || 0;

function manhattanNode(ai, n) {
  return { id: `m:${ai}:${n}`, x: NYC_AVENUES[ai].x, z: streetZ(n), ai, n, grid: 'manhattan' };
}
function manhattanEdgeValid(from, to) {
  const mx = (from.x + to.x) / 2; const mz = (from.z + to.z) / 2;
  if (parkAt(mx, mz) && parkAt(mx, mz).id === 'central-park') {
    // Border avenues and transverse streets only.
    const borderAve = Math.abs(mx - NYC_AVENUES[3].x) < 1 || Math.abs(mx - NYC_AVENUES[6].x) < 1;
    const transverse = from.n === to.n && TRANSVERSE_STREETS.includes(from.n);
    if (!borderAve && !transverse) return false;
  }
  const zone = nycZone(mx, mz);
  return GRID_ZONES.includes(zone) || zone === 'central-park';
}
export function outgoingEdges(node) {
  const edges = [];
  if (node.grid === 'manhattan') {
    const { ai, n } = node;
    const avenue = NYC_AVENUES[ai];
    const aveSteps = avenue.dir === 0 ? [1, -1] : [avenue.dir === -1 ? 1 : -1];
    for (const step of aveSteps) {
      const to = manhattanNode(ai, n + step);
      if (n + step >= 1 && manhattanEdgeValid(node, to))
        edges.push({ from: node, to, axis: 'avenue', street: to.n });
    }
    const cd = crossStreetDir(n);
    const crossSteps = cd === 0 ? [1, -1] : [cd];
    for (const step of crossSteps) {
      if (ai + step < 0 || ai + step >= NYC_AVENUES.length) continue;
      const to = manhattanNode(ai + step, n);
      if (manhattanEdgeValid(node, to))
        edges.push({ from: node, to, axis: 'cross', street: n });
    }
  } else {
    const grid = ROTATED_GRIDS.find((g) => g.zone === node.grid);
    if (!grid) return edges;
    // u-roads (along pitchU) direction alternates by row parity;
    // v-roads alternate by column parity.
    const uStep = node.iv % 2 === 0 ? 1 : -1;
    const vStep = node.iu % 2 === 0 ? 1 : -1;
    for (const [diu, div, axis] of [[uStep, 0, 'cross'], [-uStep, 0, 'cross-rev'],
      [0, vStep, 'avenue'], [0, -vStep, 'avenue-rev']]) {
      // Only the alternating direction is legal (one-way), except
      // every fifth road carries both ways like a wide street.
      const twoWay = axis.startsWith('cross') ? node.iv % 5 === 0 : node.iu % 5 === 0;
      if (axis.endsWith('-rev') && !twoWay) continue;
      const to = outerNode(grid, node.iu + diu, node.iv + div);
      const mx = (node.x + to.x) / 2; const mz = (node.z + to.z) / 2;
      if (nycZone(mx, mz) !== grid.zone) continue;
      edges.push({ from: node, to, axis: axis.startsWith('avenue') ? 'avenue' : 'cross',
        street: (node.iu + node.iv) * 3 });
    }
  }
  for (const e of edges) {
    e.dx = e.to.x - e.from.x; e.dz = e.to.z - e.from.z;
    e.len = Math.hypot(e.dx, e.dz);
    e.ux = e.dx / e.len; e.uz = e.dz / e.len;
    e.rx = -e.uz; e.rz = e.ux; // right-hand side of travel
  }
  return edges;
}
function outerNode(grid, iu, iv) {
  const cos = Math.cos(grid.angle); const sin = Math.sin(grid.angle);
  const u = iu * grid.pitchU; const v = iv * grid.pitchV;
  return { id: `o:${grid.zone}:${iu}:${iv}`, x: u * cos - v * sin,
    z: u * sin + v * cos, iu, iv, grid: grid.zone };
}
export function nearestTrafficNode(x, z) {
  const zone = nycZone(x, z);
  if (GRID_ZONES.includes(zone) || zone === 'central-park') {
    let ai = 0; let best = 1e9;
    NYC_AVENUES.forEach((a, i) => { const d = Math.abs(a.x - x); if (d < best) { best = d; ai = i; } });
    return manhattanNode(ai, Math.max(1, Math.round(streetNumberAtZ(z))));
  }
  const grid = ROTATED_GRIDS.find((g) => g.zone === zone);
  if (!grid) return null;
  const cos = Math.cos(grid.angle); const sin = Math.sin(grid.angle);
  const u = x * cos + z * sin; const v = -x * sin + z * cos;
  return outerNode(grid, Math.round(u / grid.pitchU), Math.round(v / grid.pitchV));
}
// Broadway two-way diagonal as its own lane path (vehicles run it
// end to end and despawn; turns on/off it are not modelled).
export function broadwayLanePoint(s, dir) {
  // s = metres south from 155th St along z; x from the diagonal.
  const z = streetZ(155) + s;
  const x = broadwayXAtZ(z) + dir * 1.9;
  const ahead = broadwayXAtZ(z + dir * 6);
  return { x, z, heading: Math.atan2(ahead - broadwayXAtZ(z), dir * 6) };
}
export const BROADWAY_LANE_LENGTH = 260 - streetZ(155);

const VEHICLE_TYPES = [
  // [type, manhattanWeight, outerWeight, length, cruise]
  ['taxi-yellow', 0.42, 0.04, 4.6, 11], ['taxi-green', 0.0, 0.2, 4.6, 11],
  ['car', 0.34, 0.52, 4.5, 11.5], ['bus', 0.1, 0.1, 11, 8.5],
  ['truck', 0.14, 0.14, 7.5, 9],
];
function pickVehicleType(rand, manhattan) {
  let roll = rand();
  for (const [type, mw, ow, len, cruise] of VEHICLE_TYPES) {
    roll -= manhattan ? mw : ow;
    if (roll <= 0) return { type, len, cruise };
  }
  return { type: 'car', len: 4.5, cruise: 11.5 };
}

let vehicleSeq = 0;
export function spawnVehicle(rand, px, pz) {
  const zone = nycZone(px, pz);
  const manhattan = GRID_ZONES.includes(zone) || zone === 'central-park';
  // Broadway gets its own share of Manhattan traffic.
  if (manhattan && rand() < 0.14) {
    const dir = rand() < 0.5 ? 1 : -1;
    const s = clamp((pz - streetZ(155)) + dir * (150 + rand() * 140), 0, BROADWAY_LANE_LENGTH);
    const t = pickVehicleType(rand, true);
    return { id: vehicleSeq++, broadway: true, dir, s, speed: t.cruise * 0.8,
      type: t.type, len: t.len, cruise: t.cruise, tone: rand(), x: 0, z: 0, heading: 0 };
  }
  for (let tries = 0; tries < 24; tries++) {
    const a = rand() * Math.PI * 2; const r = 130 + rand() * 150;
    const node = nearestTrafficNode(px + Math.cos(a) * r, pz + Math.sin(a) * r);
    if (!node) continue;
    const edges = outgoingEdges(node);
    if (!edges.length) continue;
    const edge = edges[Math.floor(rand() * edges.length)];
    const t = pickVehicleType(rand, manhattan);
    return { id: vehicleSeq++, edge, s: rand() * Math.max(1, edge.len - 15),
      lane: edge.axis === 'avenue' && edge.from.grid === 'manhattan'
        ? (rand() < 0.5 ? -1.6 : 1.6)
        : (edge.from.grid !== 'manhattan' ? 0.9 : streetWidthM(edge.street || 1) > 6 ? 1.55 : 0),
      speed: t.cruise * (0.6 + rand() * 0.4), type: t.type, len: t.len,
      cruise: t.cruise * (0.85 + rand() * 0.35), tone: rand(),
      x: 0, z: 0, heading: 0, offX: 0, offZ: 0, nextEdge: null };
  }
  return null;
}
function vehiclePose(v) {
  if (v.broadway) {
    const p = broadwayLanePoint(v.s, v.dir);
    v.x = p.x; v.z = p.z; v.heading = p.heading;
    return;
  }
  const e = v.edge;
  const tx = e.rx * v.lane; const tz = e.rz * v.lane;
  v.offX += (tx - v.offX) * 0.08; v.offZ += (tz - v.offZ) * 0.08;
  v.x = e.from.x + e.ux * v.s + v.offX;
  v.z = e.from.z + e.uz * v.s + v.offZ;
  v.heading = Math.atan2(e.ux, e.uz);
}
// Advance traffic. ctx: { timeS, player:{x,z}, crossing:[{x,z}] }
// Vehicles stop at red (never enter on red), queue behind the
// vehicle ahead on the same edge, and yield to anyone crossing in
// their lane corridor ahead. Returns vehicles still in the ring.
export function stepTraffic(vehicles, dt, ctx) {
  const rand = ctx.rand || Math.random;
  const out = [];
  for (const v of vehicles) {
    if (v.broadway) {
      // Broadway signals: treat cross-street phase at nearest street.
      const n = Math.max(1, Math.round(streetNumberAtZ(v.z || ctx.player.z)));
      const nextStreetZ = streetZ(v.dir > 0 ? n - 1 : n + 1);
      const distToLine = Math.abs((v.z || 0) - nextStreetZ) - 8;
      let target = v.cruise;
      if (signalState(ctx.timeS, n).avenue === 'red' && distToLine > 0 && distToLine < 26)
        target = Math.min(target, Math.max(0, distToLine * 0.55));
      v.speed += clamp(target - v.speed, -7 * dt, 3.2 * dt);
      v.s += v.dir * v.speed * dt;
      vehiclePose(v);
      if (v.s < -20 || v.s > BROADWAY_LANE_LENGTH + 20) continue;
      if (Math.hypot(v.x - ctx.player.x, v.z - ctx.player.z) > 340) continue;
      out.push(v); continue;
    }
    const e = v.edge;
    let target = v.cruise;
    const remaining = e.len - v.s;
    // Red light at the far node: stop before the crosswalk.
    const sig = signalState(ctx.timeS, e.street || 1);
    const colour = e.axis === 'avenue' ? sig.avenue : sig.cross;
    if (colour === 'red' && remaining > 7 && remaining < 34)
      target = Math.min(target, Math.max(0, (remaining - 9.5) * 0.6));
    // Queue behind the vehicle ahead on the same directed edge.
    for (const other of vehicles) {
      if (other === v || other.broadway || !other.edge) continue;
      if (other.edge.from.id === e.from.id && other.edge.to.id === e.to.id) {
        const gap = other.s - v.s - other.len;
        if (gap > 0 && gap < 16) target = Math.min(target, Math.max(0, (gap - 2.2) * 0.8));
      }
    }
    // Yield: player or pedestrian crossing in the lane ahead.
    const aheadX = v.x + e.ux * 4; const aheadZ = v.z + e.uz * 4;
    for (const c of ctx.crossing || []) {
      const dx = c.x - v.x; const dz = c.z - v.z;
      const along = dx * e.ux + dz * e.uz;
      const lateral = Math.abs(dx * e.rx + dz * e.rz);
      if (along > 2 && along < 20 && lateral < 2.6)
        target = Math.min(target, Math.max(0, (along - 5.5) * 0.7));
    }
    if (Math.hypot(aheadX - ctx.player.x, aheadZ - ctx.player.z) < 3) target = 0;
    v.speed += clamp(target - v.speed, -8 * dt, 3.4 * dt);
    if (v.speed < 0.01 && target === 0) v.speed = 0;
    v.s += v.speed * dt;
    if (v.s >= e.len) {
      // Choose the next legal edge at the node (straight preferred).
      const options = outgoingEdges(e.to);
      if (!options.length) continue; // end of the legal graph: despawn
      const straight = options.filter((o) => o.axis === e.axis
        && Math.abs(o.ux - e.ux) < 0.4 && Math.abs(o.uz - e.uz) < 0.4);
      const pool = straight.length && rand() < 0.72 ? straight : options;
      v.edge = pool[Math.floor(rand() * pool.length)];
      v.s = 0;
      if (v.edge.axis === 'avenue' && v.edge.from.grid === 'manhattan')
        v.lane = rand() < 0.5 ? -1.6 : 1.6;
      else v.lane = v.edge.from.grid === 'manhattan' ? 1.55 : 0.9;
    }
    vehiclePose(v);
    if (Math.hypot(v.x - ctx.player.x, v.z - ctx.player.z) > 340) continue;
    if (isWaterZone(nycZone(v.x, v.z))) continue; // never drive into a river
    out.push(v);
  }
  return out;
}
export function maintainTraffic(vehicles, rand, px, pz) {
  const cap = trafficCapFor(px, pz);
  let guard = 0;
  while (vehicles.length < cap && guard++ < cap * 2) {
    const v = spawnVehicle(rand, px, pz);
    if (!v) break;
    vehiclePose(v);
    vehicles.push(v);
  }
  return vehicles.slice(0, Math.max(cap, 0));
}

// ---- Phase 2: pedestrians on sidewalk paths ----------------------
// Corner-node graph: along-block edges on the clear path, crossing
// edges on the zebras. Crossing starts only on the walk phase.
export const PED_CAPS = Object.freeze({
  midtown: 72, downtown: 56, 'lower-grid': 60, upper: 42, harlem: 36,
  uptown: 32, brooklyn: 38, queens: 32, bronx: 32, 'staten-island': 14,
  'new-jersey': 20, 'central-park': 30, 'battery-park': 36,
});
export const pedCapFor = (x, z) => PED_CAPS[nycZone(x, z)] || 0;

function cornerNode(ai, n, sx, sz) {
  return { id: `c:${ai}:${n}:${sx}:${sz}`,
    x: NYC_AVENUES[ai].x + sx * AVENUE_SIDEWALK.walkLine,
    z: streetZ(n) + sz * crossSidewalk(n).walkLine, ai, n, sx, sz, grid: 'manhattan' };
}
function outerCorner(grid, iu, iv, su, sv) {
  const cos = Math.cos(grid.angle); const sin = Math.sin(grid.angle);
  const u = iu * grid.pitchU + su * 4.9; const v = iv * grid.pitchV + sv * 4.9;
  return { id: `oc:${grid.zone}:${iu}:${iv}:${su}:${sv}`,
    x: u * cos - v * sin, z: u * sin + v * cos, iu, iv, su, sv, grid: grid.zone };
}
export function pedNeighbours(node) {
  const out = [];
  if (node.grid === 'manhattan') {
    const { ai, n, sx, sz } = node;
    const add = (to, crossing) => {
      if (parkAvenueBlocked(to.x, to.z)) return;
      if (!isGridZone(to.x, to.z) && !parkAt(to.x, to.z)) return;
      out.push({ to, crossing, street: n });
    };
    add(cornerNode(ai, n, sx, -sz), 'cross-street'); // zebra over cross street
    add(cornerNode(ai, n, -sx, sz), 'avenue'); // zebra over avenue
    add(cornerNode(ai, n + (sz < 0 ? 1 : -1), sx, -sz), null); // along avenue block
    if (ai + sx >= 0 && ai + sx < NYC_AVENUES.length)
      add(cornerNode(ai + sx, n, -sx, sz), null); // along cross-street block
  } else {
    const grid = ROTATED_GRIDS.find((g) => g.zone === node.grid);
    if (!grid) return out;
    const { iu, iv, su, sv } = node;
    const add = (to, crossing) => {
      if (nycZone(to.x, to.z) !== grid.zone) return;
      out.push({ to, crossing, street: (iu + iv) * 3 });
    };
    add(outerCorner(grid, iu, iv, su, -sv), 'cross-street');
    add(outerCorner(grid, iu, iv, -su, sv), 'avenue');
    add(outerCorner(grid, iu, iv + (sv < 0 ? 1 : -1), su, -sv), null);
    add(outerCorner(grid, iu + (su < 0 ? 1 : -1), iv, -su, sv), null);
  }
  return out;
}
export function nearestPedNode(x, z) {
  const zone = nycZone(x, z);
  if (GRID_ZONES.includes(zone) || zone === 'central-park') {
    let ai = 0; let best = 1e9;
    NYC_AVENUES.forEach((a, i) => { const d = Math.abs(a.x - x); if (d < best) { best = d; ai = i; } });
    const n = Math.max(1, Math.round(streetNumberAtZ(z)));
    const sx = x >= NYC_AVENUES[ai].x ? 1 : -1;
    const sz = z >= streetZ(n) ? 1 : -1;
    return cornerNode(ai, n, sx, sz);
  }
  const grid = ROTATED_GRIDS.find((g) => g.zone === zone);
  if (!grid) return null;
  const cos = Math.cos(grid.angle); const sin = Math.sin(grid.angle);
  const u = x * cos + z * sin; const v = -x * sin + z * cos;
  const iu = Math.round(u / grid.pitchU); const iv = Math.round(v / grid.pitchV);
  return outerCorner(grid, iu, iv, u >= iu * grid.pitchU ? 1 : -1, v >= iv * grid.pitchV ? 1 : -1);
}
let pedSeq = 0;
export function spawnPed(rand, px, pz) {
  for (let tries = 0; tries < 20; tries++) {
    const a = rand() * Math.PI * 2; const r = 25 + rand() * 150;
    const node = nearestPedNode(px + Math.cos(a) * r, pz + Math.sin(a) * r);
    if (!node || !pedNeighbours(node).length) continue;
    return { id: pedSeq++, x: node.x, z: node.z, node, target: null,
      crossing: null, street: 1, sp: 1.15 + rand() * 0.85, tone: rand(),
      hp: 60, maxHp: 60, down: 0, heading: rand() * Math.PI * 2, waiting: false };
  }
  return null;
}
// Advance pedestrians. Crossing edges start only on walk; anyone
// mid-zebra keeps going. Soft push-aside around the player —
// neighbours, never a wall. ctx: { timeS, player, rand }
export function stepPeds(peds, dt, ctx) {
  const rand = ctx.rand || Math.random;
  const out = [];
  for (const p of peds) {
    if (p.down > 0) { p.down -= dt; out.push(p); continue; }
    if (!p.target) {
      const options = pedNeighbours(p.node);
      if (!options.length) continue;
      const pick = options[Math.floor(rand() * options.length)];
      p.target = pick.to; p.crossing = pick.crossing; p.street = pick.street;
      p.waiting = false;
    }
    if (p.crossing && Math.hypot(p.x - p.node.x, p.z - p.node.z) < 0.4
      && pedWalkState(ctx.timeS, p.street, p.crossing) !== 'walk') {
      p.waiting = true;
      out.push(p); continue; // wait at the curb for the walk phase
    }
    p.waiting = false;
    const dx = p.target.x - p.x; const dz = p.target.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.45) {
      p.node = p.target; p.target = null; p.crossing = null;
    } else {
      p.x += (dx / d) * p.sp * dt; p.z += (dz / d) * p.sp * dt;
      p.heading = Math.atan2(dx, dz);
    }
    // Soft push-aside: step around the player, never block them.
    const pdx = p.x - ctx.player.x; const pdz = p.z - ctx.player.z;
    const pd = Math.hypot(pdx, pdz);
    if (pd > 0.01 && pd < 0.8) {
      p.x = ctx.player.x + (pdx / pd) * 0.8;
      p.z = ctx.player.z + (pdz / pd) * 0.8;
    }
    if (Math.hypot(p.x - ctx.player.x, p.z - ctx.player.z) > 320) continue;
    out.push(p);
  }
  return out;
}
export function maintainPeds(peds, rand, px, pz) {
  const cap = pedCapFor(px, pz);
  let guard = 0;
  while (peds.length < cap && guard++ < cap * 2) {
    const p = spawnPed(rand, px, pz);
    if (!p) break;
    peds.push(p);
  }
  return peds.slice(0, Math.max(cap, 0));
}
export const crossingPoints = (peds) => peds
  .filter((p) => p.crossing && !p.waiting)
  .map((p) => ({ x: p.x, z: p.z }));
