// lib/agora/authors.js — author name resolution for Agora.
//
// Merlin, Dec 16, 2026: his own post read "by Someone". The
// feed only ever looked in agora_profiles, and Merlin has no
// Agora-specific profile row — his name lives on his main
// Olympus profile (public.profiles). Resolution chain, first
// real name wins:
//   1. agora_profiles.display_name (the Agora profile, if set)
//   2. profiles.display_name       (the main Olympus profile)
//   3. profiles.username           (the main profile's handle)
//   4. honest generic fallback — never an invented name.
// Pure merge below; the loader batches both tables by user id.

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Merge agora-profile rows and main-profile rows into a map
 * userId -> { user_id, display_name }. Main profiles may carry
 * personal + business rows per account; the personal row wins.
 */
export function mergeAuthorNames(agoraRows, mainRows) {
  const byId = new Map();
  for (const row of mainRows || []) {
    if (!row || !row.user_id) continue;
    const name = clean(row.display_name) || clean(row.username);
    if (!name) continue;
    const prev = byId.get(row.user_id);
    // Personal beats business; first personal row sticks.
    if (!prev || (prev.type !== 'personal' && row.type === 'personal')) {
      byId.set(row.user_id, { user_id: row.user_id, display_name: name, type: row.type || null });
    }
  }
  for (const row of agoraRows || []) {
    if (!row || !row.user_id) continue;
    const name = clean(row.display_name);
    if (name) byId.set(row.user_id, { user_id: row.user_id, display_name: name, type: 'agora' });
  }
  const out = {};
  for (const [id, v] of byId) out[id] = { user_id: v.user_id, display_name: v.display_name };
  return out;
}

/**
 * Batch-load author names for `ids` from both profile tables.
 * Best-effort: a missing table or failed lookup degrades to
 * whatever the other table gave, never a crash.
 */
export async function loadAuthorNames(supabase, ids) {
  const wanted = [...new Set((ids || []).filter(Boolean))];
  if (!supabase || !wanted.length) return {};
  let agoraRows = [];
  let mainRows = [];
  try {
    const { data } = await supabase
      .from('agora_profiles')
      .select('user_id, display_name')
      .in('user_id', wanted);
    agoraRows = data || [];
  } catch { /* agora profile table optional */ }
  try {
    const { data } = await supabase
      .from('profiles')
      .select('user_id, display_name, username, type')
      .in('user_id', wanted);
    mainRows = data || [];
  } catch { /* main profile lookup is decoration */ }
  return mergeAuthorNames(agoraRows, mainRows);
}
