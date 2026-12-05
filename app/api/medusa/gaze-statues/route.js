// app/api/medusa/gaze-statues/route.js
// MEDUSA'S GAZE (Merlin, 2026-12-05): when the walker stands in
// Medusa's gaze, Medusa turns THEM to stone — their statue stands
// where they fell and they wake in the Lake of Fire. POST records
// that one fall.
//
// This is NOT the head path (app/api/medusa/statues/route.js) and
// must not be folded into it: the head route requires the caller
// to hold a head, enforces victims-per-use, and drops any
// self-record — all three would refuse a gaze fall outright (a
// gaze victim need never have earned the head, and the victim
// IS the caller). The gaze has a different authority: Medusa
// herself, not a head. So this route verifies only what the
// server can know — the caller is signed in, the victim IS the
// caller, the petrifier is Medusa (petrifier_user_id NULL — she
// is not a user; the uuid column is nullable — petrifier_name
// 'Medusa'), the realm is hades, the place is finite. The
// client's x/z are trusted the same way the head route trusts
// its client's cone positions. No head row is read, no use
// counter moves, no medusa_heads row is touched.
//
// Dedupe: one fall, one statue. A second POST inside 60 s of
// the caller's last gaze statue returns that row instead of
// standing a second statue on the same fall — the client guard
// (once per entry into the gaze) is the primary guard; this is
// the backstop against a retry storm. A real second fall inside
// 60 s is impossible on foot (the victim wakes in Hell and must
// walk all the way back to the lair). Requires supabase/medusa.sql
// (medusa_statues; no new table, no new column).
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/economy/supabase';
import { getUserFromRequest } from '@/lib/economy/auth';
import { sanitizeLabel } from '@/lib/presence';

function isMissingTable(error) {
  if (!error) return false;
  return error.code === '42P01' || /relation .* does not exist/i.test(String(error.message || ''));
}

const GAZE_DEDUPE_WINDOW_MS = 60 * 1000;

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The Medusa service is not connected yet.');
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return Response.json({ ok: false, error: 'Sign in to be turned to stone.' }, { status: 401 });
  }
  let body = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const x = Number(body.x);
  const z = Number(body.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    return Response.json({ ok: false, error: 'Where you fell is missing.' }, { status: 400 });
  }
  // One fall, one statue: a retry inside the window returns the
  // statue that already stands.
  const windowStart = new Date(Date.now() - GAZE_DEDUPE_WINDOW_MS).toISOString();
  const { data: recent } = await admin
    .from('medusa_statues')
    .select('id, victim_user_id, victim_name, victim_appearance, petrifier_user_id, petrifier_name, realm, x, y, z, created_at')
    .eq('victim_user_id', auth.user.id)
    .eq('petrifier_name', 'Medusa')
    .gte('created_at', windowStart)
    .order('created_at', { ascending: false })
    .limit(1);
  if (recent && recent.length > 0) {
    return Response.json({ ok: true, statues: recent, duplicate: true });
  }
  const { data, error } = await admin
    .from('medusa_statues')
    .insert([{
      victim_user_id: auth.user.id,
      victim_name: sanitizeLabel(typeof body.victim_name === 'string' ? body.victim_name : ''),
      victim_appearance: {},
      petrifier_user_id: null,
      petrifier_name: 'Medusa',
      realm: 'hades',
      x,
      y: 0,
      z,
    }])
    .select();
  if (error) {
    if (isMissingTable(error)) {
      return Response.json({ ok: false, error: 'The Medusa service is not live yet — the tables are staged, not run.' }, { status: 503 });
    }
    throw error;
  }
  return Response.json({ ok: true, statues: data || [], duplicate: false });
});
