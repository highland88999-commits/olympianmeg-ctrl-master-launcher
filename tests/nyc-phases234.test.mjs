// NYC mirror Phases 2-4: sidewalks/furniture/pedestrians, traffic
// on the lane graph obeying signals, rideable subway, walk-in
// landmark interiors. Pure logic gates; phone verdict still owed.
import assert from 'node:assert';
import { nycChunkBuildings, nycChunksAround, nycLandmarkSolids, nycZone, signalState, streetZ } from '../lib/nyc/city.js';
import {
  crossingPoints, furnitureBlocksClearPath, maintainPeds, maintainTraffic,
  nearestPedNode, nearestTrafficNode, nycSignalsAround, nycStreetChunk,
  outgoingEdges, pedNeighbours, pedWalkState, spawnVehicle, stepPeds,
  stepTraffic, trafficCapFor,
} from '../lib/nyc/street.js';
import {
  FARE, canBoard, canExit, createTrains, lineById, measureHeadway,
  rideReadout, segmentInfo, skippedLocals, stationAt, stationFloorY,
  stationLayout, stationSolids, stepTrains, transferServices,
} from '../lib/nyc/subway-ride.js';
import { builtStations, stationByName, subwayPath } from '../lib/nyc/subway.js';
import {
  LANDMARK_INTERIORS, buildingEntrances, entrancePoint, interiorFurnishings,
  interiorSolids, pointInSolids,
} from '../lib/nyc/interiors.js';

const seeded = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// --- Phase 2: DOT zones, furniture, clear path never blocked ---
const midtownChunks = [];
for (let cx = -2; cx <= 2; cx++) for (let cz = -11; cz <= -7; cz++)
  midtownChunks.push(...nycStreetChunk(cx, cz));
const kinds = new Set(midtownChunks.map((f) => f.kind));
for (const kind of ['lamp', 'hydrant', 'basket', 'mailbox', 'bus-shelter',
  'bike-dock', 'scaffold-post', 'scaffold-roof', 'steam-stack',
  'street-tree', 'sidewalk', 'zebra', 'parked-car', 'double-parked-truck'])
  assert.ok(kinds.has(kind), `midtown furniture has ${kind}`);
assert.deepEqual(nycStreetChunk(0, -9), nycStreetChunk(0, -9), 'street chunk deterministic');
for (const [cx, cz] of [[0, -9], [-1, -8], [6, 1], [7, -10], [1, -35], [-6, 8], [0, 1]]) {
  const items = nycStreetChunk(cx, cz);
  assert.equal(items.filter(furnitureBlocksClearPath).length, 0,
    `clear path unblocked in chunk ${cx},${cz}`);
  assert.ok(items.length < 950, 'chunk item budget');
}
assert.ok(midtownChunks.filter((f) => f.kind === 'parked-car').every((f) => f.solid),
  'parked rows solid');
assert.ok(midtownChunks.filter((f) => f.kind === 'steam-stack').every((f) => !f.solid),
  'steam is the one non-solid');
assert.ok(midtownChunks.filter((f) => f.kind === 'scaffold-roof').every((f) => !f.solid),
  'scaffold roof overhead, walk under it');
const brooklynKinds = new Set();
for (let cx = 5; cx <= 8; cx++) for (let cz = 0; cz <= 3; cz++)
  for (const f of nycStreetChunk(cx, cz)) brooklynKinds.add(f.kind);
assert.ok(brooklynKinds.has('stoop'), 'Brooklyn stoops');
assert.ok(brooklynKinds.has('sidewalk') && brooklynKinds.has('lamp'), 'Brooklyn sidewalks');

// --- Phase 2: pedestrians wait for walk, cross on zebra, push aside ---
{
  const node = nearestPedNode(32, streetZ(42));
  const crossing = pedNeighbours(node).find((n) => n.crossing === 'avenue');
  assert.ok(crossing, 'avenue crossing edge exists');
  const ped = { id: 1, x: node.x, z: node.z, node, target: crossing.to,
    crossing: 'avenue', street: crossing.street, sp: 1.4, tone: 0, hp: 30,
    down: 0, heading: 0, waiting: false };
  let dontWalkT = 0;
  while (pedWalkState(dontWalkT, crossing.street, 'avenue') === 'walk') dontWalkT += 0.5;
  const [waited] = stepPeds([ped], 0.1, { timeS: dontWalkT, player: { x: node.x + 40, z: node.z } });
  assert.ok(waited.waiting && waited.x === node.x, 'ped waits at curb on dont-walk');
  let walkT = dontWalkT;
  while (pedWalkState(walkT, crossing.street, 'avenue') !== 'walk') walkT += 0.5;
  const [crossingPed] = stepPeds([waited], 0.5, { timeS: walkT, player: { x: node.x + 40, z: node.z } });
  assert.ok(!crossingPed.waiting && crossingPed.x !== node.x, 'ped crosses on walk');
  const near = { ...crossingPed, x: 100, z: 100, target: crossing.to };
  const [pushed] = stepPeds([near], 0.01, { timeS: walkT, player: { x: 100.3, z: 100 } });
  assert.ok(Math.hypot(pushed.x - 100.3, pushed.z - 100) >= 0.79, 'soft push-aside, never a wall');
}
{
  const rand = seeded(42);
  let peds = maintainPeds([], rand, 0, streetZ(42));
  assert.ok(peds.length >= 60, 'midtown pedestrian density');
  for (let i = 0; i < 600; i++)
    peds = stepPeds(peds, 0.2, { timeS: i * 0.2, player: { x: 0, z: streetZ(42) }, rand });
  assert.ok(peds.length > 30, 'pedestrians keep flowing');
  assert.ok(peds.every((p) => !['harbour', 'hudson', 'east-river'].includes(nycZone(p.x, p.z))),
    'pedestrians never walk on water');
}

// --- Phase 3: lane graph legality, signals, caps, taxi colours ---
{
  const node = nearestTrafficNode(-96, streetZ(42)); // 7th Ave, downtown one-way
  const edges = outgoingEdges(node);
  const ave = edges.filter((e) => e.axis === 'avenue');
  assert.ok(ave.length >= 1 && ave.every((e) => e.to.z > e.from.z), '7th Ave traffic downtown only');
  const park = nearestTrafficNode(96, streetZ(42));
  assert.equal(outgoingEdges(park).filter((e) => e.axis === 'avenue').length, 2, 'Park Ave two-way');
  const signals = nycSignalsAround(32, streetZ(42), 300);
  assert.ok(signals.length > 100 && signals.length < 1200, 'mast-arm signals around');
  assert.ok(trafficCapFor(0, streetZ(42)) >= 80, 'midtown traffic cap 60-90 band');
  assert.ok(trafficCapFor(-650, 1100) < trafficCapFor(0, streetZ(42)), 'Staten Island sparse');
  const randM = seeded(7);
  const manhattanTypes = new Set();
  for (let i = 0; i < 300; i++) {
    const v = spawnVehicle(randM, 0, streetZ(42));
    if (v) manhattanTypes.add(v.type);
  }
  assert.ok(manhattanTypes.has('taxi-yellow') && !manhattanTypes.has('taxi-green'),
    'yellow taxis in Manhattan, no green');
  const randB = seeded(9);
  const brooklynTypes = new Set();
  for (let i = 0; i < 400; i++) {
    const v = spawnVehicle(randB, 800, 200);
    if (v) brooklynTypes.add(v.type);
  }
  assert.ok(brooklynTypes.has('taxi-green'), 'green boro taxis in Brooklyn');
  assert.ok(brooklynTypes.has('bus') && brooklynTypes.has('truck'), 'buses and trucks run');
}
// Red light: a vehicle approaching on red stops before the node.
{
  const node = nearestTrafficNode(-96, streetZ(50));
  const edge = outgoingEdges(node).find((e) => e.axis === 'avenue');
  let redT = 0;
  while (signalState(redT, edge.street).avenue === 'green') redT += 0.5;
  let v = [{ id: 1, edge, s: 2, lane: 1.6, speed: 10, type: 'car', len: 4.5,
    cruise: 11, tone: 0, x: edge.from.x, z: edge.from.z, heading: 0, offX: 0, offZ: 0 }];
  for (let i = 0; i < 300; i++)
    v = stepTraffic(v, 0.1, { timeS: redT, player: { x: edge.from.x + 30, z: edge.from.z }, crossing: [] });
  assert.equal(v.length, 1);
  assert.equal(v[0].edge.from.id, edge.from.id, 'never entered the intersection on red');
  assert.ok(edge.len - v[0].s > 6, 'stopped before the crosswalk');
  let greenT = redT;
  while (signalState(greenT, edge.street).avenue !== 'green') greenT += 0.5;
  for (let i = 0; i < 300 && v.length && v[0].edge.from.id === edge.from.id; i++)
    v = stepTraffic(v, 0.1, { timeS: greenT, player: { x: edge.from.x + 30, z: edge.from.z }, crossing: [] });
  assert.ok(!v.length || v[0].edge.from.id !== edge.from.id, 'proceeds on green');
}
// Traffic sim: no vehicle through a building or into water.
{
  const rand = seeded(123);
  const px = 0; const pz = streetZ(42);
  let vehicles = maintainTraffic([], rand, px, pz);
  assert.ok(vehicles.length >= 70, 'near-ring traffic filled');
  let peds = maintainPeds([], rand, px, pz);
  const solids = [];
  for (const [cx, cz] of nycChunksAround(px, pz))
    solids.push(...nycChunkBuildings(cx, cz).filter((b) => b.kind === 'building'));
  for (let i = 0; i < 900; i++) {
    const timeS = i * 0.2;
    peds = stepPeds(peds, 0.2, { timeS, player: { x: px, z: pz }, rand });
    vehicles = stepTraffic(vehicles, 0.2,
      { timeS, player: { x: px, z: pz }, crossing: crossingPoints(peds), rand });
    if (i % 100 === 0) vehicles = maintainTraffic(vehicles, rand, px, pz);
  }
  assert.ok(vehicles.length > 40, 'traffic keeps flowing');
  for (const v of vehicles) {
    assert.ok(!['harbour', 'hudson', 'east-river', 'atlantic'].includes(nycZone(v.x, v.z)),
      'no vehicle in water');
    const inBuilding = solids.some((b) => Math.abs(v.x - b.x) < b.w / 2 - 0.5
      && Math.abs(v.z - b.z) < b.d / 2 - 0.5);
    assert.ok(!inBuilding, `vehicle ${v.type} never through a building`);
  }
}

// --- Phase 4: subway rideable ---
assert.equal(FARE.currentGold, 0, 'fare free until Merlin sets a number');
assert.ok(builtStations().length >= 140, `first-build set ${builtStations().length} stations`);
{
  const at = stationAt(-96, streetZ(42));
  assert.equal(at.station.name, 'Times Sq-42nd St');
  const layout = at.layout;
  assert.ok(!layout.elevated && layout.platformY < 0, 'Times Sq underground');
  assert.equal(stationFloorY(layout, -18, 7.2), 0, 'stair head at street');
  assert.ok(stationFloorY(layout, -29, 7.2) < -3, 'stairs descend to mezzanine');
  assert.equal(stationFloorY(layout, -37, 8), layout.mezzY, 'mezzanine floor');
  assert.equal(stationFloorY(layout, 0, 0), layout.platformY, 'platform floor');
  assert.ok(stationFloorY(layout, 0, 5.8) < layout.platformY, 'track bed below platform');
  assert.equal(stationFloorY(layout, 0, 30), null, 'outside station floors is null');
  const solids = stationSolids(layout);
  const gap = layout.toWorld(-32, 5.75); // between turnstile housings
  assert.ok(!pointInSolids(gap.x, gap.z, solids, 0.2), 'turnstiles walk-through, no barrier');
  const wall = layout.toWorld(0, 9.2);
  assert.ok(pointInSolids(wall.x, wall.z, solids), 'tunnel wall solid');
  assert.ok(layout.bullets.length >= 4, 'service bullets at Times Sq');
}
{
  const queens = stationByName('74th St-Broadway');
  const layout = stationLayout(queens);
  assert.ok(layout.elevated && layout.platformY > 0, '7 line elevated in Queens');
  assert.equal(stationFloorY(layout, 0, 0), layout.platformY);
  const bronx = stationLayout(stationByName('161st St-Yankee Stadium'));
  assert.ok(bronx.elevated, '4 line elevated in the Bronx');
  const bk = stationLayout(stationByName('Marcy Av'));
  assert.ok(bk.elevated, 'J/Z elevated in Brooklyn');
}
{
  // Under-river segments exist and are flagged dark-tube honest.
  let underRiver = 0;
  for (const id of ['2', 'A', 'L', '7', 'F']) {
    const line = lineById(id);
    for (let i = 0; i < line.stops.length - 1; i++)
      if (segmentInfo(line, i, 1).underRiver) underRiver++;
  }
  assert.ok(underRiver >= 3, 'under-river tubes on the graph');
}
{
  // Express skips locals; local stops everywhere.
  const two = lineById('2');
  assert.ok(skippedLocals(two).includes('23rd St (7th Ave)'), '2 skips 23rd St local');
  assert.ok(two.stops.some((s) => s.name === 'Times Sq-42nd St'), '2 stops Times Sq');
  const trains = createTrains();
  const twoTrain = trains.find((t) => t.line === two && t.dir === 1);
  twoTrain.stopIndex = two.stops.findIndex((s) => s.name === 'Chambers St (7th Ave)');
  twoTrain.state = 'dwell'; twoTrain.dwellLeft = 0.1;
  const dwelled = [];
  let wasDwell = false;
  for (let i = 0; i < 4000 && !dwelled.includes('Times Sq-42nd St'); i++) {
    stepTrains([twoTrain], 0.25);
    if (twoTrain.state === 'dwell' && !wasDwell) dwelled.push(twoTrain.currentStopName);
    wasDwell = twoTrain.state === 'dwell';
  }
  assert.ok(dwelled.includes('14th St (7th Ave)'), 'express stops 14th');
  assert.ok(!dwelled.includes('23rd St (7th Ave)'), 'express passes 23rd without opening');
  assert.ok(dwelled.includes('Times Sq-42nd St'), 'express reaches Times Sq');
  assert.ok(rideReadout(twoTrain).express, 'readout says express');
}
{
  const headway = measureHeadway(lineById('1'), 'Times Sq-42nd St', 900);
  assert.ok(headway.arrivals >= 8, 'trains keep arriving');
  assert.ok(headway.meanHeadwayS >= 35 && headway.meanHeadwayS <= 80,
    `headway ~40-60 s (measured ${headway.meanHeadwayS.toFixed(0)} s)`);
  const services = transferServices('Times Sq-42nd St');
  for (const id of ['1', '2', '7', 'N', 'Q']) assert.ok(services.includes(id), `transfer to ${id}`);
  const path = subwayPath('Whitehall St-South Ferry', 'Atlantic Av-Barclays Center');
  assert.ok(path && path.length > 3, 'Battery to Brooklyn path exists');
  const trains = createTrains();
  assert.ok(trains.length > 200, 'trains run every service both directions');
  for (let i = 0; i < 240; i++) stepTrains(trains, 0.25);
  const dwelling = trains.find((t) => t.state === 'dwell' && t.doorsOpen > 0.55);
  assert.ok(dwelling, 'a train is dwelling with doors open');
  assert.ok(canBoard({ x: dwelling.x, z: dwelling.z }, dwelling), 'board at open doors');
  assert.ok(canExit({ riding: true }, dwelling), 'exit at open doors');
  assert.ok(!canExit({ riding: false }, dwelling), 'no exit when not riding');
}

// --- Landmark interiors + building entrances ---
for (const id of Object.keys(LANDMARK_INTERIORS)) {
  const entry = entrancePoint(id);
  const solids = interiorSolids(id);
  if (LANDMARK_INTERIORS[id].kind !== 'plaza')
    assert.ok(!pointInSolids(entry.x, entry.z, solids),
      `${id} entrance gap is open`);
  assert.ok(interiorFurnishings(id).length >= 3, `${id} furnished inside`);
}
{
  const solids = nycLandmarkSolids();
  assert.ok(!pointInSolids(96, streetZ(42) + 26, solids), 'Grand Central concourse open inside');
  assert.ok(pointInSolids(96, streetZ(42) + 26 - 21, solids), 'Grand Central north wall solid');
  const entrances = buildingEntrances(nycChunkBuildings(0, -9));
  assert.ok(entrances.some((e) => e.kind === 'door'), 'fabric doors');
  assert.ok(entrances.some((e) => e.kind === 'storefront'), 'fabric storefronts');
  const upper = buildingEntrances(nycChunkBuildings(0, -14));
  assert.ok(upper.length > 0, 'upper Manhattan entrances');
}
console.log('nyc-phases234: all assertions pass');
