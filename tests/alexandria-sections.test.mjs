// tests/alexandria-sections.test.mjs
// Pins: Alexandria is ONE program — one shell nav over existing
// sections only, Studio + Vault mounted as components (no iframes),
// one search across manuscripts + programs, deep-linkable panes,
// and the honest checkout gap (97/3 + $1, author sets price,
// checkout not built yet, no price decided here).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ALEXANDRIA_SECTIONS,
  ALEXANDRIA_PANES,
  ALEXANDRIA_ECONOMICS,
  paneFromSectionParam,
  sectionHref,
  searchProgramGroups,
  bookMatchesQuery,
} from '../lib/alexandria/sections.js';
import { ALEXANDRIA_PROGRAM_GROUPS } from '../lib/alexandria/programs.js';

let pass = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pass += 1; };

// Shell sections: exactly the existing pieces, none dead.
ok(ALEXANDRIA_SECTIONS.map((s) => s.id).join(',') === 'library,reader,studio,vault,forge,codex,programs',
  'shell sections are library/reader/studio/vault/forge/codex/programs');
// Floor Directory list 35: the Alexandria programs are exactly
// Manuscript Forge, Publisher Studio, Nexus Codex — all three in
// the shell (Studio as its pane, Forge + Codex as their routes).
ok(sectionHref('forge') === '/manuscript-forge', 'Manuscript Forge section opens its route');
ok(sectionHref('codex') === '/nexus-codex', 'Nexus Codex section opens its route');
ok(ALEXANDRIA_SECTIONS.find((s) => s.id === 'studio').pane === 'studio',
  'Publisher Studio section is the studio pane');
for (const s of ALEXANDRIA_SECTIONS) {
  ok(s.name && s.blurb, `${s.id} has plain-English name and blurb`);
  if (s.kind === 'pane' || s.kind === 'anchor') {
    ok(ALEXANDRIA_PANES.includes(s.pane), `${s.id} opens a real pane`);
  }
  if (s.kind === 'route') {
    const dir = new URL(`../app${s.route.split('?')[0]}/`, import.meta.url);
    ok(existsSync(dir), `${s.id} route exists on disk: ${s.route}`);
  }
}
ok(sectionHref('studio') === '/alexandria?section=studio', 'studio deep link');
ok(sectionHref('vault') === '/alexandria?section=vault', 'vault deep link');
ok(sectionHref('library') === '/alexandria', 'library is the program home');
ok(sectionHref('nope') === '/alexandria', 'unknown section lands on library, never dead');
ok(paneFromSectionParam('vault') === 'vault', 'pane from param: vault');
ok(paneFromSectionParam('STUDIO') === 'studio', 'pane from param: case-insensitive');
ok(paneFromSectionParam('checkout') === 'library', 'unknown pane falls back to library');
ok(paneFromSectionParam(null) === 'library', 'no param opens library');

// Economics: settled split, author price, honest checkout gap.
ok(ALEXANDRIA_ECONOMICS.authorSharePct === 97, 'author keeps 97%');
ok(ALEXANDRIA_ECONOMICS.olympusSharePct === 3, 'Olympus 3%');
ok(ALEXANDRIA_ECONOMICS.transactionFeeUsd === 1, '$1 transaction fee');
ok(ALEXANDRIA_ECONOMICS.priceSetBy === 'author', 'author picks the price');
ok(ALEXANDRIA_ECONOMICS.checkout === 'not-built-yet', 'checkout honestly not built yet');
ok(/ID and Stripe/.test(ALEXANDRIA_ECONOMICS.checkoutNote), 'checkout note names the real gate');

// One search across manuscripts + programs.
ok(searchProgramGroups(ALEXANDRIA_PROGRAM_GROUPS, '') === ALEXANDRIA_PROGRAM_GROUPS,
  'empty search shows every program');
const museum = searchProgramGroups(ALEXANDRIA_PROGRAM_GROUPS, 'museum');
ok(museum.length === 1 && museum[0].programs.length === 1
  && museum[0].programs[0].route === '/museum', 'search finds the Museum program');
ok(searchProgramGroups(ALEXANDRIA_PROGRAM_GROUPS, 'zzzz-no-match').length === 0,
  'no-match search is honestly empty');
ok(bookMatchesQuery({ title: 'The Survivors Playbook', author: 'Merlin' }, 'survivors'),
  'book search matches title');
ok(bookMatchesQuery({ title: 'X', author: 'Merlin Ambros' }, 'ambros'),
  'book search matches author');
ok(!bookMatchesQuery({ title: 'X', author: 'Y', category: 'Z' }, 'museum'),
  'book search does not fake a match');
ok(bookMatchesQuery({ title: 'X' }, ''), 'empty book search shows all');

// The page itself: mounted components, no iframe fragmentation.
const page = readFileSync(new URL('../app/alexandria/page.tsx', import.meta.url), 'utf8');
ok(!page.includes('<iframe'), 'no iframes left in Alexandria');
ok(page.includes("import('@/app/publisher-studio/page')"), 'Studio mounts as a component');
ok(page.includes("import('@/components/profile/ReaderVault')"), 'Reader Vault mounts as a component');
ok(page.includes('ALEXANDRIA_SECTIONS.map'), 'one shell nav renders every section');
ok(page.includes('searchProgramGroups(ALEXANDRIA_PROGRAM_GROUPS, searchQuery)'),
  'one search filters the programs directory');
ok(page.includes('bookMatchesQuery(b, query)'), 'same search filters the shelves');
ok(page.includes('paneFromSectionParam'), 'deep-linked section opens its pane');
ok(page.includes('Checkout not built yet'), 'priced books say checkout is not built yet');
ok(page.includes('ALEXANDRIA_ECONOMICS.checkoutNote'), 'directory carries the honest checkout note');

const artifact = readFileSync(new URL('../app/alexandria/artifact/page.tsx', import.meta.url), 'utf8');
ok(artifact.includes('href="/alexandria?section=vault"'), 'reader My Shelf opens the unified Vault');
ok(!artifact.includes('#reader-shelf'), 'dead reader-shelf anchor is gone');

const studio = readFileSync(new URL('../app/publisher-studio/page.tsx', import.meta.url), 'utf8');
ok(studio.includes('.forge-wrapper > header'), 'studio header CSS is scoped for mounting');
ok(!/^\s*header \{/m.test(studio), 'no bare global header rule left in studio');

console.log(`alexandria-sections PASS ${pass}`);
