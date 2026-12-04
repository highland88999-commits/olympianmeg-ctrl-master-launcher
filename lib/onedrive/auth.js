// lib/onedrive/auth.js
// Pure helpers for the OneDrive OAuth flow (public client + PKCE — no
// client secret, mirroring lib/radio/spotify-auth.js). No browser, no
// network, no tokens — safe to unit-test headless.
//
// DASHBOARD STEP (Merlin): Azure Portal → App registrations → new app
// ("Olympus Music"), redirect URI
// https://olympusverse.com/api/onedrive/callback (and
// http://localhost:3000/api/onedrive/callback for local work),
// delegated permissions Files.ReadWrite + offline_access, and
// NEXT_PUBLIC_ONEDRIVE_CLIENT_ID in Vercel. Until that is done the
// status route answers unconfigured and the page says so.

export const ONEDRIVE_AUTHORITY = 'https://login.microsoftonline.com/common';
export const ONEDRIVE_GRAPH_BASE = 'https://graph.microsoft.com/v1.0';

export const ONEDRIVE_SCOPES = ['Files.ReadWrite', 'offline_access'];
export const ONEDRIVE_SCOPE_STRING = ONEDRIVE_SCOPES.join(' ');

export const ONEDRIVE_FOLDER_NAME = 'Olympus Music';

// The redirect URI for the OAuth round trip, derived from the page
// origin. Registered redirect URIs (Merlin must add both in Azure):
//   https://olympusverse.com/api/onedrive/callback
//   http://localhost:3000/api/onedrive/callback
export function redirectUriFor(origin) {
  const clean = String(origin || '').replace(/\/+$/, '');
  return `${clean}/api/onedrive/callback`;
}

export function buildAuthorizeUrl({ clientId, redirectUri, state, challenge }) {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: ONEDRIVE_SCOPE_STRING,
    state,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });
  return `${ONEDRIVE_AUTHORITY}/oauth2/v2.0/authorize?${params.toString()}`;
}

// Form body for the server-side code exchange (grant_type=
// authorization_code). Built here so tests can pin the exact fields;
// the fetch itself lives in app/api/onedrive/_server.js (server only).
export function buildExchangeBody({ code, verifier, redirectUri, clientId }) {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: verifier,
  });
  return params.toString();
}

export function buildRefreshBody({ refreshToken, clientId }) {
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
    scope: ONEDRIVE_SCOPE_STRING,
  });
  return params.toString();
}

// Expiry with a safety buffer: treat the token as expired this many ms
// before Microsoft's expires_in elapses, so a call never starts on a
// token that dies mid-request.
export const EXPIRY_SKEW_MS = 60 * 1000;

export function isExpired(expiresAtIso, nowMs = Date.now()) {
  if (!expiresAtIso) return true;
  const at = Date.parse(expiresAtIso);
  if (!Number.isFinite(at)) return true;
  return at - EXPIRY_SKEW_MS <= nowMs;
}
