// POST /api/land-of-the-dead/bank { copyKey, acquired } — bank the
// souls acquired in one Land of the Dead copy into the server soul
// balance (supabase/souls.sql ran Dec 15; lib/economy/souls.js).
//
// The client sends its device-local acquired total for the copy; the
// server is the truth about what is already banked: it reads this
// user's soul_ledger rows for reason 'lotd:bank' in this copy and
// takes the max meta.total as already-banked, then credits only the
// delta via creditSoul with idempotency key
// lotd-bank:<user>:<copy>:<acquired> — so a retry, a double-tap, or
// a second device can never double-credit. Sanity caps: acquired
// over 100000 or a single-call delta over 1000 is refused 422
// (nothing credited) rather than trusted.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { creditSoul, SoulUnavailableError } from '@/lib/economy/souls';

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await getServiceClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, reason: 'souls_setup_required', setupRequired: true },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => ({}));
  const copyKey = typeof body.copyKey === 'string' ? body.copyKey.trim().slice(0, 80) : '';
  const acquired = body.acquired;
  if (!copyKey || !Number.isInteger(acquired) || acquired < 0) {
    return NextResponse.json({ ok: false, error: 'Send copyKey and your acquired total.' }, { status: 400 });
  }
  if (acquired > 100000) {
    return NextResponse.json({ ok: false, error: 'Acquired total is beyond the sanity cap.' }, { status: 422 });
  }

  // Already banked for this copy = max meta.total across this user's
  // lotd:bank ledger rows in the copy.
  const { data: rows, error: readErr } = await admin
    .from('soul_ledger')
    .select('meta')
    .eq('user_id', auth.user.id)
    .eq('reason', 'lotd:bank')
    .eq('meta->>copy', copyKey);
  if (readErr) {
    return NextResponse.json({ ok: false, error: 'Could not read your soul ledger.' }, { status: 502 });
  }
  let alreadyBanked = 0;
  for (const row of rows || []) {
    const total = row && row.meta ? Number(row.meta.total) : NaN;
    if (Number.isFinite(total) && total > alreadyBanked) alreadyBanked = Math.floor(total);
  }
  const delta = acquired - alreadyBanked;
  if (delta <= 0) {
    return NextResponse.json({ ok: true, banked: 0, alreadyBanked, total: acquired });
  }
  if (delta > 1000) {
    return NextResponse.json(
      { ok: false, error: 'Too many souls for one banking call.', alreadyBanked },
      { status: 422 },
    );
  }

  try {
    const res = await creditSoul({
      userId: auth.user.id,
      amount: delta,
      reason: 'lotd:bank',
      idemKey: `lotd-bank:${auth.user.id}:${copyKey}:${acquired}`,
      meta: { copy: copyKey, total: acquired },
    }, admin);
    return NextResponse.json({
      ok: true,
      banked: res.wasDuplicate ? 0 : delta,
      alreadyBanked,
      total: acquired,
      souls: res.balanceAfter,
      wasDuplicate: res.wasDuplicate,
    });
  } catch (err) {
    if (err instanceof SoulUnavailableError) {
      return NextResponse.json(
        { ok: false, reason: 'souls_setup_required', setupRequired: true },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { ok: false, error: 'Could not bank your souls.' },
      { status: err && err.status ? err.status : 502 },
    );
  }
}));
