// app/api/auction/settle/route.js
// POST /api/auction/settle
//   Close a timed auction. Body: { listing_id }.
//
//   - Anyone signed in can settle once ends_at has passed; the seller may
//     also close their own auction early.
//   - No bids: the listing closes unsold and the item unlists.
//   - With bids: the high bidder wins at the current bid. The winning bid's
//     payment method decides the money path (wallet hold -> debit, or the
//     card authorization is captured). Losing holds are released and marked
//     'refunded'; the winning bid is marked 'won'.
//   - This is the MANUAL trigger. Timed auctions also close on their own
//     via GET /api/auction/settle-cron (CRON_SECRET Bearer <redacted> — wire in
//     vercel.json, e.g. every 15 minutes). Both triggers run the same
//     settleAuctionListing() in lib/auction/settle.js, so a manual settle
//     and a cron settle racing each other cannot double-settle: the loser
//     gets a 409.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { getAdminClient, getUserFromRequest } from '@/lib/world-engine/server';
import { getStripe } from '@/lib/connect/server';
import { settleAuctionListing } from '@/lib/auction/settle';

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { user } = auth;

  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Send a JSON body.' }, { status: 400 });
  }
  const listing_id = String(body.listing_id || '').trim();
  if (!listing_id) return NextResponse.json({ error: 'Choose a listing to settle.' }, { status: 400 });

  const admin = await getAdminClient();
  if (!admin) return NextResponse.json({ error: 'The service is not configured yet.' }, { status: 503 });

  const { data: listing, error: loadErr } = await admin
    .from('auction_listings')
    .select('*')
    .eq('id', listing_id)
    .maybeSingle();
  if (loadErr || !listing) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
  if (listing.status !== 'live') {
    return NextResponse.json({ error: 'This listing is no longer live.' }, { status: 409 });
  }
  const lt = String(listing.listing_type || '').toLowerCase();
  if (lt !== 'auction' && lt !== 'both') {
    return NextResponse.json({ error: 'This listing is not an auction.' }, { status: 400 });
  }
  const ended = listing.ends_at ? new Date(listing.ends_at).getTime() <= Date.now() : false;
  const isSeller = String(listing.seller_id) === String(user.id);
  if (!ended && !isSeller) {
    return NextResponse.json({ error: 'Only the seller can close an auction early.' }, { status: 403 });
  }

  const stripe = await getStripe();
  let result;
  try {
    result = await settleAuctionListing({ admin, stripe, listing });
  } catch (err) {
    // A lost claim / a listing that just sold is a 409, not a 500.
    if (err && Number(err.status) === 409) {
      return NextResponse.json({ error: err.message || 'This listing is already being settled.' }, { status: 409 });
    }
    throw err;
  }
  if (result.raced) {
    return NextResponse.json(
      { error: 'Another settle just ran for this listing — check it and try again.' },
      { status: 409 }
    );
  }
  if (!result.sold) {
    return NextResponse.json({ ok: true, sold: false });
  }
  return NextResponse.json({ ok: true, sold: true, sale: result.sale });
});
