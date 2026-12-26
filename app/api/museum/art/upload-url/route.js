// app/api/museum/art/upload-url/route.js
// POST /api/museum/art/upload-url { contentType, sizeBytes }
//   -> { uploadUrl, token, path, contentType }
//
// Mints a service-role signed upload URL so the art goes straight from
// the phone to the private museum-art bucket (never through Vercel's
// small request body). The path is namespaced to the signed-in user:
// museum-art/<user_id>/… — owner-verified server-side; the client can
// never write into another user's folder. Follows the keepsake
// upload-url pattern. Until supabase/museum-art-market.sql creates the
// bucket (Merlin's SQL gate) this answers honest offline.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { IMAGE_TYPES, EXT_BY_TYPE, MAX_UPLOAD_BYTES } from '@/lib/museum/art-market';
import { ART_BUCKET, isArtOfflineError, OFFLINE_MESSAGE } from '@/lib/museum/art-server';

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const contentType = body && body.contentType;
  const sizeBytes = body && body.sizeBytes;
  if (!IMAGE_TYPES.includes(contentType)) {
    return NextResponse.json({ error: 'Art is a JPEG, PNG, WebP or GIF image.' }, { status: 400 });
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `That image is too large (${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB limit).` },
      { status: 400 },
    );
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });

  const nonce = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const path = `museum-art/${auth.user.id}/${nonce}.${EXT_BY_TYPE[contentType]}`;

  try {
    const { data, error } = await admin.storage
      .from(ART_BUCKET)
      .createSignedUploadUrl(path, { upsert: false });
    if (error) throw error;
    return NextResponse.json({
      ok: true,
      uploadUrl: data.signedUrl,
      token: data.token,
      path,
      contentType,
    });
  } catch (err) {
    if (isArtOfflineError(err)) {
      return NextResponse.json({ offline: true, error: OFFLINE_MESSAGE }, { status: 503 });
    }
    console.error('Museum art upload-url error:', String(err?.message || err));
    return NextResponse.json({ error: 'Could not start the upload. Please try again.' }, { status: 500 });
  }
});
