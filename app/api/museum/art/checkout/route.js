// app/api/museum/art/checkout/route.js
// POST /api/museum/art/checkout { pieceId } -> { url }
//
// Page 3 (Merlin, Dec 26 2026): non-AI art at the artist's own price.
// Olympus collects 3%, the artist keeps 97%, NO $1.00 platform fee, no
// minimum set by Olympus. The price is read from the piece row
// server-side — the client never dictates an amount. Settlement
// (artist wallet credit + ledger) happens in the gallery webhook on
// surface 'museum-nonai' when the money actually arrives; the buyer
// then downloads through the redeem route's already-held path.
//
// Honest limit: card networks have their own floor (Stripe will not
// charge a few cents). Olympus sets no minimum; if the artist's price
// is below what a card can charge, checkout says so plainly and the
// artist can reprice or set it free.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { nonAiSplit, formatCents } from '@/lib/museum/art-market';
import { isArtOfflineError, OFFLINE_MESSAGE } from '@/lib/museum/art-server';

async function loadStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  try {
    const mod = await import('stripe');
    const Stripe = mod.default || mod.Stripe || mod;
    return new Stripe(process.env.STRIPE_SECRET_KEY);
  } catch {
    return null;
  }
}

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const pieceId = typeof body?.pieceId === 'string' ? body.pieceId.trim() : '';
  if (!pieceId) return NextResponse.json({ error: 'That piece is not available.' }, { status: 400 });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });

  let piece;
  try {
    const { data, error } = await admin
      .from('museum_art_pieces')
      .select()
      .eq('id', pieceId)
      .maybeSingle();
    if (error) throw error;
    piece = data;
  } catch (err) {
    if (isArtOfflineError(err)) {
      return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });
    }
    console.error('Museum art checkout read error:', String(err?.message || err));
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 500 });
  }
  if (!piece || piece.wing !== 'nonai') {
    return NextResponse.json({ error: 'That piece is not available.' }, { status: 404 });
  }
  if (piece.owner_id === auth.user.id) {
    return NextResponse.json({ error: 'This is your own piece — download it free from its tile.' }, { status: 400 });
  }
  const split = nonAiSplit(piece.price_cents || 0);
  if (split.priceCents <= 0) {
    return NextResponse.json({ error: 'This piece is free — use its Download button.' }, { status: 400 });
  }

  const stripe = await loadStripe();
  if (!stripe) {
    return NextResponse.json(
      { error: 'Card payments are not connected yet. Please check back soon.' },
      { status: 503 },
    );
  }

  try {
    const origin = req.nextUrl.origin;
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        price_data: {
          currency: 'cad',
          unit_amount: split.priceCents,
          product_data: {
            name: `${piece.title} — Non-AI Art, Olympus Museum`,
            description: `Artist keeps ${formatCents(split.artistCents)} (97%). Olympus ${formatCents(split.olympusCents)} (3%). No platform fee.`,
          },
        },
        quantity: 1,
      }],
      success_url: `${origin}/museum?page=3&piece=${encodeURIComponent(piece.slug)}&art=paid`,
      cancel_url: `${origin}/museum?page=3&piece=${encodeURIComponent(piece.slug)}&art=cancelled`,
      metadata: {
        surface: 'museum-nonai',
        user_id: auth.user.id,
        piece_id: piece.id,
        seller_id: piece.owner_id,
      },
    });
    return NextResponse.json({ url: session.url, split });
  } catch (err) {
    const msg = String(err?.message || '');
    if (/minimum|at least/i.test(msg)) {
      return NextResponse.json(
        { error: 'That price is below what a card can charge. Olympus sets no minimum — the artist can reprice, or set it free.' },
        { status: 400 },
      );
    }
    console.error('Museum art checkout error:', msg);
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 502 });
  }
});
