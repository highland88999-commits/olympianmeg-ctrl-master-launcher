// app/api/combat/medusa-gaze/route.js
// Medusa GAZE account limit (Merlin, Dec 28 2026): 10 uses per
// rolling 10 minutes, PER ACCOUNT — every device shares one
// window. Firing is a use, hit or miss; each use frees its slot
// 10 minutes after it was spent.
//
//   POST -> spend one use. 200 { ok:true, remaining, retryInMs,
//           used, limit, windowMs, source:'account' } or, at the
//           cap, 429 { ok:false, remaining:0, retryInMs, ... } —
//           nothing is spent on a refusal.
//   GET  -> peek, spends nothing: 200 { ok:true, remaining,
//           retryInMs, used, limit, windowMs, source:'account' }.
//
// Auth: Supabase bearer token, verified server-side
// (getUserFromRequest — the user id comes from the token, never
// from the request body). The spend itself is the atomic
// spend_medusa_gaze() RPC (per-account advisory lock + count +
// insert in one transaction, service-role only) from
// supabase/medusa-gaze-uses.sql. Until that SQL runs, every call
// answers 503 { code:'gaze_sql_waiting' } honestly and the client
// falls back to its device-local window, labelled as such.
// Signed-out callers get 401 and likewise use the device window.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/economy/supabase';
import { getUserFromRequest } from '@/lib/economy/auth';
import { GAZE_MAX_USES, GAZE_WINDOW_MS } from '@/lib/combat/medusa-gaze';

function isMissingGazeSql(error) {
  if (!error) return false;
  const msg = String(error.message || '');
  return error.code === '42P01' || error.code === '42883'
    || error.code === 'PGRST202' || error.code === 'PGRST205'
    || (/medusa_gaze_uses|spend_medusa_gaze/.test(msg)
      && /does not exist|not find|schema cache/i.test(msg));
}

function sqlWaiting() {
  return Response.json({
    ok: false,
    code: 'gaze_sql_waiting',
    error: 'The account gaze limit is not live yet — '
      + 'supabase/medusa-gaze-uses.sql is staged, not run. '
      + 'The device-local limit applies meanwhile.',
    fallback: 'device',
  }, { status: 503 });
}

async function authed(req) {
  const admin = await getServiceClient();
  if (!admin) return { response: sqlWaiting() };
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return {
      response: Response.json({
        ok: false,
        error: auth.status === 403
          ? 'This account is banned.'
          : 'Sign in for the account gaze limit.',
        fallback: 'device',
      }, { status: auth.status || 401 }),
    };
  }
  return { admin, user: auth.user };
}

function verdict(row) {
  const remaining = Math.max(0, Math.min(GAZE_MAX_USES, Number(row.remaining) || 0));
  return {
    used: Math.max(0, Number(row.used) || 0),
    remaining,
    retryInMs: Math.max(0, Number(row.retry_in_ms) || 0),
    limit: GAZE_MAX_USES,
    windowMs: GAZE_WINDOW_MS,
    source: 'account',
  };
}

export const POST = apiGuard(async function POST(req) {
  const { admin, user, response } = await authed(req);
  if (response) return response;

  const { data, error } = await admin.rpc('spend_medusa_gaze', {
    p_user_id: user.id,
  });
  if (error) {
    if (isMissingGazeSql(error)) return sqlWaiting();
    throw error;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row.ok !== 'boolean') {
    return sqlWaiting();
  }
  if (!row.ok) {
    return Response.json(
      { ok: false, error: 'Medusa’s gaze is spent — 10 uses per 10 minutes.', ...verdict(row) },
      { status: 429 },
    );
  }
  return Response.json({ ok: true, ...verdict(row) });
});

export const GET = apiGuard(async function GET(req) {
  const { admin, user, response } = await authed(req);
  if (response) return response;

  const since = new Date(Date.now() - GAZE_WINDOW_MS).toISOString();
  const { data, error } = await admin
    .from('medusa_gaze_uses')
    .select('used_at')
    .eq('user_id', user.id)
    .gt('used_at', since)
    .lte('used_at', new Date().toISOString())
    .order('used_at', { ascending: true })
    .limit(GAZE_MAX_USES);
  if (error) {
    if (isMissingGazeSql(error)) return sqlWaiting();
    throw error;
  }
  const rows = data || [];
  const used = rows.length;
  const remaining = Math.max(0, GAZE_MAX_USES - used);
  const retryInMs = remaining > 0 || !rows.length
    ? 0
    : Math.max(0, Date.parse(rows[0].used_at) + GAZE_WINDOW_MS - Date.now());
  return Response.json({
    ok: true,
    used,
    remaining,
    retryInMs,
    limit: GAZE_MAX_USES,
    windowMs: GAZE_WINDOW_MS,
    source: 'account',
  });
});
