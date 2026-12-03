// app/api/greeting-globes/globes/[id]/report/route.js
// POST /api/greeting-globes/globes/<id>/report { reason }
//   -> { ok: true }
//
// The Phase 5 report/takedown path: anyone who opens a globe can
// report it (a lifted chart song, a stolen photo, an abusive note).
// A report flags the globe for review (reported = true) and stores
// the report — nothing is auto-deleted. No sign-in is needed to
// report; the reporter id is recorded only when signed in.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';

const REASON_MAX_CHARS = 500;

export const POST = apiGuard(async function POST(req, { params }) {
  const body = await req.json().catch(() => null);
  const reason = body && typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!reason) {
    return NextResponse.json({ error: 'Say what is wrong with this globe.' }, { status: 400 });
  }
  if (reason.length > REASON_MAX_CHARS) {
    return NextResponse.json({ error: `Keep the report under ${REASON_MAX_CHARS} characters.` }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });
  const found = await admin
    .from('greeting_globes')
    .select('id, paid_at')
    .eq('id', params.id)
    .limit(1);
  if (found.error) {
    const msg = String(found.error.message || found.error);
    if (/does not exist|relation/i.test(msg)) {
      return NextResponse.json(
        { error: 'Greeting Globes are not set up yet (run supabase/greeting-globes.sql).' },
        { status: 503 },
      );
    }
    throw found.error;
  }
  const globe = (found.data || [])[0];
  if (!globe) return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  if (!globe.paid_at) {
    return NextResponse.json({ error: 'That globe is not shared yet.' }, { status: 400 });
  }

  const auth = await getUserFromRequest(req);
  const reporterId = !auth.error && auth.user ? auth.user.id : null;
  const res = await admin.from('greeting_globe_reports').insert({
    globe_id: globe.id,
    reporter_id: reporterId,
    reason,
  });
  if (res.error) {
    const msg = String(res.error.message || res.error);
    if (/does not exist|relation/i.test(msg)) {
      return NextResponse.json(
        { error: 'Greeting Globes are not set up yet (run supabase/greeting-globes.sql).' },
        { status: 503 },
      );
    }
    throw res.error;
  }
  await admin.from('greeting_globes').update({ reported: true }).eq('id', globe.id);
  return NextResponse.json({ ok: true });
});
