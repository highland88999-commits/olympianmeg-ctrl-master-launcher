// /api/auction/presence — real "watching now" for the Auction House.
// POST (authed): heartbeat into user_presence with realm 'auction-house'
//   (same table/pattern as /api/friends/presence; SQL already green-lit
//   and run for friends presence — no new SQL).
// GET (public): count of distinct signed-in viewers seen in the last
//   90 seconds. If the table is unreachable the answer is honest:
//   { ok:false, watching:null } and the UI shows no number at all.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { getAdminClient, getUserFromRequest } from '@/lib/world-engine/server';
import { countFreshViewers, PRESENCE_FRESH_MS } from '@/app/auction-house/auction.js';

const REALM = 'auction-house';

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getAdminClient();
  if (!admin) return NextResponse.json({ ok: false, watching: null }, { status: 503 });
  const { error } = await admin.from('user_presence').upsert(
    { user_id: auth.user.id, last_seen: new Date().toISOString(), realm: REALM },
    { onConflict: 'user_id' },
  );
  if (error) return NextResponse.json({ ok: false, watching: null }, { status: 503 });
  return NextResponse.json({ ok: true });
});

export const GET = apiGuard(async function GET() {
  const admin = await getAdminClient();
  if (!admin) return NextResponse.json({ ok: false, watching: null }, { status: 503 });
  const since = new Date(Date.now() - PRESENCE_FRESH_MS).toISOString();
  const { data, error } = await admin
    .from('user_presence')
    .select('user_id, last_seen')
    .eq('realm', REALM)
    .gte('last_seen', since)
    .limit(500);
  if (error) return NextResponse.json({ ok: false, watching: null }, { status: 503 });
  return NextResponse.json({ ok: true, watching: countFreshViewers(data || [], Date.now()) });
});
