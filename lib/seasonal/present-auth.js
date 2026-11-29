// lib/seasonal/present-auth.js
//
// Pure helpers for the Christmas present calls (Merlin, Nov 28, 2026).
//
// ROOT CAUSE of the Nov 28 pill bug: the present component posted its
// claim (and fetched its claimed list) with NO Authorization header,
// while both seasonal routes authenticate through getUserFromRequest
// (lib/economy/auth.js), which reads ONLY `Authorization: Bearer
// <supabase access_token>`. No token -> 401 for EVERY user, signed in
// or not -> the gold pill "Sign in to collect your present" fired on
// every tap. The hub itself (app/page.jsx getAccessToken), the
// PumpkinHarvest calls, the Earth 2 shard collect and the hub
// baseball submit all send the Bearer token from
// supabase.auth.getSession() — the presents were the one caller that
// did not. These helpers are the fix's pure core: build the header
// from the same session signal the rest of the hub uses, and never
// surface the economy route's "Sign in to use gold." wording for a
// present (that string is about gold, not presents).

// Authorization header for a Supabase session, or {} when signed out.
// The caller must NOT call the server when this is empty — a signed-out
// user gets the sign-in toast without a round trip, and a signed-in
// user never sees a signed-out state while the session is settling
// (getSession resolves the stored session before any decision is made).
export function presentAuthHeaders(session) {
  const token = session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Message for a 401 that arrived AFTER a token was sent: the session
// was rejected server-side (expired/revoked). The server's own text is
// used when it is a real present-facing message; the gold wording is
// never shown for a present.
export function presentDeniedMessage(serverError) {
  if (typeof serverError === 'string' && serverError && serverError !== 'Sign in to use gold.') {
    return serverError;
  }
  return 'Your session has expired. Please sign in again.';
}

// The sign-in toast for a user with no session at all.
export function presentSignInMessage() {
  return 'Sign in to collect your present';
}
