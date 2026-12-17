// tests/ad-spaces-pin.test.mjs — Ad Spaces lockout fix + PIN lock
// (Merlin, Dec 16 2026). Headless: owner gate both accounts, PIN
// token issue/verify, route/page wiring, public-vs-private doors,
// wraps registry. The real PIN never appears here — wrong-PIN and
// dummy-secret paths only.

import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { OWNER_EMAIL, OWNER_EMAILS, isOwnerEmail } from '../lib/owner.js';
import {
  checkAdPin, issueAdPinToken, verifyAdPinToken, AD_PIN_TTL_MS,
} from '../lib/billboards/pin.js';
import { AD_SPACES_WRAPS, adSpacesWrap, adSpacesWrapStyle } from '../lib/billboards/wraps.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
let passed = 0;
function t(name, fn) {
  try { fn(); passed += 1; } catch (e) { console.error(`FAIL ${name}: ${e.message}`); process.exitCode = 1; }
}

// --- root cause: the gate knew only one of Merlin's accounts ---
t('primary owner email unchanged', () => assert.equal(OWNER_EMAIL, 'olympiannexus@gmail.com'));
t('both of Merlin\'s accounts are owners', () => {
  assert.equal(isOwnerEmail('olympiannexus@gmail.com'), true);
  assert.equal(isOwnerEmail('highland88999@gmail.com'), true);
  assert.equal(isOwnerEmail('  Highland88999@Gmail.com '), true);
  assert.ok(OWNER_EMAILS.includes('highland88999@gmail.com'));
});
t('everyone else is not the owner', () => {
  assert.equal(isOwnerEmail('someone@else.com'), false);
  assert.equal(isOwnerEmail(''), false);
  assert.equal(isOwnerEmail(null), false);
  assert.equal(isOwnerEmail(undefined), false);
});

// --- PIN check reuses the ARES/Molly hash; wrong PINs fail ---
t('wrong / empty / non-string PINs fail', () => {
  assert.equal(checkAdPin('definitely-not-the-pin'), false);
  assert.equal(checkAdPin(''), false);
  assert.equal(checkAdPin(null), false);
  assert.equal(checkAdPin(1234), false);
});
t('one PIN hash home: molly gate exports it, ad pin reuses it', () => {
  assert.ok(src('../lib/molly/gate.js').includes('export const MOLLY_GATE_HASH'));
  assert.ok(src('../lib/billboards/pin.js').includes("from '../molly/gate.js'"));
  assert.ok(!src('../app/api/molly/gate/route.js').includes('731c883e'));
});

// --- signed PIN token: issue, verify, expiry, tamper, binding ---
const env = { SUPABASE_SERVICE_ROLE_KEY: 'dummy-service-key-for-tests' };
t('token issues and verifies for its owner', () => {
  const issued = issueAdPinToken('highland88999@gmail.com', { now: 1000, env });
  assert.ok(issued.token.includes('.'));
  assert.equal(issued.expiresAt, 1000 + AD_PIN_TTL_MS);
  assert.equal(verifyAdPinToken(issued.token, 'highland88999@gmail.com', { now: 2000, env }), true);
});
t('token is bound to the account it was issued to', () => {
  const issued = issueAdPinToken('highland88999@gmail.com', { now: 1000, env });
  assert.equal(verifyAdPinToken(issued.token, 'olympiannexus@gmail.com', { now: 2000, env }), false);
});
t('expired, tampered and garbage tokens fail', () => {
  const issued = issueAdPinToken('olympiannexus@gmail.com', { now: 1000, env });
  assert.equal(verifyAdPinToken(issued.token, 'olympiannexus@gmail.com', { now: 1000 + AD_PIN_TTL_MS + 1, env }), false);
  assert.equal(verifyAdPinToken(`${issued.token}x`, 'olympiannexus@gmail.com', { now: 2000, env }), false);
  assert.equal(verifyAdPinToken('garbage', 'olympiannexus@gmail.com', { now: 2000, env }), false);
  assert.equal(verifyAdPinToken('', 'olympiannexus@gmail.com', { now: 2000, env }), false);
  assert.equal(verifyAdPinToken(null, 'olympiannexus@gmail.com', { now: 2000, env }), false);
});
t('no signing secret fails closed both ways', () => {
  assert.equal(issueAdPinToken('olympiannexus@gmail.com', { env: {} }), null);
  const issued = issueAdPinToken('olympiannexus@gmail.com', { now: 1000, env });
  assert.equal(verifyAdPinToken(issued.token, 'olympiannexus@gmail.com', { now: 2000, env: {} }), false);
});

// --- server wiring: PIN verified on the routes, not just the page ---
t('pin route: owner session + PIN check + slow wrong answer', () => {
  const r = src('../app/api/billboards/pin/route.js');
  assert.ok(r.includes('isOwnerEmail'));
  assert.ok(r.includes('checkAdPin'));
  assert.ok(r.includes('issueAdPinToken'));
  assert.ok(r.includes('sleep(1500)'));
  assert.ok(r.includes('export const dynamic'));
  assert.ok(!/export const (?!dynamic)/.test(r), 'route exports only handlers + dynamic');
});
t('queue writes and owner view require the PIN token', () => {
  const r = src('../app/api/billboards/queue/route.js');
  assert.ok(r.includes('verifyAdPinToken'));
  assert.ok(r.includes('pin_required'));
  assert.ok(r.includes('pinRequired'));
});
t('upload-url requires the PIN token', () => {
  const r = src('../app/api/billboards/upload-url/route.js');
  assert.ok(r.includes('verifyAdPinToken'));
  assert.ok(r.includes('pin_required'));
});
t('manager page: PIN gate, token header, public door linked', () => {
  const p = src('../app/ad-spaces/page.jsx');
  assert.ok(p.includes("gate === 'pin'"));
  assert.ok(p.includes('/api/billboards/pin'));
  assert.ok(p.includes('x-ad-pin-token'));
  assert.ok(p.includes('href="/request-billboard"'));
  assert.ok(p.includes('adSpacesWrapStyle'));
});

// --- public door exists and is linked; private suite is not ---
t('public /request-billboard is seated in menus + satellite registry', () => {
  assert.ok(src('../lib/god-menus.js').includes("'request-billboard'"));
  assert.ok(src('../lib/i18n/satellites.ts').includes('route: "/request-billboard"'));
});
t('private /ad-spaces is in no public menu or satellite registry', () => {
  assert.ok(!src('../lib/god-menus.js').includes('ad-spaces'));
  assert.ok(!src('../lib/i18n/satellites.ts').includes('ad-spaces'));
});
t('public page states the distinction and does not link the suite', () => {
  const p = src('../app/request-billboard/page.jsx');
  assert.ok(p.includes('public door'));
  assert.ok(!p.includes('href="/ad-spaces"'));
  assert.ok(p.includes('adSpacesWrapStyle'));
});

// --- wraps registry ---
t('wraps: 10 unique rows, bundle paths, style helper falls back', () => {
  assert.equal(AD_SPACES_WRAPS.length, 10);
  assert.equal(new Set(AD_SPACES_WRAPS.map((w) => w.id)).size, 10);
  for (const w of AD_SPACES_WRAPS) {
    assert.equal(w.path, `/textures/ad-spaces/${w.file}`);
    assert.ok(!/magenta/i.test(w.note.replace('no magenta', '')), w.id);
  }
  assert.ok(adSpacesWrap('ad-spaces-backdrop'));
  assert.equal(adSpacesWrap('nope'), null);
  assert.ok(adSpacesWrapStyle('ad-spaces-panel').backgroundImage.includes('/textures/ad-spaces/ad-spaces-panel.jpg'));
  assert.deepEqual(adSpacesWrapStyle('nope'), {});
});

console.log(`ad-spaces-pin: ${passed} passed${process.exitCode ? ' (with failures)' : ''}`);
