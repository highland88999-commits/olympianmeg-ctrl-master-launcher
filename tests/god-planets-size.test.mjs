// Bigger god planets (cockpit-godsize round, Merlin Dec 9, 2026 —
// "make the god planets bigger": at radius 11.8 they read as small
// dots / rings from the hub). TRIPLE SIZE (god-planets-triple-size
// round, Merlin Dec 9, 2026 — "triple the size they are as seen in
// the footage": at 45 the distant read is glow-only, the themed
// graphics don't read from the hub): radius 45 → 135. The size is
// a build-side choice for Merlin to correct on his phone — the
// number is pinned here so a later round changes it deliberately,
// never by drift. The glow values are NOT part of this change
// (Merlin: the glow is PERFECT, phone-proven) — the shell scale,
// hull emissive and the sun are asserted unchanged by
// tests/god-planets-glow-shell.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLANET_GLOW_SHELL_SCALE } from '../lib/ships/glow.js';
import { GOD_BANDS } from '../lib/god-orbits.js';

const RINGS = readFileSync(new URL('../components/GodOrbitRings.jsx', import.meta.url), 'utf8');

test('god planets are radius 135 — triple the 45 they were', () => {
  assert.ok(RINGS.includes('const SAT_RADIUS = 135;'), 'SAT_RADIUS is 135');
  // Triple the cockpit-godsize 45: at 45 the distant read was glow-only.
  assert.ok(RINGS.includes('SAT_RADIUS 45 → 135'), 'resize recorded in the header');
});

test('24 god planets on ring 3 (1965.6) do not crowd each other at radius 135', () => {
  assert.equal(GOD_BANDS.length, 24);
  const spacing = 2 * 1965.6 * Math.sin(Math.PI / 24);
  assert.ok(spacing > 500, `adjacent spacing ${spacing.toFixed(1)}`);
  // Diameter 270 against ~513 spacing leaves ~243 clear — no overlap, no crowding.
  assert.ok(spacing - 2 * 135 > 200, `clear gap ${Math.round(spacing - 270)} between neighbours`);
  // Even the accent ring (outer edge 135 + 28.38 + 4.8 = 168.18) stays clear.
  assert.ok(spacing - 2 * (135 + 28.38 + 4.8) > 150, 'accent rings stay clear of neighbours');
});

test('every satellite-derived dimension scales in ratio (x3 from 45)', () => {
  assert.ok(RINGS.includes('SAT_RADIUS + 20.58'), 'collider clearance scales in ratio');
  assert.ok(RINGS.includes('SAT_RADIUS + 28.38, 4.8'), 'accent ring scales in ratio');
  assert.ok(RINGS.includes('SAT_RADIUS + 87'), 'label offset scales in ratio');
  assert.ok(RINGS.includes('WrappedGlowLabel'), 'wrapped glowing label (Merlin Dec 20)');
  assert.ok(RINGS.includes('height={150}'), 'label height readable at distance');
  assert.ok(RINGS.includes('LABEL_REF_DIST = 687'), 'label full-size distance scales in ratio');
  assert.ok(RINGS.includes('LABEL_FADE_NEAR = 114'), 'label fade-near scales in ratio');
  assert.ok(RINGS.includes('LABEL_FADE_FULL = 366'), 'label fade-full scales in ratio');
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
