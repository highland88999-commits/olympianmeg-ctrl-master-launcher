// Reader shelf data-preservation tests. Run: node lib/profile/test-reader-shelf.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  parseReaderVault, mergeBookmarks, loadReaderShelf, serializeReaderShelf,
  addBook, removeBook, restoreBook, dueLabel, shareText, READER_TABS,
} from './reader-shelf.js';
import { READER_WRAPS } from './reader-wraps.js';

// Old record survives whole: alias/email/bio/avatar + all three tabs.
const old = JSON.stringify({
  alias: 'Night Owl', email: 'owl@example.com', bio: 'Reads at night',
  avatar: 'data:image/png;base64,AAA',
  vault: {
    library: [{ id: 'b1', title: 'Dune', author: 'Frank Herbert' }],
    rentals: [{ id: 'b2', title: 'Solaris', author: 'Stanislaw Lem', due: 1893456000000 }],
    saved: [{ id: 'b3', title: 'Kindred', author: 'Octavia Butler' }],
  },
});
const s = parseReaderVault(old);
assert.equal(s.alias, 'Night Owl'); assert.equal(s.email, 'owl@example.com');
assert.equal(s.bio, 'Reads at night'); assert.ok(s.avatar.startsWith('data:image'));
assert.equal(s.vault.library[0].title, 'Dune');
assert.equal(s.vault.rentals[0].due, 1893456000000);
assert.equal(s.vault.saved[0].title, 'Kindred');
assert.equal(s.shareShelf, false); // private by default

// Alexandria bookmarks merge into Saved once, deduped.
const marks = JSON.stringify([
  { id: 'b3', title: 'Kindred', author: 'Octavia Butler' },
  { id: 'ax1', title: 'Survivors Playbook', author: 'Merlin Ambros' },
]);
const merged = mergeBookmarks(s, marks);
assert.equal(merged.vault.saved.length, 2);
assert.equal(mergeBookmarks(merged, marks).vault.saved.length, 2);

// Emptied tab stays empty; missing tab keeps old seed behaviour.
const emptied = parseReaderVault(JSON.stringify({ vault: { library: [], rentals: [], saved: [] } }));
assert.equal(emptied.vault.library.length, 0);
const partial = parseReaderVault(JSON.stringify({ vault: { library: [] } }));
assert.equal(partial.vault.saved.length, 1);

// Corrupt data never crashes; seed stands.
assert.equal(parseReaderVault('{nope').vault.library.length, 2);
assert.equal(loadReaderShelf({ getItem: () => null }).alias, 'Anonymous Reader');

// Round-trip keeps every field.
const rt = parseReaderVault(serializeReaderShelf(merged));
assert.deepEqual(rt.vault, merged.vault); assert.equal(rt.alias, 'Night Owl');

// Add / remove / undo.
const added = addBook(s, 'rentals', { title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', dueDays: 7, now: 1000, id: 'x1' });
assert.equal(added.book.due, 1000 + 7 * 86400000);
assert.equal(addBook(s, 'library', { title: '  ' }).error, 'Give the book a title first.');
const removed = removeBook(added.state, 'rentals', 'x1');
assert.equal(removed.removed.title, 'The Left Hand of Darkness');
assert.equal(restoreBook(removed.state, 'rentals', removed.removed, removed.index).vault.rentals.length, 2);
assert.ok(dueLabel(Date.now() + 3 * 86400000).startsWith('Due back in'));
assert.ok(shareText({ title: 'Dune', author: 'Frank Herbert' }).includes('reading shelf'));
assert.deepEqual(READER_TABS.map((t) => t.label), ['Library', 'Borrowed', 'Saved']);

// Wraps: 12 unique, mirrored paths under reader-vault.
assert.equal(READER_WRAPS.length, 12);
assert.equal(new Set(READER_WRAPS.map((w) => w.id)).size, 12);
assert.ok(READER_WRAPS.every((w) => w.path.startsWith('/textures/reader-vault/')));

// Suite wiring: shelf section, redirects, no jargon left in vault flow.
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const profile = read('../../app/profile/page.jsx');
assert.ok(profile.includes('id="reader-shelf"') && profile.includes('ReaderShelf'));
assert.ok(read('../../app/vault/page.tsx').includes('ProfileRedirect'));
const ax = read('../../app/alexandria/page.tsx');
assert.ok(ax.includes('My Shelf') && ax.includes('/profile#reader-shelf'));
assert.ok(ax.includes('data-save-id') && !ax.includes('iframe-vault'));
assert.ok(!/Anonymous Node|Network Alias|Bio Matrix|INITIALIZE CODEX/.test(ax));
const reader = read('../../app/alexandria/artifact/page.tsx');
assert.ok(reader.includes('Save this book to your reading shelf'));
const shelf = read('../../components/profile/ReaderShelf.jsx');
for (const plain of ['Your reading shelf', 'Books you own', 'Browse', 'stays on this device']) {
  assert.ok(shelf.includes(plain), `missing plain copy ${plain}`);
}
console.log('reader shelf tests pass');
