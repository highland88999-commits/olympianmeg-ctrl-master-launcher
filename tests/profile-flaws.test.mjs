// tests/profile-flaws.test.mjs — Merlin's profile flaws, Dec 17, 2026.
// Name sync, creations count sync, avatar source, wallet dash reasons.
// Run: node --test tests/profile-flaws.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveDisplayName, resolveAvatarSource, initialsOf } from '../lib/profile-identity.js';
import { CREATION_SECTIONS, totalCreations, creationsSettled } from '../lib/profile-creations.js';
import { AUCTION_CATEGORIES } from '../lib/auction/helpers.js';
import { currencyTiles } from '../lib/wallet/currencies.js';

test('profile name: account name shows when device name is empty (Merlin)', () => {
  const r = resolveDisplayName({
    localName: '',
    accountProfile: { display_name: 'Merlin', username: 'merlin' },
    authUser: { user_metadata: {}, email: 'x@example.com' },
  });
  assert.equal(r.name, 'Merlin');
  assert.equal(r.source, 'account');
});

test('profile name fallback chain: device > account > username > auth > generic', () => {
  assert.equal(resolveDisplayName({ localName: 'Nightfall', accountProfile: { display_name: 'Merlin' } }).name, 'Nightfall');
  assert.equal(resolveDisplayName({ accountProfile: { display_name: '  ', username: 'merlin' } }).name, 'merlin');
  assert.equal(resolveDisplayName({ authUser: { user_metadata: { full_name: 'Merlin Ambros' } } }).name, 'Merlin Ambros');
  assert.equal(resolveDisplayName({ authUser: { user_metadata: { callsign: 'NIGHTFALL' } } }).name, 'NIGHTFALL');
  const none = resolveDisplayName({});
  assert.equal(none.name, 'Unnamed rider');
  assert.equal(none.source, 'fallback');
});

test('initials for monogram fallback', () => {
  assert.equal(initialsOf('Merlin Ambros'), 'MA');
  assert.equal(initialsOf('Merlin'), 'M');
  assert.equal(initialsOf('Unnamed rider'), '◆');
  assert.equal(initialsOf(''), '◆');
});

test('avatar source chain ends at monogram, never blank', () => {
  assert.equal(resolveAvatarSource({ photoUrl: 'blob:x' }), 'photo');
  assert.equal(resolveAvatarSource({ forgedAvatar: { id: '1' } }), 'forged');
  assert.equal(resolveAvatarSource({ defaultAvatar: '/a.png' }), 'default');
  assert.equal(resolveAvatarSource({ accountAvatarUrl: 'https://x/a.jpg' }), 'account');
  assert.equal(resolveAvatarSource({}), 'monogram');
});

test('every forge category has a creations section (asset_link + creature included)', () => {
  const cats = CREATION_SECTIONS.map((s) => s.category).sort();
  assert.deepEqual(cats, [...AUCTION_CATEGORIES].sort());
});

test('creations count syncs with the same lists the sections render', () => {
  const items = {
    world: [{ id: 1 }, { id: 2 }],
    character: [{ id: 3 }],
    asset_link: [{ id: 4 }, { id: 5 }, { id: 6 }],
    creature: [{ id: 7 }],
  };
  assert.equal(totalCreations(items), 7);
  assert.equal(totalCreations({}), 0);
  assert.equal(totalCreations(null), 0);
  assert.equal(creationsSettled({ world: true }, {}), false);
  assert.equal(creationsSettled({}, { world: 'boom' }), false);
  assert.equal(creationsSettled({}, {}), true);
});

test('wallet dash carries a plain-words reason, real zero stays zero', () => {
  const tiles = Object.fromEntries(currencyTiles(
    { cadCents: null, bars: 0, gold: 90 },
    { cad: 'Wallet credit is being set up.' }
  ).map((t) => [t.id, t]));
  assert.equal(tiles.cad.value, null);
  assert.match(tiles.cad.reason, /being set up/);
  assert.equal(tiles.bars.value, '0');
  assert.equal(tiles.bars.reason, null);
  assert.equal(tiles.gold.value, '90');
});

test('shelves send the Bearer token (signed-in owner not told to sign in)', () => {
  for (const f of ['components/profile/MyShelf.jsx', 'components/greeting-globes/MyGreetingShelf.jsx']) {
    const src = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.match(src, /Authorization: 'Bearer ' \+ session\.access_token/, f);
  }
});

test('forged character is a figure, not a magenta capsule', () => {
  const src = readFileSync(new URL('../lib/world-engine/creation-mesh.js', import.meta.url), 'utf8');
  assert.match(src, /buildCharacterFigure/);
  assert.doesNotMatch(src, /CapsuleGeometry\(0\.5, p\.height/);
});
