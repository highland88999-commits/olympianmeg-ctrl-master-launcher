// lib/british-columbia/geography.js — British Columbia exact
// mirror, pure config + projection (Merlin, Dec 22 2026: "Next
// exact mirror: British Columbia, fully detailed geography").
// Researched first: ~/workspace/nyc-paris-wraps-round/BC-RESEARCH.md
// (ranges/peaks, highways, CN/CPKC/BC Rail + SkyTrain/West Coast
// Express/Rocky Mountaineer/VIA, BEC forest zones, rivers/lakes/
// coast/ferries, with sources).
//
// Honest scaled mirror: every place sits at its true latitude /
// longitude relative to every other, projected north = -z,
// east = +x, then compressed so the whole province is walkable
// and flyable. 128 scene units = 1 degree of latitude
// (about 111 km), so 1 unit is roughly 0.87 km north-south.
// Coastline, borders and river/road/rail bends are simplified
// polylines through real anchor points — a labelled mirror
// model, not a survey. The scene renders what this module says;
// terrain height, land/water, forest zone and labels derive here.

export const BC_LAT0 = 54; // projection origin latitude
export const BC_LON0 = -125; // projection origin longitude
export const BC_UNITS_PER_DEG_LAT = 128;
const COS_LAT0 = Math.cos((BC_LAT0 * Math.PI) / 180);

/** lat/lon -> scene x/z. North is -z, east is +x. */
export function project(lat, lon) {
  return {
    x: (lon - BC_LON0) * COS_LAT0 * BC_UNITS_PER_DEG_LAT,
    z: -(lat - BC_LAT0) * BC_UNITS_PER_DEG_LAT,
  };
}
/** Scene x/z -> lat/lon (exact inverse of project). */
export function unproject(x, z) {
  return {
    lat: BC_LAT0 - z / BC_UNITS_PER_DEG_LAT,
    lon: BC_LON0 + x / (COS_LAT0 * BC_UNITS_PER_DEG_LAT),
  };
}
/** Scene units -> approximate real kilometres (north-south). */
export const unitsToKm = (units) => units * (111.19 / BC_UNITS_PER_DEG_LAT);

export const BC_BOUNDS = Object.freeze({
  latMin: 48.3, latMax: 60, lonMin: -139, lonMax: -114,
});

// ---- Places: cities and towns at true relative positions --------
// tier drives building cluster size/height in the scene:
// 5 = Vancouver, 4 = big city, 3 = city, 2 = town, 1 = small town.
// elevM is the town's approximate real elevation; terrain flattens
// toward it so towns sit in their valleys, not on ridge crests.
// labelDx/labelDy nudge crowded signposts (Lower Mainland) apart.
const P = (name, lat, lon, tier, elevM, extra = {}) => Object.freeze({
  name, lat, lon, tier, elevM, ...project(lat, lon), ...extra,
});
export const BC_PLACES = Object.freeze([
  P('Vancouver', 49.2827, -123.1207, 5, 40, { labelDy: 36 }),
  P('Victoria', 48.4284, -123.3656, 4, 20, { labelDy: 28 }),
  P('Surrey', 49.1913, -122.849, 4, 70, { labelDx: 18, labelDy: 22 }),
  P('Burnaby', 49.2488, -122.9805, 3, 100, { labelDx: 15, labelDy: 27 }),
  P('Richmond', 49.1666, -123.1336, 3, 5, { labelDx: -13, labelDy: 18 }),
  P('Kelowna', 49.888, -119.496, 4, 344),
  P('Kamloops', 50.6745, -120.3273, 3, 345),
  P('Prince George', 53.9171, -122.7497, 4, 575),
  P('Nanaimo', 49.1659, -123.9401, 3, 30),
  P('Abbotsford', 49.0504, -122.3045, 3, 40),
  P('Chilliwack', 49.1579, -121.9515, 2, 15),
  P('Whistler', 50.1163, -122.9574, 2, 670),
  P('Squamish', 49.7016, -123.1558, 2, 10),
  P('Prince Rupert', 54.315, -130.3208, 2, 35),
  P('Terrace', 54.5183, -128.6032, 2, 60),
  P('Smithers', 54.7804, -127.1686, 2, 500),
  P('Quesnel', 52.9784, -122.4925, 2, 475),
  P('Williams Lake', 52.1417, -122.1417, 2, 585),
  P('Vernon', 50.267, -119.272, 2, 380),
  P('Penticton', 49.4991, -119.5937, 2, 340),
  P('Cranbrook', 49.5129, -115.7694, 2, 940),
  P('Nelson', 49.4928, -117.2948, 2, 535),
  P('Revelstoke', 50.9981, -118.1957, 2, 480),
  P('Fort St John', 56.2465, -120.8476, 2, 700),
  P('Dawson Creek', 55.7596, -120.2377, 2, 660),
  P('Campbell River', 50.0245, -125.2475, 2, 15),
  P('Port Hardy', 50.7225, -127.4236, 1, 25),
  P('Tofino', 49.153, -125.9066, 1, 25),
  P('Fraser Lake', 54.0569, -124.8519, 1, 670),
  P('Burns Lake', 54.2322, -125.7639, 1, 700),
  P('Vanderhoof', 54.014, -124.0087, 1, 640),
]);
export const placeByName = (name) => BC_PLACES.find((p) => p.name === name) || null;
export const BC_SPAWN_PLACE = 'Vancouver';

// ---- Mountain ranges (labelled) + peaks (real elevations) --------
const M = (name, lat, lon, elevM, range) => Object.freeze({
  name, lat, lon, elevM, range, ...project(lat, lon),
});
export const BC_MOUNTAINS = Object.freeze([
  M('Mount Waddington', 51.383, -125.263, 4019, 'Coast Mountains'), // highest entirely in BC
  M('Mount Robson', 53.11, -119.156, 3954, 'Rocky Mountains'), // highest in the Canadian Rockies
  M('Mount Fairweather', 58.906, -137.526, 4671, 'Saint Elias Mountains'), // BC high point, Alaska border
  M('Mount Sir Sandford', 51.65, -117.87, 3519, 'Selkirk Mountains'),
  M('Mount Garibaldi', 49.85, -123.003, 2678, 'Coast Mountains'),
  M('Blackcomb Peak', 50.081, -122.873, 2440, 'Coast Mountains'),
  M('Whistler Mountain', 50.056, -122.957, 2182, 'Coast Mountains'),
  M('Mount Baker (USA)', 48.776, -121.814, 3286, 'Cascade Range'), // across the border, labelled so
]);
const RG = (name, lat, lon) => Object.freeze({ name, lat, lon, ...project(lat, lon) });
export const BC_RANGES = Object.freeze([
  RG('Coast Mountains', 52.1, -126.9),
  RG('Rocky Mountains', 54.6, -121.6),
  RG('Columbia Mountains', 50.9, -117.55),
  RG('Selkirk Mountains', 50.35, -117.45),
  RG('Purcell Mountains', 50.15, -116.45),
  RG('Monashee Mountains', 50.15, -118.75),
  RG('Cariboo Mountains', 52.85, -119.9),
  RG('Vancouver Island Ranges', 49.55, -125.55),
  RG('Saint Elias Mountains', 59.3, -136.8),
  RG('Skeena Mountains', 55.6, -127.6),
  RG('Cascade Range', 49.35, -121.2),
]);

// ---- Regions / waters: label anchors at true relative places -----
const R = (name, lat, lon, kind) => Object.freeze({
  name, lat, lon, kind, ...project(lat, lon),
});
export const BC_REGIONS = Object.freeze([
  R('Pacific Ocean', 49.6, -129.5, 'water'),
  R('Vancouver Island', 49.65, -125.6, 'island'),
  R('Haida Gwaii', 53.65, -132.45, 'island'),
  R('Strait of Georgia', 49.45, -124.15, 'water'),
  R('Queen Charlotte Sound', 51.35, -129.6, 'water'),
  R('Hecate Strait', 53.3, -130.9, 'water'),
  R('Interior Plateau', 52.6, -122.6, 'plateau'),
  R('Fraser Valley', 49.15, -122.2, 'valley'),
  R('Fraser Delta', 49.08, -123.05, 'valley'),
  R('Okanagan', 49.75, -119.75, 'valley'),
  R('Kootenays', 49.75, -116.9, 'region'),
  R('Cariboo', 52.35, -121.6, 'region'),
  R('Thompson Country', 50.55, -121.15, 'region'),
  R('Nechako', 53.85, -124.35, 'region'),
  R('Skeena Country', 54.75, -128.35, 'region'),
  R('Peace River Country', 56.15, -121.9, 'region'),
  R('Columbia Valley', 50.6, -116.35, 'valley'),
  R('Sunshine Coast', 49.65, -124.05, 'coast'),
  R('Northern BC', 57.6, -126.5, 'region'),
  R('Lower Mainland', 49.3, -122.65, 'region'),
]);

// ---- Land polygons: [lat, lon] simplified coast + borders --------
export const BC_MAINLAND = Object.freeze([
  [49.0, -122.7], [49.18, -123.3], [49.35, -123.42], [49.47, -123.78],
  [49.83, -124.62], [50.05, -124.85], [50.55, -125.95], [51.05, -126.95],
  [51.6, -127.95], [52.2, -128.4], [52.9, -129.25], [53.5, -130.15],
  [54.0, -130.5], [54.4, -130.5], [54.75, -130.05], [55.25, -129.85],
  [55.94, -130.05], [56.8, -130.9], [57.8, -132.3], [58.8, -133.7],
  [59.55, -135.6], [60.0, -137.5], [60.0, -120.0], [54.0, -120.0],
  [53.4, -119.3], [52.6, -118.3], [51.8, -117.5], [51.3, -116.9],
  [50.4, -115.7], [49.4, -114.6], [49.0, -114.05], [49.0, -122.7],
]);
export const BC_VANCOUVER_ISLAND = Object.freeze([
  [48.4, -123.32], [48.35, -123.75], [48.55, -124.45], [48.83, -125.18],
  [48.94, -125.6], [49.18, -125.98], [49.6, -126.65], [50.0, -127.45],
  [50.35, -128.05], [50.8, -128.45], [50.78, -127.85], [50.72, -127.3],
  [50.35, -126.9], [50.1, -125.1], [49.7, -124.8], [49.2, -123.82],
  [48.8, -123.6], [48.45, -123.3],
]);
export const BC_HAIDA_GWAII = Object.freeze([
  // Graham Island (north)
  Object.freeze([
    [54.28, -132.05], [54.12, -131.8], [53.65, -131.95], [53.28, -132.25],
    [53.32, -132.95], [53.9, -133.25], [54.2, -132.7],
  ]),
  // Moresby Island (south)
  Object.freeze([
    [53.22, -132.28], [52.92, -131.88], [52.35, -131.42], [52.05, -131.18],
    [52.32, -131.92], [52.9, -132.62],
  ]),
]);
// Smaller islands as land ellipses (Gulf Islands, Texada, Quadra…).
export const BC_ISLANDS = Object.freeze([
  { name: 'Salt Spring Island', lat: 48.82, lon: -123.5, rLat: 0.11, rLon: 0.09 },
  { name: 'Texada Island', lat: 49.68, lon: -124.52, rLat: 0.24, rLon: 0.11 },
  { name: 'Quadra Island', lat: 50.17, lon: -125.28, rLat: 0.17, rLon: 0.1 },
  { name: 'Cortes Island', lat: 50.07, lon: -124.98, rLat: 0.13, rLon: 0.11 },
  { name: 'Princess Royal Island', lat: 52.85, lon: -128.85, rLat: 0.32, rLon: 0.16 },
  { name: 'Banks Island', lat: 53.45, lon: -130.15, rLat: 0.28, rLon: 0.13 },
].map((i) => Object.freeze({ ...i, ...project(i.lat, i.lon) })));

// Water bodies outside the BC land polygons. Everything else
// outside BC (Alberta plains east, Washington/Idaho/Montana south,
// Yukon north, Alaska panhandle northwest) is surrounding land
// apron, so the province does not float in an ocean.
export const BC_WATER_BODIES = Object.freeze([
  // Pacific + Queen Charlotte Sound + Hecate Strait + Dixon Entrance
  Object.freeze([
    [47.8, -126.2], [48.35, -124.8], [49.15, -126.05], [50.0, -127.55],
    [50.8, -128.55], [51.25, -130.1], [51.9, -131.3], [52.0, -131.05],
    [52.05, -132.6], [53.2, -133.35], [54.1, -133.4], [54.4, -132.4],
    [54.65, -131.45], [55.3, -131.7], [56.6, -133.2], [58.2, -136.9],
    [59.2, -138.7], [60.4, -140.5], [60.4, -143.0], [47.8, -143.0],
  ]),
  // Strait of Georgia + Johnstone Strait (between island & mainland)
  Object.freeze([
    [48.62, -123.2], [49.05, -123.28], [49.35, -123.45], [49.47, -123.82],
    [49.83, -124.68], [50.05, -124.92], [50.45, -125.75], [50.5, -126.85],
    [50.2, -126.2], [50.1, -125.05], [49.7, -124.72], [49.2, -123.78],
    [48.8, -123.55],
  ]),
  // Hecate Strait + Queen Charlotte Sound (Haida Gwaii to mainland)
  Object.freeze([
    [50.8, -128.5], [51.6, -128.1], [52.2, -128.5], [52.9, -129.3],
    [53.5, -130.2], [54.0, -130.55], [54.45, -131.2], [54.3, -131.85],
    [53.65, -131.9], [53.25, -132.2], [52.9, -131.85], [52.3, -131.35],
    [52.0, -131.1], [51.4, -129.9], [50.95, -129.2],
  ]),
  // Strait of Juan de Fuca (south of Vancouver Island)
  Object.freeze([
    [48.58, -124.8], [48.42, -123.3], [48.22, -123.25], [48.28, -124.75],
  ]),
]);

function inPolygon(lat, lon, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [latI, lonI] = poly[i];
    const [latJ, lonJ] = poly[j];
    if ((latI > lat) !== (latJ > lat)
      && lon < ((lonJ - lonI) * (lat - latI)) / (latJ - latI) + lonI)
      inside = !inside;
  }
  return inside;
}
export function isBcLandLatLon(lat, lon) {
  if (inPolygon(lat, lon, BC_MAINLAND)) return true;
  if (inPolygon(lat, lon, BC_VANCOUVER_ISLAND)) return true;
  for (const poly of BC_HAIDA_GWAII) if (inPolygon(lat, lon, poly)) return true;
  for (const isl of BC_ISLANDS) {
    const dLat = (lat - isl.lat) / isl.rLat;
    const dLon = (lon - isl.lon) / isl.rLon;
    if (dLat * dLat + dLon * dLon <= 1) return true;
  }
  return false;
}
export function isWaterLatLon(lat, lon) {
  if (isBcLandLatLon(lat, lon)) return false;
  return BC_WATER_BODIES.some((poly) => inPolygon(lat, lon, poly));
}
/** Any dry land: BC itself plus the surrounding apron. */
export const isLandLatLon = (lat, lon) => !isWaterLatLon(lat, lon);
export const isLandXZ = (x, z) => {
  const { lat, lon } = unproject(x, z);
  return isLandLatLon(lat, lon);
};

// ---- Forest zones (BEC simplified; distinct wrap + sign each) ----
// Classifier order matters: high country first, then dry south,
// then coast, then interior bands northward. Anchors are label
// signposts standing in country that really carries that forest.
export const BC_FOREST_ZONES = Object.freeze([
  { id: 'alpine', name: 'Alpine Tundra', trees: 'rock, snow, alpine meadow', lat: 51.55, lon: -125.6, tint: '#b8c4c9' },
  { id: 'subalpine', name: 'Subalpine Forest', trees: 'Engelmann spruce, subalpine fir, mountain hemlock', lat: 50.3, lon: -122.7, tint: '#2c5a4a' },
  { id: 'garry-oak', name: 'Garry Oak + Coastal Douglas-fir', trees: 'Garry oak, Douglas-fir, arbutus', lat: 48.62, lon: -123.42, tint: '#7d8f3e' },
  { id: 'rainforest', name: 'Coastal Temperate Rainforest', trees: 'western hemlock, western redcedar, Sitka spruce', lat: 50.65, lon: -127.15, tint: '#1e6b3a' },
  { id: 'cedar-hemlock', name: 'Interior Cedar–Hemlock', trees: 'western redcedar, western hemlock, western larch', lat: 50.2, lon: -118.3, tint: '#2e7d46' },
  { id: 'ponderosa', name: 'Ponderosa Pine + Bunchgrass', trees: 'ponderosa pine savanna, bunchgrass', lat: 49.45, lon: -119.85, tint: '#b39b4e' },
  { id: 'interior-douglas-fir', name: 'Interior Douglas-fir', trees: 'Douglas-fir, lodgepole pine', lat: 51.35, lon: -121.75, tint: '#5d7d3c' },
  { id: 'sub-boreal', name: 'Sub-Boreal Spruce', trees: 'hybrid spruce, lodgepole pine, aspen', lat: 54.35, lon: -124.35, tint: '#3f7a44' },
  { id: 'boreal', name: 'Boreal White + Black Spruce', trees: 'white spruce, black spruce, lodgepole pine, muskeg', lat: 57.3, lon: -122.4, tint: '#5f8a5c' },
].map((z) => Object.freeze({ ...z, ...project(z.lat, z.lon) })));

export function forestZoneAt(lat, lon, elevM) {
  if (elevM > 2100) return 'alpine';
  if (elevM > 1350) return 'subalpine';
  // Dry Strait of Georgia / SE Vancouver Island rain shadow.
  if (lat < 49.75 && lon > -124.6 && lon < -122.55 && elevM < 450
    && !isWaterLatLon(lat, lon) && lon < -123.05) return 'garry-oak';
  if (lat < 49.55 && lon > -123.45 && lon < -122.2 && elevM < 350) return 'garry-oak';
  // Wet belt: Columbia Mountains + NW leeward Coast Mountains.
  if (lon > -118.9 && lon < -116.1 && lat > 49.1 && lat < 52.2) return 'cedar-hemlock';
  if (lat > 54.2 && lat < 56.2 && lon > -129.6 && lon < -126.4) return 'cedar-hemlock';
  // Coast: west of the Coast Mountains crest line, low/mid elevation.
  const coastCrestLon = -123.0 - Math.max(0, lat - 50) * 1.05;
  if (lon < coastCrestLon + 0.55) return 'rainforest';
  // Semi-arid southern valleys.
  if (lat < 50.35 && lon > -120.9 && lon < -118.6) return 'ponderosa';
  if (lat < 49.7 && lon > -121.9 && lon <= -120.9) return 'ponderosa';
  // Boreal north + Peace country.
  if (lat > 55.6 || (lat > 54.9 && lon > -122.6)) return 'boreal';
  // Central plateaus.
  if (lat > 52.9) return 'sub-boreal';
  return 'interior-douglas-fir';
}
export const forestZoneById = (id) => BC_FOREST_ZONES.find((z) => z.id === id) || null;

// ---- Lakes: elongated ellipses at true places --------------------
const L = (name, lat, lon, rLat, rLon, rot, elevM) => Object.freeze({
  name, lat, lon, rLat, rLon, rot, elevM, ...project(lat, lon),
});
export const BC_LAKES = Object.freeze([
  L('Okanagan Lake', 49.83, -119.55, 0.52, 0.055, 0.12, 342),
  L('Kootenay Lake', 49.68, -116.85, 0.42, 0.07, -0.25, 532),
  L('Arrow Lakes', 50.05, -117.9, 0.62, 0.06, 0.1, 434),
  L('Shuswap Lake', 50.9, -119.05, 0.2, 0.24, 0, 347),
  L('Stuart Lake', 54.42, -124.65, 0.3, 0.09, 0.5, 680),
  L('Babine Lake', 54.72, -126.25, 0.42, 0.08, 0.55, 711),
  L('Francois Lake', 54.02, -125.6, 0.07, 0.72, 0.01, 715), // ~110 km long, east shore at Fraser Lake village
  L('Williston Lake', 55.85, -124.3, 0.55, 0.3, 0.4, 672),
  L('Atlin Lake', 59.45, -133.65, 0.5, 0.14, 0.3, 668),
  L('Quesnel Lake', 52.55, -121.25, 0.16, 0.42, 0.05, 725),
  L('Chilko Lake', 51.35, -124.1, 0.32, 0.07, 0.15, 1172),
  L('Harrison Lake', 49.55, -121.95, 0.3, 0.06, 0.05, 11),
  L('Cowichan Lake', 48.83, -124.35, 0.09, 0.24, 0.1, 162),
  L('Kinbasket Lake (Mica Reservoir)', 52.35, -118.45, 0.55, 0.09, 0.25, 579),
  L('Nechako Reservoir', 53.72, -125.55, 0.3, 0.55, 0.15, 853),
]);
function lakeAt(lat, lon) {
  for (const lake of BC_LAKES) {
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

// ---- Rivers: polylines [lat, lon], source -> mouth ---------------
const river = (name, points, width = 3.4) => Object.freeze({
  name, width,
  points: Object.freeze(points.map(([lat, lon]) => Object.freeze({ lat, lon, ...project(lat, lon) }))),
});
export const BC_RIVERS = Object.freeze([
  river('Fraser River', [
    [53.0, -119.2], [53.55, -120.6], [53.92, -122.75], [53.3, -122.55],
    [52.98, -122.49], [52.14, -122.14], [51.3, -121.9], [50.7, -121.85],
    [50.23, -121.58], [49.85, -121.6], [49.38, -121.44], [49.16, -121.95],
    [49.12, -122.6], [49.2, -123.05], [49.12, -123.28],
  ], 4.2),
  river('Thompson River', [
    [51.65, -119.85], [50.9, -120.1], [50.67, -120.33], [50.45, -120.95],
    [50.23, -121.58],
  ]),
  river('Columbia River', [
    [50.25, -115.85], [50.85, -116.5], [51.3, -116.95], [51.05, -117.55],
    [50.99, -118.2], [50.35, -117.95], [49.65, -117.85], [49.32, -117.65],
    [49.0, -117.62],
  ]),
  river('Skeena River', [
    [54.75, -126.9], [54.85, -127.7], [54.6, -128.35], [54.52, -128.6],
    [54.38, -129.35], [54.28, -130.05], [54.2, -130.42],
  ]),
  river('Nechako River', [
    [53.95, -125.4], [54.06, -124.85], [54.01, -124.01], [53.95, -123.4],
    [53.92, -122.75],
  ]),
  river('Peace River', [
    [56.02, -123.6], [56.1, -122.2], [56.25, -120.85], [56.35, -119.6],
    [56.6, -118.2],
  ]),
  river('Kootenay River', [
    [50.6, -116.05], [49.95, -115.85], [49.51, -115.77], [49.25, -116.1],
    [49.1, -116.55], [49.32, -116.85], [49.49, -117.29], [49.32, -117.65],
  ], 3),
  river('Nass River', [
    [55.85, -128.9], [55.45, -129.2], [55.15, -129.55], [54.98, -129.85],
  ], 3),
  river('Stikine River', [
    [57.85, -130.6], [57.9, -131.35], [57.75, -132.05], [57.05, -132.2],
    [56.7, -132.35],
  ], 3.2),
  river('Quesnel River', [
    [52.62, -121.7], [52.85, -122.1], [52.98, -122.49],
  ], 2.8),
  river('Chilcotin River', [
    [51.55, -124.05], [51.85, -123.3], [51.95, -122.55], [51.85, -122.15],
    [51.7, -121.95],
  ], 2.8),
]);

// ---- Highways: labelled polylines through real anchor towns ------
const line = (id, name, points, extra = {}) => Object.freeze({
  id, name, ...extra,
  points: Object.freeze(points.map(([lat, lon]) => Object.freeze({ lat, lon, ...project(lat, lon) }))),
});
export const BC_ROADS = Object.freeze([
  line('hwy-1', 'Hwy 1 · Trans-Canada', [
    [48.43, -123.37], [48.78, -123.71], [49.17, -123.94], [49.35, -124.0],
    [49.32, -123.25], [49.25, -122.98], [49.19, -122.85], [49.05, -122.3],
    [49.16, -121.95], [49.38, -121.44], [49.85, -121.6], [50.23, -121.58],
    [50.67, -120.33], [50.7, -119.25], [50.99, -118.2], [51.3, -116.95],
    [51.45, -116.4],
  ]),
  line('hwy-5', 'Hwy 5 · Coquihalla', [
    [49.38, -121.44], [49.72, -121.05], [50.11, -120.79], [50.67, -120.33],
    [51.65, -119.85], [52.85, -119.3], [53.05, -119.2],
  ]),
  line('hwy-97', 'Hwy 97', [
    [49.03, -119.45], [49.5, -119.59], [49.89, -119.5], [50.27, -119.27],
    [50.67, -120.33], [50.85, -121.35], [51.3, -121.9], [52.14, -122.14],
    [52.98, -122.49], [53.92, -122.75], [54.65, -122.1], [55.76, -120.24],
    [56.25, -120.85], [57.8, -122.6], [59.9, -127.5],
  ]),
  line('hwy-16', 'Hwy 16 · Yellowhead', [
    [54.32, -130.32], [54.52, -128.6], [54.78, -127.17], [54.23, -125.76],
    [54.06, -124.85], [54.01, -124.01], [53.92, -122.75], [53.85, -121.2],
    [53.1, -119.2],
  ]),
  line('hwy-99', 'Hwy 99 · Sea-to-Sky', [
    [49.32, -123.25], [49.7, -123.16], [50.12, -122.96], [50.32, -122.8],
    [50.69, -121.94], [50.85, -121.35],
  ]),
  line('hwy-3', 'Hwy 3 · Crowsnest', [
    [49.38, -121.44], [49.46, -120.51], [49.1, -119.58], [49.03, -118.45],
    [49.32, -117.65], [49.49, -117.29], [49.1, -116.55], [49.51, -115.77],
    [49.6, -114.85],
  ]),
  line('hwy-101', 'Hwy 101 · Sunshine Coast', [
    [49.4, -123.5], [49.47, -123.75], [49.65, -124.05], [49.83, -124.52],
    [49.99, -124.75],
  ]),
  line('hwy-19', 'Hwy 19 · Vancouver Island', [
    [48.43, -123.37], [49.17, -123.94], [49.67, -124.93], [50.02, -125.25],
    [50.4, -126.6], [50.72, -127.42],
  ]),
  line('hwy-37', 'Hwy 37 · Stewart-Cassiar', [
    [54.52, -128.6], [55.1, -129.2], [55.94, -129.98], [56.8, -130.2],
    [58.43, -130.0], [59.9, -130.1],
  ]),
  line('hwy-95', 'Hwy 95', [
    [49.0, -116.05], [49.51, -115.77], [49.67, -115.95], [50.5, -116.05],
    [51.3, -116.95],
  ]),
]);

// ---- Railways: CN / CPKC / ex-BC Rail + passenger trains ---------
// kind: 'cn' | 'cpkc' | 'bcrail' | 'skytrain' | 'wce'.
// train: the named passenger service animated on the line, if any.
export const BC_RAILWAYS = Object.freeze([
  line('cn-main', 'CN Main Line · VIA The Canadian + Rocky Mountaineer Journey Through the Clouds', [
    [49.28, -123.1], [49.2, -122.75], [49.3, -122.0], [49.55, -121.55],
    [50.05, -121.6], [50.45, -121.3], [50.67, -120.33], [51.3, -119.95],
    [52.1, -119.45], [52.9, -119.25], [53.1, -119.16], [53.25, -118.6],
  ], { kind: 'cn', train: 'VIA The Canadian' }),
  line('cn-rupert', 'CN Prince Rupert Line · VIA Jasper–Prince Rupert', [
    [53.25, -118.6], [53.85, -120.6], [53.92, -122.75], [54.01, -124.01],
    [54.06, -124.85], [54.23, -125.76], [54.78, -127.17], [54.52, -128.6],
    [54.38, -129.5], [54.32, -130.32],
  ], { kind: 'cn', train: 'VIA Jasper–Prince Rupert' }),
  line('cpkc-main', 'CPKC Main Line · Rocky Mountaineer First Passage to the West', [
    [49.28, -123.12], [49.22, -122.7], [49.15, -122.3], [49.3, -121.95],
    [49.62, -121.5], [50.1, -121.55], [50.5, -121.0], [50.67, -120.33],
    [50.7, -119.25], [50.99, -118.2], [51.3, -116.95], [51.45, -116.4],
  ], { kind: 'cpkc', train: 'Rocky Mountaineer' }),
  line('bc-rail', 'BC Rail Line (CN-operated) · Rocky Mountaineer Rainforest to Gold Rush (former route)', [
    [49.32, -123.05], [49.7, -123.16], [50.12, -122.96], [50.32, -122.8],
    [50.69, -121.94], [51.1, -121.85], [51.65, -121.9], [52.14, -122.14],
    [52.98, -122.49], [53.92, -122.75],
  ], { kind: 'bcrail', train: 'Rocky Mountaineer (former)' }),
  line('wce', 'West Coast Express · Waterfront – Mission City', [
    [49.285, -123.11], [49.27, -122.85], [49.22, -122.55], [49.14, -122.32],
  ], { kind: 'wce', train: 'West Coast Express' }),
  line('skytrain-expo', 'SkyTrain Expo Line · Waterfront – King George (Surrey)', [
    [49.285, -123.11], [49.26, -123.02], [49.23, -122.98], [49.21, -122.92],
    [49.19, -122.85],
  ], { kind: 'skytrain', train: 'SkyTrain Expo' }),
  line('skytrain-millennium', 'SkyTrain Millennium Line · VCC–Clark – Lafarge Lake–Douglas', [
    [49.265, -123.075], [49.26, -123.0], [49.255, -122.9], [49.27, -122.8],
  ], { kind: 'skytrain', train: 'SkyTrain Millennium' }),
  line('skytrain-canada', 'SkyTrain Canada Line · Waterfront – Richmond–Brighouse / YVR', [
    [49.285, -123.115], [49.24, -123.12], [49.2, -123.13], [49.1666, -123.1336],
  ], { kind: 'skytrain', train: 'SkyTrain Canada' }),
  line('amtrak-cascades', 'Amtrak Cascades · Vancouver – Seattle', [
    [49.27, -123.1], [49.05, -122.75], [48.85, -122.6],
  ], { kind: 'cn', train: 'Amtrak Cascades' }),
]);

// ---- Ferries: dotted routes across the water ---------------------
const ferry = (name, from, to) => Object.freeze({
  name,
  from: Object.freeze({ lat: from[0], lon: from[1], ...project(from[0], from[1]) }),
  to: Object.freeze({ lat: to[0], lon: to[1], ...project(to[0], to[1]) }),
});
export const BC_FERRIES = Object.freeze([
  ferry('BC Ferries Route 1 · Tsawwassen – Swartz Bay (Vancouver – Victoria)',
    [49.01, -123.13], [48.69, -123.41]),
  ferry('BC Ferries Route 2 · Horseshoe Bay – Nanaimo (Vancouver – Nanaimo)',
    [49.37, -123.27], [49.19, -123.96]),
  ferry('BC Ferries Route 11 · Prince Rupert – Haida Gwaii (Skidegate)',
    [54.3, -130.38], [53.25, -132.05]),
  ferry('BC Ferries · Powell River – Comox',
    [49.83, -124.55], [49.67, -124.93]),
  ferry('BC Ferries Route 10 · Port Hardy – Prince Rupert (Inside Passage)',
    [50.72, -127.5], [52.2, -128.6]),
  ferry('Kootenay Lake Ferry · Balfour – Kootenay Bay (Hwy 3A)',
    [49.62, -116.96], [49.68, -116.85]),
  ferry('BC Ferries Route 30 · Tsawwassen – Duke Point (Nanaimo)',
    [49.01, -123.13], [49.14, -123.92]),
  ferry('BC Ferries Route 3 · Horseshoe Bay – Langdale (Sunshine Coast)',
    [49.37, -123.27], [49.4, -123.5]),
  ferry('BC Ferries Route 7 · Earls Cove – Saltery Bay',
    [49.65, -124.05], [49.78, -124.18]),
  ferry('BC Ferries Route 6 · Crofton – Vesuvius (Salt Spring Island)',
    [48.87, -123.63], [48.88, -123.57]),
  ferry('BC Ferries Route 12 · Brentwood Bay – Mill Bay',
    [48.58, -123.45], [48.65, -123.55]),
  ferry('BC Ferries Route 28 · Port Hardy – Bella Coola (Central Coast)',
    [50.72, -127.5], [52.37, -126.75]),
  ferry('Upper Arrow Lake Ferry · Shelter Bay – Galena Bay (Hwy 23, free)',
    [50.65, -117.92], [50.65, -117.85]),
  ferry('Francois Lake Ferry · Francois Lake – Southbank (Hwy 35, free)',
    [54.0, -125.72], [53.95, -125.72]),
]);

// ---- Bridges and tunnels (deck between two real anchor points) ---
// kind: 'suspension' | 'cable-stayed' | 'arch' | 'tunnel' | 'truss'
const bridge = (name, from, to, kind, note) => Object.freeze({
  name, kind, note,
  from: Object.freeze({ lat: from[0], lon: from[1], ...project(from[0], from[1]) }),
  to: Object.freeze({ lat: to[0], lon: to[1], ...project(to[0], to[1]) }),
});
export const BC_BRIDGES = Object.freeze([
  bridge('Lions Gate Bridge', [49.315, -123.14], [49.345, -123.135], 'suspension', 'Burrard Inlet, 1938'),
  bridge('Ironworkers Memorial Bridge', [49.29, -123.025], [49.305, -123.02], 'truss', 'Second Narrows, 1960'),
  bridge('Burrard Bridge', [49.275, -123.135], [49.265, -123.135], 'truss', 'False Creek, 1932'),
  bridge('George Massey Tunnel (Deas Island)', [49.12, -123.08], [49.09, -123.08], 'tunnel', 'Hwy 99 under the Fraser; replacement due 2031'),
  bridge('Alex Fraser Bridge', [49.17, -122.94], [49.145, -122.945], 'cable-stayed', 'Fraser River, 1986'),
  bridge('stal̕əw̓asəm Bridge (replaced Pattullo, 2026)', [49.205, -122.89], [49.185, -122.885], 'arch', 'New Westminster–Surrey'),
  bridge('Port Mann Bridge', [49.225, -122.81], [49.2, -122.805], 'cable-stayed', 'Hwy 1, Coquitlam–Surrey, 2012'),
  bridge('Golden Ears Bridge', [49.21, -122.68], [49.19, -122.675], 'cable-stayed', 'Langley–Maple Ridge, 2009'),
  bridge('Mission Bridge', [49.14, -122.32], [49.125, -122.32], 'truss', 'Fraser River at Mission'),
  bridge('W.R. Bennett Bridge (Okanagan Lake)', [49.885, -119.52], [49.885, -119.485], 'arch', 'Kelowna, 2008'),
  bridge('Hagwilget Bridge', [55.26, -127.58], [55.255, -127.56], 'suspension', 'Bulkley River canyon'),
  bridge('Quesnel Fraser River Footbridge', [52.98, -122.5], [52.975, -122.49], 'truss', 'longest wood truss footbridge'),
]);

// ---- Dams and generating stations (BC Hydro + Kemano) ------------
// reservoir names the water held back; MW is installed capacity.
const dam = (name, lat, lon, mw, reservoir) => Object.freeze({
  name, lat, lon, mw, reservoir, ...project(lat, lon),
});
export const BC_DAMS = Object.freeze([
  dam('W.A.C. Bennett Dam + Gordon M. Shrum Station', 56.016, -122.205, 2730, 'Williston Lake'),
  dam('Peace Canyon Dam', 55.983, -121.993, 694, 'Dinosaur Lake'),
  dam('John Horgan Dam (Site C)', 56.195, -120.914, 1100, 'Site C Reservoir'),
  dam('Mica Dam', 52.076, -118.567, 2746, 'Kinbasket Lake'),
  dam('Revelstoke Dam', 51.054, -118.194, 2480, 'Revelstoke Reservoir'),
  dam('Hugh Keenleyside Dam', 49.34, -117.77, 0, 'Arrow Lakes'),
  dam('Seven Mile Dam', 49.03, -117.5, 805, 'Pend d’Oreille River'),
  dam('Kemano Generating Station (Rio Tinto)', 53.57, -127.95, 896, 'Nechako Reservoir via 16 km tunnel'),
  dam('Kenney Dam (Nechako Reservoir)', 53.58, -124.95, 0, 'Nechako Reservoir'),
  dam('John Hart Dam', 50.043, -125.311, 138, 'Campbell River'),
]);

// ---- Transmission lines: dam -> substation cities (pylons) -------
export const BC_POWER_LINES = Object.freeze([
  line('power-peace', '500 kV · Peace River dams to Prince George + Lower Mainland', [
    [56.016, -122.205], [55.2, -122.3], [54.4, -122.6], [53.92, -122.75],
    [52.6, -122.2], [51.6, -121.7], [50.67, -120.33], [49.85, -121.6],
    [49.28, -123.1],
  ]),
  line('power-columbia', '500 kV · Columbia River dams to Okanagan + Lower Mainland', [
    [52.076, -118.567], [51.054, -118.194], [50.4, -118.6], [49.89, -119.5],
    [49.6, -120.4], [49.28, -123.1],
  ]),
  line('power-north-coast', '500 kV · Williston–Glenannan–Telkwa–Skeena to Kitimat/Terrace', [
    [56.016, -122.205], [55.3, -124.6], [54.9, -126.6], [54.78, -127.17],
    [54.52, -128.6], [54.05, -128.65],
  ]),
  line('power-kemano', '287 kV · Kemano to Kitimat smelter', [
    [53.57, -127.95], [53.85, -128.35], [54.05, -128.65],
  ]),
  line('power-island', '230 kV · Mainland to Vancouver Island (submarine cable)', [
    [49.28, -123.1], [49.25, -123.55], [49.17, -123.94], [48.8, -123.65],
    [48.43, -123.37],
  ]),
]);
export const BC_SUBSTATIONS = Object.freeze([
  'Vancouver', 'Surrey', 'Victoria', 'Nanaimo', 'Kelowna', 'Kamloops',
  'Prince George', 'Prince Rupert', 'Terrace', 'Fort St John',
  'Cranbrook', 'Williams Lake',
]);

// ---- Ports (cranes, container stacks, ships) ---------------------
const port = (name, lat, lon, note) => Object.freeze({
  name, lat, lon, note, ...project(lat, lon),
});
export const BC_PORTS = Object.freeze([
  port('Port of Vancouver', 49.29, -123.06, 'Canada’s largest port, 29 terminals'),
  port('Roberts Bank / Deltaport', 49.02, -123.16, 'container + coal terminals'),
  port('Port of Prince Rupert', 54.32, -130.36, 'Fairview container terminal'),
  port('Port of Nanaimo (Duke Point)', 49.14, -123.92, 'Vancouver Island gateway'),
  port('Port of Victoria', 48.42, -123.39, 'cruise + ferry harbour'),
  port('Kitimat Port (LNG Canada)', 54.02, -128.68, 'LNG + Rio Tinto terminals'),
  port('Port of Stewart', 55.94, -129.99, 'bulk terminal, Portland Canal'),
  port('Port Alberni', 49.23, -124.82, 'deep-sea harbour, Alberni Inlet'),
]);

// ---- Parks (labelled; green discs in-world) ----------------------
const park = (name, lat, lon, kind) => Object.freeze({
  name, lat, lon, kind, ...project(lat, lon),
});
export const BC_PARKS = Object.freeze([
  park('Garibaldi Provincial Park', 49.93, -122.95, 'provincial'),
  park('Strathcona Provincial Park', 49.85, -125.55, 'provincial'),
  park('Wells Gray Provincial Park', 52.15, -120.15, 'provincial'),
  park('Pacific Rim National Park Reserve', 49.05, -125.65, 'national'),
  park('Gwaii Haanas National Park Reserve', 52.6, -131.55, 'national'),
  park('Gulf Islands National Park Reserve', 48.85, -123.35, 'national'),
  park('Yoho National Park', 51.4, -116.55, 'national'),
  park('Kootenay National Park', 50.85, -116.05, 'national'),
  park('Glacier National Park (Rogers Pass)', 51.3, -117.52, 'national'),
  park('Mount Revelstoke National Park', 51.05, -118.1, 'national'),
  park('Tweedsmuir Provincial Park', 52.9, -126.4, 'provincial'),
  park('Tatshenshini-Alsek Provincial Park', 59.6, -137.3, 'provincial'),
  park('Mount Robson Provincial Park', 53.05, -119.25, 'provincial'),
  park('Kokanee Glacier Provincial Park', 49.77, -117.18, 'provincial'),
  park('E.C. Manning Provincial Park', 49.1, -120.85, 'provincial'),
  park('Golden Ears Provincial Park', 49.45, -122.5, 'provincial'),
]);

// ---- Farm country (field patchwork + barns) ----------------------
const farm = (name, lat, lon, crop) => Object.freeze({
  name, lat, lon, crop, ...project(lat, lon),
});
export const BC_FARMS = Object.freeze([
  farm('Fraser Valley Dairy + Berries', 49.08, -122.45, 'dairy'),
  farm('Okanagan Orchards + Vineyards', 49.62, -119.62, 'orchard'),
  farm('Peace River Grain + Canola', 56.05, -120.55, 'grain'),
  farm('Cariboo Ranchland', 51.85, -122.05, 'ranch'),
  farm('Cowichan Valley Dairy + Vineyards', 48.78, -123.72, 'dairy'),
  farm('Creston Valley Cherries + Apples', 49.1, -116.5, 'orchard'),
  farm('Pemberton Seed Potatoes', 50.32, -122.8, 'potato'),
  farm('Bulkley Valley Mixed Farms', 54.55, -127.05, 'mixed'),
  farm('Thompson-Shuswap Ranching + Forage', 50.75, -119.55, 'ranch'),
]);

// ---- Landmark buildings ------------------------------------------
const landmark = (name, lat, lon, kind) => Object.freeze({
  name, lat, lon, kind, ...project(lat, lon),
});
export const BC_LANDMARKS = Object.freeze([
  landmark('Canada Place Sails', 49.288, -123.11, 'sails'),
  landmark('BC Place Stadium', 49.276, -123.112, 'stadium'),
  landmark('Science World', 49.273, -123.103, 'sphere'),
  landmark('Harbour Centre Lookout', 49.284, -123.11, 'tower'),
  landmark('BC Parliament Buildings', 48.42, -123.37, 'parliament'),
  landmark('Empress Hotel', 48.421, -123.368, 'hotel'),
  landmark('Spirit of Sail (Kelowna)', 49.887, -119.498, 'sculpture'),
  landmark('Mr. PG (Prince George)', 53.905, -122.76, 'statue'),
  landmark('The Bastion (Nanaimo)', 49.168, -123.942, 'bastion'),
  landmark('Stanley Park', 49.302, -123.14, 'park'),
]);


// ---- Tunnels: manmade, labelled portals in the mountains --------
// kind: 'road' | 'rail' | 'hydro' | 'water' | 'skytrain'.
// lengthKm is the real bore length where published.
const tunnel = (name, lat, lon, kind, lengthKm, note) => Object.freeze({
  name, lat, lon, kind, lengthKm, note, ...project(lat, lon),
});
export const BC_TUNNELS = Object.freeze([
  tunnel('George Massey Tunnel (Deas Island)', 49.105, -123.08, 'road', 0.63, 'Hwy 99 under the Fraser River; replacement due 2031'),
  tunnel('Cassiar Tunnel', 49.285, -123.045, 'road', 0.73, 'Hwy 1, NE Vancouver, opened 1992; Ironworkers approach'),
  tunnel('Fraser Canyon Tunnels (Hwy 1)', 49.55, -121.5, 'road', 0, 'Saddle Rock, Sailor Bar, Hell\u2019s Gate, China Bar, Yale, Alexandra, Ferrabee'),
  tunnel('Kicking Horse Canyon Tunnels (Park Bridge)', 51.28, -116.82, 'road', 0, 'Hwy 1 canyon tunnels east of Golden'),
  tunnel('Elko Tunnel', 49.3, -115.1, 'road', 0, 'Hwy 3 near Fernie'),
  tunnel('Iron Gates Tunnel', 50.62, -116.07, 'road', 0, 'near Radium Hot Springs'),
  tunnel('Spiral Tunnels (Yoho, rail)', 51.43, -116.42, 'rail', 0.99, '1909; trains loop inside Mount Ogden + Cathedral Mountain'),
  tunnel('Connaught Tunnel (Rogers Pass, rail)', 51.32, -117.52, 'rail', 8.08, '1916, under Mount Macdonald, Selkirks'),
  tunnel('Mount Macdonald Tunnel (rail)', 51.3, -117.55, 'rail', 14.66, '1988; longest rail tunnel in the Western Hemisphere'),
  tunnel('Quintette / Othello Tunnels (former Kettle Valley rail)', 49.38, -121.37, 'rail', 0, 'Coquihalla Canyon near Hope, now a trail'),
  tunnel('Bulldog Tunnel (rail)', 49.95, -118.05, 'rail', 0, 'West Kootenay, former Columbia & Western line'),
  tunnel('Thornton Tunnel (rail)', 49.25, -122.95, 'rail', 0, 'Burnaby, CN freight under the city'),
  tunnel('Dunsmuir Tunnel (SkyTrain Expo)', 49.285, -123.115, 'skytrain', 1.4, 'Burrard + Granville stations inside, ex-CP bore'),
  tunnel('Canada Line Tunnels (SkyTrain)', 49.24, -123.12, 'skytrain', 0, 'under downtown Vancouver + False Creek'),
  tunnel('Millennium Line Evergreen Tunnel (SkyTrain)', 49.26, -122.88, 'skytrain', 2.0, 'Burquitlam – Port Moody, 2016'),
  tunnel('Kemano Tunnels T1 + T2 (hydro)', 53.57, -127.95, 'hydro', 16, 'Nechako Reservoir water to Kemano powerhouse; T2 completed 2022'),
  tunnel('Site C Diversion Tunnels (hydro)', 56.195, -120.914, 'hydro', 0.79, 'twin 10.8 m bores diverted the Peace River during construction'),
  tunnel('Granduc Tunnel (former mining rail)', 55.94, -129.99, 'rail', 17, 'Stewart, 1968; empty former ore railway tunnel'),
  tunnel('Capilano–Seymour Twin Tunnels (water)', 49.4, -123.02, 'water', 7.1, 'raw + treated water under Grouse Mountain, 2015'),
]);

// ---- Drinking water + sewer systems (honest, labelled) ----------
// kind: 'reservoir' | 'treatment' | 'wastewater' | 'outfall' | 'water-tunnel'
const waterSys = (name, lat, lon, kind, note) => Object.freeze({
  name, lat, lon, kind, note, ...project(lat, lon),
});
export const BC_WATER_SYSTEMS = Object.freeze([
  waterSys('Capilano Reservoir + Cleveland Dam', 49.42, -123.11, 'reservoir', 'Metro Vancouver drinking water source'),
  waterSys('Seymour Reservoir + Seymour Falls Dam', 49.45, -122.95, 'reservoir', 'Metro Vancouver drinking water source'),
  waterSys('Coquitlam Reservoir', 49.42, -122.78, 'reservoir', 'Metro Vancouver drinking water source'),
  waterSys('Seymour Capilano Filtration Plant', 49.42, -123.0, 'treatment', 'up to 1.8 billion litres/day'),
  waterSys('Coquitlam Water Treatment Plant', 49.4, -122.8, 'treatment', 'ozonation + UV, unfiltered source'),
  waterSys('Second Narrows Water Tunnel', 49.3, -123.02, 'water-tunnel', 'drinking water under Burrard Inlet'),
  waterSys('Annacis Island Wastewater Treatment Plant', 49.15, -122.95, 'wastewater', 'Metro Vancouver, on the Fraser River'),
  waterSys('Iona Island Wastewater Treatment Plant', 49.21, -123.21, 'wastewater', 'Metro Vancouver, at the Fraser mouth'),
  waterSys('North Shore Wastewater Treatment Plant', 49.31, -123.08, 'wastewater', 'Metro Vancouver, North Vancouver'),
  waterSys('Northwest Langley Wastewater Treatment Plant', 49.17, -122.62, 'wastewater', 'Metro Vancouver, on the Fraser River'),
  waterSys('McLoughlin Point Wastewater Treatment Plant (Victoria)', 48.43, -123.4, 'wastewater', 'Esquimalt, serving Greater Victoria'),
  waterSys('Iona Outfall (treated effluent to Strait of Georgia)', 49.2, -123.3, 'outfall', 'honest label: treated wastewater outfall'),
  waterSys('Annacis Outfall (treated effluent to Fraser River)', 49.145, -122.97, 'outfall', 'honest label: treated wastewater outfall'),
  waterSys('Storm Drain Outfalls (city streets to sea + rivers)', 49.27, -123.13, 'outfall', 'rain runoff drains straight to waterways'),
]);

// ---- Natural caves + natural bridges -----------------------------
const cave = (name, lat, lon, note) => Object.freeze({
  name, lat, lon, note, ...project(lat, lon),
});
export const BC_CAVES = Object.freeze([
  cave('Horne Lake Caves', 49.35, -124.75, 'Vancouver Island near Qualicum Beach; guided tours'),
  cave('Upana Caves', 49.82, -126.32, 'Gold River / Nootka Sound; 15 entrances'),
  cave('Little Huson Cave + Natural Rock Bridge', 50.42, -126.82, 'near Woss; natural bridge over the river cave'),
  cave('Artlish Cave', 50.25, -127.05, 'largest active river cave system on Vancouver Island'),
  cave('Cody Caves (Ainsworth)', 49.73, -116.92, 'marble/limestone, ~800 m passage, documented 1899'),
  cave('Ainsworth Hot Springs Cave', 49.73, -116.91, 'natural horseshoe cave with hot springs'),
  cave('Nakimu Caves (Glacier National Park)', 51.35, -117.6, 'one of Canada\u2019s longest cave systems; permit + guide'),
  cave('Hole-in-the-Wall (Chetwynd)', 55.7, -121.63, 'natural rock arch near Chetwynd'),
  cave('Chipmunk Caves (Chilliwack)', 49.1, -121.75, 'limestone caves in the Chilliwack River valley'),
]);

// ---- Ferry terminals (BC Ferries coastal + free inland) ---------
const terminal = (name, lat, lon, routes, kind = 'coastal') => Object.freeze({
  name, lat, lon, routes, kind, ...project(lat, lon),
});
export const BC_FERRY_TERMINALS = Object.freeze([
  terminal('Tsawwassen Ferry Terminal', 49.01, -123.13, 'Routes 1, 9, 30'),
  terminal('Swartz Bay Ferry Terminal', 48.69, -123.41, 'Routes 1, 4, 5'),
  terminal('Horseshoe Bay Ferry Terminal', 49.37, -123.27, 'Routes 2, 3, 8'),
  terminal('Departure Bay Ferry Terminal (Nanaimo)', 49.19, -123.96, 'Route 2'),
  terminal('Duke Point Ferry Terminal (Nanaimo)', 49.14, -123.92, 'Route 30'),
  terminal('Langdale Ferry Terminal', 49.4, -123.5, 'Routes 3, 13'),
  terminal('Earls Cove Ferry Terminal', 49.65, -124.05, 'Route 7'),
  terminal('Saltery Bay Ferry Terminal', 49.78, -124.18, 'Route 7'),
  terminal('Powell River (Westview) Ferry Terminal', 49.83, -124.55, 'Routes 17, 18'),
  terminal('Comox (Little River) Ferry Terminal', 49.67, -124.93, 'Route 17'),
  terminal('Port Hardy (Bear Cove) Ferry Terminal', 50.72, -127.5, 'Routes 10, 28 Inside Passage'),
  terminal('Prince Rupert Ferry Terminal', 54.3, -130.38, 'Routes 10, 11'),
  terminal('Skidegate Ferry Terminal (Haida Gwaii)', 53.25, -132.05, 'Routes 11, 26'),
  terminal('Bella Bella (McLoughlin Bay) Ferry Terminal', 52.16, -128.14, 'Central Coast routes'),
  terminal('Bella Coola Ferry Terminal', 52.37, -126.75, 'Route 28'),
  terminal('Crofton Ferry Terminal', 48.87, -123.63, 'Route 6'),
  terminal('Vesuvius Bay Ferry Terminal (Salt Spring)', 48.88, -123.57, 'Route 6'),
  terminal('Brentwood Bay Ferry Terminal', 48.58, -123.45, 'Route 12'),
  terminal('Mill Bay Ferry Terminal', 48.65, -123.55, 'Route 12'),
  terminal('Snug Cove Ferry Terminal (Bowen Island)', 49.38, -123.33, 'Route 8'),
  terminal('Campbell River Ferry Terminal', 50.02, -125.24, 'Route 23'),
  terminal('Balfour Ferry Terminal (Kootenay Lake)', 49.62, -116.96, 'Hwy 3A free inland ferry', 'inland'),
  terminal('Kootenay Bay Ferry Terminal', 49.68, -116.85, 'Hwy 3A free inland ferry', 'inland'),
  terminal('Shelter Bay Ferry Terminal (Upper Arrow Lake)', 50.65, -117.92, 'Hwy 23 free inland ferry', 'inland'),
  terminal('Galena Bay Ferry Terminal (Upper Arrow Lake)', 50.65, -117.85, 'Hwy 23 free inland ferry', 'inland'),
  terminal('Francois Lake Ferry Terminal', 54.0, -125.72, 'Hwy 35 free inland ferry', 'inland'),
  terminal('Southbank Ferry Terminal (Francois Lake)', 53.95, -125.72, 'Hwy 35 free inland ferry', 'inland'),
  terminal('Needles Ferry (Lower Arrow Lake)', 49.88, -118.1, 'Hwy 6 free inland ferry', 'inland'),
]);

// ---- Train stations (VIA, Rocky Mountaineer, WCE, SkyTrain) -----
const station = (name, lat, lon, service) => Object.freeze({
  name, lat, lon, service, ...project(lat, lon),
});
export const BC_TRAIN_STATIONS = Object.freeze([
  station('Pacific Central Station (Vancouver)', 49.27, -123.1, 'VIA The Canadian, Amtrak Cascades'),
  station('Waterfront Station (Vancouver)', 49.285, -123.11, 'SkyTrain Expo + Canada, West Coast Express, SeaBus'),
  station('Rocky Mountaineer Station (Vancouver)', 49.265, -123.09, 'Rocky Mountaineer'),
  station('King George Station (Surrey)', 49.19, -122.85, 'SkyTrain Expo terminus'),
  station('Lafarge Lake–Douglas Station (Coquitlam)', 49.27, -122.8, 'SkyTrain Millennium terminus'),
  station('Richmond–Brighouse Station', 49.1666, -123.1336, 'SkyTrain Canada Line terminus'),
  station('YVR–Airport Station', 49.19, -123.18, 'SkyTrain Canada Line'),
  station('Moody Centre Station', 49.278, -122.85, 'West Coast Express + SkyTrain Millennium'),
  station('Coquitlam Central Station', 49.273, -122.8, 'West Coast Express + SkyTrain Millennium'),
  station('Port Coquitlam Station', 49.262, -122.77, 'West Coast Express'),
  station('Pitt Meadows Station', 49.22, -122.69, 'West Coast Express'),
  station('Maple Meadows Station', 49.21, -122.62, 'West Coast Express'),
  station('Port Haney Station', 49.19, -122.57, 'West Coast Express'),
  station('Mission City Station', 49.14, -122.32, 'West Coast Express terminus'),
  station('Abbotsford Station', 49.05, -122.3, 'VIA The Canadian'),
  station('Chilliwack Station', 49.16, -121.95, 'VIA The Canadian'),
  station('Kamloops North Station', 50.69, -120.35, 'VIA The Canadian'),
  station('Kamloops Station (Rocky Mountaineer)', 50.67, -120.33, 'Rocky Mountaineer overnight stop'),
  station('Salmon Arm Station', 50.7, -119.25, 'CPKC / Rocky Mountaineer route'),
  station('Revelstoke Station', 50.99, -118.2, 'CPKC / Rocky Mountaineer route'),
  station('Golden Station', 51.3, -116.95, 'CPKC / Rocky Mountaineer route'),
  station('Vernon Station (Okanagan spur)', 50.27, -119.27, 'Okanagan rail spur'),
  station('Kelowna Station (Okanagan spur)', 49.89, -119.5, 'Okanagan rail spur'),
  station('Nelson Station', 49.49, -117.29, 'CPKC Kootenay line'),
  station('Cranbrook Station', 49.51, -115.77, 'CPKC Cranbrook subdivision'),
  station('Squamish Station', 49.7, -123.16, 'BC Rail line (CN-operated)'),
  station('Whistler Station', 50.12, -122.96, 'BC Rail line; Rocky Mountaineer former route'),
  station('Williams Lake Station', 52.14, -122.14, 'BC Rail line (CN-operated)'),
  station('Quesnel Station', 52.98, -122.49, 'BC Rail line; Rocky Mountaineer former route'),
  station('Prince George Station', 53.92, -122.75, 'VIA Jasper–Prince Rupert overnight stop'),
  station('Vanderhoof Station', 54.01, -124.01, 'VIA Jasper–Prince Rupert'),
  station('Burns Lake Station', 54.23, -125.76, 'VIA Jasper–Prince Rupert'),
  station('Smithers Station', 54.78, -127.17, 'VIA Jasper–Prince Rupert'),
  station('Terrace Station', 54.52, -128.6, 'VIA Jasper–Prince Rupert'),
  station('Prince Rupert Station', 54.32, -130.32, 'VIA terminus, in the BC Ferries terminal'),
  station('McBride Station', 53.3, -120.17, 'VIA Jasper–Prince Rupert'),
]);

// ---- Park picnic tables + benches (researched, never fake exact) -
// exact=true: a published count (source named). exact=false: an
// honest estimate range with its basis; the sign says "est.".
const picnic = (name, lat, lon, o) => Object.freeze({
  name, lat, lon,
  tables: o.tables ?? null,
  tablesMin: o.tablesMin ?? o.tables ?? null,
  tablesMax: o.tablesMax ?? o.tables ?? null,
  benches: o.benches ?? 0,
  exact: Boolean(o.exact),
  source: o.source || '',
  basis: o.basis || '',
  label: o.exact
    ? `${name} \u2014 ${o.tables} picnic tables (researched)`
    : `${name} \u2014 est. ${o.tablesMin}\u2013${o.tablesMax} picnic tables (estimate)`,
  ...project(lat, lon),
});
export const BC_PICNIC_SITES = Object.freeze([
  picnic('Cultus Lake \u00b7 Maple Bay Day-Use', 49.06, -122.0, { tables: 25, exact: true, source: 'McDonald & Ross Cultus Lake day-use improvement contract (25 tables rebuilt at Maple Bay day-use)' }),
  picnic('Ellison Provincial Park', 50.17, -119.46, { tables: 50, exact: true, source: 'BC Parks park page via BC Parks Explorer: 50 picnic tables' }),
  picnic('Purden Lake Provincial Park', 53.92, -122.05, { tables: 48, exact: true, source: 'BC Parks park page via BC Parks Explorer: day-use area features 48 picnic tables' }),
  picnic('James Chabot Provincial Park', 50.52, -116.08, { tables: 40, exact: true, source: 'BC Parks park page via BC Parks Explorer: 40 picnic tables' }),
  picnic('Tyhee Lake Provincial Park', 54.68, -127.05, { tables: 26, exact: true, source: 'BC Parks park page: day-use area, 26 picnic tables' }),
  picnic('Bromley Rock Provincial Park', 49.4, -120.52, { tables: 19, exact: true, source: 'BC Parks park page via BC Parks Explorer: 19 tables' }),
  picnic('Cypress Provincial Park', 49.4, -123.2, { tables: 17, exact: true, source: 'BC Parks park page via BC Parks Explorer: Quarry 11 + Hi-View 6 tables' }),
  picnic('Kinaskan Lake Provincial Park', 57.5, -130.22, { tables: 7, exact: true, source: 'BC Parks accessibility data via BC Parks Explorer: 6 day-use + 1 boat-launch table' }),
  picnic('Jewel Lake Provincial Park', 49.18, -118.6, { tables: 5, exact: true, source: 'BC Parks park page: five picnic tables' }),
  picnic('Pure Lake Provincial Park', 54.0, -132.15, { tables: 5, exact: true, source: 'BC Parks park page via BC Parks Explorer: five picnic tables' }),
  picnic('Bijoux Falls Provincial Park', 55.0, -122.62, { tables: 4, exact: true, source: 'BC Parks park page via BC Parks Explorer: four picnic tables' }),
  picnic('Vaseux Lake Provincial Park', 49.29, -119.53, { tables: 2, exact: true, source: 'BC Parks park page: two picnic tables' }),
  picnic('Christina Lake Provincial Park', 49.03, -118.2, { tablesMin: 30, tablesMax: 40, benches: 6, source: 'BC Parks park page: over 30 picnic tables and six benches', basis: 'Published as "over 30", so shown as an honest 30\u201340 range, never a fake exact count' }),
  picnic('Allison Lake Provincial Park', 49.62, -120.58, { tablesMin: 7, tablesMax: 10, source: 'BC Parks park page via BC Parks Explorer', basis: 'Sources disagree (10 tables in park text, 7 in accessibility data), so shown as a 7\u201310 range' }),
  picnic('Spider Lake Provincial Park', 49.35, -124.68, { tablesMin: 16, tablesMax: 18, source: 'BC Parks park page via BC Parks Explorer', basis: 'Published as approximately 16 main + 2 smaller day-use tables, shown as a range' }),
  picnic('Golden Ears Provincial Park', 49.45, -122.5, { tablesMin: 24, tablesMax: 60, source: 'Destination Vancouver + BC Parks park page', basis: 'No exact count published; "dozens of tables" across four Alouette Lake day-use beach areas' }),
  picnic('Garibaldi Provincial Park', 49.93, -122.95, { tablesMin: 6, tablesMax: 16, basis: 'No published count found; backcountry park, tables only at trailhead day-use areas' }),
  picnic('Strathcona Provincial Park', 49.85, -125.55, { tablesMin: 8, tablesMax: 20, basis: 'No published count found; day-use areas at Buttle Lake and trailheads' }),
  picnic('Wells Gray Provincial Park', 52.15, -120.15, { tablesMin: 10, tablesMax: 24, basis: 'No published count found; day-use areas at Helmcken Falls, Clearwater Lake and campgrounds' }),
  picnic('Pacific Rim National Park Reserve', 49.05, -125.65, { tablesMin: 12, tablesMax: 30, basis: 'No published count found; Long Beach day-use areas and picnic shelters' }),
  picnic('E.C. Manning Provincial Park', 49.1, -120.85, { tablesMin: 15, tablesMax: 35, basis: 'No published count found; Lightning Lake and lodge day-use areas' }),
  picnic('Kokanee Glacier Provincial Park', 49.77, -117.18, { tablesMin: 4, tablesMax: 10, basis: 'No published count found; backcountry park, trailhead tables only' }),
  picnic('Tweedsmuir Provincial Park', 52.9, -126.4, { tablesMin: 2, tablesMax: 8, basis: 'No published count found; remote park, few developed day-use sites' }),
]);


// ---- City streets + address numbers (researched Dec 22, 2026) ---
// Major named streets/avenues/crescents/drives/roads/boulevards in
// 12 cities, laid as a labelled grid over each building cluster.
// Street names/types are real (BC-RESEARCH.md sources); the grid
// position, span and the exact number range are an honest scaled
// mirror approximation, not a survey. Numbering follows the real
// pattern: numbers rise block by block (100 per block) in the
// direction named in `rises`; odd numbers on the west/north side,
// even on the east/south side (Vancouver Building By-law pattern).
// Vancouver east/west divide is Ontario St (Carrall St downtown);
// Broadway stands in for 9th Ave. Fraser Lake correction from
// research: Francois Lake ROAD (not Drive); Francois Drive is a
// separate village street, and Chowsunket St is the main street.
export const BC_STREET_TYPES = Object.freeze([
  'road', 'street', 'avenue', 'crescent', 'drive', 'boulevard',
]);
const STREET_SUFFIX = {
  road: 'Rd', street: 'St', avenue: 'Ave',
  crescent: 'Cres', drive: 'Dr', boulevard: 'Blvd',
};
// orientation: 'NS' numbers rise south, 'EW' rise east,
// 'diag' NW->SE, 'curve' crescent arc. offset = grid offset from
// the city centre (units, +east for NS, +south for EW), span =
// ribbon length in scene units, along = centre shift along street.
const st = (city, name, type, orientation, from, to, offset, span, extra = {}) => {
  const label = extra.label || `${name} ${STREET_SUFFIX[type]}`;
  const rises = { NS: 'south', EW: 'east', diag: 'southeast', curve: 'around the crescent' }[orientation];
  const entry = {
    city, name, type, orientation, from, to, offset, span,
    along: extra.along || 0, label, rises,
    note: extra.note || '',
    rangeLabel: `${from}–${to} ${label}`,
  };
  entry.blocks = streetBlockNumbers(entry);
  return Object.freeze(entry);
};
/** Three block numbers along a street, strictly increasing. */
export function streetBlockNumbers(s) {
  const round = (v) => Math.max(1, Math.round(v / 100) * 100);
  const a = s.from < 100 ? s.from : round(s.from);
  const b = round(s.from + (s.to - s.from) / 2);
  const c = s.to < 100 ? s.to : round(s.to);
  const mid = Math.min(Math.max(b, a + 100), c - 100);
  return Object.freeze([a, s.to - s.from > 200 ? mid : Math.floor((a + c) / 2), c]);
}
/** Address number at fraction t (0..1) along a street. */
export function streetAddressAt(s, t) {
  return Math.round(s.from + (s.to - s.from) * Math.max(0, Math.min(1, t)));
}
export const BC_STREETS = Object.freeze([
  // Vancouver — downtown grid + arterials (Ontario St divide).
  st('Vancouver', 'Arbutus', 'street', 'NS', 100, 8500, -17, 34),
  st('Vancouver', 'Oak', 'street', 'NS', 100, 8500, -13.5, 34),
  st('Vancouver', 'Denman', 'street', 'NS', 800, 2100, -10.5, 22, { along: -6 }),
  st('Vancouver', 'Burrard', 'street', 'NS', 100, 2900, -7.5, 30),
  st('Vancouver', 'Granville', 'street', 'NS', 100, 8300, -4.5, 36),
  st('Vancouver', 'Cambie', 'street', 'NS', 100, 8500, -1, 36),
  st('Vancouver', 'Main', 'street', 'NS', 100, 8400, 3, 36),
  st('Vancouver', 'Commercial', 'drive', 'NS', 100, 1800, 7.5, 26, { along: -4 }),
  st('Vancouver', 'Hastings', 'street', 'EW', 100, 4600, -14, 36,
    { note: 'West/East Hastings divide at Carrall St downtown' }),
  st('Vancouver', 'West Georgia', 'street', 'EW', 100, 1900, -11, 30),
  st('Vancouver', 'Robson', 'street', 'EW', 100, 1900, -8, 30),
  st('Vancouver', 'Davie', 'street', 'EW', 100, 1900, -5, 30),
  st('Vancouver', 'West Broadway', 'avenue', 'EW', 100, 2900, 0, 20,
    { along: -10, label: 'West Broadway', note: 'Broadway stands in for 9th Ave; west of Ontario St' }),
  st('Vancouver', 'East Broadway', 'avenue', 'EW', 100, 1900, 0, 16,
    { along: 8, label: 'East Broadway', note: 'east of Ontario St, the address divide' }),
  st('Vancouver', '41st', 'avenue', 'EW', 100, 4600, 7, 36,
    { note: 'West 41st Ave / East 41st Ave either side of Ontario St' }),
  st('Vancouver', '49th', 'avenue', 'EW', 100, 4600, 11, 36),
  st('Vancouver', 'Marine', 'drive', 'EW', 100, 8500, 15, 36,
    { note: 'Southwest Marine Dr along the Fraser River shore' }),
  st('Vancouver', 'Kingsway', 'road', 'diag', 100, 4600, 3, 34,
    { label: 'Kingsway', note: 'the diagonal that breaks the grid, Main St to Burnaby' }),
  // Victoria — Inner Harbour grid; Blanshard carries Hwy 17 in.
  st('Victoria', 'Wharf', 'street', 'NS', 800, 1600, -9, 20),
  st('Victoria', 'Government', 'street', 'NS', 400, 1600, -6, 22),
  st('Victoria', 'Douglas', 'street', 'NS', 500, 3900, -3, 28),
  st('Victoria', 'Blanshard', 'street', 'NS', 600, 3900, 0, 28,
    { note: 'Hwy 17 becomes Blanshard St entering the city' }),
  st('Victoria', 'Quadra', 'street', 'NS', 600, 4000, 3.5, 28),
  st('Victoria', 'Cook', 'street', 'NS', 300, 3900, 7, 28),
  st('Victoria', 'Belleville', 'street', 'EW', 200, 800, -9, 20,
    { note: '501 Belleville St is the Parliament Buildings' }),
  st('Victoria', 'Fort', 'street', 'EW', 600, 2000, -4, 24),
  st('Victoria', 'Yates', 'street', 'EW', 500, 1900, 0, 24),
  st('Victoria', 'Pandora', 'avenue', 'EW', 500, 1900, 4, 24),
  st('Victoria', 'Johnson', 'street', 'EW', 500, 1900, 8, 24),
  // Kelowna — Harvey Ave carries Hwy 97 through the city.
  st('Kelowna', 'Harvey', 'avenue', 'EW', 800, 2400, -6, 30,
    { note: 'Harvey Ave is Highway 97 through Kelowna' }),
  st('Kelowna', 'Bernard', 'avenue', 'EW', 100, 1100, -1, 24,
    { note: 'downtown main street, lakefront to the highway' }),
  st('Kelowna', 'Springfield', 'road', 'EW', 1000, 2400, 5, 26),
  st('Kelowna', 'Richter', 'street', 'NS', 100, 2400, -4, 26),
  st('Kelowna', 'Gordon', 'drive', 'NS', 100, 3200, 1, 30),
  st('Kelowna', 'Pandosy', 'street', 'NS', 1600, 3200, -8, 24, { along: 4 }),
  st('Kelowna', 'Lakeshore', 'road', 'diag', 2000, 4600, 7, 28,
    { note: 'south along Okanagan Lake to the Lower Mission' }),
  // Kamloops — downtown on the Thompson, North Shore across it.
  st('Kamloops', 'Victoria', 'street', 'EW', 100, 1100, -5, 26,
    { note: 'downtown main street; City Hall is 7 Victoria St West' }),
  st('Kamloops', 'Seymour', 'street', 'EW', 100, 1100, -1, 24),
  st('Kamloops', 'Columbia', 'street', 'EW', 100, 1900, 4, 28),
  st('Kamloops', 'Lorne', 'street', 'EW', 100, 900, -9, 22),
  st('Kamloops', 'Tranquille', 'road', 'diag', 100, 2900, -8, 30,
    { note: 'North Shore main road across the Overlanders Bridge' }),
  st('Kamloops', '3rd', 'avenue', 'NS', 100, 900, 0, 20),
  // Prince George — the Bowl grid, boulevards west and north.
  st('Prince George', 'Victoria', 'street', 'NS', 100, 2100, -3, 28),
  st('Prince George', 'George', 'street', 'NS', 100, 900, 1, 22,
    { note: 'downtown; Wood Innovation Centre is 499 George St' }),
  st('Prince George', 'Queensway', 'road', 'NS', 100, 2800, 5.5, 28, { label: 'Queensway' }),
  st('Prince George', 'Ospika', 'boulevard', 'NS', 100, 2900, -9, 30),
  st('Prince George', 'Foothills', 'boulevard', 'diag', 100, 2900, 10, 30),
  st('Prince George', '15th', 'avenue', 'EW', 100, 2900, 4, 30),
  st('Prince George', 'Patricia', 'boulevard', 'EW', 100, 1600, -5, 26,
    { note: 'City Hall is 1100 Patricia Blvd' }),
  st('Prince George', 'Lisgar', 'crescent', 'curve', 2400, 2600, -11, 14, { along: 8 }),
  // Nanaimo — harbour downtown, arterials north.
  st('Nanaimo', 'Terminal', 'avenue', 'NS', 100, 1700, -2, 28,
    { note: 'downtown waterfront arterial, Hwy 1 through town' }),
  st('Nanaimo', 'Commercial', 'street', 'NS', 1, 200, -6, 18),
  st('Nanaimo', 'Wallace', 'street', 'NS', 1, 800, -9, 20),
  st('Nanaimo', 'Bowen', 'road', 'diag', 500, 2600, 4, 30),
  st('Nanaimo', 'Rutherford', 'road', 'NS', 4200, 5600, 9, 24, { along: -4 }),
  st('Nanaimo', 'Departure Bay', 'road', 'EW', 1000, 4200, -8, 26),
  st('Nanaimo', 'Dufferin', 'crescent', 'curve', 1500, 1750, 7, 14, { along: 6 }),
  // Fraser Lake — village grid south of Hwy 16 (researched).
  st('Fraser Lake', 'Chowsunket', 'street', 'EW', 1, 300, -3, 20,
    { note: 'village main street; school at 110, inn at 210 Chowsunket St' }),
  st('Fraser Lake', 'Endako', 'avenue', 'EW', 1, 400, 2, 20,
    { note: 'library at 228 Endako Ave' }),
  st('Fraser Lake', 'Taluk', 'avenue', 'EW', 1, 400, 6, 18,
    { note: 'Mouse Mountain School at 266 Taluk Ave' }),
  st('Fraser Lake', 'Carrier', 'crescent', 'curve', 1, 300, -8, 14,
    { note: 'Village Office at 210 Carrier Cres' }),
  st('Fraser Lake', 'Nadina', 'crescent', 'curve', 1, 200, 9, 13),
  st('Fraser Lake', 'Tunasa', 'crescent', 'curve', 1, 500, -1, 15, { along: 8 }),
  st('Fraser Lake', 'Francois', 'drive', 'NS', 1, 200, 5, 16),
  st('Fraser Lake', 'Francois Lake', 'road', 'diag', 1000, 2900, 10, 24,
    { note: 'Francois Lake Road (not Drive) west to the lake resorts' }),
  // Surrey / Burnaby / Richmond — Metro Vancouver arterials.
  st('Surrey', 'King George', 'boulevard', 'diag', 6100, 10700, 0, 30,
    { note: '26 km arterial, South Surrey to the Fraser River' }),
  st('Surrey', 'Fraser Highway', 'road', 'diag', 13400, 17700, 6, 28, { label: 'Fraser Highway' }),
  st('Surrey', '104th', 'avenue', 'EW', 12400, 16000, -6, 28),
  st('Surrey', '152nd', 'street', 'NS', 6000, 10400, 8, 28),
  st('Burnaby', 'Kingsway', 'road', 'diag', 4300, 7700, 0, 28,
    { label: 'Kingsway', note: 'Metrotown commercial spine' }),
  st('Burnaby', 'Hastings', 'street', 'EW', 3700, 7700, -9, 28),
  st('Burnaby', 'Willingdon', 'avenue', 'NS', 100, 4500, 2, 26),
  st('Burnaby', 'Boundary', 'road', 'NS', 100, 4500, -9, 26),
  st('Richmond', 'No. 3', 'road', 'NS', 6000, 12000, 0, 28,
    { note: 'Canada Line runs above No. 3 Rd' }),
  st('Richmond', 'Garden City', 'road', 'NS', 6000, 12000, 6, 26),
  st('Richmond', 'Westminster Highway', 'road', 'EW', 4000, 12000, -4, 28,
    { label: 'Westminster Highway' }),
  st('Richmond', 'Alderbridge Way', 'road', 'EW', 4000, 9000, 4, 26, { label: 'Alderbridge Way' }),
  // Abbotsford / Chilliwack — Fraser Valley address grids
  // (five-digit east-west numbers follow the valley grid).
  st('Abbotsford', 'South Fraser Way', 'road', 'EW', 31000, 34000, 0, 28,
    { label: 'South Fraser Way' }),
  st('Abbotsford', 'Clearbrook', 'road', 'NS', 1900, 3400, -5, 24),
  st('Abbotsford', 'Sumas Way', 'road', 'NS', 1100, 2400, 6, 24, { label: 'Sumas Way' }),
  st('Chilliwack', 'Yale', 'road', 'EW', 45000, 46500, -3, 26),
  st('Chilliwack', 'Luckakuck Way', 'road', 'EW', 45000, 46000, 4, 24, { label: 'Luckakuck Way' }),
  st('Chilliwack', 'Vedder', 'road', 'NS', 5500, 7600, 2, 26),
]);
export const BC_STREET_CITIES = Object.freeze(
  [...new Set(BC_STREETS.map((s) => s.city))],
);
export const streetsForCity = (city) => BC_STREETS.filter((s) => s.city === city);

/** Ribbon points for a street grid line over its city cluster. */
export function streetPoints(s) {
  const city = placeByName(s.city);
  const dir = { NS: [0, 1], EW: [1, 0], diag: [0.707, 0.707], curve: [1, 0] }[s.orientation];
  // offset +east for NS streets, +south for EW streets.
  const perp = { NS: [1, 0], EW: [0, 1], diag: [0.707, -0.707], curve: [0, 1] }[s.orientation];
  const cx = city.x + perp[0] * s.offset + dir[0] * s.along;
  const cz = city.z + perp[1] * s.offset + dir[1] * s.along;
  const pts = [];
  const n = s.orientation === 'curve' ? 9 : 2;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    const bulge = s.orientation === 'curve' ? Math.cos(t * Math.PI) * s.span * 0.22 : 0;
    pts.push(Object.freeze({
      x: cx + dir[0] * t * s.span + perp[0] * bulge,
      z: cz + dir[1] * t * s.span + perp[1] * bulge,
    }));
  }
  return Object.freeze(pts);
}
/** Point + heading at fraction t along a street, side = -1/+1. */
export function streetPointAt(s, t, side = 0, sideDist = 0) {
  const pts = streetPoints(s);
  const f = Math.max(0, Math.min(1, t)) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const a = pts[i]; const b = pts[i + 1]; const u = f - i;
  let dx = b.x - a.x; let dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
  return {
    x: a.x + (b.x - a.x) * u - dz * side * sideDist,
    z: a.z + (b.z - a.z) * u + dx * side * sideDist,
    heading: Math.atan2(dx, dz),
  };
}
// Building number plaques: six per street, alternating sides of
// the road — odd numbers west/north side, even east/south side —
// numbers rising monotonically along the street.
export const BC_ADDRESS_PLAQUES = Object.freeze(BC_STREETS.flatMap((s) => {
  const plaques = [];
  for (let i = 0; i < 6; i++) {
    const t = 0.08 + i * 0.168;
    const side = i % 2 === 0 ? -1 : 1; // -1 west/north (odd), +1 east/south (even)
    let number = streetAddressAt(s, t);
    if (side < 0 && number % 2 === 0) number += 1;
    if (side > 0 && number % 2 === 1) number += 1;
    // Map odd/even side to geography: odd west (NS/diag) or
    // north (EW/curve), even east/south.
    const pointSide = (s.orientation === 'EW' || s.orientation === 'curve') ? side : -side;
    const p = streetPointAt(s, t, pointSide, 2.3);
    plaques.push(Object.freeze({
      city: s.city, street: s.label, type: s.type, number, side,
      address: `${number} ${s.label}`, x: p.x, z: p.z, heading: p.heading,
    }));
  }
  return plaques;
}));

// ---- Compass sights: key places + infrastructure -----------------
const sight = (code, label, item) => Object.freeze({
  code, label, x: item.x, z: item.z,
});
const mid = (b) => ({ x: (b.from.x + b.to.x) / 2, z: (b.from.z + b.to.z) / 2 });
export const BC_COMPASS_SIGHTS = Object.freeze([
  sight('VAN', 'Vancouver', placeByName('Vancouver')),
  sight('VIC', 'Victoria', placeByName('Victoria')),
  sight('FRA', 'Fraser Lake', placeByName('Fraser Lake')),
  sight('PG', 'Prince George', placeByName('Prince George')),
  sight('KEL', 'Kelowna', placeByName('Kelowna')),
  sight('KAM', 'Kamloops', placeByName('Kamloops')),
  sight('CRA', 'Cranbrook', placeByName('Cranbrook')),
  sight('RUP', 'Prince Rupert', placeByName('Prince Rupert')),
  sight('FSJ', 'Fort St John', placeByName('Fort St John')),
  sight('WHI', 'Whistler', placeByName('Whistler')),
  sight('HG', 'Haida Gwaii', BC_REGIONS.find((r) => r.name === 'Haida Gwaii')),
  sight('LG', 'Lions Gate Bridge', mid(BC_BRIDGES[0])),
  sight('DAM', 'W.A.C. Bennett Dam', BC_DAMS[0]),
  sight('PORT', 'Port of Vancouver', BC_PORTS[0]),
  sight('PARK', 'Garibaldi Park', BC_PARKS[0]),
  sight('ROB', 'Mount Robson', BC_MOUNTAINS[1]),
]);

// ---- Portals out (walk-through rings near the spawn) -------------
export const BC_PORTALS = Object.freeze([
  Object.freeze({ label: 'Omega Tower Elevator', short: 'ELEVATOR', route: '/skyscraper', kind: 'elevator' }),
  Object.freeze({ label: 'Renewal', short: 'RENEWAL', route: '/renewal', kind: 'renewal' }),
  Object.freeze({ label: 'Atlantis', short: 'ATLANTIS', route: '/atlantis', kind: 'city' }),
]);

// ---- Terrain elevation (metres, simplified real relief) ----------
// Mountain bands as gaussian ridges along real range lines, an
// Interior Plateau, low Fraser Valley / Peace country, lake and
// river carving, town flattening. Deterministic; the scene
// displaces its terrain mesh with this and stands the player on it.
const RIDGES = [
  // [points [lat,lon], heightM, widthDeg]
  [[[49.55, -122.95], [50.1, -123.05], [50.9, -124.3], [51.38, -125.26],
    [52.3, -127.2], [53.4, -128.8], [54.6, -129.3], [55.9, -129.6],
    [57.2, -130.2], [58.6, -132.2]], 2400, 0.85], // Coast Mountains
  [[[49.0, -114.7], [50.3, -115.7], [51.4, -116.8], [52.4, -117.9],
    [53.11, -119.16], [54.4, -120.4], [55.8, -122.2], [57.4, -124.2],
    [59.2, -127.2]], 2750, 1.0], // Rocky Mountains
  [[[49.4, -117.4], [50.3, -117.9], [51.2, -118.0]], 2200, 0.7], // Selkirks
  [[[49.6, -116.2], [50.4, -116.4], [51.0, -116.9]], 2100, 0.65], // Purcells
  [[[49.6, -118.6], [50.4, -118.9]], 1900, 0.6], // Monashees
  [[[52.3, -120.3], [53.1, -119.7]], 2100, 0.6], // Cariboos
  [[[48.65, -124.1], [49.45, -125.7], [50.35, -127.25]], 1400, 0.5], // Vancouver Island ranges
  [[[53.0, -132.2], [53.75, -132.55]], 650, 0.4], // Haida Gwaii hills
  [[[54.8, -127.3], [55.6, -126.6]], 1400, 0.7], // Skeena / Hazelton ranges
  [[[56.3, -124.6], [57.6, -125.8]], 1500, 0.9], // Omineca / northern ranges
  [[[58.6, -136.6], [59.5, -137.8]], 3200, 0.8], // Saint Elias (border)
  [[[49.2, -121.3], [49.55, -120.9]], 1800, 0.55], // Cascades (BC side)
];
function distToSegDeg(lat, lon, a, b) {
  // Longitude degrees shrink with latitude; scale so distances
  // behave like ground distance in latitude-degree units.
  const kx = COS_LAT0;
  const px = lon * kx; const py = lat;
  const ax = a[1] * kx; const ay = a[0];
  const dx = b[1] * kx - ax; const dy = b[0] - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
function ridgeHeight(lat, lon) {
  let h = 0;
  for (const [points, heightM, width] of RIDGES) {
    let d = Infinity;
    for (let i = 0; i < points.length - 1; i++)
      d = Math.min(d, distToSegDeg(lat, lon, points[i], points[i + 1]));
    const sigma = width * 0.34;
    h = Math.max(h, heightM * Math.exp(-(d * d) / (2 * sigma * sigma)));
  }
  // Named summits rise to their real elevations.
  for (const m of BC_MOUNTAINS) {
    const d = Math.hypot(lat - m.lat, (lon - m.lon) * COS_LAT0);
    h = Math.max(h, m.elevM * Math.exp(-(d * d) / (2 * 0.16 * 0.16)));
  }
  return h;
}
const smoothstep = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function elevationLatLon(lat, lon) {
  if (isWaterLatLon(lat, lon)) return -90; // seabed under the water plane
  const lake = lakeAt(lat, lon);
  if (lake) return lake.elevM;
  const inBc = isBcLandLatLon(lat, lon);
  // Base country: coast low, Interior Plateau ~900 m, Peace ~600 m,
  // Fraser Valley / Lower Mainland near sea level, Okanagan low.
  // Surrounding apron (Alberta/US/Yukon/Alaska) sits lower and
  // plainer so BC's relief reads against it.
  let base = inBc ? 260 : 420;
  if (inBc) {
    base += 680 * smoothstep(-124.6, -122.6, lon) * smoothstep(58.5, 55.5, lat); // plateau
    base -= 320 * smoothstep(-121.5, -119.5, lon) * smoothstep(54.5, 56, lat); // Peace country
    base -= 230 * smoothstep(49.55, 49.25, lat) * smoothstep(-122.6, -121.8, lon); // Fraser Valley
    base -= 420 * Math.exp(-(((lat - 49.75) ** 2) + (((lon + 119.6) * COS_LAT0) ** 2)) / 0.5); // Okanagan valley
  }
  base = Math.max(18, base);
  let elev = Math.max(base, ridgeHeight(lat, lon));
  // River valleys carve down toward the water.
  for (const r of BC_RIVERS) {
    let d = Infinity;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i]; const b = r.points[i + 1];
      d = Math.min(d, distToSegDeg(lat, lon, [a.lat, a.lon], [b.lat, b.lon]));
    }
    if (d < 0.09) elev = Math.min(elev, base * 0.55 + (elev - base * 0.55) * (d / 0.09));
  }
  // Deterministic relief so slopes are not billiard-smooth.
  elev += 42 * Math.sin(lat * 21.7 + lon * 13.1) * Math.cos(lon * 17.3 - lat * 9.2);
  elev += 18 * Math.sin(lat * 47.0) * Math.sin(lon * 39.0);
  elev = Math.max(6, elev);
  // Towns sit at their real elevations: flatten toward the nearest
  // town inside ~0.17 degrees so clusters stand in their valleys.
  let nearest = null;
  for (const p of BC_PLACES) {
    const d = Math.hypot(lat - p.lat, (lon - p.lon) * COS_LAT0);
    if (!nearest || d < nearest.d) nearest = { p, d };
  }
  if (nearest && nearest.d < 0.17) {
    const t = smoothstep(0.045, 0.17, nearest.d);
    elev = nearest.p.elevM + (elev - nearest.p.elevM) * t;
  }
  for (const m of BC_MOUNTAINS) {
    const d = Math.hypot(lat - m.lat, (lon - m.lon) * COS_LAT0);
    elev = Math.max(elev, m.elevM * Math.exp(-(d * d) / (2 * 0.16 * 0.16)));
  }
  return elev;
}
/** Metres -> scene units for terrain height (vertical exaggeration
 *  kept gentle: 4,000 m summit stands about 48 units). */
export const ELEV_UNITS_PER_M = 0.012;
export function groundHeightXZ(x, z) {
  const { lat, lon } = unproject(x, z);
  const elev = elevationLatLon(lat, lon);
  return elev < 0 ? elev * ELEV_UNITS_PER_M : Math.max(0.35, elev * ELEV_UNITS_PER_M);
}

export function nearestPlace(x, z) {
  let best = null;
  for (const p of BC_PLACES) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (!best || d < best.distUnits) best = { place: p, distUnits: d, distKm: unitsToKm(d) };
  }
  return best;
}

export function bcSummary() {
  return {
    places: BC_PLACES.length,
    mountains: BC_MOUNTAINS.length,
    ranges: BC_RANGES.length,
    regions: BC_REGIONS.length,
    forestZones: BC_FOREST_ZONES.length,
    lakes: BC_LAKES.length,
    rivers: BC_RIVERS.length,
    roads: BC_ROADS.length,
    railways: BC_RAILWAYS.length,
    bridges: BC_BRIDGES.length,
    dams: BC_DAMS.length,
    powerLines: BC_POWER_LINES.length,
    ports: BC_PORTS.length,
    parks: BC_PARKS.length,
    farms: BC_FARMS.length,
    landmarks: BC_LANDMARKS.length,
    ferries: BC_FERRIES.length,
    tunnels: BC_TUNNELS.length,
    waterSystems: BC_WATER_SYSTEMS.length,
    caves: BC_CAVES.length,
    ferryTerminals: BC_FERRY_TERMINALS.length,
    trainStations: BC_TRAIN_STATIONS.length,
    picnicSites: BC_PICNIC_SITES.length,
    streets: BC_STREETS.length,
    streetCities: BC_STREET_CITIES.length,
    addressPlaques: BC_ADDRESS_PLAQUES.length,
    portals: BC_PORTALS.length,
    compassSights: BC_COMPASS_SIGHTS.length,
    placeNames: BC_PLACES.map((p) => p.name),
    roadNames: BC_ROADS.map((r) => r.name),
    railwayNames: BC_RAILWAYS.map((r) => r.name),
    riverNames: BC_RIVERS.map((r) => r.name),
    mountainNames: BC_MOUNTAINS.map((m) => m.name),
    rangeNames: BC_RANGES.map((r) => r.name),
    regionNames: BC_REGIONS.map((r) => r.name),
    forestZoneNames: BC_FOREST_ZONES.map((z) => z.name),
    bridgeNames: BC_BRIDGES.map((b) => b.name),
    damNames: BC_DAMS.map((d) => d.name),
    portNames: BC_PORTS.map((p) => p.name),
    parkNames: BC_PARKS.map((p) => p.name),
    farmNames: BC_FARMS.map((f) => f.name),
    landmarkNames: BC_LANDMARKS.map((l) => l.name),
    tunnelNames: BC_TUNNELS.map((t) => t.name),
    waterSystemNames: BC_WATER_SYSTEMS.map((w) => w.name),
    caveNames: BC_CAVES.map((c) => c.name),
    ferryTerminalNames: BC_FERRY_TERMINALS.map((t) => t.name),
    trainStationNames: BC_TRAIN_STATIONS.map((t) => t.name),
    picnicLabels: BC_PICNIC_SITES.map((p) => p.label),
    streetLabels: BC_STREETS.map((s) => `${s.city}: ${s.rangeLabel}`),
  };
}
