// lib/owner.js — the accounts that own the launcher: Merlin's.
// Mirrors the Babel Keeper seal and the ARES server gate — all key to
// the same owner emails. The email comparison always happens
// server-side on a freshly validated session, never in the browser
// (client imports only show/hide owner UI; write routes re-check).
//
// Dec 16 2026 lockout fix: this gate knew only olympiannexus@gmail.com,
// so Merlin signed in on his other account was sealed out of
// /ad-spaces and every other lib/owner gate — the same single-account
// bug ARES had until Dec 15. Both of Merlin's accounts open it now,
// and env can extend the list (OWNER_EMAILS, or ARES_OWNER_EMAILS —
// either extends both doors). Env only exists server-side; in the
// browser it reads empty and the two built-in accounts still match.
// OWNER_EMAIL stays the primary account (rent recipient, house
// identity) — only the gate widened.

export const OWNER_EMAIL = 'olympiannexus@gmail.com';

function envEmails() {
  try {
    return [process.env.OWNER_EMAILS, process.env.ARES_OWNER_EMAILS]
      .flatMap((v) => String(v || '').split(','))
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export const OWNER_EMAILS = Object.freeze([
  OWNER_EMAIL,
  'highland88999@gmail.com',
  ...envEmails(),
]);

// Masked form for sealed screens: enough for Merlin to recognise which
// account he is on (ol***@gmail.com vs hi***@gmail.com), never the
// exact address. Safe to show to anyone who knocks.
export function maskEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  const at = e.indexOf('@');
  if (at < 1) return null;
  return `${e.slice(0, Math.min(2, at))}***${e.slice(at)}`;
}
export function maskedOwnerEmails() {
  return [...new Set(OWNER_EMAILS.map(maskEmail).filter(Boolean))];
}

export function isOwnerEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  return e.length > 0 && OWNER_EMAILS.includes(e);
}

// Validate a Supabase access token against the Auth API and report whether
// the session belongs to the owner. Returns { user } or { user: null }.
// Never throws for bad tokens — a bad token is just "not the owner".
export async function verifyOwnerSession(accessToken) {
  if (!accessToken || typeof accessToken !== 'string') return { user: null };
  try {
    const { createClient } = await import('@supabase/supabase-js');
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return { user: null };
    const sb = createClient(url, key);
    const { data, error } = await sb.auth.getUser(accessToken);
    if (error || !data || !data.user) return { user: null };
    if (!isOwnerEmail(data.user.email)) return { user: null, email: data.user.email || null };
    return { user: data.user };
  } catch {
    return { user: null };
  }
}
