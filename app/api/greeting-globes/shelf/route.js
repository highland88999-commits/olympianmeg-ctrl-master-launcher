// app/api/greeting-globes/shelf/route.js
// GET /api/greeting-globes/shelf
//   -> { globes: [...] } — the signed-in user's shelf: the globes
//      they bought + the shared globes they saved (received globes
//      on the shelf), in save order.
// POST /api/greeting-globes/shelf { globeId }
//   -> { ok: true } — a link-only visitor who signs in/up adds a
//      shared globe to their shelf (the globe must be paid).
// DELETE /api/greeting-globes/shelf { globeId }
//   -> { ok: true } — remove a saved globe from the shelf (bought
//      globes stay — only the save row is removed).
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { greetingGlobeFromRow } from '@/lib/greeting-globes/server';

const COLS = 'id, buyer_id, recipient_name, category, variant, hosted, hall, note_text, note_align, note_font, note_size, note_bg, note_bg_image_url, globe_bg, globe_bg_image_url, photo_url, video_url, song_url, lightning_count, lightning_intensity, price_cents, stripe_session_id, paid_at, share_token, created_at';

export const GET = apiGuard(async function GET(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ globes: [] });
  try {
    const saved = await admin
      .from('greeting_globe_shelf')
      .select('globe_id, saved_at')
      .eq('user_id', auth.user.id)
      .order('saved_at', { ascending: true });
    if (saved.error) throw saved.error;
    const savedIds = (saved.data || []).map((r) => r.globe_id);
    const mine = await admin
      .from('greeting_globes')
      .select(COLS)
      .eq('buyer_id', auth.user.id)
      .order('created_at', { ascending: true });
    if (mine.error) throw mine.error;
    const bought = (mine.data || []).map(greetingGlobeFromRow);
    const boughtIds = new Set(bought.map((g) => g.id));
    let received = [];
    const missingIds = savedIds.filter((id) => !boughtIds.has(id));
    if (missingIds.length) {
      const res = await admin
        .from('greeting_globes')
        .select(COLS)
        .in('id', missingIds)
        .not('paid_at', 'is', null);
      if (res.error) throw res.error;
      received = (res.data || []).map(greetingGlobeFromRow);
    }
    return NextResponse.json({ globes: [...bought, ...received] });
  } catch {
    return NextResponse.json({ globes: [] });
  }
});

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.globeId !== 'string' || !body.globeId) {
    return NextResponse.json({ error: 'Pick a globe first.' }, { status: 400 });
  }
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });
  const found = await admin
    .from('greeting_globes')
    .select('id, paid_at')
    .eq('id', body.globeId)
    .limit(1);
  if (found.error) {
    const msg = String(found.error.message || found.error);
    if (/does not exist|relation/i.test(msg)) {
      return NextResponse.json(
        { error: 'Greeting Globes are not set up yet (run supabase/greeting-globes.sql).' },
        { status: 503 },
      );
    }
    throw found.error;
  }
  const globe = (found.data || [])[0];
  if (!globe) return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  if (!globe.paid_at) {
    return NextResponse.json({ error: 'That globe is not paid for yet.' }, { status: 400 });
  }
  const res = await admin
    .from('greeting_globe_shelf')
    .upsert({ user_id: auth.user.id, globe_id: globe.id }, { onConflict: 'user_id,globe_id' });
  if (res.error) throw res.error;
  return NextResponse.json({ ok: true });
});

export const DELETE = apiGuard(async function DELETE(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.globeId !== 'string' || !body.globeId) {
    return NextResponse.json({ error: 'Pick a globe first.' }, { status: 400 });
  }
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });
  const res = await admin
    .from('greeting_globe_shelf')
    .delete()
    .eq('user_id', auth.user.id)
    .eq('globe_id', body.globeId);
  if (res.error) throw res.error;
  return NextResponse.json({ ok: true });
});
