// app/api/wallet/admin/queue/route.js
// GET /api/wallet/admin/queue — Merlin's payout queue: every withdrawal in
// requested/processing, oldest first. Merlin-only (no-leak rule).
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireOwner, emailForUserId } from '@/lib/wallet/server';
import { queueError } from '@/lib/wallet/admin-errors';

export const GET = apiGuard(async function GET(req) {
  try {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The wallet service is not connected yet.');
  await requireOwner(req, admin);

  const { data, error } = await admin
    .from('wallet_withdrawals')
    .select('id, user_id, amount_cents, status, destination_label, note, created_at')
    .in('status', ['requested', 'processing'])
    .order('created_at', { ascending: true })
    .limit(100);
  if (error) throw new Error(`Could not load queue: ${error.message}`);

  const items = [];
  for (const w of data || []) {
    items.push({ ...w, user_email: await emailForUserId(admin, w.user_id) });
  }

  const { data: release, error: releaseError } = await admin
    .from('payout_releases')
    .select('released_at')
    .order('released_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return Response.json({
    ok: true, queue: items,
    christmas_released: release?.released_at || null,
    // Honest: if the release record could not be read, say so
    // instead of silently showing "not released".
    release_warning: releaseError
      ? 'The Christmas release record could not be read, so its state above may be stale.'
      : null,
  });
  } catch (err) {
    const { status, error } = queueError(err);
    return Response.json({ ok: false, error }, { status });
  }
});
