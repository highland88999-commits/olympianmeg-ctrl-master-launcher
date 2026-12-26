// app/api/museum/art/route.js
// GET  /api/museum/art?wing=credits|nonai[&piece=<slug>]
//   -> { offline, pieces: [...], piece?, mine? }
// POST /api/museum/art  { wing, title, description, storage_path,
//                         content_type, price?, non_ai_attested? }
//   -> { piece }  (with its sharePath — every new piece gets a link)
//
// Museum pages 2 and 3 (Merlin, Dec 26 2026). Page 2: users upload
// art, buyers spend download credits ($1 = 10), the artist earns the
// portion of the dollar relative to how many of the 10 are theirs.
// Page 3: non-AI art at the artist's own price, Olympus 3% / artist
// 97%, no $1 fee, no minimum. The file itself uploads straight to
// storage through /api/museum/art/upload-url first; this route hangs
// the listing. Until supabase/museum-art-market.sql runs (Merlin's SQL
// gate) every answer is honest offline.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { WINGS, validatePiece, pieceSlug, isValidSlug } from '@/lib/museum/art-market';
import { publicPiece, isArtOfflineError, OFFLINE_MESSAGE } from '@/lib/museum/art-server';

async function optionalUser(req, admin) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || !admin) return null;
  try {
    const { data, error } = await admin.auth.getUser(token);
    return error ? null : data?.user || null;
  } catch {
    return null;
  }
}

export const GET = apiGuard(async function GET(req) {
  const url = new URL(req.url);
  const wing = WINGS.includes(url.searchParams.get('wing')) ? url.searchParams.get('wing') : 'credits';
  const slug = url.searchParams.get('piece') || '';
  const admin = await getServiceClient();
  if (!admin) {
    return NextResponse.json({ offline: true, message: OFFLINE_MESSAGE, pieces: [], piece: null });
  }
  try {
    const { data, error } = await admin
      .from('museum_art_pieces')
      .select()
      .eq('wing', wing)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    const pieces = [];
    for (const row of data || []) pieces.push(await publicPiece(admin, row));

    let piece = null;
    if (slug && isValidSlug(slug)) {
      piece = pieces.find((p) => p.slug === slug) || null;
      if (!piece) {
        const { data: row, error: oneErr } = await admin
          .from('museum_art_pieces')
          .select()
          .eq('slug', slug)
          .maybeSingle();
        if (oneErr) throw oneErr;
        if (row) piece = await publicPiece(admin, row);
      }
    }

    // Signed-in artists see their own earnings on the wing.
    let mine = null;
    const user = await optionalUser(req, admin);
    if (user) {
      const { data: sales, error: salesErr } = await admin
        .from('museum_art_sales')
        .select('artist_cents, kind')
        .eq('seller_id', user.id);
      if (!salesErr && sales) {
        mine = {
          earnings_cents: sales.reduce((sum, s) => sum + (s.artist_cents || 0), 0),
          sales: sales.length,
        };
      }
    }
    return NextResponse.json({ offline: false, wing, pieces, piece, mine });
  } catch (err) {
    if (isArtOfflineError(err)) {
      return NextResponse.json({ offline: true, message: OFFLINE_MESSAGE, pieces: [], piece: null });
    }
    console.error('Museum art list error:', String(err?.message || err));
    return NextResponse.json({ error: 'Could not load the art wall. Please try again.' }, { status: 500 });
  }
});

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const checked = validatePiece(body, auth.user.id);
  if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });

  const suffix = (globalThis.crypto?.randomUUID?.() || `${Date.now()}`).replace(/-/g, '').slice(0, 6);
  const row = {
    owner_id: auth.user.id,
    slug: pieceSlug(checked.value.title, suffix),
    ...checked.value,
  };
  try {
    const { data, error } = await admin
      .from('museum_art_pieces')
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    const piece = await publicPiece(admin, data);
    return NextResponse.json({ ok: true, piece, sharePath: piece.sharePath });
  } catch (err) {
    if (isArtOfflineError(err)) {
      return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });
    }
    console.error('Museum art hang error:', String(err?.message || err));
    return NextResponse.json({ error: 'Could not hang the piece. Please try again.' }, { status: 500 });
  }
});
