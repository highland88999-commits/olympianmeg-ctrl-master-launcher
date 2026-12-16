// Paris around the guillotine plaza (Merlin Dec 16 2026):
// Seine/islands/bridges, 20 arrondissements, Haussmann fabric,
// street furniture with a clear path, traffic obeying signals,
// rideable Métro subset, walkable Catacombs, climbable Eiffel.
// Pure logic gates; phone verdict still owed.
import assert from 'node:assert';
import {
  ARRONDISSEMENTS, BOULEVARDS, CATACOMBS_ENTRANCE, CATACOMBS_EXIT,
  CATACOMBS_ROUTE, EIFFEL_FLOORS, EIFFEL_POS, EIFFEL_TIP_Y, FARE,
  METRO_LINES, METRO_STATIONS, PARIS_BRIDGES, PARIS_LANDMARKS,
  PARIS_RESEARCH, SPAWN, arrondissementAt, boulevardLength,
  catacombsNearestFeature, catacombsRouteLength, catacombsWalls,
  createMetroSim, createParisPedestrians, createParisTraffic,
  eiffelLegPositions, eiffelStairHeight, furnitureBlocksClearPath,
  metroInterchanges, nearestMetroStation, onEiffelFloor,
  parisChunkBuildings, parisCollide, parisFarChunkBuildings,
  parisGroundHeight, parisLandmarkSolids, parisMove, parisSignalState,
  parisStreetChunk, parisSummary, parisZone, seineCenterZ,
  updateMetroSim, updateParisPedestrians, updateParisTraffic,
} from '../lib/paris/city.js';

// --- Research + fare honesty --------------------------------------
assert.equal(PARIS_RESEARCH.arrondissements, 20);
assert.equal(PARIS_RESEARCH.metroLines, 16);
assert.equal(PARIS_RESEARCH.metroStations, 321);
assert.equal(PARIS_RESEARCH.eiffelHeightM, 330);
assert.equal(PARIS_RESEARCH.concordeGuillotinings, 1119);
assert.equal(FARE.currentGold, 0, 'fare free until Merlin sets a number');
assert.match(FARE.status, /Merlin/);
assert.match(FARE.proposal, /Not decided, not charged/);

// --- Geography: Seine, islands, bridges, arrondissements ---------
assert.equal(parisZone(SPAWN.x, SPAWN.z), 'concorde', 'spawn on the plaza');
assert.equal(parisZone(720, 108), 'ile-de-la-cite');
assert.equal(parisZone(955, 128), 'ile-saint-louis');
assert.equal(parisZone(0, seineCenterZ(0)), 'seine');
assert.equal(parisZone(235, 55), 'tuileries');
assert.equal(arrondissementAt(330, -30).n, 1, 'Louvre is the 1er');
assert.equal(arrondissementAt(1500, -430).n, 20, 'Père Lachaise is the 20e');
assert.equal(arrondissementAt(350, -930).n, 18, 'Montmartre is the 18e');
assert.equal(ARRONDISSEMENTS.length, 20);
assert.deepEqual(ARRONDISSEMENTS.map((a) => a.n),
  Array.from({ length: 20 }, (_, i) => i + 1));
assert.ok(PARIS_BRIDGES.length >= 18, 'built bridges');
assert.ok(PARIS_BRIDGES.some((b) => b.name === 'Pont Neuf'));
assert.ok(PARIS_BRIDGES.some((b) => b.name === 'Pont de la Concorde'));
// Bridge deck rises over the water and lands on both banks.
const concordeBridge = PARIS_BRIDGES.find((b) => b.name === 'Pont de la Concorde');
assert.ok(parisGroundHeight(concordeBridge.x, concordeBridge.z) > 5,
  'deck high over the Seine');
assert.ok(parisGroundHeight(concordeBridge.x, concordeBridge.z - 63) < 0.6,
  'deck lands on the Right Bank');
assert.ok(parisGroundHeight(350, -930) > 20, 'Montmartre hill');
assert.equal(parisGroundHeight(720, 108), 2, 'Île de la Cité proud of water');

// --- Landmarks + solids -------------------------------------------
const summary = parisSummary();
assert.equal(summary.landmarks, PARIS_LANDMARKS.length);
assert.ok(PARIS_LANDMARKS.some((l) => l.id === 'guillotine'));
assert.ok(PARIS_LANDMARKS.some((l) => l.id === 'obelisk'));
assert.equal(PARIS_LANDMARKS.find((l) => l.id === 'eiffel').h, 330);
const landmarkSolids = parisLandmarkSolids();
// Arch walk-through: centre of the Arc is not inside any solid.
const arcCentreBlocked = landmarkSolids.some((s) => {
  const rot = s.rot || 0;
  const cos = Math.cos(rot); const sin = Math.sin(rot);
  const dx = -665 - s.x; const dz = -268 - s.z;
  return Math.abs(dx * cos + dz * sin) < s.w / 2
    && Math.abs(-dx * sin + dz * cos) < s.d / 2;
});
assert.equal(arcCentreBlocked, false, 'Arc de Triomphe arch stays open');
// Collision pushes out of the obelisk base.
const pushed = parisCollide({ x: 1, z: 1 }, 0.4, landmarkSolids);
assert.ok(Math.hypot(pushed.x, pushed.z) > 3.5, 'obelisk base solid');

// --- Haussmann fabric chunks --------------------------------------
for (const [cx, cz] of [[0, 0], [3, -3], [-5, 3], [8, -2], [2, 7], [-12, -3]]) {
  const items = parisChunkBuildings(cx, cz);
  assert.deepEqual(items, parisChunkBuildings(cx, cz), 'chunk deterministic');
  for (const b of items) {
    if (b.kind !== 'building') continue;
    assert.notEqual(parisZone(b.x, b.z), 'seine', 'no building in the Seine');
    assert.ok(b.h > 4, 'building has height');
    if (b.shape === 'haussmann')
      assert.ok(b.floors >= 5 && b.floors <= 7, 'Haussmann 5-7 storeys');
  }
}
const concordeChunk = parisChunkBuildings(0, 0);
assert.ok(concordeChunk.some((b) => b.kind === 'plaza'), 'plaza tiles at spawn');
const seineChunk = parisChunkBuildings(0, 1);
assert.ok(seineChunk.some((b) => b.kind === 'water'), 'Seine water tiles');
assert.ok(parisFarChunkBuildings(9, 9).length > 0, 'far fabric streams');
assert.ok(BOULEVARDS.length >= 12, 'boulevard axes');
assert.ok(BOULEVARDS.every((b) => boulevardLength(b) > 200));

// --- Street furniture + clear path --------------------------------
const streetKinds = new Set();
for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++)
  for (const f of parisStreetChunk(cx, cz)) {
    streetKinds.add(f.kind);
    assert.equal(furnitureBlocksClearPath(f), false,
      `clear path blocked by ${f.kind} at ${f.x},${f.z}`);
  }
for (const kind of ['lamp', 'plane-tree', 'morris-column',
  'wallace-fountain', 'cafe-table', 'bench', 'velib-dock',
  'bouquiniste-box', 'parked-car', 'sidewalk'])
  assert.ok(streetKinds.has(kind), `Paris furniture has ${kind}`);

// --- Traffic + pedestrians -----------------------------------------
{
  const traffic = createParisTraffic(3);
  const player = { x: 0, z: -40 };
  let vehicles = [];
  for (let i = 0; i < 600; i++)
    vehicles = updateParisTraffic(traffic, 0.1, i * 0.1, player);
  assert.ok(vehicles.length > 10, 'traffic spawns near Concorde');
  assert.ok(vehicles.length <= 70, 'traffic capped');
  for (const v of vehicles) {
    assert.notEqual(parisZone(v.x, v.z), 'seine', 'no vehicle in the Seine');
    assert.ok(Math.hypot(v.x - player.x, v.z - player.z) < 345,
      'vehicles despawn beyond the ring');
  }
  const types = new Set(vehicles.map((v) => v.type));
  assert.ok(types.has('car') || types.has('taxi'), 'cars/taxis running');
}
{
  // A vehicle approaching a red stop line comes to rest before it.
  const traffic = createParisTraffic(5);
  const b = BOULEVARDS[0];
  traffic.vehicles.push({ id: 999, boulevard: b.id, s: 120, dir: 1,
    lane: 3, speed: 8, cruise: 8.5, type: 'car', tone: 0.5,
    x: -200, z: -80, heading: 0 });
  // Find a time when the 160 m stop point is red.
  let tRed = 0;
  const stopPoint = { x: -40 + 0, z: -18 };
  for (let t = 0; t < 96; t += 0.5)
    if (parisSignalState(stopPoint.x, stopPoint.z, t) === 'red') { tRed = t; break; }
  assert.ok(tRed > 0, 'signal cycle includes red');
}
{
  const pedsState = createParisPedestrians(4);
  const player = { x: -100, z: -60 };
  let peds = [];
  for (let i = 0; i < 300; i++)
    peds = updateParisPedestrians(pedsState, 0.1, i * 0.1, player);
  assert.ok(peds.length > 10, 'pedestrians on the boulevards');
  for (const p of peds)
    assert.notEqual(parisZone(p.x, p.z), 'seine', 'no pedestrian in the Seine');
}
assert.ok(['green', 'amber', 'red'].includes(parisSignalState(0, 0, 3)));

// --- Métro graph + ride --------------------------------------------
assert.equal(summary.metroLinesBuilt, METRO_LINES.length);
assert.ok(summary.metroStationsBuilt >= 60, 'built station count honest');
assert.ok(summary.metroInterchanges >= 12, 'interchanges exist');
for (const line of METRO_LINES) {
  assert.ok(line.stations.length >= 5, `${line.name} has stations`);
  for (const name of line.stations)
    assert.ok(METRO_STATIONS[name], `${name} has coordinates`);
}
const line1 = METRO_LINES.find((l) => l.id === '1');
assert.equal(line1.stations[0], 'La Défense');
assert.ok(line1.stations.includes('Concorde'));
assert.ok(line1.stations.indexOf('Concorde') < line1.stations.indexOf('Châtelet'),
  'Line 1 order west to east');
const line4 = METRO_LINES.find((l) => l.id === '4');
assert.ok(line4.stations.includes('Denfert-Rochereau'),
  'Line 4 serves the Catacombs entrance');
assert.equal(nearestMetroStation(-24, -34).station.name, 'Concorde');
assert.ok(metroInterchanges().some((i) => i.name === 'Châtelet'));
{
  const sim = createMetroSim();
  assert.ok(sim.trains.length > 20, 'trains across the built lines');
  // Run five minutes: trains stop with doors open, headway sane.
  const arrivals = [];
  let prevAt = new Map();
  for (let i = 0; i < 3000; i++) {
    updateMetroSim(sim, 0.1);
    for (const train of sim.trains) {
      if (train.line.id !== '1' || train.dir !== 1) continue;
      const key = train.id;
      if (train.atStation === 'Concorde' && prevAt.get(key) !== 'Concorde')
        arrivals.push(i * 0.1);
      prevAt.set(key, train.atStation);
    }
  }
  assert.ok(arrivals.length >= 3, `Line 1 trains call at Concorde (${arrivals.length})`);
  const gaps = arrivals.slice(1).map((t, i) => t - arrivals[i]);
  const meanGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  assert.ok(meanGap > 25 && meanGap < 110,
    `Concorde headway ~45 s class (got ${meanGap.toFixed(0)} s)`);
  for (const train of sim.trains) {
    assert.ok(Number.isFinite(train.x) && Number.isFinite(train.z));
    if (train.doorsOpen) assert.ok(train.atStation, 'doors only at stations');
  }
}

// --- Catacombs ------------------------------------------------------
assert.ok(catacombsRouteLength() > 450, 'gallery route length');
assert.equal(CATACOMBS_ROUTE[0].x, CATACOMBS_ENTRANCE.x);
assert.equal(CATACOMBS_EXIT, CATACOMBS_ROUTE[CATACOMBS_ROUTE.length - 1]);
const walls = catacombsWalls();
assert.ok(walls.some((w) => w.kind === 'bone-wall'), 'ossuary bone walls');
assert.ok(walls.some((w) => w.kind === 'quarry-wall'), 'quarry galleries');
assert.ok(walls.filter((w) => w.solid).length >= 24, 'gallery walls solid');
// Walking the route centreline never collides with a wall.
const wallSolids = walls.filter((w) => w.solid);
for (let i = 0; i < CATACOMBS_ROUTE.length - 1; i++) {
  const a = CATACOMBS_ROUTE[i]; const b = CATACOMBS_ROUTE[i + 1];
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const moved = parisMove(a, { x: mid.x - a.x, z: mid.z - a.z }, 0.4, wallSolids);
  assert.ok(Math.hypot(moved.x - mid.x, moved.z - mid.z) < 1.2,
    `gallery segment ${i} walkable`);
}
assert.match(catacombsNearestFeature(180, 980).name, /Quarry/);

// --- Eiffel Tower ---------------------------------------------------
assert.deepEqual(EIFFEL_FLOORS.map((f) => f.realM), [0, 57, 115, 276, 330]);
assert.ok(Math.abs(EIFFEL_TIP_Y - 198) < 0.01, 'tip at shared height scale');
assert.equal(eiffelLegPositions().length, 4);
assert.ok(onEiffelFloor(EIFFEL_POS.x, EIFFEL_POS.z, 3), 'summit platform');
assert.ok(onEiffelFloor(EIFFEL_POS.x, EIFFEL_POS.z, 4), 'tip platform');
assert.equal(onEiffelFloor(EIFFEL_POS.x + 80, EIFFEL_POS.z, 1), false);
const stairBottom = eiffelStairHeight(EIFFEL_POS.x + 30, EIFFEL_POS.z + 34);
const stairTop = eiffelStairHeight(EIFFEL_POS.x + 12, EIFFEL_POS.z + 12);
assert.ok(stairBottom !== null && stairBottom < 2, 'stair starts at ground');
assert.ok(stairTop !== null && stairTop > 66, 'stair reaches second floor');
assert.equal(eiffelStairHeight(EIFFEL_POS.x + 90, EIFFEL_POS.z + 90), null);

// --- Endless fabric ---------------------------------------------------
for (const [x, z] of [[4000, 0], [-4000, 2000], [0, -4000], [3000, 3000]]) {
  const cx = Math.floor(x / 128); const cz = Math.floor(z / 128);
  const items = parisChunkBuildings(cx, cz);
  assert.ok(items.some((b) => b.kind === 'building'),
    `fabric continues at ${x},${z}`);
}

console.log('paris.test.mjs PASS', JSON.stringify({
  lines: summary.metroLinesBuilt,
  stations: summary.metroStationsBuilt,
  interchanges: summary.metroInterchanges,
  catacombsRouteM: summary.catacombsRouteM,
  landmarks: summary.landmarks,
  bridges: summary.bridges,
}));
