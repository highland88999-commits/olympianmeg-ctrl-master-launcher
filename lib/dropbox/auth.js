// lib/dropbox/auth.js
// Pure helpers for the Dropbox OAuth flow (public client + PKCE — no
// client secret, mirroring lib/radio/spotify-auth.js). No browser, no
// network, no tokens — safe to unit-test headless.
//
// DASHBOARD STEP (Merlin): Dropbox App Console → create a Scoped app,
// redirect URI https://olympusverse.com/api/dropbox/callback (and
// http://localhost:3000/api/dropbox/callback for local work), scopes
// files.content.write + files.content.read, and
// NEXT_PUBLIC_DROPBOX_CLIENT_ID in Vercel. Until that is done the
// status route answers unconfigured and the page says so.

export const DROPBOX_AUTHORIZE_BASE = 'https://www.dropbox.com/oauth2/authorize';
export const DROPBOX_TOKEN_URL = 'https://api.dropboxapi.com/oauth2/token';
export const DROPBOX_API_BASE = 'https://api.dropboxapi.com/2';
export const DROPBOX_CONTENT_BASE = 'https://content.dropboxapi.com/2';

export const DROPBOX_SCOPES = ['files.content.write', 'files.content.read', 'account_info.read'];
export const DROPBOX_SCOPE_STRING = DROPBOX_SCOPES.join(' ');

export const DROPBOX_FOLDER_NAME = 'Olympus Music';

// The redirect URI for the OAuth round trip, derived from the page
// origin. Registered redirect URIs (Merlin must add both in the
// Dropbox App Console):
//   https://olympusverse.com/api/dropbox/callback
//   http://localhost:3000/api/dropbox/callback
export function redirectUriFor(origin) {
  const clean = String(origin || '').replace(/\/+$/, '');
  return `${clean}/api/dropbox/callback`;
}

export function buildAuthorizeUrl({ clientId, redirectUri, state, challenge }) {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: DROPBOX_SCOPE_STRING,
    state,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    token_access_type: 'offline',
  });
  return `${DROPBOX_AUTHORIZE_BASE}?${params.toString()}`;
}

// Form body for the server-side code exchange (grant_type=
// authorization_code). Built here so tests can pin the exact fields;
// the fetch itself lives in app/api/dropbox/_server.js (server only).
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
  });
  return params.toString();
}

// Expiry with a safety buffer: treat the token as expired this many ms
// before Dropbox's expires_in elapses, so a call never starts on a
// token that dies mid-request.
export const EXPIRY_SKEW_MS = 60 * 1000;

export function isExpired(expiresAtIso, nowMs = Date.now()) {
  if (!expiresAtIso) return true;
  const at = Date.parse(expiresAtIso);
  if (!Number.isFinite(at)) return true;
  return at - EXPIRY_SKEW_MS <= nowMs;
}
