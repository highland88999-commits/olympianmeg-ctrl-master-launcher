// app/api/onedrive/status/route.js
// GET /api/onedrive/status -> { connected } (+ unconfigured when the
// Azure app is not set up yet). The browser never sees a token here.

export const dynamic = 'force-dynamic';

import {
  getAdminClient,
  getOneDriveClientId,
  getUserFromRequest,
  jsonError,
} from '../_server';

export async function GET(req) {
  if (!getOneDriveClientId()) {
    return Response.json({ connected: false, unconfigured: true });
  }

  const { user, error, status } = await getUserFromRequest(req);
  if (error) return jsonError(error, status);

  let admin;
  try {
    admin = getAdminClient();
  } catch {
    return jsonError('The service is not configured yet.', 503);
  }

  const { data: row } = await admin
    .from('onedrive_tokens')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  return Response.json({ connected: !!row });
}
