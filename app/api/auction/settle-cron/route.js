// app/api/auction/settle-cron/route.js
// GET /api/auction/settle-cron  (CRON_SECRET Bearer <redacted>;
//   wire in vercel.json, e.g. every 15 minutes:
//   { "path": "/api/auction/settle-cron", "schedule": "*/15 * * * *" })
//
// The automatic settle caller for timed auctions. Until this cron exists,
// timed auctions never close on their own — wallet holds stay held
// indefinitely, card authorizations lapse uncaptured, listings stay live.
//
// Per run: every live auction ('auction' or 'both') whose ends_at has
// passed is settled through the same settleAuctionListing() the manual
// POST /api/auction/settle uses — no-bid listings close unsold, winners
// pay at the current bid, losing holds are released. A listing another
// run (manual or cron) is already settling is reported 'raced' and left
// for the next run, never double-settled.
//
// Auth is the existing cron pattern (Bearer CRON_SECRET — Vercel Cron
// sends it automatically when CRON_SECRET is set in the project env).
// A manual settle stays available at POST /api/auction/settle for the
// seller or anyone signed in once ends_at has passed.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getAdminClient } from '@/lib/world-engine/server';
import { getStripe } from '@/lib/connect/server';
import { settleAuctionListing } from '@/lib/auction/settle';

// Listings settled per run (keeps one run inside the function time limit;
// the next run picks up the rest — ends_at ordering is oldest first).
const SETTLE_CRON_BATCH = 25;

export const GET = apiGuard(async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error('Auction settle cron is not configured yet (CRON_SECRET).');
  const auth = req.headers.get('authorization') || '';
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const admin = await getAdminClient();
  if (!admin) throw new Error('The auction service is not connected yet.');

  const nowIso = new Date().toISOString();
  const { data: due, error: qErr } = await admin
    .from('auction_listings')
    .select('id, asset_id, seller_id, listing_type, status, current_bid_cents, current_bidder_id, ends_at')
    .eq('status', 'live')
    .in('listing_type', ['auction', 'both'])
    .not('ends_at', 'is', null)
    .lte('ends_at', nowIso)
    .order('ends_at', { ascending: true })
    .limit(SETTLE_CRON_BATCH);
  if (qErr) throw new Error(`Could not load due auctions: ${qErr.message}`);
  if (!due || !due.length) {
    return Response.json({ ok: true, ran: true, processed: 0, summary: { sold: 0, closed: 0, raced: 0, failed: 0 } });
  }

  const stripe = await getStripe();
  const results = [];
  const summary = { sold: 0, closed: 0, raced: 0, failed: 0 };

  for (const listing of due) {
    try {
      const outcome = await settleAuctionListing({ admin, stripe, listing });
      if (outcome.raced) {
        summary.raced++;
        results.push({ id: listing.id, outcome: 'raced', reason: 'another settle owns this listing right now' });
      } else if (outcome.sold) {
        summary.sold++;
        results.push({ id: listing.id, outcome: 'sold', sale_id: outcome.sale?.id || null });
      } else {
        summary.closed++;
        results.push({ id: listing.id, outcome: 'closed-unsold' });
      }
    } catch (e) {
      // One bad listing must not stop the batch; it stays live and the
      // next run tries it again. The error is reported, not swallowed.
      summary.failed++;
      results.push({ id: listing.id, outcome: 'failed', error: String(e.message || e).slice(0, 200) });
    }
  }

  return Response.json({ ok: true, ran: true, processed: results.length, summary, results });
});
