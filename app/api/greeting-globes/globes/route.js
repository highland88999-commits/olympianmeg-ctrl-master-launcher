// app/api/greeting-globes/globes/route.js
// GET /api/greeting-globes/globes
//   -> { globes: [...] } — the hosted + paid globes for the halls.
// GET /api/greeting-globes/globes?mine=1
//   -> the signed-in buyer's own globes (paid or not — their shelf, their drafts).
// GET /api/greeting-globes/globes?token=<share_token>
//   -> the one globe that share link opens (paid only; no sign-in —
//      the friend opens it free with just the link).
// POST /api/greeting-globes/globes { category, recipientName, variant, hosted }
//   -> { globe } — creates the buyer's globe, UNPAID. The buyer pays
//      $1.00 through /api/greeting-globes/checkout; until then the
//      globe is a draft on their shelf, invisible in the halls.
//
// Returns an empty list while the greeting-globes table is not set up
// yet (the SQL has not run) — the world still loads and the halls
// still render with their empty globes.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import {
  greetingGlobeFromRow, validateGlobeCreate, GREETING_PRICE_CENTS,
  isValidShareToken,
} from '@/lib/greeting-globes/server';

const LIST_COLS = 'id, buyer_id, recipient_name, category, variant, hosted, hall, note_text, note_align, note_font, note_size, note_bg, note_bg_image_url, globe_bg, globe_bg_image_url, photo_url, video_url, song_url, lightning_count, lightning_intensity, price_cents, stripe_session_id, paid_at, share_token, created_at';

async function fetchHosted(admin) {
  const res = await admin
    .from('greeting_globes')
    .select(LIST_COLS)
    .eq('hosted', true)
    .not('paid_at', 'is', null)
    .order('created_at', { ascending: true });
  if (res.error) throw res.error;
  return (res.data || []).map(greetingGlobeFromRow);
}

async function fetchMine(admin, userId) {
  const res = await admin
    .from('greeting_globes')
    .select(LIST_COLS)
    .eq('buyer_id', userId)
    .order('created_at', { ascending: true });
  if (res.error) throw res.error;
  return (res.data || []).map(greetingGlobeFromRow);
}

async function fetchByToken(admin, token) {
  const res = await admin
    .from('greeting_globes')
    .select(LIST_COLS)
    .eq('share_token', token)
    .not('paid_at', 'is', null)
    .limit(1);
  if (res.error) throw res.error;
  const rows = res.data || [];
  return rows.length ? greetingGlobeFromRow(rows[0]) : null;
}

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ globes: [] });
  const url = new URL(req.url);
  const token = url.searchParams.get('token') || '';
  const mine = url.searchParams.get('mine') === '1';
  try {
    if (token) {
      if (!isValidShareToken(token)) return NextResponse.json({ globes: [] });
      const globe = await fetchByToken(admin, token);
      return NextResponse.json({ globes: globe ? [globe] : [] });
    }
    if (mine) {
      const auth = await getUserFromRequest(req);
      if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
      return NextResponse.json({ globes: await fetchMine(admin, auth.user.id) });
    }
    return NextResponse.json({ globes: await fetchHosted(admin) });
  } catch {
    // Table missing (SQL not run yet) or offline: no globes.
    return NextResponse.json({ globes: [] });
  }
});

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const user = auth.user;

  const body = await req.json().catch(() => null);
  const check = validateGlobeCreate(body);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });

  const row = {
    buyer_id: user.id,
    recipient_name: check.value.recipientName,
    category: check.value.category,
    variant: check.value.variant,
    hosted: check.value.hosted,
    hall: check.value.hall,
    price_cents: GREETING_PRICE_CENTS,
  };
  let inserted;
  try {
    const res = await admin.from('greeting_globes').insert(row).select(LIST_COLS).single();
    if (res.error) throw res.error;
    inserted = res.data;
  } catch (err) {
    const msg = String(err?.message || err);
    if (/does not exist|relation/i.test(msg)) {
      return NextResponse.json(
        { error: 'Greeting Globes are not set up yet (run supabase/greeting-globes.sql).' },
        { status: 503 },
      );
    }
    throw err;
  }
  return NextResponse.json({ globe: greetingGlobeFromRow(inserted) });
});
