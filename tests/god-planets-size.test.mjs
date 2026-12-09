// Bigger god planets (cockpit-godsize round, Merlin Dec 9, 2026 —
// "make the god planets bigger": at radius 11.8 they read as small
// dots / rings from the hub). The size is a build-side choice for
// Merlin to correct on his phone — the number is pinned here so a
// later round changes it deliberately, never by drift. The glow
// values are NOT part of this change (Merlin: the glow is PERFECT,
// phone-proven) — the shell scale, hull emissive and the sun are
// asserted unchanged by tests/god-planets-glow-shell.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLANET_GLOW_SHELL_SCALE } from '../lib/ships/glow.js';
import { GOD_BANDS } from '../lib/god-orbits.js';

const RINGS = readFileSync(new URL('../components/GodOrbitRings.jsx', import.meta.url), 'utf8');

test('god planets are radius 45 — the ring-1 planet scale', () => {
  assert.ok(RINGS.includes('const SAT_RADIUS = 45;'), 'SAT_RADIUS is 45');
  // Ring 1 runs Mercury 20 → Jupiter 88; 45 is Uranus, mid-pack.
  assert.ok(RINGS.includes('SAT_RADIUS 11.8 → 45'), 'resize recorded in the header');
});

test('24 god planets on ring 3 (1965.6) do not crowd each other at radius 45', () => {
  assert.equal(GOD_BANDS.length, 24);
  const spacing = 2 * 1965.6 * Math.sin(Math.PI / 24);
  assert.ok(spacing > 500, `adjacent spacing ${spacing.toFixed(1)}`);
  assert.ok(spacing - 2 * 45 > 400, `clear gap ${Math.round(spacing - 90)} between neighbours`);
});

test('every satellite-derived dimension scales in ratio (x45/11.8)', () => {
  assert.ok(RINGS.includes('SAT_RADIUS + 6.86'), 'collider clearance scales in ratio');
  assert.ok(RINGS.includes('SAT_RADIUS + 9.46, 1.6'), 'accent ring scales in ratio');
  assert.ok(RINGS.includes('SAT_RADIUS + 29'), 'label offset scales in ratio');
  assert.ok(RINGS.includes('fontSize={29}'), 'label font scales in ratio');
  assert.ok(RINGS.includes('outlineWidth={0.92}'), 'label outline scales in ratio');
  assert.ok(RINGS.includes('LABEL_REF_DIST = 229'), 'label full-size distance scales in ratio');
  assert.ok(RINGS.includes('LABEL_FADE_NEAR = 38'), 'label fade-near scales in ratio');
  assert.ok(RINGS.includes('LABEL_FADE_FULL = 122'), 'label fade-full scales in ratio');
});

test('the glow shell still rides at 1.04x — size only, glow untouched', () => {
  assert.equal(PLANET_GLOW_SHELL_SCALE, 1.04);
  assert.ok(
    RINGS.includes('scale={[PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE]}'),
    'shell scaled by PLANET_GLOW_SHELL_SCALE',
  );
  assert.ok(RINGS.includes('<sphereGeometry args={[SAT_RADIUS, 48, 48]} />'), 'shell follows SAT_RADIUS');
  assert.ok(RINGS.includes('<sphereGeometry args={[SAT_RADIUS, 32, 24]} />'), 'hull follows SAT_RADIUS');
});
