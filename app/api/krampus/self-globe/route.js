// app/api/krampus/self-globe/route.js
// GET /api/krampus/self-globe
//   -> { globes: [{ name, photoUrl, hall, slot, userId, custom }] }
//
// The user-added globes for the Krampus world, in the order they were
// added. Returns an empty list while the guest-book table is not set
// up yet (the SQL has not run) — the world still loads and the halls
// still render. `slot` is the empty globe the user claimed (null for
// globes added through the ADD orb); `userId` is the globe's owner —
// both ride the share link (/krampus?globe=...) and My Shelf.
// `custom` is the globe's customization (parchment note, backdrop,
// video, song — Greeting Globes folded into Krampus, Dec 2 ~02:00),
// or null when the globe carries none.
// The slot column may not exist yet (claim SQL not run) and the
// customization columns may not exist yet (custom SQL not run): the
// route falls back through the selects, and those globes come back
// with slot null and customization null.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { customFromRow } from '@/lib/krampus/custom';

const CUSTOM_COLS = 'note_text, note_align, note_font, note_size, note_bg, note_bg_image_url, globe_bg, globe_bg_image_url, video_url, song_url';

async function fetchGlobes(admin, withSlot, withCustom) {
  const cols = withSlot
    ? `user_id, user_name, hall, photo_url, slot, created_at${withCustom ? `, ${CUSTOM_COLS}` : ''}`
    : 'user_name, hall, photo_url, created_at';
  const res = await admin
    .from('krampus_self_globes')
    .select(cols)
    .order('created_at', { ascending: true });
  if (res.error) throw res.error;
  return (res.data || []).map((row) => ({
    name: row.user_name,
    photoUrl: row.photo_url,
    hall: row.hall,
    slot: withSlot ? (row.slot || null) : null,
    userId: withSlot ? (row.user_id || null) : null,
    custom: withCustom ? customFromRow(row) : null,
  }));
}

export const GET = apiGuard(async function GET() {
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ globes: [] });
  try {
    return NextResponse.json({ globes: await fetchGlobes(admin, true, true) });
  } catch {
    try {
      return NextResponse.json({ globes: await fetchGlobes(admin, true, false) });
    } catch {
      try {
        return NextResponse.json({ globes: await fetchGlobes(admin, false, false) });
      } catch {
        // Table missing (SQL not run yet) or offline: no user globes.
        return NextResponse.json({ globes: [] });
      }
    }
  }
});
