// tests/hockey-pvp.test.mjs — Hockey Round 2, order 8: the pure PvP
// helpers (snapshot round-trip, disconnect detection, takeover/promotion).
// The Realtime transport itself (app/hockey/pvp-sync.js) is browser-only
// and is verified by the probe + live play, not by node tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUEST_SILENCE_MS, HOST_SILENCE_MS,
  applySnapshot, isStale, isValidRoomCode, mergeInputs,
  promoteGuestToHost, serializeSnapshot, takeover,
} from '../lib/sports/hockey-pvp.js';
import { createHockey } from '../lib/sports/hockey.js';

test('room codes are 6 chars, no ambiguous glyphs', () => {
  assert.equal(isValidRoomCode('K7Q2XA'), true);
  assert.equal(isValidRoomCode('k7q2xa'), true, 'lowercase is fine');
  assert.equal(isValidRoomCode('K7Q2X'), false, 'too short');
  assert.equal(isValidRoomCode('K7Q2XAB'), false, 'too long');
  assert.equal(isValidRoomCode('K7Q2X0'), false, '0 is ambiguous');
  assert.equal(isValidRoomCode('K7Q2XI'), false, 'I is ambiguous');
  assert.equal(isValidRoomCode('K7Q2XO'), false, 'O is ambiguous');
  assert.equal(isValidRoomCode(''), false);
  assert.equal(isValidRoomCode(null), false);
});

test('snapshot round-trip: the guest renders exactly what the host stepped', () => {
  const host = createHockey('Host');
  host.status = 'play';
  host.clock = 143.5;
  host.score = { blue: 2, red: 1 };
  host.puck = { x: 3, z: -8, vx: 1, vz: -2, holder: 'you', keepAwayFrom: null, keepAwayT: 0 };
  const you = host.players.find((p) => p.id === 'you');
  you.x = 3; you.z = -8;
  const redC = host.players.find((p) => p.id === 'red-c');
  redC.isHuman = true; // the guest's skater
  const snap = serializeSnapshot(host, [{ type: 'goal', team: 'blue', score: { blue: 2, red: 1 } }]);
  assert.equal(snap.status, 'play');
  assert.equal(snap.players.length, 12);
  assert.equal(snap.events.length, 1);
  assert.equal(snap.events[0].type, 'goal');

  const guest = createHockey('Guest');
  applySnapshot(guest, snap);
  assert.equal(guest.clock, 143.5);
  assert.deepEqual(guest.score, { blue: 2, red: 1 });
  assert.equal(guest.puck.holder, 'you');
  assert.equal(guest.players.find((p) => p.id === 'you').x, 3);
  assert.equal(guest.players.find((p) => p.id === 'red-c').isHuman, true);
  assert.equal(guest.events[0].type, 'goal');
  // The snapshot is a copy: mutating it does not move the host's state.
  snap.score.blue = 99;
  assert.equal(host.score.blue, 2);
});

test('disconnect detection: 4 s of silence is stale, 3.9 s is not', () => {
  assert.equal(GUEST_SILENCE_MS, 4000);
  assert.equal(HOST_SILENCE_MS, 4000);
  assert.equal(isStale(1000, 5001), true, 'just over 4 s is stale');
  assert.equal(isStale(1000, 5000), false, 'exactly 4 s is not yet stale');
  assert.equal(isStale(1000, 4999), false, 'just under 4 s is fine');
  assert.equal(isStale(1000, 1000), false);
});

test('mergeInputs builds the engine map keyed by skater', () => {
  const map = mergeInputs({ mx: 1, mz: 0 }, { mx: 0, mz: -1 });
  assert.deepEqual(Object.keys(map).sort(), ['red-c', 'you']);
  assert.deepEqual(map.you, { mx: 1, mz: 0 });
  assert.deepEqual(map['red-c'], { mx: 0, mz: -1 });
  assert.deepEqual(mergeInputs({ mx: 1, mz: 0 }, null), { you: { mx: 1, mz: 0 } });
  assert.deepEqual(mergeInputs(null, null), {});
});

test('takeover: the leaver\'s skater becomes AI, the game goes on', () => {
  const s = createHockey('Host');
  const redC = s.players.find((p) => p.id === 'red-c');
  redC.isHuman = true;
  const banner = takeover(s, 'red-c');
  assert.equal(redC.isHuman, false, 'guest skater is AI now');
  assert.match(banner, /AI took over Red/);
  assert.equal(s.status, 'faceoff', 'the game itself is untouched');
});

test('promoteGuestToHost: the guest takes over, the host\'s skater becomes AI', () => {
  const s = createHockey('Guest');
  const redC = s.players.find((p) => p.id === 'red-c');
  redC.isHuman = true;
  const banner = promoteGuestToHost(s);
  assert.equal(s.players.find((p) => p.id === 'you').isHuman, false, 'host skater is AI now');
  assert.equal(redC.isHuman, true, 'the guest keeps their skater');
  assert.match(banner, /you are the host now/);
  assert.match(banner, /AI took over Blue/);
});
