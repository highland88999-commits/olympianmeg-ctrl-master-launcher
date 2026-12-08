// lib/earth2/regions.js — INVISIBLE REGIONALIZATION (Merlin, Dec 7, 2026):
// "invisibly regionalize earth 2 ... chunks of earth 2 render instead
// of the whole thing." The Blade Runner pattern (lib/blade-runner/
// render-cutoff.js) applied to Earth 2's staged dressing.
//
// What was still whole-planet: the STAGED system. Terrain already
// streams in 64 m chunks (and disposes on leaving the ring), and
// species/landforms/museum/airport/court/vehicles/builds/scatter
// already release + disposeGraph beyond their streaming.js radii.
// But staged GLB bases decode once and are kept FOREVER in
// stagedCache.bases, and instanced (url, 140 m chunk) meshes only
// toggle `visible` once built — after a full walk all 70 bases and
// every chunk's meshes are resident in GPU memory. Regionalization
// adds a HARD region mount/unmount (eviction) on top of — not instead
// of — that proximity streaming.
//
// The borders are RENDERING-ONLY and invisible. They never block
// movement — no barrier, wall, clamp or turn-back, ever (NO-BARRIERS
// LAW, settled). The walker, dinos and vehicles cross freely; only
// what the renderer keeps in GPU memory changes. Sky, ground, water,
// walker, compass and orbs are never cut. Dinos keep walking/grazing
// under streaming.js — regions never touch them.
//
// Geometry: a 2x2 grid of 700 m regions (REGION_SIZE_M = 700 =
// WORLD_SIZE_M / 2 = 5 x 140 m instance chunks, so every staged chunk
// belongs to exactly one region — the borders x=0, z=0 are chunk
// boundaries). Measured from the real staged data (1,793 HTTP
// placements, 70 URLs, 1,065 (url, chunk) combos): per region 427-468
// placements, 257-279 chunks, 39-43 URLs; 32/70 URLs live in ONE
// region only, so evicting 3 regions frees those 32 bases outright
// plus every chunk mesh in them. Finer grids were measured and
// rejected: 5x5 (280 m) frees no more bases (30/70 exclusive) and
// its 300 m grace band would exceed the region width, so regions
// would almost never fully evict; 3x3 (467 m) leaves only 167 m of
// single-region core per region.
//
// Grace band: REGION_GRACE_M = 150 m on EACH side of a border
// (300 m total). It EQUALS STAGED_VISIBLE_M (150 m): a region's
// nearest chunk stops being visible exactly when the walker is 150 m
// past the border, so the region unmounts exactly when its content
// would have hidden anyway (no pop, no early loss). Walk 6 m/s
// crosses the band in 50 s, travel 26 m/s in 11.5 s — a lazy base
// decode (<1 s/base, serial) settles long before the content
// matters. At the border the far region's content is 700+ m away,
// already haze-masked (fog far 720-980 m).
//
// Far-region silhouette: NONE. Terrain + water already stream
// everywhere (960 m ring, fog-masked) and stream-unit landmarks
// (castle, volcanoes, mountains) stay under streaming control, so
// the horizon keeps its shape. Staged dressing in far regions is
// already invisible beyond 150 m by the proximity cull; the region
// only EVICTS it from memory. Adding silhouette boxes would ADD
// geometry for things the cull already hides.
//
// Pure, node-safe: the scene and the tests share these numbers. No
// three.js here — only grid math over plain chunk records.

import { chunkBoundsFor } from './instancing.js';

// --- the grid ------------------------------------------------------------

// Regions per side (2x2 = 4 regions).
export const REGION_GRID_N = 2;

// One region's width (m). WORLD_SIZE_M (1,400) / 2; also exactly 5
// instance chunks (INSTANCE_CHUNK_M = 140), so no staged chunk ever
// straddles a region border.
export const REGION_SIZE_M = 700;

// Grace band half-width (m) on EACH side of a border. Equals
// STAGED_VISIBLE_M — see the header for the derivation.
export const REGION_GRACE_M = 150;

// --- gradual spawn (Merlin, Dec 7, 2026 — "apply the same logic
// to objects so that they spawn gradually and respawn gradually
// in this grace area"): a staged chunk / clone does not appear
// the instant it becomes near — it reveals on a distance-ordered
// stagger, nearest first, inside the grace area. Per-instance
// opacity fading is not feasible with instancing (a chunk's
// InstancedMeshes share the base's geometry + material, so fading
// one instance would need a shader change, and cloning materials
// per chunk would break the shared-material design). The stagger
// only gates `visible`, which the scene already toggles each
// staged tick — it works with instancing, is deterministic and
// node-testable, and is bounded (max ~2 s). The delay is computed
// once from the distance at build/spawn time; eviction resets it,
// so respawn re-staggers. Users and their vehicles are EXEMPT —
// they are not staged objects (not in stagedCache, not
// region-scoped), so the reveal gating never touches them.

// One reveal band (m): each 50 m of distance from the walker adds
// a staged tick of delay.
export const GRADUAL_SPAWN_BAND_M = 50;

// Maximum reveal delay (staged ticks, 1 tick = 1 s). The farthest
// near chunk (150 m) reveals at most ~2 s after it becomes near.
export const GRADUAL_SPAWN_MAX_DELAY_TICKS = 2;

// The staged ticks a staged chunk / clone waits before it may
// become visible, from its distance (m) from the walker at
// build/spawn time: 0-50 m -> 0 (immediate), 50-100 m -> 1,
// 100-150 m -> 2, capped at 2. Non-finite / <= 0 -> 0.
export function revealDelayTicks(distanceM) {
  if (!Number.isFinite(distanceM) || distanceM <= 0) return 0;
  return Math.min(Math.floor(distanceM / GRADUAL_SPAWN_BAND_M), GRADUAL_SPAWN_MAX_DELAY_TICKS);
}

// Region keys: west/east by x < 0, north/south by z < 0 (north is -z,
// the same convention as lib/earth2/world.js).
export const REGION_KEYS = ['NW', 'NE', 'SW', 'SE'];

// The region a world point stands in. The borders themselves (x = 0,
// z = 0) belong to the east / south side, deterministically.
export function regionKeyAt(x, z) {
  const ew = x < 0 ? 'W' : 'E';
  const ns = z < 0 ? 'N' : 'S';
  return ns + ew;
}

// The world rectangle of a region: { minX, maxX, minZ, maxZ }.
// Null for an unknown key.
export function regionBounds(key) {
  if (!REGION_KEYS.includes(key)) return null;
  const half = REGION_SIZE_M;
  const west = key.endsWith('W');
  const north = key.startsWith('N');
  return {
    minX: west ? -half : 0,
    maxX: west ? 0 : half,
    minZ: north ? -half : 0,
    maxZ: north ? 0 : half,
  };
}

// Distance (m) from a world point to a region's rectangle: 0 inside
// the region (or on its border), the Euclidean distance to the
// nearest point of the rect outside it. Null for an unknown key.
export function regionDistance(x, z, key) {
  const b = regionBounds(key);
  if (!b) return null;
  const dx = Math.max(b.minX - x, 0, x - b.maxX);
  const dz = Math.max(b.minZ - z, 0, z - b.maxZ);
  return Math.hypot(dx, dz);
}

// Render state at (x, z): the region the walker stands in always
// renders; any other region renders while the walker is inside the
// grace band of its border (within REGION_GRACE_M of the region).
// Returns { active, mounted, grace, off } where mounted is the keys
// that stay in GPU memory, grace the keys mounted only because they
// are in the band, and off the keys evicted.
export function regionsAt(x, z) {
  const active = regionKeyAt(x, z);
  const mounted = [active];
  const grace = [];
  const off = [];
  for (const key of REGION_KEYS) {
    if (key === active) continue;
    const d = regionDistance(x, z, key);
    if (d !== null && d <= REGION_GRACE_M) {
      mounted.push(key);
      grace.push(key);
    } else {
      off.push(key);
    }
  }
  return { active, mounted, grace, off };
}

// True when (x, z) is inside the grace band of the border between
// the two regions (both regions render there).
export function inRegionGraceBand(x, z, keyA, keyB) {
  const a = regionBounds(keyA);
  const b = regionBounds(keyB);
  if (!a || !b) return false;
  // The shared border is the rect edge the two regions touch on:
  // vertical (x) when they share a north/south half, horizontal (z)
  // when they share a west/east half. Diagonal pairs share only a
  // point — their band is the corner, within grace of both borders.
  const vertical = a.minZ === b.minZ && a.maxZ === b.maxZ;
  const horizontal = a.minX === b.minX && a.maxX === b.maxX;
  if (vertical) {
    const borderX = Math.max(a.minX, b.minX);
    return Math.abs(x - borderX) <= REGION_GRACE_M;
  }
  if (horizontal) {
    const borderZ = Math.max(a.minZ, b.minZ);
    return Math.abs(z - borderZ) <= REGION_GRACE_M;
  }
  // Diagonal: in the band when within grace of BOTH borders.
  const borderX = 0;
  const borderZ = 0;
  return Math.abs(x - borderX) <= REGION_GRACE_M && Math.abs(z - borderZ) <= REGION_GRACE_M;
}

// --- chunks <-> regions ---------------------------------------------------

// The region a staged chunk belongs to, from its bounds (the region
// containing the chunk's centre). Chunks never straddle a border:
// 700 = 5 x 140, and the borders (x = 0, z = 0) are chunk boundaries.
export function regionKeyForChunkBounds(bounds) {
  if (!bounds) return null;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  return regionKeyAt(cx, cz);
}

// The region a chunk key belongs to, via its bounds.
export function regionKeyForChunkKey(chunkKey) {
  return regionKeyForChunkBounds(chunkBoundsFor(chunkKey));
}

// --- eviction decisions (pure — the scene calls these) --------------------

// The regions that left the mounted set between two evaluations:
// prevMounted / nextMounted are iterables of region keys (arrays or
// Sets). Their chunk meshes are disposed; their bases are refcounted
// out by baseUseCounts below.
export function regionsLeaving(prevMounted, nextMounted) {
  const next = new Set(nextMounted);
  const out = [];
  for (const key of prevMounted) {
    if (!next.has(key)) out.push(key);
  }
  return out;
}

// Per-URL use counts over the chunks of the MOUNTED regions: how many
// chunks in mounted regions reference each base URL. `chunks` is an
// iterable of plain records { url, bounds } (the scene's stagedCache
// chunk values). A base frees only when its count is 0 / absent — a
// mounted chunk rebuilds from it on its next near tick, so a mounted
// region's URLs are never evicted, meshes built or not.
export function baseUseCounts(chunks, mountedKeys) {
  const mounted = new Set(mountedKeys);
  const use = new Map();
  for (const chunk of chunks) {
    if (!chunk || !chunk.url) continue;
    const region = regionKeyForChunkBounds(chunk.bounds);
    if (!mounted.has(region)) continue;
    use.set(chunk.url, (use.get(chunk.url) || 0) + 1);
  }
  return use;
}

// The cached base URLs safe to evict: cached but used by no chunk in
// any mounted region. `cachedUrls` is an iterable of URLs (the
// stagedCache.bases keys).
export function evictableBaseUrls(chunks, mountedKeys, cachedUrls) {
  const use = baseUseCounts(chunks, mountedKeys);
  const out = [];
  for (const url of cachedUrls) {
    if (!use.has(url)) out.push(url);
  }
  return out;
}
