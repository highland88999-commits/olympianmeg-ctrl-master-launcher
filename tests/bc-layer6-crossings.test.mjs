// BC Layer 6 crossings: bridges/tunnels/ferries/ports data module.
// BMIS + BC Ports and Terminals (OGL-BC); ferry routes/specs modelled.
import assert from 'node:assert/strict';
import {
  BC_CROSSINGS, BC_CROSSINGS_SUMMARY, BC_HIGHWAY_BRIDGES,
  BC_HIGHWAY_TUNNELS, BC_TUNNEL_CLASS_COUNTS, BC_MARINE_STRUCTURES,
  BC_PORT_FACILITIES, BC_NAMED_BRIDGES, BC_NAMED_TUNNELS,
  BC_NAMED_PORTS, BC_PORT_AUTHORITIES, BC_FERRY_TERMINALS_ALL,
  BC_FERRY_ROUTES, BC_FERRY_VESSELS, bcTerminalById,
  bcFerryRoutePath, bcFerryPosition, bcCrossingAnchors, bcNearestPort,
} from '../lib/british-columbia/crossings.js';

assert.equal(BC_CROSSINGS_SUMMARY.structuresFetched, 7778);
assert.equal(BC_CROSSINGS_SUMMARY.byType.BRIDGE, 4525);
assert.equal(BC_CROSSINGS_SUMMARY.byType.TUNNEL, 375);
assert.equal(BC_CROSSINGS_SUMMARY.openBridges, 4003);
assert.equal(BC_HIGHWAY_BRIDGES.length, 4003);
assert.equal(BC_HIGHWAY_TUNNELS.length, 362);
assert.equal(BC_MARINE_STRUCTURES.length, 35);
assert.equal(BC_PORT_FACILITIES.length, 184);
assert.deepEqual(BC_CROSSINGS_SUMMARY.portKinds,
  { Port: 94, Terminal: 67, Shipyard: 8, Harbour: 15 });
assert.ok(BC_CROSSINGS_SUMMARY.bridgeKm > 200 && BC_CROSSINGS_SUMMARY.bridgeKm < 225);
assert.equal(BC_CROSSINGS_SUMMARY.longestBridge, 'HALFWAY RIVER');
assert.equal(BC_CROSSINGS_SUMMARY.longestBridgeM, 1120);
assert.equal(BC_CROSSINGS_SUMMARY.longestTunnel, 'CASSIAR TUN');
// BMIS TUNNEL honestly split: real road tunnels vs snowsheds/underpasses
assert.equal(BC_TUNNEL_CLASS_COUNTS['road-tunnel'], 75);
assert.equal(BC_TUNNEL_CLASS_COUNTS.snowshed, 5);
assert.equal(BC_TUNNEL_CLASS_COUNTS.underpass, 282);
assert.ok(BC_HIGHWAY_TUNNELS.some((t) => t.name.includes('GEORGE MASSEY') && t.cls === 'road-tunnel'));
assert.ok(BC_HIGHWAY_TUNNELS.some((t) => t.name.includes('SAILOR BAR') && t.cls === 'road-tunnel'));
assert.ok(BC_HIGHWAY_BRIDGES.some((b) => b.name.includes('LIONS GATE')));
assert.ok(BC_HIGHWAY_BRIDGES.some((b) => b.name.includes('ALEX FRASER')));
assert.ok(BC_MARINE_STRUCTURES.some((s) => s.name.includes('BALFOUR FERRY')));
for (const row of [...BC_HIGHWAY_BRIDGES, ...BC_HIGHWAY_TUNNELS, ...BC_MARINE_STRUCTURES]) {
  assert.ok(row.path.length >= 2 && row.lengthM >= 0, row.name);
  for (const [lat, lon] of row.path) {
    assert.ok(lat > 48 && lat < 60.1 && lon > -140 && lon < -113,
      `${row.name} ${lat},${lon}`);
  }
}
for (const p of BC_PORT_FACILITIES) {
  assert.ok(p.name && p.lat > 48 && p.lat < 60.1 && p.lon > -140 && p.lon < -113, p.name);
}
assert.equal(BC_PORT_AUTHORITIES.length, 4); // Vancouver Fraser, Rupert, Nanaimo, Alberni
assert.ok(BC_NAMED_BRIDGES.length >= 12 && BC_NAMED_TUNNELS.length >= 19);
assert.ok(BC_NAMED_PORTS.some((p) => p.name === 'Port of Vancouver'));
const van = bcNearestPort(49.29, -123.06);
assert.ok(van && van.distM < 2000, JSON.stringify(van));
assert.equal(bcNearestPort(57.5, -128), null); // roadless north, no port

// Ferries: 25 designated BC Ferries routes + 14 free inland
assert.equal(BC_FERRY_ROUTES.length, 39);
assert.equal(BC_FERRY_ROUTES.filter((r) => r.routeNo).length, 25);
assert.deepEqual(
  BC_FERRY_ROUTES.filter((r) => r.routeNo).map((r) => r.routeNo).sort((a, b) => a - b),
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 30]);
const inland = BC_FERRY_ROUTES.filter((r) => r.kind === 'inland');
assert.equal(inland.length, 14);
assert.ok(inland.every((r) => r.free && !/BC Ferries$/.test(r.operator)));
assert.equal(BC_FERRY_TERMINALS_ALL.length, 67);
assert.equal(new Set(BC_FERRY_TERMINALS_ALL.map((t) => t.id)).size, 67);
for (const r of BC_FERRY_ROUTES) {
  for (const id of r.stops) assert.ok(bcTerminalById(id), `${r.id} stop ${id}`);
  const vessel = BC_FERRY_VESSELS[r.vessel];
  assert.ok(vessel && vessel.lengthM > 0 && vessel.serviceKmh > 0, r.id);
  assert.ok(vessel.serviceKmh <= vessel.maxKnots * 1.852 + 0.01,
    `${r.id} service ${vessel.serviceKmh} over max ${vessel.maxKnots}kn`);
  const pos = bcFerryPosition(r, 37);
  assert.ok(pos && pos.lat > 48 && pos.lat < 60.1, r.id);
  assert.ok(pos.speedKmh === 0 || pos.speedKmh === vessel.serviceKmh, r.id);
}
const r1 = BC_FERRY_ROUTES.find((r) => r.routeNo === 1);
assert.equal(r1.crossingMin, 95);
assert.ok(bcFerryRoutePath(r1).length >= 4); // via Active Pass
const p0 = bcFerryPosition(r1, 0);
assert.ok(Math.abs(p0.lat - 49.01) < 0.01 && Math.abs(p0.lon + 123.13) < 0.01);
const kootenay = BC_FERRY_ROUTES.find((r) => r.id === 'inland-kootenay-lake');
assert.equal(kootenay.crossingMin, 35);
assert.equal(BC_FERRY_VESSELS[kootenay.vessel].vehicles, 80); // Osprey 2000
assert.equal(BC_FERRY_VESSELS.spirit.lengthM, 167.5);
assert.equal(BC_FERRY_VESSELS.coastal.maxKnots, 23);
assert.equal(BC_FERRY_VESSELS.salish.serviceKmh, 28.7);
assert.ok(bcCrossingAnchors().length >= 100);
assert.equal(BC_CROSSINGS.ferryRoutes.length, 39);
console.log(`bc-layer6-crossings PASS (4003 bridges, 362 tunnels/underpasses, 184 ports, 39 ferry routes, 67 terminals)`);
