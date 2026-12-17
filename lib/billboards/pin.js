// lib/billboards/pin.js — Ad Spaces PIN lock, server side only.
// Never import from client components (node:crypto + the PIN hash).
//
// Merlin, Dec 16 2026: the private billboard manager (/ad-spaces)
// sits behind his PIN as well as his account. This reuses the
// existing PIN system — the same PIN that opens ARES / Molly's door,
// checked by the same hash (lib/molly/gate.js MOLLY_GATE_HASH via
// checkMollyPasscode). There is only ever one PIN to keep true.
//
// Flow: POST /api/billboards/pin { passcode } with an owner session
// proves both locks and answers a short-lived signed token. The
// manager sends that token as `x-ad-pin-token` on every owner read
// and write; queue + upload-url verify it server-side on each call.
// A client-only "unlocked" flag proves nothing here — no token, no
// staged rows, no writes, no upload URLs.
//
// The signing secret is derived from the deployment's own service
// key (same pattern as the ARES internal token), so no dashboard
// action is needed; AD_SPACES_PIN_SECRET overrides when set. With
// no secret available the lock fails closed: no token issues and
// none verifies.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { checkMollyPasscode, MOLLY_GATE_HASH } from '../molly/gate.js';

export const AD_PIN_HEADER = 'x-ad-pin-token';
export const AD_PIN_TTL_MS = 4 * 60 * 60 * 1000; // one sitting, then knock again
const SECRET_LABEL = 'ad-spaces-pin-v1:';

/** True when the typed PIN is Merlin's PIN (the ARES/Molly check). */
export function checkAdPin(passcode) {
  return checkMollyPasscode(passcode, MOLLY_GATE_HASH);
}

function signingSecret(env = process.env) {
  if (env.AD_SPACES_PIN_SECRET) return String(env.AD_SPACES_PIN_SECRET);
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '');
  if (!key) return null;
  return createHash('sha256').update(SECRET_LABEL + key, 'utf8').digest('hex');
}

function sign(payloadB64, secret) {
  return createHmac('sha256', secret).update(payloadB64, 'utf8').digest('hex');
}

/**
 * Issue a PIN token for a proven owner. Returns { token, expiresAt }
 * or null when no signing secret exists (fail closed).
 */
export function issueAdPinToken(email, { now = Date.now(), env = process.env } = {}) {
  const secret = signingSecret(env);
  if (!secret) return null;
  const expiresAt = now + AD_PIN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ email: String(email || '').trim().toLowerCase(), exp: expiresAt }),
    'utf8',
  ).toString('base64url');
  return { token: `${payload}.${sign(payload, secret)}`, expiresAt };
}

/**
 * Verify a PIN token for this owner email. Signature, expiry and
 * the email it was issued to must all hold; anything else is false.
 */
export function verifyAdPinToken(token, email, { now = Date.now(), env = process.env } = {}) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const secret = signingSecret(env);
  if (!secret) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = Buffer.from(sign(payload, secret), 'utf8');
  const presented = Buffer.from(signature, 'utf8');
  if (expected.length !== presented.length || !timingSafeEqual(expected, presented)) return false;
  let data;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return false;
  }
  if (!data || typeof data.exp !== 'number' || data.exp <= now) return false;
  return data.email === String(email || '').trim().toLowerCase();
}

/** The request's PIN token header, or '' when absent. */
export function adPinTokenFromRequest(req) {
  return req.headers.get(AD_PIN_HEADER) || '';
}
