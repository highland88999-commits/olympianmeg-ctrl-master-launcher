// tests/god-planets-graphics.test.mjs — god-planets relay bundle
// (Graphics Muse, Dec 15, 2026, via SwissTransfer): 135 graphics
// verified against the filled final map (md5 + dimensions),
// registered in the texture catalog. 24 planet exteriors
// supersede the Dec 8 versions in place (2340x1170); the 7 Liberty
// wraps went 'current' Dec 16 2026 when /statue-of-liberty wired
// them (robe/crown/tablet/torch/pedestal/harbour water/sky); the
// other 104 (shared kit, Apollo, sky/ground/centrepiece per realm)
// wait 'unassigned' for the surface-wiring round.
// Run: node --test tests/god-planets-graphics.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { TEXTURE_DATABASE, texturePath } from '../lib/textures/catalog.js';

const gp = TEXTURE_DATABASE.filter((t) => t.file && t.file.startsWith('/textures/god-planets/'));

test('135 god-planets graphics registered, files byte-identical to catalog md5', () => {
  assert.equal(gp.length, 135);
  for (const t of gp) {
    const p = new URL(`../public${t.file}`, import.meta.url);
    assert.ok(existsSync(p), `${t.id} file exists`);
    const buf = readFileSync(p);
    assert.equal(statSync(p).size, t.bytes, `${t.id} bytes`);
    assert.equal(createHash('md5').update(buf).digest('hex'), t.md5, `${t.id} md5`);
  }
});

test('exteriors + Liberty wraps current; other surfaces unassigned awaiting wiring', () => {
  const exteriors = gp.filter((t) => t.id.startsWith('god-planet-'));
  assert.equal(exteriors.length, 24);
  assert.ok(exteriors.every((t) => t.status === 'current' && t.width === 2340 && t.height === 1170));
  const surfaces = gp.filter((t) => !t.id.startsWith('god-planet-'));
  assert.equal(surfaces.length, 111);
  const liberty = surfaces.filter((t) => t.id.startsWith('liberty-'));
  assert.equal(liberty.length, 7);
  assert.ok(liberty.every((t) => t.status === 'current'), 'Liberty wraps wired current');
  const waiting = surfaces.filter((t) => !t.id.startsWith('liberty-'));
  assert.equal(waiting.length, 104);
  assert.ok(waiting.every((t) => t.status === 'unassigned'));
  assert.equal(texturePath('apollo-sky'), '/textures/god-planets/apollo-sky.jpg');
  assert.equal(texturePath('liberty-robe'), '/textures/god-planets/liberty-robe.jpg');
  assert.equal(texturePath('shared-portal-shimmer'), '/textures/god-planets/shared-portal-shimmer.jpg');
});
