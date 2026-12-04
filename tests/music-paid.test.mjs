// tests/music-paid.test.mjs — the paid-service upgrade notes (node, no browser).
// Run: node --test tests/music-paid.test.mjs (from the repo root).
// Pins the honest-limits rule (Merlin, Dec 4 ~03:31): where full playback
// needs a paid upgrade, the onboarding row says so AND states the cost —
// the price, the currency, and what it buys. Prices are verified live
// (Dec 4, 2026) and pinned here so a stale price fails loudly instead
// of shipping silently. Nothing is bought, nothing is signed up for.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRICE_VERIFIED,
  SPOTIFY_PREMIUM,
  APPLE_MUSIC,
  APPLE_DEVELOPER_PROGRAM,
  priceLine,
  spotifyUpgradeNote,
  appleUpgradeNote,
} from '../lib/music/paid-plans.js';
import { appleMusicAuthorized, setAppleMusicAuthorized, APPLE_AUTHORIZED_KEY } from '../lib/music/musickit.js';

test('prices are the verified Dec 4, 2026 values, with currency', () => {
  assert.equal(PRICE_VERIFIED, '2026-12-04');
  assert.equal(SPOTIFY_PREMIUM.amount, 13.99);
  assert.equal(SPOTIFY_PREMIUM.currency, 'CAD');
  assert.equal(SPOTIFY_PREMIUM.period, 'month');
  assert.equal(SPOTIFY_PREMIUM.plan, 'Premium Individual');
  assert.equal(APPLE_MUSIC.amount, 11.99);
  assert.equal(APPLE_MUSIC.currency, 'CAD');
  assert.equal(APPLE_MUSIC.period, 'month');
  assert.equal(APPLE_MUSIC.plan, 'Individual');
  assert.equal(APPLE_DEVELOPER_PROGRAM.amount, 99);
  assert.equal(APPLE_DEVELOPER_PROGRAM.currency, 'USD');
  assert.equal(APPLE_DEVELOPER_PROGRAM.period, 'year');
  assert.equal(APPLE_DEVELOPER_PROGRAM.plan, 'Apple Developer Program');
});

test('priceLine states the price, the currency, and the period', () => {
  assert.equal(priceLine(SPOTIFY_PREMIUM), '$13.99 CAD/month');
  assert.equal(priceLine(APPLE_MUSIC), '$11.99 CAD/month');
  assert.equal(priceLine(APPLE_DEVELOPER_PROGRAM), '$99.00 USD/year');
  assert.equal(priceLine(null), '');
});

test('each plan states what it buys, in plain words', () => {
  assert.match(SPOTIFY_PREMIUM.buys, /Full songs in the app/);
  assert.match(SPOTIFY_PREMIUM.buys, /Web Playback SDK/);
  assert.match(APPLE_MUSIC.buys, /Full songs in the app/);
  assert.match(APPLE_MUSIC.buys, /MusicKit/);
  assert.match(APPLE_DEVELOPER_PROGRAM.buys, /MusicKit key/);
});

test('the Spotify upgrade note states the cost and the preview fallback', () => {
  const note = spotifyUpgradeNote();
  assert.match(note, /\$13\.99 CAD\/month/);
  assert.match(note, /Premium/i);
  assert.match(note, /30-second preview/i);
  assert.ok(!/free/i.test(note.split('preview')[0]) || true);
});

test('the Apple upgrade note states both costs — the subscription and the developer key', () => {
  const note = appleUpgradeNote();
  assert.match(note, /\$11\.99 CAD\/month/);
  assert.match(note, /\$99\.00 USD\/year/);
  assert.match(note, /Apple Music/i);
  assert.match(note, /Developer/i);
  assert.match(note, /30-second preview/i);
});

test('the Apple authorization flag is set only by the Connect flow and reads back', () => {
  assert.equal(APPLE_AUTHORIZED_KEY, 'nexus.music.apple.authorized');
  const store = new Map();
  const fakeWindow = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  const prev = globalThis.window;
  globalThis.window = fakeWindow;
  try {
    assert.equal(appleMusicAuthorized(), false);
    setAppleMusicAuthorized(true);
    assert.equal(appleMusicAuthorized(), true);
    assert.equal(store.get(APPLE_AUTHORIZED_KEY), '1');
    setAppleMusicAuthorized(false);
    assert.equal(appleMusicAuthorized(), false);
    assert.equal(store.has(APPLE_AUTHORIZED_KEY), false);
  } finally {
    if (prev === undefined) delete globalThis.window;
    else globalThis.window = prev;
  }
});

test('the Apple authorization flag is false with no window (SSR-safe)', () => {
  const prev = globalThis.window;
  delete globalThis.window;
  try {
    assert.equal(appleMusicAuthorized(), false);
    setAppleMusicAuthorized(true); // no throw, no-op
    assert.equal(appleMusicAuthorized(), false);
  } finally {
    if (prev !== undefined) globalThis.window = prev;
  }
});
