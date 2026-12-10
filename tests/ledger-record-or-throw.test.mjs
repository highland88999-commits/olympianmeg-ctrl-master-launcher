// tests/ledger-record-or-throw.test.mjs — recordLedgerOrThrow (Dec 10, 2026).
// The webhook ledger helper: throws (→ 500, Stripe retries) on real write
// failures, but logs loudly and CONTINUES on tables_missing — the
// unified-ledger migration (supabase/ledger.sql) has not run yet, and
// failing every payment webhook until an un-scheduled dashboard step
// happens would break all paid fulfilment.
// Run: node tests/ledger-record-or-throw.test.mjs (from the repo root).
// No browser, no network — a fake Supabase admin stands in for the DB.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { appendLedger, recordLedgerOrThrow } from '../lib/ledger/write.js';

const LANDED = { id: 'row-1', processor: 'stripe', processor_reference: 'sess_1', kind: 'payment' };

function makeFakeAdmin(mode) {
  return {
    from(table) {
      if (table !== 'unified_ledger') throw new Error(`unexpected table ${table}`);
      return {
        insert() { return this; },
        select() { return this; },
        eq() { return this; },
        async single() {
          if (mode === 'tables_missing') {
            return { data: null, error: { code: '42P01', message: 'relation "public.unified_ledger" does not exist' } };
          }
          if (mode === 'write_failed') {
            return { data: null, error: { code: 'XX000', message: 'boom' } };
          }
          if (mode === 'duplicate') {
            return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
          }
          return { data: LANDED, error: null };
        },
        async maybeSingle() {
          if (mode === 'not_landed') return { data: null, error: null };
          return { data: LANDED, error: null };
        },
      };
    },
  };
}

const ENTRY = {
  user_id: 'u1', surface: 'store', kind: 'payment',
  gross_cents: 1000, processor: 'stripe', processor_reference: 'sess_1', status: 'settled',
};

describe('recordLedgerOrThrow', () => {
  it('returns the append result on a fresh row', async () => {
    const res = await recordLedgerOrThrow(makeFakeAdmin('ok'), ENTRY);
    assert.equal(res.ok, true);
    assert.equal(res.duplicate, false);
  });

  it('returns the append result on a duplicate (no throw)', async () => {
    const res = await recordLedgerOrThrow(makeFakeAdmin('duplicate'), ENTRY);
    assert.equal(res.ok, true);
    assert.equal(res.duplicate, true);
  });

  it('logs and CONTINUES on tables_missing (migration not run yet)', async () => {
    const res = await recordLedgerOrThrow(makeFakeAdmin('tables_missing'), ENTRY);
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'tables_missing');
  });

  it('throws on a real write failure (caller answers 500, Stripe retries)', async () => {
    await assert.rejects(
      recordLedgerOrThrow(makeFakeAdmin('write_failed'), ENTRY),
      /Ledger write failed \(write_failed\)/,
    );
  });

  it('throws when the row cannot be re-read after insert', async () => {
    await assert.rejects(
      recordLedgerOrThrow(makeFakeAdmin('not_landed'), ENTRY),
      /Ledger write failed \(not_landed\)/,
    );
  });

  it('throws on invalid input (caller bug, fail fast)', async () => {
    await assert.rejects(
      recordLedgerOrThrow(makeFakeAdmin('ok'), { ...ENTRY, kind: 'nope' }),
      /Ledger kind is required/,
    );
  });

  it('appendLedger itself still reports tables_missing without throwing', async () => {
    const res = await appendLedger(makeFakeAdmin('tables_missing'), ENTRY);
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'tables_missing');
  });
});
