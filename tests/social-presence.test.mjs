import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  markerFor, markerGlyph, markerOpacity, deCollideLabels,
  bannerReducer, notificationRoute, validateSocialInvite,
  inviteNotification, toggleMuted,
} from '../lib/social/presence-social.js';

const ME = '11111111-1111-4111-8111-111111111111';
const PEER = '22222222-2222-4222-8222-222222222222';

test('plus for strangers, check for friends, none for own/guest/blocked', () => {
  assert.equal(markerFor({ meId: ME, peerId: PEER, friendship: null }), 'plus');
  assert.equal(markerFor({ meId: ME, peerId: PEER, friendship: { status: 'accepted' } }), 'check');
  assert.equal(markerFor({ meId: ME, peerId: ME, friendship: null }), 'none');
  assert.equal(markerFor({ meId: ME, peerId: 'session-abc', friendship: null }), 'none');
  assert.equal(markerFor({ meId: null, peerId: PEER, friendship: null }), 'none');
  assert.equal(markerFor({ meId: ME, peerId: PEER, friendship: { status: 'blocked' } }), 'none');
  assert.equal(markerFor({ meId: ME, peerId: PEER, friendship: { status: 'pending', requester_id: ME } }), 'pending');
  assert.equal(markerFor({ meId: ME, peerId: PEER, friendship: { status: 'pending', requester_id: PEER } }), 'plus');
  assert.equal(markerGlyph('plus'), '+');
  assert.equal(markerGlyph('check'), '✓');
});

test('marker distance fade', () => {
  assert.equal(markerOpacity(10), 1);
  assert.equal(markerOpacity(30), 1);
  assert.equal(markerOpacity(120), 0);
  assert.equal(markerOpacity(500), 0);
  const mid = markerOpacity(75);
  assert.ok(mid > 0.4 && mid < 0.6);
});

test('labels de-collide by stacking, hide past max', () => {
  const items = Array.from({ length: 6 }, (_, i) => ({ id: i, x: 0, y: 0, w: 100, h: 20 }));
  const out = deCollideLabels(items, { maxStack: 3 });
  assert.equal(out.get(0).y, 0);
  assert.ok(out.get(1).y > 0);
  assert.equal(out.get(5).hidden, true);
  const apart = deCollideLabels([
    { id: 'a', x: 0, y: 0, w: 50, h: 20 },
    { id: 'b', x: 200, y: 0, w: 50, h: 20 },
  ]);
  assert.equal(apart.get('b').y, 0);
});

test('banner queue: one at a time, dedupe, mute, dismiss advances', () => {
  let s = { queue: [], current: null };
  s = bannerReducer(s, { type: 'enqueue', notification: { id: '1' } });
  assert.equal(s.current.id, '1');
  s = bannerReducer(s, { type: 'enqueue', notification: { id: '2' } });
  s = bannerReducer(s, { type: 'enqueue', notification: { id: '2' } });
  assert.equal(s.queue.length, 1);
  s = bannerReducer(s, { type: 'enqueue', notification: { id: '3' }, muted: true });
  assert.equal(s.queue.length, 1);
  s = bannerReducer(s, { type: 'dismiss' });
  assert.equal(s.current.id, '2');
  s = bannerReducer(s, { type: 'dismiss' });
  assert.equal(s.current, null);
});

test('notification routes', () => {
  assert.equal(notificationRoute({ actor_id: PEER, meta: { kind: 'message' } }), `/omega-comms?tab=p2p&to=${PEER}`);
  assert.equal(notificationRoute({ actor_id: PEER, meta: { kind: 'realm-invite', href: '/skyscraper' } }), '/skyscraper');
  assert.equal(notificationRoute({ actor_id: PEER, meta: { kind: 'realm-invite', href: 'https://evil.example' } }), `/profile?user=${PEER}`);
  assert.equal(notificationRoute({ type: 'friend_request', actor_id: PEER, meta: {} }), `/profile?user=${PEER}`);
  assert.equal(notificationRoute({ meta: {} }), '/profile');
});

test('invite validation + copy', () => {
  assert.equal(validateSocialInvite({ friend_id: PEER, kind: 'realm', href: '/paris' }).ok, true);
  assert.equal(validateSocialInvite({ friend_id: PEER, kind: 'gift' }).ok, false);
  assert.equal(validateSocialInvite({ friend_id: PEER, kind: 'gift', item_name: 'Moon shard' }).ok, true);
  assert.equal(validateSocialInvite({ friend_id: 'nope', kind: 'party' }).ok, false);
  assert.equal(validateSocialInvite({ friend_id: PEER, kind: 'realm', href: 'https://x' }).ok, false);
  const n = inviteNotification({ kind: 'trade', actorName: 'Merlin', itemName: 'Iron x10' });
  assert.match(n.title, /trade/);
  assert.match(n.body, /Iron x10/);
});

test('mute toggle', () => {
  assert.deepEqual(toggleMuted([], PEER), [PEER]);
  assert.deepEqual(toggleMuted([PEER], PEER), []);
});
