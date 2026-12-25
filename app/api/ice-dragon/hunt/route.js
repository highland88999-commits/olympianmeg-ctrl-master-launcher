// /api/ice-dragon/hunt — Ice Dragon PvP (Merlin, Dec 25 2026).
//   GET   -> { ok, me, hunts } my hunts as sender and as target
//   POST  { friend_id } -> set the dragon on an accepted friend,
//          wherever they are in Olympus (presence realm). The
//          hunt rides the notifications ledger — no new SQL.
//   PATCH { hunt_id, outcome, realm } -> target resolves
//          (caught/escaped/defeated) or sender recalls; a result
//          notification goes back to the other side.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import {
  listMyFriendships, counterpartId, getDisplayProfile, listPresence, isOnline,
} from '@/lib/friends';
import {
  HUNT_KIND, HUNT_RESULT_KIND, validateHuntCreate, validateHuntResolve,
  buildHuntMeta, huntFromNotification, canSendHunt, huntResultText,
} from '@/lib/ice-dragon/hunt';

async function myHuntRows(admin, userId) {
  const { data, error } = await admin
    .from('notifications')
    .select('id, type, title, body, actor_id, recipient_id, meta, read, created_at')
    .eq('type', 'system')
    .or(`recipient_id.eq.${userId},actor_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(80);
  if (error) throw error;
  return (data || []).filter((r) => r.meta && r.meta.kind === HUNT_KIND);
}

function displayName(profile, fallback) {
  return (profile && (profile.display_name || profile.username)) || fallback;
}

export const GET = noCache(apiGuard(async function GET(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'The hunt is not connected yet.' }, { status: 503 });
  const rows = await myHuntRows(admin, auth.user.id);
  const hunts = rows.map((r) => huntFromNotification(r, auth.user.id)).filter((h) => h && h.role);
  return NextResponse.json({ ok: true, me: auth.user.id, hunts });
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const v = validateHuntCreate(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const targetId = v.value.friend_id;
  if (targetId === auth.user.id) {
    return NextResponse.json({ error: 'The dragon will not hunt its own rider.' }, { status: 400 });
  }
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'The hunt is not connected yet.' }, { status: 503 });

  // Friends only — the picker is the friends list, and the server
  // holds that line even if a client asks for someone else.
  const mine = await listMyFriendships(admin, auth.user.id);
  const isFriend = mine.some(
    (r) => r.status === 'accepted' && counterpartId(r, auth.user.id) === targetId,
  );
  if (!isFriend) {
    return NextResponse.json({ error: 'The dragon only hunts your friends. Add them first.' }, { status: 403 });
  }

  const rows = await myHuntRows(admin, auth.user.id);
  const hunts = rows.map((r) => huntFromNotification(r, auth.user.id)).filter(Boolean);
  // A hunt on the target from anyone else also blocks: check the
  // target's incoming hunts, not only mine.
  const { data: targetRows } = await admin
    .from('notifications')
    .select('id, actor_id, recipient_id, meta, created_at')
    .eq('type', 'system')
    .eq('recipient_id', targetId)
    .order('created_at', { ascending: false })
    .limit(20);
  const targetHunts = (targetRows || [])
    .filter((r) => r.meta && r.meta.kind === HUNT_KIND)
    .map((r) => huntFromNotification(r, auth.user.id))
    .filter(Boolean);
  const gate = canSendHunt([...hunts, ...targetHunts], { senderId: auth.user.id, targetId });
  if (!gate.ok) return NextResponse.json({ error: gate.reason }, { status: 409 });

  const [meProfile, targetProfile, presence] = await Promise.all([
    getDisplayProfile(admin, auth.user.id).catch(() => null),
    getDisplayProfile(admin, targetId).catch(() => null),
    listPresence(admin, [auth.user.id, targetId]).catch(() => []),
  ]);
  const senderName = displayName(meProfile, 'A friend');
  const targetName = displayName(targetProfile, 'Friend');
  const targetPresence = presence.find((p) => p.user_id === targetId) || null;
  const senderPresence = presence.find((p) => p.user_id === auth.user.id) || null;
  const targetOnline = targetPresence ? isOnline(targetPresence.last_seen) : false;

  const meta = buildHuntMeta({
    senderId: auth.user.id,
    senderName,
    targetId,
    targetName,
    senderRealm: '/ice-dragon',
    targetRealm: targetPresence?.realm || null,
    targetOnline,
  });
  const { data, error } = await admin.from('notifications').insert({
    recipient_id: targetId,
    type: 'system',
    title: 'The Glacial Dragon is hunting you',
    body: `${senderName} set the Ice Dragon on you. It knows where you are in Olympus — fight it off or run.`,
    actor_id: auth.user.id,
    meta,
  }).select('id, actor_id, recipient_id, meta, created_at').single();
  if (error) return NextResponse.json({ error: 'The dragon could not take flight. Try again.' }, { status: 500 });

  return NextResponse.json({
    ok: true,
    hunt: huntFromNotification(data, auth.user.id),
    target_online: targetOnline,
    target_realm: meta.target_realm,
    sender_realm: senderPresence?.realm || '/ice-dragon',
  });
}));

export const PATCH = noCache(apiGuard(async function PATCH(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const v = validateHuntResolve(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'The hunt is not connected yet.' }, { status: 503 });

  const { data: row, error } = await admin
    .from('notifications')
    .select('id, actor_id, recipient_id, meta, created_at')
    .eq('id', v.value.hunt_id)
    .maybeSingle();
  if (error || !row || !row.meta || row.meta.kind !== HUNT_KIND) {
    return NextResponse.json({ error: 'Hunt not found.' }, { status: 404 });
  }
  const hunt = huntFromNotification(row, auth.user.id);
  if (!hunt || !hunt.role) return NextResponse.json({ error: 'That hunt is not yours.' }, { status: 403 });
  if (!hunt.active) return NextResponse.json({ ok: true, hunt, already: true });
  // The target reports the fight; only the sender may recall.
  if (v.value.outcome === 'recalled' && hunt.role !== 'sender') {
    return NextResponse.json({ error: 'Only the rider who sent it can recall the dragon.' }, { status: 403 });
  }
  if (v.value.outcome !== 'recalled' && hunt.role !== 'target') {
    return NextResponse.json({ error: 'Only the hunted friend can report how the fight ended.' }, { status: 403 });
  }

  const meta = {
    ...row.meta,
    status: 'resolved',
    outcome: v.value.outcome,
    resolved_at: new Date().toISOString(),
    resolved_realm: v.value.realm,
  };
  const { data: updated, error: upErr } = await admin
    .from('notifications')
    .update({ meta, read: true })
    .eq('id', row.id)
    .select('id, actor_id, recipient_id, meta, created_at')
    .single();
  if (upErr) return NextResponse.json({ error: 'Could not close the hunt.' }, { status: 500 });

  const resolved = huntFromNotification(updated, auth.user.id);
  const otherId = hunt.role === 'target' ? hunt.sender_id : hunt.target_id;
  if (otherId) {
    await admin.from('notifications').insert({
      recipient_id: otherId,
      type: 'system',
      title: 'Ice Dragon hunt over',
      body: huntResultText(resolved),
      actor_id: auth.user.id,
      meta: { kind: HUNT_RESULT_KIND, hunt_id: row.id, outcome: v.value.outcome },
    }).then(() => null, () => null);
  }
  return NextResponse.json({ ok: true, hunt: resolved });
}));
