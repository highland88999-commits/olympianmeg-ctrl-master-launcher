// lib/alien-predator/shared.js — shared pure logic for the Alien,
// Predator and Crossover worlds. No three, no React, no browser APIs:
// node-testable. Deterministic where a seed is supplied.
import { reportContactHole } from '../combat/contact-holes.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
export const clamp01 = (v) => clamp(v, 0, 1);
export const dist2d = (a, b) => Math.hypot((a?.x || 0) - (b?.x || 0), (a?.z || 0) - (b?.z || 0));

/** Deterministic mulberry32 RNG from a numeric seed. */
export function rngFromSeed(seed = 1) {
  let a = (Number(seed) >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bearing from observer to target, radians in world yaw convention. */
export function bearingTo(observer, target) {
  return Math.atan2((target?.x || 0) - (observer?.x || 0), (target?.z || 0) - (observer?.z || 0));
}

/**
 * Motion-tracker reading: range + relative bearing only. Height and
 * identity are deliberately withheld — that flaw is the mechanic.
 * Contacts: [{id,x,z,moving,speed,kind}] (kind never leaves here).
 */
export function trackerReading(player, contacts, range = 45) {
  const seen = [];
  for (const c of contacts || []) {
    const d = dist2d(player, c);
    if (d > range) continue;
    const closing = clamp01(1 - d / range);
    seen.push({
      range: Math.round(d * 10) / 10,
      bearing: bearingTo(player, c) - (player.yaw || 0),
      strength: Math.round((0.25 + closing * 0.75) * 100) / 100,
      moving: !!c.moving,
    });
  }
  seen.sort((a, b) => a.range - b.range);
  const nearest = seen[0] || null;
  return {
    contacts: seen,
    nearestRange: nearest ? nearest.range : null,
    // Beep interval in seconds: slow far away, frantic close in.
    beepInterval: nearest ? Math.round((0.18 + (nearest.range / range) * 1.35) * 100) / 100 : null,
  };
}

/** Move an entity toward a target at speed; returns distance left. */
export function moveToward(entity, target, speed, dt) {
  const dx = (target?.x || 0) - entity.x;
  const dz = (target?.z || 0) - entity.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.001) return 0;
  const step = Math.min(d, Math.max(0, speed) * Math.max(0, dt));
  entity.x += (dx / d) * step;
  entity.z += (dz / d) * step;
  entity.yaw = Math.atan2(dx, dz);
  return d - step;
}

/** Push a circular body out of solid AABBs. No world clamp, ever. */
export function collideSolids(pos, solids, radius = 0.45) {
  let { x, z } = pos;
  for (const s of solids || []) {
    const hx = (s.w || 1) / 2 + radius;
    const hz = (s.d || 1) / 2 + radius;
    const dx = x - s.x;
    const dz = z - s.z;
    if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
    const px = hx - Math.abs(dx);
    const pz = hz - Math.abs(dz);
    if (px < pz) x = s.x + Math.sign(dx || 1) * hx;
    else z = s.z + Math.sign(dz || 1) * hz;
  }
  return { x, z };
}

/** Is the observer looking at the target within a cone? */
export function isObserved(observer, target, cone = 0.65) {
  const b = bearingTo(observer, target) - ((observer && observer.yaw) || 0);
  const wrapped = Math.atan2(Math.sin(b), Math.cos(b));
  return Math.abs(wrapped) <= cone;
}

export const PORTAL_STORAGE_KEY = 'olympus:alien-predator:portal:v1';
export const INCURSION_STORAGE_KEY = 'olympus:alien-predator:incursion:v1';

/**
 * Serialize a creature crossing a realm portal. Health, honour,
 * infestation and aggro ride along — the same creature arrives,
 * not a fresh spawn wearing its skin.
 */
export function serializeIncursion(creature, from, to, now = Date.now()) {
  if (!creature || !from || !to) return null;
  return {
    v: 1,
    species: creature.species === 'predator' ? 'predator' : 'alien',
    from,
    to,
    health: clamp(creature.health ?? 100, 1, 1000),
    maxHealth: clamp(creature.maxHealth ?? creature.health ?? 100, 1, 1000),
    honour: clamp(creature.honour ?? 0, -100, 100),
    infestation: clamp01(creature.infestation ?? 0),
    aggro: clamp01(creature.aggro ?? 0.5),
    state: typeof creature.state === 'string' ? creature.state : 'hunt',
    at: now,
  };
}

/** Validate/sanitize an incursion payload read back from storage. */
export function parseIncursion(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw); } catch { return null; }
  }
  if (!data || data.v !== 1) return null;
  if (data.species !== 'alien' && data.species !== 'predator') return null;
  if (typeof data.from !== 'string' || typeof data.to !== 'string') return null;
  return serializeIncursion(data, data.from, data.to, Number(data.at) || Date.now());
}

/** Default persistent portal state shared by the three worlds. */
export function defaultPortalState() {
  return {
    v: 1,
    alien: 'open', // open | sealed | guarded | overrun
    predator: 'open',
    crossover: 'open',
    crossings: 0,
    lastCrossingAt: 0,
  };
}

export function parsePortalState(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw); } catch { return defaultPortalState(); }
  }
  const base = defaultPortalState();
  if (!data || typeof data !== 'object') return base;
  for (const key of ['alien', 'predator', 'crossover']) {
    if (['open', 'sealed', 'guarded', 'overrun'].includes(data[key])) base[key] = data[key];
  }
  base.crossings = Math.max(0, Math.floor(Number(data.crossings) || 0));
  base.lastCrossingAt = Math.max(0, Number(data.lastCrossingAt) || 0);
  return base;
}

/** Pose names the extended procedural driver understands, per species. */
export const ALIEN_POSES = [
  'alien-stalk', 'alien-freeze', 'alien-skitter', 'alien-ceiling-crawl',
  'alien-drop', 'alien-pounce', 'alien-tail-spear', 'alien-inner-jaw',
  'alien-drag', 'alien-cocoon', 'alien-retreat', 'alien-queen-call',
  'alien-queen', 'alien-wounded',
];
export const PREDATOR_POSES = [
  'predator-crouch', 'predator-cloak-still', 'predator-thermal-scan',
  'predator-cannon-aim', 'predator-blade', 'predator-spear',
  'predator-trophy', 'predator-self-destruct', 'predator-roar',
  'predator-honour-bow', 'predator-perch', 'predator-wounded',
];

/** Map a gameplay state to a pose-driver pose name. */
export function poseForState(species, state, moving = false) {
  if (species === 'alien') {
    switch (state) {
      case 'dormant': return 'alien-freeze';
      case 'stalk': return moving ? 'alien-stalk' : 'alien-freeze';
      case 'probe': return 'alien-ceiling-crawl';
      case 'hunt': return moving ? 'alien-skitter' : 'alien-stalk';
      case 'pounce': return 'alien-pounce';
      case 'hiss': return 'alien-queen-call';
      case 'tail-strike': return 'alien-tail-spear';
      case 'inner-jaw': return 'alien-inner-jaw';
      case 'drag': return 'alien-drag';
      case 'cocoon': return 'alien-cocoon';
      case 'retreat': return 'alien-retreat';
      case 'wounded': return 'alien-wounded';
      case 'queen-call': return 'alien-queen-call';
      case 'queen': return 'alien-queen';
      case 'dead': return 'ko';
      default: return moving ? 'walk' : 'idle';
    }
  }
  switch (state) {
    case 'observe': return 'predator-crouch';
    case 'cloak': return moving ? 'walk' : 'predator-cloak-still';
    case 'scan': return 'predator-thermal-scan';
    case 'aim':
    case 'warn': return 'predator-cannon-aim';
    case 'mimic':
    case 'lure':
    case 'isolate': return 'predator-cloak-still';
    case 'duel':
    case 'duel-fair': return 'predator-blade';
    case 'withdraw': return moving ? 'walk' : 'predator-crouch';
    case 'strike': return 'predator-blade';
    case 'leap': return 'predator-blade';
    case 'stalk': return moving ? 'walk' : 'predator-cloak-still';
    case 'spear': return 'predator-spear';
    case 'trophy': return 'predator-trophy';
    case 'self-destruct': return 'predator-self-destruct';
    case 'roar': return 'predator-roar';
    case 'honour': return 'predator-honour-bow';
    case 'perch': return 'predator-perch';
    case 'wounded': return 'predator-wounded';
    case 'dead': return 'ko';
    default: return moving ? 'walk' : 'idle';
  }
}

/** Screen-space movement basis for the shared first-person camera.
 * Camera forward is (sin yaw, cos yaw) in world x/z. Screen-right
 * is therefore (-cos yaw, sin yaw): at the Alien spawn (yaw PI,
 * facing -z) right is +x; at yaw 0 (facing +z) right is -x.
 * The old strafe basis (cos, -sin) was exactly screen-left, which
 * is why pulling the stick right walked the character left. */
export function screenMoveVector(yaw = 0, fwd = 0, strafe = 0) {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return {
    x: sin * fwd - cos * strafe,
    z: cos * fwd + sin * strafe,
  };
}

/** Walk-cycle honesty (Merlin, Dec 15, 2026): when they stop,
 * they stop moving like they are walking. Blocked/oscillating
 * entities jitter millimetres against solids — that is NOT
 * walking. Moving means real travel: at least ~0.45 m/s. */
export function isMoving(before, after, dt = 0) {
  if (!before || !after) return false;
  const d = Math.hypot((after.x || 0) - (before.x || 0), (after.z || 0) - (before.z || 0));
  return d > Math.max(0.004, (dt || 0) * 0.45);
}

/** Combat feedback effects: projectile/slash visuals + hit flash.
 * Logic owns the short-lived records; scenes render them and the
 * HUD reads hitFlash for the reticle marker. */
export function pushCombatEffect(state, effect = {}) {
  if (!state) return null;
  if (!Array.isArray(state.combatEffects)) state.combatEffects = [];
  state.combatEffectSeq = (state.combatEffectSeq || 0) + 1;
  const weaponClass = effect.weaponClass || 'firearm';
  const melee = ['blade', 'blunt', 'cane', 'staff', 'saber'].includes(weaponClass);
  const record = {
    id: `fx-${state.combatEffectSeq}`,
    kind: effect.kind || (melee ? 'slash' : 'projectile'),
    weaponClass,
    from: { x: effect.from?.x || 0, y: effect.from?.y ?? 1.45, z: effect.from?.z || 0 },
    to: { x: effect.to?.x || 0, y: effect.to?.y ?? 1.35, z: effect.to?.z || 0 },
    hit: !!effect.hit,
    damage: effect.damage || 0,
    // A forged saber's slash wears its blade colour/length.
    colour: typeof effect.colour === 'string' ? effect.colour : null,
    bladeLength: Number.isFinite(effect.bladeLength) ? effect.bladeLength : null,
    t: 0,
    ttl: effect.ttl || (melee ? 0.34 : 0.3),
  };
  state.combatEffects.push(record);
  if (state.combatEffects.length > 24) {
    state.combatEffects.splice(0, state.combatEffects.length - 24);
  }
  if (record.hit) {
    state.lastHitAt = state.time || 0;
    state.lastHitDamage = record.damage;
    state.lastHitTargetId = effect.targetId || null;
    // Bullet contact leaves a hole in the body it hit (Merlin
    // Dec 21); health regeneration closes it (contact-holes law).
    record.contactHoleId = reportContactHole({
      kind: 'body', weaponClass, damage: record.damage,
      hpDamage: effect.hpDamage ?? record.damage,
      hpAfter: effect.hpAfter ?? null, maxHp: effect.maxHp ?? null,
      point: record.to, normal: effect.normal || null,
      targetId: effect.targetId || null, realm: effect.realm || state.realm || 'combat-effects',
      anchor: effect.anchor || null, offset: effect.offset || null,
    }).id;
  } else if (effect.surfacePoint) {
    // A miss that struck ground/wall leaves a world hole there.
    record.contactHoleId = reportContactHole({
      kind: 'world', weaponClass, damage: record.damage,
      point: effect.surfacePoint, normal: effect.normal || null,
      realm: effect.realm || state.realm || 'combat-effects',
    }).id;
  }
  return record;
}

export function tickCombatEffects(state, dt = 0) {
  if (!state || !Array.isArray(state.combatEffects)) return;
  for (const fx of state.combatEffects) fx.t += Math.max(0, dt || 0);
  state.combatEffects = state.combatEffects.filter((fx) => fx.t < fx.ttl);
}

export function hitFlash(state) {
  if (!state || state.lastHitAt == null) return 0;
  const age = (state.time || 0) - state.lastHitAt;
  return age >= 0 && age < 0.45 ? 1 - age / 0.45 : 0;
}

/** Endpoint for a missed shot: straight ahead of the player. */
export function shotEndpoint(player, range = 18) {
  const v = screenMoveVector(player?.yaw || 0, 1, 0);
  return {
    x: (player?.x || 0) + v.x * range,
    y: 1.35,
    z: (player?.z || 0) + v.z * range,
  };
}

export function logLine(state, text) {
  if (!Array.isArray(state.log)) state.log = [];
  state.log.push(text);
  if (state.log.length > 24) state.log.splice(0, state.log.length - 24);
}
