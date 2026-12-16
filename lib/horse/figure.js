// lib/horse/figure.js — shared summonable horse for every walkable
// realm (Merlin, Dec 16 2026: summon a horse in any realm; horses
// run/walk properly). Middle-earth keeps its placed Rohan horses;
// every other realm mounts THIS: one state machine, one procedural
// horse figure (body/neck/head/mane/tail + four swinging legs, gait
// pose from lib/horse/gait.js), one update step. Realm code only
// supplies the player pose and swaps its walk speed for the gait
// speed while mounted — colliders/terrain stay realm-owned, so the
// horse stops dead at walls exactly like the walker does.
import {
  GAIT_SPEEDS, gaitForSpeed, gaitPhaseRate, horseGaitPose,
  horseSummonSpot, nextGaitSpeed,
} from './gait.js';

/** Seat height above the ground the horse stands on (rider eye). */
export const HORSE_SEAT_EYE_M = 2.85;

export function createHorseState() {
  return {
    status: 'none', // none | waiting | mounted
    gaitSpeed: GAIT_SPEEDS.trot,
    spot: null, // { x, z, yaw } where the waiting horse stands
    needsSpot: false, // scene settles the spot beside the rider
    phase: 0,
    seatBob: 0,
  };
}

export function horseSummon(state) {
  if (!state || state.status === 'mounted') return state;
  state.status = 'waiting';
  state.needsSpot = true;
  return state;
}

export function horseMount(state) {
  if (!state || state.status !== 'waiting') return state;
  state.status = 'mounted';
  state.needsSpot = false;
  return state;
}

export function horseDismount(state) {
  if (!state || state.status !== 'mounted') return state;
  state.status = 'waiting';
  state.needsSpot = true; // waits beside where the rider stepped off
  return state;
}

export function horseRecall(state) {
  if (!state) return state;
  state.status = 'none';
  state.spot = null;
  state.needsSpot = false;
  return state;
}

export function horseCycleGait(state) {
  if (!state) return state;
  state.gaitSpeed = nextGaitSpeed(state.gaitSpeed);
  return state;
}

export function horseGaitLabel(state) {
  return gaitForSpeed(state ? state.gaitSpeed : 0);
}

/** Walk speed for a realm step: gait speed mounted, else fallback. */
export function horseSpeed(state, fallback) {
  return state && state.status === 'mounted' ? state.gaitSpeed : fallback;
}

function part(THREE, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

/** Procedural horse, facing +Z, feet at y=0, back at ~1.55 m.
 *  Legs are hip pivots so the gait swing reads; neck/head/mane/tail
 *  are named parts the update step animates. No external model, so
 *  it loads in every realm with zero bandwidth. */
export function buildHorseFigure(THREE, { coat = 0x6b4a2f, mane = 0x2e2018 } = {}) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const coatMat = new THREE.MeshLambertMaterial({ color: coat });
  const darkMat = new THREE.MeshLambertMaterial({ color: mane });
  const hoofMat = new THREE.MeshLambertMaterial({ color: 0x1c1712 });

  // Barrel + chest + rump (overlapping ellipsoids read as one horse).
  const barrel = part(THREE, new THREE.SphereGeometry(0.52, 14, 10), coatMat, 0, 1.28, 0);
  barrel.scale.set(0.78, 0.92, 1.85);
  body.add(barrel);
  const chest = part(THREE, new THREE.SphereGeometry(0.44, 12, 10), coatMat, 0, 1.3, 0.78);
  chest.scale.set(0.8, 0.95, 1);
  body.add(chest);
  const rump = part(THREE, new THREE.SphereGeometry(0.46, 12, 10), coatMat, 0, 1.34, -0.8);
  rump.scale.set(0.82, 0.95, 1);
  body.add(rump);
  // Saddle blanket + saddle where the rider sits.
  body.add(part(THREE, new THREE.BoxGeometry(0.72, 0.07, 0.85),
    new THREE.MeshLambertMaterial({ color: 0x7a2e35 }), 0, 1.72, -0.05));
  body.add(part(THREE, new THREE.BoxGeometry(0.5, 0.12, 0.62),
    new THREE.MeshLambertMaterial({ color: 0x4a3220 }), 0, 1.8, -0.05));

  // Neck + head pivot at the withers so gait bob rocks the head.
  const neck = new THREE.Group();
  neck.position.set(0, 1.5, 0.95);
  body.add(neck);
  const neckMesh = part(THREE, new THREE.CylinderGeometry(0.2, 0.34, 0.95, 10), coatMat, 0, 0.34, 0.22, 0.72);
  neck.add(neckMesh);
  const head = part(THREE, new THREE.BoxGeometry(0.3, 0.36, 0.78), coatMat, 0, 0.78, 0.62, 0.5);
  neck.add(head);
  const muzzle = part(THREE, new THREE.BoxGeometry(0.24, 0.26, 0.34), darkMat, 0, 0.62, 0.98, 0.5);
  neck.add(muzzle);
  for (const s of [-1, 1]) {
    neck.add(part(THREE, new THREE.ConeGeometry(0.07, 0.24, 6), coatMat, s * 0.13, 1.08, 0.38, -0.25, 0, s * -0.2));
    const eye = part(THREE, new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x120c08 }), s * 0.16, 0.88, 0.66);
    neck.add(eye);
  }
  // Mane ridge down the neck crest.
  const maneMesh = part(THREE, new THREE.BoxGeometry(0.09, 1.0, 0.3), darkMat, 0, 0.48, 0.02, 0.72);
  neck.add(maneMesh);

  // Tail pivot at the rump.
  const tail = new THREE.Group();
  tail.position.set(0, 1.55, -1.18);
  body.add(tail);
  tail.add(part(THREE, new THREE.CylinderGeometry(0.07, 0.16, 0.95, 8), darkMat, 0, -0.42, -0.14, 0.3));

  // Four legs: hip pivot -> upper, knee -> cannon + hoof.
  const legs = [];
  const legPos = [
    { x: -0.26, z: 0.72, front: true }, { x: 0.26, z: 0.72, front: true },
    { x: -0.28, z: -0.78, front: false }, { x: 0.28, z: -0.78, front: false },
  ];
  for (const lp of legPos) {
    const hip = new THREE.Group();
    hip.position.set(lp.x, 1.12, lp.z);
    body.add(hip);
    hip.add(part(THREE, new THREE.CylinderGeometry(0.13, 0.09, 0.62, 8), coatMat, 0, -0.3, 0));
    const knee = new THREE.Group();
    knee.position.set(0, -0.6, 0);
    hip.add(knee);
    knee.add(part(THREE, new THREE.CylinderGeometry(0.075, 0.06, 0.5, 8), coatMat, 0, -0.24, 0));
    knee.add(part(THREE, new THREE.BoxGeometry(0.15, 0.11, 0.2), hoofMat, 0, -0.5, 0.03));
    legs.push({ hip, knee, front: lp.front, side: Math.sign(lp.x) });
  }

  group.userData.horseParts = { body, neck, tail, legs, maneMesh };
  group.visible = false;
  return group;
}

/** One frame of horse. player = { x, y (ground), z, yaw, speed }
 *  where yaw is the three.js camera yaw (forward = -sin,-cos) unless
 *  player.horseYaw is given (figure facing, forward = sin,cos — the
 *  lib/horse/gait.js convention). speed = actual ground speed this
 *  frame (0 when the stick is centred) so legs never gallop in
 *  place. Returns the seat bob for the rider camera. */
export function updateHorseFigure(fig, state, player, dt) {
  if (!fig || !state || !player) return 0;
  if (state.status === 'none') { fig.visible = false; state.seatBob = 0; return 0; }
  const horseYaw = player.horseYaw != null ? player.horseYaw : player.yaw + Math.PI;
  if (state.needsSpot) {
    state.spot = horseSummonSpot({ x: player.x, z: player.z, yaw: horseYaw });
    state.needsSpot = false;
  }
  const parts = fig.userData.horseParts;
  const mounted = state.status === 'mounted';
  const speed = mounted ? Math.max(0, player.speed || 0) : 0;
  state.phase += gaitPhaseRate(speed) * Math.min(dt || 0, 0.05);
  const pose = horseGaitPose({ speed, phase: state.phase });
  state.seatBob = mounted ? pose.bobY : 0;

  fig.visible = true;
  if (mounted) {
    // Horse centre a touch ahead of the rider so neck/head read in
    // first person and the saddle sits under the camera.
    const fx = Math.sin(horseYaw), fz = Math.cos(horseYaw);
    fig.position.set(player.x + fx * 0.25, (player.y || 0) + pose.bobY * 0.4, player.z + fz * 0.25);
    fig.rotation.set(0, horseYaw, 0);
  } else if (state.spot) {
    fig.position.set(state.spot.x, player.y || 0, state.spot.z);
    fig.rotation.set(0, state.spot.yaw, 0);
  }
  if (parts) {
    parts.body.position.y = pose.bobY;
    parts.body.rotation.x = pose.pitchX;
    parts.body.rotation.z = pose.rollZ;
    parts.neck.rotation.x = pose.pitchX * 1.6 + (mounted ? Math.sin(state.phase) * 0.05 : Math.sin(state.phase * 0 + performance.now() / 1600) * 0.04);
    parts.tail.rotation.z = pose.maneSway * 2.2;
    parts.tail.rotation.x = speed > 13 ? -0.35 : 0;
    for (const leg of parts.legs) {
      // Diagonal pairs: front-left with rear-right (trot law from
      // gait.js legFront/legRear readouts).
      const diag = (leg.front && leg.side < 0) || (!leg.front && leg.side > 0);
      const swing = leg.front ? pose.legFront : pose.legRear;
      leg.hip.rotation.x = diag ? swing : -swing;
      leg.knee.rotation.x = Math.max(0, (diag ? -swing : swing)) * 0.9;
    }
  }
  return state.seatBob;
}
