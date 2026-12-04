// app/api/onedrive/_server.js
// Shared server-only helpers for the OneDrive OAuth routes.
// Not a route (underscore prefix). Uses the service-role key and talks
// to Microsoft's own token API — never import into client code.
//
// Tokens live in onedrive_tokens (one row per user); the browser never
// sees the refresh token. Uploads go through pre-authenticated upload
// sessions; playback through short-lived download URLs.

import { createClient } from '@supabase/supabase-js';
import {
  ONEDRIVE_AUTHORITY,
  buildExchangeBody,
  buildRefreshBody,
  isExpired,
} from '@/lib/onedrive/auth';

let admin = null;

export function getAdminClient() {
  if (!admin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error('Supabase is not configured (missing URL or service-role key).');
    }
    admin = createClient(url, key);
  }
  return admin;
}

export function getOneDriveClientId() {
  // Public client id — safe in NEXT_PUBLIC_ (public clients have no secret).
  return process.env.NEXT_PUBLIC_ONEDRIVE_CLIENT_ID || '';
}

export function jsonError(message, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}

// Verifies the caller's Supabase session. The client sends:
//   Authorization: Bearer <access_token>  (from supabase.auth.getSession())
export async function getUserFromRequest(req) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return { error: 'Sign in to use this feature.', status: 401 };

  let adminClient;
  try {
    adminClient = getAdminClient();
  } catch {
    return { error: 'The service is not configured yet.', status: 503 };
  }

  const { data: { user }, error } = await adminClient.auth.getUser(token);
  if (error || !user) return { error: 'Your session has expired. Please sign in again.', status: 401 };
  return { user };
}

// POST to Microsoft's token endpoint. Throws a plain-English Error on failure.
async function tokenRequest(body) {
  let res;
  try {
    res = await fetch(`${ONEDRIVE_AUTHORITY}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  } catch {
    throw new Error("Couldn't reach Microsoft. Check your connection and try again.");
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    const code = data?.error;
    if (code === 'invalid_grant') {
      const err = new Error('That OneDrive sign-in expired or was revoked. Please connect again.');
      err.code = 'invalid_grant';
      throw err;
    }
    throw new Error(data?.error_description || 'Microsoft refused the request. Please try again.');
  }
  if (!data?.access_token) throw new Error('Microsoft returned an unexpected response. Please try again.');
  return data;
}

export function exchangeCodeForTokens({ code, verifier, redirectUri }) {
  const clientId = getOneDriveClientId();
  if (!clientId) throw new Error('OneDrive sign-in is not configured yet.');
  return tokenRequest(buildExchangeBody({ code, verifier, redirectUri, clientId }));
}

export function refreshTokens(refreshToken) {
  const clientId = getOneDriveClientId();
  if (!clientId) throw new Error('OneDrive sign-in is not configured yet.');
  return tokenRequest(buildRefreshBody({ refreshToken, clientId }));
}

// The caller's OneDrive access token, refreshing server-side when the
// stored one is past its safety skew. Throws invalid_grant (with
// .code) when the grant is gone — the route deletes the row then.
export async function getAccessToken(adminClient, user) {
  const { data: row, error: readError } = await adminClient
    .from('onedrive_tokens')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (readError || !row) {
    const e = new Error('OneDrive is not connected for this account.');
    e.status = 409;
    throw e;
  }

  if (!isExpired(row.expires_at)) return row.access_token;

  try {
    const fresh = await refreshTokens(row.refresh_token);
    const expiresAt = new Date(Date.now() + (fresh.expires_in || 3600) * 1000).toISOString();
    const patch = {
      access_token: fresh.access_token,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    };
    if (fresh.refresh_token) patch.refresh_token = fresh.refresh_token;
    await adminClient.from('onedrive_tokens').update(patch).eq('user_id', user.id);
    return fresh.access_token;
  } catch (e) {
    if (e.code === 'invalid_grant') {
      await adminClient.from('onedrive_tokens').delete().eq('user_id', user.id);
      const err = new Error('That OneDrive sign-in expired or was revoked. Please connect again.');
      err.status = 409;
      throw err;
    }
    throw e;
  }
}
