// Miles' vault (planet) — keeper gate.
//
// Re-homed from app/api/babel/vault/gate/route.js (Nov 28, 2026):
// the vault lives on Miles' planet now, not in the Babel tower.
// Same contract, same security — only the home moved.
//
// Purpose: the vault page must prove, server-side, that the caller's
// Supabase session belongs to the vault owner (olympiannexus@gmail.com)
// before it lists or opens items. The page's own auth check is
// client-side and can be bypassed; this route is the keeper.
//
// Requires the vault table + RLS policies (supabase/miles-vault.sql)
// and the app's server-side Supabase env vars:
//   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// (or NEXT_PUBLIC_SUPABASE_ANON_KEY as a read-only fallback).

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

import { isOwnerEmail } from '@/lib/owner';
import { verifyOwnerPinToken, ownerPinTokenFromRequest } from '@/lib/owner-pin';

export async function GET(request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || (!serviceKey && !anonKey)) {
    return NextResponse.json({ error: 'vault not configured' }, { status: 500 });
  }

  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) {
    return NextResponse.json({ error: 'missing token' }, { status: 401 });
  }

  // Authenticate the caller with the service key (bypasses RLS so we can
  // read the auth user record directly), falling back to the anon key.
  const supabase = createClient(supabaseUrl, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return NextResponse.json({ error: 'invalid token' }, { status: 401 });
  }

  if (!isOwnerEmail(data.user.email)) {
    return NextResponse.json({ error: 'not the vault owner' }, { status: 403 });
  }
  if (!verifyOwnerPinToken(ownerPinTokenFromRequest(request), data.user.email)) {
    return NextResponse.json({ error: 'pin required', code: 'pin_required' }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}
