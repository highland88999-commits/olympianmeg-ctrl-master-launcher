import { test } from 'node:test';
import assert from 'node:assert';
import { isOnline, withPresence, ONLINE_MS, P2P_FRIEND_PROGRAMS } from '../lib/friends.js';
test('presence online window', () => {
  const now = Date.parse('2026-12-16T12:00:00Z');
  assert.equal(isOnline('2026-12-16T11:59:30Z', now), true);
  assert.equal(isOnline('2026-12-16T11:50:00Z', now), false);
  assert.equal(isOnline(null, now), false);
  assert.ok(ONLINE_MS >= 60000);
});
test('withPresence honest offline when no rows', () => {
  const out = withPresence([{ user_id: 'a' }], [], Date.now());
  assert.deepEqual([out[0].online, out[0].last_seen], [false, null]);
});
test('p2p registry covers beer pong, holo, agora', () => {
  const ids = P2P_FRIEND_PROGRAMS.map((p) => p.id);
  for (const id of ['beer-pong', 'order-67', 'agora']) assert.ok(ids.includes(id));
});
