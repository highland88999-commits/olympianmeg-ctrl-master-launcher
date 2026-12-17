// GET  /api/trampoline/leaderboard -> { ok, entries }
// POST /api/trampoline/leaderboard { username, peak, stars, bounces, seconds, victory }
// Global Trampoline board (Merlin Dec 16). Backed by
// public.trampoline_leaderboard (supabase/trampoline-leaderboard.sql,
// STAGED — not run, needs Merlin's green light). Until the table
// exists this answers 503 offline:true and the client shows its
// on-device board honestly labelled. Score is recomputed server-side.
import { createClient } from '@supabase/supabase-js';
import { apiGuard } from '@/lib/api-guard';
import {
  validateTrampolineScore,
  topTrampolineEntries,
  BOARD_LIMIT,
} from '@/lib/trampoline/leaderboard';

let admin = null;
function getAdminClient() {
  if (!admin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('Supabase is not configured.');
    admin = createClient(url, key);
  }
  return admin;
}
function tableMissing(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return code === '42P01' || code === 'PGRST205' || /relation .* does not exist/i.test(msg);
}
const offline = () => Response.json(
  { ok: false, offline: true, error: 'The global leaderboard is not connected yet.' },
  { status: 503 },
);

export const GET = apiGuard(async function GET(req) {
  const url = new URL(req.url);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || String(BOARD_LIMIT), 10) || BOARD_LIMIT));
  let client;
  try { client = getAdminClient(); } catch { return offline(); }
  const { data, error } = await client
    .from('trampoline_leaderboard')
    .select('username, score, peak, stars, created_at')
    .order('score', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) {
    if (tableMissing(error)) return offline();
    return Response.json({ ok: false, error: 'Could not load the leaderboard.' }, { status: 500 });
  }
  return Response.json({ ok: true, entries: topTrampolineEntries(data || [], limit) });
});

export const POST = apiGuard(async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }
  const v = validateTrampolineScore(body);
  if (!v.ok) return Response.json({ ok: false, error: v.error }, { status: 400 });
  let client;
  try { client = getAdminClient(); } catch { return offline(); }
  const { error } = await client.from('trampoline_leaderboard').insert(v.entry);
  if (error) {
    if (tableMissing(error)) return offline();
    return Response.json({ ok: false, error: 'Could not save the score.' }, { status: 500 });
  }
  return Response.json({ ok: true, entry: v.entry });
});
