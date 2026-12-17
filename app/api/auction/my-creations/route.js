// GET /api/auction/my-creations — the sell picker's creations.
// Authed. General users get their own world_engine_assets; Merlin gets
// the union of both owner accounts (lib/auction/owner-accounts.js), so
// forge creations made under either account appear. All categories —
// no type filter excludes creature/asset_link/saber-minted weapons.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { getAdminClient, getUserFromRequest } from '@/lib/world-engine/server';
import { clampInt, publicAssetFields } from '@/lib/auction/helpers';
import { resolveSellerAccountIds } from '@/lib/auction/owner-accounts';

export const GET = apiGuard(async function GET(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { user } = auth;

  const admin = await getAdminClient();
  if (!admin) return NextResponse.json({ error: 'The service is not configured yet.' }, { status: 503 });

  const url = new URL(req.url);
  const limit = clampInt(url.searchParams.get('limit'), 1, 200, 100);
  const accountIds = await resolveSellerAccountIds(admin, user);

  const { data, error } = await admin
    .from('world_engine_assets')
    .select('id, user_id, display_name, category, asset_url, generation_params, prompt, created_at, is_listed, listing_type, starting_bid_cents, buy_now_price_cents')
    .in('user_id', accountIds)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return NextResponse.json({ error: 'Could not load your creations.' }, { status: 500 });

  return NextResponse.json({
    ok: true,
    account_count: accountIds.length,
    creations: (data || []).map((a) => ({
      ...publicAssetFields(a),
      // Honest provenance for the picker; never another user's data —
      // accountIds is the caller's own account(s) only.
      from_other_account: String(a.user_id) !== String(user.id),
    })),
  });
});
