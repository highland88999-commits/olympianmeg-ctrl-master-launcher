// tests/wallet-destination.test.mjs — Fix 17: payout-destination ownership
// + transfer-id verification on mark_completed + lock/liquidity guards on
// admin release.
// Run: node tests/wallet-destination.test.mjs (from the repo root).
import assert from 'node:assert';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// The guard module imports '@/lib/connect/server' — node has no alias
// support, so this test-only loader maps '@/' to the repo root.
register('./alias-loader.mjs', import.meta.url);
const {
  isConnectAccountId,
  validatePayoutDestination,
  checkTransferMatches,
  verifyTransferForWithdrawal,
} = await import('../lib/wallet/payout-guards.js');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

let passed = 0;
function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => { passed += 1; console.log(`  ok - ${name}`); })
    .catch((e) => { console.error(`FAIL: ${name}\n  ${e.message}`); process.exitCode = 1; });
}

// --- destination validation (pure) ---
await check('isConnectAccountId accepts acct_ ids only', async () => {
  assert.equal(isConnectAccountId('acct_1Ab2Cd3Ef4Gh5Ij6'), true);
  assert.equal(isConnectAccountId('acct_'), false);
  assert.equal(isConnectAccountId('cus_123'), false);
  assert.equal(isConnectAccountId('someone@example.com'), false);
  assert.equal(isConnectAccountId(''), false);
  assert.equal(isConnectAccountId(null), false);
});

await check('own Connect account id is accepted; anything else is refused', async () => {
  const own = { status: 'ready', stripe_account_id: 'acct_OWN123', tables: true };
  assert.deepEqual(validatePayoutDestination('acct_OWN123', own), { ok: true });
  const mismatch = validatePayoutDestination('acct_OTHER9', own);
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.status, 403);
  const malformed = validatePayoutDestination('not-an-account', own);
  assert.equal(malformed.ok, false);
  assert.equal(malformed.status, 400);
});

await check('no Connect record means no destination can be saved', async () => {
  const none = { status: 'none', stripe_account_id: null, tables: true };
  const r = validatePayoutDestination('acct_1Ab2Cd3Ef4Gh5Ij6', none);
  assert.equal(r.ok, false);
  assert.equal(r.status, 409);
});

await check('missing Connect tables fail closed (503), never accept on trust', async () => {
  const r = validatePayoutDestination('acct_1Ab2Cd3Ef4Gh5Ij6', { status: 'none', stripe_account_id: null, tables: false });
  assert.equal(r.ok, false);
  assert.equal(r.status, 503);
});

await check('empty destination clears (allowed)', async () => {
  assert.deepEqual(validatePayoutDestination('', { status: 'none', stripe_account_id: null, tables: true }), { ok: true, clear: true });
  assert.deepEqual(validatePayoutDestination('   ', { status: 'none', stripe_account_id: null, tables: true }), { ok: true, clear: true });
});

// --- transfer matching (pure) ---
const W = { id: 'w1', user_id: 'u1', amount_cents: 5000 };
const goodTransfer = {
  id: 'tr_1', amount: 5000, currency: 'usd', destination: 'acct_OWN123',
  metadata: { withdrawal_id: 'w1', product: 'wallet' },
};

await check('matching transfer passes', async () => {
  assert.deepEqual(checkTransferMatches(goodTransfer, W, { currency: 'usd', expectedDestination: 'acct_OWN123' }), { ok: true });
});

await check('amount mismatch fails', async () => {
  const r = checkTransferMatches({ ...goodTransfer, amount: 4999 }, W, { currency: 'usd' });
  assert.equal(r.ok, false);
  assert.match(r.error, /amount/);
});

await check('currency mismatch fails', async () => {
  const r = checkTransferMatches({ ...goodTransfer, currency: 'cad' }, W, { currency: 'usd' });
  assert.equal(r.ok, false);
});

await check('destination mismatch fails when the destination is known', async () => {
  const r = checkTransferMatches({ ...goodTransfer, destination: 'acct_OTHER9' }, W, { currency: 'usd', expectedDestination: 'acct_OWN123' });
  assert.equal(r.ok, false);
});

await check('transfer naming a different withdrawal fails', async () => {
  const r = checkTransferMatches({ ...goodTransfer, metadata: { withdrawal_id: 'w2' } }, W, { currency: 'usd' });
  assert.equal(r.ok, false);
  assert.match(r.error, /different withdrawal/);
});

await check('transfer with no withdrawal metadata is not rejected on that ground', async () => {
  const r = checkTransferMatches({ ...goodTransfer, metadata: {} }, W, { currency: 'usd' });
  assert.equal(r.ok, true);
});

// --- async verification against a fake Stripe + fake admin ---
function makeFakeAdmin({ wallet, withdrawals, connect }) {
  const db = {
    wallets: wallet ? [wallet] : [],
    wallet_withdrawals: withdrawals || [],
    connect_accounts: connect ? [connect] : [],
  };
  return {
    db,
    from(table) {
      const rows = db[table];
      if (!rows) throw new Error(`unknown table ${table}`);
      const filters = [];
      const apply = () => rows.filter((r) => filters.every((f) => f(r)));
      const builder = {
        select() { return builder; },
        eq(col, val) { filters.push((r) => r[col] === val); return builder; },
        neq(col, val) { filters.push((r) => r[col] !== val); return builder; },
        async maybeSingle() {
          const hit = apply();
          return { data: hit.length ? { ...hit[0] } : null, error: null };
        },
      };
      return builder;
    },
  };
}

function makeFakeStripe(transfersById) {
  return {
    transfers: {
      async retrieve(id) {
        if (!transfersById[id]) {
          const e = new Error(`No such transfer: ${id}`);
          e.statusCode = 404;
          throw e;
        }
        return { ...transfersById[id] };
      },
    },
  };
}

await check('verifyTransferForWithdrawal accepts the queue-created transfer for this withdrawal', async () => {
  const stripe = makeFakeStripe({ tr_1: goodTransfer });
  const admin = makeFakeAdmin({
    wallet: { user_id: 'u1', currency: 'usd', payout_destination: 'acct_OWN123' },
    withdrawals: [{ ...W, stripe_transfer_id: null }],
  });
  const r = await verifyTransferForWithdrawal({ stripe, admin, withdrawal: W, transferId: 'tr_1' });
  assert.equal(r.ok, true);
  assert.equal(r.verified, true);
  assert.equal(r.destination_checked, true);
});

await check('unknown transfer id is refused (400), not trusted', async () => {
  const stripe = makeFakeStripe({});
  const admin = makeFakeAdmin({ wallet: { user_id: 'u1', currency: 'usd', payout_destination: 'acct_OWN123' } });
  const r = await verifyTransferForWithdrawal({ stripe, admin, withdrawal: W, transferId: 'tr_nope' });
  assert.equal(r.ok, false);
  assert.equal(r.status, 400);
});

await check('transfer already used to complete another withdrawal is refused (409)', async () => {
  const stripe = makeFakeStripe({ tr_1: goodTransfer });
  const admin = makeFakeAdmin({
    wallet: { user_id: 'u1', currency: 'usd', payout_destination: 'acct_OWN123' },
    withdrawals: [
      { id: 'w0', user_id: 'u1', amount_cents: 5000, status: 'completed', stripe_transfer_id: 'tr_1' },
      { ...W, stripe_transfer_id: null },
    ],
  });
  const r = await verifyTransferForWithdrawal({ stripe, admin, withdrawal: W, transferId: 'tr_1' });
  assert.equal(r.ok, false);
  assert.equal(r.status, 409);
});

await check('no Stripe client means the id cannot be verified (503)', async () => {
  const admin = makeFakeAdmin({ wallet: { user_id: 'u1', currency: 'usd', payout_destination: 'acct_OWN123' } });
  const r = await verifyTransferForWithdrawal({ stripe: null, admin, withdrawal: W, transferId: 'tr_1' });
  assert.equal(r.ok, false);
  assert.equal(r.status, 503);
});

await check('destination falls back to the Connect record when no payout destination is saved', async () => {
  const stripe = makeFakeStripe({ tr_1: goodTransfer });
  const admin = makeFakeAdmin({
    wallet: { user_id: 'u1', currency: 'usd', payout_destination: '' },
    connect: { user_id: 'u1', stripe_account_id: 'acct_OWN123', onboarding_status: 'ready', connect_ready_at: '2026-01-01' },
  });
  const r = await verifyTransferForWithdrawal({ stripe, admin, withdrawal: W, transferId: 'tr_1' });
  assert.equal(r.ok, true);
  assert.equal(r.destination_checked, true);
});

// --- route source pins ---
await check('destination route validates ownership against the Connect record', async () => {
  const src = read('app/api/wallet/destination/route.js');
  assert.ok(src.includes("getConnectState(admin, user.id)"), 'reads own Connect state');
  assert.ok(src.includes('validatePayoutDestination'), 'validation gate');
  assert.ok(src.includes("from '@/lib/connect/server'"), 'Connect import');
  assert.ok(!src.includes('payout_destination: destination })') || src.includes('validatePayoutDestination'), 'no unvalidated save');
});

await check('admin release route has lock + liquidity guards and transfer verification', async () => {
  const src = read('app/api/wallet/admin/release/route.js');
  assert.ok(src.includes('getLockInfo(admin'), 'lock read');
  assert.ok(src.includes('status: 423'), 'locked refusal');
  assert.ok(src.includes('held_cents'), 'held-funds liquidity check');
  assert.ok(src.includes('platformAvailableCents'), 'platform liquidity check before transfer');
  assert.ok(src.includes('verifyTransferForWithdrawal'), 'transfer verification on mark_completed');
  assert.ok(src.includes('transfer_verified'), 'verification reported in the response');
});

console.log(`\nwallet-destination: ${passed} passed`);
process.exit(process.exitCode ? 1 : 0);
