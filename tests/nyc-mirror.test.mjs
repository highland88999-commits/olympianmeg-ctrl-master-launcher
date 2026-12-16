// NYC accurate mirror Phases 0-1: geography + subway graph data,
// true 1811 grid, borough fabrics, far ring, solid collision.
import assert from 'node:assert';
import {
  CENTRAL_PARK, ELLIS_POS, GOVERNORS_POS, LIBERTY_POS, NYC_AVENUES,
  NYC_BOROUGHS, NYC_BRIDGES, NYC_GRID, NYC_LANDMARKS, NYC_WRAP_PLAN,
  SPAWN, avenueX, boroughAt, broadwayDistance, broadwayXAtZ, crossStreetDir,
  isWaterZone, nycChunkBuildings, nycChunksAround, nycCollide,
  nycFarChunkBuildings, nycFarChunksAround, nycGroundHeight, nycMove,
  nycZone, signalState, streetWidthM, streetZ,
} from '../lib/nyc/city.js';
import {
  SIR_LINE, SUBWAY_GRAPH, SUBWAY_LINES, SUBWAY_STATIONS, TRUNK_COLOURS,
  builtStations, nearestStation, stationByName, stationsInBorough, subwayPath,
} from '../lib/nyc/subway.js';

// --- Borough topology (plan Phase 0 gate) ---
for (const b of NYC_BOROUGHS)
  assert.equal(boroughAt(b.anchor[0], b.anchor[1]), b.id, `${b.name} anchor`);
assert.ok(LIBERTY_POS.x < SPAWN.x && LIBERTY_POS.z > SPAWN.z, 'Liberty SW of Battery');
assert.ok(ELLIS_POS.x < LIBERTY_POS.x && ELLIS_POS.z < LIBERTY_POS.z, 'Ellis NW of Liberty');
assert.ok(GOVERNORS_POS.x > 0 && GOVERNORS_POS.z > SPAWN.z, 'Governors east in harbour');
assert.equal(nycZone(900, -1200), 'queens', 'Queens NE across East River');
assert.equal(nycZone(200, -4500), 'bronx', 'Bronx north across Harlem River');
assert.equal(nycZone(-650, 1100), 'staten-island', 'Staten Island across harbour');
assert.equal(nycZone(-800, 0), 'new-jersey', 'NJ backdrop west of Hudson');
assert.ok(isWaterZone(nycZone(-480, -800)), 'Hudson is water');
assert.ok(isWaterZone(nycZone(435, -800)), 'East River is water');
assert.ok(isWaterZone(nycZone(0, -4215)), 'Harlem River is water');
assert.ok(isWaterZone(nycZone(0, 900)), 'harbour is water');
assert.equal(NYC_BOROUGHS.reduce((s, b) => s + b.population, 0), 8804190, '2020 Census total');

// --- True 1811 grid proportions ---
assert.equal(NYC_AVENUES.length, 12, '12 avenues');
assert.equal(NYC_GRID.avenueWidthM / NYC_GRID.streetWidthM, 30 / 18, 'avenue:street ratio');
assert.ok(Math.abs(NYC_GRID.blockDepthM / NYC_GRID.streetWidthM - 61 / 18) < 0.06, 'block depth ratio');
assert.ok(NYC_GRID.blockLengthM > NYC_GRID.blockDepthM * 2.5, 'blocks long east-west');
assert.equal(streetZ(59) - streetZ(110), 51 * NYC_GRID.streetPitchM, 'park streets 59-110');
assert.equal(CENTRAL_PARK.minX, avenueX('8th') + 10, 'park west edge CPW');
assert.equal(CENTRAL_PARK.maxX, avenueX('5th') - 10, 'park east edge Fifth');
assert.equal(nycZone(-60, streetZ(80)), 'central-park');
assert.equal(streetWidthM(42), NYC_GRID.wideStreetWidthM, '42nd is a wide street');
assert.equal(streetWidthM(43), NYC_GRID.streetWidthM);
assert.equal(NYC_GRID.wideStreets.length, 15, 'fifteen wide streets');
// Broadway diagonal: Flatiron at Fifth/23rd, Times bowtie at 7th/47th.
assert.ok(Math.abs(broadwayXAtZ(streetZ(23)) - avenueX('5th')) < 1, 'Broadway x 5th at 23rd');
assert.ok(Math.abs(broadwayXAtZ(streetZ(47)) - avenueX('7th')) < 1, 'Broadway x 7th at 47th');
assert.ok(broadwayXAtZ(streetZ(110)) < broadwayXAtZ(streetZ(23)), 'Broadway runs NW uptown');
// One-way pattern: avenues alternate, Park two-way, wide streets two-way.
assert.equal(NYC_AVENUES.find((a) => a.name === '1st').dir, -1, '1st uptown');
assert.equal(NYC_AVENUES.find((a) => a.name === '2nd').dir, 1, '2nd downtown');
assert.equal(NYC_AVENUES.find((a) => a.name === 'Park').dir, 0, 'Park two-way');
assert.equal(crossStreetDir(42), 0); assert.equal(crossStreetDir(43), -1); assert.equal(crossStreetDir(44), 1);
// Signals never show both greens.
for (let t = 0; t < 120; t += 0.7) for (const s of [14, 34, 42, 57]) {
  const state = signalState(t, s);
  assert.ok(!(state.avenue === 'green' && state.cross === 'green'), 'no conflicting greens');
}

// --- Landmarks: ~30, real heights in exact ratio ---
assert.ok(NYC_LANDMARKS.length >= 29, `landmarks ${NYC_LANDMARKS.length}`);
const lm = (id) => NYC_LANDMARKS.find((l) => l.id === id);
assert.equal(lm('one-wtc').h, 541); assert.equal(lm('empire').h, 381);
assert.equal(lm('chrysler').h, 319); assert.equal(lm('liberty').h, 93);
assert.ok(lm('one-wtc').h > lm('central-park-tower').h, 'One WTC tallest');
assert.ok(Math.abs(lm('empire').z - streetZ(34)) < 1, 'Empire at 34th');
assert.ok(Math.abs(lm('chrysler').x - avenueX('Lexington')) < 1, 'Chrysler on Lexington');
assert.equal(lm('yankee-stadium').borough, 'bronx');
assert.equal(lm('unisphere').borough, 'queens');
assert.equal(lm('coney-wonder-wheel').borough, 'brooklyn');
assert.equal(lm('st-george-terminal').borough, 'staten-island');
// Bridges walkable: deck height mid-span, street level at landings.
assert.ok(NYC_BRIDGES.length >= 7);
assert.ok(nycGroundHeight(445, 175) > 18, 'Brooklyn Bridge deck mid-span');
assert.ok(nycGroundHeight(330, 175) < 2, 'Brooklyn Bridge landing ramps to street');
assert.ok(nycGroundHeight(110, 1172) > 20, 'Verrazzano deck');
assert.equal(nycGroundHeight(0, -800), 0, 'land is ground level');

// --- Chunk generator: fabrics, determinism, partition ---
const ringItems = (x, z, far = false) => {
  const chunks = far ? nycFarChunksAround(x, z) : nycChunksAround(x, z);
  return chunks.flatMap(([cx, cz]) => (far ? nycFarChunkBuildings(cx, cz) : nycChunkBuildings(cx, cz)));
};
const shapesAt = (x, z) => new Set(ringItems(x, z).filter((b) => b.kind === 'building').map((b) => b.shape));
assert.ok(shapesAt(800, 200).has('brownstone'), 'Brooklyn brownstones');
assert.ok(shapesAt(900, -1200).has('queens-brick'), 'Queens brick elevator');
assert.ok(shapesAt(200, -4500).has('bronx-deco'), 'Bronx art-deco');
assert.ok([...shapesAt(-650, 1100)].every((s) => s === 'staten-house'), 'SI detached houses only');
assert.ok(shapesAt(0, streetZ(42)).has('setback'), 'Midtown setback towers');
assert.ok(shapesAt(-800, 0).has('jersey-tower'), 'Jersey City backdrop');
// Most buildings low, clusters tall.
const midtownH = ringItems(0, streetZ(42)).filter((b) => b.kind === 'building').map((b) => b.h).sort((a, b) => a - b);
const brooklynH = ringItems(800, 200).filter((b) => b.kind === 'building').map((b) => b.h).sort((a, b) => a - b);
assert.ok(brooklynH[brooklynH.length >> 1] < 12, 'Brooklyn median low (brownstone)');
assert.ok(midtownH[midtownH.length - 1] > 90, 'Midtown cluster towers');
// No buildings in water or on Broadway; water tiles exist in harbour.
const battery = ringItems(SPAWN.x, SPAWN.z);
assert.ok(battery.some((b) => b.kind === 'water'), 'harbour water tiles');
assert.ok(battery.filter((b) => b.kind === 'building').every((b) => !isWaterZone(nycZone(b.x, b.z))), 'no buildings in water');
const grid = ringItems(0, streetZ(34));
assert.ok(grid.filter((b) => b.kind === 'building').every((b) => broadwayDistance(b.x, b.z) >= 12), 'Broadway kept clear');
assert.ok(grid.some((b) => b.kind === 'road'), 'grid roads emitted');
// Deterministic + chunk partition (centres inside their chunk).
assert.deepEqual(nycChunkBuildings(2, -9), nycChunkBuildings(2, -9));
for (const b of nycChunkBuildings(2, -9)) {
  assert.ok(b.x >= 256 && b.x < 384 && b.z >= -1152 && b.z < -1024, 'building centre in chunk');
}
// Far ring: impostors only, no roads/trees, covers ring 3-6.
assert.equal(nycFarChunksAround(0, 0).length, 13 * 13 - 25, 'far ring chunk count');
const far = ringItems(0, streetZ(42), true);
assert.ok(far.some((b) => b.kind === 'building'), 'far skyline impostors');
assert.ok(far.every((b) => b.kind !== 'road' && b.kind !== 'tree'), 'far ring no roads/trees');
// Every fabric shape has a catalogued wrap plan (procedural fallback).
for (const shape of ['brownstone', 'queens-brick', 'bronx-deco', 'staten-house', 'glass', 'setback'])
  assert.ok(NYC_WRAP_PLAN[shape].planned.startsWith('public/textures/nyc/'), `${shape} wrap catalogued`);

// --- Solid collision: AABB, rotated OBB, swept anti-tunnel ---
const wall = [{ x: 0, z: 0, w: 4, d: 40, solid: true }];
assert.ok(nycMove({ x: -30, z: 0 }, { x: 60, z: 0 }, 0.4, wall).x < -2, 'swept move cannot tunnel');
const rotated = nycCollide({ x: 0, z: 0 }, 0.4, [{ x: 0, z: 0, w: 20, d: 10, rot: 0.5, solid: true }]);
assert.ok(Math.hypot(rotated.x, rotated.z) > 5, 'rotated solid pushes out');
assert.deepEqual(nycCollide({ x: 100, z: 100 }, 0.4, wall), { x: 100, z: 100 }, 'clear space untouched');

// --- Subway graph (Phase 0 data) ---
assert.ok(SUBWAY_STATIONS.length > 400, `graph stations ${SUBWAY_STATIONS.length} (real 472)`);
assert.ok(builtStations().length >= 120 && builtStations().length <= 175, `built set ${builtStations().length}`);
assert.equal(stationsInBorough('staten-island').length, 0, 'Staten Island has no subway');
assert.equal(SIR_LINE.isSubway, false, 'SIR labelled as itself');
assert.ok(stationsInBorough('manhattan').length > 100, 'Manhattan trunk stations');
for (const b of ['brooklyn', 'queens', 'bronx']) assert.ok(stationsInBorough(b).length > 40, `${b} stations`);
const gLine = SUBWAY_LINES.find((l) => l.id === 'G');
assert.ok(gLine.stops.every((s) => s.borough !== 'manhattan'), 'G never enters Manhattan');
assert.equal(TRUNK_COLOURS.red, '#ee352e'); assert.equal(TRUNK_COLOURS.lime, '#6cbe45');
const serviceIds = new Set(SUBWAY_LINES.map((l) => l.id));
for (const id of ['1', '2', '3', '4', '5', '6', '7', 'A', 'C', 'E', 'B', 'D', 'F', 'M', 'N', 'Q', 'R', 'W', 'J', 'Z', 'L', 'G', 'S'])
  assert.ok(serviceIds.has(id), `service ${id} in graph`);
const timesSq = stationByName('Times Sq-42nd St');
for (const id of ['1', '2', '3', '7', 'N', 'Q', 'R', 'W', 'S'])
  assert.ok(timesSq.services.includes(id), `Times Sq serves ${id}`);
assert.ok(stationByName('Atlantic Av-Barclays Center').built, 'Atlantic in build set');
assert.ok(stationByName('Flushing-Main St').elevated, 'Flushing elevated');
const path = subwayPath('South Ferry', 'Times Sq-42nd St');
assert.ok(path && path[0] === 'South Ferry' && path[path.length - 1] === 'Times Sq-42nd St', 'red line path');
assert.ok(subwayPath('Flushing-Main St', 'Atlantic Av-Barclays Center'), 'Queens to Brooklyn path');
assert.ok(subwayPath('St. George', 'Tottenville'), 'SIR path');
assert.equal(subwayPath('South Ferry', 'Nowhere Station'), null);
assert.ok(SUBWAY_GRAPH.edges.every((e) => e.distanceM > 0 && e.distanceM < 2200), 'edge distances sane (express gaps longest)');
assert.equal(nearestStation(SPAWN.x, SPAWN.z).station.borough, 'manhattan');

console.log(`nyc-mirror: all assertions pass (${SUBWAY_STATIONS.length} graph stations, ${builtStations().length} built set, ${NYC_LANDMARKS.length} landmarks)`);
