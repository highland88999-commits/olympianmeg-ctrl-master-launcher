// tests/music-google-scopes.test.mjs — the /music Google sign-in split (node, no browser).
// Run: node --test tests/music-google-scopes.test.mjs (from the repo root).
// Pins the Dec 4 ~23:11 fix: Google refuses youtube.readonly + drive.file
// in ONE request (Error 400: invalid_request — "scopes that cannot be
// requested together", found by Merlin's phone check). Each part signs in
// separately, requesting ONLY its own scope, and both flows pass
// include_granted_scopes=true + prompt=consent (Google incremental
// authorization) so the grants union into the one provider_token.
// The combined GOOGLE_SCOPES string and the combined connectGoogle()
// are gone — asserting their absence is the point of this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as scopesModule from '../lib/music/google-scopes.js';
import {
  YOUTUBE_SCOPES,
  DRIVE_SCOPES,
  GOOGLE_INCREMENTAL_QUERY_PARAMS,
  buildGoogleSignInOptions,
} from '../lib/music/google-scopes.js';
import { YOUTUBE_SCOPE } from '../lib/music/youtube.js';
import { DRIVE_SCOPE } from '../lib/music/drive.js';

const pageSrc = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');

test('the combined GOOGLE_SCOPES export is gone', () => {
  assert.ok(!('GOOGLE_SCOPES' in scopesModule), 'no combined scope string exists to request by accident');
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

test('YouTube flow options: only youtube.readonly, incremental params, redirect passes through', () => {
  const opts = buildGoogleSignInOptions({ scopes: YOUTUBE_SCOPES, redirectTo: 'https://olympusverse.com/music' });
  assert.equal(opts.redirectTo, 'https://olympusverse.com/music');
  assert.equal(opts.scopes, 'https://www.googleapis.com/auth/youtube.readonly');
  assert.ok(!opts.scopes.includes('drive.file'), 'YouTube request never contains drive.file');
  assert.equal(opts.queryParams.include_granted_scopes, 'true');
  assert.equal(opts.queryParams.prompt, 'consent');
});

test('Drive flow options: only drive.file, incremental params, redirect passes through', () => {
  const opts = buildGoogleSignInOptions({ scopes: DRIVE_SCOPES, redirectTo: 'https://olympusverse.com/music' });
  assert.equal(opts.redirectTo, 'https://olympusverse.com/music');
  assert.equal(opts.scopes, 'https://www.googleapis.com/auth/drive.file');
  assert.ok(!opts.scopes.includes('youtube.readonly'), 'Drive request never contains youtube.readonly');
  assert.equal(opts.queryParams.include_granted_scopes, 'true');
  assert.equal(opts.queryParams.prompt, 'consent');
});

test('the incremental params are the documented pair', () => {
  assert.deepEqual({ ...GOOGLE_INCREMENTAL_QUERY_PARAMS }, {
    include_granted_scopes: 'true',
    prompt: 'consent',
  });
});

test('each built options object gets its own queryParams copy', () => {
  const a = buildGoogleSignInOptions({ scopes: YOUTUBE_SCOPES, redirectTo: 'https://x/' });
  a.queryParams.prompt = 'none';
  const b = buildGoogleSignInOptions({ scopes: DRIVE_SCOPES, redirectTo: 'https://x/' });
  assert.equal(b.queryParams.prompt, 'consent', 'mutating one call never leaks into the next');
});

test('page.jsx: the combined connectGoogle is gone; each row calls its own flow', () => {
  assert.ok(!pageSrc.includes('async function connectGoogle()'), 'no combined sign-in function');
  assert.ok(!pageSrc.includes('GOOGLE_SCOPES'), 'no combined scope string referenced');
  assert.ok(pageSrc.includes("if (key === 'ytmusic') return connectYouTube();"), 'YouTube Music row -> connectYouTube');
  assert.ok(pageSrc.includes("if (key === 'drive') return connectDrive();"), 'Drive row -> connectDrive');
});

test('page.jsx: the Drive row note tells the user to use the same Google account', () => {
  assert.ok(pageSrc.includes('same account as YouTube Music'), 'same-account hint present');
});
