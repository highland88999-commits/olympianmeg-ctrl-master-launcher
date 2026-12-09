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
  return outermostPlanetDistance(system) + EDGE_PARK_CLEARANCE;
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

/** The share path for a system: /<coordinate-value>. */
export function systemSharePath(system) {
  if (!system || !system.coordinates) return null;
  return `/${encodeCoordinates(system.coordinates)}`;
}

/**
 * Parse a share path ("/<coordinate-value>") back to coordinates,
 * or null. Opening the link works like fast travel.
 */
export function parseSharePath(path) {
  if (typeof path !== 'string') return null;
  const trimmed = path.trim().replace(/^\/+/, '').replace(/\/+$/, '');
  if (!trimmed) return null;
  return decodeCoordinates(trimmed);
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
 * Birth a solar system. The star is born right where you are —
 * its coordinates ARE your position. Requires: past the boundary,
 * a valid star type, a valid base interior. Returns { system } or
 * { error } ('inside-boundary' | 'unknown-star' | 'unknown-interior').
 * The helium cost is the star's cost; the caller spends it.
 */
export function createSystem({ position, starType, baseInterior, ownerId, nowMs = Date.now() }) {
  if (!isPastBoundary(position)) return { error: 'inside-boundary' };
  const star = starById(starType);
  if (!star) return { error: 'unknown-star' };
  if (!isBaseInterior(baseInterior)) return { error: 'unknown-interior' };
  const coordinates = {
    x: Math.round(Number(position.x) || 0),
    y: Math.round(Number(position.y) || 0),
    z: Math.round(Number(position.z) || 0),
  };
  const system = {
    v: 1,
    id: `sys-${encodeCoordinates(coordinates)}`,
    coordinates,
    ownerId: ownerId || null,
    createdAtMs: nowMs,
    stars: [{ type: star.id, offset: { x: 0, y: 0, z: 0 }, baseInterior }],
    planets: seedPlanets(coordinates),
    multiStarStyle: null,
  };
  return { system, heliumCost: star.heliumCost };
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
    type,
    offset: offsets[i],
    baseInterior: i < system.stars.length ? system.stars[i].baseInterior : baseInterior,
  }));
  return {
    system: { ...system, stars, multiStarStyle: style },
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
    clean.push(s);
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
