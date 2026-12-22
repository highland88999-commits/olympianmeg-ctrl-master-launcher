// NYC everything-wraps guard (Merlin Dec 21 2026): all 121
// manifest wraps exist in the repo at sane dimensions, the
// delivered set covers every wrap the scene/page/lib reference,
// and every map in lib/nyc/wraps.js points at a delivered file.
import assert from 'node:assert';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  NYC_WRAP_FILES, LANDMARK_FACADE_WRAPS, LANDMARK_INTERIOR_WRAPS,
  BRIDGE_WRAPS, VEHICLE_WRAPS,
} from '../lib/nyc/wraps.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
assert.equal(NYC_WRAP_FILES.length, 121, '121 delivered wraps');
assert.equal(new Set(NYC_WRAP_FILES).size, 121, 'no duplicate paths');

// JPEG dimensions from the SOF marker (no decoder needed).
function jpegSize(buf) {
  assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8);
  let i = 2;
  while (i < buf.length - 9) {
    assert.equal(buf[i], 0xff, 'marker');
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3)
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error('no SOF marker');
}

for (const rel of NYC_WRAP_FILES) {
  const abs = join(root, rel);
  assert.ok(existsSync(abs), `${rel} exists`);
  const { w, h } = jpegSize(readFileSync(abs));
  assert.ok(w >= 900 && h >= 450, `${rel} dimensions ${w}x${h}`);
  assert.ok(statSync(abs).size > 4000, `${rel} not a stub`);
}

// Every nyc wrap referenced by scene/page/lib is delivered.
const delivered = new Set(NYC_WRAP_FILES.map((p) => p.split('/').pop()));
const sources = [
  'components/nyc/NycScene.jsx', 'app/new-york-city/page.jsx',
  'lib/nyc/wraps.js', 'lib/nyc/street.js', 'lib/nyc/subway-ride.js',
  'lib/nyc/interiors.js', 'lib/nyc/geography.js',
];
for (const src of sources) {
  const text = readFileSync(join(root, src), 'utf8');
  for (const m of text.matchAll(/nyc-[a-z0-9-]+\.jpg/g))
    assert.ok(delivered.has(m[0]), `${src} references delivered ${m[0]}`);
  for (const m of text.matchAll(/'nyc-[a-z0-9-]+'/g)) {
    const id = m[0].slice(1, -1);
    if (id.startsWith('nyc-') && !id.endsWith('.jpg'))
      assert.ok(delivered.has(`${id}.jpg`) || id === 'nyc-wrap',
        `${src} wrap id ${id} delivered`);
  }
}

// Maps point at delivered wraps.
for (const map of [LANDMARK_FACADE_WRAPS, LANDMARK_INTERIOR_WRAPS,
  BRIDGE_WRAPS, VEHICLE_WRAPS])
  for (const id of Object.values(map))
    assert.ok(delivered.has(`${id}.jpg`), `map wrap ${id} delivered`);

console.log('nyc-everything-wraps: 121 delivered, refs covered');
