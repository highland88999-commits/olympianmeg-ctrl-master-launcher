// app/api/spotify/callback-music/route.js
// OAuth landing pad for /music sign-ins. Spotify redirects the browser
// here after the user approves (or denies) access:
//
//   /api/spotify/callback-music?code=…&state=…
//   /api/spotify/callback-music?error=access_denied&state=…
//
// This route does NOT touch tokens: it bounces straight back to /music
// with the code under DISTINCT param names (music_spotify_code /
// music_spotify_state / music_spotify_error), and the /music page
// finishes the flow itself (verifies `state` against sessionStorage,
// then POSTs code+verifier to /api/spotify/exchange where the real
// server-side exchange happens). The radio's finish effect only
// watches spotify_code, so it ignores the music flow entirely.
//
// Why a second callback exists: the shared /api/spotify/callback
// bounces to / (the home page), so a /music sign-in used to land the
// user on the home page. This route lands them back on /music.
// The redirect URI must be registered in the Spotify dashboard
// (Merlin's step):
//   https://olympusverse.com/api/spotify/callback-music
//   http://localhost:3000/api/spotify/callback-music

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { buildMusicCallbackBackUrl } from '@/lib/radio/spotify-auth';

function appOrigin(req) {
  // Trust the request's own origin (same host the user is on).
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}

export const GET = apiGuard(async function GET(req) {
  const origin = appOrigin(req);
  const params = new URL(req.url).searchParams;
  const error = params.get('error');
  const code = params.get('code');
  const state = params.get('state');

  const back = buildMusicCallbackBackUrl(origin, { code, state, error });
  return NextResponse.redirect(back);
});
