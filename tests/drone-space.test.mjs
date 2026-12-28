// Drones give the character space (Merlin, Dec 28 2026: "make the
// drones give my character a little space (this is for everyone,
// not just my account)"). The shared formation stands further off
// and a clearance bubble around the head is never entered — every
// host, every account, since all of them drive this one agent.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DRONE_FORMATION,
  DRONE_CLEARANCE_M,
  DRONE_HEAD_M,
  formationTarget,
  spawnDroneSwarm,
  updateDroneSwarm,
  enforceDroneClearance,
  distanceBetween,
} from '../lib/drones/drone-agent.js';

const WALKER = { x: 10, y: 3, z: -7, yaw: 0.7 };
const head = (w, scale = 1) => ({ x: w.x, y: w.y + DRONE_HEAD_M * scale, z: w.z });

test('every formation slot stands outside the clearance bubble', () => {
  for (const slot of DRONE_FORMATION) {
    const t = formationTarget(slot, WALKER);
    assert.ok(distanceBetween(t, head(WALKER)) >= DRONE_CLEARANCE_M, slot.angle);
    assert.ok(Math.hypot(slot.offset.x, slot.offset.z) >= 1.4, `${slot.angle} stands off`);
  }
});

test('clearance pushes an intruding drone out, leaves a clear one alone', () => {
  const inside = { x: WALKER.x + 0.3, y: WALKER.y + DRONE_HEAD_M, z: WALKER.z };
  const pushed = enforceDroneClearance(inside, WALKER);
  assert.ok(Math.abs(distanceBetween(pushed, head(WALKER)) - DRONE_CLEARANCE_M) < 1e-9);
  const clear = formationTarget(DRONE_FORMATION[0], WALKER);
  assert.equal(enforceDroneClearance(clear, WALKER), clear);
  const centre = enforceDroneClearance(head(WALKER), WALKER);
  assert.ok(Math.abs(distanceBetween(centre, head(WALKER)) - DRONE_CLEARANCE_M) < 1e-9);
});

test('turning and walking never drags a drone through the bubble', () => {
  const swarm = spawnDroneSwarm(WALKER);
  for (let i = 0; i < 600; i += 1) {
    const w = {
      x: WALKER.x + Math.sin(i / 40) * 6,
      y: WALKER.y,
      z: WALKER.z + i * 0.05,
      yaw: i / 25,
    };
    updateDroneSwarm(swarm, w, 1 / 60);
    for (const drone of swarm) {
      assert.ok(
        distanceBetween(drone.position, head(w)) >= DRONE_CLEARANCE_M - 1e-9,
        `${drone.droneId} frame ${i}`,
      );
    }
  }
});

test('scaled hosts scale the bubble with the character', () => {
  const inside = { x: WALKER.x + 3, y: WALKER.y + DRONE_HEAD_M * 10, z: WALKER.z };
  const pushed = enforceDroneClearance(inside, WALKER, 10);
  assert.ok(Math.abs(distanceBetween(pushed, head(WALKER, 10)) - DRONE_CLEARANCE_M * 10) < 1e-9);
});
