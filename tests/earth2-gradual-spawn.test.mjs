// tests/earth2-gradual-spawn.test.mjs
// EARTH 2 GRADUAL OBJECT SPAWN (Merlin, Dec 7, 2026 — "apply the
// same logic to objects so that they spawn gradually and respawn
// gradually in this grace area around the regionalized invisible
// borders"): staged objects reveal on a distance-ordered stagger,
// nearest first, inside the grace area — instead of all appearing
// at once when a region mounts. The stagger only gates `visible`
// (which the scene already toggles each staged tick), so it works
// with instancing: per-instance opacity fading is not feasible
// (a chunk's InstancedMeshes share the base's geometry +
// material). Users and their vehicles are EXEMPT — they are not
// staged objects (structural, not a flag), so the reveal gating
// never touches them. Dinos are NOT part of this round.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GRADUAL_SPAWN_BAND_M,
  GRADUAL_SPAWN_MAX_DELAY_TICKS,
  revealDelayTicks,
  regionsAt,
  regionKeyForChunkBounds,
  regionKeyForChunkKey,
  regionsLeaving,
} from '../lib/earth2/regions.js';
import {
  chunkKeyFor,
  chunkBoundsFor,
  chunkNearBounds,
  chunkDistanceToBounds,
} from '../lib/earth2/instancing.js';
import {
  stagedPlacements,
  STAGED_SOURCE_OVERRIDES,
  placementXZ,
} from '../lib/earth2/staged-objects.js';

describe('revealDelayTicks — the bands', () => {
  it('is 50 m bands, capped at 2 ticks', () => {
    assert.equal(GRADUAL_SPAWN_BAND_M, 50);
    assert.equal(GRADUAL_SPAWN_MAX_DELAY_TICKS, 2);
  });
  it('0-50 m reveals immediately, 50-100 m one tick, 100-150 m two ticks', () => {
    assert.equal(revealDelayTicks(0), 0);
    assert.equal(revealDelayTicks(1), 0);
    assert.equal(revealDelayTicks(49), 0);
    assert.equal(revealDelayTicks(50), 1);
    assert.equal(revealDelayTicks(99), 1);
    assert.equal(revealDelayTicks(100), 2);
    assert.equal(revealDelayTicks(149), 2);
    assert.equal(revealDelayTicks(150), 2);
  });
  it('caps at 2 ticks no matter how far', () => {
    assert.equal(revealDelayTicks(500), 2);
    assert.equal(revealDelayTicks(10000), 2);
  });
  it('non-finite / negative distances reveal immediately', () => {
    assert.equal(revealDelayTicks(NaN), 0);
    assert.equal(revealDelayTicks(Infinity), 0);
    assert.equal(revealDelayTicks(-10), 0);
    assert.equal(revealDelayTicks(undefined), 0);
  });
});

describe('chunkDistanceToBounds', () => {
  const b = { minX: 0, maxX: 140, minZ: 0, maxZ: 140 };
  it('is 0 inside the chunk and on its border', () => {
    assert.equal(chunkDistanceToBounds(b, 70, 70), 0);
    assert.equal(chunkDistanceToBounds(b, 0, 70), 0);
    assert.equal(chunkDistanceToBounds(b, 140, 140), 0);
  });
  it('is the distance to the nearest point outside it', () => {
    assert.equal(chunkDistanceToBounds(b, 190, 70), 50);
    assert.equal(chunkDistanceToBounds(b, 70, -30), 30);
    assert.equal(chunkDistanceToBounds(b, 190, 190), Math.hypot(50, 50));
  });
  it('agrees with chunkNearBounds at the 150 m line', () => {
    assert.equal(chunkNearBounds(b, 190, 70, 150), chunkDistanceToBounds(b, 190, 70) < 150);
    assert.equal(chunkNearBounds(b, 70, -30, 150), chunkDistanceToBounds(b, 70, -30) < 150);
    assert.equal(chunkNearBounds(b, 400, 70, 150), chunkDistanceToBounds(b, 400, 70) < 150);
  });
});

describe('reveal ordering — nearest first, bounded', () => {
  // A synthetic set of chunks at increasing distances from the
  // walker, all built on the same tick: the reveal ticks must be
  // non-decreasing with distance (nearest first), and no chunk
  // waits more than 2 ticks.
  it('nearer chunks reveal on earlier or equal ticks', () => {
    const tick = 10;
    const dists = [0, 10, 49, 50, 75, 99, 100, 120, 149, 150, 300];
    const reveals = dists.map((d) => tick + revealDelayTicks(d));
    for (let i = 1; i < reveals.length; i++) {
      assert.ok(reveals[i] >= reveals[i - 1],
        `distance ${dists[i]} reveals at ${reveals[i]} before distance ${dists[i - 1]} at ${reveals[i - 1]}`);
    }
    assert.ok(Math.max(...reveals) - tick <= GRADUAL_SPAWN_MAX_DELAY_TICKS,
      `max delay exceeds ${GRADUAL_SPAWN_MAX_DELAY_TICKS} ticks`);
  });
  it('the same distance always gets the same delay (deterministic)', () => {
    for (const d of [0, 25, 50, 75, 100, 125, 150, 1000]) {
      assert.equal(revealDelayTicks(d), revealDelayTicks(d));
    }
  });
});

describe('respawn re-staggers', () => {
  // The scene resets revealTick to null on eviction. A chunk that
  // was revealed, evicted, and rebuilt must get a FRESH delay from
  // its current distance — not an instant reveal just because it
  // was revealed before.
  it('a rebuilt chunk gets a fresh delay from its current distance', () => {
    const tick = 20;
    // First life: built at 120 m, revealed at tick 22.
    let revealTick = tick + revealDelayTicks(120);
    assert.equal(revealTick, 22);
    // Eviction resets it (the scene sets revealTick = null).
    revealTick = null;
    // Second life: rebuilt at 140 m (walker farther now) — the
    // fresh delay is still 2 ticks, not 0.
    const tick2 = 40;
    revealTick = tick2 + revealDelayTicks(140);
    assert.equal(revealTick, 42);
    // And rebuilt close (10 m) it reveals immediately — the delay
    // follows the CURRENT distance, not the old one.
    revealTick = tick2 + revealDelayTicks(10);
    assert.equal(revealTick, 40);
  });
});

describe('users and vehicles are exempt (structural)', () => {
  it('stagedPlacements() holds only dressing — no vehicle, no user', () => {
    const placements = stagedPlacements();
    assert.equal(placements.length, 1884);
    const dressing = new Set(['vegetation', 'building', 'prop', 'landmark', 'terrain', 'aether']);
    for (const p of placements) {
      // Every staged placement is a GLB dressing asset on a free
      // parcel (or a coral reef in water) — never a vehicle, never
      // a user. Vehicles are vehicleStreamUnits (streaming.js);
      // users are separate. So the reveal gating, which only
      // touches staged chunk / clone records, cannot fade or delay
      // a user or a vehicle.
      assert.ok(dressing.has(p.category), `${p.key} has a non-dressing category ${p.category}`);
      assert.ok(!/vehicle|user|walker/i.test(p.assetId || ''), `${p.key} is a vehicle/user asset`);
      assert.ok(!/vehicle|user|walker/i.test(p.category || ''), `${p.key} has a vehicle/user category`);
    }
    // The HTTP subset (the GLB chunks the regionalization evicts)
    // all carry an http GLB source.
    const http = placements.filter((p) => p.sourceFile && p.sourceFile.startsWith('http'));
    assert.equal(http.length, 1793);
  });
  it('the reveal helpers take only distances and bounds — they cannot name a vehicle or a user', () => {
    // revealDelayTicks takes a number; chunkDistanceToBounds takes
    // a chunk bounds rect and a point. Neither accepts a vehicle,
    // a user, or any scene object — the stagger is a pure function
    // of staged chunk geometry.
    assert.equal(typeof revealDelayTicks(0), 'number');
    assert.equal(typeof chunkDistanceToBounds({ minX: 0, maxX: 140, minZ: 0, maxZ: 140 }, 0, 0), 'number');
  });
});

// --- walk simulation over the REAL staged data --------------------------
// Drive the PURE reveal decisions the scene runs, over the real
// staged chunk table, walking across the x=0 border through the
// grace area and back. The scene's per-tick rule, simulated exactly:
//   - a chunk's meshes exist once the walker has come within 150 m
//     of its bounds (the proximity build), and are disposed when
//     its region leaves the mounted set (revealTick reset);
//   - on build, revealTick = tick + revealDelayTicks(distance to
//     the chunk's bounds); visible only when near AND
//     tick >= revealTick;
//   - the control runs the same walk with the stagger forced to 0
//     (the old all-at-once behaviour).
// The gradual check: the stagger must spread the batch pop — the
// max chunks revealing on any single tick is strictly smaller with
// the stagger than without — while every near chunk still reveals
// (none stuck hidden) and the reveal completes.

function buildChunkTable() {
  const byKey = new Map();
  for (const p of stagedPlacements().filter((q) => q.sourceFile && q.sourceFile.startsWith('http'))) {
    const { x, z } = placementXZ(p);
    const url = STAGED_SOURCE_OVERRIDES[p.assetId] || p.sourceFile;
    const key = `${url}|${chunkKeyFor(x, z)}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        url,
        bounds: chunkBoundsFor(chunkKeyFor(x, z)),
        region: regionKeyForChunkKey(chunkKeyFor(x, z)),
        built: false, revealTick: null, visible: false,
      });
    }
  }
  return [...byKey.values()];
}

function simulate(stops, stagger) {
  const chunks = buildChunkTable();
  let mounted = new Set();
  let tick = 0;
  const revealsPerTick = [];
  const trace = [];
  for (const [x, z] of stops) {
    tick += 1;
    const rs = regionsAt(x, z);
    const next = new Set(rs.mounted);
    // Region evaluation first (the scene's order): regions that
    // left the mounted set lose their meshes and their reveal
    // state, so re-entry re-staggers.
    for (const key of regionsLeaving(mounted, next)) {
      for (const c of chunks) {
        if (c.region === key) { c.built = false; c.revealTick = null; c.visible = false; }
      }
    }
    mounted = next;
    // Build + reveal: chunks within 150 m build; visible only
    // once near AND past their reveal tick.
    let revealedThisTick = 0;
    for (const c of chunks) {
      const near = chunkNearBounds(c.bounds, x, z, 150);
      if (!c.built) {
        if (!near) continue;
        c.built = true;
        const d = chunkDistanceToBounds(c.bounds, x, z);
        c.revealTick = tick + (stagger ? revealDelayTicks(d) : 0);
      }
      const wasVisible = c.visible;
      c.visible = near && tick >= (c.revealTick ?? 0);
      if (c.visible && !wasVisible) {
        revealedThisTick += 1;
        // Record the tick and the reveal tick it satisfied, so the
        // test can assert no chunk ever jumped its queue.
        if (c.firstVisibleTick == null) {
          c.firstVisibleTick = tick;
          c.revealTickAtReveal = c.revealTick;
        }
      }
    }
    revealsPerTick.push(revealedThisTick);
    trace.push({
      tick, at: [x, z], active: rs.active,
      revealedThisTick,
      visible: chunks.filter((c) => c.visible).length,
      built: chunks.filter((c) => c.built).length,
    });
  }
  return { chunks, revealsPerTick, trace };
}

function walkStops(fromX, toX, z, stepM) {
  const stops = [];
  const dir = Math.sign(toX - fromX);
  for (let x = fromX; dir > 0 ? x <= toX : x >= toX; x += dir * stepM) stops.push([x, z]);
  if (stops[stops.length - 1][0] !== toX) stops.push([toX, z]);
  return stops;
}

describe('walk simulation — the stagger spreads the pop (real staged data)', () => {
  // Walk NW -> NE across the x=0 border (z = -350, through the
  // grace band) and back, at walk speed (6 m/s, 1 tick/s = 6 m
  // per tick), then the same at travel speed (26 m/s).
  const out = walkStops(-350, 350, -350, 6);
  const back = walkStops(350, -350, -350, 6);
  const stops = [...out, ...back.slice(1)];

  it('the stagger strictly reduces the worst single-tick batch pop', () => {
    const withStagger = simulate(stops, true);
    const without = simulate(stops, false);
    const maxWith = Math.max(...withStagger.revealsPerTick);
    const maxWithout = Math.max(...without.revealsPerTick);
    assert.ok(maxWithout > 1, `control never batched (max ${maxWithout}) — the check is vacuous`);
    assert.ok(maxWith < maxWithout,
      `stagger did not spread the pop: max per-tick with ${maxWith} vs without ${maxWithout}`);
  });

  it('no chunk is ever visible before its reveal tick', () => {
    const { chunks } = simulate(stops, true);
    const revealed = chunks.filter((c) => c.firstVisibleTick != null);
    assert.ok(revealed.length > 0, 'nothing ever revealed');
    for (const c of revealed) {
      assert.ok(c.firstVisibleTick >= c.revealTickAtReveal,
        `chunk ${c.url} visible at tick ${c.firstVisibleTick} before its reveal tick ${c.revealTickAtReveal}`);
    }
  });

  it('every near chunk eventually reveals — none stuck hidden', () => {
    // The walker is still moving at the end of the walk, so new
    // chunks keep coming within 150 m and revealing — the reveal
    // only "completes" once the walker STOPS. Append 5 stationary
    // ticks at the final position and assert the settle is clean.
    const settled = [...stops, ...Array(5).fill([-350, -350])];
    const { chunks, trace } = simulate(settled, true);
    const end = trace[trace.length - 1];
    const [ex, ez] = end.at;
    // At the final stop (back home in NW), every chunk within
    // 150 m of the walker must be visible.
    const nearNow = chunks.filter((c) => chunkNearBounds(c.bounds, ex, ez, 150));
    assert.ok(nearNow.length > 0, 'no chunk near the final stop');
    assert.ok(nearNow.every((c) => c.visible),
      `${nearNow.filter((c) => !c.visible).length} near chunks never revealed`);
    // And the reveal completes once the walker stops: the 5
    // stationary settle ticks reveal nothing new.
    const tail = trace.slice(-5).map((t) => t.revealedThisTick);
    assert.ok(tail.every((n) => n === 0), `still revealing after the walker stopped: ${tail}`);
  });

  it('the respawn on the way back re-staggers (not an instant re-appear)', () => {
    const { revealsPerTick } = simulate(stops, true);
    // The return leg re-enters NW after SW/SE were evicted; its
    // chunks rebuild and reveal with a fresh stagger — so the
    // return leg must also spread its reveals (no single tick
    // re-reveals the whole region at once).
    const half = Math.floor(revealsPerTick.length / 2);
    const returnLeg = revealsPerTick.slice(half);
    const maxReturn = Math.max(...returnLeg);
    const totalReturn = returnLeg.reduce((a, b) => a + b, 0);
    assert.ok(totalReturn > 0, 'the return leg revealed nothing');
    assert.ok(maxReturn < totalReturn,
      `return leg re-appeared all at once (${maxReturn} of ${totalReturn} on one tick)`);
  });

  it('at travel speed (26 m/s) the stagger still spreads the pop', () => {
    const fast = [...walkStops(-350, 350, -350, 26), ...walkStops(350, -350, -350, 26).slice(1)];
    const withStagger = simulate(fast, true);
    const without = simulate(fast, false);
    const maxWith = Math.max(...withStagger.revealsPerTick);
    const maxWithout = Math.max(...without.revealsPerTick);
    assert.ok(maxWithout > 1, `travel control never batched (max ${maxWithout})`);
    assert.ok(maxWith < maxWithout,
      `travel stagger did not spread the pop: max per-tick with ${maxWith} vs without ${maxWithout}`);
  });
});
