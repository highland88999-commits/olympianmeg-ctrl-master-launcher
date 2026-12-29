// Merlin Dec 29 2026: Earth click opens the Earth menu where
// you are (skyscraper + hub, one shared list); flame -> /hub.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { EARTH_MENU_SECTIONS, EARTH_MENU_ENTRIES } from '../lib/planets/earth-menu.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

describe('Earth menu law', () => {
  it('Merlin order: Earth versions, other planets, moons, solar creation', () => {
    assert.deepEqual(EARTH_MENU_SECTIONS.map((s) => s.id),
      ['earth-versions', 'other-planets', 'moons', 'solar-creation']);
    assert.deepEqual(EARTH_MENU_SECTIONS[0].entries.map((e) => e.route),
      ['/earth-1', '/earth-2', '/earth-3']);
    assert.ok(EARTH_MENU_SECTIONS[1].entries.some((e) => e.route === '/mars-2'));
    assert.ok(EARTH_MENU_SECTIONS[1].entries.some((e) => e.route === '/jupiter-2'));
    assert.deepEqual(EARTH_MENU_SECTIONS[2].entries.map((e) => e.route),
      ['/moon', '/mars-moon']);
    assert.equal(EARTH_MENU_SECTIONS[3].entries[0].route, '/solar-suite');
  });
  it('no dead portals: every entry a route, ids unique', () => {
    const ids = new Set();
    for (const e of EARTH_MENU_ENTRIES) {
      assert.match(e.route, /^\//);
      assert.ok(!ids.has(e.id), e.id); ids.add(e.id);
    }
  });
  it('skyscraper: plaza Earth opens menu in place, flame to /hub', () => {
    const plaza = read('app/skyscraper/components/PlazaEarth.jsx');
    assert.match(plaza, /openEarthMenu/);
    assert.doesNotMatch(plaza, /diveToHub|PLAZA_EARTH_ROUTE/);
    const ext = read('app/skyscraper/components/Exterior.jsx');
    assert.match(ext, /<PlazaEarth onActivate=\{onEarthActivate\} \/>/);
    assert.match(ext, /<EternalFlame[^>]*onActivate=\{onFlameActivate\}/);
    const page = read('app/skyscraper/page.jsx');
    assert.match(page, /<EarthMenu/);
    assert.match(page, /hubRouteForHearth/);
  });
  it('hub: same EarthMenu, Earth 1 keeps in-hub vehicle door', () => {
    const hub = read('app/page.jsx');
    assert.match(hub, /<EarthMenu/);
    assert.match(hub, /entry\.id === 'earth-1'\) chooseEarth1\(\)/);
    assert.match(hub, /chooseOmegaPortal/);
  });
});
