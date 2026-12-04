// app/api/onedrive/exchange/route.js
// POST /api/onedrive/exchange
// Completes the PKCE flow: the signed-in app user sends the authorization
// `code`, the PKCE `code_verifier`, and the `redirect_uri` they used.
// The server exchanges them with Microsoft (no client secret exists —
// public client + PKCE) and stores the tokens per-user in
// onedrive_tokens. The refresh token never leaves the server.
// Mirrors app/api/spotify/exchange/route.js.

export const dynamic = 'force-dynamic';

import {
  getAdminClient,
  getOneDriveClientId,
  getUserFromRequest,
  exchangeCodeForTokens,
  jsonError,
} from '../_server';

export async function POST(req) {
  if (!getOneDriveClientId()) {
    return jsonError('OneDrive sign-in is not configured yet.', 503);
  }

  const { user, error, status } = await getUserFromRequest(req);
  if (error) return jsonError(error, status);

  let body;
  try { body = await req.json(); } catch { body = {}; }
  const code = typeof body?.code === 'string' ? body.code : '';
  const verifier = typeof body?.code_verifier === 'string' ? body.code_verifier : '';
  const redirectUri = typeof body?.redirect_uri === 'string' ? body.redirect_uri : '';
  if (!code || !verifier || !redirectUri) {
    return jsonError('Missing code, verifier, or redirect URI.', 400);
  }
  // Shape check: a real Microsoft authorization code is a few hundred
  // characters, the PKCE verifier is 43–128 chars (RFC 7636), and the
  // redirect must be a plain http(s) URL. Anything else never reaches
  // Microsoft.
  if (code.length < 10 || code.length > 4096) {
    return jsonError('That authorization code does not look right.', 400);
  }
  if (verifier.length < 43 || verifier.length > 128) {
    return jsonError('That PKCE verifier does not look right.', 400);
  }
  if (!/^https?:\/\//.test(redirectUri)) {
    return jsonError('That redirect URI does not look right.', 400);
  }

  let admin;
  try {
    admin = getAdminClient();
  } catch {
    return jsonError('The service is not configured yet.', 503);
  }

  let tokens;
  try {
    tokens = await exchangeCodeForTokens({ code, verifier, redirectUri });
  } catch (e) {
    if (e.code === 'invalid_grant') {
      return jsonError('That OneDrive sign-in expired or was revoked. Please connect again.', 409);
    }
    return jsonError(e.message || 'Microsoft refused the request. Please try again.', 400);
  }

  const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString();
  const { error: upsertError } = await admin.from('onedrive_tokens').upsert(
    {
      user_id: user.id,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || '',
      expires_at: expiresAt,
      scope: tokens.scope || '',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (upsertError) {
    return jsonError('Could not save the OneDrive connection. Please try again.', 500);
  }
  return Response.json({ ok: true });
}
