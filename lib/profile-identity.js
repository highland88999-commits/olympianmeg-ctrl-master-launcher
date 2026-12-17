// lib/profile-identity.js — who the profile page says you are.
//
// Merlin, Dec 17, 2026: his profile did not show his name. The
// rider panel only ever read the device-local profile
// (lib/profile.js), so a signed-in account whose name lives on
// the account profile (user_profiles.display_name) or in auth
// metadata still read "Unnamed rider". Same honest chain as the
// Agora/Alexandria fixes (lib/agora/authors.js,
// lib/agora/profile-sync.js): first real name wins, generic
// fallback only when no name exists anywhere — never invented.
//
// Pure helpers, no I/O — unit-tested in tests/profile-flaws.test.mjs.

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * resolveDisplayName({ localName, accountProfile, authUser })
 *   localName      — rider name typed on this device (explicit pick wins)
 *   accountProfile — personal user_profiles row (display_name, username)
 *   authUser       — Supabase auth user (user_metadata, email)
 * Returns { name, source } — source names where the name came
 * from ('device' | 'account' | 'username' | 'auth' | 'fallback')
 * so the page can say plainly which name it is showing.
 */
export function resolveDisplayName({ localName, accountProfile, authUser } = {}) {
  const local = clean(localName);
  if (local) return { name: local, source: 'device' };
  const account = clean(accountProfile && accountProfile.display_name);
  if (account) return { name: account, source: 'account' };
  const username = clean(accountProfile && accountProfile.username);
  if (username) return { name: username, source: 'username' };
  const meta = (authUser && authUser.user_metadata) || {};
  const fromMeta = clean(meta.display_name) || clean(meta.full_name)
    || clean(meta.name) || clean(meta.username) || clean(meta.callsign);
  if (fromMeta) return { name: fromMeta, source: 'auth' };
  return { name: 'Unnamed rider', source: 'fallback' };
}

/** Initials for the monogram fallback: "Merlin Ambros" -> "MA". */
export function initialsOf(name) {
  const parts = clean(name).split(/\s+/).filter(Boolean);
  if (!parts.length || clean(name) === 'Unnamed rider') return '◆';
  const first = parts[0][0] || '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/**
 * Which picture the avatar frame shows, first real source wins:
 * uploaded photo -> forged character -> picked default ->
 * account avatar (synced from Agora/people) -> monogram.
 * Returns 'photo' | 'forged' | 'default' | 'account' | 'monogram'.
 */
export function resolveAvatarSource({ photoUrl, forgedAvatar, defaultAvatar, accountAvatarUrl } = {}) {
  if (clean(photoUrl)) return 'photo';
  if (forgedAvatar) return 'forged';
  if (clean(defaultAvatar)) return 'default';
  if (clean(accountAvatarUrl)) return 'account';
  return 'monogram';
}
