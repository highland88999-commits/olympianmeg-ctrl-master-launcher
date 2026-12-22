// lib/sentinels/dragon-sentinels.js — Sentinel dragons (Merlin
// Dec 20 2026 night): "For the sentinels, use our Mordor dragons
// in all their ferocity. They stand idle until a player crosses
// that 40 kills in ten minutes threshold, they then take the
// fastest physical route to the players location where the user
// is, kill the user and send them to hell and all that logic.
// this will require agents to run the dragons (sentinels)".
// Follow-up ruling, same night: "Sentinel dragons take no damage
// invulnerable, only kill their target, ignore others."
//
// THE LAW, plainly:
//   - The Sentinels in the Omega Tower are Mordor guardian
//     dragons (Ashmaw, Sootwing, Pyrelord — app/middle-earth/
//     guardians.js roster, dragon.glb / fell-beast.glb models),
//     each run by its own ARES agent (agentId + label ride the
//     record and the name plate).
//   - IDLE: perched, breathing, wings folded. They do not roam,
//     do not aggro, do not care who walks past.
//   - OMEGA FURY (40 kills / 10 min, soul-control population):
//     the agents wake. Each dragon takes the FASTEST PHYSICAL
//     ROUTE to the target's live location — a straight flight
//     line, climbing only as high as the tower box forces it to
//     clear, then diving. No teleport, no portal: wings.
//   - TARGET ONLY: the dragon kills its assigned target and
//     nobody else. Companions, peers, NPCs, training dummies —
//     ignored, never damaged, never chased.
//   - INVULNERABLE: sentinel dragons take NO damage from
//     anything — weapons, martial arts, built-ins, the snap.
//     damageDragonSentinel() is the single choke point and it
//     always answers 0.
//   - The kill sends the target to hell: the host runs the
//     existing ghost chain (recordSoulArrival) + Lake of Fire
//     dispatch (dispatchMurderDrones) exactly as the drone kill
//     did — the dragon is the executioner now, the consequence
//     is unchanged. Fury clears only on that kill.
//   - After the kill the dragons fly home and perch idle again.
//
// Pure law, no three.js, no DOM: the engine renders + steps it,
// tests drive it headless.

import { creatureVitalsFor } from '../combat/creature-vitals.js';

export const DRAGON_SENTINEL_ROSTER = Object.freeze([
  {
    id: 'sentinel-ashmaw', name: 'Ashmaw', kind: 'dragon',
    model: '/models/middle-earth/dragon.glb',
    agentId: 'ares-sentinel-ashmaw', agentLabel: 'ARES AGENT · SENTINEL-ASHMAW',
    perch: [-25, -478.3, 112], perchYaw: 0.5, scale: 2.9, labelLift: 3.0,
  },
  {
    id: 'sentinel-sootwing', name: 'Sootwing', kind: 'fell-beast',
    model: '/models/middle-earth/fell-beast.glb',
    agentId: 'ares-sentinel-sootwing', agentLabel: 'ARES AGENT · SENTINEL-SOOTWING',
    perch: [25, -478.3, 116], perchYaw: -0.5, scale: 2.5, labelLift: 4.1,
  },
  {
    id: 'sentinel-pyrelord', name: 'Pyrelord', kind: 'dragon',
    model: '/models/middle-earth/dragon.glb',
    agentId: 'ares-sentinel-pyrelord', agentLabel: 'ARES AGENT · SENTINEL-PYRELORD',
    perch: [13, -478.3, 88], perchYaw: -0.25, scale: 3.2, labelLift: 5.2,
  },
]);

// Flight numbers (derived, flagged for Merlin to ratify):
// cruise fast enough that crossing the plaza takes seconds, not
// minutes; strike reach is the dragon's jaws, not a sniper.
export const DRAGON_CRUISE_SPEED = 26; // m/s
export const DRAGON_DIVE_SPEED = 34; // m/s on final approach
export const DRAGON_TURN_RATE = 1.9; // rad/s heading ease
export const DRAGON_STRIKE_RANGE_M = 4.2;
export const DRAGON_CLEARANCE_M = 14; // above the tower box
// The Omega Tower solid box the route must clear (engine
// applySkyscraperCollision bounds, city floor).
export const TOWER_BOX = Object.freeze({ xMin: -80, xMax: 80, zMin: -35, zMax: -5 });

export function createDragonSentinels() {
  return DRAGON_SENTINEL_ROSTER.map((spec) => ({
    ...spec,
    state: 'idle', // idle | hunt | return
    pos: [...spec.perch],
    yaw: spec.perchYaw,
    targetId: null,
    invulnerable: true,
    // Creature-law pools, invulnerable exception (Merlin): HUD bar
    // reads INVULNERABLE, damage choke point below never subtracts.
    vitals: creatureVitalsFor({ species: spec.kind, sentinel: true }),
    struck: false,
  }));
}

/** Invulnerable, always: the single damage choke point. */
export function damageDragonSentinel(dragon, amount) {
  return {
    dragon,
    damage: 0,
    invulnerable: true,
    reason: `${dragon ? dragon.name : 'Sentinel dragon'} is a Sentinel — invulnerable. It takes no damage.`,
    attempted: Number(amount) || 0,
  };
}

/** Only the assigned target may ever be killed by this dragon. */
export function dragonMayKill(dragon, entityId) {
  return Boolean(dragon && dragon.state === 'hunt'
    && dragon.targetId != null && entityId === dragon.targetId);
}

/**
 * Fastest physical route: straight line, with one climb waypoint
 * only when the straight line would clip the tower box below
 * clearance height. Returns waypoints [{x,y,z}...] ending at the
 * target. y is height ABOVE the city floor plane the caller uses.
 */
export function fastestRoute(from, to, floorY = -478.3) {
  const a = { x: from[0], y: from[1], z: from[2] };
  const b = { x: to[0], y: to[1], z: to[2] };
  const cruiseY = floorY + DRAGON_CLEARANCE_M + 10;
  const crossesTower = segmentCrossesBox(a, b, TOWER_BOX);
  const lowEnough = Math.min(a.y, b.y) < cruiseY;
  if (!crossesTower || !lowEnough) return [b];
  // Climb over the box at its nearest edge midpoint, then dive.
  const midX = clamp((a.x + b.x) / 2, TOWER_BOX.xMin, TOWER_BOX.xMax);
  const midZ = clamp((a.z + b.z) / 2, TOWER_BOX.zMin, TOWER_BOX.zMax);
  return [{ x: midX, y: cruiseY, z: midZ }, b];
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function segmentCrossesBox(a, b, box) {
  // Slab test in XZ.
  const dx = b.x - a.x, dz = b.z - a.z;
  let t0 = 0, t1 = 1;
  const slabs = [
    [-dx, a.x - box.xMin], [dx, box.xMax - a.x],
    [-dz, a.z - box.zMin], [dz, box.zMax - a.z],
  ];
  for (const [p, q] of slabs) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t0 <= t1;
}

/** Wake the agents: Omega Fury tripped, target assigned. */
export function activateDragonSentinels(dragons, targetId) {
  return dragons.map((d) => ({
    ...d, state: 'hunt', targetId, struck: false,
  }));
}

/** Send them home (after the kill, or fury cleared another way). */
export function recallDragonSentinels(dragons) {
  return dragons.map((d) => ({ ...d, state: 'return', targetId: null, struck: false }));
}

function angleDelta(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Step one dragon. targetPos is the LIVE target position
 * [x,y,z] (the agent re-routes every step — fastest physical
 * route to where the user IS, not where they were). Returns
 * { dragon, event } — event 'kill-target' fires exactly once,
 * when the jaws reach the assigned target; 'perched' when a
 * returning dragon lands home. Idle dragons never move.
 */
export function stepDragonSentinel(dragon, targetPos, dt, floorY = -478.3) {
  const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
  if (!dragon || dragon.state === 'idle' || step === 0) {
    return { dragon, event: null };
  }
  const goal = dragon.state === 'return'
    ? dragon.perch
    : (targetPos || dragon.perch);
  const route = fastestRoute(dragon.pos, goal, floorY);
  const wp = route[0];
  const dx = wp.x - dragon.pos[0];
  const dy = wp.y - dragon.pos[1];
  const dz = wp.z - dragon.pos[2];
  const dist = Math.hypot(dx, dy, dz);
  const finalDist = Math.hypot(goal[0] - dragon.pos[0], goal[1] - dragon.pos[1], goal[2] - dragon.pos[2]);

  if (dragon.state === 'hunt' && finalDist <= DRAGON_STRIKE_RANGE_M) {
    if (dragon.struck) return { dragon, event: null };
    return {
      dragon: { ...dragon, struck: true, state: 'return', targetId: null },
      event: 'kill-target',
    };
  }
  if (dragon.state === 'return' && finalDist <= 1.2) {
    return {
      dragon: { ...dragon, pos: [...dragon.perch], yaw: dragon.perchYaw, state: 'idle' },
      event: 'perched',
    };
  }

  const diving = dragon.state === 'hunt' && route.length === 1 && finalDist < 30;
  const speed = diving ? DRAGON_DIVE_SPEED : DRAGON_CRUISE_SPEED;
  const travel = Math.min(dist, speed * step);
  const ux = dist > 1e-6 ? dx / dist : 0;
  const uy = dist > 1e-6 ? dy / dist : 0;
  const uz = dist > 1e-6 ? dz / dist : 0;
  // Flight arc: rise off the perch, settle onto the dive —
  // altitude eases toward the route line, never snaps.
  const pos = [
    dragon.pos[0] + ux * travel,
    dragon.pos[1] + uy * travel,
    dragon.pos[2] + uz * travel,
  ];
  // Heading faces travel (model forward -Z at yaw 0, house law).
  const desiredYaw = Math.atan2(-dx, -dz);
  const yaw = dragon.yaw + clamp(angleDelta(desiredYaw, dragon.yaw),
    -DRAGON_TURN_RATE * step, DRAGON_TURN_RATE * step);
  return { dragon: { ...dragon, pos, yaw }, event: null };
}

/** Wing/ferocity pose numbers for the renderer (pure). */
export function dragonPose(dragon, tSeconds) {
  const t = Number(tSeconds) || 0;
  if (!dragon || dragon.state === 'idle') {
    return {
      wingFlap: Math.sin(t * 0.7) * 0.06, // folded, breathing
      breath: 1 + Math.sin(t * 1.1) * 0.015,
      headYaw: Math.sin(t * 0.23) * 0.35, // watching
      glow: 0.25 + Math.sin(t * 1.7) * 0.08,
      pitch: 0,
    };
  }
  return {
    wingFlap: Math.sin(t * 7.5) * 0.85, // full ferocity beats
    breath: 1,
    headYaw: 0,
    glow: 1,
    pitch: dragon.state === 'hunt' ? 0.22 : -0.08,
  };
}
