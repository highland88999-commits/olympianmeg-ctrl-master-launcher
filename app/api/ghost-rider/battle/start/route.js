// app/api/ghost-rider/battle/start/route.js
// Start a Rider battle: the server issues a signed battle session —
// a one-time victory receipt, bound to you, expiring in an hour.
// The battle itself still plays in your browser, but the rolls come
// from the seed in this session, and the claim replays your moves
// against it. No session, no proven win, no chain.
// No table: the session is a signed token, self-contained.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/economy/supabase';
import { getUserFromRequest } from '@/lib/economy/auth';
import { issueBattleSession } from '@/lib/ghost-rider/receipt-server';

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The Ghost Rider service is not connected yet.');
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return Response.json({ ok: false, error: 'Sign in to fight the Rider.' }, { status: 401 });
  }
  const issued = issueBattleSession(auth.user.id);
  if (!issued) throw new Error('The Ghost Rider service is not connected yet.');
  return Response.json({
    ok: true,
    session: issued.token,
    seed: issued.seed,
    battleId: issued.battleId,
    expiresAt: issued.expiresAt,
  });
});
