// lib/excalibur/core.js — EXCALIBUR / CAMELOT pure logic
// (Merlin, Dec 19 2026): open-world Camelot, Knights of the Round
// Table; click the hilt in the stone and the ceremony plays:
// walk up, grab, pull it free, and Arthur knights you Defender
// of Camelot and all its subsidiaries; the
// sword rides in the backpack dealing 300% damage (3x the realm's
// base) and shoots lightning at distance through the universal
// ATTACK orb.
//
// Pure and node-safe: no DOM, no three.js, no React. The page owns
// persistence calls (localStorage + the backpack store, which syncs
// to the account profile through /api/ui-state); the scene owns the
// visuals; this module owns the numbers and the decisions.
//
// DAMAGE LAW (Merlin's ruling): Excalibur deals 300% — exactly 3x
// the host realm's base/native damage — wherever it is equipped.
// That scaling lives in the one weapon bridge,
// backpackWeaponProfile (lib/alien-predator/hunt.js), which reads
// isExcaliburEntry + these constants, so every realm's ATTACK orb
// inherits it with no per-realm copy. meta.damage on the backpack
// entry is the display rating at the universal base (20 -> 60).

import {
  addItem,
  sanitizeBackpackRecord,
  setActiveWeapon,
} from '../backpack/backpack.js';
import {
  KNIGHTING_SCROLL_ID,
  knightingScrollItemInput,
} from './knighting-scroll.js';

export const EXCALIBUR_ID = 'excalibur';
export const EXCALIBUR_NAME = 'Excalibur';
export const EXCALIBUR_REALM = 'excalibur';

/** Merlin's ruling: 300% damage = 3x base. Not a derived number. */
export const EXCALIBUR_DAMAGE_MULTIPLIER = 3;
/** The universal combat base (lib/combat/core.js native damage). */
export const EXCALIBUR_BASE_DAMAGE = 20;
/** Display rating stored on the backpack entry: 3 x 20 = 60. */
export const EXCALIBUR_RATED_DAMAGE = EXCALIBUR_BASE_DAMAGE * EXCALIBUR_DAMAGE_MULTIPLIER;
/** Lightning reach in metres (derived: beyond the firearm class
 *  range 38, short of nothing — it is THE distance weapon). */
export const EXCALIBUR_LIGHTNING_RANGE_M = 60;
/** Fire cone for the bolt (derived: firearm-tight, it aims). */
export const EXCALIBUR_LIGHTNING_CONE_RAD = 0.42;
/** Chain: the bolt arcs to up to this many extra foes near the
 *  last struck (derived), each taking half the primary damage. */
export const EXCALIBUR_CHAIN_JUMPS = 3;
export const EXCALIBUR_CHAIN_RADIUS_M = 12;
export const EXCALIBUR_CHAIN_DAMAGE_SCALE = 0.5;

/** The knighting title, persisted on the backpack entry meta and
 *  in localStorage; the profile reads the pack, so the title
 *  follows the account, and the device copy covers signed-out. */
export const KNIGHT_TITLE = 'Defender of Camelot and all its subsidiaries';
/** The title before Merlin's Dec 20 2026 ceremony ruling; device
 *  records carrying it migrate to KNIGHT_TITLE on read. */
export const LEGACY_KNIGHT_TITLE = 'Knight of the Round Table';
export const KNIGHT_STORAGE_KEY = 'olympus:excalibur:knighted:v1';

/** Seconds of holding the PULL orb to draw the sword (the old
 *  cinematic's worthiness hold, kept). */
export const PULL_HOLD_SECONDS = 5.5;
/** How close (m) the walker must stand to the stone to pull. */
export const PULL_RANGE_M = 4.5;

/** Excalibur damage against a realm base: exactly 3x, always. */
export function excaliburDamage(baseDamage) {
  const base = Number(baseDamage);
  const safe = Number.isFinite(base) && base > 0 ? base : EXCALIBUR_BASE_DAMAGE;
  return Math.round(safe * EXCALIBUR_DAMAGE_MULTIPLIER);
}

/** Is this backpack entry Excalibur? Id is the identity; the meta
 *  flag is belt-and-braces for entries minted by older builds. */
export function isExcaliburEntry(entry) {
  if (!entry || entry.kind !== 'weapon') return false;
  return entry.id === EXCALIBUR_ID || !!(entry.meta && entry.meta.excalibur === true);
}

/** The backpack entry input for the sword (createItem stamps the
 *  reticle law; we name the crosshair — it shoots lightning, it
 *  aims like a ranged weapon, not a dot-reticle blade). */
export function excaliburItemInput(source = 'sword-in-the-stone') {
  return {
    id: EXCALIBUR_ID,
    kind: 'weapon',
    name: EXCALIBUR_NAME,
    qty: 1,
    meta: {
      weaponClass: 'blade',
      damage: EXCALIBUR_RATED_DAMAGE,
      damageMultiplier: EXCALIBUR_DAMAGE_MULTIPLIER,
      rarity: 'legendary',
      excalibur: true,
      lightning: true,
      lightningRangeM: EXCALIBUR_LIGHTNING_RANGE_M,
      title: KNIGHT_TITLE,
      reticle: { style: 'crosshair' },
      source: typeof source === 'string' && source ? source : 'sword-in-the-stone',
      blurb: 'Drawn from the stone. 300% damage; shoots lightning at distance.',
    },
  };
}

/** The Excalibur entry in a record, or null. */
export function excaliburEntry(record) {
  const rec = sanitizeBackpackRecord(record);
  return rec.items.find((e) => isExcaliburEntry(e)) || null;
}

export function hasExcalibur(record) {
  return !!excaliburEntry(record);
}

/** The knighting-scroll keepsake entry, or null. */
export function knightingScrollEntry(record) {
  const rec = sanitizeBackpackRecord(record);
  return rec.items.find((e) => e.id === KNIGHTING_SCROLL_ID && e.kind === 'collectible') || null;
}

export function hasKnightingScroll(record) {
  return !!knightingScrollEntry(record);
}

/**
 * Grant the ceremony scroll exactly once. Existing knights heal
 * through this without re-equipping or re-earning the sword.
 */
export function grantKnightingScroll(record) {
  const rec = sanitizeBackpackRecord(record);
  const existing = knightingScrollEntry(rec);
  if (existing) return { record: rec, granted: false, entry: existing };
  const withScroll = addItem(rec, knightingScrollItemInput(), 1);
  const entry = knightingScrollEntry(withScroll);
  return { record: entry ? withScroll : rec, granted: !!entry, entry };
}

/**
 * Knight the traveller in the pack: grant Excalibur exactly once
 * (one sword per user, never a stack — a second pull/reclaim while
 * holding it grants nothing) and equip it in this realm. Pure:
 * record in, { record, granted, entry } out. `granted` is true
 * only when this call minted the sword; equipping happens either
 * way so the ceremony always ends sword-in-hand.
 */
export function grantExcalibur(record, source = 'sword-in-the-stone') {
  const rec = sanitizeBackpackRecord(record);
  const existing = rec.items.find((e) => isExcaliburEntry(e)) || null;
  if (existing) {
    const healed = grantKnightingScroll(rec);
    return {
      record: setActiveWeapon(healed.record, existing.uid, EXCALIBUR_REALM),
      granted: false,
      scrollGranted: healed.granted,
      entry: existing,
    };
  }
  const withSword = addItem(rec, excaliburItemInput(source), 1);
  const entry = withSword.items.find((e) => isExcaliburEntry(e)) || null;
  if (!entry) return { record: rec, granted: false, scrollGranted: false, entry: null };
  const withScroll = grantKnightingScroll(withSword);
  return {
    record: setActiveWeapon(withScroll.record, entry.uid, EXCALIBUR_REALM),
    granted: true,
    scrollGranted: withScroll.granted,
    entry,
  };
}

// ── Knighting title persistence (device copy) ────────────────────
// Shape: { v: 1, title, knightedAt } — sanitize anything into it
// or null. The account copy is the backpack entry itself (meta.
// title + the sword's presence); this is the signed-out mirror and
// the fast read before the pack loads.

export function knightRecord(knightedAtMs) {
  return {
    v: 1,
    title: KNIGHT_TITLE,
    knightedAt: Number.isFinite(knightedAtMs) ? knightedAtMs : null,
  };
}

export function sanitizeKnightRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.title !== KNIGHT_TITLE && raw.title !== LEGACY_KNIGHT_TITLE) return null;
  return knightRecord(Number.isFinite(raw.knightedAt) ? raw.knightedAt : null);
}

export function parseKnightRecord(rawJson) {
  if (typeof rawJson !== 'string' || !rawJson) return null;
  try {
    return sanitizeKnightRecord(JSON.parse(rawJson));
  } catch {
    return null;
  }
}

/**
 * Is this traveller knighted? The pack is the authority when it
 * holds the sword; the device record covers a knight whose sword
 * is not in this pack (removed, or another device pre-sync) — the
 * title is earned once and never un-earned by losing the blade,
 * which is why the stone offers RECLAIM to a titled knight.
 */
export function isKnighted(record, deviceRecord) {
  if (hasExcalibur(record)) return true;
  return !!sanitizeKnightRecord(deviceRecord);
}

// ── The Round Table ──────────────────────────────────────────────
// Arthur + twelve knights seated round the table (positions are
// scene layout: angle around the table in radians, heraldic
// colours for tabard/shield, one line each for the near-knight
// greeting). Merlin stands by the stone. Names are the legend's
// public-domain roster.

export const KNIGHTS = Object.freeze([
  { id: 'arthur', name: 'King Arthur', colour: '#c9a227', accent: '#7a1f1f', line: 'You drew the sword. Defender of Camelot and all its subsidiaries — the realm is yours to guard.' },
  { id: 'lancelot', name: 'Sir Lancelot', colour: '#e8e8f0', accent: '#27408b', line: 'The finest blade in Britain — wield it well.' },
  { id: 'gawain', name: 'Sir Gawain', colour: '#1f6b3a', accent: '#c9a227', line: 'Courage, friend. The Green Knight sends regards.' },
  { id: 'percival', name: 'Sir Percival', colour: '#7a1f1f', accent: '#e8e8f0', line: 'I sought the Grail. You found the sword.' },
  { id: 'galahad', name: 'Sir Galahad', colour: '#f2ead8', accent: '#7a1f1f', line: 'Pure of heart, steady of hand.' },
  { id: 'bors', name: 'Sir Bors', colour: '#27408b', accent: '#e8e8f0', line: 'A seat at the table is earned, never given.' },
  { id: 'tristan', name: 'Sir Tristan', colour: '#0f4c5c', accent: '#c9a227', line: 'Cornwall hears of this day already.' },
  { id: 'gareth', name: 'Sir Gareth', colour: '#5b3a8e', accent: '#e8e8f0', line: 'Kitchen knight to Round Table — same road as you.' },
  { id: 'geraint', name: 'Sir Geraint', colour: '#8e5b2a', accent: '#1f6b3a', line: 'Enid sends her blessing, champion.' },
  { id: 'bedivere', name: 'Sir Bedivere', colour: '#3a3f4a', accent: '#c9a227', line: 'One day the lake will ask for it back. Not today.' },
  { id: 'kay', name: 'Sir Kay', colour: '#6b1f4c', accent: '#e8e8f0', line: 'Hmph. The stone chose. Who am I to argue?' },
  { id: 'lamorak', name: 'Sir Lamorak', colour: '#14532d', accent: '#7a1f1f', line: 'Second only to Lancelot — and now, perhaps, to you.' },
  { id: 'gaheris', name: 'Sir Gaheris', colour: '#1f3a6b', accent: '#c9a227', line: 'Orkney stands with Camelot.' },
]);

export const MERLIN_NPC = Object.freeze({
  id: 'merlin',
  name: 'Merlin',
  colour: '#27408b',
  accent: '#e8e8f0',
  line: 'The hilt waits in the stone. Click it, and mean it — the worthy pull is known by its ease.',
  knightedLine: 'Defender of Camelot and all its subsidiaries. The lightning answers to your hand now — ATTACK orb, at any distance.',
});

/** Hostiles for the ATTACK orb: Mordred's raiders patrol outside
 *  the courtyard (derived counts/HP; respawn keeps the field
 *  honest). Training dummies stand by the lists for safe practice. */
export const RAIDER_COUNT = 6;
export const RAIDER_HP = 120; // two full Excalibur bolts at base 20 (60+60)
export const DUMMY_COUNT = 4;
export const DUMMY_HP = 180;

// ── Targeting + chain (pure) ─────────────────────────────────────

/**
 * Pick the foe a shot hits: nearest living target inside range and
 * inside the aim cone around the forward vector. targets =
 * [{ id, x, z, hp }]; forward = { x, z } (unit). Returns the
 * target or null. The scene passes its live roster; other realms
 * keep their own targeting — this is Camelot's.
 */
export function pickTarget({ player, forward, targets, rangeM, coneRad }) {
  if (!player || !forward) return null;
  const range = Number.isFinite(rangeM) && rangeM > 0 ? rangeM : EXCALIBUR_LIGHTNING_RANGE_M;
  const cone = Number.isFinite(coneRad) && coneRad > 0 ? coneRad : EXCALIBUR_LIGHTNING_CONE_RAD;
  const minDot = Math.cos(cone);
  let best = null;
  let bestDist = Infinity;
  for (const t of Array.isArray(targets) ? targets : []) {
    if (!t || !(t.hp > 0)) continue;
    const dx = t.x - player.x;
    const dz = t.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist > range || dist < 0.001) continue;
    const dot = (dx * forward.x + dz * forward.z) / dist;
    if (dot < minDot) continue;
    if (dist < bestDist) { best = t; bestDist = dist; }
  }
  return best;
}

/**
 * The lightning chain from a struck primary: arcs to the nearest
 * living foes within EXCALIBUR_CHAIN_RADIUS_M of the last struck,
 * up to EXCALIBUR_CHAIN_JUMPS extra, never re-striking. Returns
 * [{ target, damage }] in strike order, primary first at full
 * damage, chained at EXCALIBUR_CHAIN_DAMAGE_SCALE of it.
 */
export function lightningChain({ primary, targets, damage }) {
  if (!primary) return [];
  const full = Math.max(0, Math.round(Number(damage) || 0));
  const chainDamage = Math.round(full * EXCALIBUR_CHAIN_DAMAGE_SCALE);
  const struck = new Set([primary.id]);
  const out = [{ target: primary, damage: full }];
  let last = primary;
  for (let jump = 0; jump < EXCALIBUR_CHAIN_JUMPS; jump += 1) {
    let next = null;
    let nextDist = Infinity;
    for (const t of Array.isArray(targets) ? targets : []) {
      if (!t || !(t.hp > 0) || struck.has(t.id)) continue;
      const dist = Math.hypot(t.x - last.x, t.z - last.z);
      if (dist <= EXCALIBUR_CHAIN_RADIUS_M && dist < nextDist) {
        next = t;
        nextDist = dist;
      }
    }
    if (!next) break;
    struck.add(next.id);
    out.push({ target: next, damage: chainDamage });
    last = next;
  }
  return out;
}
