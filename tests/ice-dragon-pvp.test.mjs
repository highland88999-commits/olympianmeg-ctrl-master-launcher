// tests/ice-dragon-pvp.test.mjs — Ice Dragon PvP + hunter
// navigation law (Merlin, Dec 25 2026): pick a friend, set the
// dragon on them anywhere; dragon and Sentinels find users by
// presence realm and physically fly to them, re-routing live.
// Run: node tests/ice-dragon-pvp.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ICE_DRAGON_HUNTER, SENTINEL_HUNTERS, normalizeRealmRoute,
  realmLabel, planHuntRoute, routeSummary, createNavigation,
  stepNavigation, navigationProgress, sentinelOverlayOwnsRealm,
} from '../lib/hunters/navigation.js';
import {
  validateHuntCreate, validateHuntResolve, buildHuntMeta,
  huntFromNotification, canSendHunt, HUNT_TTL_MS,
} from '../lib/ice-dragon/hunt.js';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('realm routes normalize and label plainly', () => {
  assert.equal(normalizeRealmRoute('/atlantis?x=1#y'), '/atlantis');
  assert.equal(normalizeRealmRoute('hub'), '/hub');
  assert.equal(normalizeRealmRoute('//evil.example'), '/evil.example');
  assert.equal(normalizeRealmRoute(null), '/');
  assert.equal(realmLabel('/'), 'Omega Tower');
  assert.equal(realmLabel('/flying-dutchman'), 'Flying Dutchman');
});

test('route flies home realm -> Solar Hub -> target realm, no teleport', () => {
  const legs = planHuntRoute('/ice-dragon', '/atlantis');
  assert.deepEqual(legs.map((l) => l.to), ['/hub', '/atlantis']);
  assert.ok(legs.every((l) => l.seconds > 0));
  assert.equal(routeSummary(legs), 'Ice Dragon → Solar Hub → Atlantis');
  assert.equal(planHuntRoute('/atlantis', '/atlantis').length, 1);
  assert.deepEqual(planHuntRoute('/hub', '/mars-2').map((l) => l.to), ['/mars-2']);
});

test('navigation arrives only after flying every leg', () => {
  let nav = createNavigation({ fromRealm: '/ice-dragon', targetRealm: '/atlantis', now: 0 });
  let r = stepNavigation(nav, { targetRealm: '/atlantis', dt: 1, now: 1000 });
  assert.equal(r.nav.phase, 'travelling');
  assert.ok(navigationProgress(r.nav) > 0 && navigationProgress(r.nav) < 1);
  r = stepNavigation(r.nav, { targetRealm: '/atlantis', dt: 60, now: 61000 });
  assert.equal(r.event, 'arrived');
  assert.equal(r.nav.currentRealm, '/atlantis');
  assert.equal(navigationProgress(r.nav), 1);
});

test('target moving realms re-routes the hunter — changing worlds does not shake it', () => {
  let nav = createNavigation({ fromRealm: '/ice-dragon', targetRealm: '/atlantis', now: 0 });
  nav = stepNavigation(nav, { targetRealm: '/atlantis', dt: 60, now: 1000 }).nav;
  assert.equal(nav.phase, 'arrived');
  const moved = stepNavigation(nav, { targetRealm: '/mars-2', dt: 0, now: 2000 });
  assert.equal(moved.event, 'target-moved');
  assert.equal(moved.nav.phase, 'travelling');
  assert.equal(moved.nav.currentRealm, '/atlantis'); // re-routes from where it is
  assert.deepEqual(moved.nav.legs.map((l) => l.to), ['/hub', '/mars-2']);
  const arrived = stepNavigation(moved.nav, { targetRealm: '/mars-2', dt: 60, now: 3000 });
  assert.equal(arrived.event, 'arrived');
  assert.equal(arrived.nav.reroutes, 1);
});

test('sentinels keep invulnerable law and overlay stands down in host realms', () => {
  assert.equal(SENTINEL_HUNTERS.length, 3);
  assert.ok(SENTINEL_HUNTERS.every((h) => h.invulnerable && h.homeRealm === '/'));
  assert.equal(ICE_DRAGON_HUNTER.invulnerable, false);
  assert.equal(sentinelOverlayOwnsRealm('/atlantis'), true);
  assert.equal(sentinelOverlayOwnsRealm('/skyscraper'), false);
  assert.equal(sentinelOverlayOwnsRealm('/blade-runner'), false);
  assert.equal(sentinelOverlayOwnsRealm('/hell'), false);
});

test('hunt validation and ledger mapping', () => {
  const a = '11111111-1111-4111-8111-111111111111';
  const b = '22222222-2222-4222-8222-222222222222';
  assert.equal(validateHuntCreate({ friend_id: b }).ok, true);
  assert.equal(validateHuntCreate({ friend_id: 'nope' }).ok, false);
  assert.equal(validateHuntResolve({ hunt_id: a, outcome: 'caught', realm: '/atlantis' }).ok, true);
  assert.equal(validateHuntResolve({ hunt_id: a, outcome: 'vanished' }).ok, false);
  const meta = buildHuntMeta({
    senderId: a, senderName: 'Merlin', targetId: b, targetName: 'Friend',
    senderRealm: '/ice-dragon', targetRealm: '/atlantis', targetOnline: true, now: 1000,
  });
  const row = { id: a, actor_id: a, recipient_id: b, meta, created_at: meta.created_at };
  const asTarget = huntFromNotification(row, b, 2000);
  assert.equal(asTarget.role, 'target');
  assert.equal(asTarget.active, true);
  assert.equal(huntFromNotification(row, a, 2000).role, 'sender');
  assert.equal(huntFromNotification(row, b, 1000 + HUNT_TTL_MS + 1).status, 'expired');
  assert.equal(huntFromNotification({ meta: { kind: 'other' } }, b), null);
});

test('one active hunt per sender/target and same-pair cooldown', () => {
  const a = '11111111-1111-4111-8111-111111111111';
  const b = '22222222-2222-4222-8222-222222222222';
  const active = [{ active: true, sender_id: a, target_id: b, created_at: new Date(0).toISOString() }];
  assert.equal(canSendHunt(active, { senderId: a, targetId: b, now: 1000 }).ok, false);
  const done = [{ active: false, sender_id: a, target_id: b, created_at: new Date(0).toISOString() }];
  assert.equal(canSendHunt(done, { senderId: a, targetId: b, now: 60 * 1000 }).ok, false);
  assert.equal(canSendHunt(done, { senderId: a, targetId: b, now: 11 * 60 * 1000 }).ok, true);
});

test('wiring: picker, API friendship gate, root overlay, vitals damage', () => {
  const page = read('app/ice-dragon/page.jsx');
  assert.ok(page.includes('SET THE DRAGON ON A FRIEND'));
  assert.ok(page.includes('fetchFriends'));
  assert.ok(page.includes('/api/ice-dragon/hunt'));
  const route = read('app/api/ice-dragon/hunt/route.js');
  assert.ok(route.includes("r.status === 'accepted'"));
  assert.ok(route.includes('listPresence'));
  assert.ok(route.includes('canSendHunt'));
  const layout = read('app/layout.jsx');
  assert.ok(layout.includes('<HunterOverlay />'));
  const overlay = read('components/hunters/HunterOverlay.jsx');
  assert.ok(overlay.includes('damagePlayer(ICE_DRAGON_STRIKE_DAMAGE'));
  assert.ok(overlay.includes('stepNavigation'));
  assert.ok(overlay.includes('dispatchMurderDrones'));
  assert.ok(overlay.includes('MeshoptDecoder'));
  assert.ok(overlay.includes('pointer-events-none'));
  // no sandbox/rectangle control regressions in the new orbs
  assert.ok(overlay.includes('rounded-full'));
});
