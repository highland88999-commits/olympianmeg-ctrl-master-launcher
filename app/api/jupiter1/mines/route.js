// app/api/jupiter1/mines/route.js — my Jupiter 1 helium mine claims (offline mining).
//   GET  /api/jupiter1/mines -> { ok, claims: [{ plotId, tier, crew, accrued, lastSeenMs }] }
//   POST /api/jupiter1/mines { claims: [...] } -> { ok, saved }
// Claims are the helium mines a user has staked, plus the last-seen
// timestamp each mine was known ticking at. The client saves them
// (throttled while open, plus on hide/unload) and fetches them on
// reopen, so a mine claimed on one device accrues on another —
// the credit itself runs in the client, on reopen, at 1/8th speed,
// never past the tier cap (lib/economy/offline-mining.js).
// Before the jupiter1-mine-claims SQL runs, both verbs answer 503
// with a plain-English message, and Jupiter 1 keeps offline mining
// from the device-local copy only — the game still loads, nothing
// breaks. Same shape as app/api/mars2/mines/route.js.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';

function tableMissingResponse() {
  return NextResponse.json(
    { ok: false, error: 'Helium mine claims are not set up yet. The host needs to add the database table first.' },
    { status: 503 },
  );
}

/** A claim the client may save: one helium mine, keyed by its plot. */
function validClaim(c) {
  if (!c || typeof c !== 'object') return false;
  if (typeof c.plotId !== 'string' || !/^helium-[a-z0-9-]+-[0-9]+$/.test(c.plotId)) return false;
  if (![1, 2, 3].includes(c.tier)) return false;
  if (!Number.isInteger(c.crew) || c.crew < 0) return false;
  if (!Number.isFinite(c.accrued) || c.accrued < 0) return false;
  if (!Number.isFinite(c.lastSeenMs)) return false;
  return true;
}

export const GET = noCache(apiGuard(async function GET(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Helium mine claims are not connected yet.' }, { status: 503 });

  try {
    const { data, error } = await admin
      .from('jupiter1_mine_claims')
      .select('plot_id, tier, crew, accrued, last_seen_ms')
      .eq('user_id', auth.user.id);
    if (error) throw error;
    return NextResponse.json({
      ok: true,
      claims: (data || []).map((r) => ({
        plotId: r.plot_id,
        tier: r.tier,
        crew: r.crew,
        accrued: r.accrued,
        lastSeenMs: Number(r.last_seen_ms),
      })),
    });
  } catch (e) {
    // Table missing (SQL not run yet): 503, plain words.
    if (e && e.code === '42P01') return tableMissingResponse();
    return NextResponse.json({ error: e.message || 'Could not load helium mine claims.' }, { status: 500 });
  }
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Helium mine claims are not connected yet.' }, { status: 503 });

  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Bad JSON.' }, { status: 400 });
  }
  const claims = Array.isArray(body.claims) ? body.claims : null;
  if (!claims) return NextResponse.json({ error: 'claims must be an array.' }, { status: 400 });
  // At most one mine per plot: 4 areas x 3 plots = 12 mines.
  if (claims.length > 12) return NextResponse.json({ error: 'Too many claims.' }, { status: 400 });
  if (!claims.every(validClaim)) return NextResponse.json({ error: 'Bad claim shape.' }, { status: 400 });

  try {
    const { data, error } = await admin.rpc('save_jupiter1_mine_claims', {
      p_user_id: auth.user.id,
      p_claims: claims,
    });
    if (error) throw error;
    return NextResponse.json({ ok: true, saved: data ?? claims.length });
  } catch (e) {
    // Table or function missing (SQL not run yet): 503, plain words.
    if (e && (e.code === '42P01' || e.code === '42883')) return tableMissingResponse();
    return NextResponse.json({ error: e.message || 'Could not save helium mine claims.' }, { status: 500 });
  }
}));
