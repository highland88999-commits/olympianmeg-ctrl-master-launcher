// app/api/wallet/destination/route.js
// POST /api/wallet/destination { payout_destination }
// The user saves where autonomous payouts go (their Stripe Connect
// account id). Stored service-side; the UI shows a label only.
// Required before a withdrawal can join the automatic Christmas queue.
//
// OWNERSHIP (Fix 17): the value is validated, never free text. A
// non-empty destination must be the Stripe Connect account id from
// the user's OWN Connect onboarding record (connect_accounts,
// written at onboarding and flipped ready by the Connect webhook).
// Anything else — another user's account id, a made-up id, a value
// with no Connect record behind it — is rejected, so the payout
// queue can never be pointed at someone else's account. Saving an
// empty value clears the destination.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireUser } from '@/lib/wallet/server';
import { getOrCreateWallet } from '@/lib/wallet/ledger';
import { getConnectState } from '@/lib/connect/server';
import { validatePayoutDestination } from '@/lib/wallet/payout-guards';

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The wallet service is not connected yet.');
  const user = await requireUser(req, admin);

  let body = {};
  try { body = await req.json(); } catch { /* validation below */ }
  const destination = String(body.payout_destination || '').trim().slice(0, 128);

  const connectState = await getConnectState(admin, user.id);
  const check = validatePayoutDestination(destination, connectState);
  if (!check.ok) {
    return Response.json({ ok: false, error: check.error }, { status: check.status || 400 });
  }

  const wallet = await getOrCreateWallet(admin, user.id);
  const { error } = await admin
    .from('wallets')
    .update({ payout_destination: destination })
    .eq('id', wallet.id);
  if (error) throw new Error(`Could not save the payout destination: ${error.message}`);

  const masked = destination
    ? `${destination.slice(0, 4)}…${destination.slice(-4)}`
    : '';
  return Response.json({ ok: true, saved: !!destination, masked, verified: !!destination });
});
