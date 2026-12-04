// app/api/music/file-url/route.js
// GET /api/music/file-url?path=<userId>/<trackId>.<ext>
//   -> { ok: true, url, expiresIn }
//
// Mints a short-lived signed URL so the caller can STREAM one of their
// own files from the private `music-files` bucket. The path must live
// under the caller's own folder — anything else is a 403, never a URL.
// Signed URLs last 1 hour; the page caches one per track for the session
// and re-mints when it expires. Server-only: never import into client
// code.

export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';
import { MUSIC_BUCKET, createMusicFileUrl } from '@/lib/music/server';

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
      throw new Error('music/file-url: Supabase service role is not configured.');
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

export async function GET(request) {
  if (!cloudReady()) {
    return Response.json(
      { ok: false, error: 'Cloud backend is not configured.' },
      { status: 503 }
    );
  }
  try {
    const user = await requireUser(request);
    const path = new URL(request.url).searchParams.get('path') || '';
    const storage = serviceClient().storage.from(MUSIC_BUCKET);
    const { status, body } = await createMusicFileUrl({ storage, user }, path);
    return Response.json(body, { status });
  } catch {
    return Response.json(
      { ok: false, error: 'Could not open that file.' },
      { status: 500 }
    );
  }
}
