import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTORY, TOWER_FLOORS, searchDirectory, roomsOnFloor, groupedFloors, SPAWN, TOWER_ENTRY, floorName } from '../lib/skyscraper/tower-directory.js';
import { elevatorDestinations, searchDestinations, nextElevatorState, elevatorArrivalPose, MAX_FLOOR } from '../lib/skyscraper/elevator.js';

test('all 336 categorized routes addressed (+ new routes)', () => {
  assert.ok(DIRECTORY.length >= 336);
  assert.ok(DIRECTORY.length >= 373); // assigned floors 66-98 add portal duplicates
  for (let f = 66; f <= 98; f++) assert.ok(roomsOnFloor(f).length >= 1, `floor ${f} assigned`);
  for (const e of DIRECTORY) { assert.ok(e.floor >= 0 && e.floor <= 100, e.route); assert.ok(e.route.startsWith('/')); }
});
test('tower 101 levels, flame 99, Miles 100', () => {
  assert.equal(TOWER_FLOORS.length, 101);
  assert.equal(floorName(99), 'Eternal Flame');
  assert.equal(floorName(100), "Miles' Planet");
  assert.equal(MAX_FLOOR, 100);
});
test('search finds any program with floor', () => {
  assert.equal(searchDirectory('paris')[0].floor, 51);
  assert.equal(searchDirectory('hamunaptra')[0].floor, 48);
  assert.ok(searchDirectory('wallet').length >= 2);
  assert.equal(roomsOnFloor(99)[0].route, '/hub');
});
test('elevator grouped, searchable, skip ends free roam path', () => {
  const groups = groupedFloors().map((g) => g.group);
  assert.deepEqual(groups, ['Lobby', 'Suites', 'God Gateways', 'Major Worlds', 'Growth', 'Crown']);
  assert.equal(elevatorDestinations(0)[0].floor, 0);
  // 284 realm floors grouped by god section; Ares section
  // search finds its realm floors, old god floor 23 is gone.
  assert.ok(searchDestinations('ares section', 0).length >= 20);
  assert.ok(!searchDestinations('ares', 0).some((d) => d.floor === 23));
  assert.equal(nextElevatorState('ELEVATOR_MOVING', 'skip'), 'PUSHING_OUT');
  assert.equal(nextElevatorState('PUSHING_OUT', 'arrived'), 'FREE_ROAM');
});
test('default spawn in lobby; tower entry inside door facing elevator', () => {
  // Merlin Dec 28 2026 (footage 08:54): default spawn is
  // the lobby (Ground, facing the tower door); entering
  // the tower stands inside the door (Floor 1 hall, lobby
  // side of the elevator), facing the elevator.
  assert.equal(SPAWN.floor, 0);
  assert.deepEqual(SPAWN.player, [0, -478.3, 8]);
  assert.equal(SPAWN.yaw, 0); // heading 0 faces -Z, at the door
  assert.ok(SPAWN.player[2] > -5, 'south of the tower collision box');
  assert.equal(TOWER_ENTRY.floor, 1);
  assert.deepEqual(TOWER_ENTRY.player, [0, 0, 10]);
  assert.equal(TOWER_ENTRY.yaw, 0);
  assert.ok(TOWER_ENTRY.player[2] > 6, 'lobby side of the elevator box (south face z=6)');
  assert.ok(TOWER_ENTRY.player[2] < 28, 'inside the hall bounds');
  assert.equal(elevatorArrivalPose(99).yaw, 0);
});
