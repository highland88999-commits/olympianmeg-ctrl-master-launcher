// app/api/wallet/admin/release/route.js
// POST /api/wallet/admin/release { withdrawal_id, action, note?, stripe_transfer_id?, connect_account_id? }
// Merlin-only. Money movement stays in his hands — every action is explicit.
//
// Actions:
//   approve        requested -> processing. Optionally attempts an automatic
//                  Stripe transfer when connect_account_id is given AND Stripe
//                  is configured; success completes the payout immediately,
//                  failure leaves it processing with the honest error.
//   mark_completed processing|requested -> completed. For payouts Merlin sent
//                  himself (bank/Interac/dashboard). DEBITS the wallet now —
//                  never before the money actually left.
//   fail | cancel  releases the hold, funds become spendable again, no debit.
//
// Guards (Fix 17):
//   * LOCK: approve and mark_completed refuse while withdrawals are
//     locked (the accumulative lock, read live from wallet_settings
//     with the Dec 11, 2027 constant as the fail-closed fallback).
//     fail/cancel only release a hold, so they are not locked out.
//   * LIQUIDITY: the held wallet funds must cover the payout before
//     any transfer is attempted or any debit lands (checked up front,
//     so a failed debit can never follow money out the door); the
//     automatic-transfer path also checks the platform Stripe balance
//     covers the payout before creating the transfer.
//   * TRANSFER VERIFICATION: a stripe_transfer_id on mark_completed
//     is verified against Stripe (exists, amount + currency match,
//     destination is the user's payout destination, metadata — when
//     it names a withdrawal — names this one, and no other withdrawal
//     already completed with it). An unverifiable id is refused.
//     With NO transfer id, the completion still rests on Merlin's
//     word (bank/Interac/manual sends have no Stripe transfer), and
//     the response says so (transfer_verified: false).
//
// Nothing here is faked: a withdrawal is completed only when the payout is
// really sent (auto transfer succeeded) or Merlin says he sent it.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireOwner, requireOwnerPin } from '@/lib/wallet/server';
import { debitWallet, releaseHold } from '@/lib/wallet/ledger';
import { getLockInfo, getWithdrawalGateInfo, isOwnerUserId } from '@/lib/wallet/lock';
import { verifyTransferForWithdrawal } from '@/lib/wallet/payout-guards';
import { getConnectState } from '@/lib/connect/server';
import { validatePayoutDestination } from '@/lib/wallet/payout-guards';

async function loadWithdrawal(admin, id) {
  const { data, error } = await admin
    .from('wallet_withdrawals')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(`Could not load withdrawal: ${error.message}`);
  if (!data) {
    const e = new Error('Withdrawal not found.');
    e.status = 404;
    throw e;
  }
  return data;
}

async function setStatus(admin, id, patch) {
  const { error } = await admin.from('wallet_withdrawals').update(patch).eq('id', id);
  if (error) throw new Error(`Status update failed: ${error.message}`);
}

/** Try a real Stripe transfer platform -> connected account. Returns transfer id or throws. */
async function stripeTransferTo({ amountCents, currency, connectAccountId, withdrawalId }) {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('Stripe is not configured.');
  const mod = await import('stripe');
  const Stripe = mod.default || mod.Stripe || mod;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const transfer = await stripe.transfers.create({
    amount: amountCents,
    currency: String(currency || 'usd').toLowerCase(),
    destination: connectAccountId,
    description: `Wallet withdrawal ${withdrawalId}`,
    metadata: { withdrawal_id: withdrawalId, product: 'wallet' },
  });
  return transfer.id;
}

async function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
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

/**
 * Lock + wallet-liquidity gates for a money-moving release. Returns a
 * Response to send when the release must be refused, or null when it
 * may proceed. The held funds must cover the payout (the debit takes
 * from held), and withdrawals must not be locked.
 */
async function releaseRefusal(admin, w) {
  // Withdrawal gate (Merlin, Dec 10, 2026): until e-transfer launches,
  // only Merlin's own withdrawals move. fail/cancel bypass this
  // function (they only release a hold), so this refuses approve and
  // mark_completed on any other account's row.
  const gate = await getWithdrawalGateInfo(admin);
  if (gate.ownerOnly && !(await isOwnerUserId(admin, w.user_id))) {
    return Response.json({
      ok: false,
      error: 'Withdrawals open when e-transfer launches — this payout belongs to another account and stays held until then.',
    }, { status: 403 });
  }
  const lock = await getLockInfo(admin, new Date());
  if (lock.locked) {
    return Response.json({
      ok: false,
      error: `Withdrawals are locked until ${lock.locked_until_label}. This payout cannot be released yet.`,
      locked_until: lock.locked_until_iso,
    }, { status: 423 });
  }
  const { data: wallet } = await admin
    .from('wallets')
    .select('balance_cents, held_cents')
    .eq('user_id', w.user_id)
    .maybeSingle();
  const held = Math.round(Number(wallet?.held_cents) || 0);
  if (held < Math.round(Number(w.amount_cents) || 0)) {
    return Response.json({
      ok: false,
      error: 'Held wallet funds do not cover this payout — the hold may have been released already. Check the wallet before releasing.',
    }, { status: 409 });
  }
  return null;
}

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The wallet service is not connected yet.');
  const owner = await requireOwner(req, admin);
  requireOwnerPin(req, owner); // money moves: PIN too

  let body = {};
  try { body = await req.json(); } catch { /* validation below */ }
  const withdrawalId = String(body.withdrawal_id || '').trim();
  const action = String(body.action || '').trim();
  const note = String(body.note || '').slice(0, 280);
  if (!withdrawalId) {
    return Response.json({ ok: false, error: 'withdrawal_id is required.' }, { status: 400 });
  }

  const w = await loadWithdrawal(admin, withdrawalId);

  if (action === 'approve') {
    if (w.status !== 'requested') {
      return Response.json({ ok: false, error: `Cannot approve a ${w.status} withdrawal.` }, { status: 400 });
    }
    const refused = await releaseRefusal(admin, w);
    if (refused) return refused;
    const connectAccountId = String(body.connect_account_id || '').trim();
    if (connectAccountId) {
      // Auditor finding (Dec 10): a body-supplied Connect id must be the
      // withdrawal OWNER's own connected account — never free input. An
      // arbitrary acct_ id here would have sent the owner's held funds
      // to a stranger's account. Same guard as the destination route.
      const connectState = await getConnectState(admin, w.user_id);
      const destCheck = validatePayoutDestination(connectAccountId, connectState);
      if (!destCheck.ok) {
        return Response.json({ ok: false, error: destCheck.error }, { status: destCheck.status || 400 });
      }
      // Attempt the real rail. Success -> completed + debit now.
      try {
        const { data: wallet } = await admin
          .from('wallets')
          .select('currency')
          .eq('user_id', w.user_id)
          .maybeSingle();
        const currency = String(wallet?.currency || 'usd').toLowerCase();
        // Platform liquidity first: never create a transfer the
        // platform balance cannot cover.
        const stripe = await stripeClient();
        if (!stripe) throw new Error('Stripe is not configured.');
        const available = await platformAvailableCents(stripe, currency);
        if (available < Math.round(Number(w.amount_cents) || 0)) {
          return Response.json({
            ok: false,
            error: 'Platform Stripe balance does not cover this payout yet. The withdrawal stays requested.',
          }, { status: 409 });
        }
        const transferId = await stripeTransferTo({
          amountCents: w.amount_cents,
          currency,
          connectAccountId,
          withdrawalId: w.id,
        });
        await debitWallet(admin, w.user_id, {
          program: 'withdrawal',
          amountCents: w.amount_cents,
          reason: `Withdrawal to ${w.destination_label || 'connected account'} — ${transferId}`,
          reference: `wallet:withdrawal:${w.id}`,
          fromHeld: true,
        });
        await setStatus(admin, w.id, {
          status: 'completed',
          stripe_transfer_id: transferId,
          note: note || 'Paid via Stripe transfer.',
          processed_at: new Date().toISOString(),
        });
        return Response.json({ ok: true, status: 'completed', transfer_id: transferId, transfer_verified: true });
      } catch (e) {
        await setStatus(admin, w.id, {
          status: 'processing',
          note: `Auto-transfer failed: ${e.message || e}. Payout still manual.`,
        });
        return Response.json({
          ok: true,
          status: 'processing',
          warning: `Transfer failed (${e.message || e}). Withdrawal is processing — send it manually, then mark completed.`,
        });
      }
    }
    await setStatus(admin, w.id, {
      status: 'processing',
      note: note || 'Approved by Merlin — awaiting manual payout.',
    });
    return Response.json({ ok: true, status: 'processing' });
  }

  if (action === 'mark_completed') {
    if (w.status === 'completed') {
      return Response.json({ ok: false, error: 'Already completed.' }, { status: 400 });
    }
    if (w.status !== 'processing' && w.status !== 'requested') {
      return Response.json({ ok: false, error: `Cannot complete a ${w.status} withdrawal.` }, { status: 400 });
    }
    const refused = await releaseRefusal(admin, w);
    if (refused) return refused;
    const transferId = String(body.stripe_transfer_id || '').trim();
    let transferVerified = false;
    if (transferId) {
      // A claimed Stripe transfer id is verified against Stripe —
      // never taken on trust.
      const stripe = await stripeClient();
      const verification = await verifyTransferForWithdrawal({
        stripe, admin, withdrawal: w, transferId,
      });
      if (!verification.ok) {
        return Response.json({ ok: false, error: verification.error }, { status: verification.status || 400 });
      }
      transferVerified = true;
    }
    // The money really left (Merlin sent it) — debit the held funds now.
    await debitWallet(admin, w.user_id, {
      program: 'withdrawal',
      amountCents: w.amount_cents,
      reason: `Withdrawal to ${w.destination_label || 'bank'} — released by Merlin`,
      reference: `wallet:withdrawal:${w.id}`,
      fromHeld: true,
    });
    await setStatus(admin, w.id, {
      status: 'completed',
      stripe_transfer_id: transferId || String(w.stripe_transfer_id || '').slice(0, 120) || null,
      note: note || 'Payout sent by Merlin.',
      processed_at: new Date().toISOString(),
    });
    return Response.json({ ok: true, status: 'completed', transfer_verified: transferVerified });
  }

  if (action === 'fail' || action === 'cancel') {
    if (w.status === 'completed') {
      return Response.json({ ok: false, error: 'Cannot fail/cancel a completed withdrawal.' }, { status: 400 });
    }
    await releaseHold(admin, w.user_id, w.amount_cents);
    await setStatus(admin, w.id, {
      status: action === 'fail' ? 'failed' : 'canceled',
      note: note || (action === 'fail' ? 'Payout failed — funds released.' : 'Canceled — funds released.'),
      processed_at: new Date().toISOString(),
    });
    return Response.json({ ok: true, status: action === 'fail' ? 'failed' : 'canceled' });
  }

  return Response.json(
    { ok: false, error: 'Unknown action. Use approve, mark_completed, fail, or cancel.' },
    { status: 400 }
  );
});
