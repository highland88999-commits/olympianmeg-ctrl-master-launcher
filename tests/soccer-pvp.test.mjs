// tests/soccer-pvp.test.mjs — Soccer Round 2: the pure PvP helpers
// (snapshot round-trip, disconnect detection, takeover/promotion). The
// Realtime transport itself (app/soccer/pvp-sync.js) is browser-only and
// is verified by the probe + live play, not by node tests. Mirrors
// tests/hockey-pvp.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUEST_SILENCE_MS, HOST_SILENCE_MS,
  applySnapshot, isStale, isValidRoomCode, mergeInputs,
  promoteGuestToHost, serializeSnapshot, takeover,
} from '../lib/sports/soccer-pvp.js';
import { createSoccer } from '../lib/sports/soccer.js';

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
  const host = createSoccer();
  host.status = 'play';
  host.clock = 543.5;
  host.score = { blue: 2, red: 1 };
  host.ball = { x: 3, z: -8, vx: 1, vz: -2, holder: 'blue-f1' };
  const you = host.players.find((p) => p.id === 'blue-f1');
  you.x = 3; you.z = -8;
  const redF1 = host.players.find((p) => p.id === 'red-f1');
  redF1.isHuman = true; // the guest's striker
  const snap = serializeSnapshot(host, [{ type: 'goal', team: 'blue', score: { blue: 2, red: 1 } }]);
  assert.equal(snap.status, 'play');
  assert.equal(snap.players.length, 14);
  assert.equal(snap.events.length, 1);
  assert.equal(snap.events[0].type, 'goal');

  const guest = createSoccer();
  applySnapshot(guest, snap);
  assert.equal(guest.clock, 543.5);
  assert.deepEqual(guest.score, { blue: 2, red: 1 });
  assert.equal(guest.ball.holder, 'blue-f1');
  assert.equal(guest.players.find((p) => p.id === 'blue-f1').x, 3);
  assert.equal(guest.players.find((p) => p.id === 'red-f1').isHuman, true);
  assert.equal(guest.events[0].type, 'goal');
  // The snapshot is a copy: mutating it does not move the host's state.
  snap.score.blue = 99;
  assert.equal(host.score.blue, 2);
});

test('mergeInputs maps host to blue-f1 and guest to red-f1', () => {
  const map = mergeInputs({ mx: 1, mz: 0, act: false }, { mx: -1, mz: 0, act: true });
  assert.deepEqual(map['blue-f1'], { mx: 1, mz: 0, act: false });
  assert.deepEqual(map['red-f1'], { mx: -1, mz: 0, act: true });
  assert.deepEqual(mergeInputs({ mx: 0, mz: 0, act: false }, null), { 'blue-f1': { mx: 0, mz: 0, act: false } });
});

test('silence detection uses the 4 s rule', () => {
  assert.equal(GUEST_SILENCE_MS, 4000);
  assert.equal(HOST_SILENCE_MS, 4000);
  assert.equal(isStale(1000, 6000), true);
  assert.equal(isStale(1000, 4999), false);
  assert.equal(isStale(1000, 5000), false, 'exactly 4 s is not stale');
});

test('takeover: the leaver becomes AI and the game goes on', () => {
  const state = createSoccer();
  const redF1 = state.players.find((p) => p.id === 'red-f1');
  redF1.isHuman = true;
  const banner = takeover(state, 'red-f1');
  assert.equal(redF1.isHuman, false);
  assert.match(banner, /AI took over Red/);
  const banner2 = takeover(state, 'blue-f1');
  assert.match(banner2, /AI took over Blue/);
});

test('promoteGuestToHost: the host striker becomes AI, the guest carries on', () => {
  const state = createSoccer();
  const banner = promoteGuestToHost(state);
  assert.equal(state.players.find((p) => p.id === 'blue-f1').isHuman, false);
  assert.match(banner, /you are the host now/);
});
