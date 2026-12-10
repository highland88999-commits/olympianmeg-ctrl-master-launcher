// tests/webhook-store.test.mjs
// Headless tests for lib/store/order-settle.js (the store webhook's
// flip-or-insert core) and lib/affiliates/server.js reverseAffiliateCommission
// (the refund-vs-commission rule, shared by the store + Persephone refund paths).
// Run: node tests/webhook-store.test.mjs (from the repo root).
// No browser, no real network — a fake Supabase admin stands in for the DB.
//
// What must never happen (the tests guard it):
//   - a paid session 200-acked with no order row (missing pending row);
//   - a duplicate delivery fulfilling twice (second Printful submit);
//   - a refunded sale's affiliate commission still payable by the Connect run.
import { settleStoreOrder } from '../lib/store/order-settle.js';
import { reverseAffiliateCommission } from '../lib/affiliates/server.js';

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
const storeSession = (overrides = {}) => ({
  id: 'cs_store_1',
  amount_total: 9500,
  currency: 'cad',
  shipping_details: {
    name: 'Buyer',
    address: { line1: '1 Main St', city: 'Edmonton', state: 'AB', postal_code: 'T5J 0K1', country: 'CA' },
  },
  customer_details: { email: 'buyer@example.com', name: 'Buyer' },
  metadata: {
    surface: 'store',
    product_name: 'Glitch',
    printful_product_id: '474601990',
    printful_variant_id: '12345',
    size: 'L',
    gold_applied_gold: '0',
    gold_applied_cents: '0',
  },
  ...overrides,
});

// --- settle: flip pending -> paid --------------------------------------------
{
  const admin = makeFakeAdmin({
    store_orders: [{
      id: 'ord-1', status: 'pending_payment', stripe_session_id: 'cs_store_1',
      product_name: 'Glitch', amount_cents: 9500, currency: 'cad',
    }],
  });
  const r = await settleStoreOrder(admin, storeSession());
  const row = admin.tables.store_orders[0];
  t('flip: pending -> paid', r.outcome === 'paid' && r.orderId === 'ord-1' && row.status === 'paid');
  t('flip: amount + shipping from session',
    row.amount_cents === 9500 && row.shipping?.address?.line1 === '1 Main St' && !!row.paid_at);
}

// --- settle: duplicate delivery ----------------------------------------------
{
  const admin = makeFakeAdmin({
    store_orders: [{
      id: 'ord-1', status: 'paid', stripe_session_id: 'cs_store_1',
      product_name: 'Glitch', amount_cents: 9500, printful_order_id: 'pf-1',
    }],
  });
  const r = await settleStoreOrder(admin, storeSession());
  t('duplicate: already-paid row is a duplicate',
    r.outcome === 'duplicate' && r.orderId === 'ord-1');
  t('duplicate: no second row, Printful id untouched',
    admin.tables.store_orders.length === 1 && admin.tables.store_orders[0].printful_order_id === 'pf-1');
}
{
  const admin = makeFakeAdmin({
    store_orders: [{
      id: 'ord-1', status: 'fulfilled', stripe_session_id: 'cs_store_1',
      product_name: 'Glitch', amount_cents: 9500, printful_order_id: 'pf-1',
    }],
  });
  const r = await settleStoreOrder(admin, storeSession());
  t('duplicate: already-fulfilled row is a duplicate', r.outcome === 'duplicate');
}

// --- settle: insert-if-absent --------------------------------------------------
{
  const admin = makeFakeAdmin({ store_orders: [] });
  const r = await settleStoreOrder(admin, storeSession());
  const rows = admin.tables.store_orders;
  t('insert: missing pending row is created paid', r.outcome === 'inserted' && rows.length === 1 && rows[0].status === 'paid');
  t('insert: Printful ids + size + shipping carried from session/metadata',
    rows[0].printful_product_id === '474601990' && rows[0].printful_variant_id === '12345' &&
    rows[0].size === 'L' && rows[0].shipping?.address?.city === 'Edmonton');
  // A redelivery now finds the paid row: duplicate, no second row.
  const r2 = await settleStoreOrder(admin, storeSession());
  t('insert: redelivery after insert is a duplicate',
    r2.outcome === 'duplicate' && admin.tables.store_orders.length === 1);
}
{
  const admin = makeFakeAdmin({ store_orders: [] });
  const r = await settleStoreOrder(admin, storeSession({
    metadata: { surface: 'store' },
    shipping_details: null,
    customer_details: { email: 'buyer@example.com' },
  }));
  t('insert: minimal metadata still records the order',
    r.outcome === 'inserted' && admin.tables.store_orders[0].product_name === 'Store order');
}

// --- settle: failures -----------------------------------------------------------
await tThrows('missing charged amount throws (route answers 500)',
  async () => {
    const admin = makeFakeAdmin({ store_orders: [] });
    await settleStoreOrder(admin, storeSession({ amount_total: undefined }));
  });
await tThrows('missing store_orders table throws (route answers 500)',
  async () => {
    const admin = makeFakeAdmin({ store_orders: [] });
    admin.missing.add('store_orders');
    await settleStoreOrder(admin, storeSession());
  });
await tThrows('row in unexpected status throws (never "already handled")',
  async () => {
    const admin = makeFakeAdmin({
      store_orders: [{ id: 'ord-9', status: 'cancelled', stripe_session_id: 'cs_store_1' }],
    });
    await settleStoreOrder(admin, storeSession());
  });
{
  // Concurrent insert wins first (unique stripe_session_id): the insert
  // errors, the re-read finds the paid row — a duplicate, not a failure.
  const admin = makeFakeAdmin({ store_orders: [] });
  admin.failNextInsert({
    code: '23505',
    alsoInsertRow: {
      id: 'ord-race', status: 'paid', stripe_session_id: 'cs_store_1',
      product_name: 'Glitch', amount_cents: 9500,
    },
  });
  const r = await settleStoreOrder(admin, storeSession());
  t('race: unique-violation insert resolves to duplicate',
    r.outcome === 'duplicate' && r.orderId === 'ord-race' && admin.tables.store_orders.length === 1);
}

// --- reverseAffiliateCommission --------------------------------------------------
const commissionRow = (overrides = {}) => ({
  id: 'comm-1',
  affiliate_user_id: 'aff-1',
  source: 'store',
  source_id: 'cs_store_1',
  product_key: 'pf:474601990:L',
  purchase_net_cents: 8000,
  house_margin_cents: 8000,
  commission_cents: 800,
  status: 'accrued',
  ...overrides,
});
{
  const admin = makeFakeAdmin({ aff_commissions: [commissionRow()] });
  const r = await reverseAffiliateCommission(admin, { source: 'store', source_id: 'cs_store_1' });
  const rows = admin.tables.aff_commissions;
  const orig = rows.find((x) => x.id === 'comm-1');
  const marker = rows.find((x) => x.source_id === 'refund:cs_store_1');
  t('reversal: accrued commission reversed', r.reversed === true && r.commission_cents === 800);
  t('reversal: original row pays 0 but keeps the sale record',
    orig.commission_cents === 0 && orig.purchase_net_cents === 8000 && orig.status === 'accrued');
  t('reversal: compensating marker holds the original amounts',
    !!marker && marker.commission_cents === 800 && marker.purchase_net_cents === 8000 &&
    marker.status === 'pending_cost' && marker.product_key === null);
  t('reversal: marker never counts as a payable balance',
    !rows.some((x) => x.source_id === 'refund:cs_store_1' && x.status === 'accrued'));
  // Redelivered refund: already reversed, no second marker.
  const r2 = await reverseAffiliateCommission(admin, { source: 'store', source_id: 'cs_store_1' });
  t('reversal: redelivery is already_reversed, no double marker',
    r2.reversed === false && r2.reason === 'already_reversed' &&
    rows.filter((x) => x.source_id === 'refund:cs_store_1').length === 1);
}
{
  const admin = makeFakeAdmin({ aff_commissions: [commissionRow({ status: 'pending_cost', commission_cents: 0 })] });
  const r = await reverseAffiliateCommission(admin, { source: 'store', source_id: 'cs_store_1' });
  const orig = admin.tables.aff_commissions.find((x) => x.id === 'comm-1');
  t('reversal: pending_cost row is neutralized (net zeroed so finalize can only compute 0)',
    r.reversed === true && orig.purchase_net_cents === 0 && orig.commission_cents === 0);
}
{
  const admin = makeFakeAdmin({ aff_commissions: [] });
  const r = await reverseAffiliateCommission(admin, { source: 'store', source_id: 'cs_store_1' });
  t('reversal: no commission accrued -> no_commission', r.reversed === false && r.reason === 'no_commission');
}
{
  const admin = makeFakeAdmin({
    aff_commissions: [commissionRow({ status: 'paid', commission_cents: 800 })],
  });
  const r = await reverseAffiliateCommission(admin, { source: 'store', source_id: 'cs_store_1' });
  t('reversal: already-paid commission is flagged, not silently zeroed',
    r.reversed === false && r.reason === 'already_paid' && r.commission_cents === 800 &&
    admin.tables.aff_commissions[0].commission_cents === 800);
}
{
  const admin = makeFakeAdmin({ aff_commissions: [commissionRow()] });
  admin.missing.add('aff_commissions');
  const r = await reverseAffiliateCommission(admin, { source: 'store', source_id: 'cs_store_1' });
  t('reversal: missing aff tables -> tables_missing, no throw',
    r.reversed === false && r.reason === 'tables_missing');
}

console.log(`webhook-store: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
