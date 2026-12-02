// app/api/krampus/globe/customize/route.js
// POST /api/krampus/globe/customize { noteText, noteAlign, noteFont,
//   noteSize, noteBg, noteBgImagePath, noteBgImageUrl, globeBg,
//   globeBgImagePath, globeBgImageUrl, videoPath, videoUrl,
//   videoSeconds, songPath, songUrl, songSeconds,
//   removeVideo, removeSong, removeNoteBgImage, removeGlobeBgImage }
//   -> { ok: true }
//
// Saves the owner's customization for their OWN globe (the
// Greeting Globes customization folded into Krampus, Dec 2 ~02:00
// — Krampus stays FREE: no price, no checkout, no paywall).
// Signed-in only, one globe per user (user_id is the PK): the patch
// lands on the caller's own row. Media paths must sit under
// krampus-globes/<user_id>/ with the right prefix (video- / song- /
// image-) — a customize call can never point a globe at another
// user's media. The note keeps the buyer's exact characters: the
// route trims and caps it, never corrects it. The video's 30 s and
// the song's 3 min are client-declared (the phone reports the
// length before upload); the route rejects a declared length over
// the cap and relies on the upload-url route for size + type.
//
// The customization columns may not exist yet (the custom SQL not
// run): then the update fails on the missing column and the route
// answers 503 naming supabase/krampus-globe-custom.sql — the world
// still loads and the globe keeps its old state.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import {
  NOTE_MAX_CHARS,
  isValidNoteAlign, isValidNoteFont, isValidNoteSize,
  isValidParchmentBg, isValidGlobeBg,
  isValidGlobeVideoSeconds, isValidGlobeSongSeconds,
  isOwnMediaPath, sanitizeNoteText,
} from '@/lib/krampus/custom';

const CUSTOM_COLUMNS = [
  'note_text', 'note_align', 'note_font', 'note_size', 'note_bg',
  'note_bg_image_path', 'note_bg_image_url', 'globe_bg',
  'globe_bg_image_path', 'globe_bg_image_url',
  'video_path', 'video_url', 'song_path', 'song_url',
];
const MISSING_COLUMN_RE = new RegExp(
  `column .*(${CUSTOM_COLUMNS.join('|')}).* does not exist|could not find the column .*(${CUSTOM_COLUMNS.join('|')})`,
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

  const patch = {};

  // The parchment note — the buyer's exact characters, trimmed and
  // capped, never corrected. An empty note clears it.
  if ('noteText' in body) {
    if (typeof body.noteText !== 'string') {
      return NextResponse.json({ error: 'The note has to be text.' }, { status: 400 });
    }
    const text = sanitizeNoteText(body.noteText);
    if (text.length > NOTE_MAX_CHARS) {
      return NextResponse.json({ error: `Keep the note under ${NOTE_MAX_CHARS} characters.` }, { status: 400 });
    }
    patch.note_text = text || null;
  }
  if ('noteAlign' in body) {
    if (!isValidNoteAlign(body.noteAlign)) {
      return NextResponse.json({ error: 'Pick left, center or right for the note.' }, { status: 400 });
    }
    patch.note_align = body.noteAlign;
  }
  if ('noteFont' in body) {
    if (!isValidNoteFont(body.noteFont)) {
      return NextResponse.json({ error: 'That note style is not offered.' }, { status: 400 });
    }
    patch.note_font = body.noteFont;
  }
  if ('noteSize' in body) {
    if (!isValidNoteSize(body.noteSize)) {
      return NextResponse.json({ error: 'Pick a note size.' }, { status: 400 });
    }
    patch.note_size = body.noteSize;
  }
  if ('noteBg' in body) {
    if (!isValidParchmentBg(body.noteBg)) {
      return NextResponse.json({ error: 'That parchment background is not offered.' }, { status: 400 });
    }
    patch.note_bg = body.noteBg;
  }

  // Media: the path must belong to the caller and wear the right
  // prefix, and the public URL must be the Storage URL for it.
  const ownPath = (path, prefix) => {
    if (typeof path !== 'string' || !path) return false;
    if (!isOwnMediaPath(path, user.id)) return false;
    return path.startsWith(`krampus-globes/${user.id}/${prefix}`);
  };
  const mediaPair = (pathKey, urlKey, pathCol, urlCol, prefix) => {
    if (!(pathKey in body) && !(urlKey in body)) return;
    const path = body[pathKey];
    const url = body[urlKey];
    if (!ownPath(path, prefix)) {
      throw Object.assign(new Error('That file does not belong to you.'), { status: 400 });
    }
    if (typeof url !== 'string' || !url.startsWith('http')) {
      throw Object.assign(new Error('That file link is not valid.'), { status: 400 });
    }
    patch[pathCol] = path;
    patch[urlCol] = url;
  };
  try {
    mediaPair('noteBgImagePath', 'noteBgImageUrl', 'note_bg_image_path', 'note_bg_image_url', 'image-');
    mediaPair('globeBgImagePath', 'globeBgImageUrl', 'globe_bg_image_path', 'globe_bg_image_url', 'image-');
    mediaPair('videoPath', 'videoUrl', 'video_path', 'video_url', 'video-');
    mediaPair('songPath', 'songUrl', 'song_path', 'song_url', 'song-');
  } catch (err) {
    if (err && err.status) return NextResponse.json({ error: err.message }, { status: err.status });
    throw err;
  }

  // The globe's backdrop colour (a house preset or a free #hex).
  if ('globeBg' in body) {
    if (body.globeBg !== null && !isValidGlobeBg(body.globeBg)) {
      return NextResponse.json({ error: 'That globe background is not offered.' }, { status: 400 });
    }
    patch.globe_bg = body.globeBg;
  }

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

  // Removals: clear the video / song / backdrop images.
  if (body.removeVideo) {
    patch.video_path = null;
    patch.video_url = null;
  }
  if (body.removeSong) {
    patch.song_path = null;
    patch.song_url = null;
  }
  if (body.removeNoteBgImage) {
    patch.note_bg_image_path = null;
    patch.note_bg_image_url = null;
  }
  if (body.removeGlobeBgImage) {
    patch.globe_bg_image_path = null;
    patch.globe_bg_image_url = null;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Krampus storage is not connected yet.' }, { status: 503 });

  const res = await admin
    .from('krampus_self_globes')
    .update(patch)
    .eq('user_id', user.id);
  if (res.error) {
    const msg = String(res.error.message || res.error);
    if (MISSING_COLUMN_RE.test(msg)) {
      return NextResponse.json(
        { error: 'Globe customization is not set up yet (run supabase/krampus-globe-custom.sql).' },
        { status: 503 },
      );
    }
    throw res.error;
  }
  return NextResponse.json({ ok: true });
});
