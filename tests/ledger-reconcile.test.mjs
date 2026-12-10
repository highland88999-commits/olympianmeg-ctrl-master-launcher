// tests/ledger-reconcile.test.mjs
// Headless tests for lib/ledger/reconcile.js — the pure Stripe-vs-Supabase
// reconciliation helper. Fake data only; never calls the Stripe API.
// Run: node tests/ledger-reconcile.test.mjs (from the repo root).
import { reconcileLedger, MISMATCH_CLASSES } from '../lib/ledger/reconcile.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

t('six mismatch classes exist', MISMATCH_CLASSES.length === 6);

const stripe = (ref, amount, status = 'paid') => ({ processor: 'stripe', ref, amount, status });
const pay = (ref, gross, extra = {}) => ({ processor: 'stripe', processor_reference: ref, kind: 'payment', gross_cents: gross, ...extra });
const credit = (ref, gross) => ({ processor: 'stripe', processor_reference: ref, kind: 'credit', gross_cents: gross });
const debit = (ref, gross) => ({ processor: 'stripe', processor_reference: ref, kind: 'debit', gross_cents: gross });
const payout = (ref, gross) => ({ processor: 'stripe', processor_reference: ref, kind: 'payout', gross_cents: gross });

// --- clean: everything agrees ---
{
  const r = reconcileLedger(
    [stripe('cs_1', 500), stripe('cs_2', 200)],
    [pay('cs_1', 500), pay('cs_2', 200), credit('cs_1', 400), debit('tr_1', 1000), payout('tr_1', 1000)]
  );
  t('clean books reconcile ok', r.ok === true);
  t('clean books: every class empty', MISMATCH_CLASSES.every((c) => r.counts[c] === 0));
}

// --- missing_in_ledger ---
{
  const r = reconcileLedger([stripe('cs_1', 500)], []);
  t('paid Stripe record with no ledger row -> missing_in_ledger', r.counts.missing_in_ledger === 1 && r.mismatches.missing_in_ledger[0].ref === 'cs_1');
  t('missing_in_ledger makes ok false', r.ok === false);
}

// --- missing_in_stripe ---
{
  const r = reconcileLedger([], [pay('cs_9', 500)]);
  t('ledger payment with no Stripe record -> missing_in_stripe', r.counts.missing_in_stripe === 1 && r.mismatches.missing_in_stripe[0].ref === 'cs_9');
}

// --- amount_mismatch ---
{
  const r = reconcileLedger([stripe('cs_1', 500)], [pay('cs_1', 450)]);
  t('same ref, different amounts -> amount_mismatch', r.counts.amount_mismatch === 1);
  t('amount_mismatch carries both amounts', r.mismatches.amount_mismatch[0].stripe_amount === 500 && r.mismatches.amount_mismatch[0].ledger_amount === 450);
  t('amount_mismatch is not also missing on either side', r.counts.missing_in_ledger === 0 && r.counts.missing_in_stripe === 0);
}

// --- credit_without_payment ---
{
  const r = reconcileLedger([], [credit('cs_orphan', 400)]);
  t('credit with no payment anywhere -> credit_without_payment', r.counts.credit_without_payment === 1);
}
{
  // A credit matched by a ledger payment row alone (Stripe list silent)
  // is NOT orphaned — the payment row is the record of truth.
  const r = reconcileLedger([], [pay('cs_1', 500), credit('cs_1', 400)]);
  t('credit matched by a ledger payment row is not flagged', r.counts.credit_without_payment === 0);
}

// --- payout_without_debit ---
{
  const r = reconcileLedger([], [payout('tr_orphan', 1000)]);
  t('payout with no debit -> payout_without_debit', r.counts.payout_without_debit === 1);
}
{
  const r = reconcileLedger([], [debit('tr_1', 1000), payout('tr_1', 1000)]);
  t('payout matched by a debit is not flagged', r.counts.payout_without_debit === 0);
}

// --- duplicate ---
{
  const r = reconcileLedger([stripe('cs_1', 500), stripe('cs_1', 500)], [pay('cs_1', 500)]);
  t('same Stripe ref twice -> duplicate', r.counts.duplicate === 1 && r.mismatches.duplicate[0].side === 'stripe');
}
{
  const r = reconcileLedger([stripe('cs_1', 500)], [pay('cs_1', 500), pay('cs_1', 500)]);
  t('same ledger (processor, ref, kind) twice -> duplicate', r.counts.duplicate === 1 && r.mismatches.duplicate[0].side === 'ledger');
  t('duplicated payment still matches (no missing class)', r.counts.missing_in_ledger === 0 && r.counts.missing_in_stripe === 0);
}

// --- non-paid Stripe records are not expected to match ---
{
  const r = reconcileLedger([stripe('cs_unpaid', 500, 'unpaid'), stripe('cs_open', 500, 'open')], []);
  t('unpaid/open Stripe records are not missing_in_ledger', r.counts.missing_in_ledger === 0 && r.ok === true);
}

// --- multiple classes at once are all reported, none papered over ---
{
  const r = reconcileLedger(
    [stripe('cs_a', 500), stripe('cs_b', 300)],
    [pay('cs_b', 299), pay('cs_c', 700), credit('cs_orphan', 100), payout('tr_orphan', 50)]
  );
  t('all classes reported together',
    r.counts.missing_in_ledger === 1 &&
    r.counts.missing_in_stripe === 1 &&
    r.counts.amount_mismatch === 1 &&
    r.counts.credit_without_payment === 1 &&
    r.counts.payout_without_debit === 1);
}

console.log(`ledger-reconcile: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
