// lib/muse-connector/oauth-consent.js — Supabase OAuth 2.1 server
// consent wiring (Merlin, Dec 21 2026: "Wire it").
//
// Supabase Auth is the OAuth provider; Olympus hosts the consent UI at
// /oauth/consent (the Authorization Path set in Authentication →
// OAuth Server, combined with the Site URL). Supabase redirects the
// signed-in user there with ?authorization_id=<id>; this page reads
// the request, shows who is asking, and approves or denies through
// the Auth REST endpoints below. Raw REST, not supabase.auth.oauth:
// the repo's supabase-js (2.43) predates those helpers.
//
// Pure URL/shape helpers only — the page does the fetching with the
// user's own session. No credential is ever placed, copied, or
// pasted: the OAuth access token Muse receives IS a Supabase
// session JWT, verified server-side by /api/muse-connector on every
// request, plus the registry row (Supabase is the gatekeeper).

export const OAUTH_CONSENT_PATH = '/oauth/consent';

/** Auth REST base for a Supabase project URL (no trailing slash). */
export function authBase(supabaseUrl) {
  return `${String(supabaseUrl || '').replace(/\/+$/, '')}/auth/v1`;
}

/** GET — details of a pending authorization (user JWT required). */
export function authorizationDetailsUrl(supabaseUrl, authorizationId) {
  return `${authBase(supabaseUrl)}/oauth/authorizations/${encodeURIComponent(authorizationId)}`;
}

/** POST { action: 'approve' | 'deny' } — the consent decision. */
export function authorizationConsentUrl(supabaseUrl, authorizationId) {
  return `${authorizationDetailsUrl(supabaseUrl, authorizationId)}/consent`;
}

/**
 * Normalize an authorization-details payload into what the consent
 * screen shows. Tolerates the shapes Supabase returns: client nested
 * or flat, scope singular space-separated, and the already-consented
 * short-circuit ({ redirect_url } with no client).
 */
export function describeAuthorization(details) {
  if (!details || typeof details !== 'object') return null;
  if (details.redirect_url && !details.client && !details.client_id) {
    return { alreadyConsented: true, redirectUrl: details.redirect_url };
  }
  const client = details.client || {};
  const scope = typeof details.scope === 'string'
    ? details.scope.split(/\s+/).filter(Boolean)
    : Array.isArray(details.scopes) ? details.scopes : [];
  return {
    alreadyConsented: false,
    clientName: client.name || details.client_name || 'An application',
    clientId: client.id || details.client_id || null,
    scopes: scope,
    userEmail: (details.user && details.user.email) || details.user_email || null,
  };
}

/** The redirect to follow after a consent decision, or null. */
export function consentRedirectUrl(payload) {
  if (!payload || typeof payload !== 'object') return null;
  return payload.redirect_url || payload.redirectUrl || null;
}
