// lib/solar/systems.js
// USER SOLAR SYSTEM CREATIONS — birth, seed, bookmark, travel,
// share (Blade Runner / spacecraft push, Merlin Dec 6, 2026).
//
// The flow: fly well beyond the hub's boundary line. The line is a
// THRESHOLD, not a wall — you cross it freely, and crossing it is
// what unlocks "Create a solar system". Pick your star, pay the
// helium, and the star is born right where you are: its coordinates
// ARE your position. The first 3 planets seed themselves (picked BY
// THE GENERATOR — coordinator default, flagged); later planets
// populate the same way ours do. The star gets a base, whose
// interior you pick from the building interior options in the
// ecosystem. The system is bookmarked and shareable; anyone can
// visit.
//
// Bookmarks are universal, in the hub. Fast travel transports your
// ENTIRE long-range ship — on arrival it parks at the system's
// edge, and from there you use your solar ships at will. Share by
// link: the coordinates ride in the link as a path segment,
// /<coordinate-value>; opening it works like fast travel.
//
// Device-local first, like Mars 2 mining: systems + bookmarks live
// in localStorage on this device. No SQL, no API routes. Pure
// except for the localStorage read/write, which are guarded.

import { starById, starCost, starOffsets, styleFitsCount } from './stars.js';
import {
  archetypeById, clampRingCount, clampPlanetRadius, distributePlanets,
  planetPickPricing, RING_RADII,
} from './planets.js';
import { isOfferableWrapId } from './wraps.js';
import { blueprintById, blueprintFitsElement, clampScale, sizeRangeFor } from './blueprints.js';
import { ensureSystemStructures } from './bases.js';
import { isCustomGraphicId } from './custom-graphics.js';

/**
 * The hub boundary line, in hub scene units — a THRESHOLD, not a
 * wall. Past it, "Create a solar system" unlocks. PROVISIONAL
 * number (Muse's pick — the hub's planets sit within ~600 units;
 * 1500 is safely beyond them all). Flagged for Merlin.
 */
export const HUB_BOUNDARY_RADIUS = 1500;

/** Distance from a system's centre where an arriving ship parks (edge). */
export const EDGE_PARK_CLEARANCE = 200;

/** localStorage keys (device-local). */
export const SYSTEMS_STORAGE_KEY = 'solar:systems:v1';
export const BOOKMARKS_STORAGE_KEY = 'solar:bookmarks:v1';

/** Building interior options a star base can wear (starter list — flagged). */
export const BASE_INTERIOR_OPTIONS = Object.freeze([
  'mars-outpost',
  'earth-habitat',
  'observatory',
  'command-deck',
  'greenhouse',
  'hangar-bay',
]);

/** True when an interior id is a known base interior option. */
export function isBaseInterior(id) {
  return BASE_INTERIOR_OPTIONS.includes(id);
}

/** Distance of a position from the hub centre (0,0,0). */
export function distanceFromHub(position) {
  if (!position) return 0;
  const x = Number(position.x) || 0;
  const y = Number(position.y) || 0;
  const z = Number(position.z) || 0;
  return Math.sqrt(x * x + y * y + z * z);
}

/** True when a position is past the hub boundary line (create unlocks). */
export function isPastBoundary(position) {
  return distanceFromHub(position) > HUB_BOUNDARY_RADIUS;
}

// ── System boundaries (all systems, hub included) ────────────────
// A boundary decides where visitors park, where a new system may be
// placed — and, since Merlin Dec 9, 2026, how fast a long-range ship
// moves: triple the solar sail outside every boundary, normal inside.
// A boundary is a radius around the system's maximum growth space
// (its furthest orbit, plus clearance), and it grows as the system
// grows. The hub counts as a system with centre (0,0,0) and radius
// HUB_BOUNDARY_RADIUS. Crossing a boundary is always free — it never
// blocks, traps, or turns anyone back (no-barriers law).

/**
 * A user system's boundary radius — the plan §10 proposed formula:
 * outermost orbit + planet radius + 200 clearance. In code,
 * outermostPlanetDistance already folds the planet radius into the
 * orbit distance, so the radius is that plus EDGE_PARK_CLEARANCE.
 * Rings are not stored on the system yet, so they cannot be
 * included — when rings land on the system object, the outermost
 * ring radius joins this max.
 */
export function systemBoundaryRadius(system) {
  const ringOuter = system && Number.isFinite(system.ringCount)
    ? RING_RADII[clampRingCount(system.ringCount) - 1]
    : 0;
  return Math.max(outermostPlanetDistance(system), ringOuter) + EDGE_PARK_CLEARANCE;
}

/** Distance of a position from a system's centre (its birth coordinates). */
export function distanceFromSystem(position, system) {
  if (!position || !system || !system.coordinates) return Infinity;
  const dx = (Number(position.x) || 0) - (Number(system.coordinates.x) || 0);
  const dy = (Number(position.y) || 0) - (Number(system.coordinates.y) || 0);
  const dz = (Number(position.z) || 0) - (Number(system.coordinates.z) || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** True when a position is inside a system's boundary (on the line counts as inside). */
export function isInsideSystemBoundary(position, system) {
  if (!system) return false;
  return distanceFromSystem(position, system) <= systemBoundaryRadius(system);
}

/**
 * True when a position is outside the boundary of EVERY solar system
 * — the hub's and every registered user system. That is interstellar
 * space: the only place a long-range ship runs at triple speed.
 * `systems` may be the store ({ systems: [...] }) or a plain list;
 * null/undefined means "the hub only" (the current case — no user
 * systems exist yet, and the server registry the plan's Round 3
 * builds is what will carry systems made on other devices). A
 * missing position is never outside — the triple speed needs a real
 * position to stand on.
 */
export function isOutsideEverySystemBoundary(position, systems) {
  if (!position) return false;
  if (!isPastBoundary(position)) return false;
  const list = Array.isArray(systems)
    ? systems
    : (systems && Array.isArray(systems.systems) ? systems.systems : []);
  for (const system of list) {
    if (isInsideSystemBoundary(position, system)) return false;
  }
  return true;
}

// ── Coordinates ──────────────────────────────────────────────────
// A system's coordinates are its birth position, encoded as
// "x,y,z" integers in the share link's path segment.

/** Encode a position as the share-link coordinate value "x,y,z". */
export function encodeCoordinates(position) {
  if (!position) return null;
  const x = Math.round(Number(position.x) || 0);
  const y = Math.round(Number(position.y) || 0);
  const z = Math.round(Number(position.z) || 0);
  return `${x},${y},${z}`;
}

/** Decode a coordinate value back to a position, or null. */
export function decodeCoordinates(value) {
  if (typeof value !== 'string') return null;
  const m = /^(-?\d+),(-?\d+),(-?\d+)$/.exec(value.trim());
  if (!m) return null;
  return { x: Number(m[1]), y: Number(m[2]), z: Number(m[3]) };
}

/**
 * The share path for a system (Round 3, plan §9 + call 16
 * proposal): /systems/<id>?at=<x,y,z> — the link carries the
 * system ID (what loads it from the server) and its coordinates.
 * Namespaced, never a bare catch-all, so a shared link can never
 * collide with a program route. Flagged for Merlin (call 16).
 */
export function systemSharePath(system) {
  if (!system || !system.coordinates || !system.id) return null;
  return `/systems/${encodeURIComponent(system.id)}?at=${encodeCoordinates(system.coordinates)}`;
}

/**
 * Parse a share path back to { systemId, coordinates } or null.
 * Accepts the Round 3 form (/systems/<id>?at=<x,y,z>) and the
 * legacy coordinates-only form (/<x,y,z>, systemId derived the
 * way createSystem derives it). Opening the link works like
 * fast travel.
 */
export function parseSystemLink(path) {
  if (typeof path !== 'string') return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  const [pathname, query = ''] = trimmed.split('?');
  const segments = pathname.replace(/^\/+/, '').replace(/\/+$/, '').split('/');
  const at = new URLSearchParams(query).get('at');
  if (segments[0] === 'systems' && segments[1]) {
    let systemId = segments[1];
    try { systemId = decodeURIComponent(systemId); } catch { /* keep raw */ }
    return { systemId, coordinates: at ? decodeCoordinates(at) : null };
  }
  const coordinates = decodeCoordinates(segments.join('/'));
  if (!coordinates) return null;
  return { systemId: `sys-${encodeCoordinates(coordinates)}`, coordinates };
}

/**
 * Parse a share path back to coordinates, or null. Kept for the
 * ship console and older links; new code uses parseSystemLink.
 */
export function parseSharePath(path) {
  const link = parseSystemLink(path);
  return link ? link.coordinates : null;
}

// ── Seeded planets ───────────────────────────────────────────────
// The first 3 planets seed themselves, picked BY THE GENERATOR
// (coordinator default, flagged) — deterministic from the star's
// coordinates, so the same birth position always seeds the same
// planets, like ours do.

const PLANET_TEMPLATES = Object.freeze([
  Object.freeze({ kind: 'rocky', color: '#b0703c', radius: 8 }),
  Object.freeze({ kind: 'ocean', color: '#3c7ab0', radius: 10 }),
  Object.freeze({ kind: 'desert', color: '#d8b25a', radius: 9 }),
  Object.freeze({ kind: 'ice', color: '#cfe8f4', radius: 7 }),
  Object.freeze({ kind: 'jungle', color: '#3c8a4a', radius: 11 }),
  Object.freeze({ kind: 'gas', color: '#c9a06a', radius: 20 }),
]);

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The first 3 planets for a birth position — deterministic. */
export function seedPlanets(position) {
  const key = encodeCoordinates(position) || '0,0,0';
  const planets = [];
  for (let i = 0; i < 3; i++) {
    const h = fnv1a(`${key}:${i}`);
    const template = PLANET_TEMPLATES[h % PLANET_TEMPLATES.length];
    const distance = 120 + ((h >> 4) % 5) * 60 + i * 90;
    planets.push({
      id: `planet-${i + 1}`,
      kind: template.kind,
      color: template.color,
      radius: template.radius,
      distance,
      angle: ((h >> 8) % 360) * (Math.PI / 180),
    });
  }
  return planets;
}

/** The outermost seeded planet's orbit distance. */
export function outermostPlanetDistance(system) {
  const planets = (system && system.planets) || [];
  if (planets.length === 0) return 0;
  return Math.max(...planets.map((p) => p.distance + p.radius));
}

// ── Creating a system ────────────────────────────────────────────

/**
 * Normalise a planet pick into a planet record, or null when the
 * archetype is unknown. Picks: { archetypeId, source?, radius?,
 * terrain?, atmosphere? }. From-scratch picks (source 'scratch')
 * carry their chosen terrain/atmosphere and never count toward
 * the free pre-built 3.
 */
export function planetFromPick(pick, index) {
  if (!pick || typeof pick !== 'object') return null;
  const arch = archetypeById(pick.archetypeId || pick.kind);
  if (!arch) return null;
  const source = pick.source === 'scratch' ? 'scratch' : 'prebuilt';
  // Round 2: a picked surface wrap (texture picker) and a starting
  // blueprint layout ride the pick when they fit this element;
  // anything else is dropped, never stored broken.
  const wrapId = pick.wrapId && isOfferableWrapId(pick.wrapId) ? pick.wrapId : null;
  // Round 7: the owner's own graphic rides a from-scratch pick
  // (the decided scope, plan §6); anything else is dropped.
  const customGraphicId = source === 'scratch' && isCustomGraphicId(pick.customGraphicId)
    ? pick.customGraphicId
    : null;
  const startBlueprint = pick.blueprintId ? blueprintById(pick.blueprintId) : null;
  const placements = startBlueprint && blueprintFitsElement(startBlueprint, arch.id)
    ? [{
        id: `place-birth-${index + 1}`,
        blueprintId: startBlueprint.id,
        kind: startBlueprint.kind,
        scale: clampScale(
          sizeRangeFor(startBlueprint).max === 4 ? 'rock' : startBlueprint.kind,
          pick.blueprintScale,
        ),
        placedAtMs: 0,
      }]
    : [];
  return {
    id: `planet-${index + 1}`,
    kind: arch.id,
    archetypeId: arch.id,
    source,
    color: arch.color,
    wrapId,
    customGraphicId,
    placements,
    radius: clampPlanetRadius(pick.radius, arch.radius),
    terrain: typeof pick.terrain === 'string' && pick.terrain ? pick.terrain : arch.terrain,
    atmosphere: pick.atmosphere && typeof pick.atmosphere === 'object'
      ? {
          color: typeof pick.atmosphere.color === 'string' ? pick.atmosphere.color : '#7ab5d8',
          thickness: ['thin', 'medium', 'thick'].includes(pick.atmosphere.thickness)
            ? pick.atmosphere.thickness : 'medium',
        }
      : null,
  };
}

/**
 * Birth a solar system. The star is born right where you are —
 * its coordinates ARE your position. Requires: past the hub
 * boundary, not inside another system's boundary, a valid star
 * type, a valid base interior. Round 1 picks: ringCount (1–5,
 * default 3 PROPOSED) and planets (the 9-archetype picker +
 * from-scratch builder); with no planets picked the old generator
 * seeding stands, so earlier callers keep working. Returns
 * { system, heliumCost } or { error } ('inside-boundary' |
 * 'inside-system' | 'unknown-star' | 'unknown-interior' |
 * 'unknown-archetype' | 'no-planets'). The helium cost is the
 * star's cost; the caller spends it. The $5-per-additional
 * pre-built price is recorded on the system (pricing), charged
 * when Stripe lands (Round 8).
 */
export function createSystem({
  position, starType, baseInterior, ownerId, nowMs = Date.now(),
  ringCount, planets: picks, systems,
}) {
  if (!isPastBoundary(position)) return { error: 'inside-boundary' };
  const others = Array.isArray(systems)
    ? systems
    : (systems && Array.isArray(systems.systems) ? systems.systems : []);
  const host = others.find((s) => isInsideSystemBoundary(position, s));
  if (host) return { error: 'inside-system', hostSystemId: host.id };
  const star = starById(starType);
  if (!star) return { error: 'unknown-star' };
  if (!isBaseInterior(baseInterior)) return { error: 'unknown-interior' };
  const coordinates = {
    x: Math.round(Number(position.x) || 0),
    y: Math.round(Number(position.y) || 0),
    z: Math.round(Number(position.z) || 0),
  };
  const rings = clampRingCount(ringCount);
  let planets;
  if (Array.isArray(picks)) {
    if (picks.length === 0) return { error: 'no-planets' };
    const normalised = picks.map((pick, i) => planetFromPick(pick, i));
    if (normalised.some((p) => !p)) return { error: 'unknown-archetype' };
    planets = distributePlanets(normalised, rings);
  } else {
    planets = distributePlanets(
      seedPlanets(coordinates).map((p, i) => planetFromPick(
        { archetypeId: p.kind, radius: p.radius }, i,
      )),
      rings,
    );
  }
  const system = {
    v: 1,
    id: `sys-${encodeCoordinates(coordinates)}`,
    coordinates,
    ownerId: ownerId || null,
    createdAtMs: nowMs,
    stars: [{ type: star.id, offset: { x: 0, y: 0, z: 0 }, baseInterior }],
    ringCount: rings,
    planets,
    pricing: planetPickPricing(planets),
    multiStarStyle: null,
  };
  // Round 4: the per-system Venus port auto-spawns at birth and
  // the star's base + helium collector are built with it
  // (lib/solar/bases.js; plan §11).
  return { system: ensureSystemStructures(system, nowMs), heliumCost: star.heliumCost };
}

/**
 * Nearest free space to birth a system: the nearest point outside
 * the hub boundary AND every known system's boundary, pushed out
 * along the line from each centre it sits inside (the warp
 * prompt's destination — offered, never forced). Device-known
 * systems only until the Round 3 server registry exists.
 */
export function findFreeSpace(position, systems) {
  const list = Array.isArray(systems)
    ? systems
    : (systems && Array.isArray(systems.systems) ? systems.systems : []);
  let p = {
    x: Number(position && position.x) || 0,
    y: Number(position && position.y) || 0,
    z: Number(position && position.z) || 0,
  };
  const pushOut = (centre, radius) => {
    const dx = p.x - centre.x; const dy = p.y - centre.y; const dz = p.z - centre.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > radius) return false;
    const dir = d > 0.001
      ? { x: dx / d, y: dy / d, z: dz / d }
      : { x: 1, y: 0, z: 0 };
    const target = radius + 1;
    p = {
      x: centre.x + dir.x * target,
      y: centre.y + dir.y * target,
      z: centre.z + dir.z * target,
    };
    return true;
  };
  for (let pass = 0; pass < 24; pass++) {
    let moved = pushOut({ x: 0, y: 0, z: 0 }, HUB_BOUNDARY_RADIUS);
    for (const s of list) {
      if (s && s.coordinates) moved = pushOut(s.coordinates, systemBoundaryRadius(s)) || moved;
    }
    if (!moved) break;
  }
  return {
    x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z),
  };
}

/**
 * Add another star to a system (binary, trinary...). Each extra
 * star pays its own helium and gets its own base. The style must
 * fit the new count (twin / orbiting-pair need 2, triangle needs
 * 3). Returns { system, heliumCost } or { error }.
 */
export function addStarToSystem(system, { starType, style, baseInterior }) {
  if (!system || !Array.isArray(system.stars)) return { error: 'unknown-system' };
  const star = starById(starType);
  if (!star) return { error: 'unknown-star' };
  if (!isBaseInterior(baseInterior)) return { error: 'unknown-interior' };
  const count = system.stars.length + 1;
  if (!styleFitsCount(style, count)) return { error: 'style-mismatch' };
  const types = [...system.stars.map((s) => s.type), star.id];
  const offsets = starOffsets(style, types);
  if (!offsets) return { error: 'style-mismatch' };
  const stars = types.map((type, i) => ({
    // Existing stars keep their base + collector state; the new
    // star gets its own base (Round 4 — every star gets a base).
    ...(i < system.stars.length ? system.stars[i] : {}),
    type,
    offset: offsets[i],
    baseInterior: i < system.stars.length ? system.stars[i].baseInterior : baseInterior,
  }));
  return {
    system: ensureSystemStructures({ ...system, stars, multiStarStyle: style }),
    heliumCost: starCost(starType),
  };
}

// ── Device-local systems ─────────────────────────────────────────

export function emptySystems() {
  return { v: 1, systems: [] };
}

export function sanitizeSystems(raw) {
  const list = raw && Array.isArray(raw.systems) ? raw.systems : [];
  const clean = [];
  for (const s of list) {
    if (!s || typeof s !== 'object' || typeof s.id !== 'string') continue;
    if (!s.coordinates || !Array.isArray(s.stars) || s.stars.length === 0) continue;
    if (!Array.isArray(s.planets)) continue;
    // Round 4: systems born before ports/bases gain them on
    // load, device and server alike, with no data loss.
    clean.push(ensureSystemStructures(s));
  }
  return { v: 1, systems: clean };
}

export function loadSystems() {
  try {
    if (typeof localStorage === 'undefined') return emptySystems();
    const raw = localStorage.getItem(SYSTEMS_STORAGE_KEY);
    if (!raw) return emptySystems();
    return sanitizeSystems(JSON.parse(raw));
  } catch {
    return emptySystems();
  }
}

export function saveSystems(store) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SYSTEMS_STORAGE_KEY, JSON.stringify(sanitizeSystems(store)));
  } catch {
    // storage unavailable — systems just won't persist on-device
  }
}

// ── Bookmarks (universal, in the hub) ────────────────────────────

/** A bookmark for a system — it carries the coordinates. */
export function bookmarkFor(system, label) {
  if (!system || !system.coordinates) return null;
  return {
    systemId: system.id,
    coordinates: { ...system.coordinates },
    label: typeof label === 'string' && label ? label : system.id,
    createdAtMs: Date.now(),
  };
}

export function emptyBookmarks() {
  return { v: 1, bookmarks: [] };
}

export function sanitizeBookmarks(raw) {
  const list = raw && Array.isArray(raw.bookmarks) ? raw.bookmarks : [];
  const clean = [];
  for (const b of list) {
    if (!b || typeof b !== 'object' || typeof b.systemId !== 'string') continue;
    if (!b.coordinates || !decodeCoordinates(encodeCoordinates(b.coordinates))) continue;
    clean.push(b);
  }
  return { v: 1, bookmarks: clean };
}

export function loadBookmarks() {
  try {
    if (typeof localStorage === 'undefined') return emptyBookmarks();
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return emptyBookmarks();
    return sanitizeBookmarks(JSON.parse(raw));
  } catch {
    return emptyBookmarks();
  }
}

export function saveBookmarks(store) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(sanitizeBookmarks(store)));
  } catch {
    // storage unavailable — bookmarks just won't persist on-device
  }
}

/** Add a bookmark (re-bookmarking the same system replaces it). */
export function addBookmark(store, bookmark) {
  if (!bookmark) return sanitizeBookmarks(store);
  const clean = sanitizeBookmarks(store);
  const rest = clean.bookmarks.filter((b) => b.systemId !== bookmark.systemId);
  return { v: 1, bookmarks: [...rest, bookmark] };
}

/** Remove a bookmark by system id. */
export function removeBookmark(store, systemId) {
  const clean = sanitizeBookmarks(store);
  return { v: 1, bookmarks: clean.bookmarks.filter((b) => b.systemId !== systemId) };
}

// ── Fast travel ──────────────────────────────────────────────────
// Fast travel from a bookmark transports your ENTIRE long-range
// ship. On arrival the ship parks at the system's edge; from there
// you use your solar ships at will. House functions carry with you
// into created systems.

/**
 * Fast-travel arrival for a bookmark: the ship parks at the
 * system's edge — beyond the outermost planet's orbit plus
 * clearance — on the approach line from the hub. Returns null
 * for a bookmark with no coordinates.
 */
export function fastTravelArrival(bookmark, system) {
  if (!bookmark || !bookmark.coordinates) return null;
  const coords = bookmark.coordinates;
  const outer = system ? outermostPlanetDistance(system) : 0;
  const parkDistance = outer + EDGE_PARK_CLEARANCE;
  const len = Math.sqrt(coords.x * coords.x + coords.y * coords.y + coords.z * coords.z) || 1;
  const dir = { x: coords.x / len, y: coords.y / len, z: coords.z / len };
  return {
    systemId: bookmark.systemId,
    coordinates: { ...coords },
    parkedAt: 'edge',
    parkPosition: {
      x: coords.x + dir.x * parkDistance,
      y: coords.y + dir.y * parkDistance,
      z: coords.z + dir.z * parkDistance,
    },
    parkDistance,
  };
}
