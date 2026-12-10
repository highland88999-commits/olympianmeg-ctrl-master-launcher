// app/api/payouts/cron/shakepay-queue/route.js
// GET /api/payouts/cron/shakepay-queue  (CRON_SECRET Bearer <redacted>;
//   wire in vercel.json: every 15 min)
//
// The automated BTC payout queue (Shakepay leg). Stripe stays the money-in
// rail and the wallet ledger stays the book of record; Shakepay is the BTC
// payout leg only — users receive BTC and convert to CAD inside Shakepay
// themselves.
//
// Runs ONLY when ALL of these hold:
//   1. the accumulative lock has lifted (same doomsday rule as everything),
//   2. Merlin recorded his one explicit payout release (payout_releases),
//   3. the Shakepay master kill-switch is ON (payout_settings.shakepay_enabled),
//   4. Merlin approved Shakepay payouts (payout_settings.shakepay_approved),
//   5. the SEND leg toggle is on (payout_settings.shakepay_send_enabled).
// Otherwise it exits quietly having moved nothing.
//
// Per withdrawal (strict FIFO, payout_method = 'btc_shakepay'):
//   1. Load the user's BTC recipient. Missing/invalid -> stays 'requested'
//      with an honest note, queue SKIPS on (user-actionable).
//   2. Fresh BTC/CAD rate -> convert amount_cents to sats. Below dust ->
//      honest failure (user-actionable: raise the withdrawal).
//   3. Liquidity gate: the platform Shakepay BTC balance must cover the
//      sats. Short -> status 'paused-funds' ("Queued — awaiting platform
//      BTC."), queue STOPS here; the next run resumes (the FUND queue
//      tops the balance up automatically).
//   4. Debit the held wallet funds BEFORE broadcasting the send. Sats never
//      leave the platform before the wallet is debited; if the send then
//      fails, the debit is credited straight back and the row retries.
//   5. Create the BTC send (idempotent: Idempotency-Key =
//      shakepay:<withdrawal_id>, plus a pre-check on shakepay_send_id — a
//      send recorded by an earlier run is reused, never sent twice).
//   6. On broadcast: status 'processing'. 'completed' is written ONLY by
//      the Shakepay webhook or the CONFIRM queue after the configured
//      on-chain confirmations. A send failure re-credits the wallet.
//
// Stranded rows are re-selected every run (this is the fix for AUDIT R5):
//   - 'paused-funds' rows join the main queue and resume once topped up.
//   - 'processing' rows with no shakepay_send_id (a crash before the send
//     was recorded) go back to 'requested' and retry — the send
//     idempotency key means the retry returns the original send instead
//     of broadcasting twice. Rows WITH a send id belong to the CONFIRM
//     queue, which polls them every run.
//
// Nothing here is faked: 'completed' requires on-chain confirmation.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/wallet/server';
import { getLockInfo, getWithdrawalGateInfo, isOwnerUserId, orderPayoutQueue, MAX_QUEUE_BATCH } from '@/lib/wallet/lock';
import { queueCanRun, summarizeRun } from '@/lib/wallet/payout';
import { debitWallet, creditWallet } from '@/lib/wallet/ledger';
import { appendLedger } from '@/lib/ledger/write';
import {
  getPayoutSettings,
  shakepaySendCanRun,
  auditPayout,
} from '@/lib/payouts/settings';
import {
  getBtcBalanceSats,
  getBtcCadRate,
  satsForCadCents,
  isValidBtcAddress,
  createBtcSend,
  BTC_DUST_SATS,
  shakepayEnv,
} from '@/lib/payouts/shakepay';

async function setWithdrawal(admin, id, patch) {
  const { error } = await admin.from('wallet_withdrawals').update(patch).eq('id', id);
  if (error) throw new Error(`Status update failed: ${error.message}`);
}

/** Best-effort status write: one bad row must never kill the batch (same helper as the e-transfer + Christmas queues). */
async function safeSetWithdrawal(admin, id, patch) {
  try {
    await setWithdrawal(admin, id, patch);
  } catch (err) {
    console.error('Payout queue status update failed:', id, err?.message || err);
  }
}

/**
 * Unified-ledger rows for a broadcast BTC send: one 'debit' row (the
 * wallet debit) and one 'payout' row (the Shakepay rail), sharing
 * processor 'shakepay' + the withdrawal id as the reference so the
 * reconcile route pairs them. Idempotent — a second call for the same
 * withdrawal is a no-op duplicate. Never throws: the queue has no
 * Stripe retry path, so a failure is logged loudly + written to the
 * payout audit log and the run continues (the withdrawal row + audit
 * log stay the source of truth; the confirm queue re-records them when
 * the send confirms).
 */
async function recordShakepayLedger(admin, w, sendId, sats, txid) {
  const rows = [
    {
      user_id: w.user_id, surface: 'wallet', kind: 'debit',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: 'cad', processor: 'shakepay',
      processor_reference: String(w.id), status: 'settled',
      meta: { shakepay_send_id: sendId || null, sats: sats ?? null, txid: txid || null },
    },
    {
      user_id: w.user_id, surface: 'wallet', kind: 'payout',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: 'cad', processor: 'shakepay',
      processor_reference: String(w.id), status: 'settled',
      meta: { shakepay_send_id: sendId || null, sats: sats ?? null, txid: txid || null },
    },
  ];
  for (const entry of rows) {
    const res = await appendLedger(admin, entry);
    if (!res.ok) {
      console.error('Shakepay queue: ledger write failed — movement NOT in unified ledger:', res.reason, res.error || '', 'withdrawal', w.id, 'kind', entry.kind);
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'ledger_write_failed',
        detail: { reason: res.reason, kind: entry.kind, error: String(res.error || '').slice(0, 200) },
      });
    }
  }
}

export const GET = apiGuard(async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error('Shakepay queue cron is not configured yet (CRON_SECRET).');
  const auth = req.headers.get('authorization') || '';
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const admin = await getServiceClient();
  if (!admin) throw new Error('The payout service is not connected yet.');

  // Gate 1+2: lock lifted AND Merlin's release (same as the other queues).
  const lock = await getLockInfo(admin, new Date());
  const { data: release } = await admin.from('payout_releases').select('id').limit(1).maybeSingle();
  if (!queueCanRun({ locked: lock.locked, released: !!release })) {
    return Response.json({
      ok: true,
      ran: false,
      reason: lock.locked ? 'withdrawals-locked' : 'not-released',
    });
  }

  // Withdrawal gate (Merlin, Dec 10, 2026): until e-transfer launches,
  // only Merlin's own account may withdraw. Read once per run.
  const withdrawalGate = await getWithdrawalGateInfo(admin);

  // Gate 3+4+5: the Shakepay master switch + SEND leg toggle.
  let settings;
  try {
    settings = await getPayoutSettings(admin);
  } catch (e) {
    return Response.json({ ok: true, ran: false, reason: 'settings-unavailable', detail: String(e.message || e).slice(0, 120) });
  }
  if (!shakepaySendCanRun(settings)) {
    return Response.json({
      ok: true,
      ran: false,
      reason: !settings.shakepay_enabled
        ? 'shakepay-disabled'
        : !settings.shakepay_approved
          ? 'shakepay-not-approved'
          : 'shakepay-send-disabled',
      shakepay_env: shakepayEnv(),
    });
  }

  const results = [];

  // --- Reconcile pass: 'processing' rows with no send id. ---
  // No send was ever recorded, so nothing was broadcast that the CONFIRM
  // queue could poll. Back to 'requested'; the send idempotency key makes
  // the retry safe (a broadcast that happened but was never recorded is
  // returned, not re-sent). Runs BEFORE the main load so a reset row is
  // processed in this same run.
  const { data: stuck } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, created_at')
    .eq('status', 'processing')
    .eq('payout_method', 'btc_shakepay')
    .is('shakepay_send_id', null)
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  for (const w of stuck || []) {
    try {
      await setWithdrawal(admin, w.id, {
        status: 'requested',
        note: 'BTC payout attempt left no Shakepay send — queued again.',
      });
    } catch (err) {
      console.error('Payout queue status update failed:', w.id, err?.message || err);
      continue;
    }
    await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'stranded_reset', detail: { reason: 'processing_without_send' } });
    results.push({ id: w.id, outcome: 'retried', reason: 'processing without send — reset to requested' });
  }

  // Main queue: 'requested' AND 'paused-funds' (a topped-up platform BTC
  // balance resumes paused rows on the next run — nothing is stranded).
  const { data: queued, error: qErr } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, destination_label, note, created_at')
    .in('status', ['requested', 'paused-funds'])
    .eq('payout_method', 'btc_shakepay')
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  if (qErr) throw new Error(`Could not load the queue: ${qErr.message}`);
  if (!queued || !queued.length) {
    return Response.json({ ok: true, ran: true, processed: results.length, summary: summarizeRun(results), shakepay_env: shakepayEnv() });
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

  // Fresh rate once per run — every withdrawal in this batch converts alike.
  let rate;
  try {
    rate = await getBtcCadRate();
  } catch (e) {
    return Response.json({ ok: true, ran: false, reason: 'rate-unavailable', detail: String(e.message || e).slice(0, 160) });
  }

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
    let sent = false;
    let sendId = null;
    let sendTxid = null;
    let sats = 0;
    try {
      const { data: recipient } = await admin
        .from('payout_recipients')
        .select('id, btc_address, shakepay_reference')
        .eq('user_id', w.user_id)
        .eq('method', 'btc_shakepay')
        .maybeSingle();
      const btcAddress = String(recipient?.btc_address || '').trim();
      if (!recipient || !isValidBtcAddress(btcAddress)) {
        await setWithdrawal(admin, w.id, {
          note: 'Add your Bitcoin address (Payouts → Bitcoin) to join the automatic queue.',
        });
        await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'awaiting_recipient', detail: {} });
        results.push({ id: w.id, outcome: 'awaiting-destination' });
        continue;
      }

      // Idempotency: if an earlier run already created a Shakepay send for
      // this withdrawal (retry after a crash), reuse it — never send twice.
      // A reused send already passed the dust and liquidity gates, so they
      // are not re-applied (a moved rate must not strand an in-flight send).
      const { data: existing } = await admin
        .from('wallet_withdrawals')
        .select('shakepay_send_id, status')
        .eq('id', w.id)
        .maybeSingle();
      const reusingSend = !!existing?.shakepay_send_id;
      if (reusingSend) {
        sendId = existing.shakepay_send_id;
        sent = true;
      }

      sats = satsForCadCents(w.amount_cents, rate);
      if (!reusingSend) {
        if (sats < BTC_DUST_SATS) {
          await setWithdrawal(admin, w.id, {
            note: `This withdrawal converts to ${sats} sats — below the ${BTC_DUST_SATS}-sat dust limit. Withdraw a larger amount to use BTC payouts.`,
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'below_dust', detail: { sats, amount_cents: w.amount_cents } });
          results.push({ id: w.id, outcome: 'awaiting-destination', reason: 'below-dust' });
          continue;
        }

        // Liquidity gate: the platform BTC balance must cover this send.
        // Short -> 'paused-funds', queue STOPS (strict FIFO); the FUND queue
        // tops the balance up and the next run resumes automatically.
        let balanceSats;
        try {
          balanceSats = await getBtcBalanceSats();
        } catch (balErr) {
          throw new Error(`Could not read the platform BTC balance: ${balErr.message}`);
        }
        if (balanceSats < sats) {
          await setWithdrawal(admin, w.id, {
            status: 'paused-funds',
            note: 'Queued — awaiting platform BTC balance. Resumes automatically.',
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'paused_funds', detail: { reason: 'btc_balance_short', need_sats: sats, have_sats: balanceSats } });
          stoppedOnFunds = true; // strict FIFO
          results.push({ id: w.id, outcome: 'paused-funds' });
          continue;
        }
      }

      // Debit BEFORE the rail: sats never leave the platform before the
      // wallet is debited. Idempotent on wallet:withdrawal:<id>, so a
      // resumed run cannot debit twice.
      try {
        await debitWallet(admin, w.user_id, {
          program: 'withdrawal',
          amountCents: w.amount_cents,
          reason: `BTC payout to ${btcAddress.slice(0, 12)}… — Shakepay send ${sendId || 'pending'}`,
          reference: `wallet:withdrawal:${w.id}`,
          fromHeld: true,
        });
        debited = true;
      } catch (debitErr) {
        if (/held funds do not cover/i.test(String(debitErr.message || ''))) {
          await setWithdrawal(admin, w.id, {
            status: 'failed',
            note: 'Wallet hold did not cover this payout. Contact support — no BTC was sent.',
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'debit_failed', detail: { error: String(debitErr.message || debitErr).slice(0, 200) } });
          results.push({ id: w.id, outcome: 'failed', error: 'held funds short' });
          continue;
        }
        throw debitErr;
      }

      if (!sent) {
        const send = await createBtcSend({ address: btcAddress, sats, withdrawalId: w.id });
        sendId = String(send.id);
        sendTxid = send.txid || null;
        sent = true;
        await setWithdrawal(admin, w.id, {
          shakepay_send_id: sendId,
          note: `BTC send broadcast (${sats.toLocaleString()} sats). Awaiting on-chain confirmations.`,
        });
        await auditPayout(admin, {
          withdrawalId: w.id, userId: w.user_id, action: 'shakepay_send_created',
          detail: { shakepay_send_id: sendId, sats, amount_cents: w.amount_cents, btc_cad_rate: rate },
        });
      }

      // Sats have left the platform wallet and the user's wallet is debited.
      await setWithdrawal(admin, w.id, {
        status: 'processing',
        shakepay_send_id: sendId,
        note: `BTC sent via Shakepay (${sendId}). Completed after ${settings.shakepay_confirmations_required || 3} on-chain confirmations.`,
        processed_at: new Date().toISOString(),
      });
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'shakepay_sent',
        detail: { shakepay_send_id: sendId, sats, txid: sendTxid },
      });
      await recordShakepayLedger(admin, w, sendId, sats, sendTxid);
      results.push({ id: w.id, outcome: 'paid', shakepay_send_id: sendId, sats });
    } catch (e) {
      // Reconcile, don't park: the row's fate depends on what moved.
      //   sent            -> sats left the platform; the CONFIRM queue owns
      //                      completion, so 'processing' is correct (and the
      //                      send id is recorded here so it can poll it).
      //   debited, !sent  -> the rail never moved money: credit the debit
      //                      straight back and retry as 'requested'.
      //   neither         -> nothing moved: retry as 'requested'.
      // Nothing is ever left in 'processing' with a "Will retry" note and
      // no path back — that was the stranding.
      try {
        if (sent) {
          await setWithdrawal(admin, w.id, {
            status: 'processing',
            ...(sendId ? { shakepay_send_id: sendId } : {}),
            note: `BTC sent via Shakepay (${sendId || 'unknown'}). Completed after ${settings.shakepay_confirmations_required || 3} on-chain confirmations.`,
            processed_at: new Date().toISOString(),
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'sent_unrecorded', detail: { shakepay_send_id: sendId, error: String(e.message || e).slice(0, 200) } });
          await recordShakepayLedger(admin, w, sendId, sats, sendTxid);
          results.push({ id: w.id, outcome: 'paid', reason: 'sent — completion pending', shakepay_send_id: sendId });
        } else if (debited) {
          await creditWallet(admin, w.user_id, {
            program: 'payout_refund',
            amountCents: w.amount_cents,
            reason: `BTC payout failed — refunded: ${String(e.message || e).slice(0, 120)}`,
            reference: `wallet:withdrawal:${w.id}:refund`,
            currency: 'cad',
          });
          await setWithdrawal(admin, w.id, {
            status: 'requested',
            note: `BTC payout failed: ${String(e.message || e).slice(0, 160)}. Queued again.`,
          });
          await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'send_failed_recredited', detail: { error: String(e.message || e).slice(0, 300) } });
          results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
        } else {
          await setWithdrawal(admin, w.id, {
            status: 'requested',
            note: `BTC payout attempt failed: ${String(e.message || e).slice(0, 160)}. Queued again.`,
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
    shakepay_env: shakepayEnv(),
    btc_cad_rate: rate,
    summary: summarizeRun(results),
  });
});
