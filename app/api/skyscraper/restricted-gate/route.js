// app/api/skyscraper/restricted-gate/route.js — Restricted Sector gate.
//
// Merlin Dec 28, 2026: only the olympiannexus@gmail.com account can
// pass through the Restricted Sector portal; that account is the
// gate. The old hardcoded passcode is gone.
//
// Server-verified: the client sends its Supabase access token, this
// route validates it against Supabase Auth and exact-matches the
// session email against the one named account
// (lib/skyscraper/restricted-gate.js). A client-side email check
// would be decoration — this route is the keeper. No SQL, no PIN.

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isRestrictedGateEmail } from '@/lib/skyscraper/restricted-gate';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || (!serviceKey && !anonKey)) {
    return NextResponse.json({ ok: false, error: 'gate not configured' }, { status: 500 });
  }

  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) {
    return NextResponse.json({ ok: false, error: 'sign in required', code: 'sign_in_required' }, { status: 401 });
  }

  const supabase = createClient(supabaseUrl, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return NextResponse.json({ ok: false, error: 'invalid session', code: 'invalid_session' }, { status: 401 });
  }

  if (!isRestrictedGateEmail(data.user.email)) {
    return NextResponse.json({ ok: false, error: 'not the gate account', code: 'not_gate_account' }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
