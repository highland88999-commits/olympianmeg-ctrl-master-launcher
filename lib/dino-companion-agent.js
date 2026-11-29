// lib/dino-companion-agent.js
// THE COMPANION DINO AGENT (Merlin, 2026-11-26): agents operate
// companion dinos AND their body parts. The dino's hunt is an
// agent decision — PERCEIVE → DECIDE → ACT on the shared
// character-agent runner (lib/world/character-agent.js), the
// same brain as the Swamp Run alligators. The agent never kills
// and never writes damage itself: it reports a dinoHit event
// and the realm engine applies it (damageOrc / damageBoss) and
// awards the XP. The dino's mode/timers live on its entity, as
// the house rule demands.
//
// ROLLOUT PLACE: companion dinos sit right after the land-dino
// graze step in the shared rollout (see AGENT_ROLLOUT in
// lib/world/character-agent.js) — they ARE raised land dinos,
// tamed, hunting beside their owner instead of grazing.
//
// MODES: heel (at the owner's heel) | chase (closing on the
// target) | attack (in range, throwing the agent's pick of
// bite / tail / stomp / charge) | return (past the 30 m leash,
// hurrying back — the hunt never strands the dino).
//
// BODY PARTS — the honest rig facts (read off the GLBs):
// the Tripo rigs carry NO jaw bone and NO tail bone, in either
// the Mixamo baby rig (mixamorig:Head/Neck, no jaw, no tail)
// or the adult rigs (Head/NeckTwist, Spine, Pelvis — no jaw,
// no tail). The tail mesh is skinned to the hips/spine, the
// head IS the jaw on these rigs. So the agent drives:
//   bite       -> head + neck pitch (the whole head lunges —
//                 the jaw on this rig) + a spine dip.
//   tail swipe -> hips/pelvis + spine yaw (the tail hangs off
//                 those bones, so swinging them swings it).
//   stomp      -> leg bones (upleg/thigh down to foot/toe),
//                 alternating sides.
//   charge     -> legs in a run cycle + spine pitched forward.
// If a future rig ships a real jaw/tail bone (a name holding
// 'jaw', 'mandible', 'chin', 'tail'), classifyDinoBones picks
// it up and the bite/tail poses drive it directly — the pose
// code already prefers the real bone when one exists.
//
// THE T-REX ARMS (Merlin, 2026-11-28): the baby T. rex's
// Mixamo rig holds its arms straight out sideways in the bind
// pose — it reads as a hug, not a theropod. trexArmTuckForBone
// is the corrective rest pose, measured off the real head GLBs
// in a headless render: the shoulders pull in, the upper arms
// swing down-forward, the forearms flex forward, so the short
// arms hang close to the chest pointing forward/down, the way
// real T. rex arms do. The companion applies it every frame, so
// the arms stay tucked through every attack — no arm swing, no
// hug. It is T. rex only (picker id 'tyrannosaurus' or registry
// slug 'tyrannosaurus-rex'): other species keep their bind pose,
// and the wild Earth 2 adult T. rex already hangs its arms
// down-forward, so it needs no tuck. The adult Tripo-humanoid
// rig gets the same treatment at a smaller angle, in case it
// ever loads as a companion.
// THE BITE (Merlin, 2026-11-28): a real dino attacks with its
// teeth — the head leads. The bite is three beats: REAR (the
// head lifts, the jaw opens), SNAP (the head thrusts down onto
// the prey and the jaw shuts, the body steps in with it —
// biteLungeAt), SETTLE (everything eases home). The head IS the
// jaw on these rigs, so the open reads as the head lifting and
// the snap as the head driving down.
// THE WALK (Merlin, 2026-11-28): a real theropod walks head-
// forward with its tail as counterbalance. walkPoseFor is the
// companion's stride: the legs alternate with the distance
// walked, the head holds forward, the hips sway so the tail
// follows.

import {
  createCharacterAgent,
  headingTo,
  turnToward,
  moveForward,
} from './world/character-agent.js';
import {
  ALLY_FOLLOW_RANGE_M,
  ALLY_IDLE_RANGE_M,
  ALLY_MAX_RANGE_M,
} from './earth2/breeding.js';
import { statsForLevel, pickAttack, ATTACK_RANGE } from './dino-xp.js';

/** How long one attack pose plays (seconds). */
export const ATTACK_ANIM_S = 0.5;

/** Charge speed: a flat burst, faster than any chase. */
export const CHARGE_SPEED = 9;

/** The T. rex, either by its picker id or its registry slug. */
export function isTrexSpecies(species) {
  const n = normBone(species);
  return n === 'tyrannosaurus' || n === 'tyrannosaurusrex';
}

/**
 * The head-pitch sign for a skeleton (measured off the real
 * head GLBs in a headless render): on the Mixamo baby rigs the
 * head pitches UP on a positive rotation.x, on the Tripo rigs
 * it pitches DOWN. The pose code writes head deltas for the
 * Tripo sign (+1) and multiplies by this when the skeleton is
 * Mixamo (-1), so a bite pitches the head down on both rigs.
 * The neck and spine share their sign on both rigs (negative
 * x pitches the front end down), so only the head — and the
 * jaw, its child — take the flip.
 */
export function headPitchSignForBones(boneNames) {
  for (const name of boneNames || []) {
    if (normBone(name).includes('mixamorig')) return -1;
  }
  return 1;
}

/**
 * The T. rex arm tuck, per bone (radians, added to the bind
 * rotation — the same mechanism as attackPoseFor). Measured off
 * the real head GLBs in a headless render (the baby GLB and the
 * adult GLB): the Mixamo baby rig's arms hang straight out
 * sideways in the bind pose (the hug); these deltas pull them
 * down-forward and close to the chest. Returns null for bones
 * the tuck never touches — fingers, hands, legs, anything that
 * is not the arm chain. Works on both the GLB JSON spelling
 * (mixamorig:LeftArm) and the runtime spelling three.js loads
 * (mixamorigLeftArm): normBone strips the colon either way.
 */
export function trexArmTuckForBone(boneName) {
  const n = normBone(boneName);
  if (!n) return null;
  // Fingers are never posed — the tuck is the arm chain only.
  if (n.includes('index') || n.includes('middle') || n.includes('pinky')
    || n.includes('ring') || n.includes('thumb')) return null;
  const isLeft = n.includes('left') || n.startsWith('l');
  const isRight = n.includes('right') || n.startsWith('r');
  if (!isLeft && !isRight) return null;
  const s = isLeft ? -1 : 1; // swing-forward sign: left z -, right z +
  // Mixamo baby rig (mixamorig…): shoulder in, upper arm down-
  // forward, forearm flexed forward.
  if (n.includes('mixamorig')) {
    if (n.includes('shoulder')) return { x: -0.15, y: 0, z: 0.10 * s };
    if (n.includes('forearm')) return { x: 0.5, y: 0, z: 0 };
    if (n.includes('arm')) return { x: -1.35, y: 0, z: 1.05 * s };
    return null;
  }
  // Tripo humanoid rig (L_Upperarm…): the adult already hangs
  // its arms down-forward, so the correction is small.
  if (n.includes('upperarm')) return { x: -0.25, y: 0, z: 0.35 * s };
  if (n.includes('forearm')) return { x: 0.35, y: 0, z: 0 };
  return null;
}

/** How far the body steps into a bite, as a share of body length. */
export const BITE_LUNGE_FRACTION = 0.15;

/**
 * The bite's step-in, cumulative 0..1 across the pose: still
 * through the rear, landing with the snap, held after — the
 * dino steps into the bite and stays stepped in.
 */
export function biteLungeAt(phase) {
  const p = Math.max(0, Math.min(1, Number(phase) || 0));
  const u = Math.max(0, Math.min(1, (p - 0.3) / 0.25));
  return 1 - (1 - u) * (1 - u);
}

/**
 * The walk cycle, as rotation deltas (radians) at a stride
 * phase: the legs alternate front-to-back, the head holds
 * forward, the spine bobs, the hips sway so the tail — skinned
 * to them — counterbalances. The caller splits the legs delta
 * left/right (the charge flip) and scales the whole pose by a
 * walk amplitude that eases in and out as the dino starts and
 * stops, so it never pops. headSign is the rig's head-pitch
 * sign (headPitchSignForBones): the head holds forward — down
 * — on both rigs.
 */
export function walkPoseFor(stride, headSign = 1) {
  const s = Number(stride) || 0;
  const hs = headSign < 0 ? -1 : 1;
  return {
    jaw: { x: 0, y: 0, z: 0 },
    head: { x: 0.06 * hs, y: 0, z: 0 },
    neck: { x: 0, y: 0, z: 0 },
    spine: { x: 0.04 * Math.sin(2 * s), y: 0, z: 0 },
    hips: { x: 0, y: 0.05 * Math.sin(s), z: 0 },
    legs: { x: 0.3 * Math.sin(s), y: 0, z: 0 },
  };
}

/** Stride phase (radians) gained per metre walked at a body length. */
export function walkStrideAdvance(movedM, bodyLengthM) {
  const len = Math.max(0.1, Number(bodyLengthM) || 1);
  return Math.max(0, Number(movedM) || 0) * 4.2 / len;
}

function normBone(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Sort a skeleton's bone names into the parts the agent drives.
 * Returns { jaw, head, neck, spine, hips, legs, arms } — arrays
 * of bone names as given. Works on both rigs in the repo: the
 * Mixamo baby rig (mixamorig:LeftUpLeg…) and the adult Tripo
 * rigs (L_Thigh…, tripo::0_Left_Limb_…).
 */
export function classifyDinoBones(boneNames) {
  const out = { jaw: [], head: [], neck: [], spine: [], hips: [], legs: [], arms: [] };
  for (const raw of boneNames || []) {
    const n = normBone(raw);
    if (!n) continue;
    if (n.includes('jaw') || n.includes('mandible') || n.includes('chin')) { out.jaw.push(raw); continue; }
    if (n.includes('tail')) { out.spine.push(raw); continue; }
    if (n.includes('head') || n.includes('skull') || n.includes('facialbone') || n.includes('eye')) {
      if (n.includes('eye')) continue;
      out.head.push(raw); continue;
    }
    if (n.includes('neck')) { out.neck.push(raw); continue; }
    if (n.includes('spine') || n.includes('waist')) { out.spine.push(raw); continue; }
    if (n.includes('hips') || n.includes('pelvis') || n.includes('hip')) { out.hips.push(raw); continue; }
    if (n.includes('thigh') || n.includes('calf') || n.includes('upleg') || n.includes('leg')
      || n.includes('foot') || n.includes('toe') || n.includes('knee') || n.includes('limb')
      || n.includes('shin') || n.includes('ankle')) { out.legs.push(raw); continue; }
    if (n.includes('shoulder') || n.includes('upperarm') || n.includes('forearm')
      || n.includes('arm') || n.includes('hand') || n.includes('clavicle') || n.includes('elbow')) {
      out.arms.push(raw); continue;
    }
  }
  return out;
}

/**
 * Rotation deltas (radians) for one attack at a phase 0..1 —
 * wind-up, strike, settle. Keys are the bone groups from
 * classifyDinoBones; the scene adds them to each bone's base
 * rotation, so the bind pose is never overwritten. headSign is
 * the rig's head-pitch sign (headPitchSignForBones, +1 Tripo,
 * -1 Mixamo): the head and jaw deltas are written for the
 * Tripo sign and flipped for Mixamo, so a bite pitches the
 * head down on both rigs. The neck and spine share their sign
 * on both rigs — negative x pitches the front end down — so
 * their deltas are written negative-for-down with no flip.
 * (Measured off the real head GLBs: the old bite's positive
 * head/neck/spine arched the baby's whole front end UP — it
 * reared, it never bit down.)
 *   bite: REAR (head lifts, jaw opens) -> SNAP (head thrusts
 *         down, jaw shuts) -> SETTLE. The head leads: it is the
 *         first and biggest mover, and the only jaw on the rig.
 *   tail: hips + spine yaw in a sweep (the tail rides them).
 *   stomp: legs lift then slam (alternating sides by phase).
 *   charge: legs run, spine leans into it.
 */
export function attackPoseFor(kind, phase, headSign = 1) {
  const p = Math.max(0, Math.min(1, Number(phase) || 0));
  const hs = headSign < 0 ? -1 : 1;
  const strike = Math.sin(p * Math.PI); // 0 -> 1 -> 0 across the pose
  const windup = p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const smooth = (a, b, x) => {
    const u = clamp01((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  const easeOut = (a, b, x) => {
    const u = clamp01((x - a) / (b - a));
    return 1 - (1 - u) * (1 - u); // fast start, slow end — a snap
  };
  if (kind === 'bite') {
    // Three beats in 0.5 s. REAR (0–0.3): the head lifts and the
    // jaw opens. SNAP (0.3–0.55): the head thrusts down onto the
    // prey and the jaw shuts — the fast ease-out is the snap.
    // SETTLE (0.55–1): everything eases home. The head IS the
    // jaw on these rigs (no jaw bone), so the open reads as the
    // head lifting and the snap as the head driving down; a rig
    // with a real jaw bone opens/shuts it on the same beats.
    const rear = smooth(0, 0.3, p);
    const snap = easeOut(0.3, 0.55, p);
    const settle = smooth(0.55, 1, p);
    const up = rear * (1 - snap);
    const down = snap * (1 - settle);
    return {
      jaw: { x: hs * -0.55 * up || 0, y: 0, z: 0 },
      head: { x: hs * (-0.18 * up + 0.62 * down), y: 0, z: 0 },
      neck: { x: 0.08 * up - 0.38 * down, y: 0, z: 0 },
      spine: { x: 0.05 * up - 0.16 * down, y: 0, z: 0 },
      hips: { x: 0, y: 0, z: 0 },
      legs: { x: 0, y: 0, z: 0 },
    };
  }
  if (kind === 'tail') {
    // One sweep across the pose: hips and spine yaw together,
    // carrying the tail (skinned to them) through the crowd.
    const sweep = 0.7 * Math.sin(p * Math.PI);
    return {
      jaw: { x: 0, y: 0, z: 0 },
      head: { x: 0, y: 0.2 * strike, z: 0 },
      neck: { x: 0, y: 0.15 * strike, z: 0 },
      spine: { x: 0, y: sweep, z: 0 },
      hips: { x: 0, y: sweep * 0.8, z: 0 },
      legs: { x: 0, y: 0, z: 0 },
    };
  }
  if (kind === 'stomp') {
    // The lift rises with the strike so the pose starts at
    // rest (phase 0 = bind) instead of popping the legs up on
    // the first frame, then slams back home.
    const lift = strike * 0.5;
    return {
      jaw: { x: 0, y: 0, z: 0 },
      head: { x: hs * 0.1 * strike || 0, y: 0, z: 0 },
      neck: { x: 0, y: 0, z: 0 },
      spine: { x: -0.08 * strike || 0, y: 0, z: 0 },
      hips: { x: 0, y: 0, z: 0 },
      legs: { x: -lift + 0.15 * strike, y: 0, z: 0 },
    };
  }
  if (kind === 'charge') {
    const run = Math.sin(p * Math.PI * 2) * 0.55;
    return {
      jaw: { x: 0, y: 0, z: 0 },
      head: { x: hs * 0.08 * strike || 0, y: 0, z: 0 },
      neck: { x: -0.05 * strike || 0, y: 0, z: 0 },
      spine: { x: -0.22 * strike || 0, y: 0, z: 0 },
      hips: { x: 0, y: 0, z: 0 },
      legs: { x: run, y: 0, z: 0 },
    };
  }
  return {
    jaw: { x: 0, y: 0, z: 0 }, head: { x: 0, y: 0, z: 0 },
    neck: { x: 0, y: 0, z: 0 }, spine: { x: 0, y: 0, z: 0 },
    hips: { x: 0, y: 0, z: 0 }, legs: { x: 0, y: 0, z: 0 },
  };
}

// ── Target picking (pure) ──────────────────────────────────────

/** A hostile the agent may engage: alive, not an ally, not the owner. */
export function isEngageable(h, ownerId, dinoId) {
  if (!h) return false;
  if (h.alive === false || h.state === 'dead') return false;
  if (h.id === ownerId || h.id === dinoId) return false;
  if (h.isAlly) return false;
  return typeof h.x === 'number' && typeof h.z === 'number';
}

/**
 * The dino's target, in priority order (the breeding law's
 * allyAttackTarget, widened by savagery): the owner's target,
 * then whatever just hurt the owner, then — for opportunistic
 * and savage dinos — the nearest hostile inside chase range.
 * Defensive dinos never pick the third. Returns the hostile
 * record or null.
 */
export function pickCompanionTarget({ ownerTarget, attacker, hostiles, ownerId, dinoId, aggression, chaseRange, dx, dz }) {
  if (isEngageable(ownerTarget, ownerId, dinoId)) return ownerTarget;
  if (isEngageable(attacker, ownerId, dinoId)) return attacker;
  if (aggression === 'defensive') return null;
  let best = null;
  let bestD = Infinity;
  for (const h of hostiles || []) {
    if (!isEngageable(h, ownerId, dinoId)) continue;
    const d = Math.hypot(h.x - dx, h.z - dz);
    if (d <= chaseRange && d < bestD) { best = h; bestD = d; }
  }
  return best;
}

// ── The mode machine (pure: observations + dt in, plan out) ────

/**
 * obs: { mode, x, z, heading, ownerX, ownerZ, ownerDist,
 *        target, targetDist, nearby, attackT, level, stage,
 *        diet, posture } — the perceive() snapshot.
 * Returns { move, speed, turnTo, turnRate, mode, attack,
 *           attackT, events[] } — attack is the kind thrown
 * this tick (or null); events carry 'dinoHit' for the engine.
 */
export function decideCompanionAction(obs, dt) {
  const stats = statsForLevel(obs.level, obs.stage);
  const attackT = Math.max(0, (obs.attackT || 0) - dt);
  const base = { move: false, speed: stats.moveSpeed, mode: obs.mode || 'heel', attack: null, attackT, events: [] };

  // Past the leash: the hunt is over, hurry home to the owner.
  if (obs.ownerDist > ALLY_MAX_RANGE_M) {
    return {
      ...base, move: true, speed: CHARGE_SPEED, mode: 'return',
      turnTo: headingTo(obs.x, obs.z, obs.ownerX, obs.ownerZ), turnRate: 3.5,
    };
  }
  if (obs.mode === 'return') {
    if (obs.ownerDist <= ALLY_FOLLOW_RANGE_M) return { ...base, mode: 'heel' };
    return {
      ...base, move: true, speed: CHARGE_SPEED, mode: 'return',
      turnTo: headingTo(obs.x, obs.z, obs.ownerX, obs.ownerZ), turnRate: 3.5,
    };
  }

  const target = obs.target || null;
  if (!target) {
    // No fight: heel — trot to the owner past 8 m, idle within 3 m.
    if (obs.ownerDist > ALLY_FOLLOW_RANGE_M) {
      return {
        ...base, move: true, speed: 5, mode: 'heel',
        turnTo: headingTo(obs.x, obs.z, obs.ownerX, obs.ownerZ), turnRate: 3.5,
      };
    }
    if (obs.ownerDist < ALLY_IDLE_RANGE_M) return { ...base, mode: 'heel' };
    return {
      ...base, move: true, speed: 5, mode: 'heel',
      turnTo: headingTo(obs.x, obs.z, obs.ownerX, obs.ownerZ), turnRate: 3.5,
    };
  }

  // A target: close, then throw the agent's pick of attack.
  // The target may sit as far as chaseRange out — the dino
  // closes at hunt speed, charges the last 8 m, then strikes.
  const d = obs.targetDist;
  if (d > stats.chaseRange) return { ...base, mode: 'heel' };
  if (d > ATTACK_RANGE.charge) {
    return {
      ...base, move: true, speed: stats.moveSpeed, mode: 'chase',
      turnTo: headingTo(obs.x, obs.z, target.x, target.z), turnRate: 3.5,
    };
  }
  const attack = pickAttack({ diet: obs.diet, posture: obs.posture, dist: d, nearby: obs.nearby });
  if (!attack) return { ...base, mode: 'heel' }; // no attack fits — hold heel
  if (attack === 'charge') {
    return {
      ...base, move: true, speed: CHARGE_SPEED, mode: 'chase', attack: 'charge',
      turnTo: headingTo(obs.x, obs.z, target.x, target.z), turnRate: 3.5,
    };
  }
  // In range: face the target; strike when the cooldown is spent.
  // (pickAttack only returns a melee attack inside its range —
  // anything further out already came back as 'charge' above.)
  const facing = {
    ...base, move: false, mode: 'attack',
    turnTo: headingTo(obs.x, obs.z, target.x, target.z), turnRate: 6,
  };
  if (attackT > 0) return facing;
  return {
    ...facing,
    attack,
    attackT: stats.cooldown,
    events: [{
      type: 'dinoHit', target, attack, dmg: stats.damage,
    }],
  };
}

// ── The agent (shared runner) ──────────────────────────────────

/**
 * Build the companion's agent. ctx shape the realm passes per tick:
 *   { dino, owner: { x, z }, ownerId, ownerTarget, attacker,
 *     hostiles: [{ id, x, z, alive/state, kind, isAlly }] }
 * dino is the entity (its mode/timers live on it): { x, z,
 * heading, speed, mode, attackT, targetId, level, stage,
 * diet, posture }. The agent moves the entity with the shared
 * steering and reports dinoHit events; the realm applies them.
 */
export function createCompanionAgent({ dinoId, species }) {
  return createCharacterAgent({
    id: dinoId || 'companion-dino',
    kind: `companion-dino:${species || 'dinosaur'}`,
    fallback: { move: true, mode: 'heel', events: [] },
    perceive(ctx) {
      const d = ctx.dino;
      const stats = statsForLevel(d.level, d.stage);
      const ownerDist = Math.hypot(d.x - ctx.owner.x, d.z - ctx.owner.z);
      const target = pickCompanionTarget({
        ownerTarget: ctx.ownerTarget,
        attacker: ctx.attacker,
        hostiles: ctx.hostiles || [],
        ownerId: ctx.ownerId,
        dinoId,
        aggression: stats.aggression,
        chaseRange: stats.chaseRange,
        dx: d.x, dz: d.z,
      });
      let nearby = 0;
      for (const h of ctx.hostiles || []) {
        if (isEngageable(h, ctx.ownerId, dinoId)
          && Math.hypot(h.x - d.x, h.z - d.z) <= ATTACK_RANGE.tail) nearby += 1;
      }
      return {
        mode: d.mode || 'heel',
        x: d.x, z: d.z, heading: d.heading || 0,
        ownerX: ctx.owner.x, ownerZ: ctx.owner.z, ownerDist,
        target,
        targetDist: target ? Math.hypot(target.x - d.x, target.z - d.z) : Infinity,
        nearby,
        attackT: d.attackT || 0,
        level: d.level || 1,
        stage: d.stage || 'adult',
        diet: d.diet || 'carnivore',
        posture: d.posture || 'biped',
      };
    },
    decide: (obs, dt) => decideCompanionAction(obs, dt),
    act(ctx, action, dt) {
      const d = ctx.dino;
      if (action.turnTo != null) turnToward(d, action.turnTo, action.turnRate || 3.5, dt);
      if (action.move) {
        d.speed = action.speed || 5;
        moveForward(d, dt);
      }
      if (action.mode != null) d.mode = action.mode;
      if (action.attackT != null) d.attackT = action.attackT;
      if (action.attack) {
        d.attackKind = action.attack;
        d.attackAnimT = ATTACK_ANIM_S;
      }
      return (action.events || []).map((ev) => ({ ...ev, dinoId }));
    },
  });
}
