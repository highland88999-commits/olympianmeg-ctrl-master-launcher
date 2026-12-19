import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isAuthPortalItem, authPortalTitle, authPortalSubtitle,
  accountDisplayName, accountAvatarUrl, friendlyAuthError,
} from './auth-portal.js';
import { AUTH_PORTAL_WRAPS } from './wraps.js';
import { CONCOURSE_ACTION_ITEMS } from '../concourse-actions.js';
import { portalHasVideo } from '../portal-videos.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

// Card is first, flagged no-video, and truly has no portal video.
const item = CONCOURSE_ACTION_ITEMS[0];
ok(isAuthPortalItem(item), 'auth portal is first Concourse card');
ok(item.noVideo === true, 'noVideo flag');
ok(!portalHasVideo(item.key), 'no portal video wired for account');
ok(!isAuthPortalItem(CONCOURSE_ACTION_ITEMS[1]), 'hub is not auth portal');
ok(!isAuthPortalItem(null), 'null safe');

// Label follows session.
assert.equal(authPortalTitle(null), 'Sign In'); n++;
assert.equal(authPortalTitle('a@b.c'), 'Account'); n++;
ok(/sign out/i.test(authPortalSubtitle('a@b.c')), 'signed-in subtitle');
ok(/sign in/i.test(authPortalSubtitle(null)), 'signed-out subtitle');

// Identity display never invents.
assert.equal(accountDisplayName({ email: 'merlin@x.ca', user_metadata: { full_name: 'Merlin A' } }), 'Merlin A'); n++;
assert.equal(accountDisplayName({ email: 'merlin@x.ca', user_metadata: {} }), 'merlin'); n++;
assert.equal(accountDisplayName(null), ''); n++;
assert.equal(accountAvatarUrl({ user_metadata: { avatar_url: 'https://x/y.png' } }), 'https://x/y.png'); n++;
assert.equal(accountAvatarUrl({ user_metadata: { avatar_url: 'javascript:alert(1)' } }), null); n++;

// Friendly errors.
ok(/wrong email/i.test(friendlyAuthError('Invalid login credentials')), 'wrong creds');
ok(/already registered/i.test(friendlyAuthError('User already registered')), 'already');
ok(/6 characters/i.test(friendlyAuthError('Password should be at least 6 characters')), 'pw length');

// Tap path: panel opens directly, never suck-in. Static pins.
const portals = readFileSync(new URL('../../components/ConcoursePortals.jsx', import.meta.url), 'utf8');
ok(portals.includes('if (isAuthPortalItem(program))'), 'tap intercept exists');
ok(portals.indexOf('isAuthPortalItem(program)') < portals.indexOf('setSucking({ program, rect })'), 'intercept before suck-in');
ok(portals.includes('<AuthPortalPanel onClose='), 'panel rendered in concourse');
const grid = readFileSync(new URL('../../components/concourse/PortalFlatGrid.jsx', import.meta.url), 'utf8');
ok(grid.includes('data-auth-portal-face'), 'animated arch face');
ok(grid.includes('item.authPortal ?'), 'face branch');
const panel = readFileSync(new URL('../../components/concourse/AuthPortalPanel.jsx', import.meta.url), 'utf8');
ok(!panel.includes('<video'), 'panel has no video');
ok(panel.includes('signInWithPassword') && panel.includes('signInWithOAuth') && panel.includes('signOut()'), 'real auth wired');
ok(panel.includes("window.location.href = '/profile'"), 'unified profile link');
ok(panel.includes('Switch Account'), 'switch account');

// Wraps: 10, unique, planned paths.
assert.equal(AUTH_PORTAL_WRAPS.length, 10); n++;
assert.equal(new Set(AUTH_PORTAL_WRAPS.map((w) => w.id)).size, 10); n++;
ok(AUTH_PORTAL_WRAPS.every((w) => w.planned_path.startsWith('public/textures/concourse-auth-portal/')), 'planned paths');

console.log(`auth-portal tests ${n}/${n} pass`);
