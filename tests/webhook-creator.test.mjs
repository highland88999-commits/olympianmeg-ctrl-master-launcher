// tests/webhook-creator.test.mjs
// Headless tests for the creator webhook + buy route
// (app/api/creator/webhook/route.js, app/api/creator/buy/route.js):
// paid-only gate, async_payment_succeeded, apiGuard 503s, refund
// clawback, creator_sales loud-500 probe, and the buy route's
// idempotency key.
// Run: node tests/webhook-creator.test.mjs (from the repo root).
// No browser, no network — the real Stripe SDK verifies signatures
// locally (HMAC); Stripe API calls (sessions.list/create) are answered
// by a stubbed https.request (the SDK's own documented test seam);
// Supabase is a fake in-memory client.
//
// Note on redelivery: the wallet ledger's unique reference is what
// prevents a second payment — a redelivered webhook replays the credit
// call, gets { duplicate: true } from the ledger, and still answers
// 200. The sale row is unique on stripe_session_id (emulated here),
// so it stays single too.
import { createHmac } from 'node:crypto';
import { register } from 'node:module';
import https from 'node:https';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
register('./alias-loader.mjs', import.meta.url);

process.env.STRIPE_SECRET_KEY = 'sk_test_creator_do_not_use';
process.env.STRIPE_CREATOR_WEBHOOK_SECRET = 'whsec_test_creator_do_not_use';
delete process.env.STRIPE_WEBHOOK_SECRET;

const { __setServiceClientForTests, __resetServiceClientForTests } = await import('../lib/economy/supabase.js');
const { POST: webhookPOST } = await import('../app/api/creator/webhook/route.js');
const { POST: buyPOST } = await import('../app/api/creator/buy/route.js');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- Stripe API stub (answers api.stripe.com; everything else passes through) ---
function installStripeHttpStub(responder) {
  const origRequest = https.request;
  const calls = [];
  function fakeRequest(options, callback) {
    const opts = typeof options === 'string' ? new URL(options) : options;
    const host = opts.host || opts.hostname;
    if (host !== 'api.stripe.com') return origRequest.call(https, options, callback);
    const req = new EventEmitter();
    let body = '';
    req.setTimeout = () => req;
    req.write = (chunk) => { if (chunk) body += String(chunk); return true; };
    req.destroy = () => {};
    req.end = (chunk) => {
      if (chunk) body += String(chunk);
      const call = { method: opts.method || 'GET', path: opts.path || '', headers: opts.headers || {}, body };
      calls.push(call);
      const payload = responder(call);
      const res = new Readable({ read() {} });
      res.statusCode = payload.status || 200;
      res.headers = { 'content-type': 'application/json' };
      process.nextTick(() => {
        req.emit('response', res);
        res.push(JSON.stringify(payload.body));
        res.push(null);
      });
    };
    process.nextTick(() => req.emit('socket', { connecting: false }));
    return req;
  }
  https.request = fakeRequest;
  return { calls, restore: () => { https.request = origRequest; } };
}

// --- Minimal in-memory Supabase stand-in ---
function makeFakeAdmin(seed = {}) {
  const store = {
    wallets: [],
    wallet_transactions: [],
    creator_sales: [],
    creator_listings: [],
    aff_referrals: [],
    ...seed,
  };
  const calls = [];
  const failTables = {};
  let idSeq = 1;
  const match = (rows, filters) => rows.filter((r) =>
    filters.every(([kind, col, val]) => {
      if (kind === 'eq') return String(r[col]) === String(val);
      if (kind === 'like') return String(r[col] || '').startsWith(String(val).replace(/%$/, ''));
      return true;
    }));
  class Q {
    constructor(table) { this.table = table; this.filters = []; this.op = null; this.singleMode = null; this.limitN = null; }
    select() { return this; }
    eq(col, val) { this.filters.push(['eq', col, val]); return this; }
    like(col, pattern) { this.filters.push(['like', col, pattern]); return this; }
    limit(n) { this.limitN = n; return this; }
    insert(row) { this.op = { kind: 'insert', row }; return this; }
    update(patch) { this.op = { kind: 'update', patch }; return this; }
    single() { this.singleMode = 'single'; return this.run(); }
    maybeSingle() { this.singleMode = 'maybe'; return this.run(); }
    then(res, rej) { return this.run().then(res, rej); }
    async run() {
      const rows = store[this.table] || (store[this.table] = []);
      calls.push({ table: this.table, op: this.op?.kind || 'select', filters: [...this.filters], ...(this.op || {}) });
      if (failTables[this.table]) return { data: null, error: failTables[this.table] };
      if (this.op?.kind === 'insert') {
        // creator_sales is unique on stripe_session_id (the constraint
        // the webhook's duplicate handling assumes).
        if (this.table === 'creator_sales') {
          const dup = rows.find((r) => String(r.stripe_session_id) === String(this.op.row.stripe_session_id));
          if (dup) return { data: null, error: { message: 'duplicate key value violates unique constraint "creator_sales_stripe_session_id_key"', code: '23505' } };
        }
        const row = { id: `row-${idSeq++}`, ...this.op.row };
        rows.push(row);
        return { data: row, error: null };
      }
      if (this.op?.kind === 'update') {
        const matched = match(rows, this.filters);
        for (const r of matched) Object.assign(r, this.op.patch);
        return { data: matched, error: null };
      }
      let out = match(rows, this.filters);
      if (this.limitN != null) out = out.slice(0, this.limitN);
      if (this.singleMode === 'single') return out.length ? { data: out[0], error: null } : { data: null, error: { message: 'No rows' } };
      if (this.singleMode === 'maybe') return { data: out[0] || null, error: null };
      return { data: out, error: null };
    }
  }
  return {
    _store: store, _calls: calls, _failTables: failTables,
    from: (table) => new Q(table),
    rpc: async () => ({ data: null, error: new Error('no rpc in creator test') }),
    auth: { getUser: async () => ({ data: { user: null }, error: { message: 'no user' } }) },
  };
}

const WHSEC = process.env.STRIPE_CREATOR_WEBHOOK_SECRET;
function signPayload(payload) {
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', WHSEC).update(`${ts}.${payload}`).digest('hex');
  return `t=${ts},v1=${sig}`;
}
function webhookReq(payload) {
  return {
    text: async () => payload,
    headers: { get: (n) => (String(n).toLowerCase() === 'stripe-signature' ? signPayload(payload) : null) },
  };
}
async function readRes(res) {
  if (res && typeof res.json === 'function') return { status: res.status, body: await res.json().catch(() => null) };
  return { status: res?.status, body: res?.body };
}
const creatorSession = (id = 'cs_creator_1') => ({
  id, object: 'checkout.session', payment_status: 'paid', amount_total: 5000, currency: 'cad',
  metadata: {
    surface: 'creator', creator_sale: 'true', creator_listing_id: 'listing-1',
    creator_seller_user_id: 'seller-1', creator_price_cents: '5000',
    creator_item_type: 'world', creator_item_id: 'w1', creator_item_label: 'Test World',
    buyer_user_id: 'buyer-1',
  },
});
const eventJson = (type, object, id = 'evt_creator_1') =>
  JSON.stringify({ id, type, data: { object } });
const listingSeed = () => ({
  id: 'listing-1', creator_user_id: 'seller-1', item_type: 'world', item_id: 'w1',
  item_label: 'Test World', price_cents: 5000, currency: 'cad', status: 'active',
});
function walletSeed(balanceCents) {
  return { id: 'wallet-1', user_id: 'seller-1', balance_cents: balanceCents, held_cents: 0, currency: 'cad' };
}

// --- Paid sale: seller credited net of $1 platform fee, listing sold ---
{
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  __setServiceClientForTests(admin);
  const out = await readRes(await webhookPOST(webhookReq(eventJson('checkout.session.completed', creatorSession()))));
  t('paid sale -> 200 credited', out.status === 200 && out.body?.credited === true);
  t('net is gross - $1 platform fee (5000 -> 4900)', out.body?.net_cents === 4900);
  const credit = admin._store.wallet_transactions.find((r) => r.kind === 'credit');
  t('wallet credit row keyed on the session', credit?.reference === 'creator-sale:credit:cs_creator_1' && credit?.amount_cents === 4900);
  t('sale row recorded', admin._store.creator_sales.length === 1 && admin._store.creator_sales[0].stripe_session_id === 'cs_creator_1');
  t('buyer stamped on the sale row', admin._store.creator_sales[0].buyer_user_id === 'buyer-1');
  t('listing flipped to sold', admin._store.creator_listings[0].status === 'sold');
  __resetServiceClientForTests();
}

// --- Duplicate delivery: no second credit, no second sale row ---
{
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  __setServiceClientForTests(admin);
  const payload = eventJson('checkout.session.completed', creatorSession());
  const out1 = await readRes(await webhookPOST(webhookReq(payload)));
  const out2 = await readRes(await webhookPOST(webhookReq(payload)));
  t('redelivery -> 200', out1.status === 200 && out2.status === 200);
  t('still one credit row after redelivery', admin._store.wallet_transactions.filter((r) => r.kind === 'credit').length === 1);
  t('still one sale row after redelivery', admin._store.creator_sales.length === 1);
  t('wallet credited once (4900c, not 9800c)', admin._store.wallets[0]?.balance_cents === 4900);
  __resetServiceClientForTests();
}

// --- async_payment_succeeded + paid fulfils; unpaid acks without credit ---
{
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  __setServiceClientForTests(admin);
  const out = await readRes(await webhookPOST(webhookReq(eventJson('checkout.session.async_payment_succeeded', creatorSession('cs_creator_2'), 'evt_creator_2'))));
  t('async_payment_succeeded + paid -> credited', out.status === 200 && out.body?.credited === true);
  const unpaid = { ...creatorSession('cs_creator_3'), payment_status: 'unpaid' };
  const out2 = await readRes(await webhookPOST(webhookReq(eventJson('checkout.session.completed', unpaid, 'evt_creator_3'))));
  t('completed + unpaid -> 200 pending_payment', out2.status === 200 && out2.body?.pending_payment === true);
  t('unpaid session credited nothing', admin._store.wallet_transactions.filter((r) => r.kind === 'credit').length === 1);
  __resetServiceClientForTests();
}

// --- Non-creator session: acked, ignored ---
{
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  __setServiceClientForTests(admin);
  const foreign = { ...creatorSession('cs_creator_4'), metadata: { surface: 'store' } };
  const out = await readRes(await webhookPOST(webhookReq(eventJson('checkout.session.completed', foreign, 'evt_creator_4'))));
  t('non-creator session -> 200 ignored', out.status === 200 && out.body?.ignored === 'not-a-creator-sale');
  t('non-creator session credited nothing', admin._store.wallet_transactions.length === 0);
  __resetServiceClientForTests();
}

// --- Missing STRIPE_SECRET_KEY -> clean 503 (not an unguarded 500) ---
{
  const saved = process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  const out = await readRes(await webhookPOST(webhookReq(eventJson('checkout.session.completed', creatorSession('cs_creator_5'), 'evt_creator_5'))));
  t('missing secret key -> 503', out.status === 503);
  process.env.STRIPE_SECRET_KEY = saved;
}

// --- Missing webhook secret -> 503; bad signature -> 400 ---
{
  const saved = process.env.STRIPE_CREATOR_WEBHOOK_SECRET;
  delete process.env.STRIPE_CREATOR_WEBHOOK_SECRET;
  const out = await readRes(await webhookPOST(webhookReq(eventJson('checkout.session.completed', creatorSession('cs_creator_6'), 'evt_creator_6'))));
  t('missing webhook secret -> 503', out.status === 503);
  process.env.STRIPE_CREATOR_WEBHOOK_SECRET = saved;
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  __setServiceClientForTests(admin);
  const payload = eventJson('checkout.session.completed', creatorSession('cs_creator_7'), 'evt_creator_7');
  const badReq = { text: async () => payload, headers: { get: () => 't=1,v1=deadbeef' } };
  const out2 = await readRes(await webhookPOST(badReq));
  t('bad signature -> 400', out2.status === 400);
  __resetServiceClientForTests();
}

// --- creator_sales table missing: loud 500, NO wallet credit lands ---
{
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  admin._failTables.creator_sales = { code: '42P01', message: 'relation "creator_sales" does not exist' };
  __setServiceClientForTests(admin);
  const out = await readRes(await webhookPOST(webhookReq(eventJson('checkout.session.completed', creatorSession('cs_creator_8'), 'evt_creator_8'))));
  t('missing creator_sales -> 500 (Stripe retries)', out.status === 500);
  t('missing creator_sales -> no credit moved', admin._store.wallet_transactions.length === 0);
  t('missing creator_sales -> listing still active', admin._store.creator_listings[0].status === 'active');
  __resetServiceClientForTests();
}

// --- Refund: full refund claws the whole net credit back ---
{
  const admin = makeFakeAdmin({
    wallets: [walletSeed(4900)],
    wallet_transactions: [
      { id: 'tx-credit', user_id: 'seller-1', kind: 'credit', amount_cents: 4900, reference: 'creator-sale:credit:cs_ref_1' },
    ],
  });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      return { body: { object: 'list', has_more: false, data: [creatorSession('cs_ref_1')] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_ref_1', object: 'charge', amount: 5000, amount_refunded: 5000, payment_intent: 'pi_ref_1' };
  const out = await readRes(await webhookPOST(webhookReq(eventJson('charge.refunded', charge, 'evt_ref_1'))));
  t('full refund -> 200 + reversed', out.status === 200 && out.body?.creator_refund?.reversed === true);
  t('full refund claws back the whole net (4900c)', out.body?.creator_refund?.amountCents === 4900);
  t('wallet balance back to 0', admin._store.wallets[0].balance_cents === 0);
  const debit = admin._store.wallet_transactions.find((r) => r.kind === 'debit');
  t('reversal debit keyed on the refund event', debit?.reference === 'creator-sale:refund:cs_ref_1:evt_ref_1');
  // Same refund event delivered again: already reversed, no second debit.
  const out2 = await readRes(await webhookPOST(webhookReq(eventJson('charge.refunded', charge, 'evt_ref_1'))));
  t('redelivered refund -> already_reversed', out2.status === 200 && out2.body?.creator_refund?.reason === 'already_reversed');
  t('still one debit after redelivery', admin._store.wallet_transactions.filter((r) => r.kind === 'debit').length === 1);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Refund: partial refund claws back the matching share ---
{
  const admin = makeFakeAdmin({
    wallets: [walletSeed(4900)],
    wallet_transactions: [
      { id: 'tx-credit', user_id: 'seller-1', kind: 'credit', amount_cents: 4900, reference: 'creator-sale:credit:cs_ref_2' },
    ],
  });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      return { body: { object: 'list', has_more: false, data: [creatorSession('cs_ref_2')] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_ref_2', object: 'charge', amount: 5000, amount_refunded: 2500, payment_intent: 'pi_ref_2' };
  const out = await readRes(await webhookPOST(webhookReq(eventJson('charge.refunded', charge, 'evt_ref_2'))));
  t('partial refund -> reversed proportionally (2450c of 4900c)', out.status === 200 && out.body?.creator_refund?.amountCents === 2450);
  t('partial refund leaves the rest (2450c)', admin._store.wallets[0].balance_cents === 2450);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Refund for a non-creator session: acked, ignored ---
{
  const admin = makeFakeAdmin({ wallets: [walletSeed(4900)] });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      const storeSession = { ...creatorSession('cs_ref_3'), metadata: { surface: 'store' } };
      return { body: { object: 'list', has_more: false, data: [storeSession] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_ref_3', object: 'charge', amount: 5000, amount_refunded: 5000, payment_intent: 'pi_ref_3' };
  const out = await readRes(await webhookPOST(webhookReq(eventJson('charge.refunded', charge, 'evt_ref_3'))));
  t('non-creator refund -> 200 ignored', out.status === 200 && out.body?.ignored === true);
  t('non-creator refund moves no money', admin._store.wallet_transactions.length === 0);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Buy route: idempotency key is stable per listing + buyer + day ---
{
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  admin.auth.getUser = async () => ({ data: { user: { id: 'buyer-1' } }, error: null });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'POST' && call.path === '/v1/checkout/sessions') {
      return { body: { id: 'cs_buy_1', object: 'checkout.session', url: 'https://checkout.stripe.com/pay/cs_buy_1' } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const buyReq = () => ({
    json: async () => ({ listing_id: 'listing-1' }),
    headers: { get: (n) => (String(n).toLowerCase() === 'authorization' ? 'Bearer tok-1' : null) },
    nextUrl: { origin: 'https://olympusverse.com' },
  });
  const dayBucket = new Date().toISOString().slice(0, 10);
  const expectedKey = `creator-buy:listing-1:buyer-1:${dayBucket}`;
  const out1 = await readRes(await buyPOST(buyReq()));
  t('buy -> 200 with checkout url + session', out1.status === 200 && out1.body?.checkout_url?.includes('checkout.stripe.com') && out1.body?.session_id === 'cs_buy_1');
  const keyOf = (call) => call.headers?.['Idempotency-Key'] || call.headers?.['idempotency-key'];
  t('buy stamps a stable idempotency key', keyOf(stub.calls[0]) === expectedKey);
  await buyPOST(buyReq());
  t('double-submit replays the same key (no second payable session)', keyOf(stub.calls[1]) === expectedKey && stub.calls.length === 2);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Buy route: creator cannot buy their own listing (no Stripe call) ---
{
  const admin = makeFakeAdmin({ creator_listings: [listingSeed()] });
  admin.auth.getUser = async () => ({ data: { user: { id: 'seller-1' } }, error: null });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub(() => ({ status: 500, body: { error: { message: 'must not be called' } } }));
  const req = {
    json: async () => ({ listing_id: 'listing-1' }),
    headers: { get: (n) => (String(n).toLowerCase() === 'authorization' ? 'Bearer tok-1' : null) },
    nextUrl: { origin: 'https://olympusverse.com' },
  };
  const out = await readRes(await buyPOST(req));
  t('own listing -> error, no Stripe session created', out.status !== 200 && stub.calls.length === 0);
  stub.restore();
  __resetServiceClientForTests();
}

console.log(`webhook-creator: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
