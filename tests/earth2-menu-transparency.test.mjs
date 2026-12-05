// tests/earth2-menu-transparency.test.mjs
// TRANSPARENCY (Dec 4, 2026 — Merlin, from his phone screenshot):
// "make the background fully seen so make the sections fully
// transparent minus words, button borders, graphics and section
// borders" — for the WHOLE Earth 2 menu. The menu sections sat over
// the illustrated background art (public/images/earth2/
// earth2-menu-bg.webp) darkened by a page-level gradient scrim
// (black/70–85) and frosted by each card's own backdrop-blur-md;
// the cards' own fills were only 4–7% opacity, so removing them
// alone would have changed almost nothing visible. This round
// removed, in the menu only: every section-card fill + blur, every
// button/tag/row/notice fill inside the sections, and the scrim.
//
// These tests pin the result at the source level (the menu sits
// behind the signed-in gate, so no headless probe can reach it —
// the visual proof is Merlin's phone): no background fill or blur
// remains on any menu section or menu button, the borders/words/
// graphics are intact, and the only fills left are the explicit
// keep-list (map tiles + legend swatches, loading screens, the
// vehicle-picker modal, the orb dock, and the tiny HUD chips
// floating over the live 3D Dino Bay canvas — flagged, see below).
//
// Run: node --test tests/earth2-menu-transparency.test.mjs (repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');

const stripComments = (s) => s
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|\s)\/\/.*$/gm, '$1');

const page = stripComments(readFileSync(join(repo, 'app/earth-2/page.jsx'), 'utf8'));
const bay = stripComments(readFileSync(join(repo, 'components/earth2/DinosaurBay.jsx'), 'utf8'));
const sections = stripComments(readFileSync(join(repo, 'components/earth2/Earth2Sections.jsx'), 'utf8'));

// Every bg-* / hover:bg-* token left in a file. The menu must only
// ever contain keep-list tokens.
const bgTokens = (src) => {
  const found = new Set();
  for (const m of src.matchAll(/\b(?:hover:)?bg-[a-zA-Z0-9#/\[\].-]+/g)) found.add(m[0]);
  return found;
};

describe('Earth 2 menu — sections fully transparent (Dec 4)', () => {
  it('every section card is fill-free and blur-free (borders stay)', () => {
    // The className passed to each <Earth2Section ...> shell.
    const shells = [...page.matchAll(/<Earth2Section[^>]*className="([^"]*)"/g)]
      .map((m) => m[1]);
    assert.ok(shells.length >= 12,
      `expected 12 section shells, found ${shells.length}`);
    for (const cls of shells) {
      assert.ok(!cls.includes('bg-'),
        `section shell must carry no background fill: ${cls}`);
      assert.ok(!cls.includes('backdrop-'),
        `section shell must carry no backdrop blur: ${cls}`);
      assert.ok(cls.includes('rounded-') || cls === 'scroll-mt-6',
        `section shell must keep its rounded frame: ${cls}`);
    }
    // 11 of the 12 shells carry their own border in the passed
    // className; the 12th (dino-bay) passes only scroll-mt-6 — its
    // frame lives on DinosaurBay's own <section>, which must keep it.
    const bordered = shells.filter((c) => c.includes('border')).length;
    assert.ok(bordered >= 11,
      `expected 11 bordered shells, found ${bordered}`);
    assert.ok(bay.includes('border border-emerald-300/25'),
      'the Dino Bay inner section must keep its border');
  });

  it('the page-level gradient scrim is gone (it hid the background)', () => {
    assert.ok(!page.includes('bg-gradient-to-b from-black/70'),
      'the black/70–85 scrim over the background art must be gone');
    assert.ok(!page.includes('via-black/55'),
      'no part of the old scrim may survive');
  });

  it('no backdrop blur remains anywhere in the menu files', () => {
    assert.ok(!page.includes('backdrop-blur'),
      'page.jsx must have no backdrop blur left (it frosted the background)');
    assert.ok(!bay.includes('backdrop-blur'),
      'DinosaurBay.jsx must have no backdrop blur left');
  });

  it('only keep-list background tokens remain in page.jsx', () => {
    // Map tiles + legend swatches (graphics — the colour IS the info),
    // loading / signed-out screens, the menu-bg art reference, the
    // vehicle-picker modal. Everything else was a menu fill.
    const allowed = new Set([
      'bg-[#050310]', 'bg-[#0a1410]', 'bg-cover', 'bg-center',
      'bg-white/10', 'bg-purple-500/70', 'bg-emerald-300/[0.14]',
      'bg-white/30', 'bg-emerald-200/25', 'bg-sky-400', 'bg-violet-400',
      'bg-cyan-300', 'bg-emerald-400/25', 'hover:bg-emerald-400/40',
      'bg-black/70', 'bg-slate-900', 'bg-white/5', 'hover:bg-white/10',
    ]);
    for (const tok of bgTokens(page)) {
      assert.ok(allowed.has(tok),
        `unexpected background token left in the menu: ${tok} (not on the keep-list)`);
    }
  });

  it('only keep-list background tokens remain in DinosaurBay.jsx', () => {
    // The map viewport's own dark backdrop (a graphic container) and
    // the tiny HUD chips floating over the live 3D canvas — 10–11px
    // text over a moving scene. Those chips keep their fills, flagged
    // in STATE.md: proposed fix is a text-shadow, needs Merlin's word.
    const allowed = new Set([
      'bg-[#0a1410]', 'bg-black/45', 'bg-black/50', 'bg-amber-400/15',
    ]);
    for (const tok of bgTokens(bay)) {
      assert.ok(allowed.has(tok),
        `unexpected background token left in Dinosaur Bay: ${tok} (not on the keep-list)`);
    }
  });

  it('the rarity + status chips lost their fills (border + text carry the meaning)', () => {
    assert.ok(!page.includes('bg-white/5 text-zinc-200'),
      'common rarity chip must not keep its fill');
    assert.ok(!page.includes('bg-emerald-400/10 text-emerald-100'),
      'uncommon rarity chip must not keep its fill');
    assert.ok(!bay.includes('bg-emerald-300/10 text-emerald-100'),
      'placed status chip must not keep its fill');
  });
});

describe('Earth 2 menu — words, borders, graphics intact', () => {
  it('the section registry still has every title (the shells render them)', () => {
    for (const title of [
      'WALK THE PLANET', 'TYRRELL FIELD', 'THE PARCEL MAP',
      'THE GOLD FORGE', 'DRACULA’S EXCHANGE', 'DINOSAUR BAY',
    ]) {
      assert.ok(sections.includes(title), `registry must still list ${title}`);
    }
  });

  it('section body copy and button labels are untouched', () => {
    assert.ok(page.includes('1.4 km of Earth 2'),
      'walk section copy must be intact');
    assert.ok(page.includes('🚶 WALK THE PLANET'),
      'the walk button label must be intact (border + label stay)');
    assert.ok(page.includes('🌉 WALK THE PLANET'),
      'the crossings button label must be intact');
    assert.ok(bay.includes('🧛 Bring sacs to Dracula'),
      'the Dracula button label must be intact');
    assert.ok(page.includes('Castle Transylvania'),
      'walk section copy must be intact');
  });

  it('the background art is still referenced (it IS the background now)', () => {
    assert.ok(page.includes('earth2-menu-bg.webp'),
      'the menu background art must still load behind the sections');
  });

  it('the orb dock is untouched (out of scope for this round)', () => {
    assert.ok(sections.includes('bg-black/90'),
      'the orb dock keeps its own dark fill — this round does not touch it');
    assert.ok(sections.includes('backdrop-blur-md'),
      'the orb dock keeps its own blur');
    assert.ok(sections.includes('bg-emerald-400/15'),
      'the dock orbs keep their fills');
  });

  it('the map legend and parcel tiles keep their colours (graphics)', () => {
    assert.ok(page.includes("base = 'bg-sky-400'"),
      'own parcels must still read BLUE on the map');
    assert.ok(page.includes('🌿 Free Commons'),
      'the map legend must be intact');
  });
});
