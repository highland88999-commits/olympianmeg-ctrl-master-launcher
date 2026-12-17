import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-secret';
const { isOwnerEmail, maskEmail, maskedOwnerEmails } = await import('../lib/owner.js');
const pin = await import('../lib/owner-pin.js');
const { CONSOLE_WRAPS } = await import('../lib/console/wraps.js');
const route = readFileSync(new URL('../app/api/muse/console/route.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/console/page.jsx', import.meta.url), 'utf8');

test('console opens for both exact owner accounts, nobody else', () => {
  assert.equal(isOwnerEmail('olympiannexus@gmail.com'), true);
  assert.equal(isOwnerEmail('highland88999@gmail.com'), true);
  assert.equal(isOwnerEmail('someone@example.com'), false);
  assert.equal(isOwnerEmail(''), false);
});
test('masked emails distinguish the two accounts, never exact', () => {
  assert.equal(maskEmail('olympiannexus@gmail.com'), 'ol***@gmail.com');
  assert.equal(maskEmail('highland88999@gmail.com'), 'hi***@gmail.com');
  assert.equal(maskEmail('junk'), null);
  const req = maskedOwnerEmails();
  assert.deepEqual(req.slice(0, 2), ['ol***@gmail.com', 'hi***@gmail.com']);
  assert.ok(req.every((m) => m.includes('***')));
});
test('PIN token bound to the signed-in owner account', () => {
  for (const email of ['olympiannexus@gmail.com', 'highland88999@gmail.com']) {
    const issued = pin.issueOwnerPinToken(email);
    assert.equal(pin.verifyOwnerPinToken(issued.token, email), true);
  }
  const a = pin.issueOwnerPinToken('olympiannexus@gmail.com');
  assert.equal(pin.verifyOwnerPinToken(a.token, 'highland88999@gmail.com'), false);
});
test('console route enforces PIN server-side + masked gate info', () => {
  assert.match(route, /verifyOwnerPinToken\(ownerPinTokenFromRequest\(req\), merlin\.email\)/);
  assert.match(route, /code: 'pin_required'/);
  assert.match(route, /signed_in_masked/);
  assert.match(route, /required_masked/);
  // PIN check sits before any action handling
  assert.ok(route.indexOf('pin_required') < route.indexOf("action === 'list_threads'"));
});
test('sealed screen names signed-in vs required, exact emails not in page', () => {
  assert.match(page, /SIGNED IN AS/);
  assert.match(page, /OPENS FOR/);
  assert.match(page, /OwnerPinBar/);
  assert.match(page, /ownerPinHeaders\(\)/);
  assert.doesNotMatch(page, /olympiannexus@gmail\.com|highland88999@gmail\.com/);
});
test('wrap registry: 8 wraps, console texture paths', () => {
  assert.equal(CONSOLE_WRAPS.length, 8);
  assert.ok(CONSOLE_WRAPS.every((w) => w.path === `/textures/console/${w.id}.jpg`));
  assert.equal(new Set(CONSOLE_WRAPS.map((w) => w.id)).size, 8);
});
