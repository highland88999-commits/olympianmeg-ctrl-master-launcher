import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { SATURN_RINGS, ringBandAlpha } from '../app/pearl/telescope.js';

const scope = fs.readFileSync(path.join(process.cwd(), 'app/pearl/telescope.js'), 'utf8');
const page = fs.readFileSync(path.join(process.cwd(), 'app/pearl/page.jsx'), 'utf8');

test('ring geometry is real Saturn radii, tilted and foreshortened', () => {
  assert.equal(SATURN_RINGS.inner, 1.24);
  assert.equal(SATURN_RINGS.outer, 2.27);
  assert.ok(SATURN_RINGS.outer > SATURN_RINGS.inner);
  assert.ok(SATURN_RINGS.squash > 0 && SATURN_RINGS.squash < 1);
  assert.ok(SATURN_RINGS.bands >= 60);
});

test('white strip margins are empty space, icy bands near-opaque', () => {
  assert.equal(ringBandAlpha(255), 0);
  assert.equal(ringBandAlpha(248), 0);
  assert.ok(ringBandAlpha(130) > 0.9);
  assert.ok(ringBandAlpha(175) > 0.75);
  assert.ok(ringBandAlpha(230) > 0.3 && ringBandAlpha(230) < 0.6);
});

test('eyepiece samples the strip as concentric bands, never a rectangle', () => {
  assert.ok(!scope.includes('drawImage(rim'), 'ring strip must not be drawn as a flat image');
  for (const n of ['drawSaturnRings', 'ringStrip', 'getImageData', 'ctx.arc(0, 0, r, 0, Math.PI * 2)'])
    assert.ok(scope.includes(n), n);
  // back half behind the disc, near arc redrawn in front of it
  assert.ok(scope.includes('drawSaturnRings(ctx, cx, cy, pr, rim, false)'));
  assert.ok(scope.includes('drawSaturnRings(ctx, cx, cy, pr, rim, true)'));
});

test('3D observatory Saturn rings use radial UVs, trimmed margins', () => {
  assert.ok(page.includes('new THREE.RingGeometry(r * 1.24, r * 2.27, 96, 1)'));
  assert.ok(page.includes('rUv.setXY(vi, 0.06 + frac * 0.88, 0.5)'));
  assert.ok(!page.includes('RingGeometry(r * 1.4, r * 2.3'));
});

test('ring strip texture on disk is a wide radial strip', () => {
  const buf = fs.readFileSync(path.join(process.cwd(), 'public/planets/saturn-rings.jpg'));
  assert.ok(buf.length > 1000);
  // JPEG SOF0 dimensions: scan markers for height/width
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
