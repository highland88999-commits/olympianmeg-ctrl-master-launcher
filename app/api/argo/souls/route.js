// POST /api/argo/souls { action: 'fall', nonce }
//   -> { ok, souls, owedToOlympus } | setupRequired
//
// Argo soul law (Merlin, Dec 24 2026): fall from the ship and you
// lose 10 souls from your wallet/backpack. No souls? You owe
// Olympus — the balance goes negative, funny and friendly, costing
// nothing real. The soul ledger itself never goes negative
// (soul_apply refuses), so the shortfall is recorded as Olympus
// debt in argo_soul_debts (supabase/argo-soul-debt.sql). Until that
// SQL runs, the route answers setupRequired and the device copy of
// the balance carries the debt honestly.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { debitSoul, getSoulBalance, SoulUnavailableError } from '@/lib/economy/souls';
import { FALL_SOUL_COST } from '@/lib/argo/world';

export const POST = apiGuard(async function POST(req) {
  let body;
  try { body = await req.json(); } catch {
    return NextResponse.json({ ok: false, reason: 'invalid_request' }, { status: 400 });
  }
  if (body?.action !== 'fall') {
    return NextResponse.json({ ok: false, reason: 'unknown_action' }, { status: 400 });
  }
  const nonce = typeof body?.nonce === 'string' ? body.nonce.trim().slice(0, 80) : '';
  if (!nonce) return NextResponse.json({ ok: false, reason: 'invalid_fall' }, { status: 400 });

  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const userId = auth.user.id;
  const admin = await getServiceClient();
  if (!admin) {
    return NextResponse.json({ ok: false, reason: 'souls_setup_required', setupRequired: true }, { status: 503 });
  }

  try {
    const { balance } = await getSoulBalance(userId, admin);
    const fromPack = Math.min(Math.max(balance, 0), FALL_SOUL_COST);
    const shortfall = FALL_SOUL_COST - fromPack;
    let soulsAfter = balance;
    if (fromPack > 0) {
      const res = await debitSoul({
        userId, amount: fromPack, reason: 'argo:fall',
        idemKey: `argo:fall:${userId}:${nonce}`,
        meta: { fall_cost: FALL_SOUL_COST, shortfall },
      }, admin);
      soulsAfter = res.balanceAfter;
    }
    let owedToOlympus = shortfall;
    if (shortfall > 0) {
      const { data, error } = await admin.rpc('argo_soul_debt_add', {
        p_user_id: userId, p_amount: shortfall,
        p_idempotency_key: `argo:debt:${userId}:${nonce}`,
      });
      if (error) {
        return NextResponse.json({
          ok: false, reason: 'debt_setup_required', setupRequired: true,
          souls: soulsAfter, owedToOlympus: shortfall,
        }, { status: 503 });
      }
      const row = Array.isArray(data) ? data[0] : data;
      owedToOlympus = row?.debt_after ?? shortfall;
    }
    return NextResponse.json({
      ok: true, souls: soulsAfter - owedToOlympus, owedToOlympus, lost: FALL_SOUL_COST,
    });
  } catch (err) {
    if (err instanceof SoulUnavailableError) {
      return NextResponse.json({ ok: false, reason: 'souls_setup_required', setupRequired: true }, { status: 503 });
    }
    throw err;
  }
});
