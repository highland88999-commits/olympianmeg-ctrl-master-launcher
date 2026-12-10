// tests/webhook-wallet.test.mjs — Fix 3: wallet webhook (paid-only gate,
// async_payment_succeeded, missing-table 500, refund reversal, atomic
// credit) + load route (stable idempotency key, session_id recovery).
// Run: node tests/webhook-wallet.test.mjs (from the repo root).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { creditCadBalanceAtomic, reverseWalletLoad } from '../lib/wallet/wallet-credit.js';
import { loadIdempotencyKey, findReusableOpenSession, sanitizeClientKey, loadTimeBucket } from '../lib/wallet/load.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

let passed = 0;
function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => { passed += 1; console.log(`  ok - ${name}`); })
    .catch((e) => { console.error(`FAIL: ${name}\n  ${e.message}`); process.exitCode = 1; });
}

// ---------------------------------------------------------------------------
// In-memory fake of the supabase-js surface wallet-credit.js uses.
// Enforces the UNIQUE constraints the real DB has (reference, user_id),
// defaults balance_cents to 0 like the real schema, and applies updates
// only to rows matching ALL eq filters — so an optimistic-concurrency
// guard that misses returns zero rows, exactly like the real
// conditional update.
// ---------------------------------------------------------------------------
let seq = 0;
function makeFakeAdmin() {
  const db = { wallet_credit_balances: [], wallet_credit_transactions: [] };
  const api = {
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
        like(col, pattern) {
          const prefix = String(pattern).endsWith('%') ? String(pattern).slice(0, -1) : String(pattern);
          filters.push((r) => String(r[col] || '').startsWith(prefix));
          return builder;
        },
        order() { return builder; },
        limit() { return builder; },
        async maybeSingle() {
          const hit = apply();
          return { data: hit.length ? { ...hit[0] } : null, error: null };
        },
        async single() {
          const hit = apply();
          if (!hit.length) return { data: null, error: { code: 'PGRST116', message: 'none' } };
          return { data: { ...hit[0] }, error: null };
        },
        // Awaiting a select builder directly (supabase-js thenable).
        then(resolve, reject) {
          return Promise.resolve({ data: apply().map((r) => ({ ...r })), error: null }).then(resolve, reject);
        },
        insert(row) {
          if (table === 'wallet_credit_balances' && rows.some((r) => r.user_id === row.user_id)) {
            return { select: () => ({ single: async () => ({ data: null, error: { code: '23505', message: 'duplicate user_id' } }) }) };
          }
          if (table === 'wallet_credit_transactions' && row.reference && rows.some((r) => r.reference === row.reference)) {
            return { select: () => ({ single: async () => ({ data: null, error: { code: '23505', message: 'duplicate reference' } }) }) };
          }
          const inserted = {
            id: `fake-${++seq}`,
            created_at: new Date().toISOString(),
            ...(table === 'wallet_credit_balances' ? { balance_cents: 0 } : {}),
            ...row,
          };
          rows.push(inserted);
          return { select: () => ({ single: async () => ({ data: { ...inserted }, error: null }) }) };
        },
        update(patch) {
          const uFilters = [];
          const u = {
            eq(col, val) { uFilters.push((r) => r[col] === val); return u; },
            async select() {
              const hit = rows.filter((r) => uFilters.every((f) => f(r)));
              for (const r of hit) Object.assign(r, patch);
              return { data: hit.map((r) => ({ ...r })), error: null };
            },
          };
          return u;
        },
      };
      return builder;
    },
  };
  return api;
}

const balanceOf = (admin, userId) => {
  const row = admin.db.wallet_credit_balances.find((r) => r.user_id === userId);
  return row ? row.balance_cents : null;
};

// --- atomic credit: happy path + sequential duplicate ---
await check('credit lands once with the full gross, fee recorded never subtracted', async () => {
  const admin = makeFakeAdmin();
  const r = await creditCadBalanceAtomic(admin, 'u1', {
    amountCents: 2500, grossCents: 2500, stripeFeeCents: 102,
    reference: 'wallet-load:cs_1', reason: 'Wallet load (Stripe)',
  });
  assert.equal(r.duplicate, false);
  assert.equal(balanceOf(admin, 'u1'), 2500);
  assert.equal(r.transaction.kind, 'load');
  assert.equal(r.transaction.amount_cents, 2500);
  assert.equal(r.transaction.stripe_fee_cents, 102);
  assert.equal(r.transaction.balance_after_cents, 2500);
});

await check('sequential redelivery is a duplicate and moves no money', async () => {
  const admin = makeFakeAdmin();
  await creditCadBalanceAtomic(admin, 'u1', { amountCents: 2500, reference: 'wallet-load:cs_1' });
  const r = await creditCadBalanceAtomic(admin, 'u1', { amountCents: 2500, reference: 'wallet-load:cs_1' });
  assert.equal(r.duplicate, true);
  assert.equal(balanceOf(admin, 'u1'), 2500);
  assert.equal(admin.db.wallet_credit_transactions.length, 1);
});

// --- atomic credit: CONCURRENT duplicate deliveries (the R3 race) ---
await check('concurrent duplicate deliveries credit exactly once (no double, no erase)', async () => {
  const admin = makeFakeAdmin();
  const [a, b] = await Promise.all([
    creditCadBalanceAtomic(admin, 'u1', { amountCents: 2500, reference: 'wallet-load:cs_race' }),
    creditCadBalanceAtomic(admin, 'u1', { amountCents: 2500, reference: 'wallet-load:cs_race' }),
  ]);
  assert.equal([a.duplicate, b.duplicate].filter(Boolean).length, 1, 'exactly one delivery is a duplicate');
  assert.equal(balanceOf(admin, 'u1'), 2500, 'balance is one load, not zero (old rollback bug) and not double');
  assert.equal(admin.db.wallet_credit_transactions.filter((r) => r.reference === 'wallet-load:cs_race').length, 1);
});

await check('concurrent DIFFERENT loads both land (no false duplicate)', async () => {
  const admin = makeFakeAdmin();
  await Promise.all([
    creditCadBalanceAtomic(admin, 'u1', { amountCents: 1000, reference: 'wallet-load:cs_a' }),
    creditCadBalanceAtomic(admin, 'u1', { amountCents: 2000, reference: 'wallet-load:cs_b' }),
  ]);
  assert.equal(balanceOf(admin, 'u1'), 3000);
  assert.equal(admin.db.wallet_credit_transactions.length, 2);
});

// --- refund reversal ---
async function credited(admin, userId, amount, sessionId) {
  await creditCadBalanceAtomic(admin, userId, { amountCents: amount, reference: `wallet-load:${sessionId}` });
}

await check('full refund reverses the whole load', async () => {
  const admin = makeFakeAdmin();
  await credited(admin, 'u1', 5000, 'cs_9');
  const r = await reverseWalletLoad(admin, {
    userId: 'u1', sessionId: 'cs_9', chargeId: 'ch_1', eventId: 'evt_r1', refundedCents: 5000,
  });
  assert.equal(r.handled, true);
  assert.equal(r.reversed, 5000);
  assert.equal(r.shortfall, 0);
  assert.equal(balanceOf(admin, 'u1'), 0);
});

await check('partial refunds reverse only the growing delta, never twice', async () => {
  const admin = makeFakeAdmin();
  await credited(admin, 'u1', 5000, 'cs_9');
  const r1 = await reverseWalletLoad(admin, {
    userId: 'u1', sessionId: 'cs_9', chargeId: 'ch_1', eventId: 'evt_r1', refundedCents: 2000,
  });
  assert.equal(r1.reversed, 2000);
  assert.equal(balanceOf(admin, 'u1'), 3000);
  // Second event: cumulative amount_refunded grew to 5000 — reverse the remaining 3000 only.
  const r2 = await reverseWalletLoad(admin, {
    userId: 'u1', sessionId: 'cs_9', chargeId: 'ch_1', eventId: 'evt_r2', refundedCents: 5000,
  });
  assert.equal(r2.reversed, 3000);
  assert.equal(balanceOf(admin, 'u1'), 0);
  // Same event redelivered: nothing more to reverse.
  const r3 = await reverseWalletLoad(admin, {
    userId: 'u1', sessionId: 'cs_9', chargeId: 'ch_1', eventId: 'evt_r2', refundedCents: 5000,
  });
  assert.equal(r3.duplicate, true);
  assert.equal(r3.reversed, 0);
  assert.equal(balanceOf(admin, 'u1'), 0);
});

await check('already-spent credit reverses only what is held and flags the shortfall', async () => {
  const admin = makeFakeAdmin();
  await credited(admin, 'u1', 5000, 'cs_9');
  admin.db.wallet_credit_balances.find((r) => r.user_id === 'u1').balance_cents = 1500; // spent 3500
  const r = await reverseWalletLoad(admin, {
    userId: 'u1', sessionId: 'cs_9', chargeId: 'ch_1', eventId: 'evt_r1', refundedCents: 5000,
  });
  assert.equal(r.reversed, 1500);
  assert.equal(r.shortfall, 3500);
  assert.equal(r.flagged, true);
  assert.equal(balanceOf(admin, 'u1'), 0);
  assert.match(r.transaction.reason, /shortfall 3500/);
});

await check('refund of a charge that never credited a load is not handled', async () => {
  const admin = makeFakeAdmin();
  const r = await reverseWalletLoad(admin, {
    userId: 'u1', sessionId: 'cs_nope', chargeId: 'ch_9', eventId: 'evt_r1', refundedCents: 1000,
  });
  assert.equal(r.handled, false);
  assert.equal(balanceOf(admin, 'u1'), null);
});

// --- load idempotency helpers ---
await check('client key wins; otherwise the key is stable inside a 5-minute bucket', async () => {
  assert.equal(loadIdempotencyKey({ userId: 'u1', amountCents: 2500, clientKey: 'abc-123_def' }), 'wallet_load:u1:abc-123_def');
  const now = new Date('2026-12-10T13:12:00Z');
  const k1 = loadIdempotencyKey({ userId: 'u1', amountCents: 2500, now });
  const k2 = loadIdempotencyKey({ userId: 'u1', amountCents: 2500, now: new Date('2026-12-10T13:14:59Z') });
  const k3 = loadIdempotencyKey({ userId: 'u1', amountCents: 2500, now: new Date('2026-12-10T13:15:00Z') });
  assert.equal(k1, k2, 'same bucket');
  assert.notEqual(k1, k3, 'next bucket differs');
  assert.equal(loadTimeBucket(now), '2026-12-10-13-10');
  assert.equal(sanitizeClientKey('  bad key! '), '');
  assert.equal(sanitizeClientKey('ok_key-1'), 'ok_key-1');
});

await check('findReusableOpenSession reuses only an open, recent, same-user same-amount session', async () => {
  const now = new Date('2026-12-10T13:12:00Z');
  const base = { client_reference_id: 'u1', metadata: { surface: 'wallet-load' }, amount_total: 2500, created: Math.floor(now.getTime() / 1000) - 60, url: 'https://checkout/session' };
  assert.equal(findReusableOpenSession([{ ...base, status: 'open' }], { userId: 'u1', amountCents: 2500, now })?.url, 'https://checkout/session');
  assert.equal(findReusableOpenSession([{ ...base, status: 'complete' }], { userId: 'u1', amountCents: 2500, now }), null, 'paid session never reused');
  assert.equal(findReusableOpenSession([{ ...base, status: 'open', amount_total: 1000 }], { userId: 'u1', amountCents: 2500, now }), null, 'different amount');
  assert.equal(findReusableOpenSession([{ ...base, status: 'open', client_reference_id: 'u2' }], { userId: 'u1', amountCents: 2500, now }), null, 'different user');
  assert.equal(findReusableOpenSession([{ ...base, status: 'open', metadata: { surface: 'store' } }], { userId: 'u1', amountCents: 2500, now }), null, 'different surface');
  assert.equal(findReusableOpenSession([{ ...base, status: 'open', created: Math.floor(now.getTime() / 1000) - 3600 }], { userId: 'u1', amountCents: 2500, now }), null, 'too old');
});

// --- route source pins ---
await check('webhook uses the shared paid-only gate (completed + async_payment_succeeded, paid only)', async () => {
  const src = read('app/api/wallet/webhook/route.js');
  assert.ok(src.includes("billableSessionOrNull(event)"), 'gate call');
  assert.ok(src.includes("from '@/lib/stripe-webhook'"), 'gate import');
  assert.ok(!src.includes("event.type !== 'checkout.session.completed'"), 'old completed-only check is gone');
  assert.ok(src.includes('amountCents: gross'), 'full gross credited, fee never subtracted');
});

await check('webhook handles charge.refunded + charge.dispute.created as reversals', async () => {
  const src = read('app/api/wallet/webhook/route.js');
  assert.ok(src.includes("event.type === 'charge.refunded'"), 'charge.refunded');
  assert.ok(src.includes("event.type === 'charge.dispute.created'"), 'charge.dispute.created');
  assert.ok(src.includes('reverseWalletLoad'), 'reversal helper');
  assert.ok(src.includes('creditCadBalanceAtomic'), 'atomic credit');
});

await check('webhook never 200s a failed fulfilment: missing tables answer 500', async () => {
  const src = read('app/api/wallet/webhook/route.js');
  assert.ok(src.includes("error: 'not_ready' }, { status: 500"), 'not_ready is 500');
  assert.ok(!src.includes("not_ready' }, { status: 200"), 'no 200 not_ready anywhere');
});

await check('load route: stable idempotency key, session_id on the success URL, limits unchanged', async () => {
  const src = read('app/api/wallet/load/route.js');
  assert.ok(src.includes('loadIdempotencyKey({'), 'stable key helper');
  assert.ok(!src.includes('_${Date.now()}'), 'no Date.now() in the idempotency key');
  assert.ok(src.includes('session_id={CHECKOUT_SESSION_ID}'), 'session id on success URL');
  assert.ok(src.includes('findReusableOpenSession'), 'open-session reuse');
  assert.ok(src.includes('LOAD_MIN_CENTS = 500'), 'min $5 unchanged');
  assert.ok(src.includes('LOAD_MAX_CENTS = 100000'), 'max $1,000 unchanged');
});

console.log(`\nwebhook-wallet: ${passed} passed`);
process.exit(process.exitCode ? 1 : 0);
