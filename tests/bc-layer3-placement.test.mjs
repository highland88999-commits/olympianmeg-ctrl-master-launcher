// BC Layer 3 placement validation: official polygons + CGNDB.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BC_REGISTER } from '../lib/rem/bc-register.js';
import { BC_PLACEMENT, BC_PLACEMENT_SUMMARY, withBcPlacement } from '../lib/rem/bc-placement.js';
import { BC_TRUE_SIZE } from '../lib/british-columbia/true-size.js';

assert.equal(BC_PLACEMENT.length, 161);
assert.equal(new Set(BC_PLACEMENT.map((p) => p.name)).size, 161);
assert.equal(new Set(BC_PLACEMENT.map((p) => p.official)).size, 161);
assert.equal(BC_PLACEMENT_SUMMARY.inside, 153);
assert.equal(BC_PLACEMENT_SUMMARY.corrected, 8);
assert.equal(BC_PLACEMENT_SUMMARY.cgnMatched, 157);
assert.equal(BC_PLACEMENT_SUMMARY.medianCentroidM, 1668);
assert.equal(BC_PLACEMENT_SUMMARY.worstCentroid, 'Stewart');
for (const p of BC_PLACEMENT) {
  assert.ok(p.footprintRadiusM >= 350 && p.footprintRadiusM <= 3000, p.name);
  assert.ok(p.areaRadiusM > 0, p.name);
  if (p.inside) assert.equal(p.correctionM, 0, p.name);
  else assert.ok(p.correctionM > 0 && p.outsideM > 0, p.name);
}
const corrected = BC_PLACEMENT.filter((p) => !p.inside).map((p) => p.name).sort();
assert.deepEqual(corrected, ['Duncan', 'Greenwood', 'Hazelton', 'Keremeos',
  'Lake Country', 'Langley Township', 'Midway', 'North Vancouver District']);
assert.equal(BC_PLACEMENT.filter((p) => p.basis === 'cgndb-inside-official-polygon').length, 6);
assert.equal(BC_PLACEMENT.filter((p) => p.basis === 'official-polygon-centroid').length, 2);
// Register names/types untouched; only placement coords move.
for (const e of BC_REGISTER) {
  const w = withBcPlacement(e);
  assert.equal(w.name, e.name); assert.equal(w.type, e.type);
  assert.equal(w.registerLat, e.lat); assert.ok(w.placement);
}
assert.equal(BC_TRUE_SIZE.register.length, 161);
assert.ok(BC_TRUE_SIZE.register.every((e) => e.placement));
assert.equal(BC_TRUE_SIZE.placementSummary.total, 161);
const scene = readFileSync(new URL('../components/provinces/TrueSizeTerrainScene.jsx', import.meta.url), 'utf8');
assert.match(scene, /regDiscs/); assert.match(scene, /regPoles/);
assert.match(scene, /labelSprite\(p\.entry\.name, p\.entry\.type\)/);
assert.ok(!scene.includes('#ff00ff') && !scene.toLowerCase().includes('magenta'));
const page = readFileSync(new URL('../components/provinces/TrueSizeProvincePage.jsx', import.meta.url), 'utf8');
assert.match(page, /Layer 3 placement validation/);
assert.match(page, /withBcPlacement/);
console.log('bc-layer3-placement PASS (161 plotted, 153 inside, 8 corrected)');
