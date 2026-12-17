// lib/agora/profile-sync.js — one actual profile per person in Agora:
// the main Olympus account profile (public.profiles: name, username,
// avatar, bio, cover) synced with the Agora profile row. Agora-set
// name/bio win; everything else falls back to the account profile,
// so View profile shows the real person, never a blank shell.
const clean = (v) => (typeof v === 'string' ? v.trim() : '');
export function mergeProfile(agoraRow, mainRows) {
  const rows = (mainRows || []).filter(Boolean);
  const main = rows.find((r) => r.type === 'personal') || rows[0] || null;
  const business = rows.find((r) => r.type === 'business') || null;
  return {
    user_id: agoraRow?.user_id || main?.user_id || null,
    display_name: clean(agoraRow?.display_name) || clean(main?.display_name) || clean(main?.username) || '',
    username: clean(main?.username) || '',
    bio: clean(agoraRow?.bio) || clean(main?.bio) || '',
    avatar_url: clean(main?.avatar_url) || clean(agoraRow?.avatar_url) || '',
    cover_url: clean(main?.cover_url) || '',
    business_name: clean(business?.display_name) || clean(business?.username) || '',
    updated_at: agoraRow?.updated_at || main?.updated_at || null,
  };
}
export function mergePeople(agoraRows, mainRows) {
  const byId = new Map();
  for (const r of mainRows || []) {
    if (!r?.user_id) continue;
    if (!byId.has(r.user_id)) byId.set(r.user_id, { agora: null, main: [] });
    byId.get(r.user_id).main.push(r);
  }
  for (const r of agoraRows || []) {
    if (!r?.user_id) continue;
    if (!byId.has(r.user_id)) byId.set(r.user_id, { agora: null, main: [] });
    byId.get(r.user_id).agora = r;
  }
  return [...byId.values()].map(({ agora, main }) => mergeProfile(agora, main))
    .filter((p) => p.display_name || p.username);
}
