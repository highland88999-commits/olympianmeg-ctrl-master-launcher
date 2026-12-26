// lib/profile/reader-vault.js — Reader Vault pure helpers.
// The vault lives inside the ONE profile now (Merlin, Dec 26
// 2026, "tacos" unify: /user-profile + /profile + /creator +
// /vault under one roof). Saved artifacts keep the exact
// on-device key the old /vault page used, so nobody's shelf
// moves or empties.

export const BOOKMARKS_KEY = 'reader_vault_bookmarks_v1';

export function parseBookmarks(raw) {
  try {
    const list = JSON.parse(raw || '[]');
    if (!Array.isArray(list)) return [];
    return list.filter((b) => b && b.id !== undefined && b.id !== null);
  } catch {
    return [];
  }
}

export function isSaved(bookmarks, id) {
  return (bookmarks || []).some((b) => String(b.id) === String(id));
}

// Toggle one artifact on the shelf. Returns a new list; the
// saved row keeps only id/title/author, exactly as /vault did.
export function toggleBookmarkList(bookmarks, book) {
  const list = Array.isArray(bookmarks) ? [...bookmarks] : [];
  const idx = list.findIndex((b) => String(b.id) === String(book.id));
  if (idx >= 0) list.splice(idx, 1);
  else list.push({ id: book.id, title: book.title, author: book.author });
  return list;
}

export function artifactUrl(id) {
  return `/alexandria/artifact?id=${encodeURIComponent(id)}`;
}
