// app/api/payouts/admin/balance/route.js
// Merlin-only, read-only: the Wise CAD balance behind the e-transfer queue.
//   GET -> Wise env, whether Wise is configured, the available CAD balance,
//          kill-switch state, and the queued Interac total/count.
// Never flips anything, never moves money. When Wise is not configured
// (no token/profile) the balance is reported as unknown, never as zero;
// when the Wise call fails the error is reported and the balance stays
// unknown — an unknown balance is never treated as funds available.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireOwner } from '@/lib/wallet/server';
import { getPayoutSettings, etransferCanRun } from '@/lib/payouts/settings';
import { getWiseCadBalance, wiseEnv } from '@/lib/payouts/wise';

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The payout service is not connected yet.');
  await requireOwner(req, admin);

  const settings = await getPayoutSettings(admin);
  const configured = Boolean(
    String(process.env.WISE_API_TOKEN || '').trim() &&
      String(process.env.WISE_PROFILE_ID || '').trim(),
  );

  let balance = null;
  let balanceError = null;
  if (configured) {
    try {
      balance = await getWiseCadBalance();
    } catch (e) {
      balanceError = String(e?.message || e).slice(0, 200);
    }
  }

  const { data: queued } = await admin
    .from('wallet_withdrawals')
    .select('amount_cents')
    .eq('payout_method', 'interac')
    .in('status', ['requested', 'paused-funds']);
  const queuedRows = Array.isArray(queued) ? queued : [];
  const queuedTotalCents = queuedRows.reduce(
    (sum, r) => sum + Math.round(Number(r.amount_cents) || 0),
    0,
  );

  return Response.json({
    ok: true,
    wise_env: wiseEnv(),
    wise_configured: configured,
    cad_balance: balance, // { cents, found, balanceId } or null when unknown
    balance_error: balanceError,
    kill_switch: {
      etransfer_enabled: !!settings.etransfer_enabled,
      etransfer_approved: !!settings.etransfer_approved,
      can_run: etransferCanRun(settings),
    },
    queued_interac: { count: queuedRows.length, total_cents: queuedTotalCents },
    covers_queue: balance && balance.found ? balance.cents >= queuedTotalCents : null,
  });
});
