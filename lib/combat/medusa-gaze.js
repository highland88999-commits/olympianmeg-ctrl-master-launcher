// lib/combat/medusa-gaze.js — Medusa's gaze as the SECONDARY
// weapon (Merlin, Dec 28 2026): "GAZE kills character -> turn
// stone statue stays lifeless, no health bar" + "GAZE 10 uses
// per 10 minutes."
//
// Why this module exists: the Dec 27 secondary round gave the
// head a profile (lib/alien-predator/hunt.js: medusa:true,
// damage:0, then-50 m, cone 0.42 — "hosts key on profile.medusa")
// but NO host ever keyed on it. Secondary fire broadcast
// 'olympus:medusa-gaze' to nobody, then fell through to the
// host's generic onFire strike with damage 0: the Demogorgon
// in the footage kept its full health bar, got ENGAGED by the
// 0-damage hit, and fought on as a ghost of a kill that never
// landed. Petrify is not damage — it is a state change, and
// it lives here so every host lands the same one.
//
// The law:
//   · A petrified NPC is a stone statue: hp/shield 0, dead,
//     disengaged, elemental effects cleared, NO health bar,
//     no movement/attack/AI, and it STAYS — no respawn timer
//     is ever scheduled for a statue (hosts must not).
//   · Its soul still goes to the Land of the Dead (the host
//     records the arrival once, for each newly petrified id
//     this module returns — idempotent, never double-counted).
//   · A petrified PLAYER follows the existing soul rules
//     (statue where they fell, wake in the Lake of Fire —
//     lib/nether-realm/medusa.js PETRIFY_RESPAWN); that path
//     is the nether-realm's and is untouched here.
//   · Invulnerable creatures (Sentinel dragons) cannot be
//     petrified; already-dead/petrified ones are never
//     re-killed.
//   · One gaze petrifies up to FIVE targets in the cone
//     (Merlin, Dec 28) — nearest first; a host's locked
//     target counts first, then the cone fills the rest.
//   · Rate limit (Merlin, Dec 28): 10 gaze uses per rolling
//     10 minutes, PER ACCOUNT (Supabase medusa_gaze_uses +
//     spend_medusa_gaze, via POST /api/combat/medusa-gaze —
//     see lib/combat/medusa-gaze-client.js). Firing the gaze
//     IS a use, hit or miss. The window rolls — each use
//     frees its slot 10 minutes after it was spent, never a
//     fixed clock reset. This module is the pure window math
//     both sides share; signed out / offline / SQL not run
//     yet, the same math runs on the device-local window and
//     the orb labels it "this device only" honestly.
//
// Pure: no DOM, no three.js, no storage — node:test imports it
// directly. Cone numbers mirror lib/nether-realm/medusa.js
// (PETRIFY_RANGE_M / PETRIFY_ARC_HALF_RAD): 300 m — the
// same reach as the chain (Merlin, Dec 28; was 50 m) —
// ±24°, pinned equal by the test.

export const GAZE_RANGE_M = 300;
// Merlin, Dec 28 2026: one gaze, up to five statues.
export const GAZE_MAX_STATUES = 5;
export const GAZE_ARC_HALF_RAD = 0.42;
export const GAZE_ARC_COS = Math.cos(GAZE_ARC_HALF_RAD);

// Merlin, Dec 28 2026: 10 uses per rolling 10 minutes.
export const GAZE_MAX_USES = 10;
export const GAZE_WINDOW_MS = 10 * 60 * 1000;
export const GAZE_LIMIT_STORAGE_KEY = 'olympus:medusa-gaze-uses:v1';

// ── The rolling rate limit ───────────────────────────────────

/** Uses still inside the rolling window at `nowMs`, oldest first. */
export function gazeUsesInWindow(uses, nowMs = Date.now()) {
  const now = Number(nowMs) || 0;
  return (Array.isArray(uses) ? uses : [])
    .map((t) => Number(t))
    .filter((t) => Number.isFinite(t) && t > now - GAZE_WINDOW_MS && t <= now)
    .sort((a, b) => a - b)
    .slice(-GAZE_MAX_USES);
}

/**
 * Honest HUD snapshot: how many gazes remain, and when the
 * next slot frees (retryInMs 0 while any remain).
 * label: '7/10' while uses remain, '9:32' countdown at zero.
 */
export function gazeLimitSnapshot(uses, nowMs = Date.now()) {
  const now = Number(nowMs) || 0;
  const live = gazeUsesInWindow(uses, now);
  const remaining = Math.max(0, GAZE_MAX_USES - live.length);
  const retryInMs = remaining > 0 || !live.length
    ? 0
    : Math.max(0, live[0] + GAZE_WINDOW_MS - now);
  return {
    limit: GAZE_MAX_USES,
    windowMs: GAZE_WINDOW_MS,
    used: live.length,
    remaining,
    retryInMs,
    ready: remaining > 0,
    label: remaining > 0
      ? `${remaining}/${GAZE_MAX_USES}`
      : formatGazeCooldown(retryInMs),
  };
}

/** '9:32' / '0:07' — the cooldown the orb face shows at zero. */
export function formatGazeCooldown(ms) {
  const totalSec = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Spend one gaze use. Returns { ok, uses, snapshot } — on
 * refusal `uses` is the pruned window unchanged (nothing is
 * spent, nothing is queued) and snapshot.retryInMs says when
 * the next slot frees.
 */
export function trySpendGazeUse(uses, nowMs = Date.now()) {
  const now = Number(nowMs) || 0;
  const live = gazeUsesInWindow(uses, now);
  if (live.length >= GAZE_MAX_USES) {
    return { ok: false, uses: live, snapshot: gazeLimitSnapshot(live, now) };
  }
  const next = [...live, now];
  return { ok: true, uses: next, snapshot: gazeLimitSnapshot(next, now) };
}

/** Serialize for device-local persistence (a JSON array string). */
export function serializeGazeUses(uses, nowMs = Date.now()) {
  return JSON.stringify(gazeUsesInWindow(uses, nowMs));
}

/** Parse a persisted window; corrupt/future/stale entries drop. */
export function parseGazeUses(raw, nowMs = Date.now()) {
  try {
    return gazeUsesInWindow(JSON.parse(raw || '[]'), nowMs);
  } catch {
    return [];
  }
}

// ── Petrify: the statue state ────────────────────────────────

/** True once a creature is a lifeless stone statue. */
export function isStoneStatue(c) {
  return !!(c && c.petrified);
}

/**
 * A health bar belongs to the living only. A statue never
 * shows one — even if some other path left hp above 0, the
 * bar stays gone (the footage bug, gated twice).
 */
export function showsHealthBar(c) {
  return !!(c && !c.petrified && !c.dead && Number(c.hp) > 0);
}

/** Can the gaze take this creature at all? */
export function canPetrify(c) {
  return !!(c && !c.petrified && !c.dead && !c.invulnerable
    && Number(c.hp) > 0);
}

/**
 * The statue copy of one creature: lifeless, disengaged,
 * effects cleared, frozen where it fell (statuePos /
 * statueHeading when the host knows the live spot). Pure —
 * returns a new object, the input is untouched. Already a
 * statue / dead / invulnerable: returns the input unchanged
 * so callers can tell nothing newly died.
 */
export function petrifyCreature(c, { nowMs = Date.now(), pos = null, heading = null } = {}) {
  if (!canPetrify(c)) return c;
  return {
    ...c,
    hp: 0,
    shield: 0,
    dead: true,
    petrified: true,
    statue: true,
    engaged: false,
    elementalEffects: {},
    lastElementalEvents: [],
    petrifiedAt: Number(nowMs) || 0,
    statuePos: Array.isArray(pos) && pos.length >= 3
      ? [Number(pos[0]) || 0, Number(pos[1]) || 0, Number(pos[2]) || 0]
      : (Array.isArray(c.pos) ? [...c.pos] : null),
    statueHeading: Number.isFinite(heading) ? heading : null,
    respawnAt: 0, // a statue stays — no respawn is scheduled
  };
}

/**
 * Petrify every id in `ids` inside `list`. Returns
 * { list, petrifiedIds } — petrifiedIds names only the NEWLY
 * petrified, so the host records exactly one soul arrival
 * per statue and never double-counts a repeat gaze.
 * positions: optional { [id]: { pos, heading } } live spots.
 */
export function applyGazePetrify(list, ids, { nowMs = Date.now(), positions = {} } = {}) {
  const wanted = new Set((ids || []).map((id) => String(id)));
  const petrifiedIds = [];
  const next = (list || []).map((c) => {
    if (!c || !wanted.has(String(c.id)) || !canPetrify(c)) return c;
    petrifiedIds.push(c.id);
    const spot = positions[c.id] || {};
    return petrifyCreature(c, { nowMs, pos: spot.pos, heading: spot.heading });
  });
  return { list: next, petrifiedIds };
}

/**
 * Living, petrifiable foes inside the gaze cone, nearest
 * first, capped at `limit` — default and ceiling both
 * GAZE_MAX_STATUES (5 statues one hit, Merlin Dec 28; the
 * lair head's upgrade ladder is its own server-side law).
 * Foes are { id, x, z, ...creature } with the holder yaw in
 * the shared walker convention (forward = (-sin, -cos)) —
 * the same geometry as foesInPetrifyCone, plus the living
 * filter the generic strike path was missing: statues and
 * corpses in the cone never soak the gaze.
 */
export function gazeTargetsInCone(px, pz, yaw, foes, limit = GAZE_MAX_STATUES) {
  const max = Math.min(GAZE_MAX_STATUES, Math.max(0, Math.floor(Number(limit) || 0)));
  if (max === 0) return [];
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const out = [];
  for (const f of foes || []) {
    if (!f || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
    if (!canPetrify(f)) continue;
    const dx = f.x - px;
    const dz = f.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > GAZE_RANGE_M || dist < 1e-6) continue;
    if ((fx * dx + fz * dz) / dist < GAZE_ARC_COS) continue;
    out.push({ foe: f, dist });
  }
  out.sort((a, b) => a.dist - b.dist);
  return out.slice(0, max).map((o) => o.foe);
}
