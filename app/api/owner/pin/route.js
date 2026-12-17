// POST /api/owner/pin { passcode } — owner session (either of
// Merlin's accounts) + PIN -> signed token for sensitive surfaces.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { isOwnerEmail } from '@/lib/owner';
import { checkOwnerPin, issueOwnerPinToken } from '@/lib/owner-pin';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error || !isOwnerEmail(auth.user?.email)) {
    return NextResponse.json({ ok: false, error: 'Not found.' }, { status: 404 });
  }
  let body = null;
  try { body = await req.json(); } catch { body = null; }
  const passcode = body && typeof body.passcode === 'string' ? body.passcode : '';
  if (!checkOwnerPin(passcode)) {
    await sleep(1500);
    return NextResponse.json({ ok: false, error: 'That PIN did not open it.' }, { status: 401 });
  }
  const issued = issueOwnerPinToken(auth.user.email);
  if (!issued) return NextResponse.json({ ok: false, error: 'The PIN lock is not set up on this deployment yet.' }, { status: 503 });
  return NextResponse.json({ ok: true, pinToken: issued.token, expiresAt: issued.expiresAt });
}
