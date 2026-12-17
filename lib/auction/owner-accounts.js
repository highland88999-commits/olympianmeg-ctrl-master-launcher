// lib/auction/owner-accounts.js — whose creations may this seller list?
//
// General users: only their own account. Merlin (either of his two owner
// accounts, lib/owner.js): the union of both owner accounts, so a creation
// forged while signed in on one account shows in the sell picker — and can
// be listed — from the other. Root cause this fixes: the picker and the
// list route keyed on the single signed-in user_id, the same single-account
// bug the owner gate had until Dec 16.
//
// Server-only (service-role client passed in).
import { isOwnerEmail, OWNER_EMAILS } from '../owner.js';

/** Pure: the account ids a seller may draw creations from, given the
 *  resolved owner-account ids (empty for non-owners). */
export function sellerAccountIds(user, ownerIds) {
  const ids = new Set();
  if (user?.id) ids.add(String(user.id));
  if (isOwnerEmail(user?.email)) {
    for (const id of ownerIds || []) if (id) ids.add(String(id));
  }
  return [...ids];
}

/** Resolve both owner account ids by email (listUsers pattern, same as
 *  lib/earth2/shard-server.js). Returns [] on any failure — the seller
 *  then simply sees their own account, never an error wall. */
export async function resolveOwnerAccountIds(admin) {
  try {
    const wanted = new Set(OWNER_EMAILS.map((e) => e.toLowerCase()));
    const found = [];
    for (let page = 1; page <= 10 && found.length < wanted.size; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000, page });
      if (error) return found;
      const users = data?.users || [];
      for (const u of users) {
        if (u?.id && wanted.has(String(u.email || '').toLowerCase())) found.push(String(u.id));
      }
      if (users.length < 1000) break;
    }
    return found;
  } catch {
    return [];
  }
}

/** Full resolution for a signed-in seller. */
export async function resolveSellerAccountIds(admin, user) {
  if (!isOwnerEmail(user?.email)) return sellerAccountIds(user, []);
  return sellerAccountIds(user, await resolveOwnerAccountIds(admin));
}
