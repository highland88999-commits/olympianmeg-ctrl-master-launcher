/**
 * Zeus engine — pure game logic for the /zeus-protocol module
 * ("ZEUS PROTOCOL // Deep-Space Defence", rebuilt from the
 * Zeus-Protocol---Deep-Space-Defence repo's "Earth Defense" shooter).
 *
 * DOM-free and dependency-free so it can be unit-tested headlessly.
 * All distances are in canvas pixels.
 */

import { vitalsDamage, vitalsHeal, vitalsRefillShield } from '../../lib/vitals/bridge.js';

// ---------------------------------------------------------------------------
// Collision + math helpers
// ---------------------------------------------------------------------------

/** True when two circles overlap. */
export function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy <= r * r;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Exponential approach of x toward target by factor k (0..1). */
export function approach(x, target, k) {
  return x + (target - x) * k;
}

// ---------------------------------------------------------------------------
// Hit radii (tuned from the source's world-unit distances)
// ---------------------------------------------------------------------------

export const HIT = {
  player: 22,
  enemy: 26,
  enemyLaserVsPlayer: 30,
  asteroid: 34,
  mineTrigger: 46,
  powerup: 30,
  laser: 6,
};

// ---------------------------------------------------------------------------
// Difficulty scaling (mirrors the source's formulas)
// ---------------------------------------------------------------------------

export const laserDamage = 50;

export function enemyHP(level) {
  return 100 + level * 10;
}

export function killsToAdvance(level) {
  return 10 + level * 2;
}

export function enemySpawnChance(level) {
  return 0.02 + level * 0.002;
}

export function asteroidSpawnChance(level) {
  return 0.01 + level * 0.001;
}

export function enemyFireChance(level) {
  return 0.005 + level * 0.001;
}

export function enemyFallSpeed(level) {
  return 0.9 + level * 0.12;
}

export function asteroidFallSpeed(level) {
  return 1.1 + level * 0.06;
}

/** Bonus healing on high-level resets (was bonus lives +5/+10 hearts;
 *  universal vitals now — derived: each old heart = 20 HP healed). */
export function bonusHeal(level) {
  if (level >= 75) return 200;
  if (level >= 50) return 100;
  return 0;
}

/** Powerup duration in frames: 10–40 seconds at 60fps. */
export function powerupDurationFrames(rng) {
  return Math.floor((10 + rng() * 30) * 60);
}

// ---------------------------------------------------------------------------
// Powerups
// ---------------------------------------------------------------------------

export const POWERUPS = [
  { type: 'shield', color: '#00f2ff', label: 'SHIELD' },
  { type: 'missile', color: '#ff4444', label: 'HOMING MISSILES' },
  { type: 'burst', color: '#ff00ff', label: 'TRI-BURST' },
  { type: 'mine', color: '#ffff00', label: 'MINE LAYER' },
];

export function powerupDef(type) {
  return POWERUPS.find((p) => p.type === type) || null;
}

export function randomPowerupType(rng) {
  return POWERUPS[Math.floor(rng() * POWERUPS.length) % POWERUPS.length].type;
}

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------

export function initialState() {
  return {
    score: 0,
    level: 1,
    kills: 0,
    activePowerup: null,
    powerupTimer: 0,
    immunityTimer: 0,
    highScore: 0,
  };
}

/**
 * Resolve a damaging hit on the player. Returns a result descriptor so the
 * renderer can react: 'absorbed' (shield consumed), 'hit' (lost a life),
 * 'immune' (nothing happened), or 'gameover'.
 */
export function resolvePlayerHit(state) {
  if (state.immunityTimer > 0) return 'immune';
  if (state.activePowerup === 'shield') {
    return 'absorbed';
  }
  // Universal vitals (Merlin Dec 21): no lives pool. Derived hit = 34
  // (34 derived: ~3 clean hits lethal on the 100 base once any
  // universal shield is down — flagged for Merlin to ratify).
  const r = vitalsDamage(34);
  if (r.dead) return 'gameover';
  state.immunityTimer = 300; // 5 seconds at 60fps
  state.activePowerup = null;
  state.powerupTimer = 0;
  return 'hit';
}

/** Shield powerup pickup: refill the universal shield. If none has
 *  been mined yet maxShield is 0 and this honestly does nothing to
 *  the pool — the powerup still grants its brief immunity on absorb
 *  (absorbHit), which is a timer, not a pool. */
export function applyShieldPowerup() {
  return vitalsRefillShield();
}

/** Apply a shield-absorb: clear the shield, grant brief immunity. */
export function absorbHit(state) {
  state.activePowerup = null;
  state.powerupTimer = 0;
  state.immunityTimer = 120;
}

/** Reset per-level entity state; high levels heal universal HP. */
export function advanceLevel(state) {
  state.level += 1;
  state.kills = 0;
  const bonus = bonusHeal(state.level);
  if (bonus > 0) vitalsHeal(bonus);
  state.activePowerup = null;
  state.powerupTimer = 0;
  return state;
}

/** Score value of one enemy kill. */
export const KILL_SCORE = 100;

/** Playfield bounds for a canvas of w×h. Player stays inside horizontally. */
export function playfieldBounds(w, h) {
  const margin = 34;
  return {
    minX: margin,
    maxX: Math.max(margin + 1, w - margin),
    spawnY: -50,
    killY: h + 60,
    playerY: h - 140,
  };
}
