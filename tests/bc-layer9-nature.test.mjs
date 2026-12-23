// BC Layer 9 parks + farms + forests + picnic benches (data only).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BC_NATURE, BC_NATURE_PARKS, BC_NATURE_FARMS, BC_NATURE_FORESTS,
  BC_NATURE_PICNIC, BC_BENCH_SPEC, BC_FARM_CONTEXT,
} from '../lib/british-columbia/nature.js';

assert.equal(BC_NATURE.layer, 9);
assert.equal(BC_NATURE.summary.parks, 16);
assert.equal(BC_NATURE.summary.nationalParks, 7);
assert.equal(BC_NATURE.summary.provincialParks, 9);
assert.equal(BC_NATURE.summary.parksWithArea, 16);
for (const p of BC_NATURE_PARKS) {
  assert.ok(p.areaHa > 0 && p.radiusM > 100, p.name);
  assert.equal(p.areaBasis, 'researched-approximate');
  assert.equal(p.boundaryBasis, 'simplified-disc-not-surveyed-boundary');
  // Equal-area circle check.
  const expect = Math.sqrt((p.areaHa * 10000) / Math.PI);
  assert.ok(Math.abs(p.radiusM - expect) < 2, p.name);
}
const garibaldi = BC_NATURE_PARKS.find((p) => p.name.startsWith('Garibaldi'));
assert.equal(garibaldi.areaHa, 188667);
assert.match(garibaldi.note, /194,650/); // disagreement kept visible
assert.equal(BC_NATURE.summary.bcParksSystemUnits, 1048);
// Farms: held 9 anchors + census context.
assert.equal(BC_NATURE_FARMS.length, 9);
assert.equal(BC_FARM_CONTEXT.farms, 15841);
assert.equal(BC_FARM_CONTEXT.agriculturalLandReserveHa, 4612870);
for (const f of BC_NATURE_FARMS) assert.ok(f.palette.length === 3 && f.fieldM[1] > f.fieldM[0]);
// Forests: held 9 zones simplifying 16 BEC zones, said out loud.
assert.equal(BC_NATURE_FORESTS.length, 9);
assert.equal(BC_NATURE.summary.becZonesReal, 16);
for (const z of BC_NATURE_FORESTS) {
  assert.ok(z.species.length >= 2 && z.heightM[1] > z.heightM[0], z.id);
}
const rain = BC_NATURE_FORESTS.find((z) => z.id === 'rainforest');
assert.ok(rain.heightM[1] >= 70); // coastal giants are tall
assert.equal(BC_NATURE.forestZoneById('rainforest').name, 'Coastal Temperate Rainforest');
// Picnic: 12 exact + 11 estimate, never blended.
assert.equal(BC_NATURE_PICNIC.length, 23);
assert.equal(BC_NATURE.summary.picnicExact, 12);
assert.equal(BC_NATURE.summary.picnicEstimate, 11);
for (const s of BC_NATURE_PICNIC) {
  assert.ok(s.tablesMax >= s.tablesMin && s.tablesMin > 0, s.name);
  if (s.exact) assert.equal(s.tablesMin, s.tablesMax, s.name);
  else assert.match(s.label, /est\./, s.name);
}
assert.ok(BC_NATURE.summary.tablesMax > BC_NATURE.summary.tablesMin);
// Benches: only Christina Lake researched (6); rest modelled.
assert.equal(BC_NATURE.summary.researchedBenches, 6);
const christina = BC_NATURE_PICNIC.find((s) => s.name.startsWith('Christina'));
assert.equal(christina.researchedBenches, 6);
assert.ok(BC_NATURE_PICNIC.filter((s) => s.researchedBenches).length === 1);
assert.ok(BC_BENCH_SPEC.sittable && BC_BENCH_SPEC.seatHeightM > 0.4 && BC_BENCH_SPEC.seatHeightM < 0.5);
assert.match(BC_BENCH_SPEC.basis, /modelled/);
const src = readFileSync(new URL('../lib/british-columbia/nature.js', import.meta.url), 'utf8');
assert.ok(!src.toLowerCase().includes('magenta'));
console.log(`bc-layer9-nature PASS (16 parks ${BC_NATURE.summary.heldParkAreaHa} ha held, 9 farms, 9/16 forest zones, 23 picnic sites, tables ${BC_NATURE.summary.tablesMin}-${BC_NATURE.summary.tablesMax})`);
