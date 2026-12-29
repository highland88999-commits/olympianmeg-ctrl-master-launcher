// lib/combat/medusa-statues.js — persistent NPC statues
// (Merlin, Dec 28 2026): "statues happen but aren't
// persistent; should be; only any player attacking one and
// making a direct hit makes it crumble into pieces, stay on
// ground 3 seconds, then pieces disappear."
//
// The gap this closes: the gaze (lib/combat/medusa-gaze.js)
// petrifies NPCs in a host session only — leave Skyscraper
// and the Demogorgon statue is gone. Player/shade statues in
// Hades already persist (supabase/medusa.sql, Nov 15), but
// medusa_statues.victim_user_id is NOT NULL, so a creature
// with no account could never be recorded, and no realm but
// hades was ever written. supabase/medusa-statues-persist.sql
// (RAN Dec 28 2026 on Merlin's green light, verified: nullable
// victim, creature_kind, heading, crumbled_at/crumbled_by,
// RLS public-read) extends that table, so creature statues
// stand on the shared account record. Only signed out /
// offline do hosts keep statues on the device, labelled
// device-only (lib/combat/medusa-statues-client.js) — never
// silently pretending they are shared, and never blaming a
// SQL file that already ran (Merlin, Dec 28 evening: the
// stale banner said exactly that).
//
// The law:
//   · A statue stands lifeless, no health bar, across
//     sessions, until crumbled. No expiry, no despawn.
//   · ONLY a player's DIRECT hit crumbles it: a miss, an
//     area/splash effect, an elemental tick, the gaze itself
//     (already stone), or a creature's attack never does.
//   · On the direct hit the statue becomes pieces on the
//     ground for exactly STATUE_CRUMBLE_MS (3 s), then the
//     pieces disappear. The server crumble record is written
//     at the hit, so leaving during those 3 s cannot bring
//     the statue back next session.
//
// Pure: no DOM, no three.js, no storage — node:test imports
// it directly. Hosts own rendering and device storage.

export const STATUE_CRUMBLE_MS = 3000;
export const STATUE_API_PATH = '/api/medusa/creature-statues';
// The device-only label names the REAL reason: signed out, or
// the shared record unreachable. The persist SQL ran Dec 28
// 2026 — no banner may claim otherwise.
export const STATUE_DEVICE_NOTE =
  'This statue is on this device only — sign in and statues '
  + 'stand for everyone.';
export const STATUE_OFFLINE_NOTE =
  'This statue is on this device only for now — the shared '
  + 'record could not be reached.';
// The label is a notice, not a wall: hosts clear it after
// this long so it never sits covering the realm.
export const STATUE_NOTE_MS = 6000;
export const STATUE_MAX_PER_GAZE = 5;

const REALM_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const KIND_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;

export function cleanStatueRealm(raw) {
  const realm = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return REALM_RE.test(realm) ? realm : null;
}

export function cleanCreatureKind(raw) {
  const kind = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return KIND_RE.test(kind) ? kind : null;
}

function cleanAppearance(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  if (typeof raw.color === 'string') out.color = raw.color.slice(0, 16);
  if (typeof raw.characterId === 'string') out.characterId = raw.characterId.slice(0, 80);
  const kind = cleanCreatureKind(raw.creature_kind);
  if (kind) out.creature_kind = kind;
  return out;
}

/**
 * The DB row for one petrified creature (no account — the
 * victim is an NPC). Returns null when the record could not
 * stand honestly: no realm, no creature kind, no finite
 * place. petrifier_user_id is filled by the server from the
 * caller's session, never trusted from the client.
 */
export function creatureStatueRow({
  realm, creatureKind, name, pos, x, y, z, heading, appearance,
  petrifierName,
} = {}) {
  const cleanRealm = cleanStatueRealm(realm);
  const kind = cleanCreatureKind(creatureKind)
    || cleanCreatureKind(appearance && appearance.creature_kind);
  const px = Array.isArray(pos) ? Number(pos[0]) : Number(x);
  const py = Array.isArray(pos) ? Number(pos[1]) : Number(y);
  const pz = Array.isArray(pos) ? Number(pos[2]) : Number(z);
  if (!cleanRealm || !kind) return null;
  if (!Number.isFinite(px) || !Number.isFinite(pz)) return null;
  return {
    victim_user_id: null,
    victim_name: typeof name === 'string' && name ? name.slice(0, 24) : 'Creature',
    victim_appearance: { ...cleanAppearance(appearance), creature_kind: kind },
    petrifier_user_id: null, // server stamps the caller
    petrifier_name: typeof petrifierName === 'string' && petrifierName
      ? petrifierName.slice(0, 24) : 'Traveller',
    realm: cleanRealm,
    creature_kind: kind,
    x: px,
    y: Number.isFinite(py) ? py : 0,
    z: pz,
    heading: Number.isFinite(heading) ? heading : null,
    crumbled_at: null,
    crumbled_by: null,
  };
}

/**
 * Coerce a server/device statue row into a renderable statue,
 * or null. A crumbled statue never renders again — that is
 * what makes the crumble stick across sessions. The shape is
 * the host creature shape (hp 0, dead, petrified, statuePos)
 * so existing statue rendering + no-health-bar gates apply
 * unchanged.
 */
export function sanitizeCreatureStatue(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.crumbled_at) return null;
  const realm = cleanStatueRealm(raw.realm);
  const appearance = raw.victim_appearance && typeof raw.victim_appearance === 'object'
    ? raw.victim_appearance : {};
  const kind = cleanCreatureKind(raw.creature_kind)
    || cleanCreatureKind(appearance.creature_kind);
  const x = Number(raw.x);
  const z = Number(raw.z);
  if (!realm || !kind || !Number.isFinite(x) || !Number.isFinite(z)) return null;
  const y = Number.isFinite(Number(raw.y)) ? Number(raw.y) : 0;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null;
  if (!id) return null;
  return {
    id,
    statueId: id,
    realm,
    creature_kind: kind,
    name: typeof raw.victim_name === 'string' && raw.victim_name
      ? raw.victim_name.slice(0, 24) : 'Creature',
    victim_name: typeof raw.victim_name === 'string' && raw.victim_name
      ? raw.victim_name.slice(0, 24) : 'Creature',
    victim_appearance: cleanAppearance(appearance),
    petrifier_user_id: raw.petrifier_user_id != null ? String(raw.petrifier_user_id) : null,
    petrifier_name: typeof raw.petrifier_name === 'string' && raw.petrifier_name
      ? raw.petrifier_name.slice(0, 24) : 'Traveller',
    x, y, z,
    pos: [x, y, z],
    statuePos: [x, y, z],
    heading: Number.isFinite(raw.heading) ? raw.heading : null,
    statueHeading: Number.isFinite(raw.heading) ? raw.heading : null,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : null,
    // Lifeless by construction: no hp, no bar, no AI, no respawn.
    hp: 0,
    maxHp: 0,
    shield: 0,
    maxShield: 0,
    dead: true,
    petrified: true,
    statue: true,
    engaged: false,
    elementalEffects: {},
    respawnAt: 0,
  };
}

/**
 * The crumble rule (Merlin, Dec 28): only a player attacking
 * and making a DIRECT hit crumbles a statue. Misses, area /
 * splash effects, and non-player attackers never do — the
 * host must name the hit direct (its own target pick landed
 * on this statue); silence is not a direct hit.
 */
export function directHitCrumblesStatue({
  hit, direct, aoe, splash, area, attackerKind,
} = {}) {
  if (hit !== true || direct !== true) return false;
  if (aoe || splash || area) return false;
  if (attackerKind != null && attackerKind !== 'player') return false;
  return true;
}

/**
 * Where a statue is in its crumble: 'standing' before the
 * direct hit, 'pieces' on the ground for exactly
 * STATUE_CRUMBLE_MS after it, 'gone' from then on.
 */
export function crumblePhase(statue, nowMs = Date.now()) {
  const at = statue && Number(statue.crumblingAtMs);
  if (!Number.isFinite(at) || at <= 0) return 'standing';
  const elapsed = Number(nowMs) - at;
  if (elapsed < 0) return 'pieces';
  return elapsed < STATUE_CRUMBLE_MS ? 'pieces' : 'gone';
}

export function crumblePiecesRemainingMs(statue, nowMs = Date.now()) {
  const at = statue && Number(statue.crumblingAtMs);
  if (!Number.isFinite(at) || at <= 0) return 0;
  return Math.max(0, STATUE_CRUMBLE_MS - (Number(nowMs) - at));
}

/**
 * Merge statue lists (device + server), server rows winning
 * on id, crumbled/tombstoned ids dropped, duplicates gone.
 * Order: oldest first, so a host renders a stable set.
 */
export function mergeCreatureStatues(lists, crumbledIds = []) {
  const gone = new Set((crumbledIds || []).map(String));
  const byId = new Map();
  for (const list of lists || []) {
    for (const raw of list || []) {
      const s = sanitizeCreatureStatue(raw);
      if (!s || gone.has(s.id)) continue;
      byId.set(s.id, s);
    }
  }
  return [...byId.values()].sort((a, b) => {
    const ta = a.created_at || '';
    const tb = b.created_at || '';
    return ta < tb ? -1 : ta > tb ? 1 : (a.id < b.id ? -1 : 1);
  });
}

// ── Device fallback state ────────────────────────────────────
// Signed out / offline, statues live on the
// device, labelled. Tombstones (crumbledIds) remember a
// crumble the server could not be told about, so a statue
// crumbled on this device stays gone on this device even
// while the shared record still stands for everyone else.

export function statueDeviceStorageKey(realm) {
  return `olympus:medusa-statues:${cleanStatueRealm(realm) || 'unknown'}:v1`;
}

export function serializeStatueDeviceState({ statues = [], crumbledIds = [] } = {}) {
  return JSON.stringify({
    statues: mergeCreatureStatues([statues], crumbledIds),
    crumbledIds: [...new Set((crumbledIds || []).map(String))].slice(-200),
  });
}

export function parseStatueDeviceState(raw) {
  try {
    const parsed = JSON.parse(raw || '{}');
    const crumbledIds = Array.isArray(parsed.crumbledIds)
      ? parsed.crumbledIds.map(String) : [];
    return {
      statues: mergeCreatureStatues([parsed.statues || []], crumbledIds),
      crumbledIds,
    };
  } catch {
    return { statues: [], crumbledIds: [] };
  }
}

/**
 * The direct-hit pick every host shares: the nearest STANDING
 * statue inside the attack's own range + facing cone — the
 * same geometry the host uses to pick a living foe, so a
 * statue crumbles only when the attack would have landed on
 * it directly. Crumbling pieces are never re-hit. Returns
 * { statue, dist } or null (a miss — nothing crumbles).
 * heading convention: forward = (-sin, -cos), as the gaze.
 */
export function pickStatueDirectHit(statues, {
  x, z, heading, rangeM, dotMin = 0.55,
} = {}) {
  const px = Number(x); const pz = Number(z);
  const range = Number(rangeM);
  if (!Number.isFinite(px) || !Number.isFinite(pz)
    || !Number.isFinite(range) || range <= 0) return null;
  const fx = -Math.sin(Number(heading) || 0);
  const fz = -Math.cos(Number(heading) || 0);
  let best = null;
  for (const s of statues || []) {
    if (!s || s.crumblingAtMs) continue;
    const sp = Array.isArray(s.statuePos) ? s.statuePos : s.pos;
    const sx = sp ? Number(sp[0]) : Number(s.x);
    const sz = sp ? Number(sp[2]) : Number(s.z);
    if (!Number.isFinite(sx) || !Number.isFinite(sz)) continue;
    const dx = sx - px; const dz = sz - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > range) continue;
    const dot = dist < 0.01 ? 1 : (dx * fx + dz * fz) / dist;
    if (dot < dotMin) continue;
    if (!best || dist < best.dist) best = { statue: s, dist };
  }
  return best;
}
