// app/api/greeting-globes/globe/upload-url/route.js
// POST /api/greeting-globes/globe/upload-url { contentType, sizeBytes, kind }
//   -> { uploadUrl, token, path, publicUrl, kind }
//
// Mints a service-role signed upload URL so the media goes straight
// from the phone to Supabase Storage (never through Vercel's small
// request body). The path is namespaced to the signed-in user:
// greeting-globes/<user_id>/… — owner-verified server-side; the client
// can never write into another user's folder. Follows the keepsake
// upload-url pattern exactly (and the Krampus self-globe one).
//
// `kind` (default 'photo'):
//   photo — the globe's photo (image only, 12 MB)
//   video — 1 video per globe (video/mp4, 8 MB, 30 s, 720x720)
//   song  — 1 song per globe, the buyer's own recording only
//           (MP3/AAC, 5 MB, 3 min — no lifted chart songs)
//   image — a backdrop/parchment image (image only, 12 MB)
// Size and type are hard-enforced here; the video's 30 s and the
// song's 3 min are client-declared (the phone reports the length
// before upload — the server cannot probe a file's duration).
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { SELF_GLOBE_IMAGE_TYPES, SELF_GLOBE_IMAGE_MAX_BYTES, SELF_GLOBE_EXT_BY_TYPE } from '@/lib/krampus/halls';
import {
  GLOBE_VIDEO_TYPES, GLOBE_VIDEO_MAX_BYTES,
  GLOBE_SONG_TYPES, GLOBE_SONG_MAX_BYTES, GLOBE_SONG_EXT_BY_TYPE,
  GLOBE_IMAGE_TYPES, GLOBE_IMAGE_MAX_BYTES,
} from '@/lib/krampus/custom';
import { GREETING_BUCKET } from '@/lib/greeting-globes/server';

const BUCKET = GREETING_BUCKET;

// Per-kind rules: the MIME set, the size cap, the path prefix and
// the plain-words error when the file does not fit.
const KINDS = {
  photo: {
    types: SELF_GLOBE_IMAGE_TYPES,
    maxBytes: SELF_GLOBE_IMAGE_MAX_BYTES,
    prefix: 'photo-',
    extByType: SELF_GLOBE_EXT_BY_TYPE,
    typeError: 'Only JPEG, PNG or WebP photos can go into a globe.',
    sizeError: 'That photo is too large (12 MB limit).',
  },
  video: {
    types: GLOBE_VIDEO_TYPES,
    maxBytes: GLOBE_VIDEO_MAX_BYTES,
    prefix: 'video-',
    extByType: { 'video/mp4': 'mp4' },
    typeError: 'The globe video has to be an MP4 (H.264).',
    sizeError: 'That video is too large — keep it under 8 MB and 30 seconds.',
  },
  song: {
    types: GLOBE_SONG_TYPES,
    maxBytes: GLOBE_SONG_MAX_BYTES,
    prefix: 'song-',
    extByType: GLOBE_SONG_EXT_BY_TYPE,
    typeError: 'The song has to be an MP3 or AAC file.',
    sizeError: 'That song is too large — keep it under 5 MB and 3 minutes.',
  },
  image: {
    types: GLOBE_IMAGE_TYPES,
    maxBytes: GLOBE_IMAGE_MAX_BYTES,
    prefix: 'image-',
    extByType: SELF_GLOBE_EXT_BY_TYPE,
    typeError: 'Only JPEG, PNG or WebP images can go on a globe.',
    sizeError: 'That image is too large (12 MB limit).',
  },
};

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const kind = body && typeof body.kind === 'string' && KINDS[body.kind] ? body.kind : 'photo';
  const rule = KINDS[kind];
  const contentType = body && body.contentType;
  const sizeBytes = body && body.sizeBytes;
  if (!rule.types.has(contentType)) {
    return NextResponse.json({ error: rule.typeError }, { status: 400 });
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > rule.maxBytes) {
    return NextResponse.json({ error: rule.sizeError }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });

  const nonce = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const path = `greeting-globes/${auth.user.id}/${rule.prefix}${nonce}.${rule.extByType[contentType]}`;

  let signed;
  try {
    const res = await admin.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: false });
    if (res.error) throw res.error;
    signed = res.data;
  } catch (err) {
    const msg = String(err?.message || err);
    if (/bucket|not found/i.test(msg)) {
      return NextResponse.json(
        { error: 'Greeting Globes storage is not set up yet (run supabase/greeting-globes.sql).' },
        { status: 503 },
      );
    }
    throw err;
  }

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  return NextResponse.json({
    ok: true,
    uploadUrl: signed.signedUrl,
    token: signed.token,
    path,
    publicUrl: `${base}/storage/v1/object/public/${BUCKET}/${path}`,
    contentType,
    kind,
  });
});
