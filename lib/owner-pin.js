// lib/owner-pin.js — Merlin's PIN lock, server side only. One PIN
// (the ARES/Molly check), signed short-lived token bound to the owner
// email it was issued to. Sensitive owner surfaces (ad-spaces, wallet
// payout release, Connect payout-run, Miles vault keeper, /api/brain)
// verify it on every call; a client-only "unlocked" flag proves
// nothing. Fail closed with no signing secret.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { checkMollyPasscode, MOLLY_GATE_HASH } from './molly/gate.js';

export const OWNER_PIN_HEADER = 'x-owner-pin-token';
export const OWNER_PIN_TTL_MS = 4 * 60 * 60 * 1000;
const SECRET_LABEL = 'ad-spaces-pin-v1:'; // unchanged: ad tokens stay valid

export function checkOwnerPin(passcode) {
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
export function issueOwnerPinToken(email, { now = Date.now(), env = process.env } = {}) {
  const secret = signingSecret(env);
  if (!secret) return null;
  const expiresAt = now + OWNER_PIN_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ email: String(email || '').trim().toLowerCase(), exp: expiresAt }), 'utf8').toString('base64url');
  return { token: `${payload}.${sign(payload, secret)}`, expiresAt };
}
export function verifyOwnerPinToken(token, email, { now = Date.now(), env = process.env } = {}) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const secret = signingSecret(env);
  if (!secret) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = Buffer.from(sign(payload, secret), 'utf8');
  const presented = Buffer.from(signature, 'utf8');
  if (expected.length !== presented.length || !timingSafeEqual(expected, presented)) return false;
  let data;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { return false; }
  if (!data || typeof data.exp !== 'number' || data.exp <= now) return false;
  return data.email === String(email || '').trim().toLowerCase();
}
export function ownerPinTokenFromRequest(req) {
  return req.headers.get(OWNER_PIN_HEADER) || req.headers.get('x-ad-pin-token') || '';
}
/** Throws {status:401, code:'pin_required'} unless the PIN token holds. */
export function requireOwnerPin(req, user) {
  if (!verifyOwnerPinToken(ownerPinTokenFromRequest(req), user?.email)) {
    const e = new Error('Enter your PIN to unlock this.');
    e.status = 401; e.code = 'pin_required';
    throw e;
  }
}
