// lib/world/player-state.js — the ONE shared player-state record:
// where the player stands in every world, persisted across visits.
//
// THE RECORD (v1):
//   { v: 1, worlds: { [worldKey]: {
//       x, y, z,          // player position, world units
//       yaw, pitch,       // look angles, RADIANS (yaw wraps to
//                         // [-PI, PI), pitch clamps to [-PI/2, PI/2])
//       base,             // the world's base/spawn pose
//                         // ({x,y,z,yaw,pitch}) or null
//       updatedAt,        // ms epoch of the last save for this world
//       extra?,           // small plain-JSON per-world extras
//   } } }
//
// Pure functions only — no DOM, no React, no THREE, no storage —
// node tests drive this module directly
// (tests/world-player-state.test.mjs). The browser store that
// persists this record (localStorage + /api/ui-state) and the
// per-world adapter registry live in
// lib/world/player-state-client.js; the BASE orb overlay is
// components/world/WorldPersistence.jsx.
//
// SANITIZE-NEVER-TRUST: every value coming back from storage or
// the account copy passes through sanitizePlayerState. Non-finite
// coordinates drop the entry, out-of-range values clamp to sane
// bounds, world keys must match the whitelist regex, and the
// record is capped at MAX_WORLDS worlds with the newest kept —
// a corrupt or hostile save can never grow without bound or
// teleport the player to NaN.

export const PLAYER_STATE_VERSION = 1;

/** Hard cap on remembered worlds; the newest MAX_WORLDS are kept. */
export const MAX_WORLDS = 160;

/** World keys: lowercase slug, 1-64 chars ('zombies', 'mars-2'). */
export const WORLD_KEY_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

/** Sane coordinate bound (world units) for x/y/z. */
export const COORD_LIMIT = 10000000;

/** updatedAt bound: 2100-01-01T00:00:00Z in ms. */
export const UPDATED_AT_LIMIT = 4102444800000;

/** Serialized size cap for one world's `extra` object. */
export const EXTRA_MAX_CHARS = 4096;

const EXTRA_MAX_DEPTH = 4;
const EXTRA_MAX_KEYS = 64;
const EXTRA_MAX_ARRAY = 64;
const EXTRA_MAX_STRING = 512;
const EXTRA_FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** A fresh, empty record. */
export function emptyPlayerState() {
  return { v: PLAYER_STATE_VERSION, worlds: {} };
}

/** True when `key` is a whitelisted world key. */
export function isValidWorldKey(key) {
  return typeof key === 'string' && WORLD_KEY_RE.test(key);
}

function clamp(n, limit) {
  return Math.min(limit, Math.max(-limit, n));
}

/** Wrap an angle to [-PI, PI). */
export function wrapYaw(yaw) {
  if (!Number.isFinite(yaw)) return 0;
  const twoPi = Math.PI * 2;
  let y = yaw % twoPi;
  if (y >= Math.PI) y -= twoPi;
  if (y < -Math.PI) y += twoPi;
  // Avoid -0 leaking into stored JSON comparisons.
  return y === 0 ? 0 : y;
}

/**
 * Validate a pose {x, y, z, yaw?, pitch?}. Coordinates must be
 * finite numbers (clamped to ±COORD_LIMIT); yaw/pitch default to
 * 0 when missing or non-finite, yaw wraps, pitch clamps to
 * straight up/down. Returns a fresh pose or null.
 */
export function sanitizePose(pose) {
  if (!pose || typeof pose !== 'object' || Array.isArray(pose)) return null;
  const { x, y, z } = pose;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  const pitch = Number.isFinite(pose.pitch)
    ? clamp(pose.pitch, Math.PI / 2)
    : 0;
  return {
    x: clamp(x, COORD_LIMIT),
    y: clamp(y, COORD_LIMIT),
    z: clamp(z, COORD_LIMIT),
    yaw: wrapYaw(pose.yaw),
    pitch: pitch === 0 ? 0 : pitch,
  };
}

function sanitizeExtraValue(value, depth) {
  if (value === null) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') return value.slice(0, EXTRA_MAX_STRING);
  if (depth >= EXTRA_MAX_DEPTH) return undefined;
  if (Array.isArray(value)) {
    const out = [];
    for (const item of value.slice(0, EXTRA_MAX_ARRAY)) {
      const sane = sanitizeExtraValue(item, depth + 1);
      out.push(sane === undefined ? null : sane);
    }
    return out;
  }
  if (typeof value === 'object') {
    const out = {};
    let kept = 0;
    for (const [k, v] of Object.entries(value)) {
      if (kept >= EXTRA_MAX_KEYS) break;
      if (EXTRA_FORBIDDEN_KEYS.has(k)) continue;
      const sane = sanitizeExtraValue(v, depth + 1);
      if (sane === undefined) continue;
      out[k] = sane;
      kept += 1;
    }
    return out;
  }
  return undefined; // functions, symbols, undefined, bigint…
}

/**
 * Validate a world's `extra`: a small plain-JSON object. Returns a
 * fresh sanitized object, or undefined when absent/not a plain
 * object/over the serialized size cap.
 */
export function sanitizeExtra(extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra)) return undefined;
  const sane = sanitizeExtraValue(extra, 0);
  if (!sane || Object.keys(sane).length === 0) return undefined;
  try {
    if (JSON.stringify(sane).length > EXTRA_MAX_CHARS) return undefined;
  } catch {
    return undefined;
  }
  return sane;
}

function sanitizeUpdatedAt(value) {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.floor(value), UPDATED_AT_LIMIT);
}

/**
 * Validate one world's entry. Returns a fresh
 * {x, y, z, yaw, pitch, base, updatedAt, extra?} or null when the
 * pose itself is unusable. A bad base becomes null (the pose
 * still stands); a bad updatedAt becomes 0 (oldest, so any real
 * save wins a merge against it).
 */
export function sanitizeWorldEntry(entry) {
  const pose = sanitizePose(entry);
  if (!pose) return null;
  const out = {
    ...pose,
    base: sanitizePose(entry.base),
    updatedAt: sanitizeUpdatedAt(entry.updatedAt),
  };
  const extra = sanitizeExtra(entry.extra);
  if (extra !== undefined) out.extra = extra;
  return out;
}

/**
 * Cap a worlds map at `max` entries, newest updatedAt kept
 * (ties break by key so the result is deterministic). Returns a
 * fresh map ordered newest-first; the input is never mutated.
 */
export function capWorlds(worlds, max = MAX_WORLDS) {
  const entries = Object.entries(worlds || {});
  entries.sort((a, b) => {
    const dt = (b[1].updatedAt || 0) - (a[1].updatedAt || 0);
    if (dt !== 0) return dt;
    return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
  });
  const limit = Number.isFinite(max) && max > 0 ? Math.floor(max) : MAX_WORLDS;
  const out = {};
  for (const [key, entry] of entries.slice(0, limit)) out[key] = entry;
  return out;
}

/**
 * Validate a whole record from any source (localStorage, the
 * account copy, a hand-built object). Always returns a usable
 * {v: 1, worlds} — junk in, empty record out. Unknown fields are
 * dropped; invalid keys/entries are dropped; the cap applies.
 */
export function sanitizePlayerState(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return emptyPlayerState();
  }
  const rawWorlds = record.worlds;
  if (!rawWorlds || typeof rawWorlds !== 'object' || Array.isArray(rawWorlds)) {
    return emptyPlayerState();
  }
  const worlds = {};
  for (const [key, entry] of Object.entries(rawWorlds)) {
    if (!isValidWorldKey(key)) continue;
    const sane = sanitizeWorldEntry(entry);
    if (sane) worlds[key] = sane;
  }
  return { v: PLAYER_STATE_VERSION, worlds: capWorlds(worlds) };
}

/** Parse a stored JSON string (or pass an object through sanitize). */
export function parsePlayerState(raw) {
  if (typeof raw === 'string') {
    if (!raw) return emptyPlayerState();
    try {
      return sanitizePlayerState(JSON.parse(raw));
    } catch {
      return emptyPlayerState();
    }
  }
  return sanitizePlayerState(raw);
}

/** One world's sanitized entry, or null. */
export function getWorldEntry(record, key) {
  if (!isValidWorldKey(key)) return null;
  const sane = sanitizePlayerState(record);
  return sane.worlds[key] || null;
}

/**
 * Merge any number of records, newest entry per world winning
 * (on an updatedAt tie the LATER argument wins, so callers order
 * arguments oldest-source-first). Inputs are sanitized first and
 * never mutated; the cap applies to the result.
 */
export function mergePlayerStates(...records) {
  const worlds = {};
  for (const record of records) {
    const sane = sanitizePlayerState(record);
    for (const [key, entry] of Object.entries(sane.worlds)) {
      const existing = worlds[key];
      if (!existing || entry.updatedAt >= existing.updatedAt) {
        worlds[key] = entry;
      }
    }
  }
  return { v: PLAYER_STATE_VERSION, worlds: capWorlds(worlds) };
}

/**
 * Insert/replace one world's pose, returning a NEW record (the
 * input is never mutated). Options:
 *   base      pose | null — undefined preserves the stored base,
 *             null clears it, a pose replaces it
 *   extra     object | null — same preserve/clear/replace rule
 *   updatedAt ms epoch (default Date.now())
 *   force     write even when the stored entry is newer
 *             (default false: a stale write never clobbers a
 *             newer save from another device)
 * An invalid key or pose returns the sanitized input unchanged.
 */
export function upsertWorldState(record, key, pose, options = {}) {
  const sane = sanitizePlayerState(record);
  if (!isValidWorldKey(key)) return sane;
  const cleanPose = sanitizePose(pose);
  if (!cleanPose) return sane;
  const existing = sane.worlds[key] || null;
  const updatedAt = sanitizeUpdatedAt(
    options.updatedAt === undefined ? Date.now() : options.updatedAt,
  );
  if (existing && !options.force && existing.updatedAt > updatedAt) return sane;

  const entry = {
    ...cleanPose,
    base: options.base === undefined
      ? (existing ? existing.base : null)
      : sanitizePose(options.base),
    updatedAt,
  };
  const extra = options.extra === undefined
    ? (existing ? existing.extra : undefined)
    : sanitizeExtra(options.extra);
  if (extra !== undefined) entry.extra = extra;

  return {
    v: PLAYER_STATE_VERSION,
    worlds: capWorlds({ ...sane.worlds, [key]: entry }),
  };
}

/**
 * The base pose for one entry: the stored base when there is one,
 * else the caller's fallback (the adapter's declared base), else
 * null. Returns a fresh pose copy.
 */
export function basePoseFor(entry, fallbackBase = null) {
  const saneEntry = sanitizeWorldEntry(entry);
  if (saneEntry && saneEntry.base) return { ...saneEntry.base };
  const fallback = sanitizePose(fallbackBase);
  return fallback ? { ...fallback } : null;
}

/**
 * Where "return to base" should send the player in `key`: the
 * stored base for that world, else `fallbackBase` (the adapter's
 * declared base), else null when the world has no known base.
 */
export function returnToBaseTarget(record, key, fallbackBase = null) {
  return basePoseFor(getWorldEntry(record, key), fallbackBase);
}

/**
 * True when two poses are within `epsilon` on every axis/angle
 * (yaw compared wrap-aware, so PI and -PI are the same heading).
 * The client store uses this to skip no-op periodic saves.
 */
export function posesClose(a, b, epsilon = 0.001) {
  const pa = sanitizePose(a);
  const pb = sanitizePose(b);
  if (!pa || !pb) return false;
  const eps = Number.isFinite(epsilon) && epsilon >= 0 ? epsilon : 0.001;
  return (
    Math.abs(pa.x - pb.x) <= eps &&
    Math.abs(pa.y - pb.y) <= eps &&
    Math.abs(pa.z - pb.z) <= eps &&
    Math.abs(wrapYaw(pa.yaw - pb.yaw)) <= eps &&
    Math.abs(pa.pitch - pb.pitch) <= eps
  );
}
