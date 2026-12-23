// lib/british-columbia/water.js — BC Layer 2: water surfaces on
// the true-size world (Merlin, Dec 23 2026: "Next layer").
//
// Research-first evidence: LAYER2-BC-WATER-EVIDENCE.md in the round
// folder. Ocean/sea at 0 m, lakes/reservoirs at researched surface
// elevations, rivers source->mouth with representative true-metre
// widths, waterfalls at researched heights. Simplified shoreline
// geometry is held research geometry, NOT Freshwater Atlas
// extraction — that upgrade is named in INFO, never claimed early.
// Reservoir surfaces are operating levels (licensed ranges in the
// evidence ledger), river widths vary by reach in reality.

import {
  BC_LAKES, BC_RIVERS, BC_WATER_BODIES, BC_REGIONS, isWaterLatLon,
} from './geography.js';

const freeze = (o) => Object.freeze(o);

// ---- Sea / ocean -------------------------------------------------
export const BC_SEA_ANCHORS = freeze([
  freeze({ name: 'Pacific Ocean', lat: 49.6, lon: -129.5, priority: 90 }),
  freeze({ name: 'Strait of Georgia', lat: 49.45, lon: -124.15, priority: 82 }),
  freeze({ name: 'Queen Charlotte Sound', lat: 51.35, lon: -129.6, priority: 78 }),
  freeze({ name: 'Hecate Strait', lat: 53.3, lon: -130.9, priority: 78 }),
  freeze({ name: 'Strait of Juan de Fuca', lat: 48.35, lon: -124.2, priority: 76 }),
  freeze({ name: 'Dixon Entrance', lat: 54.35, lon: -131.6, priority: 66 }),
  freeze({ name: 'Howe Sound', lat: 49.55, lon: -123.35, priority: 62 }),
]);
export const BC_SEA_POLYGONS = BC_WATER_BODIES;

// ---- Lakes + reservoirs ------------------------------------------
// kind: natural | reservoir | regulated. areaKm2 is researched
// approximate surface area; elevM is the surface the build renders
// (operating level for reservoirs — see evidence ledger ranges).
const LAKE_META = {
  'Okanagan Lake': { kind: 'regulated', areaKm2: 348, priority: 88 },
  'Kootenay Lake': { kind: 'regulated', areaKm2: 407, priority: 86 },
  'Arrow Lakes': { kind: 'reservoir', areaKm2: 513, priority: 84, note: 'Arrow Lakes Reservoir, licensed 419.9–440.1 m' },
  'Shuswap Lake': { kind: 'natural', areaKm2: 310, priority: 84 },
  'Stuart Lake': { kind: 'natural', areaKm2: 358, priority: 76 },
  'Babine Lake': { kind: 'natural', areaKm2: 495, priority: 82 },
  'Francois Lake': { kind: 'natural', areaKm2: 245, priority: 80 },
  'Williston Lake': { kind: 'reservoir', areaKm2: 1761, priority: 92, note: "BC's largest water body, W.A.C. Bennett Dam" },
  'Atlin Lake': { kind: 'natural', areaKm2: 775, priority: 86, note: "BC's largest natural lake" },
  'Quesnel Lake': { kind: 'natural', areaKm2: 263, priority: 78 },
  'Chilko Lake': { kind: 'natural', areaKm2: 180, priority: 74 },
  'Harrison Lake': { kind: 'natural', areaKm2: 250, priority: 76 },
  'Cowichan Lake': { kind: 'natural', areaKm2: 62, priority: 68 },
  'Kinbasket Lake (Mica Reservoir)': { kind: 'reservoir', areaKm2: 426, priority: 84, note: 'licensed max 754.4 m, operating range ~47 m' },
  'Nechako Reservoir': { kind: 'reservoir', areaKm2: 890, priority: 88, note: 'Kemano power water, seasonal range ~2–3 m' },
};
// Major water the first research pass missed, added Layer 2.
const EXTRA_LAKES = [
  { name: 'Revelstoke Lake', lat: 51.2917, lon: -118.2806, rLat: 0.52, rLon: 0.055, rot: 0.18, elevM: 572, kind: 'reservoir', areaKm2: 101, priority: 80, note: 'licensed 554.7–573 m, usually top ~1.5 m' },
  { name: 'Duncan Lake', lat: 50.4315, lon: -116.9396, rLat: 0.24, rLon: 0.045, rot: -0.1, elevM: 569, kind: 'reservoir', areaKm2: 73, priority: 72, note: 'full pool 576.7 m, low pool 546.9 m' },
  { name: 'Lake Koocanusa', lat: 49.28, lon: -115.22, rLat: 0.3, rLon: 0.05, rot: 0.12, elevM: 750, kind: 'reservoir', areaKm2: 467, priority: 76, note: 'BC portion; full pondage 750 m behind Libby Dam' },
  { name: 'Slocan Lake', lat: 49.92, lon: -117.42, rLat: 0.2, rLon: 0.035, rot: 0.05, elevM: 535, kind: 'natural', areaKm2: 69, priority: 70 },
  { name: 'Columbia Lake', lat: 50.25, lon: -115.85, rLat: 0.07, rLon: 0.035, rot: 0.1, elevM: 803, kind: 'natural', areaKm2: 26, priority: 72, note: 'source lake of the Columbia River' },
];
export const BC_WATER_LAKES = freeze([
  ...BC_LAKES.map((l) => freeze({
    name: l.name, lat: l.lat, lon: l.lon, rLat: l.rLat, rLon: l.rLon,
    rot: l.rot, elevM: l.elevM, ...(LAKE_META[l.name] || { kind: 'natural', priority: 60 }),
  })),
  ...EXTRA_LAKES.map((l) => freeze(l)),
]);

function lakeAt(lat, lon) {
  for (const lake of BC_WATER_LAKES) {
    const dLat = lat - lake.lat;
    const dLon = lon - lake.lon;
    const cos = Math.cos(lake.rot);
    const sin = Math.sin(lake.rot);
    const a = (dLat * cos + dLon * sin) / lake.rLat;
    const b = (-dLat * sin + dLon * cos) / lake.rLon;
    if (a * a + b * b <= 1) return lake;
  }
  return null;
}

// ---- Rivers --------------------------------------------------------
// lengthKm researched (StatsCan principal rivers where available);
// widthM is a representative true-metre ribbon width, tapering
// source->mouth in the scene. Real width varies by reach.
const RIVER_META = {
  'Fraser River': { lengthKm: 1370, widthM: 650, outlet: 'Strait of Georgia', priority: 95 },
  'Thompson River': { lengthKm: 489, widthM: 350, outlet: 'Fraser River at Lytton', priority: 84 },
  'Columbia River': { lengthKm: 801, widthM: 600, outlet: 'Pacific Ocean (801 km in Canada)', priority: 92 },
  'Skeena River': { lengthKm: 579, widthM: 500, outlet: 'Pacific Ocean at Prince Rupert', priority: 88 },
  'Nechako River': { lengthKm: 462, widthM: 300, outlet: 'Fraser River at Prince George', priority: 84 },
  'Peace River': { lengthKm: 1923, widthM: 700, outlet: 'Arctic Ocean via Mackenzie system', priority: 90 },
  'Kootenay River': { lengthKm: 780, widthM: 350, outlet: 'Columbia River at Castlegar', priority: 84 },
  'Nass River': { lengthKm: 380, widthM: 350, outlet: 'Nass Bay, Pacific Ocean', priority: 76 },
  'Stikine River': { lengthKm: 539, widthM: 500, outlet: 'Pacific Ocean via Alaska', priority: 82 },
  'Quesnel River': { lengthKm: 90, widthM: 180, outlet: 'Fraser River at Quesnel', priority: 68 },
  'Chilcotin River': { lengthKm: 235, widthM: 180, outlet: 'Fraser River', priority: 72 },
};
const EXTRA_RIVERS = [
  {
    name: 'Liard River', lengthKm: 1115, widthM: 700, priority: 88,
    outlet: 'Mackenzie River at Fort Simpson',
    points: [[60.0, -129.2], [59.6, -127.6], [59.25, -126.1], [58.85, -124.7], [58.7, -123.4], [59.05, -122.4], [59.7, -121.8], [60.0, -121.2]],
  },
  {
    name: 'Bulkley River', lengthKm: 257, widthM: 180, priority: 76,
    outlet: 'Skeena River near Hazelton',
    points: [[54.15, -126.6], [54.35, -126.85], [54.78, -127.17], [54.95, -127.65], [55.25, -127.85]],
  },
  {
    name: 'Babine River', lengthKm: 97, widthM: 150, priority: 72,
    outlet: 'Skeena River',
    points: [[55.05, -126.75], [55.25, -127.1], [55.35, -127.6], [55.25, -127.85]],
  },
  {
    name: 'Stuart River', lengthKm: 187, widthM: 220, priority: 74,
    outlet: 'Nechako River',
    points: [[54.25, -124.25], [54.15, -123.85], [54.05, -123.55], [53.95, -123.4]],
  },
];
const riverPoints = (points) => freeze(points.map(([lat, lon]) => freeze({ lat, lon })));
export const BC_WATER_RIVERS = freeze([
  ...BC_RIVERS.map((r) => freeze({
    name: r.name,
    points: freeze(r.points.map((p) => freeze({ lat: p.lat, lon: p.lon }))),
    ...(RIVER_META[r.name] || { lengthKm: null, widthM: 220, outlet: '', priority: 60 }),
  })),
  ...EXTRA_RIVERS.map((r) => freeze({ ...r, points: riverPoints(r.points) })),
]);

// ---- Waterfalls ----------------------------------------------------
// heightM is what the build renders; note carries the disagreement
// where sources differ (evidence ledger).
export const BC_WATERFALLS = freeze([
  freeze({ name: 'Della Falls', lat: 49.4567, lon: -125.5327, heightM: 440, priority: 84, note: '440 m total drop cited; BC Parks material also carries 481 m' }),
  freeze({ name: 'Hunlen Falls', lat: 52.2768, lon: -125.7724, heightM: 396, priority: 80, note: '396 m total drop; 260 m longest single drop' }),
  freeze({ name: 'Takakkaw Falls', lat: 51.5001, lon: -116.4741, heightM: 373, priority: 80, note: '373 m total, 254 m main drop' }),
  freeze({ name: 'Shannon Falls', lat: 49.6694, lon: -123.1559, heightM: 335, priority: 82, note: 'third-highest in BC, Sea-to-Sky' }),
  freeze({ name: 'Helmcken Falls', lat: 51.9541, lon: -120.1769, heightM: 141, priority: 80, note: '141 m cited; BC Parks 145 m' }),
]);

// ---- Classification --------------------------------------------------
const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);

export function distanceToRiverM(lat, lon, river) {
  const kx = mPerDegLon(lat);
  const px = lon * kx; const py = lat * M_PER_DEG_LAT;
  let best = Infinity;
  for (let i = 0; i < river.points.length - 1; i++) {
    const a = river.points[i]; const b = river.points[i + 1];
    const ax = a.lon * kx; const ay = a.lat * M_PER_DEG_LAT;
    const dx = b.lon * kx - ax; const dy = b.lat * M_PER_DEG_LAT - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    best = Math.min(best, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
  }
  return best;
}

/** What water is at this lat/lon, if any. Lake > river > sea. */
export function bcWaterAt(lat, lon) {
  const lake = lakeAt(lat, lon);
  if (lake) {
    return freeze({
      kind: lake.kind === 'reservoir' ? 'reservoir' : 'lake',
      name: lake.name, surfaceElevM: lake.elevM,
      areaKm2: lake.areaKm2 || null, note: lake.note || '',
    });
  }
  let nearestRiver = null;
  for (const river of BC_WATER_RIVERS) {
    const d = distanceToRiverM(lat, lon, river);
    if (!nearestRiver || d < nearestRiver.d) nearestRiver = { river, d };
  }
  if (nearestRiver && nearestRiver.d <= nearestRiver.river.widthM / 2) {
    return freeze({
      kind: 'river', name: nearestRiver.river.name,
      surfaceElevM: null, lengthKm: nearestRiver.river.lengthKm,
      outlet: nearestRiver.river.outlet, distanceM: Math.round(nearestRiver.d),
    });
  }
  if (isWaterLatLon(lat, lon)) {
    let nearestSea = null;
    for (const sea of BC_SEA_ANCHORS) {
      const d = Math.hypot((lat - sea.lat) * M_PER_DEG_LAT,
        (lon - sea.lon) * mPerDegLon(lat));
      if (!nearestSea || d < nearestSea.d) nearestSea = { sea, d };
    }
    return freeze({
      kind: 'sea', name: nearestSea.sea.name, surfaceElevM: 0,
      note: 'sea level',
    });
  }
  return null;
}

export const BC_WATER = freeze({
  layer: 2,
  seaPolygons: BC_SEA_POLYGONS,
  seaAnchors: BC_SEA_ANCHORS,
  lakes: BC_WATER_LAKES,
  rivers: BC_WATER_RIVERS,
  waterfalls: BC_WATERFALLS,
  waterAt: bcWaterAt,
  regions: BC_REGIONS.filter((r) => r.kind === 'water'),
  summary: freeze({
    seaAnchors: BC_SEA_ANCHORS.length,
    lakes: BC_WATER_LAKES.length,
    reservoirs: BC_WATER_LAKES.filter((l) => l.kind === 'reservoir').length,
    rivers: BC_WATER_RIVERS.length,
    waterfalls: BC_WATERFALLS.length,
  }),
});
