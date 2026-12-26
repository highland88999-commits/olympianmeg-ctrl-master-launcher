// app/api/museum/art/redeem/route.js
// POST /api/museum/art/redeem { pieceId } -> { downloadUrl, balanceAfter? }
//
// Page 2 (Merlin, Dec 26 2026): spend 1 download credit ($1 = 10) on a
// user's piece; the artist earns their portion of that dollar — 1 of
// the 10 downloads, $0.10 — into their wallet. Page 3 pieces priced 0
// (free on purpose) download here too, no credit, no charge. Paid
// page 3 pieces go through /api/museum/art/checkout instead.
//
// Order of operations: the piece is read first (honest offline before
// any credit moves), then the credit is spent through the same
// gallery_credit_apply ledger as page 1, then the artist is settled.
// The idempotency key is deterministic per buyer + piece, so a repeat
// download of a piece you already hold spends nothing and pays nobody
// twice — it just mints a fresh signed link. Your own piece is always
// free to you.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { CREDITS_PER_DOWNLOAD } from '@/lib/gallery';
import {
  signedDownloadUrl, settleCreditDownload, recordSale,
  isArtOfflineError, OFFLINE_MESSAGE,
} from '@/lib/museum/art-server';

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const pieceId = typeof body?.pieceId === 'string' ? body.pieceId.trim() : '';
  if (!pieceId) return NextResponse.json({ error: 'That piece is not available.' }, { status: 400 });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });

  try {
    const { data: piece, error } = await admin
      .from('museum_art_pieces')
      .select()
      .eq('id', pieceId)
      .maybeSingle();
    if (error) throw error;
    if (!piece) return NextResponse.json({ error: 'That piece is not available.' }, { status: 404 });

    const buyerId = auth.user.id;
    const idempotencyKey = `museum-art:${buyerId}:${piece.id}`;

    // Your own piece: free, no sale row, no credit.
    if (piece.owner_id === buyerId) {
      return NextResponse.json({ downloadUrl: await signedDownloadUrl(admin, piece), own: true });
    }

    // Already held: fresh link, nothing spent, nobody paid twice.
    const { data: held, error: heldErr } = await admin
      .from('museum_art_sales')
      .select('id')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();
    if (heldErr) throw heldErr;
    if (held) {
      // A half-settled first attempt still owes the artist their 10c;
      // settlement is reference-idempotent, so finishing it is safe.
      if (piece.wing === 'credits') {
        await settleCreditDownload(admin, { piece, buyerId, idempotencyKey });
      }
      return NextResponse.json({ downloadUrl: await signedDownloadUrl(admin, piece), alreadyHeld: true });
    }

    if (piece.wing === 'nonai') {
      if ((piece.price_cents || 0) > 0) {
        return NextResponse.json(
          { error: 'This piece is bought at the artist’s price — use its Buy button.' },
          { status: 402 },
        );
      }
      await recordSale(admin, {
        piece_id: piece.id,
        seller_id: piece.owner_id,
        buyer_id: buyerId,
        kind: 'nonai_free',
        gross_cents: 0,
        artist_cents: 0,
        olympus_cents: 0,
        platform_fee_cents: 0,
        idempotency_key: idempotencyKey,
      });
      return NextResponse.json({ downloadUrl: await signedDownloadUrl(admin, piece), free: true });
    }

    // Page 2: spend the credit first — no credit, no download, and the
    // artist is never settled for a download that did not happen.
    const { data, error: creditErr } = await admin.rpc('gallery_credit_apply', {
      p_user_id: buyerId,
      p_delta: -CREDITS_PER_DOWNLOAD,
      p_reason: `museum-art:${piece.slug}`,
      p_idempotency_key: `redeem:${idempotencyKey}`,
      p_meta: { piece_id: piece.id, piece_title: piece.title, wing: 'credits' },
    });
    if (creditErr) throw creditErr;
    const row = Array.isArray(data) ? data[0] : null;
    if (!row) throw new Error('Ledger returned no row.');
    if (row.insufficient) {
      return NextResponse.json(
        { error: 'Not enough credits. One download costs 1 credit ($0.10).', balance: row.balance_after },
        { status: 402 },
      );
    }

    await settleCreditDownload(admin, { piece, buyerId, idempotencyKey });
    return NextResponse.json({
      downloadUrl: await signedDownloadUrl(admin, piece),
      balanceAfter: row.balance_after,
    });
  } catch (err) {
    if (isArtOfflineError(err)) {
      return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });
    }
    const msg = String(err?.message || '');
    if (/gallery_(ledger|balances|downloads)/i.test(msg)) {
      return NextResponse.json({ error: 'Download credits are not connected yet.' }, { status: 503 });
    }
    console.error('Museum art redeem error:', msg);
    return NextResponse.json({ error: 'Could not redeem your download. Please try again.' }, { status: 500 });
  }
});
