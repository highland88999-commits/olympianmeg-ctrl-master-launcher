// BC Layer 4 roads + streetlights: NRN centrelines (OGL-Canada).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BC_ROADS, BC_ROAD_SUMMARY, BC_HIGHWAYS, BC_ROAD_STREETS,
  bcNearestRoad, bcStreetlights, BC_STREETLIGHT_SPEC,
} from '../lib/british-columbia/roads.js';
import { BC_REGISTER } from '../lib/rem/bc-register.js';
import { BC_TRUE_SIZE } from '../lib/british-columbia/true-size.js';

assert.equal(BC_ROAD_SUMMARY.highwaySegmentsFetched, 18911);
assert.equal(BC_ROAD_SUMMARY.routes, 69);
assert.equal(BC_ROAD_SUMMARY.heldStreetsMatched, 83);
assert.equal(BC_ROAD_SUMMARY.heldStreetsTotal, 83);
assert.deepEqual(BC_ROAD_SUMMARY.missedStreets, []);
assert.ok(BC_ROAD_SUMMARY.highwayKm > 13000 && BC_ROAD_SUMMARY.highwayKm < 14500);
for (const route of ['1', '3', '5', '16', '19', '37', '95', '97', '99', '101']) {
  assert.ok(BC_ROAD_SUMMARY.routeNumbers.includes(route), `route ${route}`);
}
// Hwy 97 centreline runs longer than its 2,081 km route (dual carriageway).
const hwy97Km = BC_HIGHWAYS.filter((h) => h.route === '97')
  .reduce((sum, h) => sum + h.km, 0);
assert.ok(hwy97Km > 2081 && hwy97Km < 2300, `Hwy 97 centreline ${hwy97Km}`);
const widths = { freeway: 22, expressway: 11, arterial: 10, collector: 9, local: 8 };
for (const h of BC_HIGHWAYS) {
  assert.equal(h.widthM, widths[h.cls], `${h.route} ${h.cls}`);
  assert.ok(h.paths.length >= 1 && h.km > 0);
  for (const path of h.paths) {
    for (const [lat, lon] of path) {
      assert.ok(lat > 48 && lat < 60.1 && lon > -140 && lon < -113, `${h.route} ${lat},${lon}`);
    }
  }
}
// Fraser Lake: full named grid + Hwy 16 through the village.
const fraser = BC_ROAD_STREETS.filter((s) => s.city === 'Fraser Lake');
assert.equal(fraser.length, 66);
const chowsunket = fraser.find((s) => s.name === 'Chowsunket St');
assert.ok(chowsunket && chowsunket.range[0] === 1 && chowsunket.range[1] === 300);
assert.ok(fraser.some((s) => s.name === 'Francois Lake Rd'));
const nearFraser = bcNearestRoad(54.0569, -124.8519);
assert.ok(nearFraser && nearFraser.distM < 500, JSON.stringify(nearFraser));
const nearVan = bcNearestRoad(49.2827, -123.1207);
assert.ok(nearVan && nearVan.distM < 500, JSON.stringify(nearVan));
assert.equal(bcNearestRoad(57.5, -128), null); // roadless north, honest null
assert.ok(BC_ROAD_STREETS.some((s) => s.city === 'Vancouver' && s.name === 'Granville St'));
assert.ok(BC_ROAD_STREETS.some((s) => s.city === 'Vancouver' && s.name === '41st Ave'));
// Streetlights: modelled spec + count + heights.
assert.equal(BC_STREETLIGHT_SPEC.local.spacingM, 37);
assert.equal(BC_STREETLIGHT_SPEC.collector.heightM, 9.1);
const lights = bcStreetlights(BC_REGISTER);
assert.ok(lights.length > 20000 && lights.length < 35000, `lights ${lights.length}`);
assert.ok(lights.every((l) => l.heightM >= 7.6 && l.heightM <= 11));
assert.ok(lights.some((l) => Math.abs(l.lat - 54.0569) < 0.02
  && Math.abs(l.lon + 124.8519) < 0.03), 'Fraser Lake lit');
assert.equal(BC_ROADS.routeAnchors().length, 69);
assert.equal(BC_TRUE_SIZE.roads.summary.routes, 69);
const scene = readFileSync(new URL('../components/provinces/TrueSizeTerrainScene.jsx', import.meta.url), 'utf8');
assert.match(scene, /roadsGroup/); assert.match(scene, /lightPoles/);
assert.match(scene, /roadCentreline/); assert.match(scene, /asphaltTexture/);
assert.ok(!scene.includes('#ff00ff') && !scene.toLowerCase().includes('magenta'));
const page = readFileSync(new URL('../components/provinces/TrueSizeProvincePage.jsx', import.meta.url), 'utf8');
assert.match(page, /Layer 4 roads \+ streetlights/);
assert.match(page, /National Road Network/);
assert.ok(!page.toLowerCase().includes('magenta'));
console.log(`bc-layer4-roads PASS (69 routes, ${BC_ROAD_SUMMARY.highwayKm} km centreline, 83/83 streets, ${lights.length} modelled lights)`);
