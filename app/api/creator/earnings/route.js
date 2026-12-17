// app/api/creator/earnings/route.js
// GET /api/creator/earnings — my creator sales: totals + per-sale history.
// Reads the creator_sales rows written by the sale settlement
// (lib/creator/ledger.js creditCreatorSale).
//
// Honest totals: `totals` covers EVERY sale on the account (paged
// through in full), while `sales` is only the most recent `limit` rows
// for display. The studio labels them that way — a "total" that quietly
// stopped at the first page would understate earnings past 50 sales.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireUser } from '@/lib/wallet/server';

const PAGE = 1000;

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The wallet service is not connected yet.');
  const user = await requireUser(req, admin);

  const url = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 50));

  const { data: sales, error } = await admin
    .from('creator_sales')
    .select(
      'id, listing_id, gross_cents, stripe_fee_cents, platform_fee_cents, net_cents, item_label, created_at'
    )
    .eq('seller_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load earnings: ${error.message}`);

  // Totals over all sales, paged so PostgREST's row cap cannot truncate.
  const totals = { gross_cents: 0, stripe_fee_cents: 0, platform_fee_cents: 0, net_cents: 0, count: 0 };
  for (let offset = 0; ; offset += PAGE) {
    const { data: chunk, error: chunkError } = await admin
      .from('creator_sales')
      .select('gross_cents, stripe_fee_cents, platform_fee_cents, net_cents')
      .eq('seller_user_id', user.id)
      .order('created_at', { ascending: true })
      .range(offset, offset + PAGE - 1);
    if (chunkError) throw new Error(`Could not load earnings totals: ${chunkError.message}`);
    const rows = chunk || [];
    for (const r of rows) {
      totals.gross_cents += Number(r.gross_cents) || 0;
      totals.stripe_fee_cents += Number(r.stripe_fee_cents) || 0;
      totals.platform_fee_cents += Number(r.platform_fee_cents) || 0;
      totals.net_cents += Number(r.net_cents) || 0;
      totals.count += 1;
    }
    if (rows.length < PAGE) break;
  }

  return Response.json({ ok: true, totals, sales: sales || [] });
});
