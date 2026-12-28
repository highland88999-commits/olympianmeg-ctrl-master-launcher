// lib/vitals/vitals.js — universal health / shield / stamina /
// attack system (Merlin Dec 21 2026): "make it a universal
// health/shield/stamina system... Shield upgrades spawn every
// 30 seconds somewhere else in the area where the super speed
// powerups spawn (they can be mined up to 10/day, the first one
// gives the player a shield) one of each powerful type, to be
// mined up to ten/day for shield and stamina and health system
// (the upgrades live according to where I described."
// + attack boost orbs, same law.
//
// PERMANENT, account-level (Merlin Dec 21): every mined upgrade
// raises capacity/regen FOREVER — these are not temporary buffs
// (the timed drops in lib/powerups/powerups.js stay separate).
//
// Merlin's numbers: spawn/rotate every 30 s underground in the
// Super Speed area, mine up to 10/day EACH type, first shield
// upgrade grants the shield itself.
// DERIVED (flagged for Merlin to ratify): base health 100,
// base stamina 100, first shield capacity 50, +10 capacity per
// further upgrade (health/stamina/shield), health regen
// 1/s +0.2/s per health upgrade after 8 s without damage,
// shield regen 5/s +0.5/s per shield upgrade after 5 s,
// stamina regen 12/s +1/s per stamina upgrade after 1 s,
// sprint drain 10/s, exhausted until stamina recovers to 20,
// collect heals/refills the raised pool, attack +2% damage per
// upgrade capped at +100% (50 upgrades).
import {
  classifyDeath, isPlayerAttribution, sanitizeAttribution,
} from './pvp-respawn.js';

export const VITALS_TYPES = ['health', 'shield', 'stamina', 'attack'];
export const UPGRADE_DAILY_CAP = 10; // Merlin ruling, per type
export const UPGRADE_ROTATE_MS = 30000; // Merlin ruling: new spot every 30 s
export const BASE_HEALTH = 100; // derived
export const BASE_STAMINA = 100; // derived
export const FIRST_SHIELD = 50; // derived (grant itself is Merlin's)
export const CAPACITY_PER_UPGRADE = 10; // derived
export const ATTACK_PER_UPGRADE = 0.02; // derived: +2% damage each
export const ATTACK_BONUS_CAP = 1.0; // derived: +100% max permanent
export const SPRINT_DRAIN_PER_SEC = 10; // derived
export const EXHAUSTED_RECOVER_AT = 20; // derived

export const UPGRADE_DEFS = {
  health:  { label: 'HEALTH',  color: '#3dff8a', dark: '#06351a', glyph: '+' },
  shield:  { label: 'SHIELD',  color: '#4dc9ff', dark: '#06283d', glyph: '⛨' },
  stamina: { label: 'STAMINA', color: '#ffd76a', dark: '#3d2c06', glyph: '⚡' },
  attack:  { label: 'ATTACK',  color: '#ff5544', dark: '#3d0d06', glyph: '✕' },
};

// Underground spots in the Super Speed riding area (same area,
// distinct spots — never on a Super Speed spot, never two
// upgrade orbs on the same spot at the same time: each type
// walks its own ring with its own phase).
export const UPGRADE_SPOTS = {
  health:  [[-8, -547.2, 58], [34, -547.2, 22], [-38, -547.2, 8], [16, -547.2, -38], [-24, -547.2, -52]],
  shield:  [[28, -547.2, 62], [-34, -547.2, 34], [42, -547.2, -26], [-14, -547.2, -40], [6, -547.2, 84]],
  stamina: [[-42, -547.2, 52], [22, -547.2, 44], [-28, -547.2, -12], [38, -547.2, -48], [-6, -547.2, -70]],
  attack:  [[44, -547.2, 40], [-20, -547.2, 72], [10, -547.2, -58], [-44, -547.2, -34], [30, -547.2, 78]],
};
export function upgradeSpotAt(type, now = Date.now()) {
  const spots = UPGRADE_SPOTS[type] || UPGRADE_SPOTS.health;
  const phase = VITALS_TYPES.indexOf(type);
  return spots[(Math.floor(now / UPGRADE_ROTATE_MS) + phase) % spots.length];
}
/** ms until every orb moves to its next spot. */
export function msToNextRotation(now = Date.now()) {
  return UPGRADE_ROTATE_MS - (now % UPGRADE_ROTATE_MS);
}

export function dayKeyOf(now = Date.now()) {
  const d = new Date(now);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function emptyVitals() {
  return {
    // permanent upgrade counts (lifetime mined, account-level)
    upgrades: { health: 0, shield: 0, stamina: 0, attack: 0 },
    // current pools
    hp: BASE_HEALTH, shield: 0, stamina: BASE_STAMINA,
    exhausted: false,
    lastDamageAt: 0, lastSprintAt: 0,
    // Killer attribution (Dec 28): most recent hit BY another
    // player, so a death can name its killer (PvP respawn law).
    lastPlayerHit: null,
    // daily mining ledger (resets on local day change)
    day: '', minedToday: { health: 0, shield: 0, stamina: 0, attack: 0 },
    updatedAt: 0,
  };
}
const clampNum = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback);
export function maxHealth(v) { return BASE_HEALTH + CAPACITY_PER_UPGRADE * (v.upgrades.health || 0); }
export function maxShield(v) {
  const n = v.upgrades.shield || 0;
  return n === 0 ? 0 : FIRST_SHIELD + CAPACITY_PER_UPGRADE * (n - 1);
}
export function maxStamina(v) { return BASE_STAMINA + CAPACITY_PER_UPGRADE * (v.upgrades.stamina || 0); }
/** Permanent ATTACK damage multiplier (derived +2%/orb, +100% cap). */
export function attackMultiplier(v) {
  const s = sanitizeVitals(v);
  return 1 + Math.min(ATTACK_BONUS_CAP, (s.upgrades.attack || 0) * ATTACK_PER_UPGRADE);
}
export function healthRegenPerSec(v) { return 1 + 0.2 * (v.upgrades.health || 0); }
export function shieldRegenPerSec(v) { return 5 + 0.5 * (v.upgrades.shield || 0); }
export function staminaRegenPerSec(v) { return 12 + 1 * (v.upgrades.stamina || 0); }

export function sanitizeVitals(raw, now = Date.now()) {
  const out = emptyVitals();
  if (!raw || typeof raw !== 'object') { out.day = dayKeyOf(now); return out; }
  for (const t of VITALS_TYPES) {
    const n = raw.upgrades && raw.upgrades[t];
    out.upgrades[t] = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    const m = raw.minedToday && raw.minedToday[t];
    out.minedToday[t] = Number.isFinite(m) ? Math.max(0, Math.min(UPGRADE_DAILY_CAP, Math.floor(m))) : 0;
  }
  out.day = typeof raw.day === 'string' ? raw.day : '';
  if (out.day !== dayKeyOf(now)) { // daily reset (local day)
    out.day = dayKeyOf(now);
    out.minedToday = { health: 0, shield: 0, stamina: 0, attack: 0 };
  }
  out.hp = clampNum(raw.hp, 0, maxHealth(out), maxHealth(out));
  out.shield = clampNum(raw.shield, 0, maxShield(out), maxShield(out));
  out.stamina = clampNum(raw.stamina, 0, maxStamina(out), maxStamina(out));
  out.exhausted = !!raw.exhausted && out.stamina < EXHAUSTED_RECOVER_AT;
  out.lastDamageAt = Number.isFinite(raw.lastDamageAt) ? raw.lastDamageAt : 0;
  const hit = raw.lastPlayerHit;
  out.lastPlayerHit = hit && typeof hit === 'object' && typeof hit.killerId === 'string'
    && hit.killerId && Number.isFinite(hit.at)
    ? {
      killerId: hit.killerId.slice(0, 128),
      killerLabel: typeof hit.killerLabel === 'string' ? hit.killerLabel.slice(0, 80) : null,
      realm: typeof hit.realm === 'string' ? hit.realm.slice(0, 120) : null,
      at: hit.at,
      killSpot: hit.killSpot && Number.isFinite(hit.killSpot.x) && Number.isFinite(hit.killSpot.z)
        ? { x: hit.killSpot.x, y: Number.isFinite(hit.killSpot.y) ? hit.killSpot.y : 0, z: hit.killSpot.z }
        : null,
      killerPos: hit.killerPos && Number.isFinite(hit.killerPos.x) && Number.isFinite(hit.killerPos.z)
        ? { x: hit.killerPos.x, y: Number.isFinite(hit.killerPos.y) ? hit.killerPos.y : 0, z: hit.killerPos.z }
        : null,
    }
    : null;
  out.lastSprintAt = Number.isFinite(raw.lastSprintAt) ? raw.lastSprintAt : 0;
  out.updatedAt = Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0;
  return out;
}

/**
 * Mine/collect one upgrade orb. Permanent capacity/regen.
 * Returns { state, ok, reason, type, level, minedToday, remainingToday }.
 * Refused honestly at the daily cap or the attack cap — the orb
 * is never silently eaten.
 */
export function collectUpgrade(raw, type, now = Date.now()) {
  const s = sanitizeVitals(raw, now);
  if (!VITALS_TYPES.includes(type)) return { state: s, ok: false, reason: 'unknown-type', type };
  if (s.minedToday[type] >= UPGRADE_DAILY_CAP) {
    return { state: s, ok: false, reason: 'daily-cap', type, minedToday: s.minedToday[type], remainingToday: 0 };
  }
  if (type === 'attack' && (s.upgrades.attack || 0) * ATTACK_PER_UPGRADE >= ATTACK_BONUS_CAP) {
    return { state: s, ok: false, reason: 'attack-cap', type, minedToday: s.minedToday[type], remainingToday: UPGRADE_DAILY_CAP - s.minedToday[type] };
  }
  const firstShield = type === 'shield' && s.upgrades.shield === 0;
  s.upgrades[type] += 1;
  s.minedToday[type] += 1;
  // Collecting refills the pool it raised (derived).
  if (type === 'health') s.hp = Math.min(maxHealth(s), s.hp + CAPACITY_PER_UPGRADE + 25);
  if (type === 'shield') s.shield = maxShield(s);
  if (type === 'stamina') { s.stamina = maxStamina(s); s.exhausted = false; }
  s.updatedAt = now;
  return {
    state: s, ok: true, type, firstShield,
    level: s.upgrades[type],
    minedToday: s.minedToday[type],
    remainingToday: UPGRADE_DAILY_CAP - s.minedToday[type],
  };
}

/**
 * Shield absorbs first, then health. Returns the full verdict.
 * `attribution` (optional) names the damage source — see
 * lib/vitals/pvp-respawn.js. On death the verdict carries
 * `death`: { deathKind: 'player'|'heat'|'other', killerId,
 * killerLabel, realm, killSpot, killerPos, credited } so the
 * host runs the PvP 400 m respawn ONLY for a player kill and
 * the heat path stays exactly as it was.
 */
export function damageVitals(raw, amount, now = Date.now(), attribution = null) {
  const s = sanitizeVitals(raw, now);
  const dmg = Math.max(0, Number(amount) || 0);
  const absorbed = Math.min(s.shield, dmg);
  s.shield -= absorbed;
  const hpDamage = dmg - absorbed;
  s.hp = Math.max(0, s.hp - hpDamage);
  if (dmg > 0) s.lastDamageAt = now;
  const attr = sanitizeAttribution(attribution);
  if (dmg > 0 && isPlayerAttribution(attr)) {
    s.lastPlayerHit = {
      killerId: attr.killerId, killerLabel: attr.killerLabel,
      realm: attr.realm, at: now,
      killSpot: attr.killSpot, killerPos: attr.killerPos,
    };
  }
  s.updatedAt = now;
  const dead = s.hp <= 0;
  const death = dead
    ? classifyDeath({ attribution: attr, lastPlayerHit: s.lastPlayerHit, now })
    : null;
  return { state: s, absorbed, hpDamage, dead, death };
}
export function healVitals(raw, amount, now = Date.now()) {
  const s = sanitizeVitals(raw, now);
  const before = s.hp;
  s.hp = Math.min(maxHealth(s), s.hp + Math.max(0, Number(amount) || 0));
  s.updatedAt = now;
  return { state: s, healed: s.hp - before };
}
/** Respawn: pools refilled, permanent upgrades kept. */
export function respawnVitals(raw, now = Date.now()) {
  const s = sanitizeVitals(raw, now);
  s.hp = maxHealth(s); s.shield = maxShield(s); s.stamina = maxStamina(s);
  s.exhausted = false; s.updatedAt = now;
  s.lastPlayerHit = null; // a fresh life owes no killer credit
  return s;
}
/** Sprinting drains stamina; hitting zero exhausts until recovery. */
export function drainStamina(raw, dtSec, now = Date.now()) {
  const s = sanitizeVitals(raw, now);
  const dt = Math.max(0, Number(dtSec) || 0);
  s.stamina = Math.max(0, s.stamina - SPRINT_DRAIN_PER_SEC * dt);
  if (s.stamina <= 0) s.exhausted = true;
  s.lastSprintAt = now;
  s.updatedAt = now;
  return s;
}
export function canSprint(raw) {
  const s = sanitizeVitals(raw);
  return !s.exhausted && s.stamina > 0;
}
/** Regen tick: shield/health/stamina refill after their delays. */
export function tickVitals(raw, dtSec, now = Date.now()) {
  const s = sanitizeVitals(raw, now);
  const dt = Math.max(0, Math.min(5, Number(dtSec) || 0));
  if (dt === 0) return s;
  if (s.hp > 0 && now - s.lastDamageAt >= 8000) {
    s.hp = Math.min(maxHealth(s), s.hp + healthRegenPerSec(s) * dt);
  }
  if (maxShield(s) > 0 && now - s.lastDamageAt >= 5000) {
    s.shield = Math.min(maxShield(s), s.shield + shieldRegenPerSec(s) * dt);
  }
  if (now - s.lastSprintAt >= 1000) {
    s.stamina = Math.min(maxStamina(s), s.stamina + staminaRegenPerSec(s) * dt);
    if (s.exhausted && s.stamina >= EXHAUSTED_RECOVER_AT) s.exhausted = false;
  }
  s.updatedAt = now;
  return s;
}
/** Spend stamina on an action; refused (nothing spent) if short. */
export function spendStaminaVitals(raw, amount, now = Date.now()) {
  const s = sanitizeVitals(raw, now);
  const cost = Math.max(0, Number(amount) || 0);
  if (s.exhausted || s.stamina < cost) return { state: s, ok: false };
  s.stamina -= cost;
  if (s.stamina <= 0) s.exhausted = true;
  s.lastSprintAt = now; s.updatedAt = now;
  return { state: s, ok: true };
}
export function vitalsSummary(raw, now = Date.now()) {
  const s = sanitizeVitals(raw, now);
  return {
    ...s,
    maxHp: maxHealth(s), maxShield: maxShield(s), maxStamina: maxStamina(s),
    attackMult: attackMultiplier(s),
    remainingToday: Object.fromEntries(VITALS_TYPES.map((t) => [t, UPGRADE_DAILY_CAP - s.minedToday[t]])),
  };
}
