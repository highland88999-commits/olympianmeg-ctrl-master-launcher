// app/api/payouts/cron/etransfer-queue/route.js
// GET /api/payouts/cron/etransfer-queue  (CRON_SECRET Bearer <redacted>;
//   wire in vercel.json: every 15 min)
//
// The automated Interac e-Transfer payout queue. Stripe stays the money-in
// rail and the wallet ledger stays the book of record; Wise is the payout
// leg only.
//
// Runs ONLY when ALL of these hold:
//   1. the accumulative lock has lifted (same doomsday rule as everything),
//   2. Merlin recorded his one explicit payout release (payout_releases),
//   3. the e-transfer kill-switch is ON (payout_settings.etransfer_enabled),
//   4. Merlin approved e-transfers (payout_settings.etransfer_approved).
// Otherwise it exits quietly having moved nothing.
//
// Per withdrawal (strict FIFO):
//   0. CAD balance pre-gate (Dec 10, 2026): the Wise CAD balance is
//      read once per run; a row whose amount + Wise fee does not fit
//      the remaining balance is parked 'paused-funds' and the queue
//      STOPS (strict FIFO). No payout is queued without confirmed
//      CAD funds; a failed balance read stops the run fail-closed.
//   1. Load the user's Interac recipient. Missing -> stays 'requested'
//      with an honest note, queue SKIPS on (user-actionable).
//   2. Wise quote (payOut INTERAC, fee read from the quote — never hardcoded).
//   3. Wise recipient (reused per user via payout_recipients.wise_recipient_id).
//   4. Wise transfer (idempotent: customerTransactionId = etransfer:<withdrawal_id>).
//      A transfer recorded by an earlier run is REUSED, never created twice.
//   5. Debit the held wallet funds BEFORE funding the transfer. Money never
//      leaves the platform before the wallet is debited; if funding then
//      fails, the debit is credited straight back and the row retries.
//   6. Fund from the CAD balance. Insufficient Wise balance -> 'paused-funds'
//      with an honest note; queue STOPS (strict FIFO). The wallet was
//      already debited for this payout; the next run resumes it (the debit
//      is idempotent, so resuming cannot debit twice).
//   7. On funded: status 'processing'. 'completed' is written ONLY by the
//      Wise webhook when the transfer reaches outgoing_payment_sent — or by
//      this queue's reconcile pass (below) when the webhook missed it.
//      A bounce/refund re-credits the wallet.
//
// Stranded rows are re-selected every run (this is the fix for AUDIT R5):
//   - 'paused-funds' rows join the main queue and resume once topped up.
//   - 'processing' rows are reconciled first: with a Wise transfer id the
//     transfer is polled (completed -> completed, failed -> re-credit);
//     without one nothing ever left, so the row goes back to 'requested'
//     and retries. No row sits in 'processing' forever any more.
//
// Nothing here is faked: 'completed' requires Wise's own confirmation.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/wallet/server';
import { getLockInfo, getWithdrawalGateInfo, isOwnerUserId, orderPayoutQueue, MAX_QUEUE_BATCH } from '@/lib/wallet/lock';
import { queueCanRun, summarizeRun } from '@/lib/wallet/payout';
import { debitWallet, creditWallet } from '@/lib/wallet/ledger';
import { recreditWithdrawal } from '@/lib/payouts/etransfer';
import {
  getPayoutSettings,
  etransferCanRun,
  auditPayout,
} from '@/lib/payouts/settings';
import {
  createInteracQuote,
  quoteFeeCents,
  createInteracRecipient,
  createTransfer,
  fundTransfer,
  getTransfer,
  getWiseCadBalance,
  transferBelongsToWithdrawal,
  wiseStateToStatus,
  wiseEnv,
} from '@/lib/payouts/wise';
import { appendLedger } from '@/lib/ledger/write';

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

// A Wise transfer that has not been funded yet. Anything else means the
// money already left the platform balance — never fund it twice.
function transferNeedsFunding(rawState) {
  const s = String(rawState || '').toLowerCase();
  return s === 'incoming_payment_waiting' || s === 'created' || s === '';
}

/**
 * Re-credit a failed Wise withdrawal — with the audit-row hole closed.
 * recreditWithdrawal decides debit-vs-hold from the 'wise_funded' audit
 * row, but auditPayout is best-effort and swallows failures, so that row
 * can be missing even when the wallet WAS debited (debit-first ordering);
 * a hold-release then would not restore the money. The wallet_transactions
 * debit row (reference wallet:withdrawal:<id>) is written atomically with
 * the debit itself, so it is the reliable signal: debited-but-unaudited
 * is credited back directly, and recreditWithdrawal handles the rest.
 */
async function recreditFailedWithdrawal(admin, w, reason) {
  const { data: debitRow } = await admin
    .from('wallet_transactions')
    .select('id')
    .eq('reference', `wallet:withdrawal:${w.id}`)
    .eq('kind', 'debit')
    .limit(1)
    .maybeSingle();
  const { data: fundedAudit } = await admin
    .from('payout_audit_log')
    .select('id')
    .eq('withdrawal_id', w.id)
    .eq('action', 'wise_funded')
    .limit(1)
    .maybeSingle();
  if (debitRow && !fundedAudit) {
    await creditWallet(admin, w.user_id, {
      program: 'payout_refund',
      amountCents: w.amount_cents,
      reason: `E-Transfer refunded: ${reason}`,
      reference: `wallet:withdrawal:${w.id}:refund`,
      currency: 'cad',
    });
    await setWithdrawal(admin, w.id, { status: 'failed', note: `E-Transfer refunded: ${reason}`.slice(0, 500) });
    await auditPayout(admin, {
      withdrawalId: w.id,
      userId: w.user_id,
      action: 'refunded',
      detail: { reason: String(reason).slice(0, 300), was_debited: true },
    });
    return;
  }
  await recreditWithdrawal(admin, w.id, reason);
}

/**
 * Unified-ledger rows for a funded e-transfer: one 'debit' row (the
 * wallet debit) and one 'payout' row (the Wise rail), sharing
 * processor 'wise' + the withdrawal id as the reference so the
 * reconcile route pairs them. Idempotent — a second call for the
 * same withdrawal is a no-op duplicate. Never throws: the queue has
 * no Stripe retry path, so a failure is logged loudly + written to
 * the payout audit log and the run continues (the withdrawal row +
 * audit log stay the source of truth; the ledger row is backfilled
 * by reconcile once the table exists). The Wise fee goes in meta —
 * olympus_cost_cents stays 0 until Merlin rules otherwise
 * (supabase/ledger.sql header).
 */
async function recordEtransferLedger(admin, w, transferId, feeCents) {
  const rows = [
    {
      user_id: w.user_id, surface: 'wallet', kind: 'debit',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: 'cad', processor: 'wise',
      processor_reference: String(w.id), status: 'settled',
      meta: { wise_transfer_id: transferId || null },
    },
    {
      user_id: w.user_id, surface: 'wallet', kind: 'payout',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: 'cad', processor: 'wise',
      processor_reference: String(w.id), status: 'settled',
      meta: { wise_transfer_id: transferId || null, wise_fee_cents: Math.round(Number(feeCents) || 0) },
    },
  ];
  for (const entry of rows) {
    const res = await appendLedger(admin, entry);
    if (!res.ok) {
      console.error('E-transfer queue: ledger write failed — movement NOT in unified ledger:', res.reason, res.error || '', 'withdrawal', w.id, 'kind', entry.kind);
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'ledger_write_failed',
        detail: { reason: res.reason, kind: entry.kind, error: String(res.error || '').slice(0, 200) },
      });
    }
  }
}

export const GET = apiGuard(async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error('E-transfer queue cron is not configured yet (CRON_SECRET).');
  const auth = req.headers.get('authorization') || '';
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const admin = await getServiceClient();
  if (!admin) throw new Error('The payout service is not connected yet.');

  // Gate 1+2: lock lifted AND Merlin's release (same as the Christmas queue).
  const lock = await getLockInfo(admin, new Date());
  const { data: release } = await admin.from('payout_releases').select('id').limit(1).maybeSingle();
  if (!queueCanRun({ locked: lock.locked, released: !!release })) {
    return Response.json({
      ok: true,
      ran: false,
      reason: lock.locked ? 'withdrawals-locked' : 'not-released',
    });
  }

  // Gate 3+4: the e-transfer kill-switch.
  let settings;
  try {
    settings = await getPayoutSettings(admin);
  } catch (e) {
    return Response.json({ ok: true, ran: false, reason: 'settings-unavailable', detail: String(e.message || e).slice(0, 120) });
  }
  if (!etransferCanRun(settings)) {
    return Response.json({
      ok: true,
      ran: false,
      reason: !settings.etransfer_enabled ? 'etransfer-disabled' : 'etransfer-not-approved',
      wise_env: wiseEnv(),
    });
  }

  // Withdrawal gate (Merlin, Dec 10, 2026): until e-transfer launches,
  // only Merlin's own account may withdraw. Read once per run.
  const withdrawalGate = await getWithdrawalGateInfo(admin);

  const results = [];

  // --- Reconcile pass: rows stuck in 'processing' from earlier runs. ---
  // With a transfer id, ask Wise what actually happened; without one,
  // nothing ever left, so the row goes back to 'requested' and retries.
  // Runs BEFORE the main load so a reset row is processed in this same run.
  const { data: stuck } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, wise_transfer_id, created_at')
    .eq('status', 'processing')
    .eq('payout_method', 'interac')
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  for (const w of stuck || []) {
    if (!w.wise_transfer_id) {
      await safeSetWithdrawal(admin, w.id, {
        status: 'requested',
        note: 'E-Transfer attempt left no Wise transfer — queued again.',
      });
      await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'stranded_reset', detail: { reason: 'processing_without_transfer' } });
      results.push({ id: w.id, outcome: 'retried', reason: 'processing without transfer — reset to requested' });
      continue;
    }
    try {
      const transfer = await getTransfer({ transferId: w.wise_transfer_id });
      if (!transferBelongsToWithdrawal(transfer, w.id)) {
        // The recorded transfer id belongs to a different withdrawal
        // (or none) — never complete or re-credit this row from it.
        // It stays 'processing' for Merlin's review.
        await auditPayout(admin, {
          withdrawalId: w.id, userId: w.user_id, action: 'reconcile_transfer_mismatch',
          detail: { wise_transfer_id: w.wise_transfer_id, customer_transaction_id: String(transfer?.customerTransactionId || '') },
        });
        results.push({ id: w.id, outcome: 'failed', reason: 'transfer ownership mismatch — needs review' });
        continue;
      }
      const mapped = wiseStateToStatus(transfer?.status);
      if (mapped === 'completed') {
        await setWithdrawal(admin, w.id, {
          status: 'completed',
          note: `E-Transfer delivered via Wise (${w.wise_transfer_id}).`,
          processed_at: new Date().toISOString(),
        });
        await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'wise_reconciled_completed', detail: { wise_transfer_id: w.wise_transfer_id, state: String(transfer?.status || '') } });
        await recordEtransferLedger(admin, w, w.wise_transfer_id, 0);
        results.push({ id: w.id, outcome: 'paid', via: 'reconcile' });
      } else if (mapped === 'failed') {
        await recreditFailedWithdrawal(admin, w, `Wise reported transfer state: ${String(transfer?.status || 'unknown')}`);
        results.push({ id: w.id, outcome: 'failed', reason: 'transfer failed — re-credited' });
      } else {
        results.push({ id: w.id, outcome: 'skipped', reason: `still processing (Wise: ${String(transfer?.status || 'unknown')})` });
      }
    } catch (e) {
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'reconcile_poll_failed',
        detail: { error: String(e.message || e).slice(0, 300) },
      });
      results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
    }
  }

  // Main queue: 'requested' AND 'paused-funds' (a topped-up platform
  // balance resumes paused rows on the next run — nothing is stranded).
  const { data: queued, error: qErr } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, destination_label, note, created_at')
    .in('status', ['requested', 'paused-funds'])
    .eq('payout_method', 'interac')
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  if (qErr) throw new Error(`Could not load the queue: ${qErr.message}`);
  if (!queued || !queued.length) {
    return Response.json({ ok: true, ran: true, processed: results.length, summary: summarizeRun(results), wise_env: wiseEnv() });
  }

  // Balance check (Dec 10, 2026): no payout is queued without confirmed
  // CAD funds. The Wise balance is read once per run; the loop tracks a
  // running remaining balance and stops (strict FIFO) before any row
  // whose amount + fee it cannot cover. A failed balance read stops
  // the run fail-closed — an unknown balance is never treated as
  // funds available. The fund-failure path below stays as the backstop.
  // (Runs AFTER the reconcile pass so a balances-API outage never
  // blocks reconciliation of money already in flight.)
  let remainingBalanceCents;
  try {
    const balance = await getWiseCadBalance();
    if (!balance.found) {
      return Response.json({ ok: true, ran: false, reason: 'balance-unavailable', detail: 'No CAD balance on the Wise profile.' });
    }
    remainingBalanceCents = balance.cents;
  } catch (balanceErr) {
    return Response.json({ ok: true, ran: false, reason: 'balance-unavailable', detail: String(balanceErr.message || balanceErr).slice(0, 200) });
  }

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
    // honest note and an audit row, and the next run after the launch
    // pays it.
    if (withdrawalGate.ownerOnly && !(await isOwnerUserId(admin, w.user_id))) {
      await safeSetWithdrawal(admin, w.id, {
        note: 'Withdrawals open when e-transfer launches — held until then.',
      });
      await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'withdrawal_gate_skipped', detail: { reason: 'owner_only_until_etransfer' } });
      results.push({ id: w.id, outcome: 'skipped', reason: 'withdrawal gate — owner only until e-transfer launches' });
      continue;
    }
    // Flags for the reconcile-on-failure path: exactly what moved.
    let debited = false;
    let funded = false;
    let transferId = null;
    try {
      const { data: recipient } = await admin
        .from('payout_recipients')
        .select('id, interac_email, legal_name, wise_recipient_id')
        .eq('user_id', w.user_id)
        .eq('method', 'interac')
        .maybeSingle();
      if (!recipient) {
        await setWithdrawal(admin, w.id, {
          note: 'Add your Interac e-Transfer email (Payouts → Interac) to join the automatic queue.',
        });
        await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'awaiting_recipient', detail: {} });
        results.push({ id: w.id, outcome: 'awaiting-destination' });
        continue;
      }

      // Idempotency: if an earlier run already created a Wise transfer for
      // this withdrawal (retry after a crash), reuse it — never create a
      // second one. Poll it first: an already-funded transfer must not be
      // funded twice, and a terminal one is reconciled, not re-paid.
      const { data: existing } = await admin
        .from('wallet_withdrawals')
        .select('wise_transfer_id, status')
        .eq('id', w.id)
        .maybeSingle();
      let feeCents = 0;
      if (existing?.wise_transfer_id) {
        transferId = existing.wise_transfer_id;
        let transfer;
        try {
          transfer = await getTransfer({ transferId });
        } catch (pollErr) {
          results.push({ id: w.id, outcome: 'skipped', reason: 'transfer status unavailable', error: String(pollErr.message || pollErr).slice(0, 160) });
          continue;
        }
        if (!transferBelongsToWithdrawal(transfer, w.id)) {
          await auditPayout(admin, {
            withdrawalId: w.id, userId: w.user_id, action: 'transfer_mismatch',
            detail: { wise_transfer_id: transferId, customer_transaction_id: String(transfer?.customerTransactionId || '') },
          });
          results.push({ id: w.id, outcome: 'failed', reason: 'transfer ownership mismatch — needs review' });
          continue;
        }
        const mapped = wiseStateToStatus(transfer?.status);
        if (mapped === 'completed') {
          await setWithdrawal(admin, w.id, {
            status: 'completed',
            note: `E-Transfer delivered via Wise (${transferId}).`,
            processed_at: new Date().toISOString(),
          });
          await recordEtransferLedger(admin, w, transferId, 0);
          results.push({ id: w.id, outcome: 'paid', via: 'reconcile' });
          continue;
        }
        if (mapped === 'failed') {
          await recreditFailedWithdrawal(admin, w, `Wise reported transfer state: ${String(transfer?.status || 'unknown')}`);
          results.push({ id: w.id, outcome: 'failed', reason: 'transfer failed — re-credited' });
          continue;
        }
        funded = !transferNeedsFunding(transfer?.status);
      } else {
        // Balance pre-gate: the amount alone must fit before a quote
        // is even created (the fee is only known after the quote).
        if (remainingBalanceCents < w.amount_cents) {
          await setWithdrawal(admin, w.id, {
            status: 'paused-funds',
            note: 'Queued — awaiting platform CAD balance. Resumes automatically.',
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'paused_funds', detail: { reason: 'wise_balance_short', need_cents: w.amount_cents, have_cents: remainingBalanceCents } });
          stoppedOnFunds = true; // strict FIFO
          results.push({ id: w.id, outcome: 'paused-funds' });
          continue;
        }
        const quote = await createInteracQuote({ amountCents: w.amount_cents });
        feeCents = quoteFeeCents(quote);
        await auditPayout(admin, {
          withdrawalId: w.id, userId: w.user_id, action: 'wise_quote',
          detail: { quote_id: quote.id, fee_cents: feeCents, amount_cents: w.amount_cents },
        });

        // Balance pre-gate, with the real fee: amount + fee must fit
        // in the remaining balance before the transfer is created.
        if (remainingBalanceCents < w.amount_cents + feeCents) {
          await setWithdrawal(admin, w.id, {
            status: 'paused-funds',
            note: 'Queued — awaiting platform CAD balance. Resumes automatically.',
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'paused_funds', detail: { reason: 'wise_balance_short', need_cents: w.amount_cents + feeCents, have_cents: remainingBalanceCents, wise_fee_cents: feeCents } });
          stoppedOnFunds = true; // strict FIFO
          results.push({ id: w.id, outcome: 'paused-funds' });
          continue;
        }

        let wiseRecipientId = recipient.wise_recipient_id;
        if (!wiseRecipientId) {
          const created = await createInteracRecipient({
            email: recipient.interac_email,
            legalName: recipient.legal_name,
          });
          wiseRecipientId = created.id;
          await admin.from('payout_recipients').update({ wise_recipient_id: wiseRecipientId }).eq('id', recipient.id);
        }

        const transfer = await createTransfer({
          quoteUuid: quote.id,
          recipientId: wiseRecipientId,
          withdrawalId: w.id,
          reference: `Olympusverse payout ${String(w.id).slice(0, 8)}`,
        });
        transferId = transfer.id;
        await setWithdrawal(admin, w.id, {
          wise_transfer_id: transferId,
          wise_quote_id: String(quote.id),
          note: 'E-Transfer created — funding from the platform balance.',
        });
        await auditPayout(admin, {
          withdrawalId: w.id, userId: w.user_id, action: 'wise_transfer_created',
          detail: { wise_transfer_id: transferId, wise_fee_cents: feeCents },
        });
      }

      // Balance pre-gate for a resumed (already-created) transfer: the
      // amount must fit in the remaining balance. The quote fee is not
      // re-read here — the fund-failure path below stays the backstop.
      // (Already-funded transfers skip this: their money left in an
      // earlier run.)
      if (!funded && remainingBalanceCents < w.amount_cents) {
        await setWithdrawal(admin, w.id, {
          status: 'paused-funds',
          note: 'Queued — awaiting platform CAD balance. Resumes automatically.',
        });
        await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'paused_funds', detail: { reason: 'wise_balance_short', need_cents: w.amount_cents, have_cents: remainingBalanceCents } });
        stoppedOnFunds = true; // strict FIFO
        results.push({ id: w.id, outcome: 'paused-funds' });
        continue;
      }

      // Debit BEFORE the rail: money never leaves the platform before the
      // wallet is debited. Idempotent on wallet:withdrawal:<id>, so a
      // resumed run cannot debit twice.
      try {
        await debitWallet(admin, w.user_id, {
          program: 'withdrawal',
          amountCents: w.amount_cents,
          reason: `Interac e-Transfer to ${recipient.interac_email} — Wise transfer ${transferId}`,
          reference: `wallet:withdrawal:${w.id}`,
          fromHeld: true,
        });
        debited = true;
      } catch (debitErr) {
        if (funded) {
          // The transfer is already funded in Wise — money is in flight
          // even though the debit failed. Never mark this 'failed' (that
          // would re-credit money that already left); it stays 'processing'
          // for the webhook / reconcile pass, flagged for review.
          await setWithdrawal(admin, w.id, {
            status: 'processing',
            note: `E-Transfer funded via Wise (${transferId}) but the wallet debit failed — needs review.`,
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'debit_failed_funded', detail: { error: String(debitErr.message || debitErr).slice(0, 200) } });
          results.push({ id: w.id, outcome: 'paid', reason: 'funded — debit failed, needs review', wise_transfer_id: transferId });
          continue;
        }
        if (/held funds do not cover/i.test(String(debitErr.message || ''))) {
          await setWithdrawal(admin, w.id, {
            status: 'failed',
            note: 'Wallet hold did not cover this payout. Contact support — the Wise transfer was not funded.',
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'debit_failed', detail: { error: String(debitErr.message || debitErr).slice(0, 200) } });
          results.push({ id: w.id, outcome: 'failed', error: 'held funds short' });
          continue;
        }
        throw debitErr;
      }

      if (!funded) {
        try {
          await fundTransfer({ transferId });
          funded = true;
          // The money has left the platform balance: reserve it in the
          // running total so the next row in this run cannot spend it
          // twice. (feeCents is 0 on the resumed path — the fee there
          // is unknown without re-reading the quote; the fund-failure
          // path stays the backstop for that delta.)
          remainingBalanceCents -= (w.amount_cents + feeCents);
        } catch (fundErr) {
          const msg = String(fundErr.message || fundErr);
          if (/insufficient funds/i.test(msg)) {
            await setWithdrawal(admin, w.id, {
              status: 'paused-funds',
              note: 'Queued — awaiting platform CAD balance. Resumes automatically (wallet already debited).',
            });
            await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'paused_funds', detail: { reason: 'wise_balance_short' } });
            stoppedOnFunds = true; // strict FIFO
            results.push({ id: w.id, outcome: 'paused-funds' });
            continue;
          }
          throw fundErr;
        }
      }

      // Money has left the platform CAD balance and the wallet is debited.
      // The Wise fee comes off the platform's side; the user is owed the full amount.
      await setWithdrawal(admin, w.id, {
        status: 'processing',
        note: `E-Transfer sent via Wise (${transferId}). The recipient has 3 days to claim it.`,
        processed_at: new Date().toISOString(),
      });
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'wise_funded',
        detail: { wise_transfer_id: transferId, amount_cents: w.amount_cents, wise_fee_cents: feeCents },
      });
      await recordEtransferLedger(admin, w, transferId, feeCents);
      results.push({ id: w.id, outcome: 'paid', wise_transfer_id: transferId });
    } catch (e) {
      // Reconcile, don't park: the row's fate depends on what moved.
      //   funded          -> money left Wise; the webhook / reconcile pass
      //                      owns completion, so 'processing' is correct.
      //   debited, !funded -> the rail never moved money: credit the debit
      //                      straight back and retry as 'requested'.
      //   neither          -> nothing moved: retry as 'requested'.
      // Nothing is ever left in 'processing' with a "Will retry" note and
      // no path back — that was the stranding.
      try {
        if (funded) {
          await setWithdrawal(admin, w.id, {
            status: 'processing',
            note: `E-Transfer funded via Wise (${transferId || 'unknown'}). Awaiting Wise confirmation.`,
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'funded_unrecorded', detail: { error: String(e.message || e).slice(0, 200) } });
          results.push({ id: w.id, outcome: 'paid', reason: 'funded — completion pending', wise_transfer_id: transferId });
        } else if (debited) {
          await creditWallet(admin, w.user_id, {
            program: 'payout_refund',
            amountCents: w.amount_cents,
            reason: `E-Transfer funding failed — refunded: ${String(e.message || e).slice(0, 120)}`,
            reference: `wallet:withdrawal:${w.id}:refund`,
            currency: 'cad',
          });
          await setWithdrawal(admin, w.id, {
            status: 'requested',
            note: `E-Transfer funding failed: ${String(e.message || e).slice(0, 160)}. Queued again.`,
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'fund_failed_recredited', detail: { error: String(e.message || e).slice(0, 300) } });
          results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
        } else {
          await setWithdrawal(admin, w.id, {
            status: 'requested',
            note: `E-Transfer attempt failed: ${String(e.message || e).slice(0, 160)}. Queued again.`,
          });
          await auditPayout(admin, {
            withdrawalId: w.id, userId: w.user_id, action: 'attempt_failed',
            detail: { error: String(e.message || e).slice(0, 300) },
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
    wise_cad_balance_remaining_cents: remainingBalanceCents,
    wise_env: wiseEnv(),
    summary: summarizeRun(results),
  });
});
