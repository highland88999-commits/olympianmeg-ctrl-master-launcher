import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TOWER_SPAWN, towerSpawnPose, elevatorArrivalPose,
  ELEVATOR_BUTTON_POS,
} from '../lib/skyscraper/elevator.js';
import { SPAWN } from '../lib/skyscraper/tower-directory.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Merlin Dec 28 2026: Omega Tower spawn is INSIDE the door
// facing the elevator, not on the far side (old plaza spawn
// z=148; restored floor z=-8 behind the elevator).

test('spawn: inside door, lobby side, facing the elevator', () => {
  assert.equal(TOWER_SPAWN.floor, 1);
  assert.deepEqual([...TOWER_SPAWN.player], [0, 0, 10]);
  assert.equal(TOWER_SPAWN.yaw, 0);
  // Heading 0 faces -Z; the elevator box centre (0,0) and
  // its call button are straight ahead, not behind.
  const fwd = { x: -Math.sin(TOWER_SPAWN.yaw), z: -Math.cos(TOWER_SPAWN.yaw) };
  const toButton = {
    x: ELEVATOR_BUTTON_POS[0] - TOWER_SPAWN.player[0],
    z: ELEVATOR_BUTTON_POS[2] - TOWER_SPAWN.player[2],
  };
  assert.ok(fwd.x * toButton.x + fwd.z * toButton.z > 0, 'button ahead of spawn facing');
  // Lobby (south) side of the elevator box, clear of it:
  // box spans z -6..6, spawn z=10 is 4 m clear, and inside
  // the hall bounds (+-28) — no collision, no trap.
  assert.ok(TOWER_SPAWN.player[2] > 6);
  assert.ok(Math.abs(TOWER_SPAWN.player[0]) < 28 && Math.abs(TOWER_SPAWN.player[2]) < 28);
  // Camera behind the walker (south), inside hall clamp +-27.
  assert.ok(TOWER_SPAWN.camera[2] > TOWER_SPAWN.player[2]);
  assert.ok(TOWER_SPAWN.camera[2] < 27);
  // SPAWN in tower-directory mirrors the same law.
  assert.equal(SPAWN.floor, TOWER_SPAWN.floor);
  assert.deepEqual(SPAWN.player, [...TOWER_SPAWN.player]);
  assert.deepEqual(SPAWN.camera, [...TOWER_SPAWN.camera]);
  assert.equal(SPAWN.yaw, TOWER_SPAWN.yaw);
});

test('spawn pose: remembered floor spawns inside door too; Ground -> Floor 1', () => {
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

test('ground arrival: at the door facing it, clear of ring and collision box', () => {
  const g = elevatorArrivalPose(0);
  assert.deepEqual(g.player, [0, -478.3, 8]);
  assert.equal(g.yaw, 0); // facing -Z, at the door/elevator inside
  assert.ok(Math.hypot(g.player[0], g.player[2] - (-4.5)) > 8, 'no walk-on re-entry');
  assert.ok(g.player[2] > -5, 'south of tower collision box front face');
  assert.ok(g.camera[2] > g.player[2], 'camera behind walker');
});

test('wiring: page + engine start at the inside-door spawn', () => {
  const page = read('app/skyscraper/page.jsx');
  assert.ok(page.includes('useState(TOWER_SPAWN.floor)'));
  assert.ok(page.includes('camera={{ position: TOWER_SPAWN.camera'));
  assert.ok(page.includes('z: TOWER_SPAWN.player[2]'));
  assert.ok(!page.includes('z: 148'), 'far-side plaza spawn gone');
  // A Ground elevator memory must not yank spawn back outside.
  assert.ok(page.includes('device.floor !== 0'));
  assert.ok(page.includes('chosen.floor !== 0'));
  const nexus = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(nexus.includes('new THREE.Vector3(TOWER_SPAWN.player[0]'));
  assert.ok(nexus.includes('towerSpawnPose(currentFloor)'));
  assert.ok(!nexus.includes('-478.3, 148'), 'far-side plaza spawn gone');
});
