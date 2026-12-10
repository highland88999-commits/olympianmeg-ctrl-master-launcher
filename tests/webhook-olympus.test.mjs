// tests/webhook-olympus.test.mjs
// Headless tests for lib/olympus/settle.js — the Olympus merch order
// settlement shared by /api/olympus/webhook and /api/olympus/checkout/confirm.
// Run: node tests/webhook-olympus.test.mjs (from the repo root).
// No browser, no real network — a fake Supabase admin stands in for the DB.
//
// What must never happen (the tests guard it):
//   - a paid session 200-acked with no order row (missing pending row);
//   - a duplicate delivery flipping or fulfilling twice;
//   - a failed fulfilment (missing table, unbuildable metadata) answered 200.
import {
  settleOlympusOrder,
  encodeOlympusItems,
  decodeOlympusItems,
  olympusOrderNote,
  OLYMPUS_FULFILMENT_MARKER,
} from '../lib/olympus/settle.js';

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
  id: 'cs_olympus_1',
  amount_total: 18000,
  currency: 'cad',
  customer_details: { email: 'buyer@example.com', name: 'Buyer' },
  metadata: {
    surface: 'olympus',
    items: '474601990:L:2',
    total_cents: '19000',
    currency: 'cad',
    gold_applied_gold: '1000',
    gold_applied_cents: '1000',
  },
  ...overrides,
});

// --- encode / decode --------------------------------------------------------
{
  const lines = [
    { productId: 474601990, name: 'Glitch', size: 'L', qty: 2, unitCents: 9500, lineTotalCents: 19000 },
    { productId: 417458407, name: 'Rose Gold Hoodie', size: 'M', qty: 1, unitCents: 9500, lineTotalCents: 9500 },
  ];
  const spec = encodeOlympusItems(lines);
  t('encode: compact spec', spec === '474601990:L:2;417458407:M:1');
  const back = decodeOlympusItems(spec);
  t('decode: round-trips lines',
    back && back.length === 2 && back[0].name === 'Glitch' && back[0].qty === 2 &&
    back[1].name === 'Rose Gold Hoodie' && back[1].lineTotalCents === 9500);
  t('decode: unknown product keeps id/size/qty',
    (() => {
      const d = decodeOlympusItems('999999999:S:1');
      return d && d.length === 1 && d[0].productId === 999999999 && d[0].size === 'S' && !d[0].name;
    })());
  t('decode: malformed spec is null',
    decodeOlympusItems('') === null && decodeOlympusItems('474601990:L') === null &&
    decodeOlympusItems('474601990:L:0') === null && decodeOlympusItems(null) === null);
  const note = olympusOrderNote({ gold_applied_gold: '1000', gold_applied_cents: '1000' });
  t('note: marker + gold note, <= 500 chars',
    note.includes(OLYMPUS_FULFILMENT_MARKER) && note.includes('Gold applied') && note.length <= 500);
}

// --- flip pending -> paid ----------------------------------------------------
{
  const admin = makeFakeAdmin({
    olympus_orders: [{
      id: 'ord-1', customer_name: 'card checkout', customer_email: '', items: [],
      total_cents: 19000, currency: 'cad', status: 'pending_payment',
      stripe_session_id: 'cs_olympus_1', customer_notes: 'Gold applied: 1,000 gold (-$10.00).',
    }],
  });
  const r = await settleOlympusOrder(admin, session());
  const row = admin.tables.olympus_orders[0];
  t('flip: pending -> paid', r.outcome === 'paid' && r.orderId === 'ord-1' && row.status === 'paid');
  t('flip: keeps server-priced total (not charged amount)', row.total_cents === 19000);
  t('flip: fills buyer email from session', row.customer_email === 'buyer@example.com');
  t('flip: note carries fulfilment marker', String(row.customer_notes).includes(OLYMPUS_FULFILMENT_MARKER));
}

// --- duplicate delivery ------------------------------------------------------
{
  const admin = makeFakeAdmin({
    olympus_orders: [{
      id: 'ord-1', customer_name: 'card checkout', customer_email: 'buyer@example.com',
      total_cents: 19000, currency: 'cad', status: 'paid',
      stripe_session_id: 'cs_olympus_1', customer_notes: 'ORIGINAL NOTE',
    }],
  });
  const r = await settleOlympusOrder(admin, session());
  const row = admin.tables.olympus_orders[0];
  t('duplicate: already-paid row is a duplicate, not a re-flip',
    r.outcome === 'duplicate' && r.orderId === 'ord-1');
  t('duplicate: row untouched', row.customer_notes === 'ORIGINAL NOTE' && admin.tables.olympus_orders.length === 1);
}

// --- insert-if-absent ---------------------------------------------------------
{
  const admin = makeFakeAdmin({ olympus_orders: [] });
  const r = await settleOlympusOrder(admin, session());
  const rows = admin.tables.olympus_orders;
  t('insert: missing pending row is created paid', r.outcome === 'inserted' && rows.length === 1 && rows[0].status === 'paid');
  t('insert: items rebuilt from metadata spec',
    Array.isArray(rows[0].items) && rows[0].items[0].name === 'Glitch' && rows[0].items[0].qty === 2);
  t('insert: total from metadata (server-priced), email from session',
    rows[0].total_cents === 19000 && rows[0].customer_email === 'buyer@example.com');
  t('insert: note carries fulfilment marker', String(rows[0].customer_notes).includes(OLYMPUS_FULFILMENT_MARKER));
  // A redelivery now finds the paid row: duplicate, no second row.
  const r2 = await settleOlympusOrder(admin, session());
  t('insert: redelivery after insert is a duplicate',
    r2.outcome === 'duplicate' && admin.tables.olympus_orders.length === 1);
}
{
  const admin = makeFakeAdmin({ olympus_orders: [] });
  const r = await settleOlympusOrder(admin, session({
    metadata: { surface: 'olympus', items: '999999999:S:1', total_cents: '9500', currency: 'cad' },
  }));
  t('insert: unknown product id still records the order',
    r.outcome === 'inserted' && admin.tables.olympus_orders[0].items[0].productId === 999999999);
}

// --- failures: never silently 200 ---------------------------------------------
await tThrows('missing row + unbuildable metadata throws (route answers 500)',
  async () => {
    const admin = makeFakeAdmin({ olympus_orders: [] });
    await settleOlympusOrder(admin, session({ metadata: { surface: 'olympus' } }));
  });
await tThrows('missing olympus_orders table throws (route answers 500)',
  async () => {
    const admin = makeFakeAdmin({ olympus_orders: [] });
    admin.missing.add('olympus_orders');
    await settleOlympusOrder(admin, session());
  });
await tThrows('row in unexpected status throws (never "already handled")',
  async () => {
    const admin = makeFakeAdmin({
      olympus_orders: [{
        id: 'ord-9', status: 'cancelled', stripe_session_id: 'cs_olympus_1', total_cents: 19000,
      }],
    });
    await settleOlympusOrder(admin, session());
  });
await tThrows('missing session id throws',
  async () => {
    const admin = makeFakeAdmin({ olympus_orders: [] });
    await settleOlympusOrder(admin, {});
  });
{
  // Concurrent insert wins first: the insert errors, the re-read finds the
  // paid row, and the delivery is a duplicate — not a failure.
  const admin = makeFakeAdmin({ olympus_orders: [] });
  admin.failNextInsert({
    code: '23505',
    alsoInsertRow: {
      id: 'ord-race', status: 'paid', stripe_session_id: 'cs_olympus_1',
      total_cents: 19000, currency: 'cad',
    },
  });
  const r = await settleOlympusOrder(admin, session());
  t('race: concurrent insert resolves to duplicate',
    r.outcome === 'duplicate' && r.orderId === 'ord-race' && admin.tables.olympus_orders.length === 1);
}

console.log(`webhook-olympus: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
