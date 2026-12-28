import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LOBBY_SPAWN, defaultSpawnPose,
  TOWER_SPAWN, towerSpawnPose, elevatorArrivalPose,
  ELEVATOR_BUTTON_POS,
} from '../lib/skyscraper/elevator.js';
import { SPAWN, TOWER_ENTRY } from '../lib/skyscraper/tower-directory.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Merlin Dec 28 2026, footage 08:54: default spawn in the
// lobby; when the player enters the tower, spawn inside
// the door facing the elevator, not the far side.

test('default spawn: lobby (Ground), facing the tower door', () => {
  assert.equal(LOBBY_SPAWN.floor, 0);
  assert.deepEqual([...LOBBY_SPAWN.player], [0, -478.3, 8]);
  assert.deepEqual([...LOBBY_SPAWN.camera], [0, -476.4, 15]);
  assert.equal(LOBBY_SPAWN.yaw, 0); // heading 0 faces -Z, at the door
  // Not the far side of the plaza (old z=148), not in a hall.
  assert.ok(LOBBY_SPAWN.player[2] < 20);
  assert.ok(LOBBY_SPAWN.player[1] < -400);
  // Clear of the door ring (0,-4.5,r=4): spawn never
  // auto-enters; south of the collision box front (z=-5).
  assert.ok(Math.hypot(LOBBY_SPAWN.player[0], LOBBY_SPAWN.player[2] - (-4.5)) > 8);
  assert.ok(LOBBY_SPAWN.player[2] > -5);
  assert.ok(LOBBY_SPAWN.camera[2] > LOBBY_SPAWN.player[2], 'camera behind walker');
  const pose = defaultSpawnPose();
  assert.equal(pose.floor, 0);
  assert.deepEqual(pose.player, [0, -478.3, 8]);
  // Riding down to Ground steps out at the same lobby spot.
  assert.deepEqual(elevatorArrivalPose(0).player, [...LOBBY_SPAWN.player]);
  // SPAWN in tower-directory mirrors the lobby default.
  assert.equal(SPAWN.floor, LOBBY_SPAWN.floor);
  assert.deepEqual(SPAWN.player, [...LOBBY_SPAWN.player]);
  assert.deepEqual(SPAWN.camera, [...LOBBY_SPAWN.camera]);
  assert.equal(SPAWN.yaw, LOBBY_SPAWN.yaw);
});

test('entering tower: inside door, lobby side, facing the elevator', () => {
  assert.equal(TOWER_SPAWN.floor, 1);
  assert.deepEqual([...TOWER_SPAWN.player], [0, 0, 10]);
  assert.equal(TOWER_SPAWN.yaw, 0);
  const fwd = { x: -Math.sin(TOWER_SPAWN.yaw), z: -Math.cos(TOWER_SPAWN.yaw) };
  const toButton = {
    x: ELEVATOR_BUTTON_POS[0] - TOWER_SPAWN.player[0],
    z: ELEVATOR_BUTTON_POS[2] - TOWER_SPAWN.player[2],
  };
  assert.ok(fwd.x * toButton.x + fwd.z * toButton.z > 0, 'button ahead of entry facing');
  // Lobby (south) side of the elevator box, clear of it:
  // box spans z -6..6, entry z=10 is 4 m clear, inside the
  // hall bounds (+-28) — no collision, no trap, not z=-8.
  assert.ok(TOWER_SPAWN.player[2] > 6);
  assert.ok(Math.abs(TOWER_SPAWN.player[0]) < 28 && Math.abs(TOWER_SPAWN.player[2]) < 28);
  assert.ok(TOWER_SPAWN.camera[2] > TOWER_SPAWN.player[2]);
  assert.ok(TOWER_SPAWN.camera[2] < 27);
  assert.equal(TOWER_ENTRY.floor, TOWER_SPAWN.floor);
  assert.deepEqual(TOWER_ENTRY.player, [...TOWER_SPAWN.player]);
  assert.deepEqual(TOWER_ENTRY.camera, [...TOWER_SPAWN.camera]);
  assert.equal(TOWER_ENTRY.yaw, TOWER_SPAWN.yaw);
});

test('entry pose: any tower floor entered stands inside door; ride exit stays', () => {
  const realm = towerSpawnPose(150);
  assert.equal(realm.floor, 150);
  assert.deepEqual(realm.player, [0, 0, 10]); // not far side z=-8
  assert.equal(realm.yaw, 0);
  assert.equal(towerSpawnPose(0).floor, 1);
  assert.equal(towerSpawnPose(undefined).floor, 1);
  // Ride arrival is a different law and stays: stepping out
  // of a ride faces the centre portal (Dec 25 omega law).
  assert.deepEqual(elevatorArrivalPose(150).player, [0, 0, -8]);
});

test('wiring: page + engine start in lobby; entry stands inside door', () => {
  const page = read('app/skyscraper/page.jsx');
  assert.ok(page.includes('useState(LOBBY_SPAWN.floor)'));
  assert.ok(page.includes('camera={{ position: LOBBY_SPAWN.camera'));
  assert.ok(page.includes('z: LOBBY_SPAWN.player[2]'));
  assert.ok(!page.includes('z: 148'), 'far-side plaza spawn gone');
  // Elevator memory must not yank the default spawn out of
  // the lobby on load; explicit ?floor=99 still wins.
  assert.ok(!page.includes('setCurrentFloor(device.floor)'));
  assert.ok(!page.includes('setCurrentFloor(chosen.floor)'));
  assert.ok(page.includes('explicit === 99'));
  const nexus = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(nexus.includes('new THREE.Vector3(LOBBY_SPAWN.player[0]'));
  // Door entry + any FREE_ROAM tower entry: inside door.
  assert.ok(nexus.includes('playerPos.current.set(TOWER_SPAWN.player[0]'));
  assert.ok(nexus.includes('towerSpawnPose(currentFloor)'));
  assert.ok(nexus.includes("currentFloor !== 0 && animState === 'FREE_ROAM'"));
  assert.ok(!nexus.includes('-478.3, 148'), 'far-side plaza spawn gone');
});
