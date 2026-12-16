// Pinball wraps + god-planet glow treatment (Dec 16 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PINBALL_WRAPS, pinballWrap, pinballWrapCss } from '../lib/pinball/wraps.js';
import {
  GOD_GLOW_WRAPS,
  GOD_REALM_LIGHTING,
  godGlowForDistance,
  godGlowTint,
  godGlowWrap,
  godHaloOpacity,
  GLOW_MIN,
  GLOW_MAX,
  AMBIENT_FLOOR,
} from '../lib/god-realms/glow.js';
import { GOD_BANDS } from '../lib/god-orbits.js';

test('pinball: 12 wraps, exact public paths, no magenta/white fallback', () => {
  assert.equal(PINBALL_WRAPS.length, 12);
  const ids = new Set();
  for (const w of PINBALL_WRAPS) {
    assert.ok(!ids.has(w.id), w.id);
    ids.add(w.id);
    assert.equal(w.path, `/textures/pinball/${w.file}`);
    assert.ok(w.width >= 512 && w.height >= 512, w.id);
    for (const c of [w.fallback.base, w.fallback.accent]) {
      assert.notEqual(c.toLowerCase(), '#ff00ff', w.id);
      assert.notEqual(c.toLowerCase(), '#ffffff', w.id);
      assert.notEqual(c.toLowerCase(), '#000000', w.id);
    }
  }
  for (const id of ['playfield', 'cabinet', 'flipper', 'bumper-cap', 'backglass', 'menu-panel']) {
    assert.ok(pinballWrap(id), id);
  }
  assert.equal(pinballWrap('nope'), null);
  assert.match(pinballWrapCss('cabinet'), /\/textures\/pinball\/cabinet\.jpg/);
});

test('god glow: law ramp floor near -> max away, halo follows', () => {
  assert.equal(godGlowForDistance(0), GLOW_MIN);
  assert.equal(godGlowForDistance(1000), GLOW_MAX);
  assert.ok(godGlowForDistance(200) > godGlowForDistance(50));
  assert.ok(GLOW_MIN > 0, 'nothing fully dark');
  assert.ok(godHaloOpacity(1000) > godHaloOpacity(0));
  assert.ok(godHaloOpacity(0) > 0);
  assert.ok(GOD_REALM_LIGHTING.ambient >= AMBIENT_FLOOR);
});

test('god glow: 12 shared wraps, reuses point at existing shared files', () => {
  assert.equal(GOD_GLOW_WRAPS.length, 12);
  for (const w of GOD_GLOW_WRAPS) {
    assert.match(w.path, /^\/textures\/god-planets\//, w.id);
    if (w.reuse) assert.match(w.path, /shared-/, w.id);
    else assert.match(w.path, /\/glow\//, w.id);
  }
  assert.ok(godGlowWrap('halo'));
  assert.equal(godGlowWrap('nope'), null);
});

test('god glow: every one of the 24 gods has a tint', () => {
  assert.equal(GOD_BANDS.length, 24);
  for (const b of GOD_BANDS) assert.equal(godGlowTint(b.god), b.color, b.god);
  assert.equal(godGlowTint('NOPE'), '#e8b64c');
});
