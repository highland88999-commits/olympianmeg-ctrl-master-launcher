// lib/ledger/write.js
// Append-only writer for the unified ledger (public.unified_ledger).
// Server-only. Never import from client components.
//
// Every money movement gets one row. Corrections are NEW reversing rows
// (kind 'refund', reverses_reference pointing at the original) — this
// module never updates or deletes a row.
//
// Idempotency: the table's unique constraint on
// (processor, processor_reference, kind) makes a redelivered webhook
// safe — a second insert of the same event lands as a duplicate, not a
// second movement. appendLedger detects the 23505 conflict and reports
// { ok: true, duplicate: true } instead of throwing.
//
// Verification: after a successful insert the row is re-read by its
// unique key. If the re-read does not find it, the result is
// { ok: false, reason: 'not_landed' } — the caller must treat the
// movement as NOT recorded and retry / flag it. A movement is NEVER
// silently dropped.
//
// Missing table: when public.unified_ledger has not been created yet
// (the migration in supabase/ledger.sql has not run), the result is
// { ok: false, reason: 'tables_missing' } — a clear, interpretable
// signal the caller can answer with a 503 / retry, never a raw 500 and
// never a pretence that the write happened.
//
// Usage (from a webhook, AFTER the money has settled):
//   const { appendLedger } = await import('@/lib/ledger/write.js');
//   const res = await appendLedger(admin, {
//     user_id: sellerUserId, surface: 'store', kind: 'payment',
//     gross_cents: 9500, stripe_fee_cents: 320, platform_fee_cents: 100,
//     seller_net_cents: 9080, printful_cost_cents: 5795,
//     currency: 'cad', processor: 'stripe',
//     processor_reference: session.id, status: 'settled',
//   });
//   if (!res.ok) { /* log loudly; 500 so Stripe retries — never ack */ }

export const LEDGER_TABLE = 'unified_ledger';

export const LEDGER_KINDS = [
  'payment',
  'credit',
  'debit',
  'payout',
  'refund',
  'cost',
  'fee',
  'adjustment',
];

export const LEDGER_STATUSES = ['pending', 'settled', 'reversed', 'failed'];

const INT_COLUMNS = [
  'gross_cents',
  'stripe_fee_cents',
  'platform_fee_cents',
  'seller_net_cents',
  'printful_cost_cents',
  'olympus_cost_cents',
];

function isMissingTableError(err) {
  if (!err) return false;
  if (String(err.code) === '42P01') return true;
  const msg = String(err.message || '');
  return /relation .* does not exist/i.test(msg) || /could not find the table/i.test(msg);
}

function isDuplicateError(err) {
  if (!err) return false;
  if (String(err.code) === '23505') return true;
  return /duplicate key value/i.test(String(err.message || ''));
}

/**
 * Validate + normalize a ledger entry into a row. Throws on bad input
 * (missing kind/processor_reference, unknown kind/status, negative
 * amounts) — fail fast at the call site, before any insert is attempted.
 * Amounts are whole integer cents, always >= 0 (the table CHECKs this
 * too; a reversal is a new 'refund' row, never a negative amount).
 */
export function buildLedgerRow(entry) {
  const e = entry || {};
  const kind = String(e.kind || '').trim().toLowerCase();
  if (!LEDGER_KINDS.includes(kind)) {
    throw new Error(`Ledger kind is required and must be one of: ${LEDGER_KINDS.join(', ')}.`);
  }
  const processor = String(e.processor || 'stripe').trim().toLowerCase();
  const processorReference = String(e.processor_reference || '').trim();
  if (!processorReference) {
    throw new Error('Ledger processor_reference (idempotency key) is required.');
  }
  const status = String(e.status || 'settled').trim().toLowerCase();
  if (!LEDGER_STATUSES.includes(status)) {
    throw new Error(`Ledger status must be one of: ${LEDGER_STATUSES.join(', ')}.`);
  }
  const row = {
    user_id: e.user_id === null || e.user_id === undefined || e.user_id === '' ? null : String(e.user_id),
    surface: String(e.surface || '').trim(),
    kind,
    currency: String(e.currency || 'cad').trim().toLowerCase(),
    processor,
    processor_reference: processorReference,
    reverses_reference:
      e.reverses_reference === null || e.reverses_reference === undefined || e.reverses_reference === ''
        ? null
        : String(e.reverses_reference),
    status,
    meta: e.meta && typeof e.meta === 'object' ? e.meta : {},
  };
  for (const col of INT_COLUMNS) {
    const n = Math.round(Number(e[col]) || 0);
    if (!Number.isFinite(n) || n < 0) {
      throw new Error(`Ledger ${col} must be a non-negative integer number of cents.`);
    }
    row[col] = n;
  }
  return row;
}

/**
 * Append one row to the unified ledger, deduped by
 * (processor, processor_reference, kind).
 *
 * Returns one of:
 *   { ok: true, row, duplicate: false }   — fresh row, verified landed
 *   { ok: true, row, duplicate: true }    — already recorded; no new money
 *   { ok: false, reason: 'tables_missing', error } — migration not run yet
 *   { ok: false, reason: 'not_landed', error? }   — insert said ok but the
 *       re-read cannot find the row; the movement is NOT recorded
 *   { ok: false, reason: 'write_failed', error }   — any other DB failure
 *
 * Never throws for a DB failure — the result carries the reason. Throws
 * only for invalid input (see buildLedgerRow), which is a caller bug.
 */
export async function appendLedger(admin, entry) {
  if (!admin || typeof admin.from !== 'function') {
    throw new Error('appendLedger requires a Supabase admin client.');
  }
  const row = buildLedgerRow(entry);

  let inserted = null;
  try {
    const { data, error } = await admin
      .from(LEDGER_TABLE)
      .insert(row)
      .select('*')
      .single();
    if (error) {
      if (isDuplicateError(error)) {
        // Already recorded (redelivery or race): fetch the original row
        // so the caller gets the landed record, not just a flag.
        const orig = await readLedgerRow(admin, row);
        return { ok: true, row: orig || null, duplicate: true };
      }
      if (isMissingTableError(error)) {
        return { ok: false, reason: 'tables_missing', error: error.message || String(error) };
      }
      return { ok: false, reason: 'write_failed', error: error.message || String(error) };
    }
    inserted = data || null;
  } catch (err) {
    if (isMissingTableError(err)) {
      return { ok: false, reason: 'tables_missing', error: err.message || String(err) };
    }
    if (isDuplicateError(err)) {
      const orig = await readLedgerRow(admin, row).catch(() => null);
      return { ok: true, row: orig || null, duplicate: true };
    }
    return { ok: false, reason: 'write_failed', error: err.message || String(err) };
  }

  // Verify the write landed: re-read by the unique key. Never silently
  // trust the insert response alone — a movement that cannot be re-read
  // is reported as not landed.
  const landed = await readLedgerRow(admin, row).catch(() => null);
  if (!landed) {
    return { ok: false, reason: 'not_landed', error: 'Insert returned success but the row could not be re-read.' };
  }
  return { ok: true, row: inserted || landed, duplicate: false };
}

/**
 * Record one ledger movement from a Stripe webhook, with the failure
 * behaviour a webhook needs.
 *
 *   - Fresh row or duplicate  -> returns the appendLedger result.
 *   - tables_missing          -> logs loudly and RETURNS the result
 *     (no throw). The unified-ledger migration (supabase/ledger.sql)
 *     has not run yet, so the table does not exist; failing every
 *     payment webhook with a 500 until an un-scheduled dashboard step
 *     happens would break all paid fulfilment. The money movement
 *     itself already landed in the surface's own table / wallet
 *     ledger, which stays the source of truth; the unified row is
 *     backfilled by the reconcile route once the table exists. Once
 *     ledger.sql lands, tables_missing can never occur and every
 *     failure below becomes a throw.
 *   - write_failed / not_landed -> THROWS. The caller answers 500 and
 *     Stripe retries; the movement must never be silently dropped.
 *
 * Throws on invalid input (via buildLedgerRow) — a caller bug.
 * For payout queues (no Stripe retry path) use appendLedger directly
 * with loud logging + an audit row instead of this helper.
 */
export async function recordLedgerOrThrow(admin, entry) {
  const res = await appendLedger(admin, entry);
  if (res.ok) return res;
  if (res.reason === 'tables_missing') {
    console.error(
      'Ledger: unified_ledger table missing — movement NOT recorded ' +
        '(run supabase/ledger.sql in the dashboard to backfill):',
      entry.processor,
      entry.processor_reference,
      entry.kind,
    );
    return res;
  }
  throw new Error(
    `Ledger write failed (${res.reason}): ${res.error || ''} ` +
      `[${entry.processor}:${entry.processor_reference}:${entry.kind}]`,
  );
}

/** Re-read one ledger row by its unique key. Returns the row or null. */
export async function readLedgerRow(admin, { processor, processor_reference, kind }) {
  const { data, error } = await admin
    .from(LEDGER_TABLE)
    .select('*')
    .eq('processor', String(processor || '').trim().toLowerCase())
    .eq('processor_reference', String(processor_reference || '').trim())
    .eq('kind', String(kind || '').trim().toLowerCase())
    .maybeSingle();
  if (error) {
    if (isMissingTableError(error)) return null;
    throw new Error(`Ledger re-read failed: ${error.message || String(error)}`);
  }
  return data || null;
}
