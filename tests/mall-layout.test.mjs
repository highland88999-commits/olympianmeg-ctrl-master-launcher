// Tests for lib/mall/layout.js — the 3D Hermes mall's layout law.
//
// Verifies the seat law (nearest-first, both directions, invertible),
// the listing → slot assignment (real listings first, placeholders
// after), the streaming window (bounded, centre-first), the doorway
// contract (trigger reachable, frontage solid except the doorway),
// the interior cell (far off-axis, entry clear of the return arch),
// and the floor streamer (contiguous coverage of the window).
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MALL_MAGENTA,
  CONCOURSE_HALF_W_M,
  STORE_FRONT_X_M,
  STORE_DEPTH_M,
  STORE_FRONT_W_M,
  DOOR_W_M,
  SLOT_SPACING_M,
  SPAWN_CLEAR_M,
  WINDOW_M,
  PORTAL_TRIGGER_R_M,
  PORTAL_COOLDOWN_S,
  INTERIOR_CELL,
  INTERIOR_HALF_D_M,
  PLACEHOLDER_NAME,
  MALL_SPAWN,
  FLOOR_SEG_M,
  MALL_WALL_TEXTURE_COUNT,
  slotSeat,
  slotIndex,
  slotsInWindow,
  assignListings,
  accentForSlot,
  signTextFor,
  isClaimed,
  storefrontAt,
  storefrontTextureIndex,
  infillTextureIndex,
  infillSeat,
  infillsInWindow,
  infillSetDiff,
  doorwayFor,
  storefrontColliders,
  infillColliders,
  returnPoseFor,
  interiorEntryPose,
  interiorReturnArch,
  interiorPortal,
  portalUrlFor,
  hasPortal,
  portalFireState,
  floorSegmentsInWindow,
  slotSetDiff,
} from '../lib/mall/layout.js';

const LISTINGS = [
  { id: 1, name: 'Alpha Goods', url: 'https://alpha.example', root_domain: 'alpha.example', category: 'home_goods' },
  { id: 2, name: 'Beta Toys', url: 'https://beta.example', root_domain: 'beta.example', category: 'kids' },
  { id: 3, name: 'Gamma Gear', url: 'https://gamma.example', root_domain: 'gamma.example', category: 'hardware' },
];

test('slotSeat: nearest-first from the spawn, ahead pair then behind pair, right before left', () => {
  assert.deepEqual(
    [slotSeat(0), slotSeat(1), slotSeat(2), slotSeat(3)].map((s) => [s.z, s.x]),
    [[-SPAWN_CLEAR_M, STORE_FRONT_X_M], [-SPAWN_CLEAR_M, -STORE_FRONT_X_M],
     [SPAWN_CLEAR_M, STORE_FRONT_X_M], [SPAWN_CLEAR_M, -STORE_FRONT_X_M]],
  );
  // Next row out, same order.
  assert.equal(slotSeat(4).z, -(SPAWN_CLEAR_M + SLOT_SPACING_M));
  assert.equal(slotSeat(4).x, STORE_FRONT_X_M);
  assert.equal(slotSeat(6).z, SPAWN_CLEAR_M + SLOT_SPACING_M);
});

test('slotSeat / slotIndex invert each other', () => {
  for (let n = 0; n < 200; n++) {
    const s = slotSeat(n);
    assert.equal(slotIndex(s.k, s.dir, s.side), n, `slot ${n} does not round-trip`);
  }
});

test('assignListings: paid listings fill the nearest slots first, in server order', () => {
  const map = assignListings(LISTINGS);
  assert.equal(map.get(0).name, 'Alpha Goods');
  assert.equal(map.get(1).name, 'Beta Toys');
  assert.equal(map.get(2).name, 'Gamma Gear');
  assert.equal(map.has(3), false, 'slot 3 is a placeholder, not a listing');
});

test('storefrontAt: claimed slots carry the listing, the rest are placeholders', () => {
  const map = assignListings(LISTINGS);
  const claimed = storefrontAt(1, map);
  assert.equal(isClaimed(claimed), true);
  assert.equal(claimed.name, 'Beta Toys');
  assert.equal(claimed.placeholder, false);
  const open = storefrontAt(9, map);
  assert.equal(isClaimed(open), false);
  assert.equal(open.listing, null);
  assert.equal(open.name, PLACEHOLDER_NAME);
  assert.equal(open.placeholder, true);
});

test('signTextFor: listing names cap at the 40-char Hermes limit', () => {
  const long = { listing: { name: 'A'.repeat(60) } };
  assert.equal(signTextFor(long).length, 40);
  assert.equal(signTextFor({ listing: null }), PLACEHOLDER_NAME);
  assert.equal(signTextFor({ listing: { name: '   ' } }), PLACEHOLDER_NAME);
});

test('accentForSlot: deterministic per slot, never the magenta frame colour', () => {
  for (let n = 0; n < 50; n++) {
    const a = accentForSlot(n);
    assert.equal(accentForSlot(n), a, `slot ${n} accent moves between calls`);
    assert.notEqual(a.toLowerCase(), MALL_MAGENTA, `slot ${n} accent is the frame colour`);
  }
});

test('slotsInWindow: bounded, centre-first, and the walker row is always in it', () => {
  for (const z of [0, 10, -100, 500, -1234]) {
    const slots = slotsInWindow(z);
    // Window depth: the 364 m window holds at most 15 rows per
    // direction (364 / 26, +1) × 2 sides = 30 slots; fewer when
    // the walker is far out and one direction falls away.
    assert.ok(slots.length > 0 && slots.length <= 32, `z=${z}: ${slots.length} slots`);
    // Every seat inside the window.
    for (const s of slots) assert.ok(Math.abs(s.z - z) <= WINDOW_M, `z=${z}: slot ${s.n} at ${s.z} outside window`);
    // Centre-first: distances from the walker never decrease.
    for (let i = 1; i < slots.length; i++) {
      assert.ok(Math.abs(slots[i].z - z) >= Math.abs(slots[i - 1].z - z) - 1e-9, 'window is not centre-first');
    }
    // No duplicates.
    assert.equal(new Set(slots.map((s) => s.n)).size, slots.length);
  }
  // The walker's own row is live at the spawn.
  const atSpawn = slotsInWindow(MALL_SPAWN.z);
  assert.ok(atSpawn.some((s) => s.n === 0));
  assert.ok(atSpawn.some((s) => s.n === 1));
});

test('slotsInWindow moves with the walker: a far walk drops the spawn rows', () => {
  const far = slotsInWindow(-2000);
  assert.ok(!far.some((s) => s.n < 4), 'spawn rows still live 2000 m down the mall');
  assert.ok(far.some((s) => Math.abs(s.z - -2000) < SLOT_SPACING_M), 'no slot near the walker');
});

test('slotSetDiff: build/drop split for a window move', () => {
  const a = slotsInWindow(0);
  const b = slotsInWindow(-300);
  const { build, drop } = slotSetDiff(a, b);
  assert.ok(build.length > 0 && drop.length > 0);
  assert.ok(build.every((s) => !a.some((o) => o.n === s.n)));
  assert.ok(drop.every((s) => !b.some((o) => o.n === s.n)));
  assert.equal(new Set(build.map((s) => s.n)).size, build.length);
});

test('doorwayFor: the trigger mouth stands inside the concourse, on the storefront line', () => {
  const map = assignListings(LISTINGS);
  for (const n of [0, 1, 2, 5, 40]) {
    const sf = storefrontAt(n, map);
    const door = doorwayFor(sf);
    assert.equal(door.r, PORTAL_TRIGGER_R_M);
    assert.equal(door.z, sf.z);
    assert.equal(Math.abs(door.x), STORE_FRONT_X_M - 1.2);
    assert.equal(Math.sign(door.x), sf.side);
  }
});

test('storefrontColliders: the doorway mouth is reachable — outside every collider', () => {
  const map = assignListings(LISTINGS);
  for (const n of [0, 1, 2, 5, 40]) {
    const sf = storefrontAt(n, map);
    const door = doorwayFor(sf);
    // Doorway open: the mouth itself is outside every collider,
    // so the walker can stand in the trigger and enter.
    for (const c of storefrontColliders(sf, true)) {
      const d = Math.hypot(door.x - c.x, door.z - c.z);
      assert.ok(d > c.r, `slot ${n}: doorway mouth inside a collider (d=${d.toFixed(2)} r=${c.r})`);
    }
    // Doorway on cooldown: the blocker deliberately covers the
    // mouth — that is what holds the walker out until the
    // re-fire guard clears. The trigger zone still reaches past
    // the blocker (the walker crosses the 2.0 m trigger ring
    // 1.4 m before the blocker can push), so the doorway reads
    // as a door, not a wall, even on cooldown.
    const closed = storefrontColliders(sf, false);
    const blocker = closed[closed.length - 1];
    const dBlocker = Math.hypot(door.x - blocker.x, door.z - blocker.z);
    assert.ok(dBlocker < blocker.r, 'cooldown blocker does not cover the mouth');
    assert.ok(dBlocker + PORTAL_TRIGGER_R_M > blocker.r, 'trigger zone does not reach past the blocker');
  }
});

test('storefrontColliders: the flank circles meet exactly at the doorway edges — no sliver', () => {
  const sf = storefrontAt(0, assignListings(LISTINGS));
  const cols = storefrontColliders(sf, true);
  assert.equal(cols.length, 5, 'open doorway: 2 flanks + 2 side walls + back wall');
  // Along the frontage line (x = frontage), the flank circles'
  // covered z-runs meet the doorway edges exactly:
  // [z - W/2, z - DOOR/2] and [z + DOOR/2, z + W/2].
  const [a, b] = cols;
  assert.ok(Math.abs((a.z - a.r) - (sf.z - STORE_FRONT_W_M / 2)) < 1e-9, 'left flank starts at the frontage edge');
  assert.ok(Math.abs((a.z + a.r) - (sf.z - DOOR_W_M / 2)) < 1e-9, 'left flank ends at the doorway edge');
  assert.ok(Math.abs((b.z - b.r) - (sf.z + DOOR_W_M / 2)) < 1e-9, 'right flank starts at the doorway edge');
  assert.ok(Math.abs((b.z + b.r) - (sf.z + STORE_FRONT_W_M / 2)) < 1e-9, 'right flank ends at the frontage edge');
  // On cooldown the doorway gains its blocker, last in the list.
  const closed = storefrontColliders(sf, false);
  assert.equal(closed.length, 6);
  const blocker = closed[closed.length - 1];
  assert.equal(blocker.r, DOOR_W_M / 2);
  assert.equal(blocker.z, sf.z);
});

test('storefrontColliders: every wall line is covered — the building is solid', () => {
  // Sample every 0.5 m along each wall line; each sample must sit
  // inside at least one collider (the doorway gap is the only
  // opening in the frontage, and it is the trigger, not a wall).
  const inside = (x, z, cols) => cols.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r + 1e-9);
  for (const n of [0, 1, 3, 17]) {
    const sf = storefrontAt(n, assignListings(LISTINGS));
    const cols = storefrontColliders(sf, true);
    const fx = sf.side * 20; // frontage plane
    const bx = sf.side * 30; // back wall plane
    for (let dz = -9; dz <= 9; dz += 0.5) {
      if (Math.abs(dz) < DOOR_W_M / 2 - 0.01) continue; // the doorway gap
      assert.ok(inside(fx, sf.z + dz, cols), `slot ${n}: frontage gap at dz=${dz}`);
      assert.ok(inside(bx, sf.z + dz, cols), `slot ${n}: back wall gap at dz=${dz}`);
    }
    for (let dx = 0; dx <= 10; dx += 0.5) {
      assert.ok(inside(sf.side * (20 + dx), sf.z - 9, cols), `slot ${n}: side wall gap at dx=${dx} (z-9)`);
      assert.ok(inside(sf.side * (20 + dx), sf.z + 9, cols), `slot ${n}: side wall gap at dx=${dx} (z+9)`);
    }
  }
});

test('returnPoseFor: back in the concourse, facing the storefront', () => {
  for (const n of [0, 1, 2, 3, 17]) {
    const sf = storefrontAt(n, assignListings(LISTINGS));
    const pose = returnPoseFor(sf);
    // Inside the walkable concourse, clear of the doorway mouth.
    assert.ok(Math.abs(pose.x) <= CONCOURSE_HALF_W_M + 1, `slot ${n}: return pose outside the concourse approach`);
    assert.ok(Math.hypot(pose.x - doorwayFor(sf).x, pose.z - doorwayFor(sf).z) > PORTAL_TRIGGER_R_M,
      `slot ${n}: return pose inside its own trigger — instant re-entry`);
    // Facing the storefront: forward · (storefront - pose) ≈ |storefront - pose|.
    const fx = -Math.sin(pose.yaw);
    const fz = -Math.cos(pose.yaw);
    const dx = sf.x - pose.x;
    const dz = sf.z - pose.z;
    const dot = (fx * dx + fz * dz) / Math.hypot(dx, dz);
    assert.ok(dot > 0.99, `slot ${n}: return pose does not face the storefront (dot=${dot.toFixed(3)})`);
  }
});

test('interior cell: far off-axis, entry clear of the return arch', () => {
  assert.ok(Math.abs(INTERIOR_CELL.x) > 500, 'interior cell sits on the concourse');
  const entry = interiorEntryPose();
  const arch = interiorReturnArch();
  assert.ok(Math.hypot(entry.x - arch.x, entry.z - arch.z) > PORTAL_TRIGGER_R_M,
    'entry pose trips the return arch on arrival');
  // Entry faces the room (-Z), not the arch behind it.
  assert.equal(entry.yaw, 0);
  assert.ok(PORTAL_COOLDOWN_S >= 5, 're-fire guard is at least the sanctuary 5 s');
});

test('floorSegmentsInWindow: contiguous coverage of the whole window', () => {
  for (const z of [0, -100, 777, -5000]) {
    const segs = floorSegmentsInWindow(z);
    for (let i = 1; i < segs.length; i++) assert.equal(segs[i], segs[i - 1] + 1, 'floor segments are not contiguous');
    const lo = segs[0] * FLOOR_SEG_M;
    const hi = (segs[segs.length - 1] + 1) * FLOOR_SEG_M;
    assert.ok(lo <= z - WINDOW_M && hi >= z + WINDOW_M, `z=${z}: floor does not cover the window`);
  }
});

test('interiorPortal: centred on the back wall, reachable, clear of entry and the return arch', () => {
  const portal = interiorPortal();
  assert.equal(portal.x, INTERIOR_CELL.x, 'portal is not centred on the back wall');
  assert.equal(portal.z, INTERIOR_CELL.z - INTERIOR_HALF_D_M + 0.8, 'portal does not stand at the back wall');
  assert.equal(portal.r, PORTAL_TRIGGER_R_M, 'portal does not use the house trigger radius');
  // Reachable: the ring overlaps the walkable box (the walker is
  // bounded to z >= cell.z - HALF_D + 0.6); standing at the back
  // wall puts the walker 0.2 m from the ring's centre.
  const backWallZ = INTERIOR_CELL.z - INTERIOR_HALF_D_M + 0.6;
  assert.ok(Math.hypot(INTERIOR_CELL.x - portal.x, backWallZ - portal.z) < portal.r,
    'walker at the back wall never enters the portal ring');
  // Entry never trips it: the entry pose is 6.7 m up the room.
  const entry = interiorEntryPose();
  assert.ok(Math.hypot(entry.x - portal.x, entry.z - portal.z) > portal.r,
    'entry pose trips the portal on arrival');
  // Walking straight from the entry (facing -Z, x = cell.x) runs
  // into the ring: the trigger edge lies on that line.
  assert.equal(entry.x, portal.x, 'entry is not on the portal line');
  assert.ok(entry.z > portal.z, 'portal is not ahead of the entry');
  // The portal and the return arch never overlap (10.6 m apart).
  const arch = interiorReturnArch();
  assert.ok(Math.hypot(portal.x - arch.x, portal.z - arch.z) > portal.r + arch.r,
    'portal and return arch overlap');
});

test('portalUrlFor / hasPortal: the injected link, unchanged — and no portal without one', () => {
  const claimed = storefrontAt(0, assignListings(LISTINGS));
  assert.equal(portalUrlFor(claimed), 'https://alpha.example', 'portal URL is not the listing URL');
  assert.equal(hasPortal(claimed), true);
  // A claimed listing with no URL gets no portal.
  assert.equal(portalUrlFor({ placeholder: false, listing: { name: 'No Link' } }), null);
  assert.equal(hasPortal({ placeholder: false, listing: { name: 'No Link' } }), false);
  assert.equal(portalUrlFor({ placeholder: false, listing: { name: 'Blank', url: '   ' } }), null);
  // Placeholders never get a portal, whatever they carry.
  const open = storefrontAt(9, assignListings(LISTINGS));
  assert.equal(portalUrlFor(open), null);
  assert.equal(hasPortal(open), false);
  assert.equal(portalUrlFor({ placeholder: true, listing: { url: 'https://x.example' } }), null);
  assert.equal(portalUrlFor(null), null);
  assert.equal(hasPortal(null), false);
});

test('portalFireState: one tab per visit — fire once, no re-fire while standing, re-arm on exit', () => {
  const T0 = 1_000_000;
  // Outside the ring: re-armed, no fire.
  let s = portalFireState({ armed: false, lastFiredAt: 0, now: T0, inside: false });
  assert.deepEqual(s, { fire: false, armed: true }, 'stepping out does not re-arm the portal');
  // Walking in, guard clear: fires once, disarms.
  s = portalFireState({ armed: true, lastFiredAt: 0, now: T0, inside: true });
  assert.deepEqual(s, { fire: true, armed: false }, 'first entry does not fire');
  // Standing in the ring afterwards: no second tab, ever.
  s = portalFireState({ armed: false, lastFiredAt: T0, now: T0 + 60_000, inside: true });
  assert.deepEqual(s, { fire: false, armed: false }, 'standing in the ring re-fires');
  // Stepping out re-arms; stepping straight back in within the
  // 5 s guard does NOT fire (the guard is the sanctuary rule).
  s = portalFireState({ armed: false, lastFiredAt: T0, now: T0 + 1000, inside: false });
  assert.deepEqual(s, { fire: false, armed: true });
  s = portalFireState({ armed: true, lastFiredAt: T0, now: T0 + 1000, inside: true });
  assert.deepEqual(s, { fire: false, armed: true }, 're-entry inside the guard fires');
  // Still standing there when the guard clears: fires once more
  // (one tab for this visit — the walker did walk back in).
  s = portalFireState({ armed: true, lastFiredAt: T0, now: T0 + PORTAL_COOLDOWN_S * 1000 + 1, inside: true });
  assert.deepEqual(s, { fire: true, armed: false }, 'guard-clear re-entry does not fire');
});

// --- The wall-texture cycle + in-fill buildings (Merlin, Dec 3) ---

test('storefrontTextureIndex: neighbouring buildings never share a texture', () => {
  // Same-side adjacent rows (n, n+4) and the pair across the
  // concourse in the same row (n, n+1 for p even) must differ —
  // those are the neighbours a walker stands between. The cycle is
  // (k + p) % 4, so along any side it runs through all four
  // textures, never repeating twice in a row.
  for (let n = 0; n < 200; n++) {
    const t = storefrontTextureIndex(n);
    assert.ok(t >= 0 && t < MALL_WALL_TEXTURE_COUNT, `slot ${n} index in range`);
    assert.notEqual(storefrontTextureIndex(n + 4), t, `slot ${n} vs ${n + 4} (same side, next row)`);
    if (n % 2 === 0) {
      assert.notEqual(storefrontTextureIndex(n + 1), t, `slot ${n} vs ${n + 1} (across the concourse)`);
    }
  }
  // The cycle runs through all four textures.
  const seen = new Set(Array.from({ length: 8 }, (_, n) => storefrontTextureIndex(n)));
  assert.equal(seen.size, 4, 'the cycle uses all four textures');
  // And it is the (k + p) % 4 law, pinned exactly.
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(storefrontTextureIndex), [0, 1, 2, 3, 1, 2, 3, 0]);
});

test('infillSeat / infillsInWindow: one facade per gap, flush with the fronts, same window', () => {
  // The gap between rows k and k+1 on a side: centred halfway
  // between them, front flush with the storefront fronts.
  const seat = infillSeat(0, -1, 1);
  assert.equal(seat.x, STORE_FRONT_X_M, 'in-fill front flush with the storefront fronts');
  assert.equal(seat.z, -(SPAWN_CLEAR_M + SLOT_SPACING_M / 2), 'in-fill centred in the gap');
  assert.equal(infillSeat(2, 1, -1).z, SPAWN_CLEAR_M + 2 * SLOT_SPACING_M + SLOT_SPACING_M / 2, 'behind rows too');
  assert.equal(infillSeat(0, -1, 1).id, 'infill:0:-1:1', 'in-fill id is stable and unique');
  // Every in-fill sits between two storefronts on its side.
  for (const inf of infillsInWindow(MALL_SPAWN.z)) {
    const below = slotSeat(slotIndex(inf.k, inf.dir, inf.side));
    const above = slotSeat(slotIndex(inf.k + 1, inf.dir, inf.side));
    assert.equal(inf.x, below.x, 'in-fill on the same side as its neighbours');
    assert.equal(Math.abs(inf.z - below.z), SLOT_SPACING_M / 2, 'in-fill halfway from the row below');
    assert.equal(Math.abs(above.z - inf.z), SLOT_SPACING_M / 2, 'in-fill halfway from the row above');
  }
  // The window moves with the walker and is unbounded in k.
  const far = infillsInWindow(1000);
  assert.ok(far.length > 0, 'in-fills stream far down the concourse');
  assert.ok(far.every((s) => Math.abs(s.z - 1000) <= WINDOW_M), 'in-fills stay in the window');
  // Centre-first, like the storefronts.
  const atSpawn = infillsInWindow(MALL_SPAWN.z);
  const ds = atSpawn.map((s) => Math.abs(s.z - MALL_SPAWN.z));
  assert.deepEqual(ds, [...ds].sort((a, b) => a - b), 'in-fills centre-first');
});

test('infillSetDiff: build/drop split for a window move', () => {
  const a = infillsInWindow(0);
  const b = infillsInWindow(60);
  const { add, drop } = infillSetDiff(a, b);
  const kept = a.filter((s) => b.some((o) => o.id === s.id));
  assert.equal(add.length + kept.length, b.length, 'add + kept = new window');
  assert.equal(drop.length + kept.length, a.length, 'drop + kept = old window');
  assert.ok(add.length > 0 && drop.length > 0, 'a 60 m walk builds and drops in-fills');
});

test('infillTextureIndex: differs from both neighbours, from the in-fill across, and from the next gaps', () => {
  for (let k = 0; k < 20; k++) {
    for (const dir of [-1, 1]) {
      for (const side of [1, -1]) {
        const t = infillTextureIndex(k, dir, side);
        assert.ok(t >= 0 && t < MALL_WALL_TEXTURE_COUNT, 'index in range');
        const below = storefrontTextureIndex(slotIndex(k, dir, side));
        const above = storefrontTextureIndex(slotIndex(k + 1, dir, side));
        assert.notEqual(t, below, `in-fill (${k},${dir},${side}) vs the storefront below the gap`);
        assert.notEqual(t, above, `in-fill (${k},${dir},${side}) vs the storefront above the gap`);
        assert.notEqual(t, infillTextureIndex(k, dir, -side), `in-fill (${k},${dir},${side}) vs the in-fill across the concourse`);
        assert.notEqual(t, infillTextureIndex(k + 1, dir, side), `in-fill (${k},${dir},${side}) vs the next gap up`);
      }
    }
  }
});

test('infillColliders: the frontage reads solid, and the concourse stays open', () => {
  // One front circle per in-fill, covering the full 8 m gap.
  const inf = infillSeat(0, -1, 1);
  const cols = infillColliders(inf);
  assert.equal(cols.length, 1, 'one front circle per in-fill');
  assert.equal(cols[0].x, inf.x, 'collider on the front line');
  assert.equal(cols[0].z, inf.z, 'collider centred on the gap');
  assert.equal(cols[0].r, (SLOT_SPACING_M - STORE_FRONT_W_M) / 2, 'collider radius is half the gap');
  assert.equal(cols[0].z - cols[0].r, inf.z - 4, 'collider covers the gap edge below');
  assert.equal(cols[0].z + cols[0].r, inf.z + 4, 'collider covers the gap edge above');
  // It never blocks the concourse: its closest approach to the
  // centre line is |x| = 16, outside the 14 m walkway.
  const closestX = Math.abs(cols[0].x) - cols[0].r;
  assert.ok(closestX >= CONCOURSE_HALF_W_M, `in-fill collider stays out of the walkway (${closestX} m)`);
  // The sides are boxed in by the neighbouring storefronts' side
  // circles: each shared edge (z = inf.z ± 4) has a neighbour circle
  // centred on it, wide enough to cover the whole edge (x 20..30).
  for (const edgeZ of [inf.z - 4, inf.z + 4]) {
    const k = edgeZ < inf.z ? inf.k + 1 : inf.k;
    const neighbour = storefrontAt(slotIndex(k, inf.dir, inf.side), assignListings([]));
    const sideCols = storefrontColliders(neighbour).filter(
      (c) => Math.abs(c.z - edgeZ) < 0.01 && Math.abs(c.x) === STORE_FRONT_X_M + STORE_DEPTH_M / 2,
    );
    assert.equal(sideCols.length, 1, `one side circle on the shared edge z=${edgeZ}`);
    const c = sideCols[0];
    assert.ok(Math.abs(c.x) - c.r <= STORE_FRONT_X_M, 'side circle reaches the front line');
    assert.ok(Math.abs(c.x) + c.r >= STORE_FRONT_X_M + STORE_DEPTH_M, 'side circle reaches the back line');
  }
});
