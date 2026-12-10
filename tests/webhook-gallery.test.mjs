// tests/webhook-gallery.test.mjs
// Headless tests for the gallery webhook (app/api/gallery/webhook/route.js):
// paid credit packs, charge.refunded revocation (full / partial /
// insufficient), affiliate commission reversal, and the download-token
// secret fallback (GALLERY_DOWNLOAD_SECRET, else STRIPE_SECRET_KEY).
// Run: node tests/webhook-gallery.test.mjs (from the repo root).
// No browser, no network — the real Stripe SDK verifies signatures
// locally (HMAC); Stripe API calls (sessions.list) are answered by a
// stubbed https.request (the SDK's own documented test seam); Supabase
// is a fake in-memory client.
import { createHmac } from 'node:crypto';
import { register } from 'node:module';
import https from 'node:https';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
register('./alias-loader.mjs', import.meta.url);

process.env.STRIPE_SECRET_KEY = 'sk_test_gallery_do_not_use';
process.env.STRIPE_GALLERY_WEBHOOK_SECRET = 'whsec_test_gallery_do_not_use';
delete process.env.STRIPE_WEBHOOK_SECRET;
delete process.env.GALLERY_DOWNLOAD_SECRET;

const { __setServiceClientForTests, __resetServiceClientForTests } = await import('../lib/economy/supabase.js');
const { POST } = await import('../app/api/gallery/webhook/route.js');
const { GET: downloadGET } = await import('../app/api/gallery/download/[token]/route.js');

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

// --- Minimal in-memory Supabase stand-in (select/eq/update + rpc) ---
function makeFakeAdmin(seed = {}) {
  const store = {
    aff_referrals: [],
    aff_commissions: [],
    ...seed,
  };
  const calls = [];
  let galleryBalance = seed.galleryBalance ?? 0;
  const seenKeys = new Set(seed.seenKeys ?? []);
  const match = (rows, filters) => rows.filter((r) =>
    filters.every(([col, val]) => String(r[col]) === String(val)));
  class Q {
    constructor(table) { this.table = table; this.filters = []; this.op = null; this.singleMode = null; }
    select() { return this; }
    eq(col, val) { this.filters.push([col, val]); return this; }
    update(patch) { this.op = { kind: 'update', patch }; return this; }
    insert(row) { this.op = { kind: 'insert', row }; return this; }
    single() { this.singleMode = 'single'; return this.run(); }
    maybeSingle() { this.singleMode = 'maybe'; return this.run(); }
    then(res, rej) { return this.run().then(res, rej); }
    async run() {
      const rows = store[this.table] || (store[this.table] = []);
      calls.push({ table: this.table, op: this.op?.kind || 'select', filters: [...this.filters], ...(this.op || {}) });
      if (this.op?.kind === 'update') {
        const matched = match(rows, this.filters);
        for (const r of matched) Object.assign(r, this.op.patch);
        return { data: matched, error: null };
      }
      if (this.op?.kind === 'insert') {
        // Unified-ledger insert (appendLedger): the row lands, single()
        // returns it; the re-read below finds it by its unique key.
        const inserted = { id: `row-${rows.length + 1}`, ...this.op.row };
        rows.push(inserted);
        if (this.singleMode === 'single') return { data: inserted, error: null };
        return { data: [inserted], error: null };
      }
      const out = match(rows, this.filters);
      if (this.singleMode === 'single') return out.length ? { data: out[0], error: null } : { data: null, error: { message: 'No rows' } };
      if (this.singleMode === 'maybe') return { data: out[0] || null, error: null };
      return { data: out, error: null };
    }
  }
  return {
    _store: store, _calls: calls,
    _gallery: { get balance() { return galleryBalance; } },
    from: (table) => new Q(table),
    // Emulates gallery_credit_apply: idempotent on key, refuses negatives.
    rpc: async (name, params) => {
      calls.push({ rpc: name, params });
      if (name !== 'gallery_credit_apply') return { data: null, error: new Error(`unexpected rpc ${name}`) };
      if (seenKeys.has(params.p_idempotency_key)) {
        return { data: [{ entry_id: 'dup', balance_after: galleryBalance, was_duplicate: true, insufficient: false }], error: null };
      }
      if (galleryBalance + params.p_delta < 0) {
        return { data: [{ entry_id: null, balance_after: galleryBalance, was_duplicate: false, insufficient: true }], error: null };
      }
      seenKeys.add(params.p_idempotency_key);
      galleryBalance += params.p_delta;
      return { data: [{ entry_id: 'e1', balance_after: galleryBalance, was_duplicate: false, insufficient: false }], error: null };
    },
  };
}

const WHSEC = process.env.STRIPE_GALLERY_WEBHOOK_SECRET;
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
const gallerySession = (id = 'cs_gal_1') => ({
  id, object: 'checkout.session', payment_status: 'paid', amount_total: 100, currency: 'cad',
  metadata: { surface: 'gallery', user_id: 'user-1' },
});
const eventJson = (type, object, id = 'evt_gal_1') =>
  JSON.stringify({ id, type, data: { object } });

// --- Paid pack: 10 credits, idempotent on redelivery ---
{
  const admin = makeFakeAdmin({ galleryBalance: 0 });
  __setServiceClientForTests(admin);
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', gallerySession()))));
  t('paid pack -> 200, balance 10', out.status === 200 && out.body?.balance_after === 10);
  const creditCall = admin._calls.find((c) => c.rpc === 'gallery_credit_apply');
  t('credit uses the session as idempotency key', creditCall?.params?.p_idempotency_key === 'stripe:cs_gal_1' && creditCall?.params?.p_delta === 10);
  const payload = eventJson('checkout.session.completed', gallerySession());
  const out2 = await readRes(await POST(webhookReq(payload)));
  t('redelivery -> 200, still 10 (no double credit)', out2.status === 200 && out2.body?.balance_after === 10);
  __resetServiceClientForTests();
}

// --- async_payment_succeeded + paid credits; unpaid acks without credit ---
{
  const admin = makeFakeAdmin({ galleryBalance: 0 });
  __setServiceClientForTests(admin);
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.async_payment_succeeded', gallerySession('cs_gal_2'), 'evt_gal_2'))));
  t('async_payment_succeeded + paid -> credited', out.status === 200 && out.body?.balance_after === 10);
  const unpaid = { ...gallerySession('cs_gal_3'), payment_status: 'unpaid' };
  const out2 = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', unpaid, 'evt_gal_3'))));
  t('completed + unpaid -> 200 pending_payment', out2.status === 200 && out2.body?.pending_payment === true);
  t('unpaid session credited nothing (still 10)', admin._gallery.balance === 10);
  __resetServiceClientForTests();
}

// --- Bad signature -> 400; missing secret -> 503 ---
{
  const admin = makeFakeAdmin({ galleryBalance: 0 });
  __setServiceClientForTests(admin);
  const payload = eventJson('checkout.session.completed', gallerySession('cs_gal_4'), 'evt_gal_4');
  const badReq = { text: async () => payload, headers: { get: () => 't=1,v1=deadbeef' } };
  const out = await readRes(await POST(badReq));
  t('bad signature -> 400', out.status === 400);
  __resetServiceClientForTests();
  const saved = process.env.STRIPE_GALLERY_WEBHOOK_SECRET;
  delete process.env.STRIPE_GALLERY_WEBHOOK_SECRET;
  const out2 = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', gallerySession('cs_gal_5'), 'evt_gal_5'))));
  t('missing secret -> 503', out2.status === 503);
  process.env.STRIPE_GALLERY_WEBHOOK_SECRET = saved;
}

// --- Refund: full refund revokes the 10 credits AND zeroes the commission ---
{
  const admin = makeFakeAdmin({
    galleryBalance: 10,
    aff_commissions: [
      { id: 'comm-1', affiliate_user_id: 'aff-1', source: 'gallery', source_id: 'cs_gal_6', purchase_net_cents: 97, house_margin_cents: 87, commission_cents: 10, status: 'accrued' },
    ],
  });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      return { body: { object: 'list', has_more: false, data: [gallerySession('cs_gal_6')] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_gal_1', object: 'charge', amount: 100, amount_refunded: 100, payment_intent: 'pi_gal_1' };
  const out = await readRes(await POST(webhookReq(eventJson('charge.refunded', charge, 'evt_gal_ref_1'))));
  t('full refund -> 200 + revoked', out.status === 200 && out.body?.gallery_refund?.revoked === true);
  t('balance back to 0', admin._gallery.balance === 0);
  const revokeCall = admin._calls.find((c) => c.rpc === 'gallery_credit_apply' && c.params?.p_delta === -10);
  t('revoke is idempotent on the refund event', revokeCall?.params?.p_idempotency_key === 'stripe:refund:evt_gal_ref_1');
  t('commission reversed (10c -> 0c)', out.body?.gallery_refund?.commission_reversal?.reversed === true && out.body?.gallery_refund?.commission_reversal?.to_cents === 0);
  t('commission row zeroed, still accrued (payable sums to 0)', admin._store.aff_commissions[0].commission_cents === 0 && admin._store.aff_commissions[0].status === 'accrued');
  // Same refund event again: already revoked, no second take-back.
  const out2 = await readRes(await POST(webhookReq(eventJson('charge.refunded', charge, 'evt_gal_ref_1'))));
  t('redelivered refund -> already_revoked', out2.status === 200 && out2.body?.gallery_refund?.reason === 'already_revoked');
  t('balance still 0 after redelivery', admin._gallery.balance === 0);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Refund: partial refund leaves credits alone, scales the commission ---
{
  const admin = makeFakeAdmin({
    galleryBalance: 10,
    aff_commissions: [
      { id: 'comm-2', affiliate_user_id: 'aff-1', source: 'gallery', source_id: 'cs_gal_7', purchase_net_cents: 97, house_margin_cents: 87, commission_cents: 10, status: 'accrued' },
    ],
  });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      return { body: { object: 'list', has_more: false, data: [gallerySession('cs_gal_7')] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_gal_2', object: 'charge', amount: 100, amount_refunded: 50, payment_intent: 'pi_gal_2' };
  const out = await readRes(await POST(webhookReq(eventJson('charge.refunded', charge, 'evt_gal_ref_2'))));
  t('partial refund -> 200, flagged partial_refund', out.status === 200 && out.body?.gallery_refund?.reason === 'partial_refund');
  t('partial refund leaves the credits (still 10)', admin._gallery.balance === 10);
  t('no revoke RPC on a partial refund', !admin._calls.some((c) => c.rpc === 'gallery_credit_apply' && c.params?.p_delta === -10));
  t('commission scaled proportionally (10c -> 5c)', admin._store.aff_commissions[0].commission_cents === 5);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Refund: credits already spent -> acked + flagged, not 500-looped ---
{
  const admin = makeFakeAdmin({ galleryBalance: 3 });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      return { body: { object: 'list', has_more: false, data: [gallerySession('cs_gal_8')] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_gal_3', object: 'charge', amount: 100, amount_refunded: 100, payment_intent: 'pi_gal_3' };
  const out = await readRes(await POST(webhookReq(eventJson('charge.refunded', charge, 'evt_gal_ref_3'))));
  t('spent credits -> 200 insufficient_balance (not a retry loop)', out.status === 200 && out.body?.gallery_refund?.reason === 'insufficient_balance');
  t('balance untouched (still 3)', admin._gallery.balance === 3);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Refund for a non-gallery session: acked, ignored ---
{
  const admin = makeFakeAdmin({ galleryBalance: 10 });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      const storeSession = { ...gallerySession('cs_gal_9'), metadata: { surface: 'store' } };
      return { body: { object: 'list', has_more: false, data: [storeSession] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_gal_4', object: 'charge', amount: 100, amount_refunded: 100, payment_intent: 'pi_gal_4' };
  const out = await readRes(await POST(webhookReq(eventJson('charge.refunded', charge, 'evt_gal_ref_4'))));
  t('non-gallery refund -> 200 ignored', out.status === 200 && out.body?.ignored === true);
  t('non-gallery refund moves nothing', admin._gallery.balance === 10);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Refund: commission already paid is never rewritten ---
{
  const admin = makeFakeAdmin({
    galleryBalance: 10,
    aff_commissions: [
      { id: 'comm-3', affiliate_user_id: 'aff-1', source: 'gallery', source_id: 'cs_gal_10', purchase_net_cents: 97, house_margin_cents: 87, commission_cents: 10, status: 'paid' },
    ],
  });
  __setServiceClientForTests(admin);
  const stub = installStripeHttpStub((call) => {
    if (call.method === 'GET' && call.path.startsWith('/v1/checkout/sessions')) {
      return { body: { object: 'list', has_more: false, data: [gallerySession('cs_gal_10')] } };
    }
    return { status: 404, body: { error: { message: 'unexpected Stripe call' } } };
  });
  const charge = { id: 'ch_gal_5', object: 'charge', amount: 100, amount_refunded: 100, payment_intent: 'pi_gal_5' };
  const out = await readRes(await POST(webhookReq(eventJson('charge.refunded', charge, 'evt_gal_ref_5'))));
  t('paid commission -> left alone (status_paid)', out.status === 200 && out.body?.gallery_refund?.commission_reversal?.reason === 'status_paid');
  t('paid commission row untouched', admin._store.aff_commissions[0].commission_cents === 10);
  stub.restore();
  __resetServiceClientForTests();
}

// --- Download secret: dedicated env wins; Stripe secret is the fallback; none -> 503 ---
{
  const badTokenReq = (token) => ({ params: { token } });
  delete process.env.GALLERY_DOWNLOAD_SECRET;
  delete process.env.STRIPE_SECRET_KEY;
  const out0 = await downloadGET(badTokenReq('bogus.token.here'), {});
  t('no secret at all -> 503 downloads not configured', out0.status === 503);
  process.env.STRIPE_SECRET_KEY = 'sk_test_gallery_do_not_use';
  const out1 = await downloadGET(badTokenReq('bogus.token.here'), {});
  t('Stripe secret fallback -> reaches token check (403, not 503)', out1.status === 403);
  process.env.GALLERY_DOWNLOAD_SECRET = 'dedicated_gallery_secret_do_not_use';
  const out2 = await downloadGET(badTokenReq('bogus.token.here'), {});
  t('dedicated secret -> reaches token check too (403)', out2.status === 403);
  delete process.env.GALLERY_DOWNLOAD_SECRET;
}

console.log(`webhook-gallery: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
