// lib/wallet/wallet-credit.js — CAD credit helpers for the wallet webhook.
// Server-only. Operates on wallet_credit_balances / wallet_credit_transactions
// (the same tables as lib/billboards/credit.js) with the strongest
// code-only concurrency guard available without SQL: every balance move is
// an optimistic-concurrency update keyed on the balance just read
// (`.eq('balance_cents', seen)`), retried when another delivery moved it
// first. A lost race re-reads and retries instead of overwriting.
//
// Why this exists instead of reusing lib/billboards/credit.js: that
// module's read-modify-write + set-back-to-old-value rollback can ERASE a
// concurrent delivery's credit (AUDIT R3 — the rollback writes the stale
// pre-read balance over the other delivery's bump). These helpers never
// write a stale balance back: a rollback decrements by the exact amount
// just added, guarded on the current balance. True atomicity still needs a
// Postgres function / single conditional upsert (SQL, not done here —
// forbidden in this round); this is the best code alone can do, and the
// residual risk is: if the transaction-row insert fails AND the
// compensating decrement also fails after retries, the balance is
// overstated by one load with no transaction row (logged loudly; needs a
// manual reconcile — it can never UNDERSTATE or erase another credit).

const MAX_GUARD_ATTEMPTS = 5;

/** Get the user's CAD credit balance row, creating a zero one on first use. */
async function getOrCreateBalanceRow(admin, userId) {
  const { data: existing, error: findErr } = await admin
    .from('wallet_credit_balances')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (findErr) throw new Error(`Could not load wallet credit: ${findErr.message}`);
  if (existing) return existing;
  const { data, error } = await admin
    .from('wallet_credit_balances')
    .insert({ user_id: userId, currency: 'cad' })
    .select('*')
    .single();
  if (error) {
    if (String(error.code) === '23505') {
      const { data: raced, error: reErr } = await admin
        .from('wallet_credit_balances')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (reErr || !raced) throw new Error('Could not load wallet credit after race.');
      return raced;
    }
    throw new Error(`Could not create wallet credit: ${error.message}`);
  }
  return data;
}

/**
 * Add `delta` cents to the user's credit balance (delta may be negative
 * for a rollback/reversal) via an optimistic-concurrency update: the
 * write lands only if the balance is still the value just read. A lost
 * race re-reads and retries instead of overwriting the other writer.
 * Returns { balance } — the new balance. Throws when the update never
 * lands or would take the balance negative.
 */
async function guardedAddBalance(admin, userId, delta) {
  const amount = Math.round(Number(delta) || 0);
  if (amount === 0) {
    const row = await getOrCreateBalanceRow(admin, userId);
    return { balance: Math.round(Number(row.balance_cents) || 0) };
  }
  for (let attempt = 0; attempt < MAX_GUARD_ATTEMPTS; attempt++) {
    const { data: row, error: readErr } = await admin
      .from('wallet_credit_balances')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (readErr) throw new Error(`Could not load wallet credit: ${readErr.message}`);
    if (!row) throw new Error('Could not load wallet credit: no balance row.');
    const current = Math.round(Number(row.balance_cents) || 0);
    const next = current + amount;
    if (next < 0) throw new Error('Wallet credit would go negative.');
    const { data: updated, error: uErr } = await admin
      .from('wallet_credit_balances')
      .update({ balance_cents: next, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('balance_cents', current)
      .select();
    if (uErr) throw new Error(`Wallet credit update failed: ${uErr.message}`);
    if (updated && updated.length > 0) return { balance: next };
    // Lost the race: another delivery moved the balance first. Re-read.
  }
  throw new Error('Wallet credit update lost too many races; retry the delivery.');
}

/**
 * Credit CAD value (a wallet load). Idempotent on `reference`.
 * Credits the full gross; stripeFeeCents is recorded, never subtracted.
 * Same contract as lib/billboards/credit.js creditCadBalance, but with
 * the optimistic-concurrency balance move + decrement-only rollback.
 */
export async function creditCadBalanceAtomic(admin, userId, { amountCents, grossCents, stripeFeeCents = 0, reference, reason } = {}) {
  const amount = Math.round(Number(amountCents) || 0);
  if (!userId) throw new Error('userId is required.');
  if (amount <= 0) throw new Error('amountCents must be positive.');
  if (!reference || !String(reference).trim()) throw new Error('reference (idempotency key) is required.');
  const ref = String(reference).trim();
  const { data: seen, error: seenErr } = await admin
    .from('wallet_credit_transactions')
    .select('id')
    .eq('reference', ref)
    .maybeSingle();
  if (seenErr) throw new Error(`Idempotency check failed: ${seenErr.message}`);
  if (seen) return { balance: null, transaction: null, duplicate: true };
  await getOrCreateBalanceRow(admin, userId);
  const { balance: newBalance } = await guardedAddBalance(admin, userId, amount);
  const { data: txn, error: tErr } = await admin
    .from('wallet_credit_transactions')
    .insert({
      user_id: userId,
      kind: 'load',
      amount_cents: amount,
      gross_cents: grossCents !== undefined && grossCents !== null ? Math.round(Number(grossCents) || 0) : amount,
      stripe_fee_cents: Math.max(0, Math.round(Number(stripeFeeCents) || 0)),
      reference: ref,
      reason: String(reason || ''),
      balance_after_cents: newBalance,
    })
    .select('*')
    .single();
  if (tErr) {
    // Undo ONLY our bump (decrement, never set back to a stale value).
    try {
      await guardedAddBalance(admin, userId, -amount);
    } catch (rollbackErr) {
      console.error(
        'wallet-credit: rollback failed after a failed load insert — balance is overstated by',
        `${amount} cents for user ${userId} (reference ${ref}); reconcile manually.`,
        rollbackErr?.message || rollbackErr
      );
    }
    if (String(tErr.code) === '23505') return { balance: null, transaction: null, duplicate: true };
    throw new Error(`Transaction insert failed: ${tErr.message}`);
  }
  return { balance: { balance_cents: newBalance }, transaction: txn, duplicate: false };
}

/**
 * Reverse a wallet load after a refund / chargeback.
 *
 * Finds the original load row (`wallet-load:<sessionId>`) and reverses up
 * to the refunded amount, minus any amount already reversed for this
 * charge (partial refunds arrive as several events with a growing
 * cumulative amount_refunded — the reversal tracks the delta, so the
 * same charge is never reversed twice). The reversal is idempotent on
 * `wallet-load-reversal:<chargeId>:<eventId>`.
 *
 * When the user already spent part of the credit, only the balance still
 * held is taken and the rest is reported as `shortfall` — the balance is
 * never taken negative, and the shortfall is written into the reversal
 * row's reason so Merlin can reconcile it. There is no DB column for an
 * outstanding refund debt (that would need SQL); the shortfall is
 * returned to the caller and logged, not silently dropped.
 *
 * Returns { handled, reversed, shortfall, flagged, duplicate?, transaction? }.
 * { handled: false } means there was no wallet-load credit to reverse
 * (foreign charge, or the load was never credited).
 */
export async function reverseWalletLoad(admin, { userId, sessionId, chargeId, eventId, refundedCents, reason } = {}) {
  if (!userId || !sessionId || !chargeId) throw new Error('userId, sessionId and chargeId are required.');
  const { data: original, error: oErr } = await admin
    .from('wallet_credit_transactions')
    .select('*')
    .eq('reference', `wallet-load:${sessionId}`)
    .maybeSingle();
  if (oErr) throw new Error(`Could not read the original load: ${oErr.message}`);
  if (!original) return { handled: false, reason: 'no-matching-load' };
  const originalAmount = Math.round(Number(original.amount_cents) || 0);
  const { data: prior, error: pErr } = await admin
    .from('wallet_credit_transactions')
    .select('amount_cents')
    .like('reference', `wallet-load-reversal:${chargeId}:%`);
  if (pErr) throw new Error(`Could not read prior reversals: ${pErr.message}`);
  const alreadyReversed = (prior || []).reduce(
    (sum, r) => sum + Math.max(0, Math.round(Number(r.amount_cents) || 0)), 0
  );
  const target = Math.min(Math.max(0, Math.round(Number(refundedCents) || 0)), originalAmount);
  const delta = target - alreadyReversed;
  if (delta <= 0) return { handled: true, duplicate: true, reversed: 0, shortfall: 0 };
  const { data: row, error: rErr } = await admin
    .from('wallet_credit_balances')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (rErr) throw new Error(`Could not load wallet credit: ${rErr.message}`);
  const available = Math.round(Number(row?.balance_cents) || 0);
  const debitAmount = Math.min(delta, available);
  const shortfall = delta - debitAmount;
  if (debitAmount <= 0) {
    return { handled: true, reversed: 0, shortfall: delta, flagged: true };
  }
  const { balance: newBalance } = await guardedAddBalance(admin, userId, -debitAmount);
  const ref = `wallet-load-reversal:${chargeId}:${eventId || 'unknown'}`;
  const { data: txn, error: tErr } = await admin
    .from('wallet_credit_transactions')
    .insert({
      user_id: userId,
      kind: 'spend',
      amount_cents: debitAmount,
      gross_cents: debitAmount,
      stripe_fee_cents: 0,
      reference: ref,
      reason: `${String(reason || 'Wallet load refund reversal')}${shortfall > 0 ? ` — shortfall ${shortfall} cents: credit already spent, balance left short; reconcile manually.` : ''}`,
      balance_after_cents: newBalance,
    })
    .select('*')
    .single();
  if (tErr) {
    try {
      await guardedAddBalance(admin, userId, debitAmount);
    } catch (rollbackErr) {
      console.error(
        'wallet-credit: rollback failed after a failed reversal insert — balance is understated by',
        `${debitAmount} cents for user ${userId} (reference ${ref}); reconcile manually.`,
        rollbackErr?.message || rollbackErr
      );
    }
    if (String(tErr.code) === '23505') return { handled: true, duplicate: true, reversed: 0, shortfall: 0 };
    throw new Error(`Reversal insert failed: ${tErr.message}`);
  }
  return { handled: true, reversed: debitAmount, shortfall, flagged: shortfall > 0, transaction: txn };
}
