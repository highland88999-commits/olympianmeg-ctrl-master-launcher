// Elevator memory (Merlin Dec 23 2026): the elevator
// remembers where the user was across reloads, on device
// and linked to the account through Supabase account-sync
// ('elevator' bundle in public.user_sync_state — no new
// SQL). Realm floors remember by slug so program deletions
// that renumber floors cannot strand the user on the wrong
// realm; device vs account resolves by timestamp.
//
// Run: node --test tests/elevator-memory.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ELEVATOR_MEMORY_STORAGE_KEY,
  ELEVATOR_MEMORY_ACCOUNT_KEY,
  elevatorMemoryForFloor,
  normalizeElevatorMemory,
  parseElevatorMemory,
  chooseElevatorMemory,
} from '../lib/skyscraper/elevator-memory.js';
import { realmFloorBySlug, REALM_FLOORS } from '../lib/skyscraper/realm-floors.js';
import { isAccountSyncKey, validateAccountSyncPayload } from '../lib/account-sync.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('realm floor memory carries slug + number + stamp', () => {
  const atlantis = realmFloorBySlug('atlantis');
  const mem = elevatorMemoryForFloor(atlantis.floor, 1234);
  assert.deepEqual(mem, { floor: atlantis.floor, slug: 'atlantis', at: 1234 });
});

test('ground, flame, Miles and legacy floors ride by number', () => {
  for (const f of [0, 1, 4, 99, 100]) {
    assert.deepEqual(elevatorMemoryForFloor(f, 7), { floor: f, slug: null, at: 7 });
  }
  assert.equal(elevatorMemoryForFloor(9999), null);
  assert.equal(elevatorMemoryForFloor(-1), null);
  assert.equal(elevatorMemoryForFloor(1.5), null);
});

test('slug resolves to the realm current floor id (renumber-proof)', () => {
  const atlantis = realmFloorBySlug('atlantis');
  // Stored number is stale (a deletion renumbered floors);
  // the slug still lands on Atlantis.
  const mem = normalizeElevatorMemory({ floor: 101, slug: 'atlantis', at: 5 });
  assert.equal(mem.floor, atlantis.floor);
  assert.equal(mem.slug, 'atlantis');
});

test('deleted realm and corrupt records fall back to nothing', () => {
  assert.equal(normalizeElevatorMemory({ floor: 150, slug: 'omegalodon', at: 5 }), null);
  assert.equal(normalizeElevatorMemory(null), null);
  assert.equal(normalizeElevatorMemory('atlantis'), null);
  assert.equal(normalizeElevatorMemory({ floor: 'x' }), null);
  assert.equal(parseElevatorMemory('not json'), null);
  assert.equal(parseElevatorMemory(''), null);
  assert.equal(parseElevatorMemory(null), null);
});

test('device copy round-trips through JSON', () => {
  const mem = elevatorMemoryForFloor(REALM_FLOORS[10].floor, 42);
  assert.deepEqual(parseElevatorMemory(JSON.stringify(mem)), mem);
});

test('newer timestamp wins between device and account', () => {
  const device = { floor: 0, slug: null, at: 100 };
  const account = { floor: 99, slug: null, at: 200 };
  assert.equal(chooseElevatorMemory(device, account).floor, 99);
  assert.equal(chooseElevatorMemory(account, device).floor, 99);
  assert.equal(chooseElevatorMemory(device, { ...account, at: 100 }).floor, 0);
  assert.equal(chooseElevatorMemory(null, account).floor, 99);
  assert.equal(chooseElevatorMemory(device, null).floor, 0);
  assert.equal(chooseElevatorMemory(null, null), null);
});

test('account bundle is allowlisted and payload-valid', () => {
  assert.equal(ELEVATOR_MEMORY_ACCOUNT_KEY, 'elevator');
  assert.equal(isAccountSyncKey('elevator'), true);
  const mem = elevatorMemoryForFloor(0, 1);
  assert.equal(validateAccountSyncPayload('elevator', mem).ok, true);
});

test('wiring: memory still saves device and account; spawn stays lobby', () => {
  const page = read('app/skyscraper/page.jsx');
  assert.ok(page.includes('ELEVATOR_MEMORY_STORAGE_KEY'));
  assert.ok(page.includes('saveAccountSync(ELEVATOR_MEMORY_ACCOUNT_KEY'));
  // Merlin Dec 28 2026 (footage 08:54): default spawn is
  // the lobby — memory no longer moves the spawn on load,
  // and saving is gated so the lobby spawn state itself
  // never overwrites the remembered floor. Explicit
  // ?floor=99 still wins over the lobby default.
  assert.ok(page.includes('useState(LOBBY_SPAWN.floor)'));
  assert.ok(!page.includes('setCurrentFloor(device.floor)'));
  assert.ok(!page.includes('setCurrentFloor(chosen.floor)'));
  assert.ok(page.includes('explicit === 99'));
  assert.ok(page.includes('elevatorRestoredRef'));
});

test('wiring: tower entry stands inside door, ride arrival untouched', () => {
  const nexus = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(nexus.includes('elevatorArrivalPose(currentFloor)'));
  assert.ok(nexus.includes('towerSpawnPose(currentFloor)'));
});
