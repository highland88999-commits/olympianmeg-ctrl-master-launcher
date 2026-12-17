// POST /api/trampoline/complete { peak, stars, bounces, seconds, victory, run_id }
// Server-side run credit (Merlin Dec 16: crediting should happen, no
// coming-soon). Amount computed HERE from the flagged derived rate —
// client never sends gold. Score recomputed from run numbers,
// plausibility-gated, gold_apply idempotency per run_id, daily cap.
// Wallet lock: credits only the signed-in caller's own balance.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { creditGold, EconomyUnavailableError, CapReachedError } from '@/lib/economy/ledger';
import {
  trampolineGoldFor,
  trampolineScore,
  trampolineRunPlausible,
  TRAMPOLINE_REWARD_FLAGGED,
} from '@/lib/trampoline/reward';
import { apiGuard } from '@/lib/api-guard';

export const POST = apiGuard(async function POST(req) {
  let body;
  try { body = await req.json(); } catch {
    return NextResponse.json({ ok: false, reason: 'invalid' }, { status: 400 });
  }
  const peak = Number(body?.peak);
  const stars = Number(body?.stars);
  const bounces = Number(body?.bounces);
  const seconds = Number(body?.seconds);
  const victory = body?.victory === true;
  const runId = typeof body?.run_id === 'string' ? body.run_id.trim().slice(0, 80) : '';
  if (!runId || !trampolineRunPlausible({ peak, stars, bounces, seconds, victory })) {
    return NextResponse.json({ ok: false, reason: 'implausible_run' }, { status: 422 });
  }
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const gold = trampolineGoldFor({ peak, stars });
  const score = trampolineScore({ peak, stars });
  if (gold <= 0) {
    return NextResponse.json({ ok: true, credited: 0, score, flaggedRate: true });
  }
  try {
    const res = await creditGold({
      userId: auth.user.id,
      amountGold: gold,
      reason: victory ? 'trampoline:sky-gate' : 'trampoline:run',
      idemKey: `trampoline:${auth.user.id}:${runId}`,
      meta: { peak: Math.floor(peak), stars, bounces, seconds: Math.floor(seconds), victory, score, flagged_rate: true },
      capGroup: 'trampoline',
      capLimit: TRAMPOLINE_REWARD_FLAGGED.capPerDay,
    });
    return NextResponse.json({
      ok: true,
      credited: res.wasDuplicate ? 0 : gold,
      alreadyCredited: !!res.wasDuplicate,
      balanceAfter: res.balanceAfter,
      score,
      flaggedRate: true,
    });
  } catch (err) {
    if (err instanceof CapReachedError) {
      return NextResponse.json({ ok: false, reason: 'daily_cap', cap: TRAMPOLINE_REWARD_FLAGGED.capPerDay }, { status: 429 });
    }
    if (err instanceof EconomyUnavailableError) {
      return NextResponse.json({ ok: false, reason: 'gold_unavailable' }, { status: 503 });
    }
    return NextResponse.json({ ok: false, reason: 'credit_failed' }, { status: err.status || 502 });
  }
});
