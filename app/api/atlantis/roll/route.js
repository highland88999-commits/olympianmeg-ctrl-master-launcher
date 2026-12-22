// POST /api/atlantis/roll — start the shared Atlantis roll
// (Merlin, Dec 22 2026). Clicking ROLL writes ONE event; every
// user on Atlantis polling /api/atlantis/pods sees it and
// musters to their assigned pod on the same timeline. If a
// roll is already running, that event is returned instead of
// starting a second one. Until supabase/atlantis-roll-pods.sql
// runs this answers an honest 503 and the scene runs a
// labelled local simulation.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { ROLL_TOTAL_SECONDS } from '@/lib/atlantis/city';

const NOT_ON = 'Atlantis pod registry is not switched on yet — local roll simulation only.';

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  const { data: events, error: readError } = await admin
    .from('atlantis_roll_events')
    .select('id, started_at')
    .order('started_at', { ascending: false })
    .limit(1);
  if (readError) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  if (events && events[0]) {
    const ageSeconds = (Date.now() - new Date(events[0].started_at).getTime()) / 1000;
    if (ageSeconds >= 0 && ageSeconds < ROLL_TOTAL_SECONDS) {
      return NextResponse.json({
        ok: true, alreadyRunning: true,
        activeRoll: { id: events[0].id, startedAt: events[0].started_at, ageSeconds },
        totalSeconds: ROLL_TOTAL_SECONDS,
      });
    }
  }
  const { data, error } = await admin
    .from('atlantis_roll_events')
    .insert({ started_by: auth.user.id })
    .select('id, started_at')
    .single();
  if (error || !data) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  return NextResponse.json({
    ok: true, alreadyRunning: false,
    activeRoll: { id: data.id, startedAt: data.started_at, ageSeconds: 0 },
    totalSeconds: ROLL_TOTAL_SECONDS,
  });
}));
