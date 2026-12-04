// app/api/music/upload-url/route.js
// POST /api/music/upload-url { trackId, contentType, sizeBytes }
//   -> { ok: true, uploadUrl, token, path }
//
// Mints a service-role signed upload URL so the audio file goes straight
// from the phone to the private `music-files` bucket (never through
// Vercel's small request body). The path is namespaced to the signed-in
// user: <userId>/<trackId>.<ext> — owner-verified server-side; the client
// can never write into another user's folder. Mirrors
// app/api/keepsake/upload-url/route.js exactly. Server-only: never
// import into client code.
//
// Graceful failure: when the bucket is not there yet (the SQL runs from
// the dashboard), the route answers 503 and the page says so in plain
// words instead of adding a track it cannot store.

export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';
import { MUSIC_BUCKET, createMusicUploadUrl } from '@/lib/music/server';

let _anon = null;
let _service = null;

function anonClient() {
  if (!_anon) {
    _anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false } }
    );
  }
  return _anon;
}

function serviceClient() {
  if (!_service) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error('music/upload-url: Supabase service role is not configured.');
    }
    _service = createClient(url, key, { auth: { persistSession: false } });
  }
  return _service;
}

/** The caller, from their own access token — or null when unsigned. */
async function requireUser(request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const {
      data: { user },
    } = await anonClient().auth.getUser(token);
    return user || null;
  } catch {
    return null;
  }
}

function cloudReady() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export async function POST(request) {
  if (!cloudReady()) {
    return Response.json(
      { ok: false, error: 'Cloud backend is not configured.' },
      { status: 503 }
    );
  }
  try {
    const user = await requireUser(request);
    let payload = null;
    try {
      payload = await request.json();
    } catch {
      payload = null; // createMusicUploadUrl answers with a clean 400
    }
    const storage = serviceClient().storage.from(MUSIC_BUCKET);
    const { status, body } = await createMusicUploadUrl({ storage, user }, payload || {});
    return Response.json(body, { status });
  } catch {
    return Response.json(
      { ok: false, error: 'Could not start the upload.' },
      { status: 500 }
    );
  }
}
