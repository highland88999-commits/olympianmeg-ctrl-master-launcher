import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-secret';
const { isOwnerEmail } = await import('../lib/owner.js');
const { isWalletOwner } = await import('../lib/wallet/server.js').catch(() => ({ isWalletOwner: null }));
const { isConnectOwner } = await import('../lib/connect.js');
const pin = await import('../lib/owner-pin.js');
const ad = await import('../lib/billboards/pin.js');
test('both accounts pass every owner gate', () => {
  for (const email of ['olympiannexus@gmail.com', 'highland88999@gmail.com', ' Highland88999@Gmail.com ']) {
    assert.equal(isOwnerEmail(email), true, email);
    assert.equal(isConnectOwner({ email }), true, email);
    if (isWalletOwner) assert.equal(isWalletOwner({ email }), true, email);
  }
  assert.equal(isOwnerEmail('someone@example.com'), false);
  assert.equal(isConnectOwner({ email: 'someone@example.com' }), false);
});
test('pin token bound to email, ad compat', () => {
  const issued = pin.issueOwnerPinToken('highland88999@gmail.com');
  assert.ok(issued.token);
  assert.equal(pin.verifyOwnerPinToken(issued.token, 'highland88999@gmail.com'), true);
  assert.equal(pin.verifyOwnerPinToken(issued.token, 'olympiannexus@gmail.com'), false);
  assert.equal(ad.verifyAdPinToken(issued.token, 'highland88999@gmail.com'), true);
  assert.equal(pin.verifyOwnerPinToken('junk', 'highland88999@gmail.com'), false);
});
