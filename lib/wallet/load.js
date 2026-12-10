// lib/wallet/load.js — Pure helpers for the wallet load route (Stripe Checkout).
// Headless-testable: no browser, no network, no Supabase.

/** Client-supplied per-load key, sanitised (alphanumerics, _ and - only). */
export function sanitizeClientKey(value) {
  const k = String(value || '').trim().slice(0, 64);
  return /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(k) ? k : '';
}

/** 5-minute UTC bucket (YYYY-MM-DD-HH-MM) — stable inside the bucket, distinct across buckets. */
export function loadTimeBucket(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const p = (n) => String(n).padStart(2, '0');
  const mins = d.getUTCMinutes() - (d.getUTCMinutes() % 5);
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}-${p(d.getUTCHours())}-${p(mins)}`;
}

/**
 * Stable idempotency key for one load attempt. A client-supplied key
 * (one UUID per Load tap) wins — a retried POST then replays the same
 * Stripe session instead of creating a second payable one. Without it,
 * the key is stable for the user + amount inside a 5-minute bucket, so
 * a double-tap / network retry in the same bucket still collapses to
 * one session; a genuine later load gets a fresh key.
 */
export function loadIdempotencyKey({ userId, amountCents, clientKey, now = new Date() } = {}) {
  const ck = sanitizeClientKey(clientKey);
  if (ck) return `wallet_load:${userId}:${ck}`;
  return `wallet_load:${userId}:${amountCents}:${loadTimeBucket(now)}`;
}

/**
 * Find an open, unpaid Checkout session for the same user + amount,
 * created recently — reuse it instead of creating a second payable
 * session for what is really one load attempt. A paid, expired, or
 * older session is never reused (a genuine repeat load always gets a
 * fresh session).
 */
export function findReusableOpenSession(sessions, { userId, amountCents, now = new Date(), maxAgeMs = 10 * 60 * 1000 } = {}) {
  const t = now instanceof Date ? now.getTime() : new Date(now).getTime();
  for (const s of sessions || []) {
    if (!s || s.status !== 'open') continue;
    if (s.client_reference_id !== userId) continue;
    if ((s.metadata || {}).surface !== 'wallet-load') continue;
    if (Math.round(Number(s.amount_total) || 0) !== Math.round(Number(amountCents) || 0)) continue;
    const createdMs = Math.round(Number(s.created) || 0) * 1000;
    if (!createdMs || t - createdMs > maxAgeMs) continue;
    if (!s.url) continue;
    return s;
  }
  return null;
}
