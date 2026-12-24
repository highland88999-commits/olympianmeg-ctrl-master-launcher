import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTORY, TOWER_FLOORS, searchDirectory, roomsOnFloor, groupedFloors, SPAWN, floorName } from '../lib/skyscraper/tower-directory.js';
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
  // 292 realm floors grouped by god section; Ares section
  // search finds its realm floors, old god floor 23 is gone.
  assert.ok(searchDestinations('ares section', 0).length >= 20);
  assert.ok(!searchDestinations('ares', 0).some((d) => d.floor === 23));
  assert.equal(nextElevatorState('ELEVATOR_MOVING', 'skip'), 'PUSHING_OUT');
  assert.equal(nextElevatorState('PUSHING_OUT', 'arrived'), 'FREE_ROAM');
});
test('spawn faces flame foreground, tower behind', () => {
  assert.ok(SPAWN.player[2] > SPAWN.flame[2] && SPAWN.flame[2] > SPAWN.tower[2]);
  assert.deepEqual(elevatorArrivalPose(0).player, SPAWN.player);
  assert.equal(elevatorArrivalPose(99).yaw, 0);
});
