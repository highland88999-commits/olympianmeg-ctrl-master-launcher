// tests/ledger-write.test.mjs
// Headless tests for lib/ledger/write.js — the append-only unified
// ledger writer. Fake Supabase admin client; no network, no DB.
// Run: node tests/ledger-write.test.mjs (from the repo root).
import { appendLedger, buildLedgerRow, LEDGER_KINDS } from '../lib/ledger/write.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}
async function throwsAsync(name, fn) {
  try { await fn(); t(name, false); } catch { t(name, true); }
}

/** Minimal fake Supabase admin client over an in-memory Map. */
function makeFake({ missingTable = false, failVerify = false } = {}) {
  const store = new Map();
  const keyOf = (r) => `${r.processor}:${r.processor_reference}:${r.kind}`;
  const missingErr = () => ({ code: '42P01', message: 'relation "public.unified_ledger" does not exist' });
  return {
    _store: store,
    from(table) {
      if (table !== 'unified_ledger') throw new Error(`unexpected table ${table}`);
      const chain = {
        _eq: {},
        insert(row) {
          return {
            select() {
              return {
                single: async () => {
                  if (missingTable) return { data: null, error: missingErr() };
                  const k = keyOf(row);
                  if (store.has(k)) {
                    return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "unified_ledger_processor_ref_kind_key"' } };
                  }
                  const saved = { ...row, id: `id-${store.size + 1}`, created_at: '2026-12-10T00:00:00Z' };
                  store.set(k, saved);
                  return { data: saved, error: null };
                },
              };
            },
          };
        },
        select() { return chain; },
        eq(col, val) { chain._eq[col] = val; return chain; },
        async maybeSingle() {
          if (missingTable) return { data: null, error: missingErr() };
          if (failVerify) return { data: null, error: null };
          const k = `${chain._eq.processor}:${chain._eq.processor_reference}:${chain._eq.kind}`;
          return { data: store.get(k) || null, error: null };
        },
      };
      return chain;
    },
  };
}

const base = {
  user_id: 'user-1', surface: 'store', kind: 'payment',
  gross_cents: 9500, stripe_fee_cents: 320, platform_fee_cents: 100,
  seller_net_cents: 9080, printful_cost_cents: 5795,
  currency: 'cad', processor: 'stripe', processor_reference: 'cs_test_1',
};

// --- buildLedgerRow (pure validation) ---
t('kinds list covers all 8 kinds', LEDGER_KINDS.length === 8);
{
  const row = buildLedgerRow(base);
  t('buildLedgerRow keeps amounts + defaults status settled', row.status === 'settled' && row.gross_cents === 9500 && row.olympus_cost_cents === 0);
  t('buildLedgerRow nulls empty user_id', buildLedgerRow({ ...base, user_id: '' }).user_id === null);
  t('buildLedgerRow nulls empty reverses_reference', buildLedgerRow(base).reverses_reference === null);
}
await throwsAsync('buildLedgerRow throws on unknown kind', async () => buildLedgerRow({ ...base, kind: 'bogus' }));
await throwsAsync('buildLedgerRow throws on missing processor_reference', async () => buildLedgerRow({ ...base, processor_reference: '' }));
await throwsAsync('buildLedgerRow throws on negative amount', async () => buildLedgerRow({ ...base, gross_cents: -5 }));
await throwsAsync('buildLedgerRow throws on bad status', async () => buildLedgerRow({ ...base, status: 'nope' }));
await throwsAsync('appendLedger throws without an admin client', async () => appendLedger(null, base));

// --- fresh insert ---
{
  const fake = makeFake();
  const res = await appendLedger(fake, base);
  t('fresh insert ok, not duplicate', res.ok === true && res.duplicate === false);
  t('fresh insert returns the landed row', res.row && res.row.processor_reference === 'cs_test_1');
  t('one row stored', fake._store.size === 1);
}

// --- idempotent duplicate ---
{
  const fake = makeFake();
  await appendLedger(fake, base);
  const res = await appendLedger(fake, base);
  t('duplicate insert ok + duplicate:true', res.ok === true && res.duplicate === true);
  t('duplicate insert stores no second row', fake._store.size === 1);
  t('duplicate insert returns the original row', res.row && res.row.processor_reference === 'cs_test_1');
  // Same ref, different kind is a DIFFERENT event — it must land.
  const credit = await appendLedger(fake, { ...base, kind: 'credit', processor_reference: 'cs_test_1' });
  t('same ref + different kind lands as its own row', credit.ok === true && credit.duplicate === false && fake._store.size === 2);
}

// --- missing table ---
{
  const fake = makeFake({ missingTable: true });
  const res = await appendLedger(fake, base);
  t('missing table -> tables_missing, never a throw', res.ok === false && res.reason === 'tables_missing');
  t('missing table stores nothing', fake._store.size === 0);
}

// --- verify-landed ---
{
  const fake = makeFake({ failVerify: true });
  const res = await appendLedger(fake, base);
  t('unverifiable insert -> not_landed, not ok', res.ok === false && res.reason === 'not_landed');
}

// --- refund (reversing) row ---
{
  const fake = makeFake();
  await appendLedger(fake, base);
  const res = await appendLedger(fake, {
    ...base, kind: 'refund', processor_reference: 're_test_1',
    reverses_reference: 'cs_test_1', gross_cents: 9500, platform_fee_cents: 100,
  });
  t('refund row lands as a new row (never an edit)', res.ok === true && res.duplicate === false && fake._store.size === 2);
}

console.log(`ledger-write: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
