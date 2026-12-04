// app/api/dropbox/token/route.js
// GET /api/dropbox/token
// Returns a fresh short-lived access token for the signed-in user's
// Dropbox account, refreshing server-side when needed. The refresh
// token is never sent to the browser — the client only ever holds the
// short-lived token, good for direct uploads to Dropbox's content API.
// Mirrors app/api/spotify/token/route.js.
//
// Response:
//   { connected: false }                                        — not connected
//   { connected: false, revoked: true }                         — revoked/expired grant
//   { connected: true, access_token, expires_in }               — ready to use

export const dynamic = 'force-dynamic';

import {
  getAdminClient,
  getDropboxClientId,
  getUserFromRequest,
  getAccessToken,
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

  try {
    const { accessToken, expiresIn } = await getAccessToken(admin, user);
    return Response.json({ connected: true, access_token: accessToken, expires_in: expiresIn });
  } catch (e) {
    if (e.code === 'invalid_grant' || e.status === 409) {
      return Response.json({ connected: false, revoked: true });
    }
    return jsonError(e.message || 'Could not reach Dropbox.', 500);
  }
}
