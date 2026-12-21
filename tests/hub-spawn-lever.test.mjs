// Hub spawn entry + spawn lever law (Merlin Dec 20 2026).
// Merlin Dec 20 night: main spawn moved to where the lock button /
// SPAWN LEVER appeared [30,128,-776], facing the centre, assigned
// Venus Port 1, orbit-locked until first joystick/key input.
// The spawn lever at the spawn point pulls that same lock either way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HUB_SPAWN_POS, HUB_SPAWN_LOOKAT, SPAWN_PORT_INDEX,
  hubSpawnEntry, orbitLockBrokenBy, hubOrbitState,
  SPAWN_LEVER_POS, SPAWN_LEVER_LABEL,
  spawnLeverAngle, spawnLeverStateLabel, pullSpawnLever,
} from '../lib/hub-spawn-orbit.js';
import { ORBIT_CENTER } from '../lib/god-orbits.js';

test('entry: at old lever spot, facing centre, Venus Port 1, locked', () => {
  const e = hubSpawnEntry();
  assert.deepEqual(e.position, HUB_SPAWN_POS);
  assert.deepEqual(e.lookAt, [ORBIT_CENTER.x, ORBIT_CENTER.y, ORBIT_CENTER.z]);
  assert.deepEqual(e.lookAt, HUB_SPAWN_LOOKAT);
  assert.equal(e.portIndex, 0);
  assert.equal(SPAWN_PORT_INDEX, 0);
  assert.equal(e.locked, true);
  // Exactly where the lock button appeared; outside hub, raised.
  assert.deepEqual(HUB_SPAWN_POS, [30, 128, -776]);
  assert.ok(HUB_SPAWN_POS[2] < ORBIT_CENTER.z - 500);
  assert.ok(HUB_SPAWN_POS[1] > ORBIT_CENTER.y);
});

test('first joystick/key input breaks the lock; idle does not', () => {
  assert.equal(orbitLockBrokenBy({}), false);
  assert.equal(orbitLockBrokenBy({ moveX: 0.05, moveY: -0.05 }), false);
  assert.equal(orbitLockBrokenBy({ moveX: 0.2 }), true);
  assert.equal(orbitLockBrokenBy({ moveY: -0.2 }), true);
  assert.equal(orbitLockBrokenBy({ keyW: 1 }), true);
  assert.equal(orbitLockBrokenBy({ keyA: 1 }), true);
});

test('lever sits ahead-right-below spawn, clear of the centre line', () => {
  assert.ok(SPAWN_LEVER_POS[0] > HUB_SPAWN_POS[0] + 15);
  assert.ok(SPAWN_LEVER_POS[1] < HUB_SPAWN_POS[1]);
  assert.ok(SPAWN_LEVER_POS[2] > HUB_SPAWN_POS[2]);
  assert.ok(SPAWN_LEVER_POS[2] < ORBIT_CENTER.z);
  assert.equal(SPAWN_LEVER_LABEL, 'SPAWN LEVER');
});

test('pull toggles lock, angle and state label follow', () => {
  const state = { locked: true, angle: 0, nearPort: 2 };
  assert.equal(pullSpawnLever(state), false);
  assert.equal(state.locked, false);
  assert.equal(pullSpawnLever(state), true);
  assert.equal(state.nearPort, null);
  assert.ok(spawnLeverAngle(true) < 0);
  assert.ok(spawnLeverAngle(false) > 0);
  assert.equal(spawnLeverStateLabel(true), 'ORBIT LOCKED');
  assert.equal(spawnLeverStateLabel(false), 'FREE ROAM');
  assert.equal(hubOrbitState.locked, true); // shared state untouched
});

test('wiring: lever mounted in orbit group, entry pose in scene', () => {
  const scene = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');
  assert.match(scene, /function SpawnLever\(\)/);
  assert.match(scene, /<SpawnLever \/>/);
  assert.match(scene, /pullSpawnLever\(\)/);
  assert.match(scene, /SPAWN_LEVER_LABEL/);
  assert.match(scene, /hubOrbitState\.locked = true; hubOrbitState\.angle = 0;/);
  assert.match(scene, /orbitLockBrokenBy\(controls\.current\)/);
  const page = readFileSync(new URL('../app/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /Re-lock orbit with Venus Port/);
});
