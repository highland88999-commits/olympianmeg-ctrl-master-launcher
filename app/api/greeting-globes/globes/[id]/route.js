// app/api/greeting-globes/globes/[id]/route.js
// GET /api/greeting-globes/globes/<id-or-share-token>
//   -> { globe } — a paid globe is public (the friend opens it free
//      with just the link); an unpaid globe only answers its buyer.
// PATCH /api/greeting-globes/globes/<id>
//   -> { globe } — the owner edits their globe (recipient name,
//      hosting choice, lightning count/intensity). The full
//      customization (note, look, video, song) goes through
//      /api/greeting-globes/globe/customize instead.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import {
  greetingGlobeFromRow, validateGlobeCustomize, isValidShareToken,
} from '@/lib/greeting-globes/server';

const COLS = 'id, buyer_id, recipient_name, category, variant, hosted, hall, note_text, note_align, note_font, note_size, note_bg, note_bg_image_url, globe_bg, globe_bg_image_url, photo_url, video_url, song_url, lightning_count, lightning_intensity, price_cents, stripe_session_id, paid_at, share_token, created_at';

async function findGlobe(admin, idOrToken) {
  // A share token is 16–32 URL-safe characters; a uuid has dashes.
  if (isValidShareToken(idOrToken)) {
    const res = await admin.from('greeting_globes').select(COLS).eq('share_token', idOrToken).limit(1);
    if (res.error) throw res.error;
    return (res.data || [])[0] || null;
  }
  const res = await admin.from('greeting_globes').select(COLS).eq('id', idOrToken).limit(1);
  if (res.error) throw res.error;
  return (res.data || [])[0] || null;
}

export const GET = apiGuard(async function GET(req, { params }) {
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });
  let row;
  try {
    row = await findGlobe(admin, params.id);
  } catch {
    return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  }
  if (!row) return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  if (row.paid_at) return NextResponse.json({ globe: greetingGlobeFromRow(row) });
  // Unpaid: only the buyer may see it.
  const auth = await getUserFromRequest(req);
  if (auth.error || auth.user.id !== row.buyer_id) {
    return NextResponse.json({ error: 'That globe is not paid for yet.' }, { status: 403 });
  }
  return NextResponse.json({ globe: greetingGlobeFromRow(row) });
});

export const PATCH = apiGuard(async function PATCH(req, { params }) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const user = auth.user;

  const body = await req.json().catch(() => null);
  const check = validateGlobeCustomize(body, user.id);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  // PATCH is for the quick fields only (recipient, hosting, lightning)
  // — media and the note go through the customize route.
  const patch = {};
  for (const col of ['recipient_name', 'hosted', 'lightning_count', 'lightning_intensity']) {
    if (col in check.patch) patch[col] = check.patch[col];
  }
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });
  let row;
  try {
    row = await findGlobe(admin, params.id);
  } catch {
    return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  }
  if (!row) return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  if (row.buyer_id !== user.id) {
    return NextResponse.json({ error: 'That globe is not yours.' }, { status: 403 });
  }
  const res = await admin
    .from('greeting_globes')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', row.id)
    .select(COLS)
    .single();
  if (res.error) throw res.error;
  return NextResponse.json({ globe: greetingGlobeFromRow(res.data) });
});
