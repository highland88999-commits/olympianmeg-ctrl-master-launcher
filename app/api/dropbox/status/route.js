// app/api/dropbox/status/route.js
// GET /api/dropbox/status -> { connected } (+ unconfigured when the
// Dropbox app is not set up yet). The browser never sees a token here.

export const dynamic = 'force-dynamic';

import {
  getAdminClient,
  getDropboxClientId,
  getUserFromRequest,
  jsonError,
} from '../_server';

export async function GET(req) {
  if (!getDropboxClientId()) {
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
    .from('dropbox_tokens')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  return Response.json({ connected: !!row });
}
