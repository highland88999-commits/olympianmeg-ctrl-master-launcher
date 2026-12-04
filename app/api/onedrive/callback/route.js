// app/api/onedrive/callback/route.js
// OAuth landing pad. Microsoft redirects the browser here after the user
// approves (or denies) access:
//
//   /api/onedrive/callback?code=…&state=…
//   /api/onedrive/callback?error=access_denied&state=…
//
// This route does NOT touch tokens: it bounces straight back to /music
// with the code in the query string, and the client finishes the flow
// (verifies `state` against sessionStorage, then POSTs code+verifier to
// /api/onedrive/exchange where the real server-side exchange happens).
// Keeping the exchange out of the navigation request means the PKCE
// verifier never has to live in a cookie. Mirrors
// app/api/spotify/callback/route.js.

export const dynamic = 'force-dynamic';

function appOrigin(req) {
  // Trust the request's own origin (same host the user is on).
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}

export async function GET(req) {
  const origin = appOrigin(req);
  const params = new URL(req.url).searchParams;
  const error = params.get('error');
  const code = params.get('code');
  const state = params.get('state');

  if (error) {
    const back = new URL('/music', origin);
    back.searchParams.set('onedrive_error', error === 'access_denied' ? 'denied' : 'failed');
    return Response.redirect(back);
  }
  if (!code) {
    const back = new URL('/music', origin);
    back.searchParams.set('onedrive_error', 'failed');
    return Response.redirect(back);
  }
  const back = new URL('/music', origin);
  back.searchParams.set('onedrive_code', code);
  if (state) back.searchParams.set('onedrive_state', state);
  return Response.redirect(back);
}
