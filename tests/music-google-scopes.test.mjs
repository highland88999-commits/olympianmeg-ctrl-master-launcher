// tests/music-google-scopes.test.mjs — the /music Google sign-in split, v2 (node, no browser).
// Run: node --test tests/music-google-scopes.test.mjs (from the repo root).
//
// History: Dec 4 ~23:11 Google refused youtube.readonly + drive.file in
// ONE request (Error 400: invalid_request — "scopes that cannot be
// requested together", Merlin's phone check). V1 split the consent into
// two flows and relied on include_granted_scopes=true to union the
// grants into the one provider_token. Dec 5 ~20:00 Merlin's phone
// PROVED v1 broken: the Drive-second request unions youtube.readonly
// in and Google refuses the pair together. The union IS the bug.
//
// V2 (this file): each flow requests ONLY its own scope with NO union
// param, and each flow's provider_token is captured at its own consent
// and stored in its own sessionStorage slot for its own consumer.
// A YouTube token never reaches the Drive consumer, a Drive token never
// reaches the YouTube consumer, and neither flow re-requests the
// other's scope. The combined GOOGLE_SCOPES string, the combined
// connectGoogle(), and the incremental-union params are all gone —
// asserting their absence is part of the point of this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as scopesModule from '../lib/music/google-scopes.js';
import {
  YOUTUBE_SCOPES,
  DRIVE_SCOPES,
  YOUTUBE_FLOW,
  DRIVE_FLOW,
  GOOGLE_TOKEN_KEYS,
  GOOGLE_PENDING_FLOW_KEY,
  GOOGLE_SIGNIN_QUERY_PARAMS,
  buildGoogleSignInOptions,
  readGoogleToken,
  storeGoogleToken,
  clearGoogleToken,
  markPendingGoogleFlow,
  takePendingGoogleFlow,
  captureGoogleProviderToken,
} from '../lib/music/google-scopes.js';
import { YOUTUBE_SCOPE } from '../lib/music/youtube.js';
import { DRIVE_SCOPE } from '../lib/music/drive.js';
import * as driveModule from '../lib/music/drive.js';

const pageSrc = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
const driveSrc = fs.readFileSync(new URL('../lib/music/drive.js', import.meta.url), 'utf8');
const radioSrc = fs.readFileSync(new URL('../components/radio/RadioProvider.jsx', import.meta.url), 'utf8');

// A sessionStorage-like store (Map-backed) so the storage API is
// tested without a browser.
function fakeStore(entries) {
  const map = new Map(Object.entries(entries || {}));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    _map: map,
  };
}

test('the combined GOOGLE_SCOPES export is gone', () => {
  assert.ok(!('GOOGLE_SCOPES' in scopesModule), 'no combined scope string exists to request by accident');
});

test('the v1 incremental-union export is gone', () => {
  assert.ok(!('GOOGLE_INCREMENTAL_QUERY_PARAMS' in scopesModule), 'the union params are gone, not just unused');
  // The built options (pinned in the two flow tests below) carry no
  // union key; the module's comments still name the removed param so a
  // future reader knows what not to re-add.
});

test('each scope set is exactly one scope', () => {
  assert.equal(YOUTUBE_SCOPES, YOUTUBE_SCOPE);
  assert.equal(YOUTUBE_SCOPE, 'https://www.googleapis.com/auth/youtube.readonly');
  assert.equal(DRIVE_SCOPES, DRIVE_SCOPE);
  assert.equal(DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive.file');
});

test('the two scope sets are disjoint — their union is exactly the two scopes', () => {
  const yt = new Set(YOUTUBE_SCOPES.split(' ').filter(Boolean));
  const dr = new Set(DRIVE_SCOPES.split(' ').filter(Boolean));
  for (const s of yt) assert.ok(!dr.has(s), `scope ${s} in both sets`);
  assert.equal(yt.size + dr.size, 2, 'exactly two scopes across both flows');
});

test('the sign-in query params are prompt=consent ONLY — no union param', () => {
  assert.deepEqual({ ...GOOGLE_SIGNIN_QUERY_PARAMS }, { prompt: 'consent' });
  assert.ok(!('include_granted_scopes' in GOOGLE_SIGNIN_QUERY_PARAMS), 'the union param is not in the params');
});

test('YouTube flow options: only youtube.readonly, consent prompt, NO union param', () => {
  const opts = buildGoogleSignInOptions({ scopes: YOUTUBE_SCOPES, redirectTo: 'https://olympusverse.com/music' });
  assert.equal(opts.redirectTo, 'https://olympusverse.com/music');
  assert.equal(opts.scopes, 'https://www.googleapis.com/auth/youtube.readonly');
  assert.ok(!opts.scopes.includes('drive.file'), 'YouTube request never contains drive.file');
  assert.equal(opts.queryParams.prompt, 'consent');
  assert.ok(!('include_granted_scopes' in opts.queryParams), 'YouTube request never asks Google to union scopes');
});

test('Drive flow options: only drive.file, consent prompt, NO union param', () => {
  const opts = buildGoogleSignInOptions({ scopes: DRIVE_SCOPES, redirectTo: 'https://olympusverse.com/music' });
  assert.equal(opts.redirectTo, 'https://olympusverse.com/music');
  assert.equal(opts.scopes, 'https://www.googleapis.com/auth/drive.file');
  assert.ok(!opts.scopes.includes('youtube.readonly'), 'Drive request never contains youtube.readonly');
  assert.equal(opts.queryParams.prompt, 'consent');
  assert.ok(!('include_granted_scopes' in opts.queryParams), 'Drive request never asks Google to union scopes');
});

test('each built options object gets its own queryParams copy', () => {
  const a = buildGoogleSignInOptions({ scopes: YOUTUBE_SCOPES, redirectTo: 'https://x/' });
  a.queryParams.prompt = 'none';
  const b = buildGoogleSignInOptions({ scopes: DRIVE_SCOPES, redirectTo: 'https://x/' });
  assert.equal(b.queryParams.prompt, 'consent', 'mutating one call never leaks into the next');
});

test('the two token slots are distinct keys', () => {
  assert.equal(YOUTUBE_FLOW, 'youtube');
  assert.equal(DRIVE_FLOW, 'drive');
  assert.notEqual(GOOGLE_TOKEN_KEYS.youtube, GOOGLE_TOKEN_KEYS.drive, 'one slot per flow');
  assert.ok(GOOGLE_TOKEN_KEYS.youtube.includes('youtube'), 'YouTube slot named for YouTube');
  assert.ok(GOOGLE_TOKEN_KEYS.drive.includes('drive'), 'Drive slot named for Drive');
  assert.ok(typeof GOOGLE_PENDING_FLOW_KEY === 'string' && GOOGLE_PENDING_FLOW_KEY.length > 0);
});

test('a YouTube token never reaches the Drive consumer', () => {
  const store = fakeStore();
  assert.equal(storeGoogleToken(YOUTUBE_FLOW, 'yt-token-1', store), true);
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), 'yt-token-1', 'YouTube consumer reads its own token');
  assert.equal(readGoogleToken(DRIVE_FLOW, store), null, 'Drive consumer sees nothing from the YouTube flow');
});

test('a Drive token never reaches the YouTube consumer', () => {
  const store = fakeStore();
  assert.equal(storeGoogleToken(DRIVE_FLOW, 'drive-token-1', store), true);
  assert.equal(readGoogleToken(DRIVE_FLOW, store), 'drive-token-1', 'Drive consumer reads its own token');
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), null, 'YouTube consumer sees nothing from the Drive flow');
});

test('capture files the returning token into the pending flow slot only', () => {
  const store = fakeStore();
  assert.equal(markPendingGoogleFlow(YOUTUBE_FLOW, store), true);
  const filed = captureGoogleProviderToken({ provider_token: 'yt-token-2' }, store);
  assert.equal(filed, 'youtube', 'the YouTube flow was filed');
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), 'yt-token-2');
  assert.equal(readGoogleToken(DRIVE_FLOW, store), null, 'Drive slot untouched by the YouTube return');
  // The marker is consumed: a second capture files nothing.
  assert.equal(captureGoogleProviderToken({ provider_token: 'yt-token-3' }, store), null);
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), 'yt-token-2', 'no re-file without a new pending flow');
});

test('capture with no pending flow stores nothing (plain sign-in token never leaks)', () => {
  const store = fakeStore();
  assert.equal(captureGoogleProviderToken({ provider_token: 'scopeless-token' }, store), null);
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), null);
  assert.equal(readGoogleToken(DRIVE_FLOW, store), null);
});

test('capture with a pending flow but no provider_token stores nothing', () => {
  const store = fakeStore();
  assert.equal(markPendingGoogleFlow(DRIVE_FLOW, store), true);
  assert.equal(captureGoogleProviderToken({ provider_token: null }, store), null);
  assert.equal(captureGoogleProviderToken({}, store), null, 'marker already consumed, still nothing');
  assert.equal(readGoogleToken(DRIVE_FLOW, store), null);
});

test('reverse order works: Drive first, then YouTube — both slots hold their own token', () => {
  const store = fakeStore();
  markPendingGoogleFlow(DRIVE_FLOW, store);
  assert.equal(captureGoogleProviderToken({ provider_token: 'drive-token-9' }, store), 'drive');
  markPendingGoogleFlow(YOUTUBE_FLOW, store);
  assert.equal(captureGoogleProviderToken({ provider_token: 'yt-token-9' }, store), 'youtube');
  assert.equal(readGoogleToken(DRIVE_FLOW, store), 'drive-token-9');
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), 'yt-token-9');
});

test('forward order works too: YouTube first, then Drive', () => {
  const store = fakeStore();
  markPendingGoogleFlow(YOUTUBE_FLOW, store);
  assert.equal(captureGoogleProviderToken({ provider_token: 'yt-token-8' }, store), 'youtube');
  markPendingGoogleFlow(DRIVE_FLOW, store);
  assert.equal(captureGoogleProviderToken({ provider_token: 'drive-token-8' }, store), 'drive');
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), 'yt-token-8');
  assert.equal(readGoogleToken(DRIVE_FLOW, store), 'drive-token-8');
});

test('re-capturing one flow overwrites only that flow token', () => {
  const store = fakeStore();
  storeGoogleToken(YOUTUBE_FLOW, 'yt-old', store);
  storeGoogleToken(DRIVE_FLOW, 'drive-keep', store);
  markPendingGoogleFlow(YOUTUBE_FLOW, store);
  assert.equal(captureGoogleProviderToken({ provider_token: 'yt-new' }, store), 'youtube');
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), 'yt-new');
  assert.equal(readGoogleToken(DRIVE_FLOW, store), 'drive-keep', 'Drive token untouched by the YouTube re-connect');
});

test('clearing one flow token leaves the other alone', () => {
  const store = fakeStore();
  storeGoogleToken(YOUTUBE_FLOW, 'yt-token-5', store);
  storeGoogleToken(DRIVE_FLOW, 'drive-token-5', store);
  assert.equal(clearGoogleToken(DRIVE_FLOW, store), true);
  assert.equal(readGoogleToken(DRIVE_FLOW, store), null);
  assert.equal(readGoogleToken(YOUTUBE_FLOW, store), 'yt-token-5');
});

test('takePendingGoogleFlow consumes the marker and rejects unknown flows', () => {
  const store = fakeStore();
  assert.equal(takePendingGoogleFlow(store), null, 'nothing pending at first');
  assert.equal(markPendingGoogleFlow(YOUTUBE_FLOW, store), true);
  assert.equal(takePendingGoogleFlow(store), 'youtube');
  assert.equal(takePendingGoogleFlow(store), null, 'consumed — second take is empty');
  assert.equal(markPendingGoogleFlow('spotify', store), false, 'unknown flow is not marked');
  assert.equal(storeGoogleToken('spotify', 'x', store), false, 'unknown flow stores nothing');
  assert.equal(readGoogleToken('spotify', store), null, 'unknown flow reads nothing');
});

test('driveTokenFromSession is gone — no path back to the single session token', () => {
  assert.ok(!('driveTokenFromSession' in driveModule), 'the helper is deleted from drive.js');
  assert.ok(!driveSrc.includes('driveTokenFromSession'), 'no mention left in drive.js');
  assert.ok(!driveSrc.includes('session.provider_token'), 'drive.js no longer reads the session token');
});

test('radio reads Drive from the Drive slot too (the second consumer)', () => {
  // components/radio/RadioProvider.jsx had the only other
  // driveTokenFromSession call (its getDriveToken for the playback
  // engine). It is a Drive consumer, so it reads the Drive slot —
  // the session token would serve YouTube after a YouTube tap.
  assert.ok(!radioSrc.includes('driveTokenFromSession'), 'radio no longer reads the single session token');
  assert.ok(radioSrc.includes('readGoogleToken(DRIVE_FLOW)'), 'radio Drive playback reads the Drive slot');
});

test('page.jsx: the combined connectGoogle is gone; each row calls its own flow', () => {
  assert.ok(!pageSrc.includes('async function connectGoogle()'), 'no combined sign-in function');
  assert.ok(!pageSrc.includes('GOOGLE_SCOPES'), 'no combined scope string referenced');
  assert.ok(pageSrc.includes("if (key === 'ytmusic') return connectYouTube();"), 'YouTube Music row -> connectYouTube');
  assert.ok(pageSrc.includes("if (key === 'drive') return connectDrive();"), 'Drive row -> connectDrive');
});

test('page.jsx: each connect flow marks its pending flow before signing in', () => {
  const yt = pageSrc.indexOf('async function connectYouTube()');
  assert.ok(yt !== -1, 'connectYouTube exists');
  assert.ok(pageSrc.slice(yt, yt + 800).includes('markPendingGoogleFlow(YOUTUBE_FLOW)'), 'YouTube flow marks itself pending');
  const dr = pageSrc.indexOf('async function connectDrive()');
  assert.ok(dr !== -1, 'connectDrive exists');
  assert.ok(pageSrc.slice(dr, dr + 800).includes('markPendingGoogleFlow(DRIVE_FLOW)'), 'Drive flow marks itself pending');
});

test('page.jsx: no consumer reads the single session token anymore', () => {
  assert.ok(!pageSrc.includes('driveTokenFromSession'), 'no single-token reads left');
  assert.ok(pageSrc.includes('readGoogleToken(DRIVE_FLOW)'), 'Drive consumers read the Drive slot');
  assert.ok(pageSrc.includes('readGoogleToken(YOUTUBE_FLOW)'), 'YouTube consumers read the YouTube slot');
  assert.ok(pageSrc.includes('captureGoogleProviderToken(session)'), 'the returning token is captured on load');
});

test('page.jsx: the union param and the same-account hint are gone', () => {
  assert.ok(!pageSrc.includes('include_granted_scopes'), 'no union param anywhere on the page');
  assert.ok(!pageSrc.includes('same account as YouTube Music'), 'same-account hint removed — the taps are independent now');
});
