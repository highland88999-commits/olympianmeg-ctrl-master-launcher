'use client';

// components/drones/CharacterDroneSwarm.jsx — the 4 black streaming
// drones following the CHARACTER in world space (Merlin, Dec 23
// 2026: "They should follow the users character, not the user").
//
// Mount INSIDE the host realm's R3F Canvas, anchored to the
// character: anchorRef (a ref holding the character pose
// { x, y, z, yaw }, a Vector3, or the character Object3D) or
// getPose (() => pose). Pose is at the character's feet; hosts
// whose pose rides at eye height pass yOffset={-1.7}. No anchor /
// no character = no drones — they never fall back to the camera
// or the screen. Vanilla-three hosts use
// lib/drones/character-drone-swarm-three.js instead.

import DroneSwarm from './DroneSwarm';

export default function CharacterDroneSwarm({
  anchorRef = null,
  getPose = null,
  yOffset = 0,
  scale = 1,
  visible = true,
}) {
  return (
    <DroneSwarm
      anchorRef={anchorRef}
      getPose={getPose}
      yOffset={yOffset}
      scale={scale}
      visible={visible}
    />
  );
}
