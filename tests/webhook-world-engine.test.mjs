// tests/webhook-world-engine.test.mjs
// Headless tests for the World Engine webhook fix (R13):
// - Affiliate commission is computed on session.amount_total (the money
//   actually charged, after any gold discount), not the full tier price.
// - The Aether credit is an atomic increment (compare-and-swap loop):
//   concurrent purchases for the same user can no longer lose a credit.
// - REVERSE ON REFUND (Merlin's decision, Dec 10): charge.refunded
//   reverses the affiliate commission for the purchase; the Aether credit
//   itself is NOT revoked (a separate, undecided question).
// - The signature requirement is not regressed: a missing secret is 503,
//   a bad signature is 400, unsigned payloads are never fulfilled.
//
// Same test-only loader pattern as tests/webhook-trifold.test.mjs, plus a
// redirect for '@/lib/world-engine/server' (getAdminClient has no test
// hook, so the loader answers it with a stub that returns the fake admin
// from globalThis). 'stripe' is answered by an in-memory fake (real HMAC
// verification, scripted payment intents / charges / sessions).
// No network, no real money.
// Run: node --test tests/webhook-world-engine.test.mjs (from the repo root).
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createHmac } from 'node:crypto';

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

// getAdminClient has no test hook, so the loader answers the whole
// world-engine server module with a stub that returns the fake admin.
const WE_SERVER_STUB = `
export async function getAdminClient() { return globalThis.__WE_FAKE_ADMIN__ || null; }
export async function getUserFromRequest() { return { error: 'Not stubbed.', status: 500 }; }
`;

const NEXT_SERVER_URL = new URL('../node_modules/next/server.js', import.meta.url).href;
const loaderSource = [
  'export async function resolve(specifier, context, nextResolve) {',
  "  if (specifier === 'stripe') {",
  '    return { url: ' + JSON.stringify('data:text/javascript;base64,' + Buffer.from(FAKE_STRIPE_SOURCE).toString('base64')) + ', shortCircuit: true };',
  '  }',
  "  if (specifier === '@/lib/world-engine/server') {",
  '    return { url: ' + JSON.stringify('data:text/javascript;base64,' + Buffer.from(WE_SERVER_STUB).toString('base64')) + ', shortCircuit: true };',
  '  }',
  "  if (specifier === 'next/server') {",
  '    return { url: ' + JSON.stringify(NEXT_SERVER_URL) + ', shortCircuit: true };',
  '  }',
  '  return nextResolve(specifier, context);',
  '}',
].join('\n');
register('./alias-loader.mjs', import.meta.url);
register('data:text/javascript;base64,' + Buffer.from(loaderSource).toString('base64'));

const { POST } = await import('../app/api/world-engine/webhooks/stripe/route.js');

// --- in-memory Supabase stand-in (same shape as webhook-trifold.test.mjs) ---
const UNIQUE_KEYS = {
  world_engine_events: [['id']],
  world_engine_credits: [['user_id']],
  aff_commissions: [['source', 'source_id']],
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
const SECRET = 'whsec_we_test';
process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
process.env.STRIPE_WE_WEBHOOK_SECRET = SECRET;
delete process.env.STRIPE_WEBHOOK_SECRET;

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
  const type = res.headers?.get?.('content-type') || '';
  if (type.includes('application/json')) return { status: res.status, body: await res.json() };
  return { status: res.status, body: await res.text() };
}

let evtN = 0;
// Tier aether-1000: 1000 tokens for $19.99. This session was charged
// $14.99 after a $5.00 gold discount — the commission must be computed
// on $14.99, not $19.99.
const SESSION = {
  id: 'cs_we_1',
  payment_status: 'paid',
  payment_intent: 'pi_we_1',
  amount_total: 1499,
  customer_details: { email: 'buyer@example.com' },
  client_reference_id: 'user_1',
  metadata: { supabase_user_id: 'user_1', world_engine_tier: 'aether-1000', gold_applied_cents: '500' },
};

function sessionEvent({ session = SESSION, eventId = null, type = 'checkout.session.completed' } = {}) {
  return { id: eventId || `evt_we_${++evtN}`, type, data: { object: session } };
}

function setup({ missingTables = [] } = {}) {
  const admin = makeFakeAdmin({
    world_engine_events: [],
    world_engine_credits: [],
    aff_referrals: [{ referred_user_id: 'user_1', affiliate_user_id: 'aff_1' }],
    aff_commissions: [],
  }, missingTables);
  globalThis.__WE_FAKE_ADMIN__ = admin;
  globalThis.__FAKE_STRIPE__ = {
    paymentIntents: {
      pi_we_1: { id: 'pi_we_1', charges: { data: [{ balance_transaction: { fee: 45 } }] } },
      pi_we_a: { id: 'pi_we_a', charges: { data: [{ balance_transaction: { fee: 60 } }] } },
      pi_we_b: { id: 'pi_we_b', charges: { data: [{ balance_transaction: { fee: 60 } }] } },
    },
    charges: { ch_we_r: { id: 'ch_we_r', payment_intent: 'pi_we_1' } },
    sessions: { cs_we_1: SESSION },
    refundCalls: [],
  };
  return admin;
}

function credits(admin) {
  return admin._db.world_engine_credits.find((r) => r.user_id === 'user_1');
}

beforeEach(() => { evtN = 0; });

describe('paid checkout — commission on amount_total, atomic credit', () => {
  it('credits the tier tokens and accrues commission on the charged amount, not the tier price', async () => {
    const admin = setup();
    const { status, body } = await postEvent(sessionEvent());
    assert.equal(status, 200);
    assert.equal(body.received, true);
    assert.equal(credits(admin).tokens, 1000);
    assert.equal(admin._db.world_engine_events.length, 1);
    // Net on the charged $14.99 minus 45c fee = 1454c; house margin 100%;
    // affiliate 10% -> 145c. On the full $19.99 tier price it would be 195c.
    assert.equal(admin._db.aff_commissions.length, 1);
    const c = admin._db.aff_commissions[0];
    assert.equal(c.source, 'world-engine');
    assert.equal(c.source_id, 'cs_we_1');
    assert.equal(c.purchase_net_cents, 1454);
    assert.equal(c.commission_cents, 145);
    assert.equal(c.status, 'accrued');
  });

  it('redelivery (same event id) is duplicate:true and credits once', async () => {
    const admin = setup();
    const ev = sessionEvent();
    assert.equal((await postEvent(ev)).status, 200);
    const again = await postEvent(ev);
    assert.equal(again.body.duplicate, true);
    assert.equal(credits(admin).tokens, 1000);
    assert.equal(admin._db.aff_commissions.length, 1);
  });

  it('two concurrent purchases for the same user both land (no lost credit)', async () => {
    const admin = setup();
    const sessionA = { ...SESSION, id: 'cs_we_a', payment_intent: 'pi_we_a', amount_total: 1999 };
    const sessionB = { ...SESSION, id: 'cs_we_b', payment_intent: 'pi_we_b', amount_total: 1999 };
    globalThis.__FAKE_STRIPE__.sessions.cs_we_a = sessionA;
    globalThis.__FAKE_STRIPE__.sessions.cs_we_b = sessionB;
    const [a, b] = await Promise.all([
      postEvent(sessionEvent({ session: sessionA, eventId: 'evt_we_a' })),
      postEvent(sessionEvent({ session: sessionB, eventId: 'evt_we_b' })),
    ]);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(credits(admin).tokens, 2000);
    assert.equal(admin._db.world_engine_events.length, 2);
    assert.equal(admin._db.aff_commissions.length, 2);
  });

  it('unpaid session is acknowledged, nothing credited', async () => {
    const admin = setup();
    const { status, body } = await postEvent(sessionEvent({
      session: { ...SESSION, payment_status: 'unpaid' },
    }));
    assert.equal(status, 200);
    assert.equal(body.pending_payment, true);
    assert.equal(admin._db.world_engine_credits.length, 0);
  });
});

describe('failure paths — 500 retries, signature still required', () => {
  it('missing credits table: 500 and the event claim is released for retry', async () => {
    const admin = setup({ missingTables: ['world_engine_credits'] });
    const { status } = await postEvent(sessionEvent());
    assert.equal(status, 500);
    assert.equal(admin._db.world_engine_events.length, 0);
    assert.equal(admin._db.world_engine_credits.length, 0);
  });

  it('bad signature: 400, nothing credited', async () => {
    const admin = setup();
    const { status } = await postEvent(sessionEvent(), 'whsec_wrong');
    assert.equal(status, 400);
    assert.equal(admin._db.world_engine_credits.length, 0);
  });

  it('missing webhook secret: 503, nothing credited', async () => {
    const admin = setup();
    delete process.env.STRIPE_WE_WEBHOOK_SECRET;
    try {
      const { status } = await postEvent(sessionEvent());
      assert.equal(status, 503);
    } finally {
      process.env.STRIPE_WE_WEBHOOK_SECRET = SECRET;
    }
    assert.equal(admin._db.world_engine_credits.length, 0);
  });
});

describe('refund — commission reversed, Aether not revoked', () => {
  async function purchase() {
    const admin = setup();
    await postEvent(sessionEvent());
    return admin;
  }

  it('charge.refunded reverses the commission but keeps the Aether credit', async () => {
    const admin = await purchase();
    assert.equal(admin._db.aff_commissions[0].status, 'accrued');
    const { status, body } = await postEvent({
      id: 'evt_we_ref_1',
      type: 'charge.refunded',
      data: { object: { id: 'ch_we_r' } },
    });
    assert.equal(status, 200);
    assert.equal(body.refund.handled, true);
    assert.equal(body.refund.commissionsReversed, 1);
    assert.equal(body.refund.commissionsAlreadyPaid, 0);
    // Shared helper: the original row keeps status 'accrued' but pays 0
    // (net preserved for audit); a compensating marker row holds the
    // reversed amounts and is never payable.
    assert.equal(admin._db.aff_commissions.length, 2);
    const original = admin._db.aff_commissions.find((c) => c.source_id === 'cs_we_1');
    const marker = admin._db.aff_commissions.find((c) => c.source_id === 'refund:cs_we_1');
    assert.equal(original.status, 'accrued');
    assert.equal(original.commission_cents, 0);
    assert.equal(original.purchase_net_cents, 1454);
    assert.equal(marker.status, 'pending_cost');
    assert.equal(marker.commission_cents, 145);
    assert.equal(marker.purchase_net_cents, 1454);
    assert.equal(credits(admin).tokens, 1000);
  });

  it('refund redelivery is a no-op (commission stays reversed)', async () => {
    const admin = await purchase();
    const refundEv = { id: 'evt_we_ref_1', type: 'charge.refunded', data: { object: { id: 'ch_we_r' } } };
    await postEvent(refundEv);
    const again = await postEvent(refundEv);
    assert.equal(again.status, 200);
    assert.equal(admin._db.aff_commissions.length, 2);
    assert.equal(admin._db.aff_commissions.find((c) => c.source_id === 'cs_we_1').commission_cents, 0);
    assert.equal(credits(admin).tokens, 1000);
  });

  it('refund for a foreign charge is ignored, commission untouched', async () => {
    const admin = await purchase();
    globalThis.__FAKE_STRIPE__.charges.ch_other = { id: 'ch_other', payment_intent: 'pi_other' };
    const { status, body } = await postEvent({
      id: 'evt_we_ref_2',
      type: 'charge.refunded',
      data: { object: { id: 'ch_other' } },
    });
    assert.equal(status, 200);
    assert.equal(body.refund.handled, false);
    assert.equal(admin._db.aff_commissions[0].status, 'accrued');
    assert.equal(credits(admin).tokens, 1000);
  });
});
