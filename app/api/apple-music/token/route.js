// app/api/apple-music/token/route.js
// GET /api/apple-music/token
// Mints the Apple Music developer token (a JWT) for MusicKit JS.
//
// The token is signed server-side with the MusicKit private key, which
// only exists for Apple Developer Program members ($99 USD/year —
// Merlin's dashboard step). The private key NEVER leaves the server;
// the browser only ever sees the short-lived token.
//
// Env (Vercel → Nexus → Environment Variables → Production):
//   APPLE_MUSICKIT_TEAM_ID      — the 10-character Team ID (JWT iss)
//   APPLE_MUSICKIT_KEY_ID       — the MusicKit key id (JWT kid)
//   APPLE_MUSICKIT_PRIVATE_KEY  — the .p8 private key contents (ES256).
//                                 Paste the whole key, BEGIN/END lines
//                                 included; \n escapes are converted.
//
// Until all three are set, this route answers { configured: false }
// and the /music onboarding row says exactly what is needed instead
// of failing silently. The token is cached in memory until shortly
// before it expires (Apple allows at most 6 months; we mint for 6
// hours so a rotated key takes effect quickly).

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createSign } from 'node:crypto';
import { apiGuard } from '@/lib/api-guard';

const TOKEN_TTL_SECONDS = 6 * 60 * 60; // 6 hours (Apple max: 6 months)
const REFRESH_SKEW_SECONDS = 60; // re-mint a minute before expiry

let cached = null; // { token, expiresAtMs }

function base64url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function readKey() {
  const raw = process.env.APPLE_MUSICKIT_PRIVATE_KEY || '';
  if (!raw) return '';
  // Vercel env vars often carry the key with literal \n escapes.
  return raw.includes('\\n') ? raw.replace(/\\n/g, '\n') : raw;
}

function mintDeveloperToken() {
  const teamId = process.env.APPLE_MUSICKIT_TEAM_ID || '';
  const keyId = process.env.APPLE_MUSICKIT_KEY_ID || '';
  const privateKey = readKey();
  if (!teamId || !keyId || !privateKey) return null;

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'ES256', kid: keyId, typ: 'JWT' };
  const payload = { iss: teamId, iat: now, exp: now + TOKEN_TTL_SECONDS };
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const signer = createSign('SHA256');
  signer.update(signingInput);
  signer.end();
  // ieee-p1363 gives the raw R||S signature MusicKit expects (not DER).
  const signature = signer.sign({ key: privateKey, dsaEncoding: 'ieee-p1363' });
  return {
    token: `${signingInput}.${base64url(signature)}`,
    expiresAtMs: (now + TOKEN_TTL_SECONDS) * 1000,
  };
}

export const GET = apiGuard(async function GET() {
  if (cached && cached.expiresAtMs - REFRESH_SKEW_SECONDS * 1000 > Date.now()) {
    return NextResponse.json({ configured: true, token: cached.token });
  }
  let minted;
  try {
    minted = mintDeveloperToken();
  } catch {
    return NextResponse.json({ configured: false });
  }
  if (!minted) return NextResponse.json({ configured: false });
  cached = minted;
  return NextResponse.json({ configured: true, token: minted.token });
});
