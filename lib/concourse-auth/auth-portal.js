// lib/concourse-auth/auth-portal.js
// The Concourse sign-in portal (Merlin, Dec 19, 2026): a portal
// card in the Concourse that LOOKS like the portal videos —
// glowing arch, shimmering light — but clicking it plays NO
// video. It opens the sign-in / sign-out page function directly,
// so he can sign in and out at will from the Concourse.
//
// Pure helpers, no imports, node-testable.

export const AUTH_PORTAL_KEY = 'account';

export function isAuthPortalItem(item) {
  return Boolean(item && item.authPortal === true && item.key === AUTH_PORTAL_KEY);
}

// The card's face label follows the session: signed out it invites
// sign-in, signed in it is the account door (sign out inside).
export function authPortalTitle(sessionEmail) {
  return sessionEmail ? 'Account' : 'Sign In';
}

export function authPortalSubtitle(sessionEmail) {
  return sessionEmail ? 'Signed in — tap to sign out' : 'Sign in or create account';
}

// Display name for the signed-in plate: metadata name first, then
// the email's front half. Never invents an identity.
export function accountDisplayName(user) {
  if (!user) return '';
  const meta = user.user_metadata || {};
  const name = meta.full_name || meta.name || meta.username || meta.callsign || '';
  if (String(name).trim()) return String(name).trim();
  const email = String(user.email || '');
  return email.includes('@') ? email.split('@')[0] : email;
}

export function accountAvatarUrl(user) {
  if (!user) return null;
  const meta = user.user_metadata || {};
  const url = meta.avatar_url || meta.picture || '';
  return /^https?:\/\//.test(String(url)) ? String(url) : null;
}

// Plain-English auth errors (same translations the Auth panel
// uses, kept in one place for this surface).
export function friendlyAuthError(message) {
  const msg = String(message || '');
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password. Try again.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first — check your inbox.';
  if (/user already registered/i.test(msg)) return 'This email is already registered. Try signing in instead.';
  if (/password should be at least/i.test(msg)) return 'Password must be at least 6 characters.';
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Wait a minute and try again.';
  if (/network|fetch|timeout|offline/i.test(msg)) return 'Could not reach the sign-in service. Check your connection.';
  return msg || 'Something went wrong. Please try again.';
}
