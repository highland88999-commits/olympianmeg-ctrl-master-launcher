// app/api/krampus/self-globe/register/route.js
// POST /api/krampus/self-globe/register { hall, path, publicUrl, slot? }
//   -> { ok: true, globe } | { error }
//
// Places the uploaded photo into a snow globe in the hall the user
// chose (friends or haters). One globe per user: user_id is the
// primary key, so a second globe is refused with a plain message.
// The photo must already be in Storage at the owner-namespaced path
// minted by /api/krampus/self-globe/upload-url.
//
// Claiming (Dec 2 ~01:26): when `slot` is given, the user is claiming
// THAT empty globe (e.g. 'empty-haters:5', tapped in the world). The
// slot is recorded on the claim row — one row = that globe belongs to
// that user — and the unique index on (hall, slot) stops anyone else
// taking it. The slot must be in the hall's current empty window
// (the 24 smallest unclaimed indices); a taken slot is 409, a slot
// outside the window is 400. Without a slot (the ADD orb), the globe
// is appended to the hall's populated block instead.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { isAddableHall, parseSlotKey, emptySlotKeys } from '@/lib/krampus/halls';

function displayName(user) {
  const meta = (user && user.user_metadata) || {};
  return meta.full_name || meta.name || (user.email ? user.email.split('@')[0] : null) || 'A friend';
}

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const user = auth.user;

  const body = await req.json().catch(() => null);
  const hall = body && body.hall;
  const path = body && body.path;
  const publicUrl = body && body.publicUrl;
  const slot = body && body.slot;
  if (!isAddableHall(hall)) {
    return NextResponse.json({ error: 'Pick Friends or Haters for your globe.' }, { status: 400 });
  }
  const ownPrefix = `krampus-globes/${user.id}/`;
  if (typeof path !== 'string' || !path.startsWith(ownPrefix)) {
    return NextResponse.json({ error: 'That photo did not come from your upload.' }, { status: 400 });
  }
  if (typeof publicUrl !== 'string' || !publicUrl.startsWith('http')) {
    return NextResponse.json({ error: 'That photo has no public address.' }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Krampus storage is not connected yet.' }, { status: 503 });

  try {
    const existing = await admin
      .from('krampus_self_globes')
      .select('user_id, hall')
      .eq('user_id', user.id)
      .maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) {
      return NextResponse.json(
        { error: `You already have a globe in the ${existing.data.hall === 'friends' ? 'Friends' : 'Haters'} arm — one globe per user.` },
        { status: 409 },
      );
    }

    // A claimed slot: it must be a real empty globe in this hall, in
    // the hall's current empty window, and not already claimed.
    let claimSlot = null;
    if (slot !== undefined && slot !== null) {
      const parsed = parseSlotKey(slot);
      if (!parsed || parsed.hall !== hall) {
        return NextResponse.json({ error: 'That globe is not an empty globe in this hall.' }, { status: 400 });
      }
      const claimedRes = await admin
        .from('krampus_self_globes')
        .select('slot')
        .eq('hall', hall)
        .not('slot', 'is', null);
      if (claimedRes.error) throw claimedRes.error;
      const claimed = (claimedRes.data || []).map((r) => r.slot);
      const open = emptySlotKeys(hall, claimed);
      if (claimed.includes(slot)) {
        return NextResponse.json(
          { error: 'That globe was just claimed by someone else — pick another empty globe.' },
          { status: 409 },
        );
      }
      if (!open.includes(slot)) {
        return NextResponse.json({ error: 'That globe is not open to claim right now.' }, { status: 400 });
      }
      claimSlot = slot;
    }

    const row = {
      user_id: user.id,
      user_name: displayName(user),
      hall,
      photo_path: path,
      photo_url: publicUrl,
    };
    if (claimSlot) row.slot = claimSlot;
    const inserted = await admin
      .from('krampus_self_globes')
      .insert(row)
      .select('user_id, user_name, hall, photo_url, created_at')
      .single();
    if (inserted.error) throw inserted.error;
    return NextResponse.json({ ok: true, globe: { ...inserted.data, slot: claimSlot } });
  } catch (err) {
    const msg = String(err?.message || err);
    if (/relation .* does not exist|table .* does not exist|could not find the table/i.test(msg)) {
      return NextResponse.json(
        { error: 'The Krampus guest book is not set up yet (run supabase/krampus-self-globes.sql).' },
        { status: 503 },
      );
    }
    if (/column .*slot.* does not exist|could not find the column .*slot/i.test(msg)) {
      return NextResponse.json(
        { error: 'The globe claim book is not set up yet (run supabase/krampus-self-globes-claim.sql).' },
        { status: 503 },
      );
    }
    if (/krampus_self_globes_hall_slot_key/i.test(msg)) {
      return NextResponse.json(
        { error: 'That globe was just claimed by someone else — pick another empty globe.' },
        { status: 409 },
      );
    }
    if (/duplicate key|unique constraint/i.test(msg)) {
      return NextResponse.json(
        { error: 'You already have a globe — one globe per user.' },
        { status: 409 },
      );
    }
    throw err;
  }
});
