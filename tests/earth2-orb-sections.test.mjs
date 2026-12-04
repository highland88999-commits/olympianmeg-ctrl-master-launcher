// tests/earth2-orb-sections.test.mjs
// Earth 2 menu orbs (Merlin, Dec 4, 2026 — same treatment as ARES):
// one plain-circle orb per chamber menu section, tap to open + scroll,
// fold by header, all default open. The registry is the single source of
// truth: the dock and the shells both read it, so a section can never
// have an orb without a shell.
//
// Run: node --test tests/earth2-orb-sections.test.mjs (repo root).
// No browser, no network — source-level checks on the chamber page and
// the orb module (components/earth2/Earth2Sections.jsx), same pattern as
// tests/ares-sections-orbs.test.mjs.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');
const page = read('app/earth-2/page.jsx');
const mod = read('components/earth2/Earth2Sections.jsx');

const SECTION_IDS = [
  'powers', 'walk', 'airport', 'crossings', 'map', 'parcel',
  'forge', 'rent', 'land-sale', 'blueprints', 'exchange', 'dino-bay',
];

const regBlock = mod.match(/export const EARTH2_SECTIONS = \[([\s\S]*?)\n\];/);
const regIds = regBlock ? [...regBlock[1].matchAll(/id: '([^']+)'/g)].map((m) => m[1]) : [];
const regGlyphs = regBlock ? [...regBlock[1].matchAll(/glyph: (\w+)/g)].map((m) => m[1]) : [];
const regTitles = regBlock ? [...regBlock[1].matchAll(/title: '([^']+)'/g)].map((m) => m[1]) : [];
const regLabels = regBlock ? [...regBlock[1].matchAll(/label: '([^']+)'/g)].map((m) => m[1]) : [];
const regAnchors = regBlock ? [...regBlock[1].matchAll(/anchor: '([^']+)'/g)].map((m) => m[1]) : [];

describe('EARTH2_SECTIONS — the chamber menu registry', () => {
  it('the registry exists and has the 12 chamber sections, in page order, ids unique', () => {
    assert.ok(regBlock, 'EARTH2_SECTIONS registry must exist in the module');
    assert.deepEqual(regIds, SECTION_IDS);
    assert.equal(new Set(regIds).size, regIds.length, 'section ids must be unique');
  });

  it('every registry entry has a shell title, an orb label and a glyph', () => {
    assert.equal(regTitles.length, 12, 'every section needs a shell title');
    assert.equal(regLabels.length, 12, 'every section needs an orb label');
    assert.ok(regLabels.every((l) => l.length > 0 && l.length <= 12), 'orb labels stay short');
    assert.equal(regGlyphs.length, 12, 'every section needs a glyph component');
    const definedGlyphs = [...mod.matchAll(/const (Glyph\w+) = /g)].map((m) => m[1]);
    assert.ok(regGlyphs.every((g) => definedGlyphs.includes(g)),
      'every registry glyph must be defined in the module');
  });

  it('the two sections other code scrolls to keep their legacy ids', () => {
    assert.deepEqual(regAnchors, ['draculas-exchange', 'dinosaur-bay']);
    // The page still scrolls to those legacy ids — the shell owns them now.
    assert.ok(page.includes("getElementById('draculas-exchange')"));
    assert.ok(page.includes("getElementById('dinosaur-bay')"));
    assert.ok(page.includes('href="#draculas-exchange"'));
  });

  it('the world-HUD panels are NOT in the dock (they already collapse to orbs)', () => {
    for (const hud of ['controls', 'secondary', 'environmental']) {
      assert.ok(!regIds.includes(hud),
        `${hud} must not get a dock orb — E2Panel already orbs it`);
    }
  });
});

describe('Earth2Section shell + Earth2OrbDock — structure', () => {
  it('the module exports the registry, the shell, the dock and the anchor helper', () => {
    assert.ok(mod.includes('export const EARTH2_SECTIONS'));
    assert.ok(mod.includes('export function Earth2Section'));
    assert.ok(mod.includes('export function Earth2OrbDock'));
    assert.ok(mod.includes('export function earth2SectionAnchor'));
    assert.ok(page.includes("from '@/components/earth2/Earth2Sections'"));
    assert.ok(page.includes('EARTH2_SECTIONS, Earth2Section, Earth2OrbDock, earth2SectionAnchor'));
  });

  it('the shell folds by header and keeps the body mounted (hidden, not unmounted)', () => {
    assert.ok(mod.includes('aria-expanded={open}'), 'shell header reports open state');
    assert.ok(mod.includes('aria-controls={`earth2-body-${id}`}'), 'header controls its body');
    assert.ok(mod.includes("className={open ? '' : 'hidden'}"),
      'a folded section hides its body — it stays mounted so its state survives');
  });

  it('the dock renders one orb per registry entry (no orb without a shell)', () => {
    assert.ok(mod.includes('EARTH2_SECTIONS.map((s) =>'), 'dock maps the registry');
    assert.ok(mod.includes('data-section-orb={s.id}'), 'each orb names its section');
    assert.ok(mod.includes('onClick={() => onOpen(s.id)}'), 'tap opens the section');
  });

  it('every registry section is wrapped in the chamber page', () => {
    for (const id of SECTION_IDS) {
      assert.ok(page.includes(`sectionProps('${id}')`),
        `chamber page must wrap the ${id} section in an Earth2Section shell`);
    }
  });

  it('the chamber headings moved into the shells (no doubled titles)', () => {
    // The old h2 titles must be gone from the page — the shell renders them.
    for (const gone of [
      '🔓 EARTH 2 POWERS\n            </div>',
      '🚶 WALK THE PLANET\n              </h2>',
      '🌉 THE CROSSINGS &amp; THE WILD FLEET\n              </h2>',
      'THE PARCEL MAP\n              </h2>',
      'THE PARCEL</h2>',
      '🔥 THE GOLD FORGE\n              </h2>',
      '🚪 RENT — THE HOUSE RULE\n              </h2>',
      '🏷️ FIRST ROUND LAND SALE\n              </h2>',
      '📦 YOUR BLUEPRINT SHELF\n              </h2>',
      '🧛 DRACULA&rsquo;S EXCHANGE\n            </h2>',
    ]) {
      assert.ok(!page.includes(gone), `old h2 still present: ${gone.split('\n')[0]}`);
    }
  });

  it('all sections default open (the chamber looks as it did before the orbs)', () => {
    assert.ok(page.includes('EARTH2_SECTIONS.forEach((s) => { all[s.id] = true; })'),
      'openSections must start with every section open');
  });

  it('an orb opens its section and scrolls it into view', () => {
    assert.ok(page.includes('setOpenSections((prev) => ({ ...prev, [id]: true }))'),
      'opening a section sets it open');
    assert.ok(page.includes('document.getElementById(earth2SectionAnchor(id))'),
      'opening a section scrolls to its anchor');
  });
});
