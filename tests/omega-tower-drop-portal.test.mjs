import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TOWER_DROP_PORTAL, TOWER_DROP_LANDING, TOWER_DOOR_PORTAL,
  dropPortalOnFloor, insidePortal,
  createPortalTrigger, stepPortalTrigger,
} from '../lib/skyscraper/tower-drop-portal.js';
import { TOWER_SPAWN } from '../lib/skyscraper/elevator.js';
import { PLAZA_PORTALS } from '../lib/skyscraper/plaza-portals.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Merlin Dec 28 2026: drop portal on the right side of Omega
// Tower, users drop to the main floor; door portal wrapped
// to re-enter the tower.

test('drop portal: right side of the hall, clear of spawn/guide/bounds', () => {
  assert.ok(TOWER_DROP_PORTAL.x > 0, 'right side (+X facing the elevator)');
  assert.equal(TOWER_DROP_PORTAL.z, TOWER_SPAWN.player[2], 'on the spawn row');
  // Inside hall bounds (+-28) with the whole ring to spare.
  assert.ok(TOWER_DROP_PORTAL.x + TOWER_DROP_PORTAL.r < 28);
  assert.ok(Math.abs(TOWER_DROP_PORTAL.z) + TOWER_DROP_PORTAL.r < 28);
  // Spawn stands well outside the ring: never auto-fires.
  assert.ok(!insidePortal(TOWER_DROP_PORTAL, TOWER_SPAWN.player[0], TOWER_SPAWN.player[2]));
  // Guide NPC at (14, 8) is not swallowed by the ring.
  assert.ok(!insidePortal(TOWER_DROP_PORTAL, 14, 8));
  // Room-portal planes (rows z=-14/-2) cannot reach it.
  assert.ok(TOWER_DROP_PORTAL.z - TOWER_DROP_PORTAL.r > -2);
  assert.equal(dropPortalOnFloor(1), true);
  assert.equal(dropPortalOnFloor(150), true);
  assert.equal(dropPortalOnFloor(0), false);
});

test('drop landing: main (city) floor, safe, no auto re-entry', () => {
  assert.equal(TOWER_DROP_LANDING.floor, 0);
  assert.deepEqual([...TOWER_DROP_LANDING.player], [22, -478.3, 10]);
  // South of the tower collision box front face (z=-5).
  assert.ok(TOWER_DROP_LANDING.player[2] > -5);
  // Far outside the door/ascension ring: landing never
  // bounces straight back into the tower.
  assert.ok(!insidePortal(TOWER_DOOR_PORTAL,
    TOWER_DROP_LANDING.player[0], TOWER_DROP_LANDING.player[2]));
  const d = Math.hypot(TOWER_DROP_LANDING.player[0] - TOWER_DOOR_PORTAL.x,
    TOWER_DROP_LANDING.player[2] - TOWER_DOOR_PORTAL.z);
  assert.ok(d > TOWER_DOOR_PORTAL.r + 10, 'clear of the door ring');
  assert.equal(TOWER_DROP_LANDING.yaw, 0); // facing the tower front
  assert.ok(TOWER_DROP_LANDING.camera[2] > TOWER_DROP_LANDING.player[2]);
});

test('arm-on-exit: spawn/restore inside a ring never auto-fires', () => {
  // Restored standing inside: frame after frame, no fire.
  let s = createPortalTrigger();
  for (let i = 0; i < 5; i++) {
    const step = stepPortalTrigger(s, true);
    s = step.state;
    assert.equal(step.fire, false);
  }
  // Exit arms it; stepping back in fires exactly once.
  s = stepPortalTrigger(s, false).state;
  assert.equal(s.armed, true);
  const fired = stepPortalTrigger(s, true);
  assert.equal(fired.fire, true);
  assert.equal(fired.state.armed, false);
  assert.equal(stepPortalTrigger(fired.state, true).fire, false);
  // Normal approach from spawn (outside, then in) fires.
  let t = createPortalTrigger();
  t = stepPortalTrigger(t, insidePortal(TOWER_DROP_PORTAL, 0, 10)).state;
  assert.equal(stepPortalTrigger(t, insidePortal(TOWER_DROP_PORTAL, 22, 10)).fire, true);
});

test('wraps: existing catalog graphics, mirrored glow in both scenes', () => {
  assert.equal(TOWER_DROP_PORTAL.wrap, PLAZA_PORTALS.omega.wrap);
  assert.equal(TOWER_DROP_PORTAL.wrapAlt, PLAZA_PORTALS.descension.wrap);
  assert.equal(TOWER_DOOR_PORTAL.wrap, PLAZA_PORTALS.omega.membraneWrap);
  assert.equal(TOWER_DOOR_PORTAL.wrapAlt, PLAZA_PORTALS.omega.wrap);
  const nexus = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(nexus.includes('TowerDropPortal'));
  assert.ok(nexus.includes('TOWER_DROP_PORTAL.label'));
  assert.ok(nexus.includes('MirroredRepeatWrapping'));
  assert.ok(nexus.includes('emissiveMap'));
  const exterior = read('app/skyscraper/components/Exterior.jsx');
  assert.ok(exterior.includes('TOWER_DOOR_PORTAL'));
  assert.ok(exterior.includes('doorWrapMat'));
});

test('wiring: walk + tap triggers, door re-enters inside-door spawn', () => {
  const nexus = read('app/skyscraper/components/NexusEngine.jsx');
  // Walk triggers run the arm-on-exit law for both portals.
  assert.ok(nexus.includes('stepPortalTrigger(dropTriggerRef.current'));
  assert.ok(nexus.includes('stepPortalTrigger(doorTriggerRef.current'));
  // Drop lands on the main floor; door re-enters at spawn.
  assert.ok(nexus.includes('TOWER_DROP_LANDING.player'));
  assert.ok(nexus.includes('setCurrentFloor(0)'));
  assert.ok(nexus.includes('onEnterTower={enterTower}'));
  assert.ok(nexus.includes('currentFloor !== 0 && ('));
  const exterior = read('app/skyscraper/components/Exterior.jsx');
  assert.ok(exterior.includes('onEnterTower'));
  // The old unwrapped door panel / magenta disc are gone.
  assert.ok(!exterior.includes('color="#111111"'));
  assert.ok(!exterior.includes('emissive="#ff00ff" emissiveIntensity={2} transparent opacity={0.4}'));
});
