// app/api/user-programs/route.js
// GET  /api/user-programs?god=Hades
//   -> { offline, god, portals: [claimed rows] }
// POST /api/user-programs { god, slot, title, url, mediaUrl? }
//   -> { ok, portal } — claim one of the 14 portals on a User
//      Programs planet (Hades / Mictlan / Naraka / Plutus).
//
// Merlin Dec 26 2026. No duplicates: the table's unique
// constraints (god+slot, normalized link, owner+god) are the
// authority; a clash answers 409 in plain English. Until
// supabase/user-programs.sql runs (Merlin's SQL gate) every
// answer is honest offline — the gate stays locked, nothing
// is saved, nothing is faked.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import {
  userProgramGod, validateClaim, USER_PROGRAMS_LOCKED_MESSAGE,
} from '@/lib/user-programs/programs';

function isOfflineError(err) {
  const msg = String(err?.message || err || '');
  return /user_program_portals/.test(msg)
    && /(does not exist|not find|schema cache|relation)/i.test(msg);
}

function publicRow(row) {
  return {
    god: row.god,
    slot: row.slot,
    title: row.title,
    url: row.url,
    media_url: row.media_url,
    media_kind: row.media_kind,
  };
}

export const GET = apiGuard(async function GET(req) {
  const god = userProgramGod(new URL(req.url).searchParams.get('god'));
  if (!god) {
    return NextResponse.json(
      { error: 'That planet does not take user programs.' }, { status: 400 });
  }
  const admin = await getServiceClient();
  if (!admin) {
    return NextResponse.json(
      { offline: true, message: USER_PROGRAMS_LOCKED_MESSAGE, god, portals: [] });
  }
  try {
    const { data, error } = await admin
      .from('user_program_portals')
      .select('god, slot, title, url, media_url, media_kind')
      .eq('god', god)
      .order('slot', { ascending: true });
    if (error) throw error;
    return NextResponse.json(
      { offline: false, god, portals: (data || []).map(publicRow) });
  } catch (err) {
    if (isOfflineError(err)) {
      return NextResponse.json(
        { offline: true, message: USER_PROGRAMS_LOCKED_MESSAGE, god, portals: [] });
    }
    console.error('User programs list error:', String(err?.message || err));
    return NextResponse.json(
      { error: 'Could not load this planet’s portals. Please try again.' },
      { status: 500 });
  }
});

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = await req.json().catch(() => null);
  const checked = validateClaim(body);
  if (!checked.ok) {
    return NextResponse.json({ error: checked.error }, { status: 400 });
  }
  const admin = await getServiceClient();
  if (!admin) {
    return NextResponse.json(
      { offline: true, error: USER_PROGRAMS_LOCKED_MESSAGE }, { status: 503 });
  }
  const v = checked.value;
  try {
    const { data, error } = await admin
      .from('user_program_portals')
      .insert({
        god: v.god,
        slot: v.slot,
        owner_id: auth.user.id,
        title: v.title,
        url: v.url,
        normalized_url: v.normalizedUrl,
        media_url: v.mediaUrl,
        media_kind: v.mediaKind,
      })
      .select('god, slot, title, url, media_url, media_kind')
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, portal: publicRow(data) });
  } catch (err) {
    if (isOfflineError(err)) {
      return NextResponse.json(
        { offline: true, error: USER_PROGRAMS_LOCKED_MESSAGE }, { status: 503 });
    }
    // Unique-constraint clashes: say which rule, plainly.
    const msg = String(err?.message || err || '');
    if (err?.code === '23505' || /duplicate key|unique/i.test(msg)) {
      const error = /normalized_url/.test(msg)
        ? 'That link already stands on a portal — no duplicates.'
        : /owner_god/.test(msg)
          ? 'You already hold a portal on this planet — one per person per planet.'
          : 'That portal was just claimed — pick another one.';
      return NextResponse.json({ error }, { status: 409 });
    }
    console.error('User programs claim error:', msg);
    return NextResponse.json(
      { error: 'Could not claim that portal. Please try again.' },
      { status: 500 });
  }
});
