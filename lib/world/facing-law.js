// lib/world/facing-law.js — FACING LAW (Merlin Dec 21 2026 phone
// verdict: "players walking BACKWARDS with backpack on their
// CHEST; slingshot camera must be gone; user controls look and
// it PERSISTS").
//
// MEASURED, not assumed (Dec 22 2026): every roster GLB was
// downloaded and its bind-pose bones read. Toe bones sit +X of
// the ankle/foot bones (creatures: head bones +X of tail bones)
// in EVERY measurable model — Neo, Luke, Vader, Hulk, the whole
// q001–q043 Tripo wave and the Hawkins/Operatives wave alike.
// There is NO per-character facing variance in this roster.
// The old tower code carried a one-off exception ("Luke's GLB
// natives the opposite way", model yaw 0 instead of π) — that
// exception WAS the backwards walk: Luke faced the camera with
// the backpack on his chest. Peers had no model yaw at all, so
// every peer walked backwards too.
//
// THE PIPELINE, end to end:
//  · GLB native face: +X (measured, table below).
//  · lib/kombat/glb-fighter.js yawGroup rotation.y = -π/2 turns
//    +X to +Z, so an attachCharacterGlb / presence handle faces
//    +Z in its host group's space. (Kombat rig roots are built
//    for a +Z-facing body; that quarter-turn is theirs, kept.)
//  · Heading space (tower + camera law): forward at heading h
//    is (-sin h, -cos h) — -Z at h = 0. The avatar group takes
//    rotation.y = heading, so the model inside it needs yaw π
//    to put its +Z face onto the -Z forward. Backpack local
//    +Z is then the BACK: opposite the face, toward the
//    third-person camera behind. Never the chest.
//  · A peer host has no avatar group around it, so the host
//    itself takes rotation.y = heading + π.
//
// THE LAW:
//  1. Model forward == movement/heading direction, always.
//     Turn-run (default): face eases to the stick direction and
//     runs. Backpedal (user setting only) and ADS: face stays
//     camera-forward while velocity retreats/strafes — the
//     backpack is still on the back, facing the camera behind.
//  2. Backpack on the BACK: local +Z in heading space, opposite
//     the face, visible to the camera behind. Never chest.
//  3. Camera look is user-owned and persistent (camera-law.js):
//     drag sets yaw/pitch, release NEVER recenters on foot, and
//     transitions (elevator arrival, dismount) SEED the camera
//     state to where the user is already looking instead of
//     letting it swing back to a stale yaw — that swing was
//     the slingshot. Camera position rides the orbit pose
//     directly; lerping position across a fast drag cuts the
//     chord through the player (the other slingshot).
//  4. Body semi-transparent in third person, backpack opaque
//     (camera-law PLAYER_OPACITY_*; the tower excludes the
//     backpack group from the opacity pass).
//
// Pure: no DOM, no React, no THREE. Node tests drive it directly.

import { CHARACTERS } from '../characters/roster.js';
import { cameraRelativeMove, wrapYaw } from './camera-law.js';
import { BACKPEDAL_FACTOR, WALK_SPEED } from '../skyscraper/movement.js';

/** Native GLB face axis for the whole pipeline (measured). */
export const NATIVE_FACE = '+x';
/** Face direction inside an embodiment handle's host space:
 *  glb-fighter's -π/2 yawGroup maps native +X onto +Z. */
export const HANDLE_FACE_LOCAL = { x: 0, z: 1 };
/** Forward in heading space at heading 0. */
export const HEADING_FORWARD_LOCAL = { x: 0, z: -1 };

/**
 * Measured native facing per roster character (Dec 22 2026,
 * bind-pose toe-vs-ankle / head-vs-tail bone deltas from the
 * hosted GLBs). Every measurable model faces +X. The three
 * unmeasurable ones have no toe/head-tail bones to read
 * (Slimer + B.O.B. are single-node unrigged, Mind Flayer's
 * bones carry no toe/head names) — they take the pipeline
 * default, which Kombat's quarter-turn already assumes.
 * If a future model genuinely natives -X, add it to
 * FACING_EXCEPTIONS with its measurement — never a one-off
 * conditional in a scene file again.
 */
export const UNMEASURED_FACING_IDS = [
  'q029-slimer', 'q041-b-o-b', 'q050-mind-flayer', 'q051-mind-flayer-hybrid',
];
export const MEASURED_NATIVE_FACE = Object.freeze(Object.fromEntries(
  CHARACTERS
    .filter((c) => !UNMEASURED_FACING_IDS.includes(c.id))
    .map((c) => [c.id, NATIVE_FACE]),
));
/** Measured exceptions to the +X pipeline default. Empty: the
 *  roster has no variance. Luke was measured — he faces +X
 *  like everyone else; his old yaw-0 exception is deleted. */
export const FACING_EXCEPTIONS = Object.freeze({});

export function nativeFaceFor(characterId) {
  if (characterId && FACING_EXCEPTIONS[characterId]) return FACING_EXCEPTIONS[characterId];
  if (characterId && MEASURED_NATIVE_FACE[characterId]) return MEASURED_NATIVE_FACE[characterId];
  return NATIVE_FACE; // unmeasured / unknown: pipeline default
}

/**
 * Yaw to apply to the model INSIDE a heading group
 * (rotation.y = heading) so the model's face lands on the
 * heading forward (-Z local). Handle faces +Z, so π. A model
 * measured native -X would face -Z in handle space and take 0.
 */
export function modelYawOffset(characterId) {
  return nativeFaceFor(characterId) === '-x' ? 0 : Math.PI;
}

/**
 * Yaw for a peer embodiment host standing in world space at the
 * peer's broadcast heading. No avatar group wraps it, so the
 * host carries heading + model offset itself. (The tower used
 * bare heading here — every peer walked backwards.)
 */
export function peerHostYaw(heading, characterId) {
  return wrapYaw((Number(heading) || 0) + modelYawOffset(characterId));
}

/** Heading forward (unit): (-sin h, -cos h), -Z at h = 0. */
export function faceVector(heading) {
  const h = Number(heading) || 0;
  return { x: -Math.sin(h) + 0, z: -Math.cos(h) + 0 };
}
/** Directly behind the face — where the backpack and the
 *  third-person camera live. */
export function backVector(heading) {
  const f = faceVector(heading);
  return { x: -f.x + 0, z: -f.z + 0 };
}

/** Rotate a heading-space local offset into world space. */
export function headingLocalToWorld(heading, local) {
  const h = Number(heading) || 0;
  const c = Math.cos(h), s = Math.sin(h);
  return {
    x: local.x * c + local.z * s,
    y: local.y || 0,
    z: -local.x * s + local.z * c,
  };
}

/** The backpack in heading space: on the BACK (+Z local,
 *  opposite the -Z face), shoulder height. The tower mounts
 *  its backpack group exactly here. */
export const BACKPACK_LOCAL = Object.freeze({ x: 0, y: 1.30, z: 0.24 });

/** True when the backpack offset sits behind the face for this
 *  heading (dot with forward < 0) — on the back, never chest. */
export function backpackOnBack(heading, local = BACKPACK_LOCAL) {
  const off = headingLocalToWorld(heading, local);
  const f = faceVector(heading);
  return off.x * f.x + off.z * f.z < 0;
}

/**
 * Gait lean application: gaitPose lean > 0 means "lean INTO
 * the forward" (sprint/falling). In heading space forward is
 * -Z, and rotation.x > 0 tips the body's top toward +Z — the
 * backpack side, a backwards lean. So the engine applies the
 * negation. (The tower applied +lean: runners leaned back
 * toward the camera while running away from it.)
 */
export function gaitLeanRotationX(lean) {
  return -(Number(lean) || 0) + 0;
}

/**
 * One frame of facing truth, mirroring the tower's branches:
 *  · ADS: face camera-forward, strafe at ADS speed.
 *  · Backpedal setting + stick down: face camera-forward,
 *    retreat slower. Backpack still opposite the face.
 *  · Turn-run (default): face the movement direction; stick
 *    down turns 180 and runs — never walks backwards.
 * Returns { faceYaw, vx, vz, mode } or idle (face = heading).
 */
export function facingForMove({ cameraYaw = 0, joy = null, backMode = 'turn-run', aiming = false, heading = 0, speed = WALK_SPEED } = {}) {
  const move = cameraRelativeMove(cameraYaw, joy, { speed, ads: !!aiming });
  if (!move) return { faceYaw: heading, vx: 0, vz: 0, mode: 'idle' };
  if (aiming) return { faceYaw: cameraYaw, vx: move.vx, vz: move.vz, mode: 'ads' };
  if (backMode === 'backpedal' && ((joy && joy.y) || 0) < -0.35) {
    return {
      faceYaw: cameraYaw,
      vx: move.vx * BACKPEDAL_FACTOR,
      vz: move.vz * BACKPEDAL_FACTOR,
      mode: 'backpedal',
    };
  }
  return { faceYaw: move.desiredHeading, vx: move.vx, vz: move.vz, mode: 'turn-run' };
}

/**
 * Backpack straightened (Merlin, Dec 28 2026 late: "Straighten
 * the backpack out"). The shell rides inside the gait group,
 * whose lean/roll/squash tilted and squashed the pack with
 * every step — panel crooked to the camera behind. The pack
 * counter-rotates the gait tilt exactly, so its face stays
 * square and upright in heading space while the body moves
 * under it; squash is compensated on Y so the panel never
 * stretches. Panel fills the shell face edge to edge (was a
 * small 0.36x0.24 card floating top-centre of a 0.42x0.54
 * shell), centred, flush proud of the shell by 5 mm.
 */
export const BACKPACK_SHELL = Object.freeze({ w: 0.42, h: 0.54, d: 0.18 });
export const BACKPACK_PANEL = Object.freeze({ w: 0.38, h: 0.46 });
export const BACKPACK_PANEL_LOCAL = Object.freeze(
  { x: 0, y: 0, z: BACKPACK_SHELL.d / 2 + 0.005 });
export function backpackStraighten({ gaitLeanX = 0, gaitRollZ = 0, gaitSquashY = 1 } = {}) {
  const squash = Number.isFinite(gaitSquashY) && gaitSquashY > 0.5 ? gaitSquashY : 1;
  return {
    rotationX: -(Number(gaitLeanX) || 0) + 0,
    rotationY: 0,
    rotationZ: -(Number(gaitRollZ) || 0) + 0,
    scaleY: 1 / squash,
  };
}
