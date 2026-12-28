// lib/drones/drone-agent.js — the streaming-drone follow agent (Merlin, Dec 6, 2026).
//
// 4 CGI drone cameras per user, hovering ABOVE the walker, each holding
// one angle (Close Up / Wide / High / Monument). A director picks the
// optimal view and the feed CUTS between angles — the feed is camera-cut
// state, never 4 renders (honest limit, told to Merlin Dec 5: 4 full
// renders at once would kill a phone, so ONE live render rides the
// active angle and the drones hold the other angles).
//
// Pure functions only (mirror lib/dino-companion.js: spawn + update over
// a walker position). No THREE, no React — node tests drive this module
// directly. The walker is the CHARACTER in world space (Merlin, Dec 23
// 2026: "They should follow the users character, not the user") — the
// formation rotates with the character's heading and hovers above the
// character's head, wherever the character stands in the world.

/** How many drones fly per user — one per angle. */
export const DRONE_COUNT = 4;

/** The four angles, in director-priority order. One drone per angle. */
export const DRONE_ANGLES = ['close-up', 'wide', 'high', 'monument'];

/** Display names for the angle picker. */
export const DRONE_ANGLE_LABELS = {
  'close-up': 'Close Up',
  wide: 'Wide',
  high: 'High',
  monument: 'Monument',
};

/**
 * Formation slots: offset from the walker, in metres. Every slot hovers
 * ABOVE the walker (y > 0 always) — the drones look down on the action,
 * never at ankle height. Close Up rides near and low, Wide stands off,
 * High sits almost overhead, Monument pulls far back and up to frame
 * the walker against the landmark behind them.
 */
// Merlin, Dec 28 2026: "make the drones give my character a little
// space (this is for everyone, not just my account)" — every slot
// stands further off the character, and DRONE_CLEARANCE_M below is a
// hard bubble no drone may enter, on any host, for any account.
export const DRONE_FORMATION = [
  { droneId: 'drone-close-up', angle: 'close-up', offset: { x: 1.8, y: 2.6, z: 1.8 } },
  { droneId: 'drone-wide', angle: 'wide', offset: { x: -3.2, y: 3.2, z: 3.2 } },
  { droneId: 'drone-high', angle: 'high', offset: { x: 1.0, y: 5.0, z: -1.0 } },
  { droneId: 'drone-monument', angle: 'monument', offset: { x: -4.4, y: 4.2, z: -4.4 } },
];

/**
 * Personal-space bubble around the character's head (metres): no
 * drone ever sits closer than this, even mid-turn while easing
 * between slots. Derived number, Merlin to ratify.
 */
export const DRONE_CLEARANCE_M = 2.0;

/** Character head height above the feet pose (metres). */
export const DRONE_HEAD_M = 1.6;

/**
 * Push a drone position out of the character's clearance bubble.
 * Pure: returns the position unchanged when already clear.
 */
export function enforceDroneClearance(position, walkerPos, scale = 1) {
  if (!position || !walkerPos) return position;
  const head = { x: walkerPos.x, y: walkerPos.y + DRONE_HEAD_M * scale, z: walkerPos.z };
  const dx = position.x - head.x;
  const dy = position.y - head.y;
  const dz = position.z - head.z;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const min = DRONE_CLEARANCE_M * scale;
  if (dist >= min) return position;
  if (dist < 1e-6) return { x: head.x + min, y: position.y, z: head.z };
  const k = min / dist;
  return { x: head.x + dx * k, y: head.y + dy * k, z: head.z + dz * k };
}

/** Follow easing rate (per second): drones ease onto the walker, never snap. */
export const DRONE_FOLLOW_RATE = 2.5;

/** A drone counts as settled on its slot within this distance (metres). */
export const DRONE_SETTLE_M = 0.05;

/** Drone ids, in formation order. */
export function droneIds() {
  return DRONE_FORMATION.map((slot) => slot.droneId);
}

/** The formation slot for an angle id, or null. */
export function slotForAngle(angle) {
  return DRONE_FORMATION.find((slot) => slot.angle === angle) || null;
}

/** The formation slot for a drone id, or null. */
export function slotForDrone(droneId) {
  return DRONE_FORMATION.find((slot) => slot.droneId === droneId) || null;
}

/**
 * Target world position for a slot above the CHARACTER pose
 * { x, y, z, yaw } (feet + heading). The offset rotates with the
 * character's heading, so the formation turns with the character
 * instead of staying fixed to the world axes — or worse, the
 * screen. scale is world units per metre for scaled hosts.
 */
export function formationTarget(slot, walkerPos, scale = 1) {
  const w = walkerPos || { x: 0, y: 0, z: 0 };
  const yaw = Number.isFinite(w.yaw) ? w.yaw
    : (Number.isFinite(w.heading) ? w.heading : 0);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const ox = slot.offset.x * scale;
  const oz = slot.offset.z * scale;
  return {
    x: w.x + ox * cos + oz * sin,
    y: w.y + slot.offset.y * scale,
    z: w.z - ox * sin + oz * cos,
  };
}

/** Spawn the swarm above the character. Positions start on-slot. */
export function spawnDroneSwarm(walkerPos, scale = 1) {
  return DRONE_FORMATION.map((slot) => ({
    droneId: slot.droneId,
    angle: slot.angle,
    position: formationTarget(slot, walkerPos, scale),
  }));
}

/**
 * Beyond this gap the character teleported/respawned — drones snap
 * on-slot above the character instead of flying across the world.
 */
export const DRONE_TELEPORT_M = 40;

/**
 * One exponential-ease step toward a target: moves a fraction
 * (1 - exp(-rate * dt)) of the remaining gap, so a drone closes fast
 * from far away and settles gently on its slot. Pure in (pos, target).
 */
export function stepDroneTowards(position, target, dt, rate = DRONE_FOLLOW_RATE) {
  const t = 1 - Math.exp(-rate * Math.max(0, dt));
  return {
    x: position.x + (target.x - position.x) * t,
    y: position.y + (target.y - position.y) * t,
    z: position.z + (target.z - position.z) * t,
  };
}

/** Distance between two {x, y, z} positions, in metres. */
export function distanceBetween(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Step every drone one frame toward its formation slot above the walker.
 * Mutates the drones array in place (the dino-companion update shape)
 * and returns it. A drone already on-slot stays on-slot.
 */
export function updateDroneSwarm(drones, walkerPos, dt, scale = 1) {
  if (!Array.isArray(drones)) return drones;
  for (const drone of drones) {
    if (!drone || !drone.position) continue;
    const slot = slotForDrone(drone.droneId);
    if (!slot) continue;
    const target = formationTarget(slot, walkerPos, scale);
    drone.position = enforceDroneClearance(
      distanceBetween(drone.position, target) > DRONE_TELEPORT_M * scale
        ? target
        : stepDroneTowards(drone.position, target, dt),
      walkerPos,
      scale,
    );
  }
  return drones;
}

/** True when a drone sits on its slot (within DRONE_SETTLE_M). */
export function droneSettled(drone, walkerPos) {
  if (!drone || !drone.position) return false;
  const slot = slotForDrone(drone.droneId);
  if (!slot) return false;
  return distanceBetween(drone.position, formationTarget(slot, walkerPos)) <= DRONE_SETTLE_M;
}

/**
 * Director pick: the optimal angle for the nearest point of interest.
 * pois are {x, y, z} world positions (landmarks, the action, the walker
 * themself when nothing else is near). Bands, in metres from the walker:
 *   under 12 m — Close Up (the action is right here);
 *   12–45 m — Wide (frame walker + what they are near);
 *   over 45 m — Monument (pull back, landmark + walker in one shot);
 *   a point of interest more than 6 m ABOVE the walker — High (look down
 *   on it from overhead, whatever its distance).
 * No points of interest: Wide, the honest default framing.
 */
export function directorPick(pois, walkerPos) {
  const w = walkerPos || { x: 0, y: 0, z: 0 };
  if (!Array.isArray(pois) || pois.length === 0) return 'wide';
  let nearest = null;
  let nearestDist = Infinity;
  for (const poi of pois) {
    if (!poi) continue;
    const d = distanceBetween(poi, w);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = poi;
    }
  }
  if (!nearest) return 'wide';
  if (nearest.y - w.y > 6) return 'high';
  if (nearestDist < 12) return 'close-up';
  if (nearestDist > 45) return 'monument';
  return 'wide';
}

/**
 * The live feed state. ONE active angle at all times — the single live
 * render rides it; the other three drones hold their angles off-air.
 * lockedAngle (a user-picked angle) beats the director until unlocked.
 */
export function createFeedState() {
  return { activeAngle: 'wide', lockedAngle: null, cuts: 0 };
}

/** The angles currently live on the feed: exactly one, always. */
export function activeFeedAngles(feedState) {
  if (!feedState || !feedState.activeAngle) return [];
  return [feedState.activeAngle];
}

/** Switch the live feed to an angle (a cut). Returns a new state. */
export function setFeedAngle(feedState, angle) {
  if (!DRONE_ANGLES.includes(angle)) return feedState;
  const next = { ...(feedState || createFeedState()) };
  if (next.activeAngle !== angle) next.cuts = (next.cuts || 0) + 1;
  next.activeAngle = angle;
  return next;
}

/** Lock the feed on a user-picked angle: the director stops cutting. */
export function lockFeedAngle(feedState, angle) {
  if (!DRONE_ANGLES.includes(angle)) return feedState;
  const next = setFeedAngle(feedState, angle);
  next.lockedAngle = angle;
  return next;
}

/** Release a lock: the director resumes cutting. */
export function unlockFeedAngle(feedState) {
  const next = { ...(feedState || createFeedState()) };
  next.lockedAngle = null;
  return next;
}

/**
 * One director step: if the user locked an angle, the feed stays there;
 * otherwise the director picks from the points of interest and the feed
 * cuts when the pick changes. Returns a new state.
 */
export function directorCut(feedState, pois, walkerPos) {
  const state = feedState || createFeedState();
  if (state.lockedAngle) return setFeedAngle(state, state.lockedAngle);
  return setFeedAngle(state, directorPick(pois, walkerPos));
}
