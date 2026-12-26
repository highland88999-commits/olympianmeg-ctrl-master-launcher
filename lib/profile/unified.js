// lib/profile/unified.js — ONE profile (Merlin, Dec 19 2026;
// Dec 26 2026 "tacos": /user-profile, /creator and /vault
// folded in too — one roof, duplicates deleted).
// Canonical page: /profile. Every old profile route redirects into a
// section of it; identity fields merge here so friends, Agora, Oasis
// and the shelf all read the same person. Pure helpers, test-pinned.

// Every section of the ONE profile, in page order (Dec 19 audit:
// nothing from main /profile or /oasis/profile may be unreachable).
export const PROFILE_SECTIONS = [
  { id: 'avatar', label: 'Avatar' },
  { id: 'identity', label: 'Name' },
  { id: 'photos', label: 'Photos' },
  { id: 'wallet', label: 'Backpack' },
  { id: 'creations', label: 'Creations' },
  { id: 'connect-Muse', label: 'Muse' },
  { id: 'characters', label: 'Characters' },
  { id: 'storefront', label: 'Store' },
  { id: 'creator', label: 'Creator' },
  { id: 'vault', label: 'Vault' },
  { id: 'friends', label: 'Friends' },
  { id: 'achievements', label: 'Awards' },
  { id: 'shelf', label: 'Shelf' },
  { id: 'greeting-globes', label: 'Globes' },
  { id: 'combat', label: 'Combat' },
];

// Old route -> canonical target. Query/id preserved by callers.
export function unifiedRedirect(path, params = {}) {
  const p = String(path || '').replace(/\/+$/, '') || '/';
  if (p === '/oasis/profile' || p === '/battleship/profile') return '/profile#avatar';
  if (p === '/user-profile') return '/profile#identity';
  if (p === '/creator') return '/profile#creator';
  if (p === '/vault') return '/profile#vault';
  if (p.startsWith('/agora/profile/')) {
    const id = params.id || p.split('/').pop();
    return `/profile?user=${encodeURIComponent(id)}#posts`;
  }
  if (p.startsWith('/store/creator/')) {
    const id = params.id || p.split('/').pop();
    return `/profile?user=${encodeURIComponent(id)}#storefront`;
  }
  if (p.startsWith('/u/')) {
    const name = params.username || p.split('/')[2];
    const biz = params.v === 'business' ? '&v=business' : '';
    return `/profile?username=${encodeURIComponent(name)}${biz}#posts`;
  }
  return '/profile';
}

const clean = (v, n = 120) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

// Merge every identity source into one record. Oasis avatar wins as
// primary (Merlin: Oasis avatars over the old picker); account photo
// is the face; local rider fields fill gaps. Nothing is dropped:
// sources stay in their tables, this is the read model.
export function mergeIdentity({ account = {}, business = {}, agora = {}, oasis = {}, local = {} } = {}) {
  return {
    userId: account.user_id || agora.user_id || oasis.id || null,
    name: clean(account.display_name) || clean(agora.display_name) || clean(local.displayName) || clean(oasis.callsign) || 'Player',
    username: clean(account.username, 32) || null,
    callsign: clean(oasis.callsign, 24) || clean(local.callsign, 24) || '',
    bio: clean(account.bio, 500) || clean(agora.bio, 500) || '',
    businessName: clean(business.display_name) || clean(agora.business_name) || '',
    avatarUrl: clean(account.avatar_url, 512) || clean(agora.avatar_url, 512) || null,
    // Oasis primary avatar system:
    sigil: clean(oasis.avatar, 32) || 'nova',
    frame: clean(oasis.avatar_glb, 32) || 'scout',
    armorTint: clean(oasis.avatar_tint, 32) || null,
    stats: oasis.stats || null,
    bossWins: Array.isArray(oasis.boss_wins) ? oasis.boss_wins : [],
    characterId: clean(account.profile_character_id, 64) || null,
    suitColor: local.suitColor || null,
    helmetColor: local.helmetColor || null,
    bikeGlow: local.bikeGlow || null,
  };
}

// Canonical public URL for any user — one shape everywhere.
export function canonicalProfileUrl({ userId, username } = {}) {
  if (username) return `/profile?username=${encodeURIComponent(username)}`;
  if (userId) return `/profile?user=${encodeURIComponent(userId)}`;
  return '/profile';
}
