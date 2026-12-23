// Layer 1 true-size landmass/terrain (Merlin, Dec 22 2026).
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { latLonToMetres, metresToLatLon, trueDistanceM, trueSpanM, TERRAIN }
  from '../lib/provinces/true-size.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const edm = { lat: 53.5461, lon: -113.4938 };
const cgy = { lat: 51.0447, lon: -114.0719 };
const m = latLonToMetres(cgy.lat, cgy.lon, edm);
assert.ok(Math.hypot(m.x, m.z) > 270000 && Math.hypot(m.x, m.z) < 292000,
  'Edmonton-Calgary true metres ~281 km');
assert.ok(Math.abs(trueDistanceM(edm, cgy) - 281000) < 8000, 'haversine metres');
const rt = metresToLatLon(m.x, m.z, edm);
assert.ok(Math.abs(rt.lat - cgy.lat) < 1e-9 && Math.abs(rt.lon - cgy.lon) < 1e-9, 'round trip');
const bcSpan = trueSpanM({ north: 60, south: 48.3, west: -139.1, east: -114 });
assert.ok(bcSpan.heightM > 1100000, 'BC true height >1100 km');
assert.ok(bcSpan.widthM > 500000, 'BC true width');
assert.equal(TERRAIN.chunkM / TERRAIN.segments, 125, '125 m vertex spacing');
const scene = read('components/provinces/TrueSizeTerrainScene.jsx');
for (const n of ['MirroredRepeatWrapping', 'floating origin', '1 km', '9.81'])
  assert.ok(scene.toLowerCase().includes(n.toLowerCase()), `scene ${n}`);
assert.ok(!/magenta|#ff00ff/i.test(scene), 'zero magenta');
assert.ok(read('app/british-columbia/page.jsx').includes('TrueSizeProvincePage'),
  'BC layer1 true-size page');
console.log('true-size-terrain PASS');