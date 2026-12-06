// app/api/afterlife/soul-arrivals/route.js
// POST /api/afterlife/soul-arrivals { kind, name, origin, died_at }
//   -> { ok, arrived, wasDuplicate } | setupRequired
// GET  /api/afterlife/soul-arrivals -> { ok, count, souls } | setupRequired
//   The shared field, read back: the Land of the Dead page renders
//   these souls as figures in the world (Dec 5, 2026). Public read —
//   the table carries a public-read policy (every arrival stands in
//   the shared field for everyone), so GET takes no auth; it only
//   SELECTs the arrival columns, newest first, capped at 200.
//
// The server-side soul ledger (public.soul_arrivals,
// supabase/land-of-the-dead-souls.sql, RAN Dec 3 ~04:52): one row
// per death the wired kill paths report, so the Land of the Dead
// field is shared across devices instead of per-device. This is
// the route the souls.sql header promised ("a future API route
// inserts here with the service-role key") — built here, Dec 5,
// for the Medusa petrification path.
//
// The petrify path reports here (Merlin, Dec 4 ~23:56 — "Their
// soul copy still goes to the land of the dead"): the petrifier's
// device reports after the statues POST succeeds, and the victim's
// device reports as a fallback when it wakes — BOTH send the SAME
// canonical record built from the statue row (kind + name +
// origin + the statue's created_at as died_at), so a death lands
// ONCE. Dedupe is check-then-insert on that exact tuple; a retry
// of the same record answers wasDuplicate.
//
// No balance soul is minted here (no such decision exists): this
// table is the ARRIVAL record only. The balance ledger
// (supabase/souls.sql, app/api/afterlife/souls) is a different
// table and is not touched.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/economy/supabase';
import { getUserFromRequest } from '@/lib/economy/auth';

function isMissingTable(error) {
  if (!error) return false;
  return error.code === '42P01' || /relation .* does not exist/i.test(String(error.message || ''));
}

function cleanStr(raw, max) {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, max);
}

export const GET = apiGuard(async function GET() {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The soul ledger is not connected yet.');
  const { data, error } = await admin
    .from('soul_arrivals')
    .select('kind, name, origin, died_at, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) {
    if (isMissingTable(error)) {
      return Response.json({ ok: false, reason: 'souls_setup_required', error: 'The soul ledger is not live yet.' }, { status: 503 });
    }
    throw error;
  }
  const souls = data || [];
  return Response.json({ ok: true, count: souls.length, souls });
});

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The soul ledger is not connected yet.');
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return Response.json({ ok: false, error: 'Sign in to send a soul to the Land of the Dead.' }, { status: 401 });
  }
  let body = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const kind = cleanStr(body.kind, 40);
  const name = cleanStr(body.name, 80);
  const origin = cleanStr(body.origin, 80);
  const diedAt = cleanStr(body.died_at, 40);
  if (!kind || !name || !origin || !diedAt || Number.isNaN(Date.parse(diedAt))) {
    return Response.json({ ok: false, error: 'A soul arrival needs kind, name, origin and died_at.' }, { status: 400 });
  }
  const row = {
    kind,
    name,
    origin,
    died_at: new Date(diedAt).toISOString(),
    arrived_by: auth.user.id,
  };
  // One soul per death: the same canonical record from either
  // device answers wasDuplicate instead of landing twice.
  const { data: existing, error: findError } = await admin
    .from('soul_arrivals')
    .select('id')
    .eq('kind', row.kind)
    .eq('name', row.name)
    .eq('origin', row.origin)
    .eq('died_at', row.died_at)
    .maybeSingle();
  if (findError) {
    if (isMissingTable(findError)) {
      return Response.json({ ok: false, reason: 'souls_setup_required', error: 'The soul ledger is not live yet.' }, { status: 503 });
    }
    throw findError;
  }
  if (existing) {
    return Response.json({ ok: true, arrived: false, wasDuplicate: true });
  }
  const { error: insertError } = await admin.from('soul_arrivals').insert(row);
  if (insertError) {
    if (isMissingTable(insertError)) {
      return Response.json({ ok: false, reason: 'souls_setup_required', error: 'The soul ledger is not live yet.' }, { status: 503 });
    }
    throw insertError;
  }
  return Response.json({ ok: true, arrived: true, wasDuplicate: false });
});
