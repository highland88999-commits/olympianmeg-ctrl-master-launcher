// lib/land-of-the-dead/spirits.js — KILL SPIRITS, ACQUIRE SOULS +
// PER-HELLSCAPE COPIES (Merlin's canon, built Dec 12, 2026).
//
// Canon: everything killed in any realm is sent to the Land of the
// Dead on top of respawns (lib/land-of-the-dead/souls.js arrivals);
// access is the floor drop only; the floor is visible ashen ground,
// walkable, infinite (lib/land-of-the-dead/world.js); souls render
// from the server soul ledger (public.soul_arrivals, RAN Dec 3);
// kill spirits to acquire souls; every hellscape gets its OWN copy.
//
// WHAT WAS MISSING (checked Dec 12, not assumed): the fields were
// walk-among only — no weapon, no FIRE orb, no way to kill a spirit
// or acquire a soul — and every floor drop landed in one shared
// field with no copy identity. This module is the missing loop,
// pure and node-testable; the page/scene wire it.
//
// PER-HELLSCAPE COPY (reversible reading, flagged for Merlin): the
// copy is named by the realm you dropped from (?from=<key>, the
// floor-drop origin). Each copy keeps its OWN acquired-soul count
// and its OWN taken-spirit state on this device, and wears its
// hellscape's own transit hue (lib/portal/realms.js — nothing
// invented). The arrivals pool stays shared: everything killed
// anywhere is sent here, so every copy's field holds the same dead;
// what differs per copy is what YOU have taken from it. Arriving
// with no origin (a shared link) lands in The Fields, the unowned
// copy. If Merlin meant each copy to hold only its own realm's
// dead, that is a filter on origin — one line here, his call.
//
// ACQUIRED SOULS ARE DEVICE-LOCAL, and bank into the server soul
// BALANCE ledger (supabase/souls.sql ran Dec 15) through
// POST /api/land-of-the-dead/bank when signed in — the server reads
// the ledger's already-banked total per copy and credits only the
// delta, so nothing here fake-credits a balance. No price, cap, or
// limit is invented: a
// taken spirit re-forms after SPIRIT_RETURN_MS so the field never
// empties, and the acquired count only ever grows by one per kill.
//
// Pure: no DOM, no React, no THREE. Storage is guarded localStorage
// (absent in node — functions still compute, just don't persist).

import { PORTAL_REALMS } from '../portal/realms.js';
import { forward, soulPlacementFor } from './world.js';

/**
 * Derived numbers for the spirit hunt — ALL flagged for Merlin
 * (old: no hunt existed, so every number here is new).
 *   fireRangeM: how far a shot reaches.
 *   fireConeDeg: half-angle of the aim cone around where you look;
 *     the nearest spirit inside it takes the hit.
 *   damagePerHit: one FIRE press, one hit.
 *   spiritHp: hits to dissipate, by death kind — a fallen boss
 *     holds together longer than a demo-bat.
 *   spiritReturnMs: a taken spirit re-forms in the field after
 *     this long (the dead cannot be emptied out of their own land).
 */
export const LOTD_SPIRIT_NUMBERS = Object.freeze({
  fireRangeM: 30,
  fireConeDeg: 25,
  damagePerHit: 1,
  spiritHp: Object.freeze({ creature: 1, user: 1, monster: 2, demogorgon: 3, boss: 5 }),
  spiritReturnMs: 10 * 60 * 1000,
});

/** Hits a spirit of this kind takes before it dissipates. */
export function spiritHpFor(kind) {
  const hp = LOTD_SPIRIT_NUMBERS.spiritHp[kind];
  return Number.isFinite(hp) ? hp : LOTD_SPIRIT_NUMBERS.spiritHp.creature;
}

// --- per-hellscape copies ---------------------------------------------------

/** The unowned copy: arriving with no floor-drop origin. */
export const LOTD_DEFAULT_COPY = Object.freeze({
  key: 'the-fields',
  label: 'The Fields',
  hue: '#bfe8d8',
  side: null,
  isHellscape: false,
});

/**
 * Non-portal origins that still name their own copy (Dec 15, 2026):
 * Blade Runner's zombie dead arrive with origin 'blade-runner'.
 * It is NOT a PORTAL_REALMS entry on purpose — that registry is
 * the hub portals (cards, graphics, floor drops, the 24 count);
 * adding a city world there would spawn a hub portal door. This
 * map names the Land-of-Dead copy only, in the world's own neon.
 */
export const LOTD_EXTRA_ORIGIN_COPIES = Object.freeze({
  'blade-runner': Object.freeze({
    key: 'blade-runner',
    label: 'Blade Runner',
    hue: '#00e5ff',
    side: null,
    isHellscape: false,
  }),
});

/**
 * The copy of the Land of the Dead under a realm: the realm you
 * dropped from names it, its own transit hue tints it. Unknown or
 * missing origins land in The Fields. side 'nether'/'both' realms
 * are the hellscapes; heaven realms get their own copy the same
 * way (their floor drops already exist — lib/world/floor-drop.js).
 */
export function copyForOrigin(originKey) {
  const extra = LOTD_EXTRA_ORIGIN_COPIES[originKey];
  if (extra) return { ...extra };
  const realm = PORTAL_REALMS.find((r) => r.key === originKey);
  if (!realm) return { ...LOTD_DEFAULT_COPY };
  return {
    key: realm.key,
    label: realm.label,
    hue: realm.hue,
    side: realm.side,
    isHellscape: realm.side === 'nether' || realm.side === 'both',
  };
}

/** Every copy there is: one per portal realm, plus The Fields. */
export function allCopies() {
  return [
    ...PORTAL_REALMS.map((r) => copyForOrigin(r.key)),
    ...Object.keys(LOTD_EXTRA_ORIGIN_COPIES).map((k) => copyForOrigin(k)),
    { ...LOTD_DEFAULT_COPY },
  ];
}

// --- acquired souls + taken spirits (device-local, per copy) ----------------

export const ACQUIRED_KEY_PREFIX = 'olympus:land-of-the-dead:acquired:v1:';

export function acquiredKeyFor(copyKey) {
  return `${ACQUIRED_KEY_PREFIX}${copyKey || LOTD_DEFAULT_COPY.key}`;
}

/** Empty hunt state for a copy. */
export function emptyHuntState() {
  return { acquired: 0, taken: {}, wounded: {} };
}

function cleanHuntState(raw) {
  if (!raw || typeof raw !== 'object') return emptyHuntState();
  const taken = {};
  if (raw.taken && typeof raw.taken === 'object') {
    for (const [id, at] of Object.entries(raw.taken)) {
      if (Number.isFinite(Number(at)) && Number(at) > 0) taken[id] = Number(at);
    }
  }
  const wounded = {};
  if (raw.wounded && typeof raw.wounded === 'object') {
    for (const [id, hits] of Object.entries(raw.wounded)) {
      if (Number.isFinite(Number(hits)) && Number(hits) > 0) wounded[id] = Number(hits);
    }
  }
  return {
    acquired: Number.isFinite(Number(raw.acquired)) && Number(raw.acquired) > 0
      ? Math.floor(Number(raw.acquired))
      : 0,
    taken,
    wounded,
  };
}

/** This copy's hunt state from the device (empty when none). */
export function readHuntState(copyKey) {
  try {
    if (typeof localStorage === 'undefined') return emptyHuntState();
    const raw = localStorage.getItem(acquiredKeyFor(copyKey));
    return raw ? cleanHuntState(JSON.parse(raw)) : emptyHuntState();
  } catch {
    return emptyHuntState();
  }
}

/** Persist this copy's hunt state (guarded; returns the state). */
export function writeHuntState(copyKey, state) {
  const clean = cleanHuntState(state);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(acquiredKeyFor(copyKey), JSON.stringify(clean));
    }
  } catch { /* storage unavailable — the hunt still counts in memory */ }
  return clean;
}

/**
 * Is this spirit standing in the field right now? A taken spirit
 * is gone until it re-forms (spiritReturnMs after the kill).
 */
export function spiritStanding(state, soulId, now = Date.now()) {
  const takenAt = state && state.taken ? state.taken[soulId] : undefined;
  if (!Number.isFinite(Number(takenAt))) return true;
  return now - Number(takenAt) >= LOTD_SPIRIT_NUMBERS.spiritReturnMs;
}

/** The souls currently standing in this copy's field. */
export function standingSouls(souls, state, now = Date.now()) {
  return (Array.isArray(souls) ? souls : []).filter(
    (s) => s && s.id && spiritStanding(state, s.id, now),
  );
}

// --- the shot ---------------------------------------------------------------

/**
 * Where each standing soul stands, for aiming: the same
 * deterministic anchor the scene renders (soulPlacementFor).
 */
export function spiritTargets(souls, state, now = Date.now()) {
  // Capped at 40 to match the scene's SOUL_FIGURE_CAP: a spirit
  // you cannot see is a spirit you cannot shoot.
  return standingSouls(souls, state, now).slice(0, 40).map((soul, i) => {
    const place = soulPlacementFor(soul, i);
    return { id: soul.id, kind: soul.kind, name: soul.name, x: place.x, z: place.z };
  });
}

/**
 * Pick the spirit a shot hits: the nearest standing spirit within
 * fireRangeM and inside the aim cone around the walker's look
 * (yaw, three.js convention — forward(yaw) from world.js).
 * Returns the target (with distance) or null for a clean miss.
 */
export function pickSpiritTarget(player, targets) {
  if (!player || !Array.isArray(targets)) return null;
  const look = forward(Number(player.yaw) || 0);
  const cosCone = Math.cos((LOTD_SPIRIT_NUMBERS.fireConeDeg * Math.PI) / 180);
  let best = null;
  for (const t of targets) {
    const dx = t.x - player.x;
    const dz = t.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist > LOTD_SPIRIT_NUMBERS.fireRangeM || dist < 0.001) continue;
    const dot = (dx * look.x + dz * look.z) / dist;
    if (dot < cosCone) continue;
    if (!best || dist < best.distance) best = { ...t, distance: dist };
  }
  return best;
}

/**
 * Land one hit on a spirit. Pure: returns { state, killed,
 * hitsLeft }. A kill acquires exactly one soul, marks the spirit
 * taken (it re-forms after spiritReturnMs), and clears its wounds.
 */
export function hitSpirit(state, target, now = Date.now()) {
  const next = cleanHuntState(state);
  if (!target || !target.id) return { state: next, killed: false, hitsLeft: 0 };
  const hits = (next.wounded[target.id] || 0) + LOTD_SPIRIT_NUMBERS.damagePerHit;
  const hp = spiritHpFor(target.kind);
  if (hits >= hp) {
    delete next.wounded[target.id];
    next.taken[target.id] = now;
    next.acquired += 1;
    return { state: next, killed: true, hitsLeft: 0 };
  }
  next.wounded[target.id] = hits;
  return { state: next, killed: false, hitsLeft: hp - hits };
}

/**
 * One FIRE press, end to end: aim from the walker's pose, hit the
 * nearest spirit in the cone. Returns { state, target, killed,
 * hitsLeft } — target null means the shot found only ash.
 */
export function fireAtSpirits({ player, souls, state, now = Date.now() } = {}) {
  const current = cleanHuntState(state);
  const target = pickSpiritTarget(player, spiritTargets(souls, current, now));
  if (!target) return { state: current, target: null, killed: false, hitsLeft: 0 };
  const hit = hitSpirit(current, target, now);
  return { state: hit.state, target, killed: hit.killed, hitsLeft: hit.hitsLeft };
}
