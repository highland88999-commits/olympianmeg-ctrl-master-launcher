import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HOUSE_BOOKS, PLAYBOOK_ID, PLAYBOOK_READER_URL,
  houseBookById, mergeHouseBooks, playbookReaderPages, blockToHtml,
} from '../lib/alexandria/house-books.js';
import { PAGES, BOOK } from '../app/playbook/book.js';
import { PLAYBOOK_WRAPS } from '../lib/playbook/wraps.js';

test('Playbook is a free Alexandria house book by Merlin Ambros', () => {
  const b = houseBookById(PLAYBOOK_ID);
  assert.ok(b);
  assert.equal(b.title, 'The Survivors Playbook');
  assert.equal(b.author, 'Merlin Ambros');
  assert.equal(b.author, BOOK.author);
  assert.equal(b.free, true);
  assert.equal(b.price_btc, 'Free');
  assert.equal(b.category, 'Survival');
  assert.equal(PLAYBOOK_READER_URL, '/alexandria/artifact?id=survivors-playbook');
  assert.equal(b.reader_url, PLAYBOOK_READER_URL);
});

test('reader pages are all 23 verbatim pages, cover first', () => {
  const pages = playbookReaderPages();
  assert.equal(PAGES.length, 23);
  assert.equal(pages.length, 23);
  assert.equal(pages[0].id, 'cover');
  assert.equal(pages[22].id, 'closing');
  pages.forEach((pg, i) => assert.equal(pg.title, PAGES[i].title));
  assert.ok(pages[0].html.includes('Written by: Merlin Ambros'));
  assert.ok(pages[1].html.includes('Survival begins entirely in the mind'));
  assert.ok(pages.every((pg) => pg.html.length > 0));
});

test('block conversion escapes html, keeps text exact', () => {
  assert.equal(blockToHtml({ type: 'p', text: 'a <b> & "c"' }),
    '<p>a &lt;b&gt; &amp; &quot;c&quot;</p>');
  assert.ok(blockToHtml({ type: 'list', items: ['one', 'two'] })
    .includes('<li>one</li><li>two</li>'));
});

test('house merge shelves first, dedupes, survives empty manuscripts', () => {
  assert.equal(mergeHouseBooks([])[0].id, PLAYBOOK_ID);
  assert.equal(mergeHouseBooks(null)[0].id, PLAYBOOK_ID);
  const merged = mergeHouseBooks([{ id: 'x', title: 'Other' }]);
  assert.deepEqual(merged.map((b) => b.id), [PLAYBOOK_ID, 'x']);
  const dup = mergeHouseBooks([{ id: PLAYBOOK_ID, title: 'The Survivors Playbook' }]);
  assert.equal(dup.length, 1);
});

test('wiring: library merges house, reader special-cases house, /playbook deep-links', () => {
  const lib = readFileSync(new URL('../app/alexandria/page.tsx', import.meta.url), 'utf8');
  assert.ok(lib.includes('mergeHouseBooks(data)'));
  assert.ok(lib.includes('book.reader_url'));
  const reader = readFileSync(new URL('../app/alexandria/artifact/page.tsx', import.meta.url), 'utf8');
  assert.ok(reader.includes('houseBookById'));
  assert.ok(reader.includes('playbookReaderPages'));
  assert.ok(reader.includes('Free · Alexandria house book'));
  assert.ok(reader.includes('Choose a page'));
  assert.ok(!reader.includes('sp-dots'), 'cut-off dots gone');
  const playbook = readFileSync(new URL('../app/playbook/page.jsx', import.meta.url), 'utf8');
  assert.ok(playbook.includes('PLAYBOOK_READER_URL'));
  assert.ok(playbook.includes('/alexandria'));
});

test('wrap package is 10 rows, no magenta', () => {
  assert.equal(PLAYBOOK_WRAPS.length, 10);
  assert.ok(PLAYBOOK_WRAPS.every((w) => !/magenta/i.test(w.prompt + w.fallback_accent)));
  assert.ok(PLAYBOOK_WRAPS.every((w) => w.planned_path.startsWith('public/textures/playbook/')));
});
