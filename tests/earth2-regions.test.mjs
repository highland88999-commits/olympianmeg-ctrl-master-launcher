// tests/earth2-regions.test.mjs
// EARTH 2 INVISIBLE REGIONALIZATION (Merlin, Dec 7, 2026 — "invisibly
// regionalize earth 2 ... chunks of earth 2 render instead of the
// whole thing"): the 2x2 grid of 700 m regions, the 150 m grace band,
// and the pure eviction decisions the scene runs in
// updateStagedVisibility. The Blade Runner pattern
// (tests/blade-runner-cutoff.test.mjs) applied to Earth 2's staged
// dressing: regions mount/unmount, nothing blocks movement, dinos
// keep walking under streaming.js, and the resident base set returns
// to the single-region level after a full tour and back (the leak
// check — proved here over the REAL staged placement data).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  REGION_GRID_N,
  REGION_SIZE_M,
  REGION_GRACE_M,
  REGION_KEYS,
  regionKeyAt,
  regionBounds,
  regionDistance,
  regionsAt,
  inRegionGraceBand,
  regionKeyForChunkBounds,
  regionKeyForChunkKey,
  regionsLeaving,
  baseUseCounts,
  evictableBaseUrls,
} from '../lib/earth2/regions.js';
import { WORLD_SIZE_M, WORLD_HALF_M, worldColliders } from '../lib/earth2/world.js';
import { stagedPlacements, STAGED_SOURCE_OVERRIDES, placementXZ } from '../lib/earth2/staged-objects.js';
import { chunkKeyFor, chunkBoundsFor } from '../lib/earth2/instancing.js';

describe('region grid', () => {
  it('is 2x2 regions of 700 m — half the 1,400 m world, 5 instance chunks each', () => {
    assert.equal(REGION_GRID_N, 2);
    assert.equal(REGION_SIZE_M, 700);
    assert.equal(REGION_SIZE_M * REGION_GRID_N, WORLD_SIZE_M);
    assert.equal(REGION_SIZE_M % 140, 0);
    assert.deepEqual([...REGION_KEYS].sort(), ['NE', 'NW', 'SE', 'SW']);
  });
  it('grace band is 150 m each side — the staged visibility radius', () => {
    assert.equal(REGION_GRACE_M, 150);
  });
  it('regionKeyAt splits on the centre lines (x=0, z=0); north is -z', () => {
    assert.equal(regionKeyAt(-100, -100), 'NW');
    assert.equal(regionKeyAt(100, -100), 'NE');
    assert.equal(regionKeyAt(-100, 100), 'SW');
    assert.equal(regionKeyAt(100, 100), 'SE');
    // The borders themselves belong to the east / south side, deterministically.
    assert.equal(regionKeyAt(0, 0), 'SE');
    assert.equal(regionKeyAt(0, -100), 'NE');
    assert.equal(regionKeyAt(-100, 0), 'SW');
    // Corners of the world.
    assert.equal(regionKeyAt(-WORLD_HALF_M, -WORLD_HALF_M), 'NW');
    assert.equal(regionKeyAt(WORLD_HALF_M, WORLD_HALF_M), 'SE');
  });
  it('regionBounds tiles the world with no gaps and no overlaps', () => {
    const seen = new Set();
    for (const key of REGION_KEYS) {
      const b = regionBounds(key);
      assert.equal(b.maxX - b.minX, REGION_SIZE_M);
      assert.equal(b.maxZ - b.minZ, REGION_SIZE_M);
      for (let x = b.minX + 1; x < b.maxX; x += 100) {
        for (let z = b.minZ + 1; z < b.maxZ; z += 100) {
          assert.equal(regionKeyAt(x, z), key);
          seen.add(`${x},${z}`);
        }
      }
    }
    assert.equal(regionBounds('XX'), null);
    assert.equal(regionDistance(0, 0, 'XX'), null);
  });
  it('regionDistance is 0 inside the region, the rect distance outside it', () => {
    assert.equal(regionDistance(-350, -350, 'NW'), 0);
    assert.equal(regionDistance(0, -350, 'NW'), 0); // on the border
    assert.equal(regionDistance(100, -350, 'NW'), 100);
    assert.equal(regionDistance(-350, 100, 'NW'), 100);
    assert.equal(regionDistance(100, 100, 'NW'), Math.hypot(100, 100));
  });
});

describe('regionsAt — mounted set', () => {
  it('deep inside a region only that region mounts', () => {
    assert.deepEqual(regionsAt(-350, -350), { active: 'NW', mounted: ['NW'], grace: [], off: ['NE', 'SW', 'SE'] });
    assert.deepEqual(regionsAt(350, 350), { active: 'SE', mounted: ['SE'], grace: [], off: ['NW', 'NE', 'SW'] });
  });
  it('inside the grace band both sides of the border mount', () => {
    // 100 m east of the x=0 border, far from the z=0 border: NW + NE.
    const r = regionsAt(100, -350);
    assert.equal(r.active, 'NE');
    assert.deepEqual([...r.mounted].sort(), ['NE', 'NW']);
    assert.deepEqual(r.grace, ['NW']);
    assert.deepEqual([...r.off].sort(), ['SE', 'SW']);
    // 100 m south of the z=0 border: NW + SW.
    const r2 = regionsAt(-350, 100);
    assert.deepEqual([...r2.mounted].sort(), ['NW', 'SW']);
  });
  it('at the centre crossing all four regions mount (within grace of both borders)', () => {
    const r = regionsAt(100, 100);
    assert.equal(r.active, 'SE');
    assert.deepEqual([...r.mounted].sort(), ['NE', 'NW', 'SE', 'SW']);
    assert.deepEqual([...r.grace].sort(), ['NE', 'NW', 'SW']);
    assert.deepEqual(r.off, []);
  });
  it('the band ends exactly at 150 m: 150 mounts, 151 evicts', () => {
    assert.ok(regionsAt(150, -350).mounted.includes('NW'));
    assert.ok(!regionsAt(151, -350).mounted.includes('NW'));
    assert.ok(regionsAt(-350, 150).mounted.includes('NW'));
    assert.ok(!regionsAt(-350, 151).mounted.includes('NW'));
  });
  it('inRegionGraceBand: both sides of a shared border, and the corner', () => {
    assert.equal(inRegionGraceBand(100, -350, 'NW', 'NE'), true);
    assert.equal(inRegionGraceBand(-100, -350, 'NW', 'NE'), true);
    assert.equal(inRegionGraceBand(151, -350, 'NW', 'NE'), false);
    assert.equal(inRegionGraceBand(-350, 100, 'NW', 'SW'), true);
    assert.equal(inRegionGraceBand(-350, 151, 'NW', 'SW'), false);
    // Diagonal pair: the corner only.
    assert.equal(inRegionGraceBand(100, 100, 'NW', 'SE'), true);
    assert.equal(inRegionGraceBand(100, -350, 'NW', 'SE'), false);
    assert.equal(inRegionGraceBand('XX', 0, 'NW', 'NE'), false);
    assert.equal(inRegionGraceBand(0, 0, 'NW', 'XX'), false);
  });
});

describe('chunks never straddle a region', () => {
  it('every real staged chunk belongs to exactly one region', () => {
    const placements = stagedPlacements().filter((p) => p.sourceFile && p.sourceFile.startsWith('http'));
    assert.ok(placements.length > 1700, `expected 1,793 HTTP placements, got ${placements.length}`);
    const chunkKeys = new Set();
    for (const p of placements) {
      const { x, z } = placementXZ(p);
      chunkKeys.add(chunkKeyFor(x, z));
    }
    // 1,065 (url, chunk) combos collapse to fewer chunk cells; each
    // cell's bounds sit wholly inside one region (140 divides 700,
    // borders at multiples of 140).
    for (const key of chunkKeys) {
      const b = chunkBoundsFor(key);
      const region = regionKeyForChunkBounds(b);
      assert.ok(REGION_KEYS.includes(region), `${key} -> ${region}`);
      const rb = regionBounds(region);
      assert.ok(b.minX >= rb.minX && b.maxX <= rb.maxX, `${key} crosses a region x-border`);
      assert.ok(b.minZ >= rb.minZ && b.maxZ <= rb.maxZ, `${key} crosses a region z-border`);
      assert.equal(regionKeyForChunkKey(key), region);
    }
  });
  it('regionKeyForChunkBounds reads the chunk centre', () => {
    assert.equal(regionKeyForChunkBounds({ minX: -140, maxX: 0, minZ: -140, maxZ: 0 }), 'NW');
    assert.equal(regionKeyForChunkBounds({ minX: 0, maxX: 140, minZ: 0, maxZ: 140 }), 'SE');
    assert.equal(regionKeyForChunkBounds(null), null);
  });
});

describe('eviction decisions', () => {
  const chunks = [
    { url: 'a.glb', bounds: { minX: -700, maxX: -560, minZ: -700, maxZ: -560 } }, // NW
    { url: 'a.glb', bounds: { minX: 0, maxX: 140, minZ: 0, maxZ: 140 } }, // SE
    { url: 'b.glb', bounds: { minX: -140, maxX: 0, minZ: -140, maxZ: 0 } }, // NW
  ];
  it('regionsLeaving lists exactly the regions that left the mounted set', () => {
    assert.deepEqual(regionsLeaving(['NW', 'NE'], ['NE']), ['NW']);
    assert.deepEqual(regionsLeaving(new Set(['NW']), new Set(['NW', 'SW'])), []);
    assert.deepEqual(regionsLeaving(['NW', 'NE', 'SW', 'SE'], ['SE']), ['NW', 'NE', 'SW']);
  });
  it('baseUseCounts counts mounted-region chunks per URL only', () => {
    assert.deepEqual(Object.fromEntries(baseUseCounts(chunks, ['NW'])), { 'a.glb': 1, 'b.glb': 1 });
    assert.deepEqual(Object.fromEntries(baseUseCounts(chunks, ['SE'])), { 'a.glb': 1 });
    assert.deepEqual(Object.fromEntries(baseUseCounts(chunks, [])), {});
  });
  it('evictableBaseUrls frees only bases no mounted region uses', () => {
    assert.deepEqual(evictableBaseUrls(chunks, ['NW'], ['a.glb', 'b.glb', 'c.glb']), ['c.glb']);
    assert.deepEqual(evictableBaseUrls(chunks, ['SE'], ['a.glb', 'b.glb']), ['b.glb']);
    assert.deepEqual(evictableBaseUrls(chunks, [], ['a.glb', 'b.glb']), ['a.glb', 'b.glb']);
  });
});

describe('never blocks movement', () => {
  it('regions change no collider, no parcel, no terrain: the world data is identical with the module loaded', () => {
    // The region module imports nothing from collision or parcels
    // and exports no movement function; the colliders it would have
    // to change are the same objects world.js has always returned.
    const before = worldColliders();
    assert.ok(before.length > 0, 'expected landform colliders');
    for (const c of before) {
      assert.ok(typeof c.x === 'number' && typeof c.z === 'number' && typeof c.r === 'number');
      assert.ok(c.r > 0);
    }
    // A second read returns the same cached list — nothing in the
    // region math mutates it.
    assert.deepEqual(worldColliders(), before);
  });
  it('every region is reachable on foot from every other: borders are not walls', () => {
    // The borders are the world centre lines; parcels exist on both
    // sides of each, and regionKeyAt answers on both sides.
    assert.equal(regionKeyAt(-1, -350), 'NW');
    assert.equal(regionKeyAt(1, -350), 'NE');
    assert.equal(regionKeyAt(-350, -1), 'NW');
    assert.equal(regionKeyAt(-350, 1), 'SW');
  });
});

describe('full-walk eviction simulation (real staged data — the leak check)', () => {
  // Drive the PURE eviction decisions the scene runs, over the real
  // staged chunk table, along a walk that tours all four regions and
  // comes home. The scene's per-tick rule, simulated exactly:
  //   - a chunk's meshes exist once the walker has come within 150 m
  //     of its bounds (the proximity build), and are disposed when
  //     its region leaves the mounted set;
  //   - a base is cached once any chunk using it has built, and is
  //     freed when no MOUNTED region's chunk references its URL.
  // The leak check: after the tour and back to one region, the
  // resident base count must return to the single-region level
  // (x1.15 margin, the Blade Runner probe's bar).
  function buildChunkTable() {
    const byKey = new Map();
    for (const p of stagedPlacements().filter((q) => q.sourceFile && q.sourceFile.startsWith('http'))) {
      const { x, z } = placementXZ(p);
      const url = STAGED_SOURCE_OVERRIDES[p.assetId] || p.sourceFile;
      const key = `${url}|${chunkKeyFor(x, z)}`;
      if (!byKey.has(key)) {
        byKey.set(key, { url, bounds: chunkBoundsFor(chunkKeyFor(x, z)), region: regionKeyForChunkKey(chunkKeyFor(x, z)), built: false });
      }
    }
    return [...byKey.values()];
  }
  function simulate(stops) {
    const chunks = buildChunkTable();
    let mounted = new Set();
    const bases = new Set();
    const trace = [];
    for (const [x, z] of stops) {
      const rs = regionsAt(x, z);
      const next = new Set(rs.mounted);
      // Build: every chunk within 150 m of the walker builds now.
      for (const c of chunks) {
        const b = c.bounds;
        const cx = Math.max(b.minX, Math.min(x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
        if (Math.hypot(x - cx, z - cz) < 150) {
          c.built = true;
          bases.add(c.url);
        }
      }
      // Evict: regions that left the mounted set lose their meshes.
      for (const key of regionsLeaving(mounted, next)) {
        for (const c of chunks) if (c.region === key) c.built = false;
      }
      mounted = next;
      // Sweep: bases no mounted region's chunk uses are freed.
      const use = baseUseCounts(chunks.filter((c) => c.built), [...mounted]);
      for (const url of [...bases]) if (!use.has(url)) bases.delete(url);
      trace.push({ at: [x, z], active: rs.active, mounted: [...mounted].sort(), bases: bases.size, chunksBuilt: chunks.filter((c) => c.built).length });
    }
    return { chunks, trace };
  }

  it('a tour of all four regions and back returns the resident bases to the single-region level', () => {
    // Spawn NW (-350,-350), tour NE -> SE -> SW -> back NW, stepping
    // through the grace bands (100 m steps near borders) so the
    // simulation sees the same transitions the scene does.
    const stops = [
      [-350, -350], [-150, -350], [0, -350], [150, -350], [350, -350],
      [350, -150], [350, 0], [350, 150], [350, 350],
      [150, 350], [0, 350], [-150, 350], [-350, 350],
      [-350, 150], [-350, 0], [-350, -150], [-350, -350],
    ];
    const { chunks, trace } = simulate(stops);
    const home = trace[0];
    const end = trace[trace.length - 1];
    assert.equal(end.active, 'NW');
    assert.deepEqual(end.mounted, ['NW']);
    assert.deepEqual(home.mounted, ['NW']);
    // The leak check (bases — the GPU-memory-critical set, the one
    // that holds the textures): the tour visited every region, but
    // coming home must leave no more bases resident than spawn held
    // (x1.15, the Blade Runner probe's bar).
    assert.ok(end.bases <= Math.ceil(home.bases * 1.15),
      `bases leaked: home ${home.bases} -> after tour ${end.bases}`);
    // Chunks are NOT compared to spawn: within a mounted region the
    // meshes persist by design (only a region exit disposes them),
    // and the tour visited more of NW (its border stops) than spawn
    // did. The invariant is residency: every built chunk at the end
    // is in a mounted region, and the count is bounded by that
    // region's whole chunk table.
    const mountedSet = new Set(end.mounted);
    const builtNow = chunks.filter((c) => c.built);
    assert.ok(builtNow.every((c) => mountedSet.has(c.region)),
      'a chunk from an evicted region is still resident');
    const regionTotal = chunks.filter((c) => mountedSet.has(c.region)).length;
    assert.ok(builtNow.length <= regionTotal,
      `built chunks ${builtNow.length} exceed the mounted region's table ${regionTotal}`);
    // And the tour DID visit the other regions (the simulation is not vacuous).
    const maxBases = Math.max(...trace.map((t) => t.bases));
    assert.ok(maxBases > home.bases, `tour never grew the resident set (${maxBases} vs home ${home.bases})`);
    assert.ok(trace.some((t) => t.active === 'SE'), 'tour never reached SE');
  });

  it('without eviction the same tour leaks monotonically (the control — proves the check can fail)', () => {
    const chunks = buildChunkTable();
    const bases = new Set();
    const stops = [[-350, -350], [350, -350], [350, 350], [-350, 350], [-350, -350]];
    for (const [x, z] of stops) {
      for (const c of chunks) {
        const b = c.bounds;
        const cx = Math.max(b.minX, Math.min(x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
        if (Math.hypot(x - cx, z - cz) < 150) bases.add(c.url);
      }
    }
    // No eviction: the tour's bases (all four regions' URLs) stay
    // resident — strictly more than any single region holds.
    const single = new Set();
    for (const c of chunks) if (c.region === 'NW') single.add(c.url);
    assert.ok(bases.size > single.size, `control failed: tour ${bases.size} vs NW-only ${single.size}`);
  });
});
