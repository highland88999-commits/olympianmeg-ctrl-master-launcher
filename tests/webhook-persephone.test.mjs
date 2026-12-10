// tests/webhook-persephone.test.mjs
// Headless tests for lib/persephone/order-settle.js — the Persephone
// webhook's flip-or-insert core.
// Run: node tests/webhook-persephone.test.mjs (from the repo root).
// No browser, no real network — a fake Supabase admin stands in for the DB.
//
// What must never happen (the tests guard it):
//   - a paid session 200-acked with NO ticket record anywhere (the old
//     "already handled" hole — Persephone was the worst case of it);
//   - a duplicate delivery marking or fulfilling twice;
//   - a failed fulfilment (missing DRAFT table, unbuildable metadata)
//     answered 200 instead of 500 so Stripe retries.
import { settlePersephoneOrder } from '../lib/persephone/order-settle.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}
async function tThrows(name, fn) {
  try {
    await fn();
    failed++; console.error(`FAIL: ${name} (did not throw)`);
  } catch (err) {
    passed++;
  }
}

// --- Minimal fake Supabase admin (supports the exact chains the helpers use) ---
function makeFakeAdmin(seed = {}) {
  const tables = {};
  for (const [name, rows] of Object.entries(seed)) {
    tables[name] = rows.map((r) => ({ ...r }));
  }
  const missing = new Set();
  let seq = 1;
  let failInsert = null;

  function project(row, columns) {
    if (!columns) return { ...row };
    const out = {};
    for (const c of String(columns).split(',').map((s) => s.trim()).filter(Boolean)) out[c] = row[c];
    return out;
  }

  class Q {
    constructor(tableName, op, payload, opts) {
      this.tableName = tableName; this.op = op; this.payload = payload; this.opts = opts || {};
      this.filters = []; this.columns = null; this.singleMode = null;
    }
    eq(k, v) { this.filters.push([k, v]); return this; }
    limit() { return this; }
    select(columns) { this.columns = columns; return this; }
    maybeSingle() { this.singleMode = 'maybe'; return this.exec(); }
    single() { this.singleMode = 'single'; return this.exec(); }
    then(resolve, reject) { return this.exec().then(resolve, reject); }
    exec() {
      const name = this.tableName;
      if (missing.has(name)) {
        return Promise.resolve({ data: null, error: { code: '42P01', message: `relation "public.${name}" does not exist` } });
      }
      const rows = tables[name] || (tables[name] = []);
      const match = (row) => this.filters.every(([k, v]) => row[k] === v);
      if (this.op === 'select') {
        const found = rows.filter(match).map((r) => project(r, this.columns));
        if (this.singleMode === 'maybe') return Promise.resolve({ data: found[0] || null, error: null });
        if (this.singleMode === 'single') {
          if (!found[0]) return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no rows' } });
          return Promise.resolve({ data: found[0], error: null });
        }
        return Promise.resolve({ data: found, error: null });
      }
      if (this.op === 'update') {
        const patch = this.payload;
        const updated = [];
        for (const row of rows) {
          if (!match(row)) continue;
          for (const [k, v] of Object.entries(patch)) if (v !== undefined) row[k] = v;
          updated.push(project(row, this.columns));
        }
        return Promise.resolve({ data: updated, error: null });
      }
      if (this.op === 'insert') {
        if (failInsert) {
          const f = failInsert; failInsert = null;
          if (f.alsoInsertRow) rows.push({ ...f.alsoInsertRow });
          return Promise.resolve({ data: null, error: { code: f.code, message: f.message || 'insert failed' } });
        }
        const inserted = (this.payload || []).map((r) => {
          const row = { ...r };
          if (row.id == null) row.id = `fake-${seq++}`;
          rows.push(row);
          return project(row, this.columns);
        });
        if (this.singleMode === 'single') {
          if (!inserted[0]) return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'no rows' } });
          return Promise.resolve({ data: inserted[0], error: null });
        }
        return Promise.resolve({ data: inserted, error: null });
      }
      if (this.op === 'upsert') {
        const row = { ...this.payload };
        const keys = String(this.opts.onConflict || '').split(',').map((s) => s.trim()).filter(Boolean);
        const clash = keys.length && rows.some((r) => keys.every((k) => r[k] === row[k]));
        if (clash && this.opts.ignoreDuplicates) return Promise.resolve({ data: [], error: null });
        if (clash) return Promise.resolve({ data: null, error: { code: '23505', message: 'duplicate key' } });
        if (row.id == null) row.id = `fake-${seq++}`;
        rows.push(row);
        return Promise.resolve({ data: [row], error: null });
      }
      return Promise.resolve({ data: null, error: { code: 'XX000', message: `unknown op ${this.op}` } });
    }
  }

  return {
    tables,
    missing,
    failNextInsert(err) { failInsert = err; },
    from(name) {
      return {
        update: (patch) => new Q(name, 'update', patch),
        select: (columns) => new Q(name, 'select', null).select(columns),
        insert: (rows) => new Q(name, 'insert', rows),
        upsert: (row, opts) => new Q(name, 'upsert', row, opts),
      };
    },
  };
}

// --- fixtures ---------------------------------------------------------------
const session = (overrides = {}) => ({
  id: 'cs_persephone_1',
  amount_total: 15000,
  currency: 'usd',
  customer_details: { email: 'buyer@example.com' },
  metadata: {
    surface: 'persephone',
    ticket_id: 'front',
    qty: '2',
    gold_applied_gold: '0',
    gold_applied_cents: '0',
  },
  ...overrides,
});

// --- flip pending -> paid ----------------------------------------------------
{
  const admin = makeFakeAdmin({
    persephone_orders: [{
      id: 'ord-1', ticket_id: 'front', qty: 2, total_cents: 15000, currency: 'usd',
      status: 'pending_payment', stripe_session_id: 'cs_persephone_1',
    }],
  });
  const r = await settlePersephoneOrder(admin, session());
  const row = admin.tables.persephone_orders[0];
  t('flip: pending -> paid', r.outcome === 'paid' && r.orderId === 'ord-1' && row.status === 'paid');
  t('flip: amount_paid_cents set from session', row.amount_paid_cents === 15000 && !!row.paid_at);
}

// --- duplicate delivery ------------------------------------------------------
{
  const admin = makeFakeAdmin({
    persephone_orders: [{
      id: 'ord-1', ticket_id: 'front', qty: 2, total_cents: 15000, currency: 'usd',
      status: 'paid', stripe_session_id: 'cs_persephone_1',
    }],
  });
  const r = await settlePersephoneOrder(admin, session());
  t('duplicate: already-paid row is a duplicate',
    r.outcome === 'duplicate' && r.orderId === 'ord-1' && admin.tables.persephone_orders.length === 1);
}

// --- insert-if-absent ---------------------------------------------------------
{
  const admin = makeFakeAdmin({ persephone_orders: [] });
  const r = await settlePersephoneOrder(admin, session());
  const rows = admin.tables.persephone_orders;
  t('insert: missing pending row is created paid', r.outcome === 'inserted' && rows.length === 1 && rows[0].status === 'paid');
  t('insert: ticket + qty + totals rebuilt from session metadata',
    rows[0].ticket_id === 'front' && rows[0].qty === 2 && rows[0].total_cents === 15000 &&
    rows[0].amount_paid_cents === 15000 && rows[0].currency === 'usd');
  // A redelivery now finds the paid row: duplicate, no second ticket record.
  const r2 = await settlePersephoneOrder(admin, session());
  t('insert: redelivery after insert is a duplicate',
    r2.outcome === 'duplicate' && admin.tables.persephone_orders.length === 1);
}

// --- failures: never silently 200 ---------------------------------------------
await tThrows('missing row + unknown ticket_id throws (route answers 500)',
  async () => {
    const admin = makeFakeAdmin({ persephone_orders: [] });
    await settlePersephoneOrder(admin, session({ metadata: { surface: 'persephone', ticket_id: 'balcony', qty: '2' } }));
  });
await tThrows('missing row + qty out of range throws',
  async () => {
    const admin = makeFakeAdmin({ persephone_orders: [] });
    await settlePersephoneOrder(admin, session({ metadata: { surface: 'persephone', ticket_id: 'ga', qty: '9' } }));
  });
await tThrows('missing row + no charged amount throws',
  async () => {
    const admin = makeFakeAdmin({ persephone_orders: [] });
    await settlePersephoneOrder(admin, session({ amount_total: undefined }));
  });
await tThrows('missing persephone_orders table throws (route answers 500)',
  async () => {
    const admin = makeFakeAdmin({ persephone_orders: [] });
    admin.missing.add('persephone_orders');
    await settlePersephoneOrder(admin, session());
  });
await tThrows('row in unexpected status throws (never "already handled")',
  async () => {
    const admin = makeFakeAdmin({
      persephone_orders: [{ id: 'ord-9', status: 'cancelled', stripe_session_id: 'cs_persephone_1' }],
    });
    await settlePersephoneOrder(admin, session());
  });
{
  // Concurrent insert wins first: the insert errors, the re-read finds the
  // paid row, and the delivery is a duplicate — not a failure.
  const admin = makeFakeAdmin({ persephone_orders: [] });
  admin.failNextInsert({
    code: '23505',
    alsoInsertRow: {
      id: 'ord-race', status: 'paid', stripe_session_id: 'cs_persephone_1',
      ticket_id: 'front', qty: 2, total_cents: 15000,
    },
  });
  const r = await settlePersephoneOrder(admin, session());
  t('race: concurrent insert resolves to duplicate',
    r.outcome === 'duplicate' && r.orderId === 'ord-race' && admin.tables.persephone_orders.length === 1);
}

console.log(`webhook-persephone: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
