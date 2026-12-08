// lib/ships/orbs.js — MEMORY ORBS ABOARD SHIPS (ship console
// programming + memory orbs round, Merlin Dec 8, 2026).
//
// A place aboard each ship for the Blade Runner memory orbs: the
// ship's own glass cabinet (model: lib/ships/interiors.js — one
// cabinet per ship, beside the main console, 6 indents). The user
// carries orbs in the backpack (kind 'memory-orb') and places them
// aboard from the ship console; taking one back returns it to the
// pack. A MOVE, not a copy: the orb leaves the pack when it goes
// aboard and leaves the cabinet when it comes back. The Vault's
// copy semantics (taking a copy, original stays in its indent,
// uploader notified) belong to the Vault in Ana Stelline's lab —
// design only, Merlin's word — not to this ship cabinet.
//
// Device-local first, like the pod claims (lib/ships/pods.js) and
// the fleet (lib/ships/fleet.js): the aboard-orbs live in
// localStorage on this device. No SQL, no API routes. Pure except
// for the localStorage read/write, which are guarded.
//
// An orb entry: { id, title, creator, createdAtMs, memoryType }.
// The title is the memory's name (the label carries it); the
// creator is who made it ('' when unknown — the label omits the
// "by" line rather than inventing a name); createdAtMs is the
// creation timestamp (stamped when the memory is made); memoryType
// is 'video' | 'photo' | 'text' | 'audio' | '' (unknown).

import { SHIP_INTERIORS, SHIP_ORB_CABINET_SLOTS } from './interiors.js';

/** localStorage key for the orbs aboard ships (device-local). */
export const SHIP_ORBS_STORAGE_KEY = 'ships:memory-orbs:v1';

/** The most orbs one ship's cabinet holds (6 indents — the
 *  build-side call for this round, reversible if Merlin says
 *  otherwise). */
export const MAX_ORBS_ABOARD = SHIP_ORB_CABINET_SLOTS;

/** The orb's size aboard a ship (m) — the build-side call for
 *  this round, reversible if Merlin says otherwise: a clear glass
 *  sphere 0.14 m in radius with the starburst 0.09 m glowing
 *  inside it (the Memory Vault plan's orb — surface is clear
 *  glass, never texture). */
export const ORB_RADIUS = 0.14;
export const ORB_INNER_RADIUS = 0.09;

/** The memory types an orb can carry ('' = unknown). */
export const MEMORY_ORB_TYPES = ['video', 'photo', 'text', 'audio'];

/** An empty ship-orbs store. */
export function emptyShipOrbs() {
  return { v: 1, aboard: [] };
}

/** Clean one orb entry; null when it cannot name an orb at all. */
export function sanitizeOrb(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 80) : null;
  const title = typeof raw.title === 'string' && raw.title ? raw.title.slice(0, 90) : null;
  if (!id || !title) return null;
  return {
    id,
    title,
    creator: typeof raw.creator === 'string' ? raw.creator.slice(0, 60) : '',
    createdAtMs: Number.isFinite(raw.createdAtMs) ? raw.createdAtMs : 0,
    memoryType: MEMORY_ORB_TYPES.includes(raw.memoryType) ? raw.memoryType : '',
  };
}

/** True when the raw value is a ship-orbs store shape. */
export function isShipOrbsShape(raw) {
  return !!raw && typeof raw === 'object' && Array.isArray(raw.aboard);
}

/** Clean a raw save into a ship-orbs store; unknown ship ids and
 *  malformed orbs are dropped; one entry per orb per ship (the
 *  first wins); a ship keeps at most MAX_ORBS_ABOARD. */
export function sanitizeShipOrbs(raw) {
  const entries = isShipOrbsShape(raw) ? raw.aboard : [];
  const clean = [];
  const seen = new Set();
  const perShip = {};
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    if (!SHIP_INTERIORS[entry.shipId]) continue;
    const orb = sanitizeOrb(entry.orb);
    if (!orb) continue;
    const key = `${entry.shipId}:${orb.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    perShip[entry.shipId] = (perShip[entry.shipId] || 0) + 1;
    if (perShip[entry.shipId] > MAX_ORBS_ABOARD) continue;
    clean.push({
      shipId: entry.shipId,
      orb,
      placedAtMs: Number.isFinite(entry.placedAtMs) ? entry.placedAtMs : Date.now(),
    });
  }
  return { v: 1, aboard: clean };
}

/** Load the orbs aboard ships from localStorage; empty when absent or broken. */
export function loadShipOrbs() {
  try {
    if (typeof localStorage === 'undefined') return emptyShipOrbs();
    const raw = localStorage.getItem(SHIP_ORBS_STORAGE_KEY);
    if (!raw) return emptyShipOrbs();
    return sanitizeShipOrbs(JSON.parse(raw));
  } catch {
    return emptyShipOrbs();
  }
}

/** Save the orbs aboard ships to localStorage; silent when storage is unavailable. */
export function saveShipOrbs(store) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SHIP_ORBS_STORAGE_KEY, JSON.stringify(sanitizeShipOrbs(store)));
  } catch {
    // storage unavailable — the aboard-orbs just won't persist on-device
  }
}

/** The orbs aboard one ship (in placement order), or []. */
export function orbsAboard(store, shipId) {
  const clean = sanitizeShipOrbs(store);
  return clean.aboard.filter((e) => e.shipId === shipId).map((e) => e.orb);
}

/** True when the ship's cabinet holds this orb already. */
export function isOrbAboard(store, shipId, orbId) {
  return orbsAboard(store, shipId).some((o) => o.id === orbId);
}

/** True when the ship's cabinet is full (no free indent). */
export function isCabinetFull(store, shipId) {
  return orbsAboard(store, shipId).length >= MAX_ORBS_ABOARD;
}

/** Place an orb aboard a ship (it leaves the backpack — the
 *  console removes the pack item after this returns). Returns
 *  { store } or { error } ('unknown-ship' | 'cabinet-full' |
 *  'already-aboard' | 'bad-orb'). */
export function placeOrbAboard(store, shipId, orb, nowMs = Date.now()) {
  if (!SHIP_INTERIORS[shipId]) return { error: 'unknown-ship' };
  const cleanOrb = sanitizeOrb(orb);
  if (!cleanOrb) return { error: 'bad-orb' };
  const clean = sanitizeShipOrbs(store);
  if (isOrbAboard(clean, shipId, cleanOrb.id)) return { error: 'already-aboard' };
  if (isCabinetFull(clean, shipId)) return { error: 'cabinet-full' };
  return {
    store: {
      v: 1,
      aboard: [...clean.aboard, { shipId, orb: cleanOrb, placedAtMs: nowMs }],
    },
  };
}

/** Take an orb back off a ship (it returns to the backpack — the
 *  console re-adds the pack item after this returns). Returns
 *  { store, orb } or { error: 'not-aboard' }. */
export function takeOrbBack(store, shipId, orbId) {
  const clean = sanitizeShipOrbs(store);
  const found = clean.aboard.find((e) => e.shipId === shipId && e.orb.id === orbId);
  if (!found) return { error: 'not-aboard' };
  return {
    store: {
      v: 1,
      aboard: clean.aboard.filter((e) => !(e.shipId === shipId && e.orb.id === orbId)),
    },
    orb: found.orb,
  };
}

// ── Backpack bridge ──────────────────────────────────────────────
// The backpack item for an orb (kind 'memory-orb', lib/backpack/
// backpack.js): the item's name IS the title (the label carries
// it), and the meta carries the creator, the creation timestamp
// and the memory type — the same three things the Vault plan's
// label rule names.

/** The backpack item input for an orb entry (for addMemoryOrbItem). */
export function orbItemFor(orb) {
  const clean = sanitizeOrb(orb);
  if (!clean) return null;
  return {
    kind: 'memory-orb',
    id: clean.id,
    name: clean.title,
    meta: {
      title: clean.title,
      creator: clean.creator,
      createdAtMs: clean.createdAtMs,
      memoryType: clean.memoryType,
    },
  };
}

/** The orb entry for a backpack item (for placing aboard), or null
 *  when the item is not a memory orb. */
export function memoryOrbFromItem(entry) {
  if (!entry || entry.kind !== 'memory-orb') return null;
  return sanitizeOrb({
    id: entry.id,
    title: (entry.meta && entry.meta.title) || entry.name,
    creator: entry.meta && entry.meta.creator,
    createdAtMs: entry.meta && entry.meta.createdAtMs,
    memoryType: entry.meta && entry.meta.memoryType,
  });
}

// ── Labels ───────────────────────────────────────────────────────
// The label rule (Memory Vault plan): timestamp + memory name +
// creator name. The 3D label carries the title big; the byline
// carries the creator and the date (the "by" part drops when the
// creator is unknown — never invented).

/** "Dec 8, 2026" for a ms timestamp ('' when there is none). */
export function formatOrbDate(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  try {
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

/** { title, byline } for an orb's label — byline is "by {creator}
 *  · {date}", with the "by" part dropped when the creator is
 *  unknown and the date dropped when there is none. */
export function orbLabel(orb) {
  const clean = sanitizeOrb(orb);
  if (!clean) return { title: '', byline: '' };
  const date = formatOrbDate(clean.createdAtMs);
  const parts = [];
  if (clean.creator) parts.push(`by ${clean.creator}`);
  if (date) parts.push(date);
  return { title: clean.title, byline: parts.join(' · ') };
}
