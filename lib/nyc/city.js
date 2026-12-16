// lib/nyc/city.js — New York City around Lady Liberty (Merlin,
// Dec 16 2026: "begin building New York... research this one
// before building"). RESEARCH (Dec 16, web):
// - ~1.08 million buildings across five boroughs (NYC DCP MapPLUTO
//   derived counts 1,076,507-1,085,937; ~818k tax lots). Only ~0.82%
//   (8,859) are 100 ft+, 6,509 of those in Manhattan — most of NYC
//   is LOW: brownstones/walkups 4-6 storeys, outer-borough houses.
// - Manhattan grid (Commissioners' Plan 1811): 12 avenues 100 ft
//   (30 m) wide N-S, 155 cross streets 60 ft (18 m), blocks 200 ft
//   (61 m) deep N-S, 600-920 ft long E-W, ~20 blocks/mile N-S,
//   ~7/mile E-W, grid tilted 29 deg to true north. Island 21 km x
//   3.7 km. Lower Manhattan pre-grid: narrow winding streets.
// - Height clusters: Lower Manhattan + Midtown (15 of 18 supertalls),
//   Downtown Brooklyn, Long Island City. 7,000+ high-rises 35 m+,
//   106 over 198 m. Landmarks: One WTC 541 m, Central Park Tower
//   472, 111 W57 435, One Vanderbilt 427, 432 Park 426, Empire State
//   381 (102 fl, setbacks), Chrysler 319 (crown+spire), Flatiron
//   wedge, Woolworth, Brooklyn Bridge 1883 (486 m span, stone towers).
// - Shapes: 1916 Zoning setback towers, Art Deco crowns/spires,
//   brownstone rows (stoops, 4-5 fl), cast-iron loft facades,
//   glass curtain slabs, water towers on roofs, Central Park
//   341 ha green rectangle 59th-110th.
// BUILD: compressed scale (1 unit = 1 m, heights x0.55 so Liberty
// at 93 m real reads against towers), endless region streaming
// (128 m chunks radius 2, Earth-2 pattern), deterministic per chunk.
// Harbour south with Liberty island anchor; Manhattan island band
// centre (grid streets/avenues), Brooklyn east lower, park band,
// bridges. Solid buildings (AABB collision shared with renderer).

export const NYC_RESEARCH = Object.freeze({
  buildingsTotal: 1080000, taxLots: 818000, over100ft: 8859,
  manhattanOver100ft: 6509, highRises35m: 7000, over198m: 106,
  avenues: 12, avenueWidthM: 30, streetWidthM: 18, blockDepthM: 61,
  blockLengthM: [183, 280], crossStreets: 155, gridTiltDeg: 29,
  islandKm: [21, 3.7],
});
export const NYC_CHUNK_M = 128;
export const NYC_STREAM_RADIUS = 2;
export const NYC_HEIGHT_SCALE = 0.55;
export const LIBERTY_POS = Object.freeze({ x: -260, z: 420 }); // harbour, SW of downtown
export const SPAWN = Object.freeze({ x: 0, z: 245, yaw: 2.16 }); // Battery, facing Liberty/downtown

function seedInt(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng32(a){return function(){a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}

// Zone by world position. Manhattan band |x|<340, z from harbour
// (z>260 water) north to endless uptown; Brooklyn x>430 lower;
// Hudson x<-380 water; Central Park band z in [-1500,-950], |x|<180.
export function nycZone(x, z) {
  if (z > 265) return 'harbour';
  if (x < -385) return 'hudson';
  if (x > 400 && x < 470) return 'east-river';
  if (x >= 470) return 'brooklyn';
  if (z < -950 && z > -1520 && Math.abs(x) < 185) return 'central-park';
  if (z > -80) return 'downtown';
  if (z > -760) return 'midtown';
  if (z > -950) return 'upper';
  return 'uptown';
}
const ZONE_HEIGHT = { // metres, pre-scale; most buildings LOW
  downtown: [18, 150], midtown: [16, 170], upper: [12, 70],
  uptown: [10, 45], brooklyn: [9, 42],
};
export const NYC_LANDMARKS = Object.freeze([
  { id:'one-wtc', name:'One World Trade Center', x:-70, z:150, h:541, w:62, shape:'taper' },
  { id:'empire', name:'Empire State Building', x:30, z:-430, h:381, w:57, shape:'setback-spire' },
  { id:'chrysler', name:'Chrysler Building', x:150, z:-390, h:319, w:42, shape:'crown' },
  { id:'one-vanderbilt', name:'One Vanderbilt', x:95, z:-405, h:427, w:44, shape:'taper' },
  { id:'central-park-tower', name:'Central Park Tower', x:-40, z:-880, h:472, w:36, shape:'slab' },
  { id:'432-park', name:'432 Park Avenue', x:120, z:-850, h:426, w:30, shape:'slab' },
  { id:'flatiron', name:'Flatiron Building', x:-15, z:-300, h:87, w:34, shape:'wedge' },
  { id:'woolworth', name:'Woolworth Building', x:20, z:210, h:241, w:36, shape:'spire' },
  { id:'brooklyn-bridge', name:'Brooklyn Bridge', x:435, z:190, h:84, w:26, shape:'bridge' },
  { id:'liberty', name:'Statue of Liberty', x:LIBERTY_POS.x, z:LIBERTY_POS.z, h:93, w:30, shape:'statue' },
]);

// Buildings for one chunk: grid-aligned rows. Avenues every 92 m
// (30 m road + block), cross streets every 80 m (18 m + 61 m block
// compressed). Deterministic; renderer + collision share this list.
export function nycChunkBuildings(cx, cz) {
  const rand = rng32(seedInt(`NYC-${cx},${cz}`));
  const out = [];
  const x0 = cx * NYC_CHUNK_M, z0 = cz * NYC_CHUNK_M;
  for (let gx = 0; gx < 2; gx++) for (let gz = 0; gz < 2; gz++) {
    const bx = x0 + gx * 64 + 32, bz = z0 + gz * 64 + 32;
    const zone = nycZone(bx, bz);
    if (zone === 'harbour' || zone === 'hudson' || zone === 'east-river') continue;
    if (zone === 'central-park') {
      for (let i = 0; i < 14; i++) out.push({ kind:'tree', x:bx-28+rand()*56, z:bz-28+rand()*56, h:7+rand()*6, w:2.4, solid:true });
      continue;
    }
    // 4 lots per block quadrant, street gap around edges
    for (let lx = 0; lx < 2; lx++) for (let lz = 0; lz < 2; lz++) {
      if (rand() < 0.08) continue; // pocket park / lot
      const x = bx - 15 + lx * 30, z = bz - 15 + lz * 30;
      if (NYC_LANDMARKS.some((L) => Math.hypot(L.x - x, L.z - z) < 55)) continue;
      const [lo, hi] = ZONE_HEIGHT[zone] || [10, 40];
      const roll = Math.pow(rand(), 2.6); // most low, few tall (research: 0.82% 100ft+)
      const h = (lo + roll * (hi - lo)) * NYC_HEIGHT_SCALE;
      const shape = h > 55 ? (rand() < 0.5 ? 'setback' : 'glass')
        : h > 26 ? (rand() < 0.5 ? 'loft' : 'slab')
        : (rand() < 0.6 ? 'brownstone' : 'walkup');
      out.push({ kind:'building', x, z, w: 20 + rand() * 7, d: 20 + rand() * 7, h,
        shape, zone, tone: rand(), waterTower: h > 18 && rand() < 0.35, solid: true });
    }
  }
  return out;
}
export function nycChunksAround(x, z) {
  const cx = Math.floor(x / NYC_CHUNK_M), cz = Math.floor(z / NYC_CHUNK_M);
  const out = [];
  for (let dx = -NYC_STREAM_RADIUS; dx <= NYC_STREAM_RADIUS; dx++)
    for (let dz = -NYC_STREAM_RADIUS; dz <= NYC_STREAM_RADIUS; dz++)
      out.push([cx + dx, cz + dz]);
  return out;
}
// Solid AABB push-out (buildings + trees + landmarks).
export function nycCollide(pos, radius, solids) {
  let { x, z } = pos;
  for (const s of solids) {
    const hw = (s.w || 4) / 2 + radius, hd = (s.d || s.w || 4) / 2 + radius;
    const dx = x - s.x, dz = z - s.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      if (hw - Math.abs(dx) < hd - Math.abs(dz)) x = s.x + Math.sign(dx || 1) * hw;
      else z = s.z + Math.sign(dz || 1) * hd;
    }
  }
  return { x, z };
}
