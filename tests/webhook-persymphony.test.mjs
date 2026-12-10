// tests/webhook-persymphony.test.mjs
// Headless tests for the PerSymphony ticket fixes (R12):
// - Inventory claim is atomic (compare-and-swap loop): two concurrent
//   deliveries can never both mint against the same stale sold_count.
//   With stock for exactly one order, the loser refunds instead of
//   double-minting; inventory always matches the tickets minted.
// - REVERSE ON REFUND (Merlin's decision, Dec 10): charge.refunded
//   reverses the affiliate commission accrued for the session, so the
//   Connect payout run never pays a referrer for refunded money.
// - The free-claim route shares the same atomic claim.
//
// Same test-only loader pattern as tests/webhook-trifold.test.mjs: 'stripe'
// is answered by an in-memory fake (real HMAC verification, scripted
// charges / payment intents / sessions), '@/...' by the alias loader.
// No network, no real money.
// Run: node --test tests/webhook-persymphony.test.mjs (from the repo root).
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createHmac } from 'node:crypto';
import { __setServiceClientForTests } from '../lib/economy/supabase.js';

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

const { POST } = await import('../app/api/persymphony/tickets/webhook/route.js');
const { POST: claimPOST } = await import('../app/api/persymphony/tickets/claim/route.js');

// --- in-memory Supabase stand-in (same shape as webhook-trifold.test.mjs) ---
const UNIQUE_KEYS = {
  aff_commissions: [['source', 'source_id']],
  ps_tickets: [['ticket_number']],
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
const SECRET = 'whsec_ps_test';
process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
process.env.STRIPE_PERSYMPHONY_WEBHOOK_SECRET = SECRET;
delete process.env.STRIPE_WEBHOOK_SECRET;

function sign(payload, secret = SECRET) {
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', secret).update(`${t}.${payload}`, 'utf8').digest('hex');
  return `t=${t},v1=${v1}`;
}

async function readRes(res) {
  if (res && typeof res.json === 'function') {
    const type = res.headers?.get?.('content-type') || '';
    if (type.includes('application/json')) return { status: res.status, body: await res.json() };
    return { status: res.status, body: await res.text() };
  }
  return { status: res?.status ?? 0, body: res?.body ?? null };
}

async function postEvent(event, secret = SECRET) {
  const payload = JSON.stringify(event);
  const res = await POST({
    text: async () => payload,
    headers: { get: (n) => (String(n).toLowerCase() === 'stripe-signature' ? sign(payload, secret) : null) },
  });
  return readRes(res);
}

async function postClaim(body) {
  const res = await claimPOST({ json: async () => body });
  return readRes(res);
}

let evtN = 0;
const SESSION = {
  id: 'cs_1',
  payment_status: 'paid',
  payment_intent: 'pi_1',
  amount_total: 4000,
  customer_details: { email: 'buyer@example.com' },
  metadata: {
    surface: 'persymphony-tickets',
    show_id: 'show_1',
    tier_id: 'tier_1',
    quantity: '2',
    buyer_name: 'Buyer',
    buyer_user_id: 'buyer_1',
  },
};

function sessionEvent({ session = SESSION, eventId = null, type = 'checkout.session.completed' } = {}) {
  return { id: eventId || `evt_cs_${++evtN}`, type, data: { object: session } };
}

function setup({ missingTables = [] } = {}) {
  const admin = makeFakeAdmin({
    ps_shows: [{ id: 'show_1', status: 'published' }],
    ps_ticket_tiers: [
      { id: 'tier_1', show_id: 'show_1', price_cents: 2000, quantity: 2, sold_count: 0 },
      { id: 'tier_free', show_id: 'show_1', price_cents: 0, quantity: 5, sold_count: 0 },
      { id: 'tier_exact', show_id: 'show_1', price_cents: 0, quantity: 2, sold_count: 0 },
    ],
    ps_tickets: [],
    aff_referrals: [{ referred_user_id: 'buyer_1', affiliate_user_id: 'aff_1' }],
    aff_commissions: [],
  }, missingTables);
  __setServiceClientForTests(admin);
  globalThis.__FAKE_STRIPE__ = {
    paymentIntents: { pi_1: { id: 'pi_1', charges: { data: [{ balance_transaction: { fee: 120 } }] } } },
    charges: { ch_r: { id: 'ch_r', payment_intent: 'pi_1' } },
    sessions: { cs_1: SESSION },
    refundCalls: [],
  };
  return admin;
}

function tier(admin, id) {
  return admin._db.ps_ticket_tiers.find((t) => t.id === id);
}

beforeEach(() => { evtN = 0; });

describe('webhook — paid checkout mints tickets + accrues commission', () => {
  it('issues qty tickets, advances sold_count, accrues per-ticket commission', async () => {
    const admin = setup();
    const { status, body } = await postEvent(sessionEvent());
    assert.equal(status, 200);
    assert.equal(body.issued, 2);
    assert.equal(admin._db.ps_tickets.length, 2);
    assert.equal(tier(admin, 'tier_1').sold_count, 2);
    assert.ok(admin._db.ps_tickets.every((t) => t.stripe_session_id === 'cs_1' && t.status === 'valid'));
    // Per ticket: gross 2000, fee 60 -> net 1940; house margin 10% -> 194;
    // affiliate 10% of margin -> 19c each.
    assert.equal(admin._db.aff_commissions.length, 2);
    assert.ok(admin._db.aff_commissions.every((c) => c.status === 'accrued' && c.commission_cents === 19));
  });

  it('redelivery is already:true and mints nothing new', async () => {
    const admin = setup();
    const ev = sessionEvent();
    assert.equal((await postEvent(ev)).body.issued, 2);
    const again = await postEvent(ev);
    assert.equal(again.body.already, true);
    assert.equal(admin._db.ps_tickets.length, 2);
    assert.equal(tier(admin, 'tier_1').sold_count, 2);
    assert.equal(admin._db.aff_commissions.length, 2);
  });

  it('unpaid session is ignored, no tickets', async () => {
    const admin = setup();
    const { status, body } = await postEvent(sessionEvent({
      session: { ...SESSION, payment_status: 'unpaid' },
    }));
    assert.equal(status, 200);
    assert.equal(body.ignored, true);
    assert.equal(admin._db.ps_tickets.length, 0);
    assert.equal(tier(admin, 'tier_1').sold_count, 0);
  });

  it('bad signature: 400', async () => {
    setup();
    const { status } = await postEvent(sessionEvent(), 'whsec_wrong');
    assert.equal(status, 400);
  });

  it('missing tier table: 500 so Stripe retries', async () => {
    setup({ missingTables: ['ps_ticket_tiers'] });
    const { status } = await postEvent(sessionEvent());
    assert.equal(status, 500);
  });
});

describe('webhook — concurrent double delivery cannot double-mint the same stock', () => {
  it('exact stock (2 left, 2 ordered): one issues, the other refunds; inventory matches tickets', async () => {
    const admin = setup();
    const [a, b] = await Promise.all([
      postEvent(sessionEvent({ eventId: 'evt_a' })),
      postEvent(sessionEvent({ eventId: 'evt_b' })),
    ]);
    const issued = [a, b].filter((r) => r.body.issued === 2);
    const refunded = [a, b].filter((r) => r.body.refunded === true);
    assert.equal(issued.length, 1);
    assert.equal(refunded.length, 1);
    assert.equal(refunded[0].body.reason, 'sold_out_race');
    assert.equal(admin._db.ps_tickets.length, 2);
    assert.equal(tier(admin, 'tier_1').sold_count, 2);
    assert.equal(globalThis.__FAKE_STRIPE__.refundCalls.length, 1);
  });
});

describe('webhook — refund reverses tickets, inventory, AND commission', () => {
  async function mintTwo() {
    const admin = setup();
    await postEvent(sessionEvent());
    return admin;
  }

  it('charge.refunded: tickets refunded, inventory released, commission reversed', async () => {
    const admin = await mintTwo();
    assert.equal(admin._db.aff_commissions.length, 2);
    const { status, body } = await postEvent({
      id: 'evt_ref_1',
      type: 'charge.refunded',
      data: { object: { id: 'ch_r' } },
    });
    assert.equal(status, 200);
    assert.equal(body.refund.handled, true);
    assert.equal(body.refund.refunded, 2);
    assert.equal(body.refund.commissionsReversed, 2);
    assert.equal(body.refund.commissionsAlreadyPaid, 0);
    assert.ok(admin._db.ps_tickets.every((t) => t.status === 'refunded'));
    assert.equal(tier(admin, 'tier_1').sold_count, 0);
    // Shared helper: the original rows keep status 'accrued' but pay 0
    // (net/margin preserved for audit); a compensating marker row per
    // ticket holds the reversed amounts and is never payable.
    const originals = admin._db.aff_commissions.filter((c) => !c.source_id.startsWith('refund:'));
    const markers = admin._db.aff_commissions.filter((c) => c.source_id.startsWith('refund:'));
    assert.equal(originals.length, 2);
    assert.equal(markers.length, 2);
    assert.ok(originals.every((c) => c.status === 'accrued' && c.commission_cents === 0 && c.purchase_net_cents === 1940 && c.house_margin_cents === 194));
    assert.ok(markers.every((c) => c.status === 'pending_cost' && c.commission_cents === 19 && c.purchase_net_cents === 1940));
    assert.ok(admin._db.aff_commissions.every((c) => c.status !== 'accrued' || c.commission_cents === 0));
  });

  it('refund redelivery: no double release, commission stays reversed', async () => {
    const admin = await mintTwo();
    const refundEv = { id: 'evt_ref_1', type: 'charge.refunded', data: { object: { id: 'ch_r' } } };
    await postEvent(refundEv);
    const again = await postEvent(refundEv);
    assert.equal(again.status, 200);
    assert.equal(tier(admin, 'tier_1').sold_count, 0);
    assert.equal(admin._db.aff_commissions.length, 4);
    assert.equal(admin._db.aff_commissions.filter((c) => c.source_id.startsWith('refund:')).length, 2);
    assert.ok(admin._db.aff_commissions.every((c) => c.status !== 'accrued' || c.commission_cents === 0));
  });

  it('refund for a foreign charge is ignored, commission untouched', async () => {
    const admin = await mintTwo();
    globalThis.__FAKE_STRIPE__.charges.ch_other = { id: 'ch_other', payment_intent: 'pi_other' };
    const { status, body } = await postEvent({
      id: 'evt_ref_2',
      type: 'charge.refunded',
      data: { object: { id: 'ch_other' } },
    });
    assert.equal(status, 200);
    assert.equal(body.refund.handled, false);
    assert.ok(admin._db.aff_commissions.every((c) => c.status === 'accrued'));
    assert.equal(tier(admin, 'tier_1').sold_count, 2);
  });
});

describe('claim route — free tickets share the atomic claim', () => {
  it('claims free tickets and is idempotent on claim_key', async () => {
    const admin = setup();
    const body = { show_id: 'show_1', tier_id: 'tier_free', quantity: 2, buyer_name: 'Free', claim_key: 'key-1' };
    const first = await postClaim(body);
    assert.equal(first.status, 200);
    assert.equal(first.body.tickets.length, 2);
    assert.equal(tier(admin, 'tier_free').sold_count, 2);
    const again = await postClaim(body);
    assert.equal(again.body.already, true);
    assert.equal(again.body.tickets.length, 2);
    assert.equal(admin._db.ps_tickets.length, 2);
  });

  it('concurrent claims on exact stock: one wins, the other 409s; inventory matches', async () => {
    const admin = setup();
    const [a, b] = await Promise.all([
      postClaim({ show_id: 'show_1', tier_id: 'tier_exact', quantity: 2, buyer_name: 'A', claim_key: 'key-a' }),
      postClaim({ show_id: 'show_1', tier_id: 'tier_exact', quantity: 2, buyer_name: 'B', claim_key: 'key-b' }),
    ]);
    const ok = [a, b].filter((r) => r.status === 200);
    const conflict = [a, b].filter((r) => r.status === 409);
    assert.equal(ok.length, 1);
    assert.equal(conflict.length, 1);
    assert.equal(admin._db.ps_tickets.length, 2);
    assert.equal(tier(admin, 'tier_exact').sold_count, 2);
  });

  it('paid tier via claim is rejected', async () => {
    setup();
    const res = await postClaim({ show_id: 'show_1', tier_id: 'tier_1', quantity: 1, claim_key: 'key-paid' });
    assert.equal(res.status, 400);
  });
});
