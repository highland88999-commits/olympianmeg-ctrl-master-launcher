// app/api/medusa/creature-statues/route.js
// Persistent NPC statues (Merlin, Dec 28 2026): a creature
// turned to stone stands where it fell across sessions, for
// every player, until any player attacks it and makes a
// direct hit — then it crumbles (pieces on the ground 3 s
// client-side, then gone) and stays gone.
//
//   GET ?realm=skyscraper -> the realm's standing creature
//     statues (public read, like the Hades monuments).
//   POST { realm, statues: [...] } -> record one gaze's
//     creature statues (max five, the gaze law). Signed in;
//     the server stamps petrifier_user_id from the session.
//   DELETE ?id=... -> crumble ONE statue. Signed in; stamps
//     crumbled_at/crumbled_by (never deletes the row) only
//     while it still stands, so two players racing the same
//     statue get one crumble and one honest 404.
//
// This is NOT the Hades head path (app/api/medusa/statues):
// that route requires holding the head, hardcodes realm
// hades, and its DELETE pays the bow-crumble reward. Creature
// statues carry no reward — Merlin's Dec 28 law is pieces
// for 3 seconds, then gone, nothing more.
//
// Requires supabase/medusa-statues-persist.sql (nullable
// victim, creature_kind, heading, crumbled_at) — RAN Dec 28
// 2026 on Merlin's green light and verified. The 503 below
// is only a guard if the shared record is ever unreachable;
// hosts then keep statues on the device, labelled honestly.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/economy/supabase';
import { getUserFromRequest } from '@/lib/economy/auth';
import {
  STATUE_MAX_PER_GAZE, cleanStatueRealm, creatureStatueRow,
} from '@/lib/combat/medusa-statues';

const COLUMNS = 'id, victim_user_id, victim_name, victim_appearance, '
  + 'petrifier_user_id, petrifier_name, realm, creature_kind, '
  + 'x, y, z, heading, crumbled_at, crumbled_by, created_at';

function isSqlWaiting(error) {
  if (!error) return false;
  // 42P01 missing table, 42703 missing column (pre-migration),
  // PGRST204 column absent from the schema cache.
  return error.code === '42P01' || error.code === '42703'
    || error.code === 'PGRST204'
    || /relation .* does not exist|column .* does not exist|schema cache/i
      .test(String(error.message || ''));
}

function sqlWaiting() {
  return Response.json({
    ok: false,
    code: 'statue_sql_waiting',
    error: 'The shared statue record could not be reached — statues stay on this device for now.',
  }, { status: 503 });
}

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) return sqlWaiting();
  const realm = cleanStatueRealm(new URL(req.url).searchParams.get('realm') || '');
  if (!realm) {
    return Response.json({ ok: false, error: 'No realm named.' }, { status: 400 });
  }
  const { data, error } = await admin
    .from('medusa_statues')
    .select(COLUMNS)
    .eq('realm', realm)
    .not('creature_kind', 'is', null)
    .is('crumbled_at', null)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) {
    if (isSqlWaiting(error)) return sqlWaiting();
    throw error;
  }
  return Response.json({ ok: true, statues: data || [] });
});

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) return sqlWaiting();
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return Response.json({ ok: false, error: 'Sign in for statues that stand for everyone.' }, { status: 401 });
  }
  let body = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const realm = cleanStatueRealm(body.realm || '');
  if (!realm) {
    return Response.json({ ok: false, error: 'No realm named.' }, { status: 400 });
  }
  const wanted = Array.isArray(body.statues) ? body.statues : [];
  if (wanted.length === 0 || wanted.length > STATUE_MAX_PER_GAZE) {
    return Response.json(
      { ok: false, error: `One gaze stands at most ${STATUE_MAX_PER_GAZE} statues.` },
      { status: 400 });
  }
  const rows = [];
  for (const s of wanted) {
    if (!s || typeof s !== 'object') continue;
    const row = creatureStatueRow({ ...s, realm });
    if (!row) continue;
    // The caller is the petrifier — never the client's word.
    row.petrifier_user_id = auth.user.id;
    rows.push(row);
  }
  if (rows.length === 0) {
    return Response.json({ ok: false, error: 'No statues to record.' }, { status: 400 });
  }
  const { data, error } = await admin
    .from('medusa_statues')
    .insert(rows)
    .select(COLUMNS);
  if (error) {
    if (isSqlWaiting(error)) return sqlWaiting();
    throw error;
  }
  return Response.json({ ok: true, statues: data || [] });
});

export const DELETE = apiGuard(async function DELETE(req) {
  const admin = await getServiceClient();
  if (!admin) return sqlWaiting();
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return Response.json({ ok: false, error: 'Sign in to crumble a statue.' }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!id) {
    return Response.json({ ok: false, error: 'No statue named.' }, { status: 400 });
  }
  // Stamp, never delete: the crumble record is what keeps the
  // statue gone across sessions. The crumbled_at-is-null
  // guard makes the race safe — second direct hit sees zero
  // rows and is told the statue is already gone.
  const { data, error } = await admin
    .from('medusa_statues')
    .update({ crumbled_at: new Date().toISOString(), crumbled_by: auth.user.id })
    .eq('id', id)
    .not('creature_kind', 'is', null)
    .is('crumbled_at', null)
    .select('id, crumbled_at');
  if (error) {
    if (isSqlWaiting(error)) return sqlWaiting();
    throw error;
  }
  if (!data || data.length === 0) {
    return Response.json({ ok: false, error: 'That statue is already gone.' }, { status: 404 });
  }
  return Response.json({ ok: true, statueId: id, crumbledAt: data[0].crumbled_at });
});
