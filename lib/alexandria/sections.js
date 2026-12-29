// lib/alexandria/sections.js
// Alexandria as ONE program (Merlin, Dec 29 2026): the shell sections
// of the unified program and the pure helpers behind its one nav and
// one search. Every section here already exists — nothing dead:
//   library  the shelves (manuscripts + house books), this page's pane
//   reader   the artifact reader, opened on the free house book
//   studio   Publisher Studio (the author side), mounted in its pane
//   vault    Reader Vault (saved shelf + reader alias), mounted in
//            its pane from the one profile component
//   forge    Manuscript Forge, its own route
//   codex    Nexus Codex, its own route
//   programs the Alexandria programs directory on the library pane
// The three Alexandria programs from the Floor Directory list —
// Manuscript Forge, Publisher Studio (the studio pane), Nexus
// Codex — are all shell sections, exactly those three.
// The 13 related programs (Merlin's two sorted sections) stay in
// lib/alexandria/programs.js; this file is the program shell itself.

export const ALEXANDRIA_PANES = ['studio', 'library', 'vault'];

export const ALEXANDRIA_SECTIONS = [
  { id: 'library', name: 'Library', kind: 'pane', pane: 'library', blurb: 'Browse the shelves — every published book.' },
  { id: 'reader', name: 'Reader', kind: 'route', route: '/alexandria/artifact?id=survivors-playbook', blurb: 'Open the reader on the free house book.' },
  { id: 'studio', name: 'Studio', kind: 'pane', pane: 'studio', blurb: 'The author side — write and publish your book.' },
  { id: 'vault', name: 'Vault', kind: 'pane', pane: 'vault', blurb: 'Your reading shelf, saved books, and reader alias.' },
  { id: 'forge', name: 'Manuscript Forge', kind: 'route', route: '/manuscript-forge', blurb: 'Shape your words into a manuscript ready to share.' },
  { id: 'codex', name: 'Nexus Codex', kind: 'route', route: '/nexus-codex', blurb: 'The great book of Olympus — stories, lore, and knowledge.' },
  { id: 'programs', name: 'Programs', kind: 'anchor', pane: 'library', anchor: 'alexandria-programs', blurb: 'Every Alexandria-related program, in one directory.' },
];

/** Settled Alexandria economics. The author picks the price (free is
    allowed); no price is decided here. Checkout is NOT built yet —
    it waits on ID + Stripe — so a priced book cannot be bought yet
    and the page must say so plainly instead of implying a sale. */
export const ALEXANDRIA_ECONOMICS = {
  authorSharePct: 97,
  olympusSharePct: 3,
  transactionFeeUsd: 1,
  priceSetBy: 'author',
  checkout: 'not-built-yet',
  checkoutNote:
    'Checkout is not built yet — it waits on ID and Stripe. ' +
    'Authors set their own price and keep 97% (Olympus 3% + $1 per sale) once checkout opens.',
};

/** Which pane a ?section= deep link opens; anything unknown lands
    on the library, never on a dead pane. */
export function paneFromSectionParam(value) {
  const v = String(value || '').toLowerCase();
  return ALEXANDRIA_PANES.includes(v) ? v : 'library';
}

export function sectionHref(sectionId) {
  const s = ALEXANDRIA_SECTIONS.find((x) => x.id === sectionId);
  if (!s) return '/alexandria';
  if (s.kind === 'route') return s.route;
  if (s.kind === 'anchor') return `/alexandria?section=library#${s.anchor}`;
  return s.pane === 'library' ? '/alexandria' : `/alexandria?section=${s.pane}`;
}

/** One search across the whole program: the same query that filters
    the manuscript shelves also filters the programs directory, so a
    reader searching "museum" or "journal" finds the program, not an
    empty shelf. Empty query returns every group untouched. */
export function searchProgramGroups(groups, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return groups;
  return (groups || [])
    .map((group) => ({
      ...group,
      programs: (group.programs || []).filter((p) =>
        [p.name, p.blurb, p.route, group.title]
          .some((field) => String(field || '').toLowerCase().includes(q))),
    }))
    .filter((group) => group.programs.length > 0);
}

/** Does a manuscript row match the one search? Title, author, or
    category — the same fields the library filter has always used. */
export function bookMatchesQuery(book, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  return [book?.title, book?.author, book?.category]
    .some((field) => String(field || '').toLowerCase().includes(q));
}
