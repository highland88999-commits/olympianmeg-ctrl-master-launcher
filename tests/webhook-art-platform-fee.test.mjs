// tests/webhook-art-platform-fee.test.mjs
// Headless tests for the art $1.00 platform fee (code-matches-plan, W3):
// a paid art sale must book platform_fee_cents = 100 and credit the
// seller net of the real card fee AND the $1 fee — the Creator/Store
// pattern (net = max(0, gross - stripeFee - 100)). Delivery is unchanged:
// the piece is still marked sold (for_sale=false) + ledger row.
// Run: node tests/webhook-art-platform-fee.test.mjs (from the repo root).
// No browser, no network — the real Stripe SDK verifies signatures
// locally (HMAC), Supabase is a fake in-memory client.
// Headless, the Stripe fee reads 0 (no payment_intent on the test
// session), so the expected net is gross - 100.
import { createHmac } from 'node:crypto';
import { register } from 'node:module';
register('./alias-loader.mjs', import.meta.url);

process.env.STRIPE_SECRET_KEY = 'sk_test_art_fee_do_not_use';
process.env.STRIPE_ART_WEBHOOK_SECRET = 'whsec_test_art_fee_do_not_use';
delete process.env.STRIPE_WEBHOOK_SECRET;

const { __setServiceClientForTests, __resetServiceClientForTests } = await import('../lib/economy/supabase.js');
const { POST } = await import('../app/api/art/webhook/route.js');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- Minimal in-memory Supabase stand-in (select/eq/update/upsert/insert) ---
function makeFakeAdmin(seed = {}) {
  const store = {
    art_orders: [],
    art_pieces: [],
    aff_referrals: [],
    ...seed,
  };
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
    _store: store,
    from: (table) => new Q(table),
    rpc: async () => ({ data: null, error: new Error('no rpc in art fee test') }),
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
const paidSession = (id, amountCents) => ({
  id, object: 'checkout.session', payment_status: 'paid', amount_total: amountCents, currency: 'cad',
  metadata: { surface: 'art', art_piece_id: 'piece-1', seller_user_id: 'seller-1', buyer_user_id: 'buyer-1' },
});
const eventJson = (type, session, id) =>
  JSON.stringify({ id, type, data: { object: session } });

// --- $100.00 sale: $1 fee booked, seller net $99.00, piece still sold ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 0, for_sale: true }] });
  __setServiceClientForTests(admin);
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', paidSession('cs_art_fee_1', 10000), 'evt_art_fee_1'))));
  t('$100 sale -> 200 recorded', out.status === 200 && out.body?.recorded === true);
  const row = (admin._store.unified_ledger || []).find((r) => r.surface === 'art');
  t('ledger row exists for the art sale', !!row);
  t('platform fee is $1.00 (100c)', row?.platform_fee_cents === 100);
  t('seller net is gross - card fee - $1 (10000 - 0 - 100 = 9900)', row?.seller_net_cents === 9900);
  t('ledger gross is the full sale', row?.gross_cents === 10000);
  const piece = admin._store.art_pieces[0];
  t('delivery unchanged: piece marked sold', piece.for_sale === false);
  t('delivery unchanged: sold_count bumped once', piece.sold_count === 1);
  __resetServiceClientForTests();
}

// --- $1.00 sale (minimum price): fee is the whole dollar, net floors at $0 ---
{
  const admin = makeFakeAdmin({ art_pieces: [{ id: 'piece-1', sold_count: 0, for_sale: true }] });
  __setServiceClientForTests(admin);
  const out = await readRes(await POST(webhookReq(eventJson('checkout.session.completed', paidSession('cs_art_fee_2', 100), 'evt_art_fee_2'))));
  t('$1 sale -> 200 recorded', out.status === 200 && out.body?.recorded === true);
  const row = (admin._store.unified_ledger || []).find((r) => r.surface === 'art');
  t('$1 sale: platform fee is still $1.00 (100c)', row?.platform_fee_cents === 100);
  t('$1 sale: seller net floors at 0, never negative', row?.seller_net_cents === 0);
  t('$1 sale: piece still marked sold', admin._store.art_pieces[0].for_sale === false);
  __resetServiceClientForTests();
}

console.log(`webhook-art-platform-fee: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
