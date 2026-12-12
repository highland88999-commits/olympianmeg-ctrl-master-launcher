// tests/duat-pyramid.test.mjs — Duat pyramid + Hamunaptra portals
// (Merlin, Dec 2, 2026: a pyramid in the Duat, portals on all four
// sides, every side brings users to Hamunaptra).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PYRAMID, HAMUNAPTRA_PORTALS, PORTAL_TRIGGER_RADIUS,
  insidePyramid, nearestPortal, stepPosition, regionAt, makeTorches, makeWorld,
} from '../lib/duat/world.js';

const scene = readFileSync(new URL('../app/duat/world3d.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/duat/page.jsx', import.meta.url), 'utf8');
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

test('pyramid stands clear of spawn route, discs, gates and river', () => {
  assert.deepEqual(PYRAMID, { x: -95, z: 55, half: 20, height: 28 });
  assert.ok(dist(PYRAMID.x, PYRAMID.z, -70, 110) > 50, 'clear of Anti-Life disc');
  assert.ok(dist(PYRAMID.x, PYRAMID.z, 70, 110) > 50, 'clear of floor-drop disc');
  assert.ok(dist(PYRAMID.x, PYRAMID.z, 0, 70) > 60, 'clear of the Gates');
  assert.ok(PYRAMID.z - PYRAMID.half > 18, 'south of footprint clears river band');
});

test('four Hamunaptra portals, one per side, all to /hamunaptra', () => {
  assert.equal(HAMUNAPTRA_PORTALS.length, 4);
  assert.deepEqual(HAMUNAPTRA_PORTALS.map((p) => p.side).sort(), ['east', 'north', 'south', 'west']);
  for (const p of HAMUNAPTRA_PORTALS) {
    assert.equal(p.route, '/hamunaptra');
    assert.equal(p.label, 'Hamunaptra');
    // centred on its face, 2 m outside the stone
    assert.equal(dist(p.x, p.z, PYRAMID.x, PYRAMID.z), PYRAMID.half + 2);
    assert.ok(!insidePyramid(p.x, p.z));
    assert.equal((nearestPortal(p.x, p.z) || {}).key, p.key, 'standing in the arch triggers it');
    // approaching the face trips the portal before reaching the stone
    const out = { x: (p.x - PYRAMID.x) / 22, z: (p.z - PYRAMID.z) / 22 };
    const approach = { x: p.x + out.x * (PORTAL_TRIGGER_RADIUS - 0.5), z: p.z + out.z * (PORTAL_TRIGGER_RADIUS - 0.5) };
    assert.equal((nearestPortal(approach.x, approach.z) || {}).route, '/hamunaptra');
  }
});

test('pyramid stone is solid, but a walker inside can walk out', () => {
  assert.equal(stepPosition(PYRAMID.x, PYRAMID.z + 24, 0, -10).blocked, true, 'cannot walk through the south face');
  assert.equal(stepPosition(PYRAMID.x - 24, PYRAMID.z, 10, 0).blocked, true, 'cannot walk through the west face');
  const out = stepPosition(PYRAMID.x, PYRAMID.z, 0, 5);
  assert.equal(out.blocked, false, 'inside start is never trapped');
  assert.equal(stepPosition(PYRAMID.x, PYRAMID.z + 30, 5, 0).blocked, false, 'walking past outside is free');
});

test('region, torches and dressing honour the pyramid', () => {
  assert.equal(regionAt(PYRAMID.x, PYRAMID.z + 26), 'The Pyramid');
  const flames = makeTorches().filter((t) => t.place === 'pyramid');
  assert.equal(flames.length, 8);
  assert.ok(flames.every((t) => t.hue === 'gold' && !t.lit), 'gold, no new real lights');
  for (const p of HAMUNAPTRA_PORTALS) {
    assert.ok(flames.every((t) => dist(t.x, t.z, p.x, p.z) > PORTAL_TRIGGER_RADIUS), 'flames never trip a portal');
  }
  const w = makeWorld(1337);
  for (const pool of w.darkPools) assert.ok(dist(pool.x, pool.z, PYRAMID.x, PYRAMID.z) > 42);
});

test('scene builds pyramid, four arches and Anubis guardians; page names Hamunaptra', () => {
  assert.ok(scene.includes('function Pyramid()'));
  assert.ok(scene.includes('HAMUNAPTRA_PORTALS.map'));
  assert.ok(scene.includes('function AnubisGuardian'));
  assert.ok(scene.includes('<Pyramid />'));
  assert.ok(page.includes('the pyramid portals lead to Hamunaptra'));
  assert.ok(page.includes('HAMUNAPTRA_PORTALS'), 'probe hook exposes the portals');
});
