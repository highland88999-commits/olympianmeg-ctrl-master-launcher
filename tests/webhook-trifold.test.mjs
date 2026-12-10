// tests/webhook-trifold.test.mjs
// Headless tests for the TRIFOLD webhook fix (R11):
// - invoice.payment_succeeded failures are NEVER swallowed: a failed
//   fulfilment answers 500 so Stripe retries (no more silent 200s).
// - Devan's $4.99 is credited ONLY for a full-price $5.99 invoice.
// - The credit is net of the REAL Stripe fee; an unreadable fee fails
//   loudly (500) instead of crediting the gross.
// - A missing editor user id fails loudly (500) instead of silently
//   retaining Devan's $4.99 on the platform.
//
// The route imports 'stripe' and '@/lib/...', so this file registers a
// test-only loader that answers 'stripe' with an in-memory fake (real
// HMAC signature verification, scripted charges) and 'next/server' with
// next/server.js (which plain node can load; the extensionless specifier
// only resolves inside the Next runtime). No network, no real money.
// Run: node --test tests/webhook-trifold.test.mjs (from the repo root).
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createHmac } from 'node:crypto';
import { __setServiceClientForTests } from '../lib/economy/supabase.js';

// --- test-only Stripe stub (served through the loader below) ---
// Same signature scheme as the real SDK: t=<ts>,v1=hmac(secret, ts.payload).
const FAKE_STRIPE_SOURCE = `
import { createHmac, timingSafeEqual } from 'node:crypto';
function verifySignature(raw, sig, secret) {
  var parts = String(sig || '').split(',');
  var t = null;
  var v1 = null;
  for (var i = 0; i < parts.length; i++) {
    var kv = parts[i].split('=');
    if (kv[0] === 't') t = kv[1];
    if (kv[0] === 'v1') v1 = kv[1];
  }
  if (!t || !v1) throw new Error('No signature found');
  var expected = createHmac('sha256', secret).update(t + '.' + raw, 'utf8').digest('hex');
  var a = Buffer.from(v1, 'utf8');
  var b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Error('Signature mismatch');
}
class FakeStripe {
  constructor(key) { this.key = key; }
  webhooks = {
    constructEvent: function (raw, sig, secret) {
      verifySignature(raw, sig, secret);
      return JSON.parse(raw);
    },
  };
  charges = {
    retrieve: async function (id) {
      var f = globalThis.__FAKE_STRIPE__ || {};
      if (f.chargesError) throw new Error(f.chargesError);
      var c = (f.charges || {})[id];
      if (!c) throw new Error('No such charge: ' + id);
      return c;
    },
    list: async function (params) {
      var f = globalThis.__FAKE_STRIPE__ || {};
      if (f.chargesError) throw new Error(f.chargesError);
      var all = Object.values(f.charges || {});
      var inv = params && params.invoice;
      var data = inv ? all.filter(function (c) { return c.invoice === inv; }) : all;
      return { data: data.slice(0, params && params.limit ? params.limit : 10) };
    },
  };
  balanceTransactions = {
    retrieve: async function () { throw new Error('balance transaction lookup not stubbed'); },
  };
  paymentIntents = {
    retrieve: async function (id) {
      var f = globalThis.__FAKE_STRIPE__ || {};
      var pi = (f.paymentIntents || {})[id];
      if (!pi) throw new Error('No such payment_intent: ' + id);
      return pi;
    },
  };
  refunds = {
    create: async function (params) {
      var f = globalThis.__FAKE_STRIPE__ || {};
      f.refundCalls = f.refundCalls || [];
      f.refundCalls.push(params);
      return { id: 're_test_1', status: 'succeeded' };
    },
  };
  checkout = {
    sessions: {
      list: async function (params) {
        var f = globalThis.__FAKE_STRIPE__ || {};
        var all = Object.values(f.sessions || {});
        var pi = params && params.payment_intent;
        var data = pi ? all.filter(function (s) { return s.payment_intent === pi; }) : all;
        return { data: data.slice(0, params && params.limit ? params.limit : 10) };
      },
    },
  };
  subscriptions = {
    retrieve: async function (id) {
      var f = globalThis.__FAKE_STRIPE__ || {};
      var s = (f.subscriptions || {})[id];
      if (!s) throw new Error('No such subscription: ' + id);
      return s;
    },
  };
  customers = {
    retrieve: async function (id) {
      var f = globalThis.__FAKE_STRIPE__ || {};
      var c = (f.customers || {})[id];
      if (!c) throw new Error('No such customer: ' + id);
      return c;
    },
  };
}
export default FakeStripe;
`;

const NEXT_SERVER_URL = new URL('../node_modules/next/server.js', import.meta.url).href;
const loaderSource = [
  'export async function resolve(specifier, context, nextResolve) {',
  "  if (specifier === 'stripe') {",
  '    return { url: ' + JSON.stringify('data:text/javascript;base64,' + Buffer.from(FAKE_STRIPE_SOURCE).toString('base64')) + ', shortCircuit: true };',
  '  }',
  "  if (specifier === 'next/server') {",
  '    return { url: ' + JSON.stringify(NEXT_SERVER_URL) + ', shortCircuit: true };',
  '  }',
  '  return nextResolve(specifier, context);',
  '}',
].join('\n');
register('./alias-loader.mjs', import.meta.url);
register('data:text/javascript;base64,' + Buffer.from(loaderSource).toString('base64'));

const { POST } = await import('../app/api/trifold/webhook/route.js');

// --- in-memory Supabase stand-in ---
const UNIQUE_KEYS = {
  trifold_revenue_log: [['stripe_invoice_id']],
  wallet_transactions: [['reference']],
  wallets: [['user_id']],
};

function matches(row, filters) {
  for (const [op, k, v] of filters) {
    if (op === 'eq' && row[k] !== v) return false;
    if (op === 'neq' && row[k] === v) return false;
    if (op === 'in' && !v.includes(row[k])) return false;
    if (op === 'lte' && !(row[k] <= v)) return false;
    if (op === 'gte' && !(row[k] >= v)) return false;
  }
  return true;
}

class FakeQuery {
  constructor(db, missing, table) {
    this._db = db;
    this._missing = missing;
    this._table = table;
    this._op = null;
    this._payload = null;
    this._filters = [];
    this._order = null;
    this._limit = null;
    this._single = null;
    this._upsertOpts = null;
  }
  select() { if (!this._op) this._op = 'select'; return this; }
  eq(k, v) { this._filters.push(['eq', k, v]); return this; }
  neq(k, v) { this._filters.push(['neq', k, v]); return this; }
  in(k, arr) { this._filters.push(['in', k, arr]); return this; }
  lte(k, v) { this._filters.push(['lte', k, v]); return this; }
  gte(k, v) { this._filters.push(['gte', k, v]); return this; }
  order(k, opts = {}) { this._order = { k, ascending: opts.ascending !== false }; return this; }
  limit(n) { this._limit = n; return this; }
  maybeSingle() { this._single = 'maybe'; return this; }
  single() { this._single = 'single'; return this; }
  insert(rows) { this._op = 'insert'; this._payload = Array.isArray(rows) ? rows : [rows]; return this; }
  update(vals) { this._op = 'update'; this._payload = vals; return this; }
  delete() { this._op = 'delete'; return this; }
  upsert(row, opts = {}) { this._op = 'upsert'; this._payload = row; this._upsertOpts = opts; return this; }
  then(resolve) {
    let out;
    try { out = this._execute(); } catch (e) { out = { data: null, error: { message: e.message } }; }
    resolve(out);
  }
  _applySingle(data) {
    if (this._single === 'single') {
      if (!data || data.length === 0) return { data: null, error: { code: 'PGRST116', message: 'The result contains 0 rows' } };
      return { data: data[0], error: null };
    }
    if (this._single === 'maybe') return { data: data && data.length ? data[0] : null, error: null };
    return { data, error: null };
  }
  _execute() {
    const table = this._table;
    if (this._missing.has(table)) {
      return { data: null, error: { code: '42P01', message: `relation "${table}" does not exist` } };
    }
    const rows = this._db[table] || (this._db[table] = []);
    if (this._op === 'select' || !this._op) {
      let out = rows.filter((r) => matches(r, this._filters));
      if (this._order) {
        const { k, ascending } = this._order;
        out = [...out].sort((a, b) => {
          if (a[k] < b[k]) return ascending ? -1 : 1;
          if (a[k] > b[k]) return ascending ? 1 : -1;
          return 0;
        });
      }
      if (this._limit != null) out = out.slice(0, this._limit);
      return this._applySingle(out);
    }
    if (this._op === 'insert') {
      const uniques = UNIQUE_KEYS[table] || [];
      for (const row of this._payload) {
        for (const keys of uniques) {
          const clash = rows.find((r) => keys.every((k) => row[k] !== undefined && r[k] === row[k]));
          if (clash) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
        }
      }
      const inserted = this._payload.map((row) => {
        const copy = { ...row };
        if (copy.id === undefined) copy.id = `${table}_${rows.length + 1}_${Math.random().toString(36).slice(2, 8)}`;
        if (copy.created_at === undefined) copy.created_at = new Date().toISOString();
        rows.push(copy);
        return copy;
      });
      return this._applySingle(inserted);
    }
    if (this._op === 'update') {
      const matched = rows.filter((r) => matches(r, this._filters));
      for (const r of matched) Object.assign(r, this._payload);
      return this._applySingle(matched);
    }
    if (this._op === 'delete') {
      const matched = rows.filter((r) => matches(r, this._filters));
      this._db[table] = rows.filter((r) => !matches(r, this._filters));
      return this._applySingle(matched);
    }
    if (this._op === 'upsert') {
      const keys = (this._upsertOpts.onConflict || '').split(',').map((s) => s.trim()).filter(Boolean);
      const row = { ...this._payload };
      const clash = keys.length ? rows.find((r) => keys.every((k) => r[k] === row[k])) : null;
      if (clash) {
        if (this._upsertOpts.ignoreDuplicates) return { data: [], error: null };
        Object.assign(clash, row);
        return this._applySingle([clash]);
      }
      if (row.id === undefined) row.id = `${table}_${rows.length + 1}_${Math.random().toString(36).slice(2, 8)}`;
      if (row.created_at === undefined) row.created_at = new Date().toISOString();
      rows.push(row);
      return this._applySingle([row]);
    }
    return { data: null, error: { message: `unsupported op ${this._op}` } };
  }
}

function makeFakeAdmin(seed = {}, missing = []) {
  const db = {};
  for (const [k, v] of Object.entries(seed)) db[k] = v.map((r) => ({ ...r }));
  const missingSet = new Set(missing);
  return { _db: db, from(table) { return new FakeQuery(db, missingSet, table); } };
}

// --- env + fixtures ---
const SECRET = 'whsec_trifold_test';
process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
process.env.STRIPE_TRIFOLD_WEBHOOK_SECRET = SECRET;
delete process.env.STRIPE_WEBHOOK_SECRET;
delete process.env.TRIFOLD_EDITOR_USER_ID;

function sign(payload, secret = SECRET) {
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', secret).update(`${t}.${payload}`, 'utf8').digest('hex');
  return `t=${t},v1=${v1}`;
}

async function postEvent(event, secret = SECRET) {
  const payload = JSON.stringify(event);
  const res = await POST({
    text: async () => payload,
    headers: { get: (n) => (String(n).toLowerCase() === 'stripe-signature' ? sign(payload, secret) : null) },
  });
  if (res && typeof res.json === 'function') return { status: res.status, body: await res.json() };
  return { status: res?.status ?? 0, body: res?.body ?? null };
}

let evtN = 0;
function invoiceEvent({ id = 'in_599', amount = 599, charge = 'ch_1', product = 'trifold', subscription = 'sub_1' } = {}) {
  return {
    id: `evt_inv_${++evtN}`,
    type: 'invoice.payment_succeeded',
    data: { object: { id, subscription, amount_paid: amount, currency: 'usd', charge, metadata: { product } } },
  };
}

function setup({ feeCents = 32, editorId = 'devan-user', missingTables = [] } = {}) {
  const admin = makeFakeAdmin({
    trifold_subscriptions: [{ id: 'tsub_1', email: 'devan@example.com', stripe_subscription_id: 'sub_1', status: 'active' }],
    trifold_settings: [{ id: 1, buddy_user_id: editorId }],
    trifold_revenue_log: [],
    wallets: [],
    wallet_transactions: [],
  }, missingTables);
  __setServiceClientForTests(admin);
  globalThis.__FAKE_STRIPE__ = {
    charges: { ch_1: { id: 'ch_1', invoice: 'in_599', balance_transaction: { fee: feeCents } } },
  };
  return admin;
}

beforeEach(() => { evtN = 0; });

describe('invoice.payment_succeeded — full-price $5.99 invoice', () => {
  it('credits Devan $4.99 net of the real fee and logs the split', async () => {
    const admin = setup({ feeCents: 32 });
    const { status, body } = await postEvent(invoiceEvent());
    assert.equal(status, 200);
    assert.equal(body.ok, true);
    assert.equal(admin._db.trifold_revenue_log.length, 1);
    assert.deepEqual(
      (({ amount_cents, fee_cents, devan_cents }) => ({ amount_cents, fee_cents, devan_cents }))(admin._db.trifold_revenue_log[0]),
      { amount_cents: 599, fee_cents: 32, devan_cents: 467 }
    );
    assert.equal(admin._db.wallet_transactions.length, 1);
    assert.equal(admin._db.wallet_transactions[0].amount_cents, 467);
    assert.equal(admin._db.wallet_transactions[0].reference, 'trifold:invoice:in_599');
    assert.equal(admin._db.wallets[0].balance_cents, 467);
  });

  it('redelivery never pays twice', async () => {
    const admin = setup({ feeCents: 32 });
    const ev = invoiceEvent();
    assert.equal((await postEvent(ev)).status, 200);
    assert.equal((await postEvent(ev)).status, 200);
    assert.equal(admin._db.trifold_revenue_log.length, 1);
    assert.equal(admin._db.wallet_transactions.length, 1);
    assert.equal(admin._db.wallets[0].balance_cents, 467);
  });

  it('a fee that eats the whole share writes no wallet row (audit row still records it)', async () => {
    const admin = setup({ feeCents: 600 });
    const { status } = await postEvent(invoiceEvent());
    assert.equal(status, 200);
    assert.equal(admin._db.wallet_transactions.length, 0);
    assert.equal(admin._db.trifold_revenue_log[0].devan_cents, 0);
  });
});

describe('invoice.payment_succeeded — non-standard invoices never credit $4.99', () => {
  it('$0 invoice: 200, nothing logged, nothing credited', async () => {
    const admin = setup();
    const { status } = await postEvent(invoiceEvent({ id: 'in_zero', amount: 0 }));
    assert.equal(status, 200);
    assert.equal(admin._db.trifold_revenue_log.length, 0);
    assert.equal(admin._db.wallet_transactions.length, 0);
  });

  it('proration ($2.99): 200, audit row with no credit, no wallet row', async () => {
    const admin = setup();
    const { status } = await postEvent(invoiceEvent({ id: 'in_prorate', amount: 299 }));
    assert.equal(status, 200);
    assert.equal(admin._db.trifold_revenue_log.length, 1);
    assert.equal(admin._db.trifold_revenue_log[0].amount_cents, 299);
    assert.equal(admin._db.trifold_revenue_log[0].devan_cents, 0);
    assert.equal(admin._db.wallet_transactions.length, 0);
  });

  it('foreign invoice (not ours): 200, ignored', async () => {
    const admin = setup();
    const { status } = await postEvent(invoiceEvent({ id: 'in_foreign', subscription: 'sub_other', product: 'other' }));
    assert.equal(status, 200);
    assert.equal(admin._db.trifold_revenue_log.length, 0);
    assert.equal(admin._db.wallet_transactions.length, 0);
  });
});

describe('invoice.payment_succeeded — fail loudly, never swallow', () => {
  it('unreadable Stripe fee: 500, no credit, no silent gross', async () => {
    const admin = setup();
    globalThis.__FAKE_STRIPE__.chargesError = 'boom';
    const { status } = await postEvent(invoiceEvent());
    assert.equal(status, 500);
    assert.equal(admin._db.wallet_transactions.length, 0);
    assert.equal(admin._db.trifold_revenue_log.length, 0);
  });

  it('no editor user id configured: 500, no credit, audit row kept for the retry', async () => {
    const admin = setup({ editorId: null });
    const { status } = await postEvent(invoiceEvent());
    assert.equal(status, 500);
    assert.equal(admin._db.wallet_transactions.length, 0);
    assert.equal(admin._db.trifold_revenue_log.length, 1);
    assert.equal(admin._db.trifold_revenue_log[0].devan_cents, 467);
  });

  it('missing revenue log table: 500 so Stripe retries', async () => {
    const admin = setup({ missingTables: ['trifold_revenue_log'] });
    const { status } = await postEvent(invoiceEvent());
    assert.equal(status, 500);
    assert.equal(admin._db.wallet_transactions.length, 0);
  });

  it('bad signature: 400', async () => {
    setup();
    const { status } = await postEvent(invoiceEvent(), 'whsec_wrong');
    assert.equal(status, 400);
  });
});
