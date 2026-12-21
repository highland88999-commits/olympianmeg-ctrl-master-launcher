// app/api/social/invite/route.js — realm / party / trade / gift invites
// from the holographic player card. Friends only; blocked pairs severed.
// Drops a system notification the banner + Messages inbox pick up.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import {
  listMyFriendships,
  isBlockedPair,
  counterpartId,
  getDisplayProfile,
} from '@/lib/friends';
import { validateSocialInvite, inviteNotification } from '@/lib/social/presence-social';

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const v = validateSocialInvite(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  if (v.value.friend_id === auth.user.id) {
    return NextResponse.json({ error: 'You cannot invite yourself.' }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Social invites are not connected yet.' }, { status: 503 });

  const mine = await listMyFriendships(admin, auth.user.id);
  if (isBlockedPair(mine, auth.user.id, v.value.friend_id)) {
    return NextResponse.json({ error: 'This player is unavailable.' }, { status: 403 });
  }
  const isFriend = mine.some(
    (r) => r.status === 'accepted' && counterpartId(r, auth.user.id) === v.value.friend_id
  );
  if (!isFriend) {
    return NextResponse.json({ error: 'Invites go to friends — add them first.' }, { status: 403 });
  }

  const me = await getDisplayProfile(admin, auth.user.id);
  const actorName = (me && (me.display_name || me.username)) || 'A player';
  const n = inviteNotification({
    kind: v.value.kind,
    actorName,
    href: v.value.href,
    itemName: v.value.item_name,
    note: v.value.note,
  });
  const { error } = await admin.from('notifications').insert({
    recipient_id: v.value.friend_id,
    type: 'system',
    title: n.title,
    body: n.body,
    actor_id: auth.user.id,
    meta: { kind: n.metaKind, href: n.href, item_name: v.value.item_name },
  });
  if (error) throw error;
  return NextResponse.json({ ok: true });
}));
