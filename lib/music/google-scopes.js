// lib/music/google-scopes.js
// /music — the Google scopes each sign-in requests, and where each
// flow's token lives (Dec 5, 2026 — v2).
//
// Google REFUSES youtube.readonly + drive.file in ONE request
// ("Error 400: invalid_request — scopes that cannot be requested
// together", found by Merlin's phone check Dec 4 ~23:11). V1 tried to
// bridge the split with include_granted_scopes=true (Google incremental
// authorization): whichever flow ran second, Google would union the
// previously granted scope into the new token. Merlin's phone check
// Dec 5 ~20:00 PROVED that broken — the Drive-second request unions
// youtube.readonly in and Google refuses the pair together. The union
// DOES happen, and the union is exactly what Google blocks. So v2
// never asks for the union: NO include_granted_scopes anywhere, each
// request carries ONLY its own scope, and each flow's provider_token
// is captured at its own consent and stored in its own slot
// (sessionStorage) for its own consumer. Supabase keeps ONE
// provider_token per session — the most recent flow's — so without
// the per-scope store the second tap would silently lose the first
// token. The store is the fix; the dropped param is the other half.
//
// The Supabase dashboard has NO scopes field for the Google provider
// (verified in the dashboard Dec 4), so the scopes live here and are
// passed in code by connectYouTube() / connectDrive() in
// app/music/page.jsx. Both scopes are listed on the Google Cloud OAuth
// consent screen (done Dec 4) and the YouTube Data API v3 is enabled.
// A user who signed in with Google before the scopes were requested
// must sign in with Google again for the new token to carry them.
// The two taps NO LONGER need the same Google account: each token is
// used only against its own API.
//
// Storage is sessionStorage (tab-scoped, cleared when the tab closes)
// — the token lives in memory only, never in localStorage, matching
// the Drive rule. Every store function takes an optional `store`
// (a sessionStorage-like { getItem, setItem, removeItem }) so the
// unit tests can pass a fake; in the browser the default is
// window.sessionStorage.
import { YOUTUBE_SCOPE } from './youtube.js';
import { DRIVE_SCOPE } from './drive.js';

// One scope set per flow — never both in one request.
export const YOUTUBE_SCOPES = YOUTUBE_SCOPE;
export const DRIVE_SCOPES = DRIVE_SCOPE;

// The two Google flows, by the row that starts them.
export const YOUTUBE_FLOW = 'youtube';
export const DRIVE_FLOW = 'drive';

// One token slot per flow. The slot holds ONLY that flow's token:
// a YouTube token never reaches the Drive consumer and vice versa.
export const GOOGLE_TOKEN_KEYS = Object.freeze({
  youtube: 'music:google:youtube-token:v1',
  drive: 'music:google:drive-token:v1',
});

// Set just before a flow starts (connectYouTube / connectDrive), read
// back when the flow returns — it says which slot the session's
// provider_token belongs in. Consumed (removed) on read.
export const GOOGLE_PENDING_FLOW_KEY = 'music:google:pending-flow:v1';

// The sign-in query params. prompt=consent ONLY: the consent screen
// still shows and the user can pick the account. include_granted_scopes
// is deliberately ABSENT — it unions the previously granted scope into
// the request and Google refuses the pair together (proven Dec 5).
export const GOOGLE_SIGNIN_QUERY_PARAMS = Object.freeze({
  prompt: 'consent',
});

export function googleTokenKey(flow) {
  return GOOGLE_TOKEN_KEYS[flow] || null;
}

function defaultTokenStore() {
  try {
    return typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

// The stored token for one flow, or null when that flow has never
// connected (or its token was cleared). Never throws.
export function readGoogleToken(flow, store) {
  const key = googleTokenKey(flow);
  if (!key) return null;
  const storage = store || defaultTokenStore();
  if (!storage) return null;
  try {
    return storage.getItem(key) || null;
  } catch {
    return null;
  }
}

// File one flow's token in its own slot. Never throws. A token stored
// under 'youtube' is invisible to the Drive consumer and vice versa.
export function storeGoogleToken(flow, token, store) {
  const key = googleTokenKey(flow);
  if (!key || !token) return false;
  const storage = store || defaultTokenStore();
  if (!storage) return false;
  try {
    storage.setItem(key, token);
    return true;
  } catch {
    return false;
  }
}

// Drop one flow's stored token (stale, or filed from the wrong flow —
// see refreshConnections in app/music/page.jsx). Never throws.
export function clearGoogleToken(flow, store) {
  const key = googleTokenKey(flow);
  if (!key) return false;
  const storage = store || defaultTokenStore();
  if (!storage) return false;
  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

// Mark which flow is about to start. Called BEFORE signInWithOAuth.
export function markPendingGoogleFlow(flow, store) {
  if (!googleTokenKey(flow)) return false;
  const storage = store || defaultTokenStore();
  if (!storage) return false;
  try {
    storage.setItem(GOOGLE_PENDING_FLOW_KEY, flow);
    return true;
  } catch {
    return false;
  }
}

// Read + consume the pending-flow marker. Null when no Google flow is
// in flight (plain site sign-in, ordinary load).
export function takePendingGoogleFlow(store) {
  const storage = store || defaultTokenStore();
  if (!storage) return null;
  try {
    const flow = storage.getItem(GOOGLE_PENDING_FLOW_KEY) || null;
    if (flow) storage.removeItem(GOOGLE_PENDING_FLOW_KEY);
    return googleTokenKey(flow) ? flow : null;
  } catch {
    return null;
  }
}

// File the session's provider_token into the slot of the flow that
// just returned. Returns the flow filed, or null when nothing was
// filed (no flow pending, or the session carries no provider_token).
// A plain site sign-in has no pending marker, so its scopeless token
// is never filed into either slot.
export function captureGoogleProviderToken(session, store) {
  const flow = takePendingGoogleFlow(store);
  const token = session && session.provider_token;
  if (!flow || !token) return null;
  return storeGoogleToken(flow, token, store) ? flow : null;
}

// The exact options object passed to supabase.auth.signInWithOAuth
// for one part's flow. Pure (no supabase, no window) so the unit
// tests can pin it: one scope set per call, consent prompt, and NO
// include_granted_scopes — the union is what Google refuses.
export function buildGoogleSignInOptions({ scopes, redirectTo }) {
  return {
    redirectTo,
    scopes,
    queryParams: { ...GOOGLE_SIGNIN_QUERY_PARAMS },
  };
}
