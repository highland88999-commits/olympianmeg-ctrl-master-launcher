// BC Layer 8 buildings + landmarks + addresses (data only).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BC_BUILT, BC_BUILT_LANDMARKS, BC_TALLEST_TOWERS,
  BC_BUILDING_ARCHETYPES, BC_BUILDING_CLUSTERS, BC_ADDRESSES,
  bcAddressesForCity, bcAddressLookup,
} from '../lib/british-columbia/built.js';

assert.equal(BC_BUILT.layer, 8);
assert.equal(BC_BUILT.summary.landmarks, 10);
assert.equal(BC_BUILT.summary.streets, 83);
assert.equal(BC_BUILT.summary.streetCities, 12);
assert.equal(BC_BUILT.summary.addressPlaques, 498);
assert.equal(BC_ADDRESSES.length, 498);
for (const a of BC_ADDRESSES) {
  assert.equal(a.basis, 'modelled-address-pattern');
  // Odd/even law: odd numbers odd side, even numbers even side.
  if (a.side < 0) assert.equal(a.number % 2, 1, a.address);
  else assert.equal(a.number % 2, 0, a.address);
  assert.match(a.address, /^\d+ .+, .+/);
}
assert.ok(bcAddressesForCity('Fraser Lake').length >= 40);
assert.ok(bcAddressesForCity('Vancouver').length >= 100);
assert.equal(bcAddressLookup('501 Belleville Street, Victoria').name, 'BC Parliament Buildings');
assert.equal(bcAddressLookup('1128 West Georgia Street, Vancouver').name, 'Living Shangri-La');
assert.equal(bcAddressLookup('1 Nowhere Road, Atlantis'), null);
// Landmarks: researched heights only where checked, else null.
const harbour = BC_BUILT_LANDMARKS.find((l) => l.name === 'Harbour Centre Lookout');
assert.equal(harbour.heightM, 147);
assert.match(harbour.note, /disagree/);
assert.equal(BC_BUILT_LANDMARKS.find((l) => l.name === 'BC Place Stadium').heightM, null);
assert.ok(BC_BUILT.summary.landmarksWithResearchedHeight >= 4);
// Tallest completed tower in BC is Two Gilmore Place, Burnaby.
assert.equal(BC_TALLEST_TOWERS[0].name, 'Two Gilmore Place');
assert.equal(BC_TALLEST_TOWERS[0].heightM, 215.8);
assert.equal(BC_BUILT.summary.tallestM, 215.8);
for (const t of BC_TALLEST_TOWERS) {
  assert.ok(t.lat > 48 && t.lat < 60 && t.lon > -140 && t.lon < -113, t.name);
  assert.ok(t.heightM > 100 && t.floors >= 28);
}
// Archetypes are true-metre and sane; clusters cover 31 places.
for (const a of BC_BUILDING_ARCHETYPES) {
  assert.ok(a.widthM > 0 && a.depthM > 0 && a.heightM > 0 && a.heightM < 120, a.id);
}
assert.equal(BC_BUILDING_CLUSTERS.length, 31);
const van = BC_BUILDING_CLUSTERS.find((c) => c.place === 'Vancouver');
const fraser = BC_BUILDING_CLUSTERS.find((c) => c.place === 'Fraser Lake');
assert.ok(van.buildings > fraser.buildings && van.maxHeightM > fraser.maxHeightM);
assert.equal(fraser.basis, 'modelled-density-spec');
// Footprint sources named, none claimed imported.
assert.equal(BC_BUILT.footprintSources.length, 3);
for (const s of BC_BUILT.footprintSources) assert.equal(s.status, 'not-imported');
assert.match(BC_BUILT.summary.basis, /no footprint extract imported/);
const src = readFileSync(new URL('../lib/british-columbia/built.js', import.meta.url), 'utf8');
assert.ok(!src.toLowerCase().includes('magenta'));
console.log(`bc-layer8-built PASS (10 landmarks, tallest ${BC_BUILT.summary.tallestM} m, 83 streets, 498 plaques, ${BC_BUILT.summary.modelledBuildings} modelled buildings)`);
