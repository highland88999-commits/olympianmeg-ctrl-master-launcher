// lib/powerups/powerups.js — cross-realm powerups (Merlin Dec 20 2026).
// Drops occasionally on kill; carry to other realms. Pure logic.
// DERIVED RATES (Merlin to ratify): drop 18%/kill, durations below.
export const POWERUP_TYPES = {
  regen:  { label: 'Health Regen', color: '#3dff8a', durationMs: 30000, regenPerSec: 4 },
  shield: { label: 'Shield', color: '#4dc9ff', durationMs: 45000, shield: 50 },
  damage: { label: 'Damage Up', color: '#ff5544', durationMs: 30000, damageMult: 1.5 },
  speed:  { label: 'Swift', color: '#ffd76a', durationMs: 30000, speedMult: 1.35 },
  ammo:   { label: 'Ammo Cache', color: '#c792ff', durationMs: 30000, damageMult: 1.15 },
};
export const POWERUP_DROP_CHANCE = 0.18;
export function rollPowerupDrop(rand = Math.random) {
  if (rand() >= POWERUP_DROP_CHANCE) return null;
  const keys = Object.keys(POWERUP_TYPES);
  return keys[Math.floor(rand() * keys.length) % keys.length];
}
export function emptyPowerups() { return { active: {}, shield: 0, updatedAt: 0 }; }
export function sanitizePowerups(raw) {
  const out = emptyPowerups();
  if (!raw || typeof raw !== 'object') return out;
  if (raw.active && typeof raw.active === 'object') {
    for (const [k, v] of Object.entries(raw.active)) {
      if (POWERUP_TYPES[k] && Number.isFinite(v)) out.active[k] = v;
    }
  }
  if (Number.isFinite(raw.shield)) out.shield = Math.max(0, Math.min(200, raw.shield));
  if (Number.isFinite(raw.updatedAt)) out.updatedAt = raw.updatedAt;
  return out;
}
export function grantPowerup(state, type, now = Date.now()) {
  const s = sanitizePowerups(state);
  const def = POWERUP_TYPES[type];
  if (!def) return s;
  s.active[type] = Math.max(s.active[type] || 0, now) + def.durationMs;
  if (def.shield) s.shield = Math.min(200, s.shield + def.shield);
  s.updatedAt = now;
  return s;
}
export function activePowerups(state, now = Date.now()) {
  const s = sanitizePowerups(state);
  return Object.entries(s.active)
    .filter(([, until]) => until > now)
    .map(([type, until]) => ({ type, ...POWERUP_TYPES[type], until, remainingMs: until - now }));
}
export function damageMultiplier(state, now = Date.now()) {
  return activePowerups(state, now).reduce((m, p) => m * (p.damageMult || 1), 1);
}
export function speedMultiplier(state, now = Date.now()) {
  return activePowerups(state, now).reduce((m, p) => m * (p.speedMult || 1), 1);
}
export function regenPerSec(state, now = Date.now()) {
  return activePowerups(state, now).reduce((m, p) => m + (p.regenPerSec || 0), 0);
}
/** Shield absorbs first; returns {state, hpDamage, absorbed}. */
export function absorbDamage(state, dmg) {
  const s = sanitizePowerups(state);
  const absorbed = Math.min(s.shield, Math.max(0, dmg));
  s.shield -= absorbed;
  return { state: s, hpDamage: Math.max(0, dmg) - absorbed, absorbed };
}
export const POWERUP_WRAP_ROWS = Object.keys(POWERUP_TYPES).map((t) => ({
  pack: 'powerups', id: `powerup-${t}`, file: `powerup-${t}.webp`,
  use: `${POWERUP_TYPES[t].label} drop orb face + HUD chip, glowing ${POWERUP_TYPES[t].color}, no text`,
}));
