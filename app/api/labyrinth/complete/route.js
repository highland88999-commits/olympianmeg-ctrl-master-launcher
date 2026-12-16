// POST /api/labyrinth/complete { stage, moves, seconds, run_id }
// Server-side stage-clear credit (Merlin Dec 16: crediting should happen).
// Amount computed HERE from the flagged derived rate — client never sends
// gold. Maze regenerated server-side: claimed moves below the shortest
// winning route are rejected. gold_apply idempotency key per run_id makes
// retries/double-taps credit once; daily cap group bounds farming.
// Wallet lock: credits only the signed-in caller's own balance.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { creditGold, EconomyUnavailableError, CapReachedError } from '@/lib/economy/ledger';
import { createStage, minRouteMoves, STAGES } from '@/app/labyrinth/maze';
import {
  labyrinthGoldFor,
  labyrinthRunPlausible,
  LABYRINTH_REWARD_FLAGGED,
} from '@/lib/labyrinth/reward';
import { apiGuard } from '@/lib/api-guard';

export const POST = apiGuard(async function POST(req) {
  let body;
  try { body = await req.json(); } catch {
    return NextResponse.json({ ok: false, reason: 'invalid' }, { status: 400 });
  }
  const stage = Number(body?.stage);
  const moves = Number(body?.moves);
  const seconds = Number(body?.seconds);
  const runId = typeof body?.run_id === 'string' ? body.run_id.trim().slice(0, 80) : '';
  if (!Number.isInteger(stage) || stage < 0 || stage >= STAGES.length || !runId) {
    return NextResponse.json({ ok: false, reason: 'invalid' }, { status: 400 });
  }
  const minMoves = minRouteMoves(createStage(stage));
  if (!labyrinthRunPlausible({ moves, seconds, minMoves })) {
    return NextResponse.json({ ok: false, reason: 'implausible_run', minMoves }, { status: 422 });
  }
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const gold = labyrinthGoldFor({ stageIndex: stage, moves, seconds });
  try {
    const res = await creditGold({
      userId: auth.user.id,
      amountGold: gold,
      reason: `labyrinth:stage-${stage + 1}`,
      idemKey: `labyrinth:${auth.user.id}:${runId}`,
      meta: { stage: stage + 1, moves, seconds, min_moves: minMoves, flagged_rate: true },
      capGroup: 'labyrinth',
      capLimit: LABYRINTH_REWARD_FLAGGED.capPerDay,
    });
    return NextResponse.json({
      ok: true,
      credited: res.wasDuplicate ? 0 : gold,
      alreadyCredited: !!res.wasDuplicate,
      balanceAfter: res.balanceAfter,
      flaggedRate: true,
    });
  } catch (err) {
    if (err instanceof CapReachedError) {
      return NextResponse.json({ ok: false, reason: 'daily_cap', cap: LABYRINTH_REWARD_FLAGGED.capPerDay }, { status: 429 });
    }
    if (err instanceof EconomyUnavailableError) {
      return NextResponse.json({ ok: false, reason: 'gold_unavailable' }, { status: 503 });
    }
    return NextResponse.json({ ok: false, reason: 'credit_failed' }, { status: err.status || 502 });
  }
});
