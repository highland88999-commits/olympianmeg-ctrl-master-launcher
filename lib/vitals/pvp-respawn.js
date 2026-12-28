// lib/vitals/pvp-respawn.js — PvP death respawn law (Merlin
// Dec 28 2026): a player killed by ANOTHER PLAYER respawns
// 400 m away from the kill spot, in the SAME realm, with no
// reload. The heat system is a different death entirely
// (Sentinel dragons / Omega Fury / Ice Dragon hunt -> Land of
// the Dead / Lake of Fire) and is NEVER rerouted here: an
// explicitly heat-tagged killing blow stays heat even if a
// player hit the victim moments before.
//
// Killer attribution (the universal vitals pool carried none):
// every damage call may now carry an attribution —
//   { sourceKind: 'player', killerId, killerLabel, realm,
//     killSpot: {x,y,z}, killerPos: {x,y,z}, weaponClass }
// sourceKind values that are NOT a player kill: 'heat',
// 'sentinel', 'sentinel-dragon', 'ice-dragon', 'omega-fury',
// 'murder-drone', 'creature', 'environment', 'self'.
// An unattributed/environment death shortly after a player hit
// is credited to that player (knocked off a cliff counts);
// an explicitly non-player killing blow never is.
//
// Pure logic only — the browser executor that actually moves
// the player through the realm's world adapter (getPose/
// setPose, no reload) is lib/vitals/pvp-respawn-client.js.

/** Merlin's ruling: respawn this far from the kill spot. */
export const PVP_RESPAWN_DISTANCE_M = 400;
/** Derived (flagged for Merlin to ratify): an unattributed
 * death this soon after a player hit still credits the player. */
export const PLAYER_KILL_CREDIT_MS = 10000;
/** Derived: ring candidates tried before the never-trap fallback. */
export const PVP_RESPAWN_TRIES = 72;

export const HEAT_SOURCE_KINDS = new Set([
  'heat', 'sentinel', 'sentinel-dragon', 'sentinels',
  'ice-dragon', 'omega-fury', 'murder-drone', 'murder-drones',
  'lake-of-fire', 'land-of-the-dead',
]);
export const NON_PLAYER_SOURCE_KINDS = new Set([
  ...HEAT_SOURCE_KINDS, 'creature', 'environment', 'self',
  'npc', 'fall', 'drown', 'system',
]);

const finite = (v) => (Number.isFinite(v) ? v : null);
const cleanStr = (v, max) => (typeof v === 'string' && v.trim()
  ? v.trim().slice(0, max) : null);

export function sanitizePoint(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const x = finite(Number(raw.x));
  const z = finite(Number(raw.z));
  if (x === null || z === null) return null;
  return { x, y: finite(Number(raw.y)) ?? 0, z };
}

/**
 * Normalize a damage attribution from any caller shape:
 * {sourceKind|kind, killerId|attackerId|byId, killerLabel|
 * attackerLabel, realm, killSpot|point|victimPos, killerPos|
 * attackerPos, weaponClass, selfId}. Returns null when the
 * caller carried no attribution at all.
 */
export function sanitizeAttribution(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const kind = cleanStr(raw.sourceKind || raw.kind, 32);
  const killerId = cleanStr(raw.killerId || raw.attackerId || raw.byId, 128);
  if (!kind && !killerId) return null;
  return {
    // A bare killerId with no kind is a player hit by contract:
    // only player-damage callers know a killer id.
    kind: kind ? kind.toLowerCase() : 'player',
    killerId,
    killerLabel: cleanStr(raw.killerLabel || raw.attackerLabel, 80),
    realm: cleanStr(raw.realm, 120),
    killSpot: sanitizePoint(raw.killSpot || raw.victimPos || raw.point),
    killerPos: sanitizePoint(raw.killerPos || raw.attackerPos),
    weaponClass: cleanStr(raw.weaponClass, 48),
    selfId: cleanStr(raw.selfId, 128),
  };
}

/** True only for a genuine other-player attribution. */
export function isPlayerAttribution(attr) {
  if (!attr || attr.kind !== 'player' || !attr.killerId) return false;
  if (attr.selfId && attr.killerId === attr.selfId) return false;
  return true;
}

/**
 * Classify a death. `attribution` is the killing blow's
 * (sanitized or raw); `lastPlayerHit` is the most recent
 * player hit {killerId, killerLabel, realm, at, killSpot,
 * killerPos} recorded by the vitals pool.
 * Returns { deathKind: 'player'|'heat'|'other', killerId,
 * killerLabel, realm, killSpot, killerPos, credited } —
 * credited=true when the recent-hit window, not the blow
 * itself, named the killer.
 */
export function classifyDeath({ attribution = null, lastPlayerHit = null, now = Date.now() } = {}) {
  const attr = sanitizeAttribution(attribution);
  if (attr && HEAT_SOURCE_KINDS.has(attr.kind)) {
    return { deathKind: 'heat', killerId: null, killerLabel: null,
      realm: attr.realm, killSpot: attr.killSpot, killerPos: null, credited: false };
  }
  if (isPlayerAttribution(attr)) {
    return { deathKind: 'player', killerId: attr.killerId,
      killerLabel: attr.killerLabel, realm: attr.realm,
      killSpot: attr.killSpot, killerPos: attr.killerPos, credited: false };
  }
  if (attr && NON_PLAYER_SOURCE_KINDS.has(attr.kind)) {
    return { deathKind: 'other', killerId: null, killerLabel: null,
      realm: attr.realm, killSpot: attr.killSpot, killerPos: null, credited: false };
  }
  // Unattributed killing blow: credit a recent player hit.
  const hit = lastPlayerHit && typeof lastPlayerHit === 'object' ? lastPlayerHit : null;
  if (hit && hit.killerId && Number.isFinite(hit.at)
    && now - hit.at >= 0 && now - hit.at <= PLAYER_KILL_CREDIT_MS
    && !(attr && attr.selfId && hit.killerId === attr.selfId)) {
    return { deathKind: 'player', killerId: hit.killerId,
      killerLabel: cleanStr(hit.killerLabel, 80),
      realm: (attr && attr.realm) || cleanStr(hit.realm, 120),
      killSpot: (attr && attr.killSpot) || sanitizePoint(hit.killSpot),
      killerPos: sanitizePoint(hit.killerPos), credited: true };
  }
  return { deathKind: 'other', killerId: null, killerLabel: null,
    realm: attr ? attr.realm : null,
    killSpot: attr ? attr.killSpot : null, killerPos: null, credited: false };
}

/**
 * Pick the respawn point: exactly `distance` metres (horizontal)
 * from the kill spot, same realm (the caller never navigates).
 * Direction prefers straight away from the killer, then walks
 * the ring by golden angle so repeated kills never stack the
 * victim on one predictable spot. Optional host hooks:
 *   groundYAt(x, z) -> y|null   (safe-ground height)
 *   isSafeGround(x, z) -> bool  (reject water/void/inside rock)
 * No barriers, no clamps: the ring is never shrunk toward the
 * kill spot. If every candidate is unsafe the away-from-killer
 * point still stands (safeGround:false) — the victim lands
 * 400 m out and can simply walk/BASE away; nothing traps them.
 */
export function pvpRespawnPoint({
  killSpot, killerPos = null, distance = PVP_RESPAWN_DISTANCE_M,
  groundYAt = null, isSafeGround = null, rand = Math.random,
  tries = PVP_RESPAWN_TRIES,
} = {}) {
  const spot = sanitizePoint(killSpot);
  if (!spot) return null;
  const dist = Number.isFinite(distance) && distance > 0
    ? distance : PVP_RESPAWN_DISTANCE_M;
  const killer = sanitizePoint(killerPos);
  let baseAngle;
  if (killer && (killer.x !== spot.x || killer.z !== spot.z)) {
    baseAngle = Math.atan2(spot.z - killer.z, spot.x - killer.x);
  } else {
    baseAngle = (typeof rand === 'function' ? rand() : Math.random()) * Math.PI * 2;
  }
  const golden = Math.PI * (3 - Math.sqrt(5));
  let fallback = null;
  const n = Math.max(1, Math.floor(tries) || PVP_RESPAWN_TRIES);
  for (let i = 0; i < n; i += 1) {
    const angle = baseAngle + i * golden;
    const x = spot.x + Math.cos(angle) * dist;
    const z = spot.z + Math.sin(angle) * dist;
    let safe = true;
    if (typeof isSafeGround === 'function') {
      try { safe = isSafeGround(x, z) !== false; } catch { safe = true; }
    }
    let y = spot.y;
    if (typeof groundYAt === 'function') {
      try {
        const gy = groundYAt(x, z);
        if (Number.isFinite(gy)) y = gy;
      } catch { /* host height unknown — kill-spot height stands */ }
    }
    const candidate = {
      x, y, z, angle,
      distanceM: Math.hypot(x - spot.x, z - spot.z),
      safeGround: safe,
    };
    if (!fallback) fallback = candidate;
    if (safe) return candidate;
  }
  return { ...fallback, safeGround: false };
}
