// lib/combat/target-lock.js — UNIVERSAL TARGET LOCK (Merlin,
// Dec 23 2026: "Can you add target targeting or target
// locking?"). One law every realm shares, grapple-pattern:
// the LOCK orb lives in the universal combat set
// (components/combat/AttackOrbCombat.jsx), the state machine
// lives in useCombatMode, and each host scene supplies its
// lockable targets through a frame provider — either the
// getLockFrame option or registerTargetProvider(realm, fn).
// No provider = no candidates = the orb honestly finds
// nothing; it never invents a target.
//
// The law:
//  · Tap LOCK: acquire the best target — alive, hostile (or
//    explicitly lockable), inside acquire range, scored by
//    angle from camera forward first, distance second, so
//    the thing you are looking at wins over a nearer thing
//    behind you.
//  · Tap again: cycle to the next-best target. Cycling past
//    the last one releases the lock (one orb, no trap).
//  · The lock HOLDS through movement and camera drags — it
//    is the user's explicit opt-in, so the soft camera ease
//    toward the target (dampLockLook, capped turn rate) is
//    requested, never the ricochet recenter the camera law
//    forbids. Dragging still looks freely; the ease only
//    pulls at the capped rate while locked.
//  · The lock DROPS honestly when the target dies, leaves
//    break range, or vanishes from the host's candidates.
//    It never silently jumps to a stranger — re-tap to
//    acquire the next one.
//  · FIRE while locked stamps profile.targetLock (id, name,
//    position, distance, lead aim point + direction) so the
//    host strike resolves against the locked target even
//    outside the facing cone — the character turns to it.
//  · Shift+T releases, T taps the orb (desktop parity).
//
// Pure: no DOM, no React, no THREE. Node tests drive it
// directly. Heading convention matches camera-law: forward
// is (-sin yaw, -cos yaw), so yaw to a point is
// atan2(-dx, -dz).

import { wrapYaw, clampPitch } from '../world/camera-law.js';

/** Acquire reach (m): looking at it and inside this, it locks. */
export const LOCK_ACQUIRE_RANGE_M = 60;
/** Break reach (m): hysteresis — a lock holds a little past
 * acquire range so edge targets don't flicker on/off. */
export const LOCK_BREAK_RANGE_M = 75;
/** Acquire cone half-angle (rad) from camera forward. Wide:
 * the score prefers centre-screen, the cone only refuses
 * what is plainly behind the user. */
export const LOCK_ACQUIRE_CONE_RAD = 1.25; // ~72°
/** Soft camera ease cap while locked (rad/s) — fast enough
 * to track a strafing target, slow enough to never whip. */
export const LOCK_CAMERA_TURN_RAD_S = 3.2;
/** LOCK orb placement: inner column above GRAPPLE, clear of
 * ATTACK/REALM/saber row at 390x660 and 390x844 (pinned). */
export const LOCK_ORB = Object.freeze({ right: 98, bottom: 312, size: 56 });

export const LOCK_EVENTS = Object.freeze({
  change: 'olympus:target-lock',
});

function posOf(c) {
  if (!c) return null;
  const p = c.pos || c.position || c;
  if (Array.isArray(p)) {
    return p.length >= 3 && p.every((v) => Number.isFinite(v))
      ? { x: p[0], y: p[1], z: p[2] } : null;
  }
  if (Number.isFinite(p.x) && Number.isFinite(p.z)) {
    return { x: p.x, y: Number.isFinite(p.y) ? p.y : 0, z: p.z };
  }
  return null;
}

/** Normalise one host candidate, or null if it can't lock. */
export function normalizeCandidate(c) {
  if (!c || c.id == null) return null;
  const pos = posOf(c);
  if (!pos) return null;
  const alive = c.alive !== false
    && !(Number.isFinite(c.hp) && c.hp <= 0)
    && !c.dead;
  // Hostile by default; friendlies/neutrals lock only when the
  // host explicitly marks them lockable (training dummies,
  // invulnerable sentinels the user may target but not hurt).
  const lockable = c.lockable === true
    || (c.hostile !== false && c.friendly !== true);
  return {
    id: String(c.id),
    name: typeof c.name === 'string' && c.name ? c.name : 'Target',
    pos,
    vel: posOf({ pos: c.vel || c.velocity }) || { x: 0, y: 0, z: 0 },
    heightM: Number.isFinite(c.heightM) ? c.heightM : 1.8,
    hp: Number.isFinite(c.hp) ? c.hp : null,
    maxHp: Number.isFinite(c.maxHp) ? c.maxHp : null,
    alive,
    lockable,
    invulnerable: !!c.invulnerable,
    element: c.element || null,
  };
}

/** Aim point on a candidate: chest height, not feet. */
export function lockAimPoint(candidate) {
  const c = normalizeCandidate(candidate) || candidate;
  if (!c || !c.pos) return null;
  return { x: c.pos.x, y: c.pos.y + c.heightM * 0.62, z: c.pos.z };
}

/**
 * Score every lockable candidate from a frame
 * { player:{x,y,z}, cameraYaw, cameraPitch? }.
 * Returns [{ candidate, distanceM, angleRad, score }] best
 * first. Angle dominates (looking at it wins), distance
 * breaks ties; beyond acquire range or outside the cone is
 * refused unless opts.wide (validation of a held lock).
 */
export function scoreCandidates(frame, candidates, opts = {}) {
  const player = frame && posOf(frame.player || frame);
  if (!player) return [];
  const yaw = Number.isFinite(frame.cameraYaw) ? frame.cameraYaw
    : (Number.isFinite(frame.heading) ? frame.heading : 0);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const range = opts.wide ? LOCK_BREAK_RANGE_M : LOCK_ACQUIRE_RANGE_M;
  const cone = opts.wide ? Math.PI : LOCK_ACQUIRE_CONE_RAD;
  const out = [];
  for (const raw of candidates || []) {
    const c = normalizeCandidate(raw);
    if (!c || !c.alive || !c.lockable) continue;
    const dx = c.pos.x - player.x, dz = c.pos.z - player.z;
    const dy = (c.pos.y + c.heightM * 0.62) - (player.y + 1.6);
    const flat = Math.hypot(dx, dz);
    const distanceM = Math.hypot(flat, dy);
    if (distanceM > range) continue;
    const dot = flat < 0.01 ? 1 : (dx * fx + dz * fz) / flat;
    const angleRad = Math.acos(Math.max(-1, Math.min(1, dot)));
    if (angleRad > cone) continue;
    out.push({
      candidate: c,
      distanceM,
      angleRad,
      score: angleRad * 2 + distanceM / LOCK_ACQUIRE_RANGE_M,
    });
  }
  out.sort((a, b) => a.score - b.score
    || a.distanceM - b.distanceM
    || String(a.candidate.id).localeCompare(String(b.candidate.id)));
  return out;
}

/** Best acquire target from a frame, or null. */
export function acquireTarget(frame, candidates) {
  const scored = scoreCandidates(frame, candidates);
  return scored.length ? scored[0] : null;
}

/**
 * LOCK orb tap state machine. state: { targetId, seenIds }
 * (seenIds = ids already cycled through this lock session).
 * Returns { action: 'acquire'|'cycle'|'release'|'none',
 *           targetId, seenIds, scored }.
 * Tap with no lock acquires; tap locked cycles to the next
 * best not yet seen; cycling past the last releases.
 */
export function lockOrbTap(state, frame, candidates) {
  const scored = scoreCandidates(frame, candidates);
  const currentId = state && state.targetId ? String(state.targetId) : null;
  if (!currentId) {
    if (!scored.length) {
      return { action: 'none', targetId: null, seenIds: [], scored };
    }
    const id = scored[0].candidate.id;
    return { action: 'acquire', targetId: id, seenIds: [id], scored };
  }
  const seen = new Set((state.seenIds || []).map(String));
  seen.add(currentId);
  const next = scored.find((s) => !seen.has(s.candidate.id));
  if (next) {
    seen.add(next.candidate.id);
    return {
      action: 'cycle',
      targetId: next.candidate.id,
      seenIds: [...seen],
      scored,
    };
  }
  return { action: 'release', targetId: null, seenIds: [], scored };
}

/**
 * Validate a held lock against a fresh frame. Returns
 * { held, reason, scored } — reason 'dead' | 'range' |
 * 'gone' when it drops. A held lock ignores the acquire
 * cone (the target may circle behind) but not break range.
 */
export function validateLock(targetId, frame, candidates) {
  if (!targetId) return { held: false, reason: 'none', scored: null };
  const raw = (candidates || []).find(
    (c) => c && String(c.id) === String(targetId));
  if (!raw) return { held: false, reason: 'gone', scored: null };
  const c = normalizeCandidate(raw);
  if (!c || !c.alive) return { held: false, reason: 'dead', scored: null };
  const scored = scoreCandidates(frame, [raw], { wide: true });
  if (!scored.length) return { held: false, reason: 'range', scored: null };
  return { held: true, reason: null, scored: scored[0] };
}

/** Desired camera look (yaw/pitch) from eye to aim point. */
export function lockLook(eye, aimPoint) {
  const e = posOf(eye), a = posOf(aimPoint);
  if (!e || !a) return null;
  const dx = a.x - e.x, dy = a.y - e.y, dz = a.z - e.z;
  const flat = Math.hypot(dx, dz);
  return {
    yaw: wrapYaw(Math.atan2(-dx, -dz)),
    pitch: clampPitch(Math.atan2(dy, Math.max(flat, 0.01))),
    distanceM: Math.hypot(flat, dy),
  };
}

/**
 * Ease the live look toward the locked target at the capped
 * turn rate, shortest arc. The user's drag target is the
 * host's business; this only answers "where should the
 * camera lean this frame while locked".
 */
export function dampLockLook(current, desired, dt, rate = LOCK_CAMERA_TURN_RAD_S) {
  if (!current || !desired) return current;
  const step = rate * Math.max(0, Math.min(0.1, Number(dt) || 0));
  const dyaw = wrapYaw(desired.yaw - current.yaw);
  const dpitch = clampPitch(desired.pitch) - current.pitch;
  const clampStep = (v) => Math.max(-step, Math.min(step, v));
  return {
    ...current,
    yaw: wrapYaw(current.yaw + clampStep(dyaw)),
    pitch: clampPitch(current.pitch + clampStep(dpitch)),
  };
}

/**
 * Lead aim point for a moving target: where it will be when
 * a projectile at speedMps arrives (one iteration — honest
 * approximation, named as such). Melee (no speed) aims true.
 */
export function lockLeadPoint(eye, candidate, speedMps) {
  const aim = lockAimPoint(candidate);
  const e = posOf(eye);
  if (!aim || !e) return aim;
  const c = normalizeCandidate(candidate);
  const speed = Number(speedMps);
  if (!c || !Number.isFinite(speed) || speed <= 0) return aim;
  const dist = Math.hypot(aim.x - e.x, aim.y - e.y, aim.z - e.z);
  const t = dist / speed;
  return {
    x: aim.x + c.vel.x * t,
    y: aim.y + c.vel.y * t,
    z: aim.z + c.vel.z * t,
  };
}

/** Unit aim direction eye -> point. */
export function lockAimDirection(eye, point) {
  const e = posOf(eye), p = posOf(point);
  if (!e || !p) return null;
  const dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.01) return { x: 0, y: 0, z: -1 };
  return { x: dx / len, y: dy / len, z: dz / len };
}

/**
 * Project the aim point to screen fractions (0..1) for the
 * lock bracket, from eye + camera yaw/pitch + vertical fov.
 * Behind the camera returns visible:false (the bracket
 * hides; the LOCK orb still names the target).
 */
export function projectLockMarker(frame, candidate, { fovDeg = 62, aspect = 0.5 } = {}) {
  const eye = frame && posOf(frame.eye || frame.player || frame);
  const aim = lockAimPoint(candidate);
  if (!eye || !aim) return { x: 0.5, y: 0.5, visible: false, behind: true };
  const yaw = Number.isFinite(frame.cameraYaw) ? frame.cameraYaw : 0;
  const pitch = Number.isFinite(frame.cameraPitch) ? frame.cameraPitch : 0;
  // Camera basis (camera-law convention).
  const f = {
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
  };
  const r = { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) };
  const u = {
    x: r.y * f.z - r.z * f.y,
    y: r.z * f.x - r.x * f.z,
    z: r.x * f.y - r.y * f.x,
  };
  const d = { x: aim.x - eye.x, y: aim.y - eye.y, z: aim.z - eye.z };
  const zc = d.x * f.x + d.y * f.y + d.z * f.z;
  if (zc <= 0.1) return { x: 0.5, y: 0.5, visible: false, behind: true };
  const xc = d.x * r.x + d.y * r.y + d.z * r.z;
  const yc = d.x * u.x + d.y * u.y + d.z * u.z;
  const tanV = Math.tan((fovDeg * Math.PI / 180) / 2);
  const tanH = tanV * Math.max(0.2, aspect);
  const x = 0.5 + (xc / zc) / (2 * tanH);
  const y = 0.5 - (yc / zc) / (2 * tanV);
  return {
    x, y,
    visible: x >= -0.05 && x <= 1.05 && y >= -0.05 && y <= 1.05,
    behind: false,
  };
}

/**
 * The profile stamp FIRE carries while locked. Hosts resolve
 * their strike against targetLock.id first (character turns
 * to it, cone waived inside weapon range), falling back to
 * their facing-cone pick when there is no lock.
 */
export function targetLockStamp(frame, scored, { projectileSpeedMps = null } = {}) {
  if (!scored || !scored.candidate) return null;
  const c = scored.candidate;
  const eye = frame && posOf(frame.eye || frame.player || frame);
  const aimPoint = lockAimPoint(c);
  const leadPoint = lockLeadPoint(eye, c, projectileSpeedMps);
  return {
    id: c.id,
    name: c.name,
    position: { ...c.pos },
    aimPoint,
    leadPoint,
    aimDirection: lockAimDirection(eye, leadPoint),
    distanceM: scored.distanceM,
    angleRad: scored.angleRad,
    invulnerable: c.invulnerable,
    element: c.element,
  };
}

// ---- Host bridge: frame providers + current lock registry ----
// A host scene registers ONE provider per realm returning
// { player, eye?, cameraYaw, cameraPitch?, fovDeg?, aspect?,
//   candidates: [...] } each call. useCombatMode reads it;
// camera hosts read getCurrentLock(realm) per frame and ease
// with dampLockLook toward lockLook(eye, aimPoint).

const providers = new Map();
const currentLocks = new Map();

export function registerTargetProvider(realm, fn) {
  if (!realm || typeof fn !== 'function') return () => {};
  providers.set(String(realm), fn);
  return () => {
    if (providers.get(String(realm)) === fn) providers.delete(String(realm));
  };
}

export function targetFrameFor(realm) {
  const fn = providers.get(String(realm));
  if (!fn) return null;
  try {
    const frame = fn();
    return frame && Array.isArray(frame.candidates) ? frame : null;
  } catch {
    return null; // a broken provider finds nothing, never crashes combat
  }
}

export function setCurrentLock(realm, lock) {
  if (!realm) return;
  if (lock && lock.id) currentLocks.set(String(realm), lock);
  else currentLocks.delete(String(realm));
}

export function getCurrentLock(realm) {
  return currentLocks.get(String(realm)) || null;
}
