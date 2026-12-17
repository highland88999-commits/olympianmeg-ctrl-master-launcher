// app/api/billboards/pin/route.js
// Ad Spaces PIN door — MERLIN ONLY, server-side verify.
// POST { passcode } with an owner session (either of Merlin's
// accounts) -> { ok, pinToken, expiresAt }. The PIN is the same one
// that opens ARES / Molly's door (lib/billboards/pin.js reuses that
// check; the PIN value is never stored, logged or displayed).
// The signed token then rides as x-ad-pin-token on every manager
// read/write, and those routes verify it on each call — unlocking
// in the browser alone opens nothing.
// A non-owner session answers 404, exactly like the queue routes.
// A wrong PIN waits 1.5 s before answering, so guessing is slow.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { isOwnerEmail } from '@/lib/owner';
import { checkAdPin, issueAdPinToken } from '@/lib/billboards/pin';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error || !isOwnerEmail(auth.user?.email)) {
    return NextResponse.json({ ok: false, error: 'Not found.' }, { status: 404 });
  }
  let body = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const passcode = body && typeof body.passcode === 'string' ? body.passcode : '';
  if (!checkAdPin(passcode)) {
    await sleep(1500);
    return NextResponse.json({ ok: false, error: 'That PIN did not open it.' }, { status: 401 });
  }
  const issued = issueAdPinToken(auth.user.email);
  if (!issued) {
    // No signing secret on this deployment — fail closed, honestly.
    return NextResponse.json(
      { ok: false, error: 'The PIN lock is not set up on this deployment yet.' },
      { status: 503 },
    );
  }
  return NextResponse.json({ ok: true, pinToken: issued.token, expiresAt: issued.expiresAt });
}
