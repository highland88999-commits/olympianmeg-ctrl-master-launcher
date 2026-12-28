// lib/argon/sword-styles.js — ARGON sword play (Merlin, Dec 27
// 2026): "enhance sword play fighting styles/abilities… look up
// sword styles/clips YouTube frame watching (Zorro [he wrote
// Zero], Star Wars lightsaber duel, Pirates of Caribbean), update
// player characters skills/fighting styles."
//
// Research honesty: this round searched the web (YouTube clip
// listings + technique write-ups) but could NOT frame-watch video
// — no live browser in this seat. Sources consulted (text only):
//   · Mask of Zorro duel listings + Screen Blades interview
//     (rapier = thrusting weapon, parry/riposte, right of way,
//     Bob Anderson choreography) — robinofsherwood.org
//   · Lightsaber form/zone write-ups + Saber Standard notation
//     (spins carry momentum between exchanges, blade locks,
//     parry-then-pushback, duck/step footwork) — lorefortress.com,
//     standard.sabercraft.org
//   · Pirates of the Caribbean cutlass write-ups (short curved
//     blade for close boarding work, sea-legs stance, using the
//     deck/environment, cut-and-thrust over finesse)
// No choreography is copied: the three styles below are ORIGINAL
// move sets built from those generic principles (thrust/parry/
// riposte; spin-carry/lock/pushback; close cuts/deck shove).
// Universal pose law still comes from lib/combat/sword-forms.js;
// this module owns style identity, combo order, damage/reach/
// timing, pirate health, kill souls, grapple-to-ship and steal
// rules. Pure data + math, node-testable.
//
// Numbers are DERIVED, Merlin to ratify (flagged in STATE.md).

import { personalityMotionFor } from '../characters/personality-motion.js';

// --- The three original styles -------------------------------------
// move: { id, label, form (sword-forms pose id), damage, rangeM,
//   arcDeg, windupMs, recoverMs, lungeM, knockbackM, ability? }
// Combo cycles in order; abilities trigger on context (parry
// window, airborne, 4th combo step) instead of extra buttons.
export const SWORD_STYLES = Object.freeze({
  'rapier-duelist': Object.freeze({
    key: 'rapier-duelist',
    name: 'Rapier Duelist',
    inspiredBy: 'Zorro-style rapier fencing (thrust, parry, riposte)',
    blurb: 'Point first. Beat the blade aside, riposte through the opening, lunge deep. Fast, precise, single-target.',
    guard: 'guard-mid',
    moveSpeedMult: 1.08,
    parryWindowMs: 420,
    combo: Object.freeze([
      { id: 'disengage-thrust', label: 'Disengage thrust', form: 'diagonal-right', damage: 16, rangeM: 7.5, arcDeg: 40, windupMs: 90, recoverMs: 240, lungeM: 2.2, knockbackM: 0.4 },
      { id: 'beat-riposte', label: 'Beat & riposte', form: 'parry-riposte', damage: 18, rangeM: 7.5, arcDeg: 45, windupMs: 110, recoverMs: 260, lungeM: 1.8, knockbackM: 0.6 },
      { id: 'low-line-cut', label: 'Low-line cut', form: 'diagonal-left', damage: 15, rangeM: 7, arcDeg: 55, windupMs: 100, recoverMs: 230, lungeM: 1.4, knockbackM: 0.4 },
      { id: 'flourish-lunge', label: 'Flourish lunge', form: 'overhead-finisher', damage: 26, rangeM: 9, arcDeg: 35, windupMs: 170, recoverMs: 420, lungeM: 4.2, knockbackM: 1.2, ability: 'finisher' },
    ]),
    abilities: Object.freeze({
      parry: { id: 'counter-riposte', label: 'Counter-riposte', form: 'parry-riposte', damage: 24, rangeM: 8, arcDeg: 50, windupMs: 40, recoverMs: 300, lungeM: 3, knockbackM: 1, ability: 'parry-counter' },
      airborne: { id: 'falling-point', label: 'Falling point', form: 'leaping-spin', damage: 22, rangeM: 7.5, arcDeg: 60, windupMs: 120, recoverMs: 380, lungeM: 2.6, knockbackM: 1.4, ability: 'airborne' },
    }),
  }),
  'saber-flow': Object.freeze({
    key: 'saber-flow',
    name: 'Saber Flow',
    inspiredBy: 'Lightsaber-duel flow (spin-carry, locks, pushback)',
    blurb: 'The spin is the step. Momentum carries exchange to exchange; locks end in a shove that buys the next swing.',
    guard: 'guard-high',
    moveSpeedMult: 1.04,
    parryWindowMs: 360,
    combo: Object.freeze([
      { id: 'orbit-cut', label: 'Orbit cut', form: 'diagonal-right', damage: 17, rangeM: 7, arcDeg: 80, windupMs: 120, recoverMs: 280, lungeM: 1.6, knockbackM: 0.8 },
      { id: 'reverse-orbit', label: 'Reverse orbit', form: 'diagonal-left', damage: 17, rangeM: 7, arcDeg: 80, windupMs: 120, recoverMs: 280, lungeM: 1.6, knockbackM: 0.8 },
      { id: 'carry-spin', label: 'Carry spin', form: 'horizontal-spin', damage: 19, rangeM: 7.5, arcDeg: 200, windupMs: 150, recoverMs: 340, lungeM: 2.4, knockbackM: 1.4 },
      { id: 'lock-shove', label: 'Lock & shove', form: 'overhead-finisher', damage: 24, rangeM: 6.5, arcDeg: 70, windupMs: 180, recoverMs: 460, lungeM: 1.2, knockbackM: 4.5, ability: 'finisher' },
    ]),
    abilities: Object.freeze({
      parry: { id: 'bind-pushback', label: 'Bind pushback', form: 'parry-riposte', damage: 14, rangeM: 6.5, arcDeg: 90, windupMs: 60, recoverMs: 320, lungeM: 0.8, knockbackM: 5, ability: 'parry-counter' },
      airborne: { id: 'vaulting-arc', label: 'Vaulting arc', form: 'leaping-spin', damage: 25, rangeM: 8, arcDeg: 160, windupMs: 140, recoverMs: 420, lungeM: 3.4, knockbackM: 2, ability: 'airborne' },
    }),
  }),
  'cutlass-boarding': Object.freeze({
    key: 'cutlass-boarding',
    name: 'Cutlass Boarding',
    inspiredBy: 'Pirates of the Caribbean boarding work (close cuts, sea legs, deck craft)',
    blurb: 'Short blade, crowded deck, no finesse wasted. Heavy close cuts, pommel work, and the deck itself as a weapon.',
    guard: 'guard-low',
    moveSpeedMult: 0.98,
    parryWindowMs: 300,
    combo: Object.freeze([
      { id: 'boarding-cut', label: 'Boarding cut', form: 'diagonal-right', damage: 19, rangeM: 6.5, arcDeg: 70, windupMs: 130, recoverMs: 300, lungeM: 1.8, knockbackM: 1 },
      { id: 'backhand-hack', label: 'Backhand hack', form: 'diagonal-left', damage: 19, rangeM: 6.5, arcDeg: 70, windupMs: 130, recoverMs: 300, lungeM: 1.8, knockbackM: 1 },
      { id: 'pommel-check', label: 'Pommel check', form: 'parry-riposte', damage: 12, rangeM: 5.5, arcDeg: 60, windupMs: 90, recoverMs: 240, lungeM: 1.2, knockbackM: 3.2 },
      { id: 'deck-sweeper', label: 'Deck sweeper', form: 'horizontal-spin', damage: 27, rangeM: 7.5, arcDeg: 220, windupMs: 190, recoverMs: 480, lungeM: 2, knockbackM: 3, ability: 'finisher' },
    ]),
    abilities: Object.freeze({
      parry: { id: 'rail-shove', label: 'Rail shove', form: 'parry-riposte', damage: 10, rangeM: 5.5, arcDeg: 80, windupMs: 50, recoverMs: 300, lungeM: 1, knockbackM: 6, ability: 'parry-counter' },
      airborne: { id: 'rigging-drop', label: 'Rigging drop', form: 'leaping-spin', damage: 28, rangeM: 7, arcDeg: 120, windupMs: 150, recoverMs: 460, lungeM: 3, knockbackM: 2.6, ability: 'airborne' },
    }),
  }),
});

export const SWORD_STYLE_KEYS = Object.freeze(Object.keys(SWORD_STYLES));
export const DEFAULT_STYLE = 'cutlass-boarding';

// Named character -> style. Everyone else derives from their
// personality register (temperament/motion) below, so all 59
// roster characters carry a fighting style in Argon.
const CHARACTER_STYLE = Object.freeze({
  'q013-darth-vader': 'saber-flow',
  'q014-luke-skywalker': 'saber-flow',
  'q015-yoda': 'saber-flow',
  'q016-emperor-palpatine': 'saber-flow',
  'q038-cloud-strife': 'saber-flow',
  'q039-sephiroth': 'rapier-duelist',
  'q034-deadpool': 'rapier-duelist',
  'q052-bounty-hunter': 'rapier-duelist',
  'q020-neo': 'rapier-duelist',
  'q035-wolverine': 'cutlass-boarding',
  'q036-thanos': 'cutlass-boarding',
  'q033-hulk': 'cutlass-boarding',
});

/**
 * Fighting style + skills for a roster character (or the native
 * captain when id is null/unknown). Skills scale off the
 * personality register: strikeSpeed -> swing tempo, pressure ->
 * damage lean, pace -> combo window. Derived, Merlin to ratify.
 */
export function styleForCharacter(characterId) {
  const entry = personalityMotionFor(characterId);
  let key = CHARACTER_STYLE[characterId] || null;
  if (!key && entry) {
    const t = entry.temperament || {};
    const m = entry.motion || {};
    if ((m.strikeSpeed || 0) >= 0.95 && (t.pace || 0) >= 0.5) key = 'rapier-duelist';
    else if ((t.savagery || 0) >= 0.75 || (t.pressure || 0) >= 0.9) key = 'cutlass-boarding';
    else key = 'saber-flow';
  }
  const style = SWORD_STYLES[key || DEFAULT_STYLE];
  const motion = entry ? entry.motion : null;
  const temperament = entry ? entry.temperament : null;
  return {
    styleKey: style.key,
    style,
    signature: entry ? entry.signature : 'Deck cutlass work',
    skills: {
      // Tempo multiplier on windup/recover (faster hands, quicker
      // swings); damage lean from pressure; combo window from pace.
      tempoMult: motion ? Math.max(0.7, Math.min(1.35, motion.strikeSpeed || 1)) : 1,
      damageMult: temperament ? 0.9 + (temperament.pressure || 0.5) * 0.3 : 1,
      comboWindowMs: temperament ? Math.round(1400 + (temperament.pace || 0.5) * 1600) : 2200,
      parryWindowMs: style.parryWindowMs,
      moveSpeedMult: style.moveSpeedMult,
    },
    motion,
    temperament,
  };
}

/** Next move for a swing. Context abilities beat the combo step. */
export function nextSwordMove(styleKey, comboStep = 0, context = {}) {
  const style = SWORD_STYLES[styleKey] || SWORD_STYLES[DEFAULT_STYLE];
  if (context.parried && style.abilities.parry) return { ...style.abilities.parry, styleKey: style.key, comboStep: 0 };
  if (context.airborne && style.abilities.airborne) return { ...style.abilities.airborne, styleKey: style.key, comboStep: 0 };
  const step = Math.abs(Math.floor(comboStep) || 0) % style.combo.length;
  return { ...style.combo[step], styleKey: style.key, comboStep: step };
}

/**
 * Resolve one swing against one target.
 * facingDot: 1 = target dead ahead, 0 = abeam, -1 = behind.
 * Returns { hit, damage, knockbackM, reason }.
 */
export function resolveSwordHit(move, { distanceM, facingDot, damageMult = 1 } = {}) {
  if (!move) return { hit: false, damage: 0, knockbackM: 0, reason: 'no-move' };
  const dist = Number(distanceM);
  if (!Number.isFinite(dist) || dist > move.rangeM) {
    return { hit: false, damage: 0, knockbackM: 0, reason: 'out-of-range' };
  }
  const halfArcCos = Math.cos((move.arcDeg / 2) * (Math.PI / 180));
  if ((Number(facingDot) || 0) < halfArcCos) {
    return { hit: false, damage: 0, knockbackM: 0, reason: 'outside-arc' };
  }
  return {
    hit: true,
    damage: Math.max(1, Math.round(move.damage * (Number(damageMult) || 1))),
    knockbackM: move.knockbackM,
    reason: 'hit',
  };
}

// --- Pirate health + soul law --------------------------------------
// Every space pirate carries their own health bar and can be
// killed. Killing pays souls into the same ledger falling drains
// (10 a fall, negative = owe Olympus). Derived, Merlin to ratify.
export const PIRATE_HEALTH = Object.freeze({ captain: 140, crew: 80 });
export const PIRATE_KILL_SOULS = Object.freeze({ captain: 8, crew: 3 });
export const PIRATE_HIT_DAMAGE = 9; // matches FIGHT_LAW.pirateHit

export function spawnPirateCrew(crewSpec) {
  const ids = [crewSpec.captain, ...(crewSpec.crew || [])];
  return ids.map((id, i) => ({
    id,
    role: i === 0 ? 'captain' : 'crew',
    hp: i === 0 ? PIRATE_HEALTH.captain : PIRATE_HEALTH.crew,
    maxHp: i === 0 ? PIRATE_HEALTH.captain : PIRATE_HEALTH.crew,
    alive: true,
  }));
}

/** Apply damage to one pirate. Returns the new state + souls due. */
export function damagePirate(pirate, damage) {
  if (!pirate || !pirate.alive) return { pirate, killed: false, soulsAwarded: 0 };
  const hp = Math.max(0, pirate.hp - Math.max(0, Math.round(Number(damage) || 0)));
  const killed = hp <= 0;
  return {
    pirate: { ...pirate, hp, alive: !killed },
    killed,
    soulsAwarded: killed ? PIRATE_KILL_SOULS[pirate.role] || PIRATE_KILL_SOULS.crew : 0,
  };
}

export function crewCleared(pirates) {
  return Array.isArray(pirates) && pirates.length > 0 && pirates.every((p) => !p.alive);
}

export function applyKillSouls(balance, souls) {
  const before = Math.floor(Number(balance) || 0);
  const paid = Math.max(0, Math.floor(Number(souls) || 0));
  const after = before + paid;
  return { before, after, paid, owedToOlympus: Math.max(0, -after) };
}

// --- Grapple onto another ship + steal her -------------------------
// Universal grapple reach is 200 m exact (Merlin, Dec 20). In
// Argon the grapple throws you onto the nearest other ship inside
// that reach — pirate, hauler, or another captain.
export const SHIP_GRAPPLE_RANGE_M = 200;

export function nearestGrappleShip(playerPos, ships) {
  let best = null;
  for (const ship of ships || []) {
    if (!ship || ship.own || ship.sunk) continue;
    const d = Math.hypot(ship.x - playerPos.x, ship.z - playerPos.z);
    if (d <= SHIP_GRAPPLE_RANGE_M && (!best || d < best.distanceM)) {
      best = { ...ship, distanceM: d };
    }
  }
  return best;
}

/**
 * Steal law: you must be aboard her. A pirate ship is yours once
 * her crew is cleared (or she is already empty); a hauler's helm
 * is unguarded, so boarding is enough. Another captain's ship
 * cannot be stolen out from under them in this pass — grapple
 * aboard and fight them instead (named gap, STATE.md).
 */
export function canStealShip({ aboard, kind, pirates } = {}) {
  if (!aboard) return { ok: false, reason: 'not-aboard' };
  if (kind === 'pirate') {
    if (pirates && pirates.some((p) => p.alive)) return { ok: false, reason: 'crew-aboard' };
    return { ok: true, reason: 'crew-cleared' };
  }
  if (kind === 'hauler') return { ok: true, reason: 'helm-unguarded' };
  if (kind === 'peer') return { ok: false, reason: 'captain-aboard' };
  return { ok: false, reason: 'unknown-ship' };
}
