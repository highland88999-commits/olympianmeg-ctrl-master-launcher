// lib/drones/character-anchor.js — where the CHARACTER is, in world
// space (Merlin, Dec 23 2026: "They should follow the users
// character, not the user").
//
// The streaming drones anchor to the character's body in the world —
// never to the screen, the camera, or the pointer. Hosts hand the
// swarm one of: a pose getter, a ref holding a plain pose
// { x, y, z, yaw }, a ref holding a THREE.Vector3, or a ref holding
// a THREE.Object3D (the character group itself). This module
// normalises all of those into one pose { x, y, z, yaw } at the
// character's FEET (hosts whose pose rides at eye height pass
// yOffset -1.7). Pure — no THREE import; Object3D/Vector3 are read
// structurally so node tests drive it directly.

const finite = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);

/** Yaw from a pose-like object: yaw, else heading, else rotation.y. */
export function poseYaw(raw) {
  if (!raw) return 0;
  if (Number.isFinite(raw.yaw)) return raw.yaw;
  if (Number.isFinite(raw.heading)) return raw.heading;
  if (raw.rotation && Number.isFinite(raw.rotation.y)) return raw.rotation.y;
  return 0;
}

/**
 * Normalise any host anchor into a character pose at the feet, or
 * null when there is no character to follow (the swarm hides —
 * it never falls back to following the user/screen).
 * Accepts: null, a pose {x,y,z,yaw|heading}, a Vector3-like
 * {x,y,z}, an Object3D-like { position, rotation }, or a ref
 * { current: any of those }.
 */
export function normalizeCharacterPose(anchor, yOffset = 0) {
  if (!anchor) return null;
  const raw = anchor.current !== undefined ? anchor.current : anchor;
  if (!raw) return null;
  // Object3D.position, walk-controls walker.pos, sphere-walker
  // .feet (Vector3), or a plain pose — all read structurally.
  const pos = (raw.position && typeof raw.position === 'object' && raw.position)
    || (raw.pos && typeof raw.pos === 'object' && raw.pos)
    || (raw.feet && typeof raw.feet === 'object' && raw.feet)
    || raw;
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return null;
  return {
    x: pos.x,
    y: finite(pos.y, 0) + finite(yOffset, 0),
    z: pos.z,
    yaw: poseYaw(raw),
  };
}

/**
 * Resolve the character pose for one frame from the host's chosen
 * anchor shape. getPose (a function) wins, then anchorRef. Returns
 * null when the host has no character right now.
 */
export function resolveCharacterPose({ getPose, anchorRef, yOffset = 0 } = {}) {
  if (typeof getPose === 'function') {
    return normalizeCharacterPose(getPose(), yOffset);
  }
  return normalizeCharacterPose(anchorRef, yOffset);
}

/** The character's head — where the drone lenses aim. */
export const CHARACTER_HEAD_M = 1.6;
export function characterHeadPose(pose) {
  if (!pose) return null;
  return { x: pose.x, y: pose.y + CHARACTER_HEAD_M, z: pose.z, yaw: pose.yaw || 0 };
}
