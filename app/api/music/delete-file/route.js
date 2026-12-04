// app/api/music/delete-file/route.js
// POST /api/music/delete-file { path }
//   -> { ok: true }
//
// Deletes one of the caller's own files from the private `music-files`
// bucket — called when its track is removed, so orphaned files never
// pile up in storage. The path must live under the caller's own folder.
// Server-only: never import into client code.

export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';
import { MUSIC_BUCKET, deleteMusicFile } from '@/lib/music/server';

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
      throw new Error('music/delete-file: Supabase service role is not configured.');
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
      payload = null; // deleteMusicFile answers with a clean 400
    }
    const storage = serviceClient().storage.from(MUSIC_BUCKET);
    const { status, body } = await deleteMusicFile({ storage, user }, payload && payload.path);
    return Response.json(body, { status });
  } catch {
    return Response.json(
      { ok: false, error: 'Could not remove that file.' },
      { status: 500 }
    );
  }
}
