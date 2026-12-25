// tests/nova-saturn-rings.test.mjs — Nova Saturn Crown rings law
// (Merlin, Dec 25 2026: "Fix Nova rings too"). saturn-rings.jpg is a
// radial strip (x = radius, white = no ring); it must be sampled
// radially inner-to-outer, once, never as planar-UV straight stripes
// repeated around the ring (the Pearl slab class).
// Run: node tests/nova-saturn-rings.test.mjs (from the repo root).
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { PLANETS } from '../lib/nova-flight.js';

const deep = fs.readFileSync(path.join(process.cwd(), 'components/nova/DeepSpace.jsx'), 'utf8');

test('Saturn Crown is the ringed planet and wears the ring strip', () => {
  const ringed = PLANETS.filter((p) => p.ringWrap);
  assert.equal(ringed.length, 1);
  assert.equal(ringed[0].key, 'saturn-crown');
  assert.equal(ringed[0].ringWrap, '/planets/saturn-rings.jpg');
});

test('ring strip sampled once, never repeated', () => {
  assert.ok(deep.includes('useNovaWrap(planet.ringWrap || NOVA_WRAPS.planetHalo, 1, 1)'));
  assert.ok(!deep.includes('planet.ringWrap || NOVA_WRAPS.planetHalo, 6, 1'));
});

test('rings use radial UVs at real Saturn radii, trimmed margins', () => {
  assert.ok(deep.includes('new THREE.RingGeometry(R * 1.24, R * 2.27, 96, 1)'));
  assert.ok(deep.includes('const frac = (rv.length() - R * 1.24) / (R * 1.03);'));
  assert.ok(deep.includes('rUv.setXY(vi, 0.06 + frac * 0.88, 0.5)'));
  // the old planar-UV JSX ring is gone
  assert.ok(!deep.includes('<ringGeometry args={[R * 1.35, R * 2.15, 56]} />'));
  // geometry is handed to the mesh and disposed on unmount
  assert.ok(deep.includes('geometry={ringGeo}'));
  assert.ok(deep.includes('ringGeo.dispose()'));
});

test('ring strip texture on disk is a wide radial strip', () => {
  const buf = fs.readFileSync(path.join(process.cwd(), 'public/planets/saturn-rings.jpg'));
  assert.ok(buf.length > 1000);
  let i = 2, w = 0, h = 0;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      h = buf.readUInt16BE(i + 5); w = buf.readUInt16BE(i + 7); break;
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  assert.ok(w > h * 8, `strip ${w}x${h}`);
});
