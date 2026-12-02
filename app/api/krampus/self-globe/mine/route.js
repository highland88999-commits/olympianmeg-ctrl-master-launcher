// app/api/krampus/self-globe/mine/route.js
// GET /api/krampus/self-globe/mine
//   -> { signedIn: true, globes: [{ name, photoUrl, hall, slot, userId, createdAt, custom }] }
//   -> { signedIn: false, globes: [] } when not signed in
//
// The signed-in user's OWN Krampus globes, in claim order — what My
// Shelf (bottom of /profile) renders. One globe per user today, but
// the shape carries a list so the shelf stays right if the rule
// ever loosens. `custom` is the globe's customization (parchment
// note, backdrop, video, song — Greeting Globes folded into Krampus,
// Dec 2 ~02:00), or null when the globe carries none. The slot
// column may not exist yet (claim SQL not run) and the customization
// columns may not exist yet (custom SQL not run): then the globes
// come back with slot null and customization null, as ADD-orb globes.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { customFromRow } from '@/lib/krampus/custom';

const CUSTOM_COLS = 'note_text, note_align, note_font, note_size, note_bg, note_bg_image_url, globe_bg, globe_bg_image_url, video_url, song_url';

export const GET = apiGuard(async function GET(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ signedIn: false, globes: [] });
  const user = auth.user;

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ signedIn: true, globes: [] });

  const mapRow = (row, withSlot, withCustom) => ({
    name: row.user_name,
    photoUrl: row.photo_url,
    hall: row.hall,
    slot: withSlot ? (row.slot || null) : null,
    userId: row.user_id || null,
    createdAt: row.created_at,
    custom: withCustom ? customFromRow(row) : null,
  });

  const fetchMine = async (withSlot, withCustom) => {
    const cols = withSlot
      ? `user_id, user_name, hall, photo_url, slot, created_at${withCustom ? `, ${CUSTOM_COLS}` : ''}`
      : 'user_id, user_name, hall, photo_url, created_at';
    const res = await admin
      .from('krampus_self_globes')
      .select(cols)
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });
    if (res.error) throw res.error;
    return (res.data || []).map((r) => mapRow(r, withSlot, withCustom));
  };

  try {
    return NextResponse.json({ signedIn: true, globes: await fetchMine(true, true) });
  } catch {
    try {
      return NextResponse.json({ signedIn: true, globes: await fetchMine(true, false) });
    } catch {
      try {
        return NextResponse.json({ signedIn: true, globes: await fetchMine(false, false) });
      } catch {
        return NextResponse.json({ signedIn: true, globes: [] });
      }
    }
  }
});
