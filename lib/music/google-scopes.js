// lib/music/google-scopes.js
// /music — the Google scopes the shared sign-in requests (Dec 4, 2026).
//
// The Supabase dashboard has NO scopes field for the Google provider
// (verified in the dashboard Dec 4), so the scopes live here and are
// passed in code by connectGoogle() in app/music/page.jsx. One sign-in,
// one provider_token, carrying both: drive.file for Drive, youtube.readonly
// for the YouTube Music library pull. Both scopes are listed on the
// Google Cloud OAuth consent screen (done Dec 4) and the YouTube Data
// API v3 is enabled. A user who signed in with Google before the scopes
// were requested must sign in with Google again for the new token to
// carry them.
import { YOUTUBE_SCOPE } from './youtube.js';
import { DRIVE_SCOPE } from './drive.js';

export const GOOGLE_SCOPES = `${YOUTUBE_SCOPE} ${DRIVE_SCOPE}`;
