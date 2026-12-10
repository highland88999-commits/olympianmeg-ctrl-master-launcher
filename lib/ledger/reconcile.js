// lib/ledger/reconcile.js
// Pure reconciliation helper for the unified ledger — server-only,
// no I/O, no DOM. Never import from client components.
//
// The rule (Merlin): Supabase is the record of truth; Stripe is the
// processor record. They must agree:
//   * every Stripe payment has a matching Supabase record, and vice versa
//   * every credit matches a payment
//   * every payout matches a debit
//
// This helper takes BOTH sides as plain lists and returns every mismatch
// it finds, grouped by class. It never papers over a class — a class with
// zero hits is reported as an empty list, never hidden.
//
// Inputs:
//   stripeRecords: [{ processor, ref, amount, status }]
//     - processor: e.g. 'stripe' (matched case-insensitively, trimmed)
//     - ref: the processor reference (checkout session id, charge id,
//       invoice id — whatever the ledger row's processor_reference holds)
//     - amount: integer cents (the charged amount)
//     - status: e.g. 'paid' / 'succeeded' (only paid/succeeded records are
//       expected to have a ledger match; others are reported as-is)
//   ledgerRows: unified-ledger rows (or any rows with the same shape):
//     [{ processor, processor_reference, kind, gross_cents,
//        platform_fee_cents, status }]
//     - kind: 'payment' | 'credit' | 'debit' | 'payout' | 'refund' |
//       'cost' | 'fee' | 'adjustment'
//     - a 'payment' row is the ledger's record of a Stripe payment
//     - a 'credit' row is money credited to a user wallet for a payment
//     - a 'debit' row is money debited from a user wallet
//     - a 'payout' row is money sent out on a rail (Stripe transfer,
//       e-transfer, Shakepay, Wise)
//
// Mismatch classes returned (each an array under `mismatches`):
//   - missing_in_ledger: a paid Stripe record with no 'payment' ledger row
//   - missing_in_stripe: a 'payment' ledger row with no Stripe record
//   - amount_mismatch: both sides have the ref, amounts differ
//   - credit_without_payment: a 'credit' row whose processor_reference
//     matches neither a Stripe record nor a 'payment' ledger row
//   - payout_without_debit: a 'payout' row with no 'debit' ledger row
//     sharing its processor_reference
//   - duplicate: the same (processor, processor_reference, kind) twice
//     in the ledger, or the same (processor, ref) twice on the Stripe side
//
// Pure — safe to unit-test in plain Node (tests/ledger-reconcile.test.mjs).

export const MISMATCH_CLASSES = [
  'missing_in_ledger',
  'missing_in_stripe',
  'amount_mismatch',
  'credit_without_payment',
  'payout_without_debit',
  'duplicate',
];

const PAID_STATUSES = new Set(['paid', 'succeeded', 'complete', 'completed']);

function normProcessor(v) {
  return String(v || 'stripe').trim().toLowerCase();
}

function normRef(v) {
  return String(v || '').trim();
}

function keyOf(processor, ref) {
  return `${normProcessor(processor)}:${normRef(ref)}`;
}

function cents(v) {
  const n = Math.round(Number(v) || 0);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Reconcile Stripe-side records against unified-ledger rows.
 * Returns { ok, counts, mismatches } where mismatches is an object with
 * one array per class in MISMATCH_CLASSES. `ok` is true only when every
 * class is empty.
 */
export function reconcileLedger(stripeRecords, ledgerRows) {
  const stripe = Array.isArray(stripeRecords) ? stripeRecords : [];
  const ledger = Array.isArray(ledgerRows) ? ledgerRows : [];

  const mismatches = {};
  for (const c of MISMATCH_CLASSES) mismatches[c] = [];

  // --- Index the Stripe side (paid records only for matching) --------
  const stripeByKey = new Map();
  const stripeSeen = new Map();
  for (const r of stripe) {
    const ref = normRef(r?.ref);
    if (!ref) continue;
    const k = keyOf(r?.processor, ref);
    const count = (stripeSeen.get(k) || 0) + 1;
    stripeSeen.set(k, count);
    if (count > 1) {
      mismatches.duplicate.push({
        class: 'duplicate',
        side: 'stripe',
        processor: normProcessor(r?.processor),
        ref,
        detail: `Stripe record ${ref} appears ${count} times.`,
      });
    }
    const status = String(r?.status || '').trim().toLowerCase();
    if (PAID_STATUSES.has(status) && !stripeByKey.has(k)) {
      stripeByKey.set(k, { processor: normProcessor(r?.processor), ref, amount: cents(r?.amount) });
    }
  }

  // --- Index the ledger side -----------------------------------------
  const paymentByKey = new Map();
  const ledgerSeen = new Map();
  const creditRows = [];
  const payoutRows = [];
  const debitKeys = new Set();
  for (const row of ledger) {
    const ref = normRef(row?.processor_reference);
    if (!ref) continue;
    const kind = String(row?.kind || '').trim().toLowerCase();
    const k = `${keyOf(row?.processor, ref)}:${kind}`;
    const count = (ledgerSeen.get(k) || 0) + 1;
    ledgerSeen.set(k, count);
    if (count > 1) {
      mismatches.duplicate.push({
        class: 'duplicate',
        side: 'ledger',
        processor: normProcessor(row?.processor),
        ref,
        kind,
        detail: `Ledger has ${count} rows for (${normProcessor(row?.processor)}, ${ref}, ${kind}) — the unique constraint should have prevented this.`,
      });
    }
    if (kind === 'payment' && !paymentByKey.has(keyOf(row?.processor, ref))) {
      paymentByKey.set(keyOf(row?.processor, ref), {
        processor: normProcessor(row?.processor),
        ref,
        amount: cents(row?.gross_cents),
      });
    }
    if (kind === 'credit') creditRows.push(row);
    if (kind === 'payout') payoutRows.push(row);
    if (kind === 'debit') debitKeys.add(keyOf(row?.processor, ref));
  }

  // --- missing_in_ledger + amount_mismatch ---------------------------
  for (const [k, s] of stripeByKey) {
    const p = paymentByKey.get(k);
    if (!p) {
      mismatches.missing_in_ledger.push({
        class: 'missing_in_ledger',
        processor: s.processor,
        ref: s.ref,
        amount: s.amount,
        detail: `Stripe paid ${s.amount}c for ${s.ref} with no matching ledger payment row.`,
      });
    } else if (p.amount !== s.amount) {
      mismatches.amount_mismatch.push({
        class: 'amount_mismatch',
        processor: s.processor,
        ref: s.ref,
        stripe_amount: s.amount,
        ledger_amount: p.amount,
        detail: `Stripe says ${s.amount}c for ${s.ref}; ledger says ${p.amount}c.`,
      });
    }
  }

  // --- missing_in_stripe ----------------------------------------------
  for (const [k, p] of paymentByKey) {
    if (!stripeByKey.has(k)) {
      mismatches.missing_in_stripe.push({
        class: 'missing_in_stripe',
        processor: p.processor,
        ref: p.ref,
        amount: p.amount,
        detail: `Ledger records a ${p.amount}c payment for ${p.ref} with no matching Stripe record.`,
      });
    }
  }

  // --- credit_without_payment ------------------------------------------
  for (const row of creditRows) {
    const ref = normRef(row?.processor_reference);
    const k = keyOf(row?.processor, ref);
    if (!stripeByKey.has(k) && !paymentByKey.has(k)) {
      mismatches.credit_without_payment.push({
        class: 'credit_without_payment',
        processor: normProcessor(row?.processor),
        ref,
        amount: cents(row?.gross_cents),
        detail: `Ledger credits ${cents(row?.gross_cents)}c for ${ref} with no matching payment on either side.`,
      });
    }
  }

  // --- payout_without_debit --------------------------------------------
  for (const row of payoutRows) {
    const ref = normRef(row?.processor_reference);
    const k = keyOf(row?.processor, ref);
    if (!debitKeys.has(k)) {
      mismatches.payout_without_debit.push({
        class: 'payout_without_debit',
        processor: normProcessor(row?.processor),
        ref,
        amount: cents(row?.gross_cents),
        detail: `Ledger pays out ${cents(row?.gross_cents)}c for ${ref} with no matching wallet debit row.`,
      });
    }
  }

  const counts = {};
  let total = 0;
  for (const c of MISMATCH_CLASSES) {
    counts[c] = mismatches[c].length;
    total += counts[c];
  }

  return { ok: total === 0, counts, mismatches };
}
