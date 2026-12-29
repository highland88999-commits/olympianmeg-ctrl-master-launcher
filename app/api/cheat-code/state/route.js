// app/api/cheat-code/state/route.js — Cheat Code "where you
// left off" per account (Merlin, Dec 28 2026).
//   GET  /api/cheat-code/state -> { ok: true, state|null }
//   POST /api/cheat-code/state { state } -> { ok: true, state }
//
// Stored in public.cheat_code_user_state, one row per user
// (supabase/cheat-code-user-state.sql). That SQL is written
// and staged, NOT run — until Merlin green-lights it, this
// route answers 503 { code: 'state_table_missing' } and the
// room keeps the place on the device and says so honestly.
// Every write is sanitized/clamped server-side; a user can
// only ever touch their own row (auth user id, never client).

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { sanitizeCheatCodeUserState } from '@/lib/social-media-cheat-code/user-state';

function tableMissing(error) {
  return error && (error.code === '42P01' || error.code === 'PGRST205'
    || /cheat_code_user_state/.test(error.message || ''));
}

function missingResponse() {
  return NextResponse.json(
    { error: 'Account place-saving is not switched on yet.', code: 'state_table_missing' },
    { status: 503 },
  );
}

function rowToState(row) {
  if (!row) return null;
  return sanitizeCheatCodeUserState({
    mode: row.mode,
    countryIso: row.country_iso,
    platformId: row.platform_id,
    pieceIndex: row.piece_index,
    view: row.view,
    gatekeeperId: row.gatekeeper_id,
  });
}

export const GET = noCache(
  apiGuard(async function GET(req) {
    const auth = await getUserFromRequest(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const admin = await getServiceClient();
    if (!admin) return NextResponse.json({ error: 'Place-saving is not connected yet.' }, { status: 503 });
    const { data, error } = await admin
      .from('cheat_code_user_state')
      .select('mode, country_iso, platform_id, piece_index, view, gatekeeper_id')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    if (error) {
      if (tableMissing(error)) return missingResponse();
      throw error;
    }
    return NextResponse.json({ ok: true, state: rowToState(data) });
  })
);

export const POST = noCache(
  apiGuard(async function POST(req) {
    const auth = await getUserFromRequest(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const admin = await getServiceClient();
    if (!admin) return NextResponse.json({ error: 'Place-saving is not connected yet.' }, { status: 503 });
    const body = await req.json().catch(() => null);
    const state = sanitizeCheatCodeUserState(body && body.state);
    if (!state) {
      return NextResponse.json({ error: 'state must be an object.' }, { status: 400 });
    }
    const { error } = await admin
      .from('cheat_code_user_state')
      .upsert({
        user_id: auth.user.id,
        mode: state.mode,
        country_iso: state.countryIso,
        platform_id: state.platformId,
        piece_index: state.pieceIndex,
        view: state.view,
        gatekeeper_id: state.gatekeeperId,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
    if (error) {
      if (tableMissing(error)) return missingResponse();
      throw error;
    }
    return NextResponse.json({ ok: true, state });
  })
);
