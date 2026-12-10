// app/api/wallet/cron/payout-queue/route.js
// GET /api/wallet/cron/payout-queue  (CRON_SECRET Bearer <redacted>;
//   also wired in vercel.json: every 15 min)
//
// The autonomous Christmas payout queue ("doomsday" processor).
// Runs ONLY when: the accumulative lock has lifted AND Merlin recorded
// his one explicit release (payout_releases). Otherwise it exits quietly.
//
// Per run (strict FIFO — oldest withdrawal request first, ties broken by
// the user's oldest earning):
//   1. Destination: the user's wallet.payout_destination (Stripe Connect
//      account id). Missing -> stays 'requested' with an honest note
//      ("Add a payout destination in your wallet…") and the queue
//      SKIPS to the next (user-actionable, not a platform block).
//   2. A recorded Stripe transfer id is VERIFIED against Stripe, never
//      skipped: a real transfer is debited (idempotent) and marked
//      'completed'; a bogus id is cleared and the row is paid fresh.
//      (The old code skipped id-bearing rows forever — money out, wallet
//      intact, row stranded.)
//   3. Liquidity gate: the platform Stripe available balance must cover
//      the payout. Short -> status 'paused-funds' ("Queued — awaiting
//      platform funds."), queue STOPS here; the next run resumes.
//   4. Debit the held wallet funds BEFORE creating the transfer. Money
//      never leaves Stripe before the wallet is debited; if the transfer
//      then fails, the debit is credited straight back and the row retries.
//      The transfer create carries idempotencyKey christmas-queue:<id>, so
//      a crash between transfer and the DB write heals on the next run
//      (Stripe returns the original transfer, no second payout).
//   5. Attempt the real Stripe transfer. Success -> 'completed' (debit
//      only when money really left — never before).
//
// Stranded rows are re-selected every run (this is the fix for AUDIT R5):
//   - 'paused-funds' rows join the main queue and resume once topped up.
//   - 'processing' rows are reconciled first: with a transfer id the
//     transfer is verified (real -> completed, bogus -> id cleared and
//     the row retried); without one nothing ever left, so the row goes
//     back to 'requested'. No row sits in 'processing' forever any more.
//
// Nothing here is faked: 'completed' requires a real transfer id.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/wallet/server';
import { getLockInfo, getWithdrawalGateInfo, isOwnerUserId, orderPayoutQueue, MAX_QUEUE_BATCH } from '@/lib/wallet/lock';
import { queueCanRun, decidePayout, summarizeRun } from '@/lib/wallet/payout';
import { debitWallet, creditWallet } from '@/lib/wallet/ledger';
import { verifyTransferForWithdrawal } from '@/lib/wallet/payout-guards';
import { auditPayout } from '@/lib/payouts/settings';
import { appendLedger } from '@/lib/ledger/write';

async function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('Stripe is not configured.');
  const mod = await import('stripe');
  const Stripe = mod.default || mod.Stripe || mod;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

/** Platform's available Stripe balance for a currency (whole cents). */
async function platformAvailableCents(stripe, currency) {
  const bal = await stripe.balance.retrieve();
  const cur = String(currency || 'usd').toLowerCase();
  const entry = (bal.available || []).find((b) => String(b.currency).toLowerCase() === cur);
  return Math.max(0, Math.round(Number(entry?.amount) || 0));
}

async function setWithdrawal(admin, id, patch) {
  const { error } = await admin.from('wallet_withdrawals').update(patch).eq('id', id);
  if (error) throw new Error(`Status update failed: ${error.message}`);
}

/** Best-effort status write: one bad row must never kill the batch. */
async function safeSetWithdrawal(admin, id, patch) {
  try {
    await setWithdrawal(admin, id, patch);
  } catch (err) {
    console.error('Payout queue status update failed:', id, err?.message || err);
  }
}

/**
 * Unified-ledger rows for a completed Christmas payout: one 'debit' row
 * (the wallet debit) and one 'payout' row (the Stripe rail), sharing
 * processor 'stripe' + the withdrawal id as the reference so the
 * reconcile route pairs them. Idempotent — a second call for the same
 * withdrawal is a no-op duplicate. Never throws: the queue has no
 * Stripe retry path, so a failure is logged loudly + written to the
 * payout audit log and the run continues (the withdrawal row + audit
 * log stay the source of truth).
 */
async function recordChristmasLedger(admin, w, transferId, currency) {
  let cur = String(currency || '').toLowerCase();
  if (!cur) {
    try {
      const { data: wallet } = await admin.from('wallets').select('currency').eq('user_id', w.user_id).maybeSingle();
      if (wallet?.currency) cur = String(wallet.currency).toLowerCase();
    } catch { /* default below */ }
  }
  if (!cur) cur = 'usd';
  const rows = [
    {
      user_id: w.user_id, surface: 'wallet', kind: 'debit',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: cur, processor: 'stripe',
      processor_reference: String(w.id), status: 'settled',
      meta: { stripe_transfer_id: transferId || null },
    },
    {
      user_id: w.user_id, surface: 'wallet', kind: 'payout',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: cur, processor: 'stripe',
      processor_reference: String(w.id), status: 'settled',
      meta: { stripe_transfer_id: transferId || null },
    },
  ];
  for (const entry of rows) {
    const res = await appendLedger(admin, entry);
    if (!res.ok) {
      console.error('Christmas queue: ledger write failed — movement NOT in unified ledger:', res.reason, res.error || '', 'withdrawal', w.id, 'kind', entry.kind);
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'ledger_write_failed',
        detail: { reason: res.reason, kind: entry.kind, error: String(res.error || '').slice(0, 200) },
      });
    }
  }
}

/**
 * Complete a withdrawal whose Stripe transfer id is already recorded:
 * verify the transfer against Stripe (amount, currency, destination,
 * metadata withdrawal id, and one-transfer-one-withdrawal), debit the
 * wallet (idempotent), and mark the row 'completed'. Returns
 * 'completed', 'bogus' (no such transfer — the caller clears the id
 * and pays fresh), 'mismatch' (the transfer is real but does not match
 * this withdrawal — never completed, never re-credited; the row stays
 * for Merlin's review), or 'needs-review' (the transfer is real but
 * the wallet debit failed — money left, flagged, never silently
 * completed or re-credited).
 */
async function completeRecordedTransfer(admin, stripe, w) {
  const verified = await verifyTransferForWithdrawal({
    stripe, admin, withdrawal: w, transferId: w.stripe_transfer_id,
  });
  if (!verified.ok) {
    // 'Stripe has no transfer with that id.' -> bogus (caller clears
    // the id and pays fresh). Anything else is a mismatch: amount,
    // currency, destination, metadata, or the transfer already
    // completed another withdrawal.
    if (/no transfer with that id/i.test(verified.error || '')) return 'bogus';
    return 'mismatch';
  }
  const transferId = verified.transfer_id;
  try {
    await debitWallet(admin, w.user_id, {
      program: 'withdrawal',
      amountCents: w.amount_cents,
      reason: `Christmas queue payout to ${w.destination_label || 'payout destination'} — ${transferId}`,
      reference: `wallet:withdrawal:${w.id}`,
      fromHeld: true,
    });
  } catch (debitErr) {
    await safeSetWithdrawal(admin, w.id, {
      status: 'processing',
      note: `Stripe transfer ${transferId} exists but the wallet debit failed — needs review.`,
    });
    return 'needs-review';
  }
  await setWithdrawal(admin, w.id, {
    status: 'completed',
    stripe_transfer_id: transferId,
    note: 'Paid via the Christmas queue.',
    processed_at: new Date().toISOString(),
  });
  await recordChristmasLedger(admin, w, transferId);
  return 'completed';
}

export const GET = apiGuard(async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error('Payout queue cron is not configured yet (CRON_SECRET).');
  const auth = req.headers.get('authorization') || '';
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const admin = await getServiceClient();
  if (!admin) throw new Error('The wallet service is not connected yet.');

  const lock = await getLockInfo(admin, new Date());
  const { data: release } = await admin
    .from('payout_releases')
    .select('id')
    .limit(1)
    .maybeSingle();

  if (!queueCanRun({ locked: lock.locked, released: !!release })) {
    return Response.json({
      ok: true,
      ran: false,
      reason: lock.locked ? 'withdrawals-locked' : 'not-released',
      locked_until: lock.locked_until_iso,
    });
  }

  // Withdrawal gate (Merlin, Dec 10, 2026): until e-transfer launches,
  // only Merlin's own account may withdraw. Read once per run.
  const withdrawalGate = await getWithdrawalGateInfo(admin);

  const stripe = await stripeClient();
  const results = [];

  // --- Reconcile pass: rows stuck in 'processing' from earlier runs. ---
  // With a transfer id, verify it against Stripe; without one, nothing
  // ever left, so the row goes back to 'requested' and retries. Runs
  // BEFORE the main load so a reset row is processed in this same run.
  const { data: stuck } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, destination_label, stripe_transfer_id, created_at')
    .eq('status', 'processing')
    .eq('payout_method', 'stripe_connect')
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  for (const w of stuck || []) {
    if (!w.stripe_transfer_id) {
      await safeSetWithdrawal(admin, w.id, {
        status: 'requested',
        note: 'Queue payout attempt left no Stripe transfer — queued again.',
      });
      results.push({ id: w.id, outcome: 'retried', reason: 'processing without transfer — reset to requested' });
      continue;
    }
    try {
      const outcome = await completeRecordedTransfer(admin, stripe, w);
      if (outcome === 'completed') {
        results.push({ id: w.id, outcome: 'paid', via: 'reconcile', transfer_id: w.stripe_transfer_id });
      } else if (outcome === 'bogus') {
        await safeSetWithdrawal(admin, w.id, {
          stripe_transfer_id: null,
          status: 'requested',
          note: 'Recorded Stripe transfer could not be found — queued again.',
        });
        results.push({ id: w.id, outcome: 'retried', reason: 'recorded transfer not found — id cleared' });
      } else if (outcome === 'mismatch') {
        results.push({ id: w.id, outcome: 'failed', reason: 'transfer mismatch — needs review' });
      } else {
        results.push({ id: w.id, outcome: 'failed', reason: 'transfer exists but debit failed — needs review' });
      }
    } catch (e) {
      results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
    }
  }

  // Main queue: 'requested' AND 'paused-funds' (a topped-up platform
  // balance resumes paused rows on the next run — nothing is stranded).
  const { data: queued, error: qErr } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, destination_label, note, created_at')
    .in('status', ['requested', 'paused-funds'])
    .eq('payout_method', 'stripe_connect')
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  if (qErr) throw new Error(`Could not load the queue: ${qErr.message}`);
  if (!queued || !queued.length) {
    return Response.json({ ok: true, ran: true, processed: results.length, summary: summarizeRun(results) });
  }

  // Tie-break: oldest earning first. One lookup per user in this batch.
  const userIds = [...new Set(queued.map((w) => w.user_id))];
  const oldestCreditByUser = {};
  for (const uid of userIds) {
    const { data: first } = await admin
      .from('wallet_transactions')
      .select('created_at')
      .eq('user_id', uid)
      .eq('kind', 'credit')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (first?.created_at) oldestCreditByUser[uid] = first.created_at;
  }
  const ordered = orderPayoutQueue(queued, oldestCreditByUser);

  let stoppedOnFunds = false;

  for (const w of ordered) {
    if (stoppedOnFunds) {
      results.push({ id: w.id, outcome: 'skipped', reason: 'queue paused on funds' });
      continue;
    }

    // Withdrawal gate (Merlin, Dec 10, 2026): until e-transfer launches,
    // only Merlin's own withdrawals move. A non-owner row is SKIPPED —
    // never paid, never failed, never dropped. It stays queued with an
    // honest note, and the next run after the launch pays it.
    if (withdrawalGate.ownerOnly && !(await isOwnerUserId(admin, w.user_id))) {
      await safeSetWithdrawal(admin, w.id, {
        note: 'Withdrawals open when e-transfer launches — held until then.',
      });
      results.push({ id: w.id, outcome: 'skipped', reason: 'withdrawal gate — owner only until e-transfer launches' });
      continue;
    }
    // Flags for the reconcile-on-failure path: exactly what moved.
    let debited = false;
    let transferred = false;
    let transferId = null;
    let transferVerified = false;
    let currency = 'usd';
    try {
      const { data: wallet } = await admin
        .from('wallets')
        .select('currency, payout_destination')
        .eq('user_id', w.user_id)
        .maybeSingle();
      currency = String(wallet?.currency || 'usd').toLowerCase();
      const destination = String(wallet?.payout_destination || '').trim();

      if (!destination) {
        await setWithdrawal(admin, w.id, {
          note: 'Add a payout destination in your wallet to join the automatic queue.',
        });
        results.push({ id: w.id, outcome: 'awaiting-destination' });
        continue;
      }

      // A recorded transfer id is verified, never skipped: a real transfer
      // is completed (debit is idempotent); a bogus id is cleared and the
      // row is paid fresh below.
      const { data: existing } = await admin
        .from('wallet_withdrawals')
        .select('stripe_transfer_id, status')
        .eq('id', w.id)
        .maybeSingle();
      if (existing?.stripe_transfer_id) {
        transferId = existing.stripe_transfer_id;
        const outcome = await completeRecordedTransfer(admin, stripe, { ...w, stripe_transfer_id: transferId });
        if (outcome === 'completed') {
          results.push({ id: w.id, outcome: 'paid', via: 'reconcile', transfer_id: transferId });
          continue;
        }
        if (outcome === 'needs-review') {
          results.push({ id: w.id, outcome: 'failed', reason: 'transfer exists but debit failed — needs review' });
          continue;
        }
        if (outcome === 'mismatch') {
          results.push({ id: w.id, outcome: 'failed', reason: 'transfer mismatch — needs review' });
          continue;
        }
        // Bogus id: clear it and pay fresh.
        transferVerified = false;
        transferId = null;
        await setWithdrawal(admin, w.id, { stripe_transfer_id: null });
      }

      const available = await platformAvailableCents(stripe, currency);
      if (decidePayout({ balanceCents: available, amountCents: w.amount_cents }) !== 'pay') {
        await setWithdrawal(admin, w.id, {
          status: 'paused-funds',
          note: 'Queued — awaiting platform funds. Resumes automatically.',
        });
        stoppedOnFunds = true; // strict FIFO: nothing behind a shortfall jumps ahead
        results.push({ id: w.id, outcome: 'paused-funds' });
        continue;
      }

      // Debit BEFORE the rail: money never leaves Stripe before the wallet
      // is debited. Idempotent on wallet:withdrawal:<id>, so a resumed run
      // cannot debit twice.
      try {
        await debitWallet(admin, w.user_id, {
          program: 'withdrawal',
          amountCents: w.amount_cents,
          reason: `Christmas queue payout to ${w.destination_label || 'payout destination'}`,
          reference: `wallet:withdrawal:${w.id}`,
          fromHeld: true,
        });
        debited = true;
      } catch (debitErr) {
        if (/held funds do not cover/i.test(String(debitErr.message || ''))) {
          await setWithdrawal(admin, w.id, {
            status: 'failed',
            note: 'Wallet hold did not cover this payout. Contact support — no Stripe transfer was created.',
          });
          results.push({ id: w.id, outcome: 'failed', error: 'held funds short' });
          continue;
        }
        throw debitErr;
      }

      const transfer = await stripe.transfers.create(
        {
          amount: Math.round(Number(w.amount_cents)),
          currency,
          destination,
          description: `Wallet withdrawal ${w.id}`,
          metadata: { withdrawal_id: w.id, product: 'wallet', queue: 'christmas' },
        },
        { idempotencyKey: `christmas-queue:${w.id}` },
      );
      transferred = true;
      transferId = transfer.id;
      transferVerified = true;

      await setWithdrawal(admin, w.id, {
        status: 'completed',
        stripe_transfer_id: transfer.id,
        note: 'Paid via the Christmas queue.',
        processed_at: new Date().toISOString(),
      });
      await recordChristmasLedger(admin, w, transfer.id, currency);
      results.push({ id: w.id, outcome: 'paid', transfer_id: transfer.id });
    } catch (e) {
      // Reconcile, don't park: the row's fate depends on what moved.
      //   transferred / verified -> money left Stripe; never credit it
      //      back. Mark 'completed' (best effort — the next run heals it
      //      via the recorded transfer id + idempotency key if this fails).
      //   debited, !transferred -> the rail never moved money: credit the
      //      debit straight back and retry as 'requested'.
      //   neither -> nothing moved: retry as 'requested'.
      // Nothing is ever left in 'processing' with a "Will retry" note and
      // no path back — that was the stranding.
      try {
        if (transferred || transferVerified) {
          await safeSetWithdrawal(admin, w.id, {
            status: 'completed',
            ...(transferId ? { stripe_transfer_id: transferId } : {}),
            note: 'Paid via the Christmas queue.',
            processed_at: new Date().toISOString(),
          });
          if (transferId) await recordChristmasLedger(admin, w, transferId);
          results.push({ id: w.id, outcome: 'paid', reason: 'transfer succeeded — completion recorded late', transfer_id: transferId });
        } else if (debited) {
          await creditWallet(admin, w.user_id, {
            program: 'payout_refund',
            amountCents: w.amount_cents,
            reason: `Christmas queue payout failed — refunded: ${String(e.message || e).slice(0, 120)}`,
            reference: `wallet:withdrawal:${w.id}:refund`,
            currency,
          });
          await setWithdrawal(admin, w.id, {
            status: 'requested',
            note: `Queue payout failed: ${String(e.message || e).slice(0, 160)}. Queued again.`,
          });
          results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
        } else {
          await setWithdrawal(admin, w.id, {
            status: 'requested',
            note: `Queue payout failed: ${String(e.message || e).slice(0, 160)}. Queued again.`,
          });
          results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
        }
      } catch (recoveryErr) {
        console.error('Payout queue recovery failed:', w.id, recoveryErr?.message || recoveryErr);
        results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
      }
    }
  }

  return Response.json({
    ok: true,
    ran: true,
    processed: results.length,
    stopped_on_funds: stoppedOnFunds,
    summary: summarizeRun(results),
  });
});
