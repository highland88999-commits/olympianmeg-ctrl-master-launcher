// app/api/dropbox/_server.js
// Shared server-only helpers for the Dropbox OAuth routes.
// Not a route (underscore prefix). Uses the service-role key and talks
// to Dropbox's own token API — never import into client code.
//
// Tokens live in dropbox_tokens (one row per user); the browser never
// sees the refresh token. The browser gets a SHORT-LIVED access token
// from /api/dropbox/token (same pattern as /api/spotify/token) for
// direct uploads; playback and search go through server routes.

import { createClient } from '@supabase/supabase-js';
import {
  DROPBOX_TOKEN_URL,
  buildExchangeBody,
  buildRefreshBody,
  isExpired,
} from '@/lib/dropbox/auth';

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

export function getDropboxClientId() {
  // Public client id — safe in NEXT_PUBLIC_ (public clients have no secret).
  return process.env.NEXT_PUBLIC_DROPBOX_CLIENT_ID || '';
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

// POST to Dropbox's token endpoint. Throws a plain-English Error on failure.
async function tokenRequest(body) {
  let res;
  try {
    res = await fetch(DROPBOX_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  } catch {
    throw new Error("Couldn't reach Dropbox. Check your connection and try again.");
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    const code = data?.error;
    if (code === 'invalid_grant') {
      const err = new Error('That Dropbox sign-in expired or was revoked. Please connect again.');
      err.code = 'invalid_grant';
      throw err;
    }
    throw new Error(data?.error_description || 'Dropbox refused the request. Please try again.');
  }
  if (!data?.access_token) throw new Error('Dropbox returned an unexpected response. Please try again.');
  return data;
}

export function exchangeCodeForTokens({ code, verifier, redirectUri }) {
  const clientId = getDropboxClientId();
  if (!clientId) throw new Error('Dropbox sign-in is not configured yet.');
  return tokenRequest(buildExchangeBody({ code, verifier, redirectUri, clientId }));
}

export function refreshTokens(refreshToken) {
  const clientId = getDropboxClientId();
  if (!clientId) throw new Error('Dropbox sign-in is not configured yet.');
  return tokenRequest(buildRefreshBody({ refreshToken, clientId }));
}

// The caller's Dropbox access token + seconds until it expires,
// refreshing server-side when the stored one is past its safety skew.
// Throws invalid_grant (with .code) when the grant is gone — the route
// deletes the row then.
export async function getAccessToken(adminClient, user) {
  const { data: row, error: readError } = await adminClient
    .from('dropbox_tokens')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (readError || !row) {
    const e = new Error('Dropbox is not connected for this account.');
    e.status = 409;
    throw e;
  }

  if (!isExpired(row.expires_at)) {
    const expiresIn = Math.max(0, Math.floor((Date.parse(row.expires_at) - Date.now()) / 1000));
    return { accessToken: row.access_token, expiresIn };
  }

  try {
    const fresh = await refreshTokens(row.refresh_token);
    const expiresAt = new Date(Date.now() + (fresh.expires_in || 14400) * 1000).toISOString();
    const patch = {
      access_token: fresh.access_token,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    };
    if (fresh.refresh_token) patch.refresh_token = fresh.refresh_token;
    await adminClient.from('dropbox_tokens').update(patch).eq('user_id', user.id);
    return { accessToken: fresh.access_token, expiresIn: fresh.expires_in || 14400 };
  } catch (e) {
    if (e.code === 'invalid_grant') {
      await adminClient.from('dropbox_tokens').delete().eq('user_id', user.id);
      const err = new Error('That Dropbox sign-in expired or was revoked. Please connect again.');
      err.status = 409;
      throw err;
    }
    throw e;
  }
}
