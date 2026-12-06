// tests/land-of-the-dead-world.test.mjs
// Land of the Dead world data (Merlin, Nov 16, 2026; reshaped Dec 5,
// 2026 — ENDLESS FLAT, by his order from the phone video) — the pure
// module lib/land-of-the-dead/world.js. No browser, no WebGL.
// Run: node --test tests/land-of-the-dead-world.test.mjs (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  LAND_OF_THE_DEAD_ROUTE,
  WORLD_RADIUS,
  SPAWN,
  WALK_SPEED,
  EYE_HEIGHT,
  GRAVITY,
  JUMP_SPEED,
  LOTD_MOON_DIR,
  LOTD_MOON_DISTANCE,
  LOTD_MOON_RADIUS,
  PALE_GATE_POS,
  RETURN_PORTAL_POS,
  REGIONS,
  regionAt,
  forward,
  right,
  stepPosition,
  LOTD_TREE_COUNT,
  LOTD_STONE_COUNT,
  LOTD_WISP_COUNT,
  SPAWN_CLEAR_M,
  SCATTER_RADIUS_M,
  WISP_COLORS,
  LOTD_SHADE_AREAS,
  LOTD_SHADE_COUNTS,
  makeWorld,
  soulPlacementFor,
  mulberry32,
} from '../lib/land-of-the-dead/world.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

describe('Land of the Dead world data', () => {
  it('route is /land-of-the-dead', () => {
    assert.equal(LAND_OF_THE_DEAD_ROUTE, '/land-of-the-dead');
  });

  it('home region is r 380 m, the other afterlife realms\' radius — not a boundary', () => {
    assert.equal(WORLD_RADIUS, 380);
    assert.deepEqual(SPAWN, { x: 0, z: 0 });
  });

  it('walker numbers are the honest Earth hop, unchanged', () => {
    assert.equal(WALK_SPEED, 6);
    assert.equal(EYE_HEIGHT, 1.7);
    assert.equal(GRAVITY, 9.81);
    assert.equal(JUMP_SPEED, 3.0);
  });

  it('forward/right follow the three.js yaw convention (yaw 0 faces north, -Z)', () => {
    assert.deepEqual(forward(0), { x: -0, z: -1 });
    assert.deepEqual(right(0), { x: 1, z: -0 });
    assert.ok(approx(forward(Math.PI / 2).x, -1));
    assert.ok(approx(forward(Math.PI / 2).z, 0));
    assert.ok(approx(right(Math.PI / 2).x, 0));
    assert.ok(approx(right(Math.PI / 2).z, -1));
  });

  it('stepPosition never blocks and never clamps: past the home rim, a kilometre out', () => {
    const past = stepPosition(370, 100, 30, 0);
    assert.equal(past.blocked, false);
    assert.ok(approx(past.x, 400));
    assert.ok(approx(past.z, 100));
    const far = stepPosition(5000, 100, 100, 0);
    assert.equal(far.blocked, false);
    assert.ok(approx(far.x, 5100));
    const back = stepPosition(-5000, -5000, -100, -100);
    assert.equal(back.blocked, false);
    assert.ok(approx(back.x, -5100));
  });

  it('the pale moon hangs 26° up ahead of the arrival view', () => {
    const len = Math.hypot(LOTD_MOON_DIR.x, LOTD_MOON_DIR.y, LOTD_MOON_DIR.z);
    assert.ok(approx(len, 1));
    assert.ok(approx(LOTD_MOON_DIR.y, 0.5));
    assert.equal(LOTD_MOON_DISTANCE, 180);
    assert.equal(LOTD_MOON_RADIUS, 9);
  });

  it('the Pale Gate stands at the far side of the home region', () => {
    assert.deepEqual(PALE_GATE_POS, { x: 0, z: -230 });
  });

  it('the return portal sits 10 m north of spawn, toward the moon', () => {
    assert.deepEqual(RETURN_PORTAL_POS, { x: 0, z: -10 });
    assert.ok(RETURN_PORTAL_POS.z < SPAWN.z, 'north is -Z, toward the moon');
  });

  it('regions: spawn is the Arrival Field, the gate disc is the Pale Gate', () => {
    assert.equal(regionAt(SPAWN.x, SPAWN.z), 'The Arrival Field');
    assert.equal(regionAt(0, -230), 'The Pale Gate');
  });

  it('regions: the orchard and mere discs name their places', () => {
    assert.equal(regionAt(-160, -70), 'The Bone Orchard');
    assert.equal(regionAt(160, -70), 'The Grey Mere');
  });

  it('regions: unclaimed ground falls back to the realm name', () => {
    assert.equal(regionAt(500, 500), 'The Land of the Dead');
    assert.equal(regionAt(0, 500), 'The Land of the Dead');
    assert.equal(REGIONS.length, 4);
  });

  it('regions match the drift-shade discs exactly', () => {
    for (let i = 0; i < 3; i += 1) {
      assert.equal(REGIONS[i + 1].x, LOTD_SHADE_AREAS[i].x);
      assert.equal(REGIONS[i + 1].z, LOTD_SHADE_AREAS[i].z);
      assert.equal(REGIONS[i + 1].r, LOTD_SHADE_AREAS[i].r);
    }
    assert.deepEqual(LOTD_SHADE_COUNTS, [8, 6, 4]);
  });

  it('makeWorld is deterministic per seed', () => {
    const a = makeWorld();
    const b = makeWorld();
    assert.deepEqual(a, b);
    const c = makeWorld(7);
    assert.notDeepEqual(a.deadTrees[0], c.deadTrees[0]);
  });

  it('makeWorld scatters the documented counts, all flat on the ground', () => {
    const w = makeWorld();
    assert.equal(w.deadTrees.length, LOTD_TREE_COUNT);
    assert.equal(w.gravestones.length, LOTD_STONE_COUNT);
    assert.equal(w.wisps.length, LOTD_WISP_COUNT);
    assert.equal(SCATTER_RADIUS_M, 370);
    assert.equal(SPAWN_CLEAR_M, 12);
    for (const t of w.deadTrees) {
      assert.ok(Math.hypot(t.x, t.z) <= SCATTER_RADIUS_M, 'tree past the home scatter');
      assert.ok(t.h >= 3.2 && t.h <= 6.6, 'tree height out of range');
      assert.ok(t.branches >= 2 && t.branches <= 4, 'branch count out of range');
    }
    for (const s of w.gravestones) {
      assert.ok(Math.hypot(s.x, s.z) <= SCATTER_RADIUS_M, 'stone past the home scatter');
      assert.ok(s.h >= 0.7 && s.h <= 1.4, 'stone height out of range');
    }
    for (const p of w.wisps) {
      assert.ok(Math.hypot(p.x, p.z) <= SCATTER_RADIUS_M, 'wisp past the home scatter');
      assert.ok(p.lift >= 0.6 && p.lift <= 1.6, 'wisp lift out of range');
      assert.ok(p.hue === 'pale' || p.hue === 'blue', 'wisp hue unknown');
      assert.ok(WISP_COLORS[p.hue], 'wisp hue has no colour');
    }
  });

  it('makeWorld keeps the arrival field clear (spawn clear radius)', () => {
    const w = makeWorld();
    for (const t of [...w.deadTrees, ...w.gravestones, ...w.wisps]) {
      assert.ok(Math.hypot(t.x, t.z) >= SPAWN_CLEAR_M, 'scatter inside the arrival field');
    }
  });

  it('makeWorld still plants the 18 drift-shade cells in their discs', () => {
    const w = makeWorld();
    assert.equal(w.shades.length, 18);
    const byArea = { 'bone-orchard': 0, 'grey-mere': 0, 'pale-gate': 0 };
    for (const s of w.shades) {
      byArea[s.area] += 1;
      const area = LOTD_SHADE_AREAS.find((a) => a.key === s.area);
      assert.ok(area, `shade in unknown area ${s.area}`);
      assert.ok(Math.hypot(s.x - area.x, s.z - area.z) < area.r, 'shade outside its disc');
    }
    assert.deepEqual(byArea, { 'bone-orchard': 8, 'grey-mere': 6, 'pale-gate': 4 });
    assert.equal(new Set(w.shades.map((s) => s.id)).size, 18);
  });

  it('soulPlacementFor is deterministic and inside the home region', () => {
    const soul = { id: 'soul-test-1', kind: 'monster', name: 'M', origin: 'x' };
    const p1 = soulPlacementFor(soul, 0);
    const p2 = soulPlacementFor(soul, 0);
    assert.deepEqual(p1, p2);
    const r = Math.hypot(p1.x, p1.z);
    assert.ok(r >= 12 && r <= 340, `soul radius ${r} outside 12..340 m`);
    assert.ok(p1.scale >= 0.7 && p1.scale <= 1.3);
    assert.ok(p1.wanderM >= 1 && p1.wanderM <= 2.5);
    assert.ok(p1.driftSeconds >= 7 && p1.driftSeconds <= 13);
  });

  it('soulPlacementFor spreads souls apart (different ids, different spots)', () => {
    const spots = new Set();
    for (let i = 0; i < 40; i += 1) {
      const p = soulPlacementFor({ id: `soul-spread-${i}` }, i);
      // 0.1 m resolution: a figure is ~1.4 m wide, so spots a
      // tenth of a metre apart are distinct places to stand.
      spots.add(`${Math.round(p.x * 10)},${Math.round(p.z * 10)}`);
    }
    assert.ok(spots.size >= 35, `expected souls spread out, got ${spots.size} distinct spots for 40 souls`);
  });

  it('mulberry32 is deterministic', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    assert.equal(a(), b());
    assert.equal(a(), b());
  });
});
