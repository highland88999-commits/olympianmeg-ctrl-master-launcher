import { NextResponse } from 'next/server';
import { verifyOwnerSession } from '@/lib/owner.js';
import { ARES_OWNER_PORTAL } from '@/lib/holoframe/elevator.js';

// Merlin's extra Ares portal inside the Holoframe elevator
// (Dec 25 2026): shown on the Ares god planet for his
// Olympus account only. The browser posts its Supabase
// access token; the session is validated server-side
// against Supabase Auth and only Merlin's owner accounts
// pass. Everyone else gets a plain no, and the portal
// never renders for them. /ares itself stays owner-gated
// behind its own gate as well.
export async function POST(req) {
  try {
    let body = null;
    try { body = await req.json(); } catch { body = null; }
    const accessToken = body && typeof body.access_token === 'string'
      ? body.access_token : null;
    if (!accessToken) return NextResponse.json({ ok: false }, { status: 401 });
    const { user } = await verifyOwnerSession(accessToken);
    if (!user) return NextResponse.json({ ok: false }, { status: 403 });
    return NextResponse.json({ ok: true, portal: ARES_OWNER_PORTAL });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
