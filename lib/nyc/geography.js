// lib/nyc/geography.js — NYC accurate mirror, Phase 0 data (Merlin,
// Dec 16 2026; plan ~/workspace/nyc-mirror/PLAN.md). Pure data +
// pure functions, node-testable, no rendering. The scene renders
// what this module says; collision, generator and (later) subway /
// traffic all derive from the same tables so they cannot disagree.
//
// Scale strategy (plan §3): human scale true, landmark heights keep
// exact real ratios at one shared x0.55 factor, horizontal accordion
// ~1:3. Local axes: -z = uptown along the 1811 grid, +x = east
// (toward Brooklyn/Queens). The whole city group is rotated by
// NYC_GRID_TILT_RAD in the scene so uptown reads north-northeast
// (~29 deg to true north) while collision stays axis-aligned here.
// Origin: the Battery. Spawn and Liberty keep their Dec 16 spots.

export const NYC_CHUNK_M = 128;
export const NYC_STREAM_RADIUS = 2; // near ring: 25 chunks, full detail
export const NYC_FAR_RADIUS = 6; // far ring: skyline impostors, no collision
export const NYC_HEIGHT_SCALE = 0.55;
export const NYC_GRID_TILT_DEG = 29;
export const NYC_GRID_TILT_RAD = -NYC_GRID_TILT_DEG * Math.PI / 180; // uptown = NNE
export const LIBERTY_POS = Object.freeze({ x: -260, z: 420 }); // harbour, SW of Battery
export const ELLIS_POS = Object.freeze({ x: -455, z: 310 }); // NW of Liberty
export const GOVERNORS_POS = Object.freeze({ x: 335, z: 460 }); // E, across Buttermilk Channel
export const SPAWN = Object.freeze({ x: 0, z: 245, yaw: 2.16 }); // Battery, facing Liberty/downtown
export const MIRROR_BOUNDS = Object.freeze({ minX: -1100, maxX: 1900, minZ: -4700, maxZ: 1800 });

export const NYC_RESEARCH = Object.freeze({
  buildingsTotal: 1080000, taxLots: 818000, over100ft: 8859,
  manhattanOver100ft: 6509, highRises35m: 7000, over198m: 106,
  over100m: 944, avenues: 12, avenueWidthM: 30, streetWidthM: 18,
  blockDepthM: 61, blockLengthM: [183, 280], crossStreets: 155,
  gridTiltDeg: 29, islandKm: [21, 3.7], population: 8804190,
  landSqMi: 300.5, bridgesTunnels: 789, taxis: 13000,
  subwayStations: 472, subwayRoutes: 28, subwayTrackMiles: 665,
  centralParkAcres: 843, libertyHeightM: 93,
});

// Five boroughs (2020 Census, plan §1.1). anchor = a point that must
// classify into that borough; the tests hold the map to it.
export const NYC_BOROUGHS = Object.freeze([
  { id: 'manhattan', name: 'Manhattan', county: 'New York', population: 1694251, landSqMi: 22.7, density: 74781, anchor: [0, -800], character: 'The grid; both tower clusters' },
  { id: 'brooklyn', name: 'Brooklyn', county: 'Kings', population: 2736074, landSqMi: 69.4, density: 39438, anchor: [800, 200], character: 'Brownstone rows, Downtown Brooklyn towers' },
  { id: 'queens', name: 'Queens', county: 'Queens', population: 2405464, landSqMi: 108.7, density: 22125, anchor: [900, -1200], character: 'Low brick and garden apartments, Long Island City towers' },
  { id: 'bronx', name: 'The Bronx', county: 'Bronx', population: 1472654, landSqMi: 42.2, density: 34920, anchor: [200, -4500], character: 'Only mainland borough; Grand Concourse art-deco' },
  { id: 'staten-island', name: 'Staten Island', county: 'Richmond', population: 495747, landSqMi: 57.5, density: 8618, anchor: [-650, 1100], character: 'Detached houses, ferry, Verrazzano' },
]);

// ---- The 1811 grid at mirror scale (plan §3.5) -------------------
// Real ratios kept: avenue : street : block-depth = 30 : 18 : 61
// becomes 10 : 6 : 20 m; blocks long east-west (54 m between avenue
// centrelines at 64 m pitch). Wide streets are the real fifteen.
export const NYC_GRID = Object.freeze({
  avenueWidthM: 10, streetWidthM: 6, wideStreetWidthM: 10,
  blockDepthM: 20, blockLengthM: 54, avenuePitchM: 64, streetPitchM: 26,
  houstonZ: -60, firstStreet: 1, lastStreet: 155,
  wideStreets: Object.freeze([14, 23, 34, 42, 57, 72, 79, 86, 96, 106, 116, 125, 135, 145, 155]),
});
// Twelve avenues west to east. dir: one-way traffic direction in
// local space (-1 = uptown/-z, +1 = downtown/+z, 0 = two-way),
// the real alternating pattern in spirit (1st up, 2nd down, ...).
export const NYC_AVENUES = Object.freeze([
  { name: '11th', x: -352, dir: 1 }, { name: '10th', x: -288, dir: -1 },
  { name: '9th', x: -224, dir: 1 }, { name: '8th', x: -160, dir: -1 },
  { name: '7th', x: -96, dir: 1 }, { name: '6th', x: -32, dir: -1 },
  { name: '5th', x: 32, dir: 1 }, { name: 'Park', x: 96, dir: 0 },
  { name: 'Lexington', x: 160, dir: 1 }, { name: '3rd', x: 224, dir: -1 },
  { name: '2nd', x: 288, dir: 1 }, { name: '1st', x: 352, dir: -1 },
]);
export const avenueX = (name) => {
  const a = NYC_AVENUES.find((v) => v.name === name);
  if (!a) throw new Error(`unknown avenue ${name}`);
  return a.x;
};
export const streetZ = (n) => NYC_GRID.houstonZ - (n - 1) * NYC_GRID.streetPitchM;
export const streetNumberAtZ = (z) => 1 + (NYC_GRID.houstonZ - z) / NYC_GRID.streetPitchM;
export const streetWidthM = (n) => (NYC_GRID.wideStreets.includes(n) ? NYC_GRID.wideStreetWidthM : NYC_GRID.streetWidthM);
// Cross streets one-way alternating (even eastbound, odd westbound
// in spirit); the wide crosstown streets carry both ways.
export const crossStreetDir = (n) => (NYC_GRID.wideStreets.includes(n) ? 0 : (n % 2 === 0 ? 1 : -1));

// Broadway: the diagonal that cuts the grid (Flatiron wedge at 23rd,
// Times Square bowtie at 42nd-47th), then the pre-grid run to the
// Battery. Points are [z, x], north to south order irrelevant.
export const BROADWAY_POINTS = Object.freeze([
  [260, 8], [180, 42], [60, 72], [-60, 92], [streetZ(14), 66],
  [streetZ(23), avenueX('5th')], [streetZ(34), avenueX('6th')],
  [streetZ(42), -84], [streetZ(47), avenueX('7th')],
  [streetZ(57), -128], [streetZ(72), avenueX('8th')],
  [streetZ(86), -186], [streetZ(110), -226], [streetZ(155), -276],
  [-4300, -300],
]);
export function broadwayXAtZ(z) {
  const pts = BROADWAY_POINTS;
  if (z >= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (z >= pts[i][0]) {
      const [z1, x1] = pts[i - 1]; const [z0, x0] = pts[i];
      return x0 + (x1 - x0) * ((z - z0) / (z1 - z0));
    }
  }
  return pts[pts.length - 1][1];
}
export const broadwayDistance = (x, z) => Math.abs(x - broadwayXAtZ(z));

// Central Park carved from the grid: 59th-110th, Fifth to CPW (8th).
export const CENTRAL_PARK = Object.freeze({
  minX: avenueX('8th') + 10, maxX: avenueX('5th') - 10,
  minZ: streetZ(110), maxZ: streetZ(59),
});
// Outer parks as ellipses [cx, cz, rx, rz].
export const NYC_PARKS = Object.freeze([
  { id: 'prospect-park', name: 'Prospect Park', borough: 'brooklyn', cx: 820, cz: 60, rx: 150, rz: 210 },
  { id: 'flushing-meadows', name: 'Flushing Meadows', borough: 'queens', cx: 1180, cz: -1330, rx: 190, rz: 260 },
  { id: 'bronx-park', name: 'Bronx Park', borough: 'bronx', cx: 520, cz: -4520, rx: 220, rz: 200 },
  { id: 'snug-harbor', name: 'Snug Harbor', borough: 'staten-island', cx: -620, cz: 820, rx: 130, rz: 110 },
  { id: 'battery-park', name: 'Battery Park', borough: 'manhattan', cx: -40, cz: 248, rx: 150, rz: 34 },
]);
const inEllipse = (x, z, cx, cz, rx, rz) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1;
export const parkAt = (x, z) => {
  if (x >= CENTRAL_PARK.minX && x <= CENTRAL_PARK.maxX && z >= CENTRAL_PARK.minZ && z <= CENTRAL_PARK.maxZ)
    return { id: 'central-park', name: 'Central Park', borough: 'manhattan' };
  return NYC_PARKS.find((p) => inEllipse(x, z, p.cx, p.cz, p.rx, p.rz)) || null;
};

// Manhattan half-width: full grid width uptown, tapering to the
// Battery tip. East River x in (395, 475); Hudson west of the shore
// to the New Jersey backdrop at x = -560.
export const manhattanHalfWidth = (z) => {
  if (z <= NYC_GRID.houstonZ) return 395;
  const t = Math.min(1, (z - NYC_GRID.houstonZ) / 330);
  return 395 - t * 105;
};
export const EAST_RIVER = Object.freeze({ minX: 395, maxX: 475 });
export const NEW_JERSEY_X = -560;
export const HARLEM_RIVER = Object.freeze({ minZ: -4250, maxZ: -4180 });

// Zone by world position — the one geography every system shares.
// Endless past the mirror edge (settled law, no barriers): New
// Jersey fabric west, Long Island fabric east, Bronx fabric north,
// open Atlantic south. Accuracy fades; movement never stops.
export function nycZone(x, z) {
  if (Math.hypot(x - LIBERTY_POS.x, z - LIBERTY_POS.z) < 52) return 'liberty-island';
  if (inEllipse(x, z, ELLIS_POS.x, ELLIS_POS.z, 95, 42)) return 'ellis-island';
  if (inEllipse(x, z, GOVERNORS_POS.x, GOVERNORS_POS.z, 95, 70)) return 'governors-island';
  const park = parkAt(x, z);
  if (park) return park.id;
  if (z > 270) { // harbour and the south shores
    if (x >= EAST_RIVER.maxX) return z <= 1180 ? 'brooklyn' : 'atlantic';
    if (z >= 680 && z <= 1700 && x >= -1050 && x <= -300) return 'staten-island';
    if (x <= NEW_JERSEY_X) return z > 1750 ? 'atlantic' : 'new-jersey';
    return z > 1780 ? 'atlantic' : 'harbour';
  }
  if (x <= NEW_JERSEY_X) return 'new-jersey';
  if (z >= HARLEM_RIVER.minZ && z <= HARLEM_RIVER.maxZ && x < EAST_RIVER.maxX) return 'harlem-river';
  if (z < HARLEM_RIVER.minZ) return x < -250 ? 'hudson' : 'bronx';
  if (x > EAST_RIVER.minX) {
    if (x < EAST_RIVER.maxX) return 'east-river';
    // Brooklyn / Queens share Long Island; the border slants NE.
    return z < -650 - (x - EAST_RIVER.maxX) * 0.12 ? 'queens' : 'brooklyn';
  }
  const hw = manhattanHalfWidth(z);
  if (x < -hw) return 'hudson';
  if (x > hw) return 'east-river';
  if (z > NYC_GRID.houstonZ) return 'downtown'; // pre-grid old city
  if (z > streetZ(34)) return 'lower-grid';
  if (z > streetZ(59)) return 'midtown';
  if (z > streetZ(110)) return 'upper';
  if (z > streetZ(155)) return 'harlem';
  return 'uptown';
}
export const WATER_ZONES = Object.freeze(['harbour', 'hudson', 'east-river', 'harlem-river', 'atlantic']);
export const isWaterZone = (zone) => WATER_ZONES.includes(zone);
export function boroughAt(x, z) {
  const zone = nycZone(x, z);
  if (['downtown', 'lower-grid', 'midtown', 'upper', 'harlem', 'uptown', 'central-park', 'battery-park'].includes(zone)) return 'manhattan';
  if (['brooklyn', 'prospect-park'].includes(zone)) return 'brooklyn';
  if (['queens', 'flushing-meadows'].includes(zone)) return 'queens';
  if (['bronx', 'bronx-park'].includes(zone)) return 'bronx';
  if (['staten-island', 'snug-harbor'].includes(zone)) return 'staten-island';
  return null; // water, islands, New Jersey backdrop
}

// ---- Landmarks (~30, real heights, real relative positions) ------
// h = real architectural height in metres; the scene applies the
// one shared NYC_HEIGHT_SCALE. No landmark is individually fudged.
export const NYC_LANDMARKS = Object.freeze([
  { id: 'one-wtc', name: 'One World Trade Center', x: -105, z: 140, h: 541, w: 62, shape: 'taper', borough: 'manhattan' },
  { id: 'woolworth', name: 'Woolworth Building', x: 38, z: 185, h: 241, w: 36, shape: 'spire', borough: 'manhattan' },
  { id: 'flatiron', name: 'Flatiron Building', x: avenueX('5th') + 16, z: streetZ(23), h: 87, w: 34, shape: 'wedge', borough: 'manhattan' },
  { id: 'empire', name: 'Empire State Building', x: 0, z: streetZ(34), h: 381, w: 57, shape: 'setback-spire', borough: 'manhattan' },
  { id: 'chrysler', name: 'Chrysler Building', x: avenueX('Lexington'), z: streetZ(42), h: 319, w: 42, shape: 'crown', borough: 'manhattan' },
  { id: 'one-vanderbilt', name: 'One Vanderbilt', x: avenueX('Park'), z: streetZ(42) - 14, h: 427, w: 44, shape: 'taper', borough: 'manhattan' },
  { id: '270-park', name: '270 Park Avenue', x: avenueX('Park'), z: streetZ(48), h: 423, w: 48, shape: 'setback', borough: 'manhattan' },
  { id: 'grand-central', name: 'Grand Central Terminal', x: avenueX('Park'), z: streetZ(42) + 26, h: 48, w: 74, d: 42, shape: 'hall', borough: 'manhattan' },
  { id: 'nypl', name: 'New York Public Library', x: avenueX('5th') + 18, z: streetZ(42), h: 27, w: 56, d: 34, shape: 'hall', borough: 'manhattan' },
  { id: 'times-square', name: 'Times Square', x: -90, z: streetZ(45), h: 36, w: 44, d: 90, shape: 'plaza', borough: 'manhattan' },
  { id: 'penn-station', name: 'Penn Station / Moynihan', x: avenueX('8th') - 26, z: streetZ(34), h: 30, w: 84, d: 60, shape: 'hall', borough: 'manhattan' },
  { id: '30-hudson-yards', name: '30 Hudson Yards', x: avenueX('11th') + 18, z: streetZ(33), h: 387, w: 46, shape: 'setback', borough: 'manhattan' },
  { id: 'nyt-building', name: 'New York Times Building', x: avenueX('8th'), z: streetZ(41), h: 319, w: 40, shape: 'slab', borough: 'manhattan' },
  { id: 'un-headquarters', name: 'United Nations Headquarters', x: 372, z: streetZ(45), h: 154, w: 26, d: 96, shape: 'slab', borough: 'manhattan' },
  { id: 'central-park-tower', name: 'Central Park Tower', x: -112, z: streetZ(57), h: 472, w: 36, shape: 'slab', borough: 'manhattan' },
  { id: '111-west-57th', name: '111 West 57th', x: -78, z: streetZ(57), h: 435, w: 28, shape: 'slab', borough: 'manhattan' },
  { id: '432-park', name: '432 Park Avenue', x: avenueX('Park'), z: streetZ(56), h: 426, w: 30, shape: 'slab', borough: 'manhattan' },
  { id: 'met-museum', name: 'The Met Museum', x: avenueX('5th') - 4, z: streetZ(82), h: 32, w: 70, d: 44, shape: 'hall', borough: 'manhattan' },
  { id: 'apollo-theatre', name: 'Apollo Theatre', x: avenueX('7th'), z: streetZ(125), h: 18, w: 40, d: 24, shape: 'hall', borough: 'manhattan' },
  { id: 'downtown-brooklyn-tower', name: 'Downtown Brooklyn tower', x: 615, z: 130, h: 219, w: 40, shape: 'slab', borough: 'brooklyn' },
  { id: 'coney-wonder-wheel', name: 'Coney Island Wonder Wheel', x: 780, z: 1085, h: 46, w: 46, shape: 'wheel', borough: 'brooklyn' },
  { id: 'lic-tower', name: 'Long Island City tower', x: 585, z: streetZ(44), h: 237, w: 42, shape: 'slab', borough: 'queens' },
  { id: 'unisphere', name: 'Unisphere', x: 1180, z: -1245, h: 43, w: 37, shape: 'globe', borough: 'queens' },
  { id: 'yankee-stadium', name: 'Yankee Stadium', x: -60, z: -4400, h: 34, w: 118, d: 118, shape: 'stadium', borough: 'bronx' },
  { id: 'st-george-terminal', name: 'St. George Ferry Terminal', x: -515, z: 705, h: 22, w: 70, d: 36, shape: 'hall', borough: 'staten-island' },
  { id: 'ellis-island-hall', name: 'Ellis Island immigration hall', x: ELLIS_POS.x, z: ELLIS_POS.z, h: 40, w: 96, d: 34, shape: 'hall', borough: null },
  { id: 'governors-island-hall', name: 'Governors Island', x: GOVERNORS_POS.x, z: GOVERNORS_POS.z, h: 18, w: 60, d: 34, shape: 'hall', borough: null },
  { id: 'jersey-city-tower', name: 'Jersey City tower (99 Hudson)', x: -645, z: 60, h: 274, w: 44, shape: 'slab', borough: null },
  { id: 'liberty', name: 'Statue of Liberty', x: LIBERTY_POS.x, z: LIBERTY_POS.z, h: 93, w: 30, shape: 'statue', borough: null },
]);

// Bridges: walkable decks (plan §5). deckH at mirror scale; the
// deck ramps from street level at both landings (nycGroundHeight).
export const NYC_BRIDGES = Object.freeze([
  { id: 'brooklyn-bridge', name: 'Brooklyn Bridge', from: [325, 175], to: [565, 175], deckH: 24, towerH: 46, width: 17, towers: [0.32, 0.68], material: 'stone' },
  { id: 'manhattan-bridge', name: 'Manhattan Bridge', from: [325, 55], to: [565, 55], deckH: 24, towerH: 40, width: 17, towers: [0.35, 0.65], material: 'steel-blue' },
  { id: 'williamsburg-bridge', name: 'Williamsburg Bridge', from: [325, -235], to: [565, -235], deckH: 24, towerH: 38, width: 16, towers: [0.35, 0.65], material: 'steel' },
  { id: 'queensboro-bridge', name: 'Queensboro Bridge', from: [325, streetZ(59)], to: [605, streetZ(59)], deckH: 26, towerH: 42, width: 17, towers: [0.3, 0.55, 0.8], material: 'cantilever' },
  { id: 'george-washington-bridge', name: 'George Washington Bridge', from: [-715, -3920], to: [-245, -3920], deckH: 30, towerH: 58, width: 18, towers: [0.28, 0.72], material: 'steel' },
  { id: 'verrazzano-bridge', name: 'Verrazzano-Narrows Bridge', from: [-305, 1290], to: [525, 1055], deckH: 32, towerH: 62, width: 19, towers: [0.3, 0.7], material: 'steel' },
  { id: 'broadway-bridge', name: 'Broadway Bridge', from: [-282, -4090], to: [-248, -4370], deckH: 14, towerH: 20, width: 15, towers: [0.5], material: 'steel' },
]);
const smoothstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function bridgeAt(x, z) {
  for (const b of NYC_BRIDGES) {
    const [x1, z1] = b.from; const [x2, z2] = b.to;
    const dx = x2 - x1; const dz = z2 - z1; const len2 = dx * dx + dz * dz;
    const t = ((x - x1) * dx + (z - z1) * dz) / len2;
    if (t < 0 || t > 1) continue;
    const px = x1 + dx * t; const pz = z1 + dz * t;
    if (Math.hypot(x - px, z - pz) <= b.width / 2) return { bridge: b, t };
  }
  return null;
}
// Walkable ground height: bridge decks ramp up from both landings,
// harbour islands sit a little proud of the water, everything else
// (land, water surface) is 0. Falling off a deck is allowed — the
// ground simply drops; nothing turns the player back.
export function nycGroundHeight(x, z) {
  const hit = bridgeAt(x, z);
  if (hit) return hit.bridge.deckH * smoothstep(0, 0.28, hit.t) * smoothstep(1, 0.72, hit.t);
  const zone = nycZone(x, z);
  if (zone === 'liberty-island') return 3;
  if (zone === 'ellis-island' || zone === 'governors-island') return 2.5;
  return 0;
}

// Staten Island Ferry route, Battery <-> St. George, passing
// Liberty (plan §1.5). Harbour ship channel runs to the Narrows.
export const FERRY_ROUTE = Object.freeze([[25, 292], [-110, 425], [-290, 555], [-495, 688]]);
export const SHIP_CHANNEL = Object.freeze([[-60, 760], [40, 1080], [120, 1420], [160, 1850]]);

// Signal cycle (data for Phase 3 traffic; proven now): one shared
// clock, avenue green wave offset by street number, never both green.
export const SIGNAL_CYCLE_S = 28;
export function signalState(timeS, streetNumber) {
  const phase = (((timeS + streetNumber * 1.6) % SIGNAL_CYCLE_S) + SIGNAL_CYCLE_S) % SIGNAL_CYCLE_S;
  const avenueGreen = phase < 15;
  const crossGreen = phase >= 17 && phase < 26;
  return { avenue: avenueGreen ? 'green' : 'red', cross: crossGreen ? 'green' : 'red', phase };
}

// Wrap catalog (catalogue first, plan §2/§9): the 7 Liberty wraps
// already in the repo are reused as-is. The 37-wrap mirror pack and
// the earlier 18-wrap pack are prepared for relay, NOT yet in the
// repo — until that art returns and is verified against its map,
// every fabric below renders with its procedural canvas wrap.
export const NYC_WRAP_PLAN = Object.freeze({
  brownstone: { planned: 'public/textures/nyc/nyc-brooklyn-limestone-row.jpg', base: '#6e4a38', win: '#2a1e16', cols: 3, rows: 5, stoop: true },
  limestone: { planned: 'public/textures/nyc/nyc-brooklyn-limestone-row.jpg', base: '#a79b88', win: '#38302a', cols: 3, rows: 5, stoop: true },
  walkup: { planned: 'public/textures/nyc/nyc-prewar-apartment.jpg', base: '#8a5f47', win: '#33241a', cols: 4, rows: 6, stoop: false },
  loft: { planned: 'public/textures/nyc/nyc-warehouse-waterfront.jpg', base: '#9a8a76', win: '#3a3428', cols: 5, rows: 8, stoop: false },
  warehouse: { planned: 'public/textures/nyc/nyc-warehouse-waterfront.jpg', base: '#7a4636', win: '#2c211c', cols: 5, rows: 6, stoop: false },
  'queens-brick': { planned: 'public/textures/nyc/nyc-queens-brick-elevator.jpg', base: '#9c6a4a', win: '#2e2a26', cols: 5, rows: 6, stoop: false },
  'bronx-deco': { planned: 'public/textures/nyc/nyc-bronx-artdeco-concourse.jpg', base: '#b09a76', win: '#38302a', cols: 4, rows: 7, stoop: false },
  'staten-house': { planned: 'public/textures/nyc/nyc-staten-detached-house.jpg', base: '#c9bfa8', win: '#3a4048', cols: 3, rows: 3, stoop: false },
  'garden-apartment': { planned: 'public/textures/nyc/nyc-queens-brick-elevator.jpg', base: '#a87c58', win: '#2e2a26', cols: 6, rows: 4, stoop: false },
  slab: { planned: 'public/textures/nyc/nyc-office-slab-1960s.jpg', base: '#7d8894', win: '#2c3844', cols: 6, rows: 12, stoop: false },
  glass: { planned: 'public/textures/nyc/nyc-un-glass-slab.jpg', base: '#5f7d94', win: '#bfe0f2', cols: 8, rows: 16, stoop: false },
  setback: { planned: 'public/textures/nyc/nyc-office-slab-1960s.jpg', base: '#a89a84', win: '#40382c', cols: 6, rows: 14, stoop: false },
  'jersey-tower': { planned: 'public/textures/nyc/nyc-far-skyline-silhouette.jpg', base: '#6d8091', win: '#31404e', cols: 7, rows: 18, stoop: false },
});
export const LIBERTY_WRAPS = Object.freeze([
  'liberty-robe', 'liberty-crown', 'liberty-torch', 'liberty-tablet',
  'liberty-pedestal', 'liberty-harbour-water', 'liberty-harbour-sky',
].map((n) => `/textures/god-planets/${n}.jpg`));
