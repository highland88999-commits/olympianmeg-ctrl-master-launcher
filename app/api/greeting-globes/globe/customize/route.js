// app/api/greeting-globes/globe/customize/route.js
// POST /api/greeting-globes/globe/customize { globeId, noteText,
//   noteAlign, noteFont, noteSize, noteBg, noteBgImagePath,
//   noteBgImageUrl, globeBg, globeBgImagePath, globeBgImageUrl,
//   photoPath, photoUrl, videoPath, videoUrl, videoSeconds,
//   songPath, songUrl, songSeconds, recipientName, hosted,
//   lightningCount, lightningIntensity,
//   removeVideo, removeSong, removePhoto, removeNoteBgImage,
//   removeGlobeBgImage }
//   -> { ok: true }
//
// Saves the owner's customization for their OWN globe. Signed-in
// only, and the globe must belong to the caller. Media paths must sit
// under greeting-globes/<user_id>/ with the right prefix (video- /
// song- / image- / photo-) — a customize call can never point a globe
// at another user's media. The note keeps the buyer's exact
// characters: the route trims and caps it, never corrects it. The
// video's 30 s and the song's 3 min are client-declared (the phone
// reports the length before upload); the route rejects a declared
// length over the cap and relies on the upload-url route for size +
// type.
//
// The greeting-globes table may not exist yet (the SQL not run): then
// the update fails and the route answers 503 naming
// supabase/greeting-globes.sql — the world still loads and the globe
// keeps its old state.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import {
  NOTE_MAX_CHARS,
  isValidGlobeVideoSeconds, isValidGlobeSongSeconds,
} from '@/lib/krampus/custom';
import {
  validateGlobeCustomize, GREETING_CUSTOM_COLUMNS,
} from '@/lib/greeting-globes/server';

const MISSING_COLUMN_RE = new RegExp(
  `column .*(${GREETING_CUSTOM_COLUMNS.join('|')}).* does not exist|could not find the column .*(${GREETING_CUSTOM_COLUMNS.join('|')})`,
  'i',
);

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const user = auth.user;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 });
  }
  if (typeof body.globeId !== 'string' || !body.globeId) {
    return NextResponse.json({ error: 'Pick a globe first.' }, { status: 400 });
  }

  const check = validateGlobeCustomize(body, user.id);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
  const patch = check.patch;

  // Client-declared lengths: over the cap is refused. The duration
  // itself is not stored (no column for it) — size + type are the
  // hard gates, enforced at upload.
  if ('videoSeconds' in body && body.videoSeconds !== null && body.videoSeconds !== undefined) {
    if (!isValidGlobeVideoSeconds(body.videoSeconds)) {
      return NextResponse.json({ error: 'Keep the video under 30 seconds.' }, { status: 400 });
    }
  }
  if ('songSeconds' in body && body.songSeconds !== null && body.songSeconds !== undefined) {
    if (!isValidGlobeSongSeconds(body.songSeconds)) {
      return NextResponse.json({ error: 'Keep the song under 3 minutes.' }, { status: 400 });
    }
  }
  if (patch.note_text !== undefined && patch.note_text !== null && patch.note_text.length > NOTE_MAX_CHARS) {
    return NextResponse.json({ error: `Keep the note under ${NOTE_MAX_CHARS} characters.` }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });

  const found = await admin
    .from('greeting_globes')
    .select('id, buyer_id')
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
  const row = (found.data || [])[0];
  if (!row) return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  if (row.buyer_id !== user.id) {
    return NextResponse.json({ error: 'That globe is not yours.' }, { status: 403 });
  }

  const res = await admin
    .from('greeting_globes')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', row.id);
  if (res.error) {
    const msg = String(res.error.message || res.error);
    if (MISSING_COLUMN_RE.test(msg)) {
      return NextResponse.json(
        { error: 'Globe customization is not set up yet (run supabase/greeting-globes.sql).' },
        { status: 503 },
      );
    }
    throw res.error;
  }
  return NextResponse.json({ ok: true });
});
