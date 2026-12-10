// tests/webhook-art.test.mjs
// Headless tests for the art webhook (app/api/art/webhook/route.js):
// paid sales record the ledger row AND mark the piece sold
// (for_sale=false) so the same original can never sell twice.
// Run: node tests/webhook-art.test.mjs (from the repo root).
// No browser, no network — the real Stripe SDK verifies signatures
// locally (HMAC), Supabase is a fake in-memory client.
import { createHmac } from 'node:crypto';
import { register } from 'node:module';
register('./alias-loader.mjs', import.meta.url);

process.env.STRIPE_SECRET_KEY = 'sk_test_art_do_not_use';
process.env.STRIPE_ART_WEBHOOK_SECRET = 'whsec_test_art_do_not_use';
delete process.env.STRIPE_WEBHOOK_SECRET;

const { __setServiceClientForTests, __resetServiceClientForTests } = await import('../lib/economy/supabase.js');
const { POST } = await import('../app/api/art/webhook/route.js');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- Minimal in-memory Supabase stand-in (select/eq/update/upsert) ---
function makeFakeAdmin(seed = {}) {
  const store = {
    art_orders: [],
    art_pieces: [],
    aff_referrals: [],
    ...seed,
  };
  const calls = [];
  const match = (rows, filters) => rows.filter((r) =>
    filters.every(([col, val]) => String(r[col]) === String(val)));
  class Q {
    constructor(table) { this.table = table; this.filters = []; this.op = null; this.singleMode = null; }
    select() { return this; }
    eq(col, val) { this.filters.push([col, val]); return this; }
    upsert(row, opts) { this.op = { kind: 'upsert', row, opts }; return this; }
    update(patch) { this.op = { kind: 'update', patch }; return this; }
    insert(row) { this.op = { kind: 'insert', row }; return this; }
    single() { this.singleMode = 'single'; return this.run(); }
    maybeSingle() { this.singleMode = 'maybe'; return this.run(); }
    then(res, rej) { return this.run().then(res, rej); }
    async run() {
      const rows = store[this.table] || (store[this.table] = []);
      calls.push({ table: this.table, op: this.op?.kind || 'select', filters: [...this.filters], ...(this.op || {}) });
      if (this.op?.kind === 'upsert') {
        const keys = String(this.op.opts?.onConflict || '').split(',').map((s) => s.trim()).filter(Boolean);
        const exists = rows.find((r) => keys.every((k) => String(r[k]) === String(this.op.row[k])));
        if (exists && this.op.opts?.ignoreDuplicates) return { data: null, error: null };
        if (exists) Object.assign(exists, this.op.row);
        else rows.push({ id: `row-${rows.length + 1}`, ...this.op.row });
        return { data: null, error: null };
      }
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
    from: (table) => new Q(table),
    rpc: async () => ({ data: null, error: new Error('no rpc in art test') }),
  };
}

const WHSEC = process.env.STRIPE_ART_WEBHOOK_SECRET;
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
const paidSession = (id = 'cs_art_1') => ({
  id, object: 'checkout.session', payment_status: 'paid', amount_total: 25000, currency: 'cad',
  metadata: { surface: 'art', art_piece_id: 'piece-1', seller_user_id: 'seller-1', buyer_user_id: 'buyer-1' },
});
const eventJson = (type, session, id = 'evt_art_1') =>
  JSON.stringify({ id, type, data: { object: session } });

// --- Paid sale: ledger row + piece marked sold ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 2, for_sale: true }] });
  __setServiceClientForTests(admin);
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', paidSession()))));
  t('paid sale -> 200 recorded', out.status === 200 && out.body?.recorded === true);
  const order = admin._store.art_orders[0];
  t('ledger row written (paid, buyer + seller)', order?.status === 'paid' && order?.buyer_user_id === 'buyer-1' && order?.seller_user_id === 'seller-1' && order?.amount_cents === 25000);
  const piece = admin._store.art_pieces[0];
  t('piece marked sold (for_sale=false)', piece.for_sale === false);
  t('sold_count bumped once (2 -> 3)', piece.sold_count === 3);
  __resetServiceClientForTests();
}

// --- Duplicate delivery: ledger stays single, sold_count never double-bumps ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 2, for_sale: true }] });
  __setServiceClientForTests(admin);
  const payload = eventJson('checkout.session.completed', paidSession());
  await POST(webhookReq(payload));
  const out = await readRes(await POST(webhookReq(payload)));
  t('redelivery -> 200 recorded', out.status === 200 && out.body?.recorded === true);
  t('ledger still one row', admin._store.art_orders.length === 1);
  t('sold_count still 3 after redelivery', admin._store.art_pieces[0].sold_count === 3);
  const updates = admin._calls.filter((c) => c.table === 'art_pieces' && c.op === 'update');
  t('piece update ran once total', updates.length === 1);
  __resetServiceClientForTests();
}

// --- async_payment_succeeded + paid fulfils too ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 0, for_sale: true }] });
  __setServiceClientForTests(admin);
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.async_payment_succeeded', paidSession('cs_art_2'), 'evt_art_2'))));
  t('async_payment_succeeded + paid -> recorded', out.status === 200 && out.body?.recorded === true);
  t('piece sold via async event', admin._store.art_pieces[0].for_sale === false);
  __resetServiceClientForTests();
}

// --- Unpaid session: acked, nothing sold ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 0, for_sale: true }] });
  __setServiceClientForTests(admin);
  const unpaid = { ...paidSession('cs_art_3'), payment_status: 'unpaid' };
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', unpaid, 'evt_art_3'))));
  t('unpaid -> 200 pending_payment', out.status === 200 && out.body?.pending_payment === true);
  t('unpaid sale writes nothing', admin._store.art_orders.length === 0 && admin._store.art_pieces[0].for_sale === true);
  __resetServiceClientForTests();
}

// --- Foreign surface: acked, ignored ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 0, for_sale: true }] });
  __setServiceClientForTests(admin);
  const foreign = { ...paidSession('cs_art_4'), metadata: { surface: 'gallery', user_id: 'u1' } };
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', foreign, 'evt_art_4'))));
  t('foreign surface -> 200 ignored', out.status === 200 && out.body?.ignored === true);
  t('foreign session writes nothing', admin._store.art_orders.length === 0);
  __resetServiceClientForTests();
}

// --- Missing attribution metadata: acked, ignored ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 0, for_sale: true }] });
  __setServiceClientForTests(admin);
  const bare = { ...paidSession('cs_art_5'), metadata: { surface: 'art' } };
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', bare, 'evt_art_5'))));
  t('missing metadata -> 200 ignored', out.status === 200 && out.body?.ignored === true);
  __resetServiceClientForTests();
}

// --- Piece already sold: ledger still records, no second flip ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 1, for_sale: false }] });
  __setServiceClientForTests(admin);
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', paidSession('cs_art_6'), 'evt_art_6'))));
  t('already-sold piece -> 200 recorded (flagged in logs)', out.status === 200 && out.body?.recorded === true);
  t('already-sold piece: no update attempted', !admin._calls.some((c) => c.table === 'art_pieces' && c.op === 'update'));
  t('already-sold piece: sold_count untouched', admin._store.art_pieces[0].sold_count === 1);
  __resetServiceClientForTests();
}

// --- Bad signature -> 400, no writes ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 0, for_sale: true }] });
  __setServiceClientForTests(admin);
  const payload = eventJson('checkout.session.completed', paidSession('cs_art_7'), 'evt_art_7');
  const badReq = { text: async () => payload, headers: { get: () => 't=1,v1=deadbeef' } };
  const out = await readRes(await POST(badReq));
  t('bad signature -> 400', out.status === 400);
  t('bad signature writes nothing', admin._store.art_orders.length === 0);
  __resetServiceClientForTests();
}

// --- Missing webhook secret -> 503 ---
{
  const saved = process.env.STRIPE_ART_WEBHOOK_SECRET;
  delete process.env.STRIPE_ART_WEBHOOK_SECRET;
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', paidSession('cs_art_8'), 'evt_art_8'))));
  t('missing secret -> 503', out.status === 503);
  process.env.STRIPE_ART_WEBHOOK_SECRET = saved;
}

console.log(`webhook-art: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
