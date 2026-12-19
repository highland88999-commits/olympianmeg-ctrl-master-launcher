// app/api/persephone/checkout/route.js
// PERSEPHONE has no house ticket catalog — the ARTIST picks the price
// (Merlin, Dec 19 2026). Tickets are sold through the artist's own
// PerSymphony show, where the artist-entered price is stored
// server-side on the tier row and checkout charges exactly that.
// This route no longer sells anything; it points callers to the
// artist-priced flow. Already-paid legacy sessions still settle via
// app/api/persephone/webhook + lib/persephone/order-settle.js.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';

const ARTIST_PRICED = {
  artistPriced: true,
  sellVia: '/persymphony/tickets/create',
  buyVia: '/persymphony/tickets',
  message:
    'The artist picks the ticket price. Create your show and set your price in PerSymphony, or browse shows to buy at the artist\u2019s price.',
};

export const GET = apiGuard(async function GET() {
  return NextResponse.json({ ...ARTIST_PRICED, cardPayments: false });
});

export const POST = apiGuard(async function POST() {
  return NextResponse.json(
    { error: ARTIST_PRICED.message, ...ARTIST_PRICED },
    { status: 410 }
  );
});
