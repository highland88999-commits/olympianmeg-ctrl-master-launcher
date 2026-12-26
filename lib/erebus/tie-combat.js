// lib/erebus/tie-combat.js — Erebus TIE-fighter combat (Merlin, Dec 26 2026).
// The SAME twin-panel fighter model that flies the hub
// (public/models/star-wars/panel-fighter.glb via lib/hub-flight.js
// FIGHTER_URL — copied by reuse, not a lookalike), 50 per universe,
// in every one of the 140 universes. No gold anywhere in Erebus:
// kills pay nothing, there are no drops and no rewards — the fight
// is the point. Pure logic, headless-testable; the R3F shell
// (components/erebus/TieFleet.jsx) only renders this state.
//
// FAIR-FIGHT NUMBERS (derived — Merlin to ratify): you out-gun any
// single TIE (3 hits to kill one, 25 TIE hits to drop you) but they
// hunt in numbers once you enter their range. At most
// MAX_SIMULTANEOUS_SHOOTERS fire at once so 50 hulls never become a
// firing squad; the rest still hunt and queue. Your hull regens
// slowly out of fire; at zero you respawn at spawn with full hull
// (no death penalty, no gold to lose — there is none here).

import { FIGHTER_URL, FIGHTER_YAW_FIX } from '../hub-flight.js';
import { mulberry32 } from '../myriad-universes.js';

export const TIE_MODEL_URL = FIGHTER_URL; // exact hub model
export const TIE_YAW_FIX = FIGHTER_YAW_FIX;
export const TIE_COUNT = 50;
export const TIE_WINGSPAN = 14; // fitted size in Erebus (hub flies 60)
export const TIE_RADIUS = 7;
export const TIE_HP = 30;
export const PLAYER_HP = 100;
export const PLAYER_DAMAGE = 10; // 3 hits per TIE
export const TIE_DAMAGE = 4; // 25 hits to drop the player
export const AGGRO_RANGE = 230; // enter this and it hunts you
export const FIRE_RANGE = 190; // both sides, same reach — fair
export const PLAYER_FIRE_COOLDOWN = 0.18;
export const TIE_FIRE_COOLDOWN = 1.15;
export const PLAYER_LASER_SPEED = 300;
export const TIE_LASER_SPEED = 240;
export const LASER_LIFE = 1.1; // seconds; range = speed × life > FIRE_RANGE
export const TIE_SPEED = 30; // patrol
export const TIE_HUNT_SPEED = 42; // below bike boost, above cruise-low
export const TIE_TURN_RATE = 1.15; // rad/s — you can out-turn them
export const TIE_SPREAD = 0.045; // rad aim error — dodgeable
export const MAX_SIMULTANEOUS_SHOOTERS = 5;
export const PLAYER_REGEN_PER_SEC = 3;
export const PLAYER_REGEN_DELAY = 5; // seconds out of fire before regen
export const EXPLOSION_SECONDS = 1.4;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function norm(v) {
  const l = Math.hypot(v.x, v.y, v.z) || 1e-6;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/** 50 deterministic TIEs for a universe seed, spread through the void. */
export function spawnTies(seed) {
  const rand = mulberry32((seed ^ 0x71e5) >>> 0);
  const ties = [];
  for (let i = 0; i < TIE_COUNT; i++) {
    const th = rand() * Math.PI * 2;
    const r = 90 + rand() * 320;
    ties.push({
      id: i,
      pos: {
        x: Math.cos(th) * r,
        y: (rand() - 0.5) * 150,
        z: -40 - rand() * 380,
      },
      heading: rand() * Math.PI * 2,
      pitch: (rand() - 0.5) * 0.5,
      hp: TIE_HP,
      alive: true,
      hunting: false,
      cooldown: rand() * TIE_FIRE_COOLDOWN,
      patrolPhase: rand() * Math.PI * 2,
      explosion: 0, // seconds remaining once killed
      flash: 0,
    });
  }
  return ties;
}

export function createCombat(seed) {
  return {
    ties: spawnTies(seed),
    lasers: [], // {pos, vel, from:'player'|'tie', life}
    playerHp: PLAYER_HP,
    playerCooldown: 0,
    lastHitAt: -Infinity,
    time: 0,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    playerDown: 0, // count of respawns
  };
}

export function headingVector(heading, pitch) {
  return {
    x: Math.sin(heading) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: Math.cos(heading) * Math.cos(pitch),
  };
}

/**
 * Player fires along `dir` (unit). Aim assist: if a live TIE is
 * within a small cone of the nose inside FIRE_RANGE, the bolt
 * bends to it — phone aiming stays fair. Returns true if fired.
 */
export function playerFire(state, origin, dir) {
  if (state.playerCooldown > 0) return false;
  state.playerCooldown = PLAYER_FIRE_COOLDOWN;
  state.shotsFired += 1;
  let aim = norm(dir);
  let best = null;
  let bestDot = Math.cos(0.09); // ~5° assist cone (derived, ratify)
  for (const t of state.ties) {
    if (!t.alive) continue;
    const to = { x: t.pos.x - origin.x, y: t.pos.y - origin.y, z: t.pos.z - origin.z };
    const d = Math.hypot(to.x, to.y, to.z);
    if (d > FIRE_RANGE || d < 1e-6) continue;
    const dot = (to.x * aim.x + to.y * aim.y + to.z * aim.z) / d;
    if (dot > bestDot) { bestDot = dot; best = { to, d }; }
  }
  if (best) aim = norm(best.to);
  state.lasers.push({
    pos: { ...origin },
    vel: { x: aim.x * PLAYER_LASER_SPEED, y: aim.y * PLAYER_LASER_SPEED, z: aim.z * PLAYER_LASER_SPEED },
    from: 'player',
    life: LASER_LIFE,
  });
  return true;
}

function tieFire(state, tie, playerPos, rand) {
  // Lead the target a little, with honest spread so weaving dodges.
  const to = norm({
    x: playerPos.x - tie.pos.x,
    y: playerPos.y - tie.pos.y,
    z: playerPos.z - tie.pos.z,
  });
  const spread = () => (rand() - 0.5) * 2 * TIE_SPREAD;
  const aim = norm({ x: to.x + spread(), y: to.y + spread(), z: to.z + spread() });
  state.lasers.push({
    pos: { ...tie.pos },
    vel: { x: aim.x * TIE_LASER_SPEED, y: aim.y * TIE_LASER_SPEED, z: aim.z * TIE_LASER_SPEED },
    from: 'tie',
    life: LASER_LIFE,
  });
}

/**
 * Advance combat dt seconds. player = {pos, vel?}. Events returned:
 * {type:'tie-down'|'player-hit'|'player-down'|'hunt-start', id?}.
 * No gold, no drops, no score currency — kills is a plain count.
 */
export function stepCombat(state, player, dt, rand = Math.random) {
  const events = [];
  state.time += dt;
  state.playerCooldown = Math.max(0, state.playerCooldown - dt);

  // Regen out of fire.
  if (state.time - state.lastHitAt > PLAYER_REGEN_DELAY && state.playerHp > 0) {
    state.playerHp = Math.min(PLAYER_HP, state.playerHp + PLAYER_REGEN_PER_SEC * dt);
  }

  // Who may shoot this tick: nearest hunters first, capped for fairness.
  const hunters = state.ties
    .filter((t) => t.alive && dist(t.pos, player.pos) <= FIRE_RANGE)
    .sort((a, b) => dist(a.pos, player.pos) - dist(b.pos, player.pos));
  const shooters = new Set(hunters.slice(0, MAX_SIMULTANEOUS_SHOOTERS).map((t) => t.id));

  for (const tie of state.ties) {
    if (!tie.alive) {
      tie.explosion = Math.max(0, tie.explosion - dt);
      continue;
    }
    tie.flash = Math.max(0, tie.flash - dt * 6);
    tie.cooldown -= dt;
    const d = dist(tie.pos, player.pos);
    const wasHunting = tie.hunting;
    tie.hunting = d <= AGGRO_RANGE;
    if (tie.hunting && !wasHunting) events.push({ type: 'hunt-start', id: tie.id });

    if (tie.hunting) {
      // Steer toward a standoff point so they circle-strafe, not ram.
      const toPlayer = Math.atan2(player.pos.x - tie.pos.x, player.pos.z - tie.pos.z);
      const desiredPitch = clamp(
        Math.asin(clamp((player.pos.y - tie.pos.y) / Math.max(d, 1), -1, 1)),
        -0.9, 0.9,
      );
      let dh = toPlayer - tie.heading;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      // Inside 34 units, break off sideways — fair, no point-blank swarm.
      const turnGoal = d < 34 ? dh + (tie.id % 2 ? 1.2 : -1.2) : dh;
      tie.heading += clamp(turnGoal, -TIE_TURN_RATE * dt, TIE_TURN_RATE * dt);
      tie.pitch += clamp(desiredPitch - tie.pitch, -TIE_TURN_RATE * dt, TIE_TURN_RATE * dt);
      const v = headingVector(tie.heading, tie.pitch);
      const sp = TIE_HUNT_SPEED;
      tie.pos.x += v.x * sp * dt;
      tie.pos.y += v.y * sp * dt;
      tie.pos.z += v.z * sp * dt;
      if (shooters.has(tie.id) && tie.cooldown <= 0 && Math.abs(dh) < 0.35) {
        tieFire(state, tie, player.pos, rand);
        tie.cooldown = TIE_FIRE_COOLDOWN * (0.85 + rand() * 0.5);
      }
    } else {
      // Patrol: lazy seeded circuit until you enter range.
      tie.heading += Math.sin(state.time * 0.11 + tie.patrolPhase) * 0.12 * dt;
      tie.pitch += Math.sin(state.time * 0.07 + tie.patrolPhase * 2) * 0.05 * dt;
      tie.pitch = clamp(tie.pitch, -0.45, 0.45);
      const v = headingVector(tie.heading, tie.pitch);
      tie.pos.x += v.x * TIE_SPEED * dt;
      tie.pos.y += v.y * TIE_SPEED * dt;
      tie.pos.z += v.z * TIE_SPEED * dt;
      // Soft leash back into the universe volume (no barriers for the
      // player — this only keeps patrols from wandering off forever).
      if (Math.abs(tie.pos.x) > 520 || tie.pos.z > 160 || tie.pos.z < -620 || Math.abs(tie.pos.y) > 220) {
        tie.heading = Math.atan2(0 - tie.pos.x, -200 - tie.pos.z);
      }
    }
  }

  // Lasers.
  const kept = [];
  for (const laser of state.lasers) {
    laser.life -= dt;
    laser.pos.x += laser.vel.x * dt;
    laser.pos.y += laser.vel.y * dt;
    laser.pos.z += laser.vel.z * dt;
    if (laser.life <= 0) continue;
    let consumed = false;
    if (laser.from === 'player') {
      for (const tie of state.ties) {
        if (!tie.alive) continue;
        if (dist(laser.pos, tie.pos) <= TIE_RADIUS + 1.5) {
          consumed = true;
          state.shotsHit += 1;
          tie.hp -= PLAYER_DAMAGE;
          tie.flash = 1;
          tie.hunting = true; // you hunt it, it hunts you
          if (tie.hp <= 0) {
            tie.alive = false;
            tie.explosion = EXPLOSION_SECONDS;
            state.kills += 1;
            events.push({ type: 'tie-down', id: tie.id });
          } else {
            events.push({ type: 'tie-hit', id: tie.id, hp: tie.hp });
          }
          break;
        }
      }
    } else if (dist(laser.pos, player.pos) <= 3.4) {
      consumed = true;
      state.playerHp = Math.max(0, state.playerHp - TIE_DAMAGE);
      state.lastHitAt = state.time;
      events.push({ type: 'player-hit', hp: state.playerHp });
      if (state.playerHp <= 0) {
        state.playerDown += 1;
        state.playerHp = PLAYER_HP;
        events.push({ type: 'player-down' });
      }
    }
    if (!consumed) kept.push(laser);
  }
  state.lasers = kept;
  return events;
}

export function combatSummary(state) {
  const alive = state.ties.filter((t) => t.alive).length;
  const hunting = state.ties.filter((t) => t.alive && t.hunting).length;
  return {
    total: state.ties.length,
    alive,
    hunting,
    kills: state.kills,
    playerHp: Math.round(state.playerHp),
    accuracy: state.shotsFired ? state.shotsHit / state.shotsFired : 0,
  };
}
