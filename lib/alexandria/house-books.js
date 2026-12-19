// House books: finished Olympus artifacts shelved in Alexandria itself.
// The Survivors Playbook is Merlin Ambros's own finished book — it lives
// IN Alexandria as a free house artifact and loads AS the Alexandria
// reader (/alexandria/artifact?id=survivors-playbook), not as an
// external link. Content is the verbatim 23 pages from app/playbook/book.js.
import { BOOK, PAGES } from '../../app/playbook/book.js';

export const PLAYBOOK_ID = 'survivors-playbook';
export const PLAYBOOK_READER_URL = `/alexandria/artifact?id=${PLAYBOOK_ID}`;

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function blockToHtml(block) {
  switch (block.type) {
    case 'author': return `<p><strong>${esc(block.text)}</strong></p>`;
    case 'h3': return `<h3>${esc(block.text)}</h3>`;
    case 'quote': return `<blockquote>${esc(block.text)}</blockquote>`;
    case 'list': return `<ul>${block.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>`;
    case 'sign': return `<p><strong>${esc(block.text)}</strong></p>`;
    default: return `<p>${esc(block.text)}</p>`;
  }
}

/** All 23 pages as reader pages: cover first, then every chapter/closing. */
export function playbookReaderPages() {
  return PAGES.map((pg, i) => ({
    id: pg.id,
    kind: pg.kind,
    kicker: pg.kicker || (i === 0 ? 'Cover' : ''),
    title: pg.title,
    html: pg.blocks.map(blockToHtml).join(''),
  }));
}

export const HOUSE_BOOKS = [
  {
    id: PLAYBOOK_ID,
    title: 'The Survivors Playbook',
    author: BOOK.author,
    category: 'Survival',
    price_btc: 'Free',
    free: true,
    house: true,
    hex_color: '#FFD700',
    glow_class: 'glow-gold',
    shape: 'plane',
    cover_url: '/images/playbook/bg.webp',
    reader_url: PLAYBOOK_READER_URL,
    created_at: '2026-12-19T00:00:00.000Z',
  },
];

export function houseBookById(id) {
  return HOUSE_BOOKS.find((b) => b.id === id) || null;
}

/** Merge house books ahead of manuscript rows, deduped by id/title. */
export function mergeHouseBooks(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const seen = new Set(list.map((b) => String(b.id)));
  const titles = new Set(list.map((b) => String(b.title || '').toLowerCase()));
  const house = HOUSE_BOOKS.filter(
    (b) => !seen.has(b.id) && !titles.has(b.title.toLowerCase())
  );
  return [...house, ...list];
}
