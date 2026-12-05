// lib/music/google-scopes.js
// /music — the Google scopes each sign-in requests (Dec 4, 2026).
//
// Google REFUSES youtube.readonly + drive.file in ONE request
// ("Error 400: invalid_request — scopes that cannot be requested
// together", found by Merlin's phone check Dec 4 ~23:11). So each part
// gets its OWN sign-in, requesting ONLY its own scope — and BOTH flows
// pass include_granted_scopes=true + prompt=consent (Google
// incremental authorization): whichever flow runs second, Google unions
// the previously granted scopes into the new token, so the session's
// single provider_token ends up carrying BOTH scopes while no single
// request ever contains both together.
//
// The Supabase dashboard has NO scopes field for the Google provider
// (verified in the dashboard Dec 4), so the scopes live here and are
// passed in code by connectYouTube() / connectDrive() in
// app/music/page.jsx. Both scopes are listed on the Google Cloud OAuth
// consent screen (done Dec 4) and the YouTube Data API v3 is enabled.
// A user who signed in with Google before the scopes were requested
// must sign in with Google again for the new token to carry them.
// Both taps must use the SAME Google account — the grants only union
// on one account.
import { YOUTUBE_SCOPE } from './youtube.js';
import { DRIVE_SCOPE } from './drive.js';

// One scope set per flow — never both in one request.
export const YOUTUBE_SCOPES = YOUTUBE_SCOPE;
export const DRIVE_SCOPES = DRIVE_SCOPE;

// Incremental authorization: keep whatever this account already
// granted, and show the consent screen so the new scope is actually
// offered. Passed as queryParams on EVERY Google flow below, so the
// second tap merges with the first instead of replacing it.
export const GOOGLE_INCREMENTAL_QUERY_PARAMS = Object.freeze({
  include_granted_scopes: 'true',
  prompt: 'consent',
});

// The exact options object passed to supabase.auth.signInWithOAuth
// for one part's flow. Pure (no supabase, no window) so the unit
// tests can pin it: one scope set per call, incremental params always
// present.
export function buildGoogleSignInOptions({ scopes, redirectTo }) {
  return {
    redirectTo,
    scopes,
    queryParams: { ...GOOGLE_INCREMENTAL_QUERY_PARAMS },
  };
}
