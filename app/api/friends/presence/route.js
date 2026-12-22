// POST /api/friends/presence { realm } — heartbeat. Table in
// supabase/friends-presence.sql (now running); if it is ever missing
// this answers an honest 503, clients treat presence as best-effort.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Presence table is not switched on yet — try again shortly.' }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const realm = typeof body.realm === 'string' ? body.realm.slice(0, 60) : null;
  const { error } = await admin.from('user_presence').upsert(
    { user_id: auth.user.id, last_seen: new Date().toISOString(), realm },
    { onConflict: 'user_id' });
  if (error) return NextResponse.json({ error: 'Presence table is not switched on yet — try again shortly.' }, { status: 503 });
  return NextResponse.json({ ok: true });
}));
// GET /api/friends/presence — live online count (Merlin Dec 21 2026,
// circled spot in Messages footer). Counts heartbeats inside the
// same 90 s online window friends use (lib/friends ONLINE_MS).
// Honest: missing table -> 503, never a fake number.
export const GET = noCache(apiGuard(async function GET(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Presence table is not switched on yet — try again shortly.' }, { status: 503 });
  const since = new Date(Date.now() - 90000).toISOString();
  const { count, error } = await admin.from('user_presence')
    .select('user_id', { count: 'exact', head: true })
    .gte('last_seen', since);
  if (error) return NextResponse.json({ error: 'Presence table is not switched on yet — try again shortly.' }, { status: 503 });
  return NextResponse.json({ online: count || 0 });
}));
