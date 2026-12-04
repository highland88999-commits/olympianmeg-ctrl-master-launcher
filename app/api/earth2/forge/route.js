// app/api/earth2/forge/route.js
// POST /api/earth2/forge — claim the gold the forge has poured since
// the last claim. The server recomputes the accrual from the owner's
// last forge row in earth2_ledger (lib/earth2/forge.js does the math)
// and credits it through the gold ledger under the economy's
// engagement cap group, so forged gold shares the $1/day ceiling
// with every other engagement source — the credit reason starts with
// 'engagement:' so the ledger's cap sum counts it.
//
// A claim pays only what the day still has room for: min(accrued,
// remaining headroom). Claiming the full accrued amount blindly was
// rejected by the cap check whenever ANY engagement gold had already
// been credited that UTC day (the heartbeat pays 1 gold a minute),
// so the forge showed "1000 gold ready" and the tap credited
// nothing at all. A partial claim credits what fits and reports
// the trim (cappedPartial / forfeited); the panel shows the
// claimable amount before the user taps, so it is never a surprise.
//
// The very first claim pours nothing — it lights the forge (a
// zero-amount ledger row starts the accrual clock).
//
// Open to every signed-in account (Merlin, 2026-10-31: Earth 2
// unlocked for all users). The session is verified through
// lib/earth2/access.js verifyEarth2AccessSession — the one
// definition of Earth 2 access. Each account accrues only its own
// forge, under the engagement cap, so opening the gate hands
// nobody else's gold to anyone.

import { NextResponse } from 'next/server';
import { verifyEarth2AccessSession } from '@/lib/earth2/access';
import { getServiceClient } from '@/lib/economy/supabase';
import { creditGold, CapReachedError } from '@/lib/economy/ledger';
import { forgeAccrued, forgeClaimPlan, FORGE_DAILY_CAP_GOLD } from '@/lib/earth2/forge';
import { engagementHeadroomToday } from '@/lib/economy/engagement-cap';

export const dynamic = 'force-dynamic';

async function requireEarth2Access(req) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { user } = await verifyEarth2AccessSession(token).catch(() => ({ user: null }));
  return user;
}

function notFound() {
  return NextResponse.json({ error: 'Not found.' }, { status: 404 });
}

function isMissingTable(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return code === '42P01' || code === 'PGRST205' || /does not exist|schema cache/i.test(msg);
}

export async function POST(req) {
  const user = await requireEarth2Access(req);
  if (!user) return notFound();
  try {
    const db = await getServiceClient();
    if (!db) return NextResponse.json({ ok: false, setupRequired: true });

    const last = await db
      .from('earth2_ledger')
      .select('id, created_at')
      .eq('user_id', user.id)
      .eq('kind', 'forge')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last.error) {
      if (isMissingTable(last.error)) {
        return NextResponse.json({ ok: false, setupRequired: true });
      }
      return NextResponse.json({ ok: false, error: 'Could not read the forge.' }, { status: 502 });
    }

    const lastClaim = last.data ? Date.parse(last.data.created_at) : null;
    const accrued = forgeAccrued(lastClaim, Date.now());

    if (accrued <= 0) {
      if (!last.data) {
        // First touch: light the forge. The zero row is the clock start.
        const ins = await db.from('earth2_ledger').insert({
          user_id: user.id,
          kind: 'forge',
          parcel_id: null,
          amount_gold: 0,
          counterparty: 'gold-forge',
        });
        if (ins.error && isMissingTable(ins.error)) {
          return NextResponse.json({ ok: false, setupRequired: true });
        }
        return NextResponse.json({
          ok: true,
          claimed: 0,
          lit: true,
          forge: { accrued: 0, claimable: 0, headroom: FORGE_DAILY_CAP_GOLD, lastClaim: Date.now() },
        });
      }
      return NextResponse.json({
        ok: true,
        claimed: 0,
        forge: { accrued: 0, claimable: 0, headroom: 0, lastClaim },
      });
    }

    // How much of the day's engagement ceiling is still unspent.
    const headroom = await engagementHeadroomToday(user.id, db, FORGE_DAILY_CAP_GOLD);
    const plan = forgeClaimPlan({ accrued, headroom });

    if (plan.claim <= 0) {
      // The day's ceiling is already spent — nothing left to pay.
      // A 200, not a 429: the panel shows the claimable amount
      // upfront, so this is a state, not an error.
      return NextResponse.json({
        ok: true,
        claimed: 0,
        capped: true,
        cappedPartial: false,
        forfeited: plan.forfeited,
        forge: { accrued, claimable: 0, headroom: 0, lastClaim },
      });
    }

    let credit;
    try {
      credit = await creditGold(
        {
          userId: user.id,
          amountGold: plan.claim,
          // The 'engagement:' prefix is what makes this credit count
          // toward the day's ceiling in the ledger's cap sum.
          reason: 'engagement:earth2-forge',
          idemKey: `earth2-forge:${user.id}:${lastClaim}`,
          capGroup: 'engagement',
          capLimit: FORGE_DAILY_CAP_GOLD,
          meta: { source: 'gold-forge' },
        },
        db
      );
    } catch (e) {
      if (e instanceof CapReachedError) {
        // A heartbeat landed between the headroom read and the
        // credit and spent the last of the day. Retryable: the next
        // claim recomputes headroom.
        return NextResponse.json(
          {
            ok: false,
            capped: true,
            error: 'The forge has poured all it can today — the daily cap is reached.',
          },
          { status: 429 }
        );
      }
      throw e;
    }

    if (!credit.wasDuplicate) {
      // The ledger row records what was ACTUALLY credited, never
      // the accrued amount — a partial claim must not read as a
      // full one in the RECENT LEDGER.
      await db.from('earth2_ledger').insert({
        user_id: user.id,
        kind: 'forge',
        parcel_id: null,
        amount_gold: plan.claim,
        counterparty: 'gold-forge',
      });
    }

    return NextResponse.json({
      ok: true,
      claimed: plan.claim,
      accrued: plan.accrued,
      cappedPartial: plan.cappedPartial,
      forfeited: plan.forfeited,
      gold: credit.balanceAfter,
      forge: { accrued: 0, claimable: 0, headroom: 0, lastClaim: Date.now() },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Something went wrong.' }, { status: 500 });
  }
}
