import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ELEVATOR_STATES, elevatorDestinations, canCallElevator,
  elevatorRideMs, nextElevatorState, elevatorArrivalPose, pullFactor,
} from '../lib/skyscraper/elevator.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('menu offers GROUND first, built floors honest, current marked', () => {
  const d = elevatorDestinations(103);
  assert.equal(d[0].floor, 0);
  assert.match(d[0].label, /GROUND/);
  // Merlin Dec 23 2026: 284 floors, one per /x realm,
  // grouped god planet sections.
  assert.equal(d.length, 276); // Ground + 273 realm floors + flame + Miles
  assert.equal(d.find((x) => x.floor === 103).current, true);
  assert.equal(d.find((x) => x.floor === 103).built, true);
  assert.ok(!d.some((x) => x.floor >= 1 && x.floor <= 98)); // no old floors
  assert.match(d.find((x) => x.route === '/atlantis').label, /REALM FLOOR/);
  assert.equal(elevatorDestinations(0)[0].current, true);
});

test('call only in free roam, on a floor, in range', () => {
  assert.equal(canCallElevator('FREE_ROAM', 1, 10), true);
  assert.equal(canCallElevator('FREE_ROAM', 0, 10), false); // no elevator outside
  assert.equal(canCallElevator('DRIVING', 1, 10), false);
  assert.equal(canCallElevator('FREE_ROAM', 1, 30), false);
});

test('every state machine path ends in FREE_ROAM (no trap)', () => {
  // full ride up
  let s = 'FREE_ROAM';
  s = nextElevatorState(s, 'call'); assert.equal(s, 'ELEVATOR_SCENE');
  s = nextElevatorState(s, 'entered'); assert.equal(s, 'PULLING_IN');
  s = nextElevatorState(s, 'arrived'); assert.equal(s, 'UI_ACTIVE');
  s = nextElevatorState(s, 'select'); assert.equal(s, 'ELEVATOR_MOVING');
  s = nextElevatorState(s, 'ride-done'); assert.equal(s, 'PUSHING_OUT');
  s = nextElevatorState(s, 'arrived'); assert.equal(s, 'FREE_ROAM');
  // cancel from menu
  s = nextElevatorState('UI_ACTIVE', 'cancel'); assert.equal(s, 'PUSHING_OUT');
  assert.equal(nextElevatorState(s, 'arrived'), 'FREE_ROAM');
  // timeouts rescue stalled pulls
  assert.equal(nextElevatorState('PULLING_IN', 'timeout'), 'UI_ACTIVE');
  assert.equal(nextElevatorState('PUSHING_OUT', 'timeout'), 'FREE_ROAM');
  for (const st of ELEVATOR_STATES) assert.ok(ELEVATOR_STATES.includes(nextElevatorState(st, 'bogus')));
});

test('ride time scales with span, capped; same floor no ride', () => {
  assert.equal(elevatorRideMs(1, 1), 0);
  assert.ok(elevatorRideMs(1, 2) < elevatorRideMs(1, 4));
  assert.ok(elevatorRideMs(0, 100) <= 3600);
  assert.equal(elevatorRideMs(4, 0), elevatorRideMs(0, 4));
});

test('arrival poses: ground at the door clear of ring, ride exit faces portal', () => {
  const g = elevatorArrivalPose(0);
  assert.ok(g.player[1] < -400);
  // Dec 28 spawn law: ground arrival is at the tower door
  // facing it, not the far side of the plaza (old z=148).
  assert.deepEqual(g.player, [0, -478.3, 8]);
  assert.equal(g.yaw, 0);
  const distToRing = Math.hypot(g.player[0] - 0, g.player[2] - (-4.5));
  assert.ok(distToRing > 8, 'arrival must not re-trigger walk-on entry');
  assert.ok(g.player[2] > -5, 'south of the tower collision box front face');
  const f = elevatorArrivalPose(3);
  assert.deepEqual(f.player, [0, 0, -8]); // out rear door, facing centre portal
  assert.equal(f.yaw, 0);
});

test('pull factor dt-based, frame-rate independent', () => {
  const one60 = pullFactor(1 / 60);
  const two120 = 1 - (1 - pullFactor(1 / 120)) ** 2;
  assert.ok(Math.abs(one60 - two120) < 1e-9);
  assert.equal(pullFactor(0), 0);
});

test('wiring: elevator states run before Floor 4 yield; menu has GROUND+cancel', () => {
  const nexus = read('app/skyscraper/components/NexusEngine.jsx');
  const elevIdx = nexus.indexOf("animState === 'PULLING_IN'");
  const floor4Idx = nexus.indexOf('if (currentFloor === 4) return;');
  assert.ok(elevIdx > -1 && floor4Idx > -1 && elevIdx < floor4Idx,
    'elevator handling must precede the Floor 4 early return (the trap)');
  assert.ok(nexus.includes('elevatorArrivalPose(currentFloor)'));
  assert.ok(nexus.includes('PULL_TIMEOUT_MS'));
  const menu = read('app/skyscraper/components/FloorMenu.jsx');
  // Main elevator Dec 25 2026: menu is the floor directory
  // carousel; program search lives inside it.
  assert.ok(menu.includes('FloorDirectory'));
  const directory = read('app/skyscraper/components/FloorDirectory.jsx');
  assert.ok(directory.includes('searchPrograms'));
  assert.ok(directory.includes('FLOOR DIRECTORY'));
  assert.ok(menu.includes("setAnimState('PUSHING_OUT')"), 'cancel exits menu');
  const loader = read('app/skyscraper/components/FloorLoader.jsx');
  assert.ok(loader.includes('currentFloor === 4'), 'Floor 4 DOM game not rendered in Canvas');
  const page = read('app/skyscraper/page.jsx');
  assert.ok(page.includes('Floor4Game') && page.includes('Leave Floor 4'));
  const exterior = read('app/skyscraper/components/Exterior.jsx');
  assert.ok(exterior.includes('ENTER TOWER'));
  assert.ok(exterior.includes('spoken'), 'NPC tap lines wired');
});
