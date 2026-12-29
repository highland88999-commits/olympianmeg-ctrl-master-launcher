// lib/blade-runner/zombies-runtime.js — playable-loop helpers for the
// Blade Runner ZOMBIES mode: desk-button/escape checks, zombie movement,
// fire targeting, drop pickup checks and the HUD snapshot. Pure and
// node-safe (no three.js, no DOM); the page owns the session state
// (lib/blade-runner/zombies.js) and the scene only renders it.
//
// DERIVED NUMBERS (builder derivations, not Merlin rulings): fire
// range/cone/cooldown and pickup radius live in RUNTIME_NUMBERS. Stamina is the
// universal vitals pool (Dec 21 2026) — no local drain/regen.

import {
  UMBRELLA_BUTTON_PRESS_RADIUS_M,
  UMBRELLA_DESK,
  UMBRELLA_TOP_FLOOR_Y,
  ZOMBIE_TYPES,
  buildingWaveState,
  cityForUmbrellaInterior,
  remainingInWave,
  rosterDeathState,
} from './zombies.js';

export const RUNTIME_NUMBERS = Object.freeze({
  fireRangeM: 45,
  fireConeRad: 0.21, // ~12 degrees either side of the look direction
  fireCooldownMs: 350,
  pickupRadiusM: 1.9,
  zombieSeparationM: 0.9,
});

const R = RUNTIME_NUMBERS;

/** Forward vector for a yaw (world convention: forward = -sin, -cos). */
export function forwardForYaw(yaw) {
  return { x: -Math.sin(yaw || 0), z: -Math.cos(yaw || 0) };
}

/** Yaw that faces from (x,z) toward (tx,tz). */
export function yawToward(x, z, tx, tz) {
  return Math.atan2(-(tx - x), -(tz - z));
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * The city whose top-floor desk button the player can press right
 * now, or null. Player coords are INTERIOR-LOCAL (inside an Umbrella
 * interior): on the top floor, within reach of the desk.
 */
export function umbrellaButtonCityAt(interiorBuildingId, player) {
  const city = cityForUmbrellaInterior(interiorBuildingId);
  if (!city || !player) return null;
  if (Math.abs((player.y || 0) - UMBRELLA_TOP_FLOOR_Y) > 2) return null;
  const d = Math.hypot(player.x - UMBRELLA_DESK.x, player.z - UMBRELLA_DESK.z);
  return d <= UMBRELLA_BUTTON_PRESS_RADIUS_M ? city : null;
}

/** True once the player is back on the street outside that building
 * (the escape is complete): not inside any interior, beyond the
 * portal threshold. */
export function hasEscapedUmbrella(site, player, insideInterior) {
  if (!site || !player || insideInterior) return false;
  return Math.hypot(player.x - site.portal.x, player.z - site.portal.z)
    > site.triggerRadiusM;
}

/**
 * Pick the zombie a shot hits: inside fire range and inside the look
 * cone, best (smallest) angle wins, distance breaks near-ties.
 * `positions` maps zombie id -> {x, z}. Returns {zombie, dist, angle}
 * or null.
 */
export function pickFireTarget(zombies, positions, player, opts = {}) {
  const range = opts.rangeM ?? R.fireRangeM;
  const cone = opts.coneRad ?? R.fireConeRad;
  if (!Array.isArray(zombies) || !player) return null;
  let best = null;
  for (const zombie of zombies) {
    const pos = (positions && positions[zombie.id]) || zombie;
    const dx = pos.x - player.x;
    const dz = pos.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist > range || dist < 0.001) continue;
    const angle = Math.abs(angleDiff(yawToward(player.x, player.z, pos.x, pos.z), player.yaw || 0));
    if (angle > cone) continue;
    const score = angle * 10 + dist / range;
    if (!best || score < best.score) best = { zombie, dist, angle, score, x: pos.x, z: pos.z };
  }
  return best;
}

/** Push a point out of axis-aligned building boxes (circle vs AABB). */
export function pushOutOfBoxes(x, z, boxes, radius = 0.45) {
  let px = x;
  let pz = z;
  for (const b of boxes || []) {
    const dx = px - b.x;
    const dz = pz - b.z;
    const hx = b.w / 2 + radius;
    const hz = b.d / 2 + radius;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      const ox = hx - Math.abs(dx);
      const oz = hz - Math.abs(dz);
      if (ox < oz) px = b.x + Math.sign(dx || 1) * hx;
      else pz = b.z + Math.sign(dz || 1) * hz;
    }
  }
  return { x: px, z: pz };
}

/**
 * Advance every zombie one tick toward the player. Mutates and
 * returns `positions` (id -> {x, z, yaw, nextAttackAtMs}); new
 * zombies start at their spawn point, dead ones are pruned.
 * Zombies stop at their attack range and slide around buildings.
 */
export function moveZombies(zombies, positions, player, dtS, obstacles = []) {
  const dt = Math.max(0, Math.min(0.5, Number(dtS) || 0));
  const alive = new Set();
  const list = Array.isArray(zombies) ? zombies : [];
  for (const zombie of list) {
    alive.add(zombie.id);
    let pos = positions[zombie.id];
    if (!pos) {
      pos = { x: zombie.x, z: zombie.z, yaw: zombie.yaw || 0, nextAttackAtMs: 0 };
      positions[zombie.id] = pos;
    }
    const type = ZOMBIE_TYPES[zombie.type] || ZOMBIE_TYPES['slow-civilian'];
    const dx = player.x - pos.x;
    const dz = player.z - pos.z;
    const dist = Math.hypot(dx, dz);
    pos.yaw = yawToward(pos.x, pos.z, player.x, player.z);
    const stopAt = Math.max(0.6, type.attackRangeM * 0.85);
    if (dist > stopAt && dt > 0) {
      const step = Math.min(dist - stopAt, zombie.speedMps * dt);
      pos.x += (dx / dist) * step;
      pos.z += (dz / dist) * step;
    }
  }
  // Separation so the horde does not stack into one figure.
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = positions[list[i].id];
      const b = positions[list[j].id];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < R.zombieSeparationM) {
        const push = ((R.zombieSeparationM - dist) / dist) * 0.5;
        a.x -= dx * push;
        a.z -= dz * push;
        b.x += dx * push;
        b.z += dz * push;
      }
    }
  }
  for (const zombie of list) {
    const pos = positions[zombie.id];
    const type = ZOMBIE_TYPES[zombie.type] || ZOMBIE_TYPES['slow-civilian'];
    const out = pushOutOfBoxes(pos.x, pos.z, obstacles, type.radiusM);
    pos.x = out.x;
    pos.z = out.z;
  }
  for (const id of Object.keys(positions)) {
    if (!alive.has(id)) delete positions[id];
  }
  return positions;
}

/**
 * Zombies whose attack lands this tick (in range, cooldown elapsed).
 * Stamps their nextAttackAtMs. Returns [{zombie, damage}].
 */
export function attacksDue(zombies, positions, player, nowMs) {
  const due = [];
  for (const zombie of Array.isArray(zombies) ? zombies : []) {
    const pos = positions[zombie.id];
    if (!pos) continue;
    const type = ZOMBIE_TYPES[zombie.type] || ZOMBIE_TYPES['slow-civilian'];
    const dist = Math.hypot(player.x - pos.x, player.z - pos.z);
    if (dist <= type.attackRangeM && nowMs >= (pos.nextAttackAtMs || 0)) {
      pos.nextAttackAtMs = nowMs + type.attackCooldownMs;
      due.push({ zombie, damage: zombie.damage });
    }
  }
  return due;
}

/** The horn drop the player is standing on (walk-over pickup), or null. */
export function dropAtPlayer(drops, player, radiusM = R.pickupRadiusM) {
  if (!Array.isArray(drops) || !player || (player.y || 0) > 3) return null;
  for (const drop of drops) {
    if (Math.hypot(player.x - drop.x, player.z - drop.z) <= radiusM) return drop;
  }
  return null;
}

/**
 * The HUD snapshot the page renders (plain numbers, no session
 * internals). `playerId` is the local player in session.players.
 */
export function hudSnapshot(session, playerId, nowMs, extra = {}) {
  if (!session) return null;
  const player = session.players[playerId] || Object.values(session.players)[0] || null;
  if (!player) return null;
  return {
    active: session.phase !== 'ended',
    phase: session.phase,
    city: session.city,
    round: session.round,
    fastRound: session.fastRound,
    remaining: remainingInWave(session),
    alive: session.zombies.length,
    // Per-building law (Merlin, Dec 22, 2026): totals/caps are
    // per Umbrella building; remaining/alive above are map-wide.
    buildingCount: session.buildingCount || (session.buildings || []).length,
    waveTotalPerBuilding: session.waveTotalPerBuilding || 0,
    waveTotal: session.waveTotal || 0,
    maxAlivePerBuilding: session.maxAlivePerBuilding || 0,
    maxAliveAllBuildings: session.maxAliveAllBuildings || 0,
    buildings: buildingWaveState(session),
    activeCities: (session.activeCities || [session.city]).slice(),
    escapePendingCities: (session.escapePendingCities || []).slice(),
    deaths: player.deaths || 0,
    deathsToEnd: rosterDeathState(session).deathsToEnd,
    rosterDeaths: rosterDeathState(session).deaths,
    endedReason: session.endedReason || null,
    // No health/shield/stamina here: the root VitalsHud shows
    // the universal pools (Dec 21 2026).
    points: player.points,
    diamonds: player.diamonds || 0,
    kills: player.kills,
    totalPoints: session.totalPoints,
    hornCounts: { ...player.hornCounts },
    intermissionLeftS: session.phase === 'intermission' && session.intermissionEndsAtMs
      ? Math.max(0, Math.ceil((session.intermissionEndsAtMs - nowMs) / 1000))
      : 0,
    drops: session.drops.length,
    peers: extra.peers || 0,
    presence: extra.presence || 'solo', // 'solo' | 'live' | 'unavailable'
    notice: extra.notice || '',
    downed: !!player.downed,
  };
}

/**
 * Blade Runner's useWorldPersistence adapter, built from page refs so
 * the wiring is testable without React. Base = the Teal station
 * spawn; return-to-base only on foot on the street (never inside an
 * interior, never before entry); getPose reports the street spot
 * while inside an interior (local coords must never persist).
 */
export function bladeRunnerPersistenceAdapter({
  playerRef,
  modeRef,
  interiorRef,
  enteredRef,
  base,
}) {
  return {
    key: 'blade-runner',
    route: '/blade-runner',
    label: 'Blade Runner',
    base,
    canReturn: () => !!(
      enteredRef && enteredRef.current
      && modeRef && modeRef.current === 'walk'
      && !(interiorRef && interiorRef.current && interiorRef.current.buildingId)
    ),
    getPose: () => {
      const inside = interiorRef && interiorRef.current && interiorRef.current.buildingId;
      const spot = inside && interiorRef.current.entrySpot
        ? interiorRef.current.entrySpot
        : playerRef.current;
      return {
        x: spot.x,
        y: inside ? (spot.y || 0) : (playerRef.current.y || 0),
        z: spot.z,
        yaw: inside ? (spot.exitYaw || 0) : (playerRef.current.yaw || 0),
        pitch: 0,
      };
    },
    setPose: (pose) => {
      if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.z)) return;
      playerRef.current.x = pose.x;
      playerRef.current.z = pose.z;
      if (Number.isFinite(pose.yaw)) playerRef.current.yaw = pose.yaw;
      playerRef.current.y = Number.isFinite(pose.y) ? pose.y : 0;
      playerRef.current.vy = 0;
    },
  };
}
