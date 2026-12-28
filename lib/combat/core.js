// lib/combat/core.js — the UNIVERSAL attack-orb combat core
// (Merlin, Dec 15, 2026 19:23-19:43 — "orb attack button bottom
// right hooked up to weapon type... COD style combat buttons from
// enyo" + "I want those call of duty style controls living inside
// the orb to be a universal thing"). One system, every realm:
// Blade Runner, Earth 2, Jupiter 2, Mega City adopt it through
// components/combat/AttackOrbCombat.jsx + useCombatMode.js.
//
// Pure and node-safe: the page owns the state, the scene renders the
// effects (lib/alien-predator/shared.js records), this module owns
// the numbers and the decisions. Weapon profiles come from the one
// bridge, backpackWeaponProfile (lib/alien-predator/hunt.js); the
// ADS/sprint stance machine is Enyo's (lib/enyo/aim.js), reused
// as-is by the page and the rig.
//
// DERIVED NUMBERS (builder derivations, not Merlin rulings): fire
// intervals per class, magazine size, reload time, ADS FOV, the ADS
// cone tightening, and every vehicle-ram number live in
// COMBAT_NUMBERS for retuning. Blade Runner has no ammo economy, so
// the magazine refills from an endless reserve — the reload is a
// real pause, never a purchase. Melee classes spend no ammo and
// show no RELOAD orb (no dead buttons).

import { backpackWeaponProfile } from '../alien-predator/hunt.js';
import { muzzleWorldOrigin, shotEndpoint } from './weapon-fire.js';

export const COMBAT_NUMBERS = Object.freeze({
  // Unequipped native: the street blaster the zombies mode already
  // fires (20 dmg / 45 m / 0.21 rad cone — zombies-runtime).
  native: Object.freeze({ damage: 20, range: 45, cone: 0.21 }),
  hipFov: 60, // the Blade Runner camera (page.jsx Canvas)
  adsFov: 46, // derived: Enyo zooms 75 -> ~55; same ratio on 60
  adsConeScale: 0.55, // derived: ADS tightens the fire cone
  magSize: 12, // derived
  reloadMs: 1400, // derived
  jumpVelocityMps: 7, // Enyo's JUMP_V
  sprintStick: 0.92, // Enyo: stick pushed past 0.92, forward, sprints
  // Hold-to-fire beat per weapon class (derived, damage-law
  // rebalance Dec 20: firearm 180->340, bow 650->500 — DPS
  // spread was 13x). Native keeps zombies' own 350 ms.
  fireIntervalMs: Object.freeze({
    native: 350, firearm: 340, bow: 500, spear: 450,
    blade: 380, blunt: 520, staff: 450, cane: 450, saber: 380,
  }),
  // Saber guard (derived, mirrors the Alien/Predator law): a swing
  // raises the guard; a zombie strike landing inside the window,
  // from in front, is turned aside for no damage.
  saberGuardMs: 700,
  saberGuardConeRad: 1.1,
  // Vehicle ram (derived): damage scales with speed, one hit per
  // creature per cooldown so a parked spinner cannot shred. At
  // 5 m/s a tap deals 30, at 10 m/s 50, at the spinner's 28 m/s
  // top speed 122 (capped 140) — a full-speed pass drops a
  // civilian/staff/runner (60-80 hp), a heavy (320) takes three.
  vehicle: Object.freeze({
    minSpeedMps: 3,
    radiusM: 2.6, // spinner/orb hull reach around its centre
    maxHeightM: 2.5, // hull bottom must be near street level
    cooldownMs: 900,
    baseDamage: 10,
    damagePerMps: 4,
    maxDamage: 140,
  }),
});

const N = COMBAT_NUMBERS;

/** The equipped weapon's combat profile in Blade Runner numbers. */
export function combatProfile(entry) {
  return backpackWeaponProfile(entry || null, { ...N.native });
}

/** Hold-to-fire interval for a profile. A stamped intervalMs
 *  wins (wizard staff-orb cast beat, wizard-elemental.js). */
export function fireIntervalMs(profile) {
  if (profile && Number.isFinite(profile.intervalMs) && profile.intervalMs > 0) {
    return profile.intervalMs;
  }
  const cls = (profile && profile.weaponClass) || 'native';
  return N.fireIntervalMs[cls] ?? N.fireIntervalMs.native;
}

/** Fire cone for a profile in the current stance (ADS tightens). */
export function combatConeRad(profile, aiming) {
  const cone = profile && Number.isFinite(profile.cone) ? profile.cone : N.native.cone;
  return aiming ? cone * N.adsConeScale : cone;
}

/** Fresh magazine state. Reserve is endless (no ammo economy). */
export function createMagazine() {
  return { mag: N.magSize, reloadingUntilMs: 0 };
}

/**
 * Try to spend one round at `nowMs`. Returns {fired, magazine,
 * reason} — reason 'reloading' | 'empty' when it cannot fire. An
 * empty magazine auto-starts the reload so the player is never
 * stuck clicking a dead trigger.
 */
export function spendRound(magazine, nowMs) {
  const mag = magazine || createMagazine();
  if (nowMs < (mag.reloadingUntilMs || 0)) {
    return { fired: false, magazine: mag, reason: 'reloading' };
  }
  if ((mag.mag ?? N.magSize) <= 0) {
    return {
      fired: false,
      magazine: { mag: 0, reloadingUntilMs: nowMs + N.reloadMs },
      reason: 'empty',
    };
  }
  return { fired: true, magazine: { ...mag, mag: mag.mag - 1 }, reason: null };
}

/** Start a manual reload (no-op while reloading or already full). */
export function startReload(magazine, nowMs) {
  const mag = magazine || createMagazine();
  if (nowMs < (mag.reloadingUntilMs || 0)) return mag;
  if ((mag.mag ?? N.magSize) >= N.magSize) return mag;
  return { mag: mag.mag, reloadingUntilMs: nowMs + N.reloadMs };
}

/** Settle a finished reload. Returns the (possibly refilled) magazine. */
export function settleReload(magazine, nowMs) {
  const mag = magazine || createMagazine();
  if (mag.reloadingUntilMs && nowMs >= mag.reloadingUntilMs) {
    return { mag: N.magSize, reloadingUntilMs: 0 };
  }
  return mag;
}

export function isReloading(magazine, nowMs) {
  return !!magazine && nowMs < (magazine.reloadingUntilMs || 0);
}

/**
 * Where a missed shot lands: straight ahead of the walker. The
 * host realm passes its own forward vector — yaw conventions
 * differ (Blade Runner forward is (-sin, -cos), the OPPOSITE sign
 * of Alien/Predator's screenMoveVector), so the core never
 * assumes one.
 */
export function combatShotEndpoint(player, rangeM, forward, weaponClass) {
  const range = Number.isFinite(rangeM) && rangeM > 0 ? rangeM : N.native.range;
  // Pitch-true when the host carries pitch (aim up = shot up);
  // the endpoint starts at the barrel/bow tip, not the chest.
  const origin = combatShotOrigin(player, weaponClass);
  if (player && Number.isFinite(player.pitch)) {
    return shotEndpoint(origin, player.yaw || 0, player.pitch, range);
  }
  const f = forward && Number.isFinite(forward.x) ? forward : { x: 0, z: -1 };
  const len = Math.hypot(f.x, f.z) || 1;
  return {
    x: origin.x + (f.x / len) * range,
    y: origin.y,
    z: origin.z + (f.z / len) * range,
  };
}

/**
 * Effect origin: the BARREL/BOW TIP (Merlin, Dec 28 2026 —
 * was the walker's chest centre + 1.45 m, so every tracer left
 * the sternum). Right-hand carry + the class muzzle offset,
 * tilted by pitch when the host carries it. Hosts pass the
 * weapon class; without one the native blaster muzzle stands.
 */
export function combatShotOrigin(player, weaponClass) {
  return muzzleWorldOrigin({
    player,
    yaw: player && Number.isFinite(player.yaw) ? player.yaw : 0,
    pitch: player && Number.isFinite(player.pitch) ? player.pitch : 0,
    weaponClass: weaponClass || 'native',
  });
}

/**
 * SWAP: cycle the backpack weapons. Returns the uid to equip next
 * (wrapping), or null when the pack holds no weapons. With one
 * weapon it returns that weapon (the orb still answers honestly).
 */
export function nextWeaponUid(weapons, currentUid) {
  const list = (Array.isArray(weapons) ? weapons : []).filter((w) => w && w.uid);
  if (!list.length) return null;
  const idx = list.findIndex((w) => w.uid === currentUid);
  if (idx < 0) return list[0].uid;
  return list[(idx + 1) % list.length].uid;
}

/**
 * Sprint stance input (Enyo): the stick pushed past 0.92 while
 * moving forward, or Shift held forward. Firing cancels it inside
 * the aim machine (setFiring), never here.
 */
export function sprintWanted({ fwd = 0, strafe = 0, run = false } = {}) {
  const stick = Math.hypot(fwd, strafe);
  return fwd > 0 && (run || stick > N.sprintStick);
}

/**
 * Saber guard: is a zombie strike at (zx, zz) turned aside? The
 * guard is up for saberGuardMs after a swing and only covers the
 * front cone. Pure; the page stamps the swing time.
 */
export function saberGuardBlocks({ player, zombieX, zombieZ, swingAtMs, nowMs, forward }) {
  if (!player || !Number.isFinite(swingAtMs)) return false;
  if (nowMs - swingAtMs > N.saberGuardMs || nowMs < swingAtMs) return false;
  const dx = zombieX - player.x;
  const dz = zombieZ - player.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return true;
  const f = forward && Number.isFinite(forward.x) ? forward : { x: 0, z: -1 };
  const dot = (dx * f.x + dz * f.z) / dist;
  return dot >= Math.cos(N.saberGuardConeRad);
}

/** Speed-scaled vehicle ram damage (derived numbers above). */
export function vehicleRamDamage(speedMps) {
  const v = Number(speedMps) || 0;
  if (v < N.vehicle.minSpeedMps) return 0;
  return Math.min(
    N.vehicle.maxDamage,
    Math.round(N.vehicle.baseDamage + v * N.vehicle.damagePerMps),
  );
}

/**
 * Which creatures a vehicle hits this tick: inside the hull radius,
 * hull near street level, moving fast enough, and off their
 * per-creature cooldown. `creatures` = [{id, x, z}], `lastHitById`
 * maps id -> last ram time (ms). Returns [{id, x, z, damage}].
 */
export function vehicleRamHits({ vehicle, creatures, lastHitById = {}, nowMs = 0 }) {
  if (!vehicle) return [];
  const damage = vehicleRamDamage(vehicle.speed);
  if (!damage) return [];
  if ((vehicle.y || 0) > N.vehicle.maxHeightM) return [];
  const hits = [];
  for (const c of Array.isArray(creatures) ? creatures : []) {
    if (!c || c.id == null) continue;
    const last = lastHitById[c.id] || 0;
    if (nowMs - last < N.vehicle.cooldownMs) continue;
    const dist = Math.hypot(c.x - vehicle.x, c.z - vehicle.z);
    if (dist <= N.vehicle.radiusM) hits.push({ id: c.id, x: c.x, z: c.z, damage });
  }
  return hits;
}

