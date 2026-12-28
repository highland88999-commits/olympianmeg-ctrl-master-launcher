// tests/blade-runner-dec28-fix.test.mjs — Merlin Dec 28 2026:
// Blade Runner crash fix, Umbrella findable in every city/district
// (compass marker + sign), buildings solid, labels no overlap.
// Run: node --test tests/blade-runner-dec28-fix.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITIES, collideBuildings, collideBuildings3D } from '../lib/blade-runner/world.js';
import {
  bladeRunnerCompassTargets, bladeRunnerUmbrellaTargets,
  brCompassMarkerColor, brCompassMarkerShape, BR_UMBRELLA_MARKER_COLOR,
} from '../lib/blade-runner/compass-targets.js';
import { umbrellaSites } from '../lib/blade-runner/zombies.js';
import { deconflictCompassMarkers } from '../lib/blade-runner/combat.js';

const zombiesSrc = readFileSync('components/blade-runner/ZombiesScene.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const compassSrc = readFileSync('components/blade-runner/BladeRunnerCompass.jsx', 'utf8');

test('Umbrella compass marker in every city, at the building, red', () => {
  const targets = bladeRunnerUmbrellaTargets();
  const sites = umbrellaSites();
  assert.equal(targets.length, CITIES.length);
  targets.forEach((t, i) => {
    assert.equal(t.city, sites[i].city);
    assert.equal(t.x, sites[i].x);
    assert.equal(t.z, sites[i].z);
    assert.equal(t.name, 'UMBRELLA');
    assert.equal(brCompassMarkerColor(t), BR_UMBRELLA_MARKER_COLOR);
    assert.equal(brCompassMarkerShape(t), 'umbrella');
  });
  assert.equal(bladeRunnerCompassTargets().filter((t) => t.kind === 'umbrella').length, 3);
  assert.ok(compassSrc.includes('☂ UMBRELLA CORP'));
});

test('Umbrella sign + mark on all four faces', () => {
  assert.ok(zombiesSrc.includes('UMBRELLA CORP'));
  assert.ok(zombiesSrc.includes('[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => ('));
  assert.ok(zombiesSrc.includes('sign-${a}'));
});

test('compass labels never overlap and Umbrella is never dropped', () => {
  const crowded = Array.from({ length: 9 }, (_, i) => ({
    id: `m${i}`, kind: i === 8 ? 'umbrella' : i % 2 ? 'building' : 'teal-city',
    xFrac: 0.5, distanceM: 100 + i, offscreen: false,
  }));
  const out = deconflictCompassMarkers(crowded);
  assert.ok(out.some((m) => m.kind === 'umbrella'), 'umbrella kept when crowded');
  const xs = out.map((m) => m.labelXFrac).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 0.149, `gap ${i}`);
  assert.ok(xs[0] >= 0.075 && xs[xs.length - 1] <= 0.925, 'labels stay on strip');
  const pair = deconflictCompassMarkers([
    { id: 'a', kind: 'umbrella', xFrac: 0.5, distanceM: 10 },
    { id: 'b', kind: 'gold-city', xFrac: 0.51, distanceM: 10 },
  ]);
  assert.equal(pair.length, 2, 'colliding pair both kept, spread apart');
  assert.ok(Math.abs(pair[0].labelXFrac - pair[1].labelXFrac) >= 0.149);
});

test('buildings solid: rotated corner, overlapping pair, bad data', () => {
  // Small-rotation seeded building: a point inside the rotated box
  // near its corner (outside the unrotated AABB) is pushed out.
  const b = { x: 0, z: 0, w: 20, d: 20, h: 50, rot: 0.06 };
  const corner = { x: 10.2, z: 9.4 };
  const out = collideBuildings(corner.x, corner.z, [b]);
  const cos = Math.cos(b.rot); const sin = Math.sin(b.rot);
  const lx = (out.x - b.x) * cos - (out.z - b.z) * sin;
  const lz = (out.x - b.x) * sin + (out.z - b.z) * cos;
  assert.ok(Math.abs(lx) >= 10.39 || Math.abs(lz) >= 10.39, 'pushed out of rotated box');
  // Overlapping buildings: resolved against both, not just the last.
  const pair = [
    { x: 0, z: 0, w: 20, d: 20, h: 50 },
    { x: 12, z: 0, w: 20, d: 20, h: 50 },
  ];
  const mid = collideBuildings3D(6, 0, 0, pair);
  for (const p of pair) {
    assert.ok(Math.abs(mid.x - p.x) >= 10.39 || Math.abs(mid.z - p.z) >= 10.39);
  }
  // Above the roof still flies free; garbage never crashes/NaNs.
  assert.deepEqual(collideBuildings3D(0, 60, 0, pair), { x: 0, z: 0 });
  const safe = collideBuildings(NaN, undefined, [null, { x: 'a' }, pair[0]]);
  assert.ok(Number.isFinite(safe.x) && Number.isFinite(safe.z));
  assert.ok(sceneSrc.includes('buildings={collisionBuildings}'), 'orb collides with megastructures too');
});

test('crash guards: interior eject, entry try/catch, DPR cap', () => {
  assert.ok(sceneSrc.includes('Crash guard (Dec 28)'));
  assert.ok(sceneSrc.includes('try { layout = interiorLayout(insideId); }'));
  assert.ok(sceneSrc.includes('try { layout = interiorLayout(entered.id); }'));
  assert.ok(pageSrc.includes('dpr={[1, 1.5]}'));
});
