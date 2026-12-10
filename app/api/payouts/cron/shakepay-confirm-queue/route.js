// app/api/payouts/cron/shakepay-confirm-queue/route.js
// GET /api/payouts/cron/shakepay-confirm-queue  (CRON_SECRET Bearer <redacted>;
//   wire in vercel.json: every 15 min)
//
// Reconciliation fallback for BTC sends (Shakepay CONFIRM leg). The webhook
// (app/api/payouts/shakepay-webhook) is the primary completion signal; this
// queue catches missed or delayed deliveries by polling every withdrawal
// stuck in 'processing' with a shakepay_send_id.
//
// Runs ONLY when ALL of these hold:
//   1. the accumulative lock has lifted,
//   2. Merlin recorded his one explicit payout release,
//   3. the Shakepay master kill-switch is ON (payout_settings.shakepay_enabled),
//   4. Merlin approved Shakepay payouts (payout_settings.shakepay_approved),
//   5. the CONFIRM leg toggle is on (payout_settings.shakepay_confirm_enabled).
// Otherwise it exits quietly having moved nothing.
//
// Per withdrawal: poll the send status -> map via shakepayStateToStatus ->
//   'completed' -> status 'completed' (only now — never before),
//   'failed'    -> re-credit the wallet (refund or release the hold),
//   'processing'-> leave it; the next run checks again.
//
// Stranded rows (AUDIT R5): 'processing' rows with NO send id have nothing
// to poll, so this queue sends them back to 'requested' — the SEND queue
// retries them (its idempotency key means a broadcast that happened but
// was never recorded is returned, not re-sent). Rows WITH a send id are
// re-selected every run, so a missed webhook never strands them.
//
// Nothing here is faked: 'completed' requires the configured on-chain
// confirmation count.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/wallet/server';
import { getLockInfo, MAX_QUEUE_BATCH } from '@/lib/wallet/lock';
import { queueCanRun, summarizeRun } from '@/lib/wallet/payout';
import { creditWallet } from '@/lib/wallet/ledger';
import { appendLedger } from '@/lib/ledger/write';
import {
  getPayoutSettings,
  shakepayConfirmCanRun,
  auditPayout,
} from '@/lib/payouts/settings';
import {
  getSendStatus,
  shakepayStateToStatus,
  recreditBtcWithdrawal,
  shakepayEnv,
  DEFAULT_CONFIRMATIONS_REQUIRED,
} from '@/lib/payouts/shakepay';

async function setWithdrawal(admin, id, patch) {
  const { error } = await admin.from('wallet_withdrawals').update(patch).eq('id', id);
  if (error) throw new Error(`Status update failed: ${error.message}`);
}

/**
 * Re-credit a failed BTC withdrawal — with the audit-row hole closed.
 * recreditBtcWithdrawal decides debit-vs-hold from the 'shakepay_sent'
 * audit row, but auditPayout is best-effort and swallows failures, so
 * that row can be missing even when the wallet WAS debited (the SEND queue
 * debits before broadcasting); a hold-release then would not restore the
 * money. The wallet_transactions debit row (reference
 * wallet:withdrawal:<id>) is written atomically with the debit itself, so
 * it is the reliable signal: debited-but-unaudited is credited back
 * directly, and recreditBtcWithdrawal handles the rest.
 */
async function recreditFailedBtcWithdrawal(admin, w, reason) {
  const { data: debitRow } = await admin
    .from('wallet_transactions')
    .select('id')
    .eq('reference', `wallet:withdrawal:${w.id}`)
    .eq('kind', 'debit')
    .limit(1)
    .maybeSingle();
  const { data: sentAudit } = await admin
    .from('payout_audit_log')
    .select('id')
    .eq('withdrawal_id', w.id)
    .eq('action', 'shakepay_sent')
    .limit(1)
    .maybeSingle();
  if (debitRow && !sentAudit) {
    await creditWallet(admin, w.user_id, {
      program: 'payout_refund',
      amountCents: w.amount_cents,
      reason: `BTC payout refunded: ${reason}`,
      reference: `wallet:withdrawal:${w.id}:refund`,
      currency: 'cad',
    });
    await setWithdrawal(admin, w.id, { status: 'failed', note: `BTC payout refunded: ${reason}`.slice(0, 500) });
    await auditPayout(admin, {
      withdrawalId: w.id,
      userId: w.user_id,
      action: 'refunded',
      detail: { reason: String(reason).slice(0, 300), was_debited: true },
    });
    return;
  }
  await recreditBtcWithdrawal(admin, w.id, reason);
}

/**
 * Unified-ledger rows for a confirmed BTC send: one 'debit' row and one
 * 'payout' row, processor 'shakepay', withdrawal id as the reference.
 * Idempotent — a second call is a no-op duplicate, so this safely
 * backfills sends whose broadcast-time rows never landed (e.g. sends
 * broadcast before the ledger wiring shipped). Never throws.
 */
async function recordShakepayLedger(admin, w, sendId, txid) {
  const rows = [
    {
      user_id: w.user_id, surface: 'wallet', kind: 'debit',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: 'cad', processor: 'shakepay',
      processor_reference: String(w.id), status: 'settled',
      meta: { shakepay_send_id: sendId || null, txid: txid || null },
    },
    {
      user_id: w.user_id, surface: 'wallet', kind: 'payout',
      gross_cents: w.amount_cents, stripe_fee_cents: 0, platform_fee_cents: 0,
      seller_net_cents: 0, currency: 'cad', processor: 'shakepay',
      processor_reference: String(w.id), status: 'settled',
      meta: { shakepay_send_id: sendId || null, txid: txid || null },
    },
  ];
  for (const entry of rows) {
    const res = await appendLedger(admin, entry);
    if (!res.ok) {
      console.error('Shakepay confirm queue: ledger write failed — movement NOT in unified ledger:', res.reason, res.error || '', 'withdrawal', w.id, 'kind', entry.kind);
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'ledger_write_failed',
        detail: { reason: res.reason, kind: entry.kind, error: String(res.error || '').slice(0, 200) },
      });
    }
  }
}

export const GET = apiGuard(async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error('Shakepay confirm queue cron is not configured yet (CRON_SECRET).');
  const auth = req.headers.get('authorization') || '';
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const admin = await getServiceClient();
  if (!admin) throw new Error('The payout service is not connected yet.');

  const lock = await getLockInfo(admin, new Date());
  const { data: release } = await admin.from('payout_releases').select('id').limit(1).maybeSingle();
  if (!queueCanRun({ locked: lock.locked, released: !!release })) {
    return Response.json({
      ok: true,
      ran: false,
      reason: lock.locked ? 'withdrawals-locked' : 'not-released',
    });
  }

  let settings;
  try {
    settings = await getPayoutSettings(admin);
  } catch (e) {
    return Response.json({ ok: true, ran: false, reason: 'settings-unavailable', detail: String(e.message || e).slice(0, 120) });
  }
  if (!shakepayConfirmCanRun(settings)) {
    return Response.json({
      ok: true,
      ran: false,
      reason: !settings.shakepay_enabled
        ? 'shakepay-disabled'
        : !settings.shakepay_approved
          ? 'shakepay-not-approved'
          : 'shakepay-confirm-disabled',
      shakepay_env: shakepayEnv(),
    });
  }

  const required = Math.max(1, Math.round(Number(settings.shakepay_confirmations_required) || DEFAULT_CONFIRMATIONS_REQUIRED));
  const results = [];

  // --- Stranded rows: 'processing' with no send id has nothing to poll. ---
  // Back to 'requested' so the SEND queue retries them.
  const { data: noSend } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, created_at')
    .eq('status', 'processing')
    .eq('payout_method', 'btc_shakepay')
    .is('shakepay_send_id', null)
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  for (const w of noSend || []) {
    try {
      await setWithdrawal(admin, w.id, {
        status: 'requested',
        note: 'BTC payout has no Shakepay send to confirm — queued again.',
      });
    } catch (err) {
      console.error('Payout queue status update failed:', w.id, err?.message || err);
      continue;
    }
    await auditPayout(admin, { withdrawalId: w.id, userId: w.user_id, action: 'stranded_reset', detail: { reason: 'processing_without_send' } });
    results.push({ id: w.id, outcome: 'retried', reason: 'processing without send — reset to requested' });
  }

  const { data: pending, error: qErr } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, shakepay_send_id, created_at')
    .eq('status', 'processing')
    .eq('payout_method', 'btc_shakepay')
    .not('shakepay_send_id', 'is', null)
    .order('created_at', { ascending: true })
    .limit(MAX_QUEUE_BATCH);
  if (qErr) throw new Error(`Could not load pending sends: ${qErr.message}`);
  if (!pending || !pending.length) {
    return Response.json({ ok: true, ran: true, processed: results.length, confirmations_required: required, summary: summarizeRun(results), shakepay_env: shakepayEnv() });
  }

  for (const w of pending) {
    try {
      const send = await getSendStatus({ sendId: w.shakepay_send_id });
      const mapped = shakepayStateToStatus(send?.status, send?.confirmations, required);
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'shakepay_confirm_poll',
        detail: { shakepay_send_id: w.shakepay_send_id, state: String(send?.status || ''), confirmations: send?.confirmations ?? null, mapped },
      });
      if (mapped === 'completed') {
        await admin.from('wallet_withdrawals').update({
          status: 'completed',
          note: `BTC delivered and confirmed (${send?.confirmations ?? required}+ confirmations${send?.txid ? `, tx ${String(send.txid).slice(0, 16)}…` : ''}).`,
          processed_at: new Date().toISOString(),
        }).eq('id', w.id);
        await auditPayout(admin, {
          withdrawalId: w.id, userId: w.user_id, action: 'delivered',
          detail: { via: 'shakepay_confirm_queue', txid: send?.txid || null },
        });
        await recordShakepayLedger(admin, w, w.shakepay_send_id, send?.txid || null);
        results.push({ id: w.id, outcome: 'paid', via: 'confirm-queue' });
      } else if (mapped === 'failed') {
        await recreditFailedBtcWithdrawal(admin, w, `Shakepay reported send state: ${String(send?.status || 'unknown')}`);
        results.push({ id: w.id, outcome: 'failed', reason: 'send failed — re-credited' });
      } else {
        results.push({ id: w.id, outcome: 'skipped', reason: `still processing (${String(send?.status || 'unknown')})` });
      }
    } catch (e) {
      await auditPayout(admin, {
        withdrawalId: w.id, userId: w.user_id, action: 'confirm_poll_failed',
        detail: { error: String(e.message || e).slice(0, 300) },
      });
      results.push({ id: w.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
    }
  }

  return Response.json({
    ok: true,
    ran: true,
    processed: results.length,
    confirmations_required: required,
    shakepay_env: shakepayEnv(),
    summary: summarizeRun(results),
  });
});
