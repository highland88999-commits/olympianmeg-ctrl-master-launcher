// Streaming drones follow the CHARACTER in world space (Merlin,
// Dec 23 2026: "They should follow the users character, not the
// user"). Pure anchor/formation math + source guards: no screen
// overlay anywhere, ControlsCore mounts no drones, hosts anchor
// the swarm to their character inside the scene.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

import {
  normalizeCharacterPose,
  resolveCharacterPose,
  characterHeadPose,
} from '../lib/drones/character-anchor.js';
import {
  DRONE_FORMATION,
  formationTarget,
  spawnDroneSwarm,
  updateDroneSwarm,
  DRONE_TELEPORT_M,
} from '../lib/drones/drone-agent.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('anchor: plain pose, heading alias, eye-height offset', () => {
  assert.deepEqual(normalizeCharacterPose({ x: 1, y: 0, z: 2, yaw: 0.5 }),
    { x: 1, y: 0, z: 2, yaw: 0.5 });
  assert.equal(normalizeCharacterPose({ x: 0, z: 0, heading: 1.2 }).yaw, 1.2);
  // Eye-height pose -> feet.
  assert.equal(normalizeCharacterPose({ x: 0, y: 1.7, z: 0 }, -1.7).y, 0);
  // Missing y reads as ground.
  assert.equal(normalizeCharacterPose({ x: 3, z: 4 }).y, 0);
});

test('anchor: ref, Vector3-like and Object3D-like shapes', () => {
  assert.deepEqual(
    normalizeCharacterPose({ current: { x: 5, y: 2, z: 6, yaw: 0 } }),
    { x: 5, y: 2, z: 6, yaw: 0 });
  const obj = { position: { x: 7, y: 1, z: 8 }, rotation: { y: Math.PI / 2 } };
  const pose = normalizeCharacterPose({ current: obj });
  assert.equal(pose.x, 7);
  assert.equal(pose.yaw, Math.PI / 2);
});

test('anchor: no character = null, never a screen fallback', () => {
  assert.equal(normalizeCharacterPose(null), null);
  assert.equal(normalizeCharacterPose({ current: null }), null);
  assert.equal(normalizeCharacterPose({ x: NaN, z: 0 }), null);
  assert.equal(resolveCharacterPose({}), null);
  assert.equal(resolveCharacterPose({ getPose: () => null }), null);
  assert.deepEqual(resolveCharacterPose({ getPose: () => ({ x: 1, z: 1 }) }),
    { x: 1, y: 0, z: 1, yaw: 0 });
});

test('head pose aims the lenses at the character head', () => {
  assert.equal(characterHeadPose({ x: 0, y: 10, z: 0, yaw: 0 }).y, 11.6);
  assert.equal(characterHeadPose(null), null);
});

test('formation rotates with the character heading', () => {
  const slot = DRONE_FORMATION[0]; // close-up, stands off the character (Dec 28 space)
  const north = formationTarget(slot, { x: 0, y: 0, z: 0, yaw: 0 });
  assert.ok(near(north.x, slot.offset.x) && near(north.z, slot.offset.z));
  // Character turns 90 degrees: the slot swings around with them,
  // same distance, still above the head.
  const turned = formationTarget(slot, { x: 0, y: 0, z: 0, yaw: Math.PI / 2 });
  assert.ok(near(turned.x, slot.offset.z) && near(turned.z, -slot.offset.x), JSON.stringify(turned));
  assert.ok(turned.y > 1.6, 'above the character head');
  for (const s of DRONE_FORMATION) {
    const t = formationTarget(s, { x: 100, y: 5, z: -40, yaw: 2.3 });
    assert.ok(t.y > 5 + 1.6, `${s.droneId} above head`);
    const d = Math.hypot(t.x - 100, t.z + 40);
    assert.ok(near(d, Math.hypot(s.offset.x, s.offset.z), 1e-9), 'orbit radius kept');
  }
});

test('swarm follows a moving character and settles on-slot', () => {
  const swarm = spawnDroneSwarm({ x: 0, y: 0, z: 0, yaw: 0 });
  const moved = { x: 10, y: 0, z: -6, yaw: 0.8 };
  for (let i = 0; i < 600; i++) updateDroneSwarm(swarm, moved, 1 / 60);
  swarm.forEach((d, i) => {
    const t = formationTarget(DRONE_FORMATION[i], moved);
    assert.ok(Math.hypot(d.position.x - t.x, d.position.y - t.y, d.position.z - t.z) < 0.05);
  });
});

test('teleport/respawn snaps on-slot instead of flying across the world', () => {
  const swarm = spawnDroneSwarm({ x: 0, y: 0, z: 0, yaw: 0 });
  const far = { x: DRONE_TELEPORT_M + 500, y: 0, z: 0, yaw: 0 };
  updateDroneSwarm(swarm, far, 1 / 60);
  const t = formationTarget(DRONE_FORMATION[0], far);
  assert.ok(near(swarm[0].position.x, t.x) && near(swarm[0].position.z, t.z));
});

test('scaled hosts scale the formation with the character', () => {
  const slot = DRONE_FORMATION[1];
  const t = formationTarget(slot, { x: 0, y: 0, z: 0, yaw: 0 }, 10);
  assert.ok(near(t.x, slot.offset.x * 10) && near(t.y, slot.offset.y * 10));
});

test('screen overlay is deleted; ControlsCore mounts no drones', () => {
  assert.equal(existsSync(new URL('../components/drones/StreamingDronesOverlay.jsx', import.meta.url)), false);
  assert.equal(existsSync(new URL('../lib/drones/drone-follow.js', import.meta.url)), false);
  const core = read('../components/world/ControlsCore.jsx');
  assert.doesNotMatch(core, /StreamingDronesOverlay/);
  assert.doesNotMatch(core, /drone-follow/);
  // hideStreamingDrones stays accepted (Mars 2 passes it) but inert.
  assert.match(core, /hideStreamingDrones = false/);
});

test('in-world swarm anchors to the character, never the camera/screen', () => {
  const swarm = read('../components/drones/DroneSwarm.jsx');
  assert.match(swarm, /resolveCharacterPose/);
  assert.match(swarm, /characterHeadPose/);
  // Camera is only the hub legacy anchor when no character anchor
  // is passed — and even then it is read as the walker body.
  const character = read('../components/drones/CharacterDroneSwarm.jsx');
  assert.match(character, /anchorRef/);
  assert.match(character, /getPose/);
  const vanilla = read('../lib/drones/character-drone-swarm-three.js');
  assert.match(vanilla, /normalizeCharacterPose/);
  assert.match(vanilla, /group\.visible = false/);
});
