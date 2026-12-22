// /api/atlantis/pods — Atlantis roll-pod registry (Merlin,
// Dec 22 2026). One assigned pod per registered user; pods
// appear in the rim racks as users register.
//   POST (signed in): claim my pod if I have none + heartbeat.
//   GET (sign-in optional): total registered pods, how many
//     users are on Atlantis now, my slot if signed in, and the
//     active shared roll event if one is running — polling this
//     is how every user on Atlantis musters together.
// Table: supabase/atlantis-roll-pods.sql. Until Merlin runs it
// this answers an honest 503 and the scene falls back to a
// labelled local simulation — never a fake count.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { ROLL_TOTAL_SECONDS } from '@/lib/atlantis/city';

const NOT_ON = 'Atlantis pod registry is not switched on yet — local roll simulation only.';
const PRESENT_MS = 90000;

async function registryState(admin, userId) {
  const { count, error: countError } = await admin
    .from('atlantis_pods')
    .select('user_id', { count: 'exact', head: true });
  if (countError) return null;
  const since = new Date(Date.now() - PRESENT_MS).toISOString();
  const { count: present } = await admin
    .from('atlantis_pods')
    .select('user_id', { count: 'exact', head: true })
    .gte('last_seen_at', since);
  let ownSlot = null;
  if (userId) {
    const { data } = await admin
      .from('atlantis_pods')
      .select('slot')
      .eq('user_id', userId)
      .maybeSingle();
    if (data) ownSlot = Number(data.slot);
  }
  let activeRoll = null;
  const { data: events } = await admin
    .from('atlantis_roll_events')
    .select('id, started_at')
    .order('started_at', { ascending: false })
    .limit(1);
  if (events && events[0]) {
    const ageSeconds = (Date.now() - new Date(events[0].started_at).getTime()) / 1000;
    if (ageSeconds >= 0 && ageSeconds < ROLL_TOTAL_SECONDS) {
      activeRoll = { id: events[0].id, startedAt: events[0].started_at, ageSeconds };
    }
  }
  return {
    ok: true,
    registered: true,
    count: count || 0,
    present: present || 0,
    ownSlot,
    activeRoll,
    totalSeconds: ROLL_TOTAL_SECONDS,
  };
}

export const GET = noCache(apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  // Sign-in optional: anonymous visitors see honest counts,
  // signed-in users also get their own pod slot.
  let userId = null;
  if (req.headers.get('authorization')) {
    const auth = await getUserFromRequest(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    userId = auth.user.id;
  }
  const state = await registryState(admin, userId);
  if (!state) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  return NextResponse.json(state);
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  const now = new Date().toISOString();
  // Claim: insert-if-absent so the identity slot is assigned
  // exactly once per user, then heartbeat last_seen_at.
  const { error: claimError } = await admin
    .from('atlantis_pods')
    .upsert(
      { user_id: auth.user.id, last_seen_at: now },
      { onConflict: 'user_id', ignoreDuplicates: true },
    );
  if (claimError) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  await admin
    .from('atlantis_pods')
    .update({ last_seen_at: now })
    .eq('user_id', auth.user.id);
  const state = await registryState(admin, auth.user.id);
  if (!state) return NextResponse.json({ ok: false, registered: false, error: NOT_ON }, { status: 503 });
  return NextResponse.json(state);
}));
