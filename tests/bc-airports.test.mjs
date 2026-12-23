// BC airports + runways + routes + planes (data only).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BC_AIRPORT_LAYER, BC_AIRPORTS, BC_PLANES, BC_AIR_ROUTES,
  airportByCode, planeById, greatCircleKm, bcNearestAirport,
} from '../lib/british-columbia/airports.js';

assert.equal(BC_AIRPORT_LAYER.summary.airports, 35);
assert.equal(BC_AIRPORT_LAYER.summary.large, 3);
assert.equal(BC_AIRPORT_LAYER.summary.seaplane, 4);
assert.ok(BC_AIRPORT_LAYER.summary.runways >= 45);
const codes = new Set(BC_AIRPORTS.map((a) => a.iata));
assert.equal(codes.size, BC_AIRPORTS.length, 'duplicate airport codes');
for (const a of BC_AIRPORTS) {
  assert.ok(a.lat > 48 && a.lat < 60.1 && a.lon > -140 && a.lon < -113, a.iata);
  assert.ok(a.elevM >= 0 && a.elevM < 2000, a.iata);
  if (a.type !== 'seaplane') assert.ok(a.runways.length >= 1, a.iata);
  for (const r of a.runways) {
    assert.ok(r.lengthM >= 700 && r.lengthM <= 3600, `${a.iata} ${r.id}`);
    assert.ok(r.widthM >= 30 && r.widthM <= 61, `${a.iata} ${r.id}`);
    assert.match(r.id, /^\d{2}[LRC]?\/\d{2}[LRC]?$/);
  }
}
const yvr = airportByCode('YVR');
assert.equal(yvr.icao, 'CYVR');
assert.equal(yvr.longestRunwayM, 3505);
assert.equal(yvr.runways.length, 3);
assert.equal(yvr.passengers2024, 25294940);
assert.match(yvr.note, /disputed/); // CFS-citing disagreement flagged
assert.equal(airportByCode('CYLW').city, 'Kelowna');
assert.equal(airportByCode('QBC').icao, 'CYBD');
assert.equal(airportByCode('XXX'), null);
// Fraser Lake nearest airport is Prince George or Quesnel area,
// and it is a real distance, not zero.
const nearFraser = bcNearestAirport(54.0569, -124.8519);
assert.ok(nearFraser.distM > 50000 && nearFraser.distM < 160000, JSON.stringify(nearFraser));
// Planes: true cruise speeds, jets faster than turboprops
// faster than floatplanes.
assert.equal(planeById('b737-max8').cruiseKmh, 838);
assert.ok(planeById('dash8-q400').cruiseKmh < planeById('a320neo').cruiseKmh);
assert.ok(planeById('twin-otter').cruiseKmh < planeById('dash8-q400').cruiseKmh);
for (const p of BC_PLANES) assert.ok(p.lengthM > 5 && p.wingspanM > 8 && p.seats >= 4);
// Routes: computed distances sane, durations modelled.
assert.equal(BC_AIR_ROUTES.length, 33);
assert.ok(BC_AIRPORT_LAYER.summary.bcInternalRoutes >= 24);
for (const r of BC_AIR_ROUTES) {
  assert.ok(r.km > 30 && r.modelledMinutes > 15, `${r.from}-${r.to}`);
  assert.match(r.basis, /not-live/);
}
const yvrYyj = BC_AIR_ROUTES.find((r) => r.from === 'YVR' && r.to === 'YYJ');
assert.ok(yvrYyj.km >= 55 && yvrYyj.km <= 75, `YVR-YYJ ${yvrYyj.km} km`);
const harbour = BC_AIR_ROUTES.find((r) => r.from === 'CXH' && r.to === 'YWH');
// Harbour Air scheduled dock-to-dock is ~35 min; modelled must land near it.
assert.ok(harbour.modelledMinutes >= 28 && harbour.modelledMinutes <= 42,
  `CXH-YWH ${harbour.modelledMinutes} min`);
const syd = BC_AIR_ROUTES.find((r) => r.to === 'SYD');
assert.ok(syd.km > 12000 && syd.outsideBc);
assert.ok(greatCircleKm(airportByCode('YVR'), airportByCode('YLW')) > 270);
assert.match(BC_AIRPORT_LAYER.summary.basis, /not for navigation/);
const src = readFileSync(new URL('../lib/british-columbia/airports.js', import.meta.url), 'utf8');
assert.match(src, /OurAirports/);
assert.match(src, /NAV CANADA/);
assert.match(src, /Statistics Canada/);
assert.ok(!src.toLowerCase().includes('magenta'));
console.log(`bc-airports PASS (35 airports, ${BC_AIRPORT_LAYER.summary.runways} runways, 33 modelled routes, YVR-YYJ ${yvrYyj.km} km, harbour floatplane ${harbour.modelledMinutes} min)`);
