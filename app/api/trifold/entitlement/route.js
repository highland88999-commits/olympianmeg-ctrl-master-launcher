// GET /api/trifold/entitlement
// Server-verified entitlement for the signed-in Olympus account.
// Signed out -> { ok, signedIn:false, entitled:false } (preview applies).
// Signed in  -> entitled when the webhook-written subscription row for
// the account email is trialing (unexpired) or active. Also reports
// whether the wallet balance covers the first month ($5.99).
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/trifold/server';
import { entitlementForUser } from '@/lib/trifold/entitlement';

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The newsletter service is not connected yet.');
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return Response.json({ ok: true, signedIn: false, entitled: false });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return Response.json({ ok: true, signedIn: false, entitled: false });
  const ent = await entitlementForUser(admin, data.user);
  return Response.json({ ok: true, signedIn: true, email: data.user.email, ...ent });
});
