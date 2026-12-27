// lib/combat/thanos-snap.js — Thanos snap law (Merlin Dec 20
// 2026 night): "Thanos should have a snap move where he snaps
// his gauntlet and kills half of the characters in the world
// he is currently in, but he still has to obey by the 40 kills
// per 10 minute rule lol".
//
// THE LAW, exactly as Merlin called it:
//   - The snap chooses HALF the characters in the current
//     world (floor(n/2) — never more than half; Thanos himself
//     is never in the pool).
//   - Soul heat still rules: 40 kills per trailing 10 minutes
//     (lib/soul-control/constants.js FURY_THRESHOLD /
//     FURY_WINDOW_MS — Omega Fury). The snap can only kill
//     inside the remaining allowance. Chosen souls beyond the
//     allowance are PROTECTED — the gauntlet cannot take them,
//     they shimmer and live. Exact counts always reported.
//   - Zero allowance: the snap FIZZLES — sparks, no deaths,
//     exact reason and when allowance returns.
//   - Landing the 40th kill in the window trips Omega Fury:
//     the Sentinels are dispatched (host executes the existing
//     dispatchMurderDrones consequence — Lake of Fire).
//   - Every snapped soul goes through the ghost chain
//     (recordSoulArrival in the host) — Land of the Dead, same
//     as any kill. No soul is deleted from existence.
// DERIVED (flagged for Merlin to ratify): the 5-minute gauntlet
// cooldown between snaps. Everything else is Merlin's numbers.
import { FURY_THRESHOLD, FURY_WINDOW_MS } from '../soul-control/constants.js';

export const SNAP_COOLDOWN_MS = 5 * 60 * 1000; // derived, ratify
export const SNAP_STORAGE_KEY = 'olympus:thanos-snap:last:v1';

export function isThanosCharacter(characterId, characterName = '') {
  const key = `${characterId || ''} ${characterName || ''}`.toLowerCase();
  return /thanos/.test(key);
}

// Deterministic seeded shuffle (mulberry32) so a snap's choice
// is reproducible in tests; the host seeds with Date.now().
function seededShuffle(ids, seed) {
  const out = [...ids];
  let a = (Number(seed) || 0) >>> 0;
  const rand = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Pure snap plan.
 *   characters — [{ id, name }] every character in the current
 *     world EXCLUDING Thanos (host builds the registry).
 *   killTimes — the user's counted kill timestamps (soul
 *     control state); the trailing-window count sets allowance.
 *   lastSnapAt — ms of the previous snap (cooldown).
 *   now, seed — clock + choice seed.
 * Returns exact counts and id lists:
 *   { ok, fizzle, reason, total, chosen, allowance, windowKills,
 *     killIds, protectedIds, survivorIds, furyWillTrip,
 *     cooldownRemainingMs, allowanceReturnsAt, message }
 */
export function snapPlan({
  characters = [],
  killTimes = [],
  lastSnapAt = 0,
  now = Date.now(),
  seed = now,
} = {}) {
  const pool = (Array.isArray(characters) ? characters : [])
    .filter((c) => c && c.id != null && !isThanosCharacter(c.id, c.name));
  const total = pool.length;
  const chosen = Math.floor(total / 2); // half, never more
  const inWindow = (Array.isArray(killTimes) ? killTimes : [])
    .map(Number).filter((t) => t > now - FURY_WINDOW_MS && t <= now)
    .sort((a, b) => a - b);
  const windowKills = inWindow.length;
  const allowance = Math.max(0, FURY_THRESHOLD - windowKills);
  // When the oldest in-window kill ages out, one allowance
  // returns; full allowance when the newest ages out.
  const allowanceReturnsAt = windowKills > 0 ? inWindow[0] + FURY_WINDOW_MS : null;
  const cooldownRemainingMs = Math.max(0, SNAP_COOLDOWN_MS - (now - (Number(lastSnapAt) || 0)));
  const base = {
    total, chosen, allowance, windowKills,
    killIds: [], protectedIds: [], survivorIds: pool.map((c) => c.id),
    furyWillTrip: false, cooldownRemainingMs, allowanceReturnsAt,
  };
  if (cooldownRemainingMs > 0 && lastSnapAt) {
    return {
      ...base, ok: false, fizzle: true, reason: 'cooldown',
      message: `The gauntlet is still cooling — snap ready in ${Math.ceil(cooldownRemainingMs / 1000)}s.`,
    };
  }
  if (total === 0) {
    return {
      ...base, ok: false, fizzle: true, reason: 'empty-world',
      message: 'The snap echoes through an empty world — no characters here to take.',
    };
  }
  if (chosen === 0) {
    return {
      ...base, ok: false, fizzle: true, reason: 'half-of-one',
      message: `Only ${total} character here — half of ${total} is none. The snap fizzles.`,
    };
  }
  if (allowance === 0) {
    const backIn = allowanceReturnsAt ? Math.ceil((allowanceReturnsAt - now) / 1000) : 0;
    return {
      ...base, ok: false, fizzle: true, reason: 'soul-heat-cap',
      message: `Soul heat cap: ${windowKills}/${FURY_THRESHOLD} kills in 10 minutes. ` +
        `The gauntlet fizzles — ${chosen} chosen, 0 taken, all ${chosen} protected. ` +
        `Allowance returns in ${backIn}s.`,
    };
  }
  const order = seededShuffle(pool.map((c) => c.id), seed);
  const chosenIds = order.slice(0, chosen);
  const killIds = chosenIds.slice(0, allowance);
  const protectedIds = chosenIds.slice(allowance);
  const survivorIds = order.slice(chosen);
  const furyWillTrip = windowKills + killIds.length >= FURY_THRESHOLD;
  const message = protectedIds.length > 0
    ? `SNAP — ${killIds.length} of ${total} turn to dust. Soul heat protects ${protectedIds.length} ` +
      `(${windowKills + killIds.length}/${FURY_THRESHOLD} in 10 minutes).`
    : `SNAP — ${killIds.length} of ${total} turn to dust. ` +
      `Soul heat ${windowKills + killIds.length}/${FURY_THRESHOLD} in 10 minutes.`;
  return {
    ...base, ok: true, fizzle: false, reason: null,
    killIds, protectedIds, survivorIds, furyWillTrip,
    message: furyWillTrip
      ? `${message} OMEGA FURY — the Sentinels are dispatched.`
      : message,
  };
}

// ── every-realm host contract (Merlin Dec 27 2026) ────────────────
// The snap is available in EVERY realm, not just the Skyscraper.
// ControlsCore mounts the universal host (components/combat/
// ThanosSnap.jsx UniversalThanosSnap) whenever the traveller IS
// Thanos. The host owns the law (half, soul heat, cooldown, ghost
// chain); the realm owns its characters and answers the registry
// request synchronously on the house bus:
//
//   window.addEventListener('olympus:thanos-registry', (e) => {
//     if (e.detail.world !== 'my-realm') return;
//     e.detail.characters.push({ id, name, kind, pos: [x,y,z],
//       onDust: () => { /* this character turns to dust */ } });
//   });
//
// After the snap the host also broadcasts
// 'olympus:thanos-dusted' { world, killIds, protectedIds,
// survivorIds, message } so scenes without an onDust callback can
// still react. A realm that answers nothing snaps an empty world
// and the toast says so honestly — nobody is faked.
export const SNAP_REGISTRY_EVENT = 'olympus:thanos-registry';
export const SNAP_DUSTED_EVENT = 'olympus:thanos-dusted';

/** Sanitize registry entries a realm pushed: id required, deduped. */
export function sanitizeSnapRegistry(entries) {
  const seen = new Set();
  const out = [];
  for (const c of Array.isArray(entries) ? entries : []) {
    if (!c || c.id == null) continue;
    const id = String(c.id);
    if (seen.has(id) || isThanosCharacter(id, c.name)) continue;
    seen.add(id);
    out.push({
      id,
      name: typeof c.name === 'string' && c.name ? c.name : 'Character',
      kind: typeof c.kind === 'string' && c.kind ? c.kind : 'character',
      pos: Array.isArray(c.pos) && c.pos.length >= 3
        ? c.pos.slice(0, 3).map((n) => Number(n) || 0) : null,
      onDust: typeof c.onDust === 'function' ? c.onDust : null,
    });
  }
  return out;
}
