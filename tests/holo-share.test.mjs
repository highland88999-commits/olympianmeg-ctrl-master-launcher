import test from 'node:test';
import assert from 'node:assert/strict';
import { referralLink, referralRowState, parsePastedCode, authorMarker, REFERRAL_NOTE } from '../lib/social/holo-share.js';

const ME = '11111111-1111-4111-8111-111111111111';
const PEER = '22222222-2222-4222-8222-222222222222';

test('referral link is the existing ?ref= capture shape', () => {
  assert.equal(referralLink('https://olympusverse.com/', 'AFFABC123'), 'https://olympusverse.com/?ref=AFFABC123');
  assert.equal(referralLink('https://olympusverse.com', ''), null);
  assert.match(REFERRAL_NOTE, /credited to you/);
  assert.doesNotMatch(REFERRAL_NOTE, /\$|paid|earn \d/);
});

test('referral row states are honest', () => {
  assert.equal(referralRowState({ signedIn: false }), 'signed-out');
  assert.equal(referralRowState({ signedIn: true, loading: true }), 'loading');
  assert.equal(referralRowState({ signedIn: true, error: 'x' }), 'error');
  assert.equal(referralRowState({ signedIn: true, code: null }), 'no-code');
  assert.equal(referralRowState({ signedIn: true, code: 'AFF1' }), 'ready');
});

test('pasted code: bare, link-carried, referral link refused plainly', () => {
  assert.deepEqual(parsePastedCode(` ${PEER} `), { ok: true, id: PEER });
  assert.deepEqual(parsePastedCode(`https://olympusverse.com/?code=${PEER}`), { ok: true, id: PEER });
  const ref = parsePastedCode('https://olympusverse.com/?ref=AFFABC123');
  assert.equal(ref.ok, false); assert.match(ref.reason, /referral link/);
  assert.equal(parsePastedCode('hello').ok, false);
  assert.equal(parsePastedCode('').ok, false);
});

test('chat author marker follows plus/check law', () => {
  const base = { meId: ME, authorId: PEER };
  assert.equal(authorMarker(base), 'plus');
  assert.equal(authorMarker({ ...base, friendIds: new Set([PEER]) }), 'check');
  assert.equal(authorMarker({ ...base, sentIds: [PEER] }), 'pending');
  assert.equal(authorMarker({ ...base, incomingIds: [PEER] }), 'plus');
  assert.equal(authorMarker({ ...base, blockedIds: [PEER] }), 'none');
  assert.equal(authorMarker({ meId: ME, authorId: ME }), 'none');
  assert.equal(authorMarker({ meId: ME, authorId: 'guest-1' }), 'none');
});
