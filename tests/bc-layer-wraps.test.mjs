// BC texture wraps every layer (Merlin, Dec 23 2026:
// "Now add texture wraps to each layer?").
// Run: node tests/bc-layer-wraps.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BC_WRAP_SURFACES, BC_WRAP_BY_ID, BC_WRAP_LAYERS, bcWrapSummary,
} from '../lib/british-columbia/wraps.js';
import { BC_TRUE_SIZE } from '../lib/british-columbia/true-size.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const scene = read('components/provinces/TrueSizeTerrainScene.jsx');
const page = read('components/provinces/TrueSizeProvincePage.jsx');
const adapter = read('lib/british-columbia/true-size.js');

// Every layer covered: 0-10 + airports + REM.
for (const layer of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 'airports', 10, 'rem']) {
  assert.ok(BC_WRAP_LAYERS.includes(layer), `layer ${layer} wrapped`);
  assert.ok(BC_WRAP_SURFACES.some((s) => s.layer === layer), `layer ${layer} surfaces`);
}
const summary = bcWrapSummary();
assert.ok(summary.surfaces >= 55, `${summary.surfaces} wrapped surfaces`);
assert.equal(summary.catalog + summary.procedural, summary.surfaces);
assert.ok(summary.catalog >= 4, 'catalog art where it fits');
assert.ok(summary.dashSymbols >= 10, 'symbol lines dashed, not flat');

// Inventory hygiene: unique ids, no magenta anywhere.
assert.equal(new Set(BC_WRAP_SURFACES.map((s) => s.id)).size, BC_WRAP_SURFACES.length);
for (const s of BC_WRAP_SURFACES) {
  assert.ok(!/magenta|#ff00ff|#f0f\b/i.test(`${s.base} ${s.accent}`), `${s.id} no magenta`);
  if (s.catalog) {
    assert.ok(fs.existsSync(path.join(root, 'public', s.catalog)), `${s.id} catalog file ${s.catalog}`);
  }
  if (s.kind === 'dash') assert.ok(Array.isArray(s.dash) && s.dash.length === 2, `${s.id} dash pattern`);
}

// Adapter carries the inventory; every extraLayer marker/mover/line
// names a real wrap id.
assert.equal(BC_TRUE_SIZE.wraps, BC_WRAP_SURFACES);
assert.equal(BC_TRUE_SIZE.wrapSummary.surfaces, summary.surfaces);
let markers = 0; let movers = 0; let lines = 0;
for (const layer of BC_TRUE_SIZE.extraLayers) {
  for (const mk of layer.markers) {
    markers++;
    assert.ok(BC_WRAP_BY_ID[mk.wrap], `${layer.id} marker wrap ${mk.wrap}`);
  }
  for (const mv of layer.movers) {
    movers++;
    assert.ok(BC_WRAP_BY_ID[mv.wrap], `${layer.id} mover wrap ${mv.wrap}`);
  }
  for (const ln of layer.lines) {
    lines++;
    assert.ok(BC_WRAP_BY_ID[ln.wrap], `${layer.id} line wrap ${ln.wrap}`);
    assert.equal(BC_WRAP_BY_ID[ln.wrap].kind, 'dash', `${layer.id} line dashed`);
  }
}
assert.ok(markers > 3000 && movers > 50 && lines > 50, `markers ${markers} movers ${movers} lines ${lines}`);

// Each extra layer wears distinct wraps (not one generic texture).
const distinct = (id) => new Set(
  BC_TRUE_SIZE.extraLayers.find((l) => l.id === id).markers.map((m) => m.wrap),
).size;
for (const id of ['crossings', 'utilities', 'built', 'nature', 'airports', 'life']) {
  assert.ok(distinct(id) >= 2, `${id} distinct wraps`);
}

// Scene: mirrored every edge, catalog swap-in, zero bare materials.
assert.ok(scene.includes('MirroredRepeatWrapping'), 'mirrored wrap law');
assert.ok(scene.includes('TextureLoader'), 'catalog art swaps in');
assert.ok(scene.includes('paintWrap'), 'procedural painter');
assert.ok(scene.includes('markersByWrap'), 'markers grouped by wrap');
assert.ok(!scene.includes('LineBasicMaterial'), 'no bare flat lines');
const materialBlocks = scene.match(/new THREE\.\w*Material\(\{[^}]*\}\)/g) || [];
assert.ok(materialBlocks.length >= 20, `${materialBlocks.length} materials`);
for (const block of materialBlocks) {
  // Dash-symbol materials wear their dashed wrap pattern instead of a map.
  assert.ok(/map:/.test(block) || block.includes('LineDashedMaterial'), `bare material: ${block.slice(0, 90)}`);
}
assert.ok(!/groundTex, color/.test(scene), 'no generic tinted ground texture left');
// Every inventory surface is painted or named in scene/adapter.
for (const s of BC_WRAP_SURFACES) {
  assert.ok(scene.includes(`'${s.id}'`) || adapter.includes(`'${s.id}'`),
    `${s.id} wired in scene or adapter`);
}

// INFO names the wraps honestly; directory carries the name.
assert.ok(page.includes('Texture wraps, every layer'), 'INFO wraps');
assert.ok(page.includes('mirrored in every edge'), 'INFO mirrored law');
assert.ok(read('lib/skyscraper/tower-directory.js').includes(
  "name: 'British Columbia — True Size Complete + Wraps + REM Zoom', route: '/british-columbia'"),
'directory Floor 9 wraps name');

console.log(`bc-layer-wraps PASS — ${summary.surfaces} surfaces (${summary.catalog} catalog, ${summary.procedural} procedural, ${summary.dashSymbols} dash symbols), ${markers} markers / ${movers} movers / ${lines} lines wrapped, zero bare materials`);
