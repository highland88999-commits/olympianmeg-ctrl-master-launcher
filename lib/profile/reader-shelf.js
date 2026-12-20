// lib/profile/reader-shelf.js — Your reading shelf (Merlin, Dec 19 2026).
// The old Alexandria Reader Vault (/user-profile) is now a section of
// the ONE profile. Data stays exactly where it always lived on this
// device: localStorage 'reader-vault' {alias,email,bio,avatar,vault}
// plus Alexandria bookmarks 'reader_vault_bookmarks_v1'. Nothing is
// moved or dropped; bookmarks merge into Saved (deduped) and the
// bookmarks key is left untouched for /vault. Pure helpers, tested.
export const READER_VAULT_KEY = 'reader-vault';
export const READER_BOOKMARKS_KEY = 'reader_vault_bookmarks_v1';

export const READER_TABS = [
  { id: 'library', label: 'Library', tag: 'On your shelf', plain: 'Books you own' },
  { id: 'rentals', label: 'Borrowed', tag: 'Due back', plain: 'Books you borrowed' },
  { id: 'saved', label: 'Saved', tag: 'Saved for later', plain: 'Books you saved' },
];

export const READER_SEED = {
  library: [
    { id: 'seed-1', title: 'The Design of Everyday Things', author: 'Don Norman' },
    { id: 'seed-2', title: 'A Field Guide to Getting Lost', author: 'Rebecca Solnit' },
  ],
  rentals: [],
  saved: [{ id: 'seed-3', title: 'The Martian Chronicles', author: 'Ray Bradbury' }],
};

const cleanBook = (b) => {
  if (!b || typeof b !== 'object') return null;
  const title = String(b.title || '').trim().slice(0, 120);
  if (!title) return null;
  const book = {
    id: String(b.id || `book-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`).slice(0, 80),
    title,
    author: String(b.author || 'Unknown').trim().slice(0, 80) || 'Unknown',
  };
  if (Number.isFinite(Number(b.due)) && Number(b.due) > 0) book.due = Number(b.due);
  return book;
};
const cleanList = (list) => (Array.isArray(list) ? list.map(cleanBook).filter(Boolean) : null);

// Parse the old vault record. Missing tabs fall back to the old seed
// (the old page merged {...SEED, ...vault}); an emptied tab stays empty.
export function parseReaderVault(raw) {
  let p = null;
  try { p = raw ? JSON.parse(raw) : null; } catch { p = null; }
  if (!p || typeof p !== 'object') {
    return { alias: 'Anonymous Reader', email: '', bio: '', avatar: '', shareShelf: false,
      vault: JSON.parse(JSON.stringify(READER_SEED)) };
  }
  const v = p.vault && typeof p.vault === 'object' ? p.vault : {};
  return {
    alias: String(p.alias || 'Anonymous Reader').slice(0, 40),
    email: String(p.email || '').slice(0, 80),
    bio: String(p.bio || '').slice(0, 500),
    avatar: typeof p.avatar === 'string' ? p.avatar : '',
    shareShelf: p.shareShelf === true,
    vault: {
      library: cleanList(v.library) ?? [...READER_SEED.library],
      rentals: cleanList(v.rentals) ?? [...READER_SEED.rentals],
      saved: cleanList(v.saved) ?? [...READER_SEED.saved],
    },
  };
}

// Alexandria bookmarks (saved from Browse in /vault) join Saved once.
export function mergeBookmarks(state, rawBookmarks) {
  let marks = [];
  try { marks = rawBookmarks ? JSON.parse(rawBookmarks) : []; } catch { marks = []; }
  const extra = cleanList(marks) || [];
  if (!extra.length) return state;
  const seen = new Set(state.vault.saved.map((b) => `${b.id}|${b.title.toLowerCase()}`));
  const add = extra.filter((b) => !seen.has(`${b.id}|${b.title.toLowerCase()}`));
  if (!add.length) return state;
  return { ...state, vault: { ...state.vault, saved: [...state.vault.saved, ...add] } };
}

export function loadReaderShelf(storage) {
  return mergeBookmarks(
    parseReaderVault(storage.getItem(READER_VAULT_KEY)),
    storage.getItem(READER_BOOKMARKS_KEY),
  );
}

export function serializeReaderShelf(state) {
  return JSON.stringify({
    alias: state.alias, email: state.email, bio: state.bio,
    avatar: state.avatar, shareShelf: state.shareShelf === true, vault: state.vault,
  });
}

export function addBook(state, tab, { title, author, dueDays, now = Date.now(), id } = {}) {
  const t = String(title || '').trim().slice(0, 120);
  if (!t || !READER_TABS.some((x) => x.id === tab)) return { state, error: 'Give the book a title first.' };
  const book = { id: id || `a${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    title: t, author: String(author || '').trim().slice(0, 80) || 'Unknown' };
  if (tab === 'rentals') book.due = now + Math.max(1, Math.min(365, Number(dueDays) || 14)) * 86400000;
  return { state: { ...state, vault: { ...state.vault, [tab]: [...state.vault[tab], book] } }, book };
}

export function removeBook(state, tab, id) {
  const index = state.vault[tab].findIndex((b) => b.id === id);
  if (index < 0) return { state, removed: null, index: -1 };
  const removed = state.vault[tab][index];
  return { state: { ...state, vault: { ...state.vault, [tab]: state.vault[tab].filter((b) => b.id !== id) } }, removed, index };
}

export function restoreBook(state, tab, book, index) {
  if (!book || state.vault[tab].some((b) => b.id === book.id)) return state;
  const list = [...state.vault[tab]];
  list.splice(Math.max(0, Math.min(index, list.length)), 0, book);
  return { ...state, vault: { ...state.vault, [tab]: list } };
}

export function dueLabel(due, now = Date.now()) {
  if (!due) return '';
  const days = Math.ceil((due - now) / 86400000);
  if (days < 0) return `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  if (days === 0) return 'Due back today';
  return `Due back in ${days} day${days === 1 ? '' : 's'}`;
}

export function shareText(book) {
  return `${book.title} — ${book.author} (from my reading shelf on Olympus)`;
}
