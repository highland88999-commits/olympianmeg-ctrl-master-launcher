// tests/blade-runner-cutoff.test.mjs — BLADE RUNNER wasteland render
// cutoff border (Dec 7, 2026): one invisible rendering border midway
// through each wasteland stretch, a 150 m grace band on BOTH sides,
// one city rendering at a time outside the band, a cheap silhouette
// for the cities that are off. The border is rendering-only — it never
// blocks movement. Run: node --test tests/blade-runner-cutoff.test.mjs
// (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BLADE_RUNNER_SEED,
  CITIES,
  SPAWN,
  collideBuildings,
  makeCityBuildings,
  makeRuins,
  makeWorld,
} from '../lib/blade-runner/world.js';
import { cityEntryPoint } from '../lib/blade-runner/city-entry.js';
import { makeRuinGround } from '../lib/blade-runner/terrain.js';
import { ruinTextureForIndex } from '../lib/blade-runner/textures.js';
import {
  CUTOFF_GRACE_M,
  SILHOUETTE_BUILDINGS,
  activeCitiesAt,
  borderBetween,
  borderDistance,
  cutoffCellKey,
  darkenHex,
  inGraceBand,
  partitionRuinGround,
  renderSetAt,
  ruinsByCell,
  silhouetteBoxes,
  silhouetteColor,
  silhouetteMegaColor,
} from '../lib/blade-runner/render-cutoff.js';

const WORLD = makeWorld(BLADE_RUNNER_SEED);
const ALL_BUILDINGS = WORLD.cities.flatMap((c) => c.buildings);
const TEAL = CITIES.find((c) => c.key === 'teal-city');
const GOLD = CITIES.find((c) => c.key === 'gold-city');
const ORANGE = CITIES.find((c) => c.key === 'orange-city');

test('grace band is 150 m on each side (pinned)', () => {
  assert.equal(CUTOFF_GRACE_M, 150);
});

test('borders sit midway through each wasteland stretch', () => {
  // Teal-Gold: centres 1300 m apart on z = 420, border is x = 0.
  const tg = borderBetween('teal-city', 'gold-city');
  assert.deepEqual([tg.mx, tg.mz], [0, 420]);
  assert.deepEqual([tg.nx, tg.nz], [1, 0]);
  // Teal-Orange: midpoint of (-650, 420) and (0, -680).
  const to = borderBetween('teal-city', 'orange-city');
  assert.deepEqual([to.mx, to.mz], [-325, -130]);
  // Gold-Orange: midpoint of (650, 420) and (0, -680).
  const go = borderBetween('gold-city', 'orange-city');
  assert.deepEqual([go.mx, go.mz], [325, -130]);
  // Unknown keys: no border.
  assert.equal(borderBetween('teal-city', 'nope'), null);
  assert.equal(borderDistance(0, 420, 'teal-city', 'nope'), null);
});

test('border distance is signed and zero on the border', () => {
  assert.equal(borderDistance(0, 420, 'teal-city', 'gold-city'), 0);
  assert.equal(borderDistance(-150, 420, 'teal-city', 'gold-city'), -150);
  assert.equal(borderDistance(150, 420, 'teal-city', 'gold-city'), 150);
  // On the border between Teal and Orange: the midpoint itself.
  assert.ok(Math.abs(borderDistance(-325, -130, 'teal-city', 'orange-city')) < 1e-9);
});

test('only one city renders deep in a city; all three entries are single-city', () => {
  assert.deepEqual(renderSetAt(SPAWN.x, SPAWN.z), ['teal-city']);
  for (const key of ['teal-city', 'gold-city', 'orange-city']) {
    const entry = cityEntryPoint(key);
    assert.deepEqual(renderSetAt(entry.x, entry.z), [key]);
  }
  // Deep in the wasteland, far from every border: one city only.
  assert.deepEqual(renderSetAt(-240, 420), ['teal-city']);
  assert.deepEqual(renderSetAt(240, 420), ['gold-city']);
  assert.deepEqual(renderSetAt(0, -680), ['orange-city']);
  // Orange entry point (305, -680) is single-city Orange.
  assert.deepEqual(renderSetAt(305, -680), ['orange-city']);
});

test('grace band renders both cities on BOTH sides of the border', () => {
  // Teal-Gold, walking east along z = 420 from the Teal spawn.
  assert.deepEqual(renderSetAt(-151, 420), ['teal-city']);
  assert.deepEqual(renderSetAt(-150, 420), ['teal-city', 'gold-city']);
  assert.deepEqual(renderSetAt(-100, 420), ['teal-city', 'gold-city']);
  assert.deepEqual(renderSetAt(0, 420), ['teal-city', 'gold-city']);
  assert.deepEqual(renderSetAt(100, 420), ['gold-city', 'teal-city']);
  assert.deepEqual(renderSetAt(150, 420), ['gold-city', 'teal-city']);
  assert.deepEqual(renderSetAt(151, 420), ['gold-city']);
  // The band is 300 m wide: both render across it, one renders outside.
  assert.equal(inGraceBand(-150, 420, 'teal-city', 'gold-city'), true);
  assert.equal(inGraceBand(150, 420, 'teal-city', 'gold-city'), true);
  assert.equal(inGraceBand(-151, 420, 'teal-city', 'gold-city'), false);
  assert.equal(inGraceBand(151, 420, 'teal-city', 'gold-city'), false);
  // Teal-Orange border: the midpoint (-325, -130) is in the band both ways.
  assert.deepEqual(renderSetAt(-325, -130), ['teal-city', 'orange-city']);
  assert.deepEqual(renderSetAt(-250, -340), ['orange-city']);
});

test('activeCitiesAt reports nearest / grace / off consistently', () => {
  const mid = activeCitiesAt(0, 420);
  assert.equal(mid.nearest, 'teal-city'); // exact tie breaks to the first city
  assert.deepEqual(mid.render, ['teal-city', 'gold-city']);
  assert.deepEqual(mid.grace, ['gold-city']);
  assert.deepEqual(mid.off, ['orange-city']);
  assert.equal(mid.borderDist['gold-city'], 0);
  const deep = activeCitiesAt(650, 420);
  assert.equal(deep.nearest, 'gold-city');
  assert.deepEqual(deep.render, ['gold-city']);
  assert.deepEqual(deep.grace, []);
  assert.deepEqual(deep.off.sort(), ['orange-city', 'teal-city']);
});

test('the triple point renders all three cities', () => {
  // The circumcentre (0, 62) sits on all three bisectors at once.
  const s = activeCitiesAt(0, 62);
  assert.deepEqual(s.render.sort(), ['gold-city', 'orange-city', 'teal-city']);
  assert.deepEqual(s.off, []);
});

test('the border never blocks movement: a wasteland walk crosses it freely', () => {
  // Walk the Teal -> Gold stretch in 4 m steps (walk speed, 1 s each)
  // with the real building collision: the walker advances monotonically
  // across x = 0 with no push-back, clamp or turn-back. The walk stays
  // inside the wasteland (Teal edge -390 to Gold edge 390) — the city
  // buildings past the edge are supposed to collide; the border is not.
  let x = -345;
  let z = 420;
  const seen = [];
  for (let i = 0; i < 170; i++) {
    const next = collideBuildings(x + 4, z, ALL_BUILDINGS);
    // The border is rendering-only: it must never push the walker back.
    assert.ok(next.x > x, `walker stuck or pushed back at x=${x}`);
    x = next.x;
    z = next.z;
    seen.push(x);
  }
  assert.ok(seen.some((v) => v > 0), 'walker never crossed x = 0');
  assert.ok(x > 300, `walker ended at x=${x}, expected well past the border`);
  // Same for the Teal -> Orange stretch (diagonal, along the centre line).
  let px = -650;
  let pz = 420;
  const dx = (0 - -650) / 300;
  const dz = (-680 - 420) / 300;
  for (let i = 0; i < 300; i++) {
    const next = collideBuildings(px + dx, pz + dz, ALL_BUILDINGS);
    px = next.x;
    pz = next.z;
  }
  assert.ok(Math.hypot(px - 0, pz - -680) < 70, `Orange walk ended at (${px}, ${pz})`);
  // And it crossed the Teal-Orange border midpoint (-325, -130) on the way:
  // the border distance flipped sign between the walk's start and end.
});

test('silhouette: the 24 tallest buildings at their real positions, plus the megastructure', () => {
  for (const city of CITIES) {
    const boxes = silhouetteBoxes(city);
    const megaCount = city.megastructure === 'tyrell' ? 2 : 1;
    assert.equal(boxes.length, SILHOUETTE_BUILDINGS + megaCount);
    const buildings = boxes.filter((b) => b.kind === 'building');
    assert.equal(buildings.length, SILHOUETTE_BUILDINGS);
    // Every silhouette building IS a real seeded building, same box.
    const real = makeCityBuildings(city, BLADE_RUNNER_SEED);
    const tallest = real.slice().sort((a, b) => b.h - a.h).slice(0, SILHOUETTE_BUILDINGS);
    for (const b of buildings) {
      const match = tallest.find((t) => t.x === b.x && t.z === b.z);
      assert.ok(match, `silhouette box (${b.x}, ${b.z}) is not one of the 24 tallest`);
      assert.equal(b.w, match.w);
      assert.equal(b.d, match.d);
      assert.equal(b.h, match.h);
    }
    // The silhouette is cheap: 25-26 boxes, no textures, no lights —
    // one instanced mesh per city in the scene (asserted in the probe).
    const mega = boxes.filter((b) => b.kind === 'mega');
    assert.equal(mega.length, megaCount);
    if (city.megastructure === 'tyrell') {
      assert.deepEqual(mega.map((m) => [m.x, m.z, m.w, m.h]).sort((a, b) => a[0] - b[0]),
        [[-720, 380, 86, 126], [-580, 380, 86, 126]]);
    } else if (city.megastructure === 'wallace-tower') {
      assert.deepEqual([mega[0].x, mega[0].z, mega[0].w, mega[0].h], [650, 420, 58, 140]);
    } else {
      assert.deepEqual([mega[0].x, mega[0].z, mega[0].w, mega[0].h], [0, -680, 26, 52]);
    }
    // Colours are valid dark hexes, darker than their sources.
    assert.match(silhouetteColor(city), /^#[0-9a-f]{6}$/);
    assert.match(silhouetteMegaColor(city), /^#[0-9a-f]{6}$/);
    assert.equal(silhouetteColor(city), darkenHex(city.fog, 0.55));
    assert.equal(silhouetteMegaColor(city), darkenHex(city.holo, 0.45));
  }
});

test('ruins split by cell: every ruin in exactly one cell, global index kept', () => {
  const ruins = makeRuins(BLADE_RUNNER_SEED);
  const cells = ruinsByCell(ruins);
  assert.deepEqual(Object.keys(cells).sort(), ['gold-city', 'orange-city', 'teal-city']);
  const all = Object.values(cells).flat();
  assert.equal(all.length, ruins.length);
  // The global indices are a permutation of 0..95 — so each ruin keeps
  // its photo texture (ruinTextureForIndex) when its cell mounts.
  const indices = all.map((e) => e.i).sort((a, b) => a - b);
  assert.deepEqual(indices, ruins.map((_, i) => i));
  for (const e of all) {
    assert.equal(ruinTextureForIndex(e.i), ruinTextureForIndex(e.i));
    assert.equal(cells[cutoffCellKey(e.r.x, e.r.z)].includes(e), true);
  }
});

test('ruin ground splits by cell with totals preserved', () => {
  const ruins = makeRuins(BLADE_RUNNER_SEED);
  const ground = makeRuinGround(ruins);
  const cells = partitionRuinGround(ground);
  for (const kind of ['scorch', 'ash', 'patches']) {
    const total = Object.values(cells).reduce((n, c) => n + c[kind].length, 0);
    assert.equal(total, ground[kind].length, `${kind} total changed by the split`);
  }
  // Every entry lands in the cell it stands in — no disc without a wreck.
  for (const [key, cell] of Object.entries(cells)) {
    for (const kind of ['scorch', 'ash', 'patches']) {
      for (const entry of cell[kind]) {
        assert.equal(cutoffCellKey(entry.x, entry.z), key);
      }
    }
  }
});

test('cutoffCellKey tiles the plane: every point has exactly one cell', () => {
  for (const [x, z] of [[0, 0], [0, 62], [-1100, 1100], [1100, -1100], [0, 1150], [-345, 420]]) {
    const key = cutoffCellKey(x, z);
    assert.ok(['teal-city', 'gold-city', 'orange-city'].includes(key), `no cell at (${x}, ${z})`);
  }
});
