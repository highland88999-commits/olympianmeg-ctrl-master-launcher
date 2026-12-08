// tests/planet-lists-menus.test.mjs
// Planet lists in the MENUS (Merlin, Dec 5 ~20:54): "Clicking Jupiter
// should bring up a list like earth for choosing Jupiter 1 or Jupiter 2.
// Same logic for mars 1 and mars 2."
//
// Check-first finding: the hub ALREADY has both lists (Nov 15 —
// lib/planets/planet-choosers.js + app/page.jsx, pinned by
// tests/planet-choosers.test.mjs, verified in the live chunk). What had
// NO list was the menus: the Programs menu (components/SatelliteMenu.jsx)
// and the Concourse portal wall (components/ConcoursePortals.jsx) sent
// Jupiter / Mars straight to one world. This suite pins the menu lists:
//
//   Programs menu — Babel shape: the 'jupiter-2' row expands to
//     [Jupiter 1, Jupiter 2], the 'mars' row to [Mars 1, Mars 2].
//     Jupiter 1 has its own standalone route (/jupiter-1, helium mining);
//     Mars 1 still dives into the hub (planet: launch, no route);
//     Jupiter 2 / Mars 2 keep their standalone routes.
//   Program-menu search — Jupiter 1 / Mars 1 appear as results.
//   Portal wall — tapping the Jupiter 2 / Mars tile opens the hub
//     chooser (event on-hub, ?enter= deep link off-hub).
//   Hub — the menu's planet: launches run the exact hub handlers,
//     and ?enter=jupiter / ?enter=mars open the matching chooser.
//
// No invented routes: every route target in the lists exists on disk;
// Mars 1 has no route (in-hub dive only, like Earth 1); Jupiter 1 routes.
// Run: node --test tests/planet-lists-menus.test.mjs (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildMenuIndex, filterMenuIndex } from '../lib/menu-search.js';
import { PLANET_CHOOSERS } from '../lib/planets/planet-choosers.js';
import { SATELLITES } from '../lib/i18n/satellites.ts';
import { GOD_MENUS } from '../lib/god-menus.js';
import { PLANETS } from '../lib/god-orbits.js';
import { planetSeedFor } from '../lib/planets/planet-seeds.js';

const page = readFileSync('app/page.jsx', 'utf8');
const satMenu = readFileSync('components/SatelliteMenu.jsx', 'utf8');
const wall = readFileSync('components/ConcoursePortals.jsx', 'utf8');
const searchSrc = readFileSync('lib/menu-search.js', 'utf8');
const en = JSON.parse(readFileSync('lib/i18n/locales/en.json', 'utf8'));
const t = (k) => (typeof en[k] === 'string' ? en[k] : k);
const satIndex = new Map(SATELLITES.map((s) => [s.key, s]));

describe('menu search index (real behaviour, not regex)', () => {
  it('Jupiter 1 is a search result: kind satellite, route /jupiter-1, under jupiter-1', () => {
    const entries = buildMenuIndex({ t, satIndex });
    const j1 = entries.find((e) => e.key === 'jupiter-1');
    assert.ok(j1, 'Jupiter 1 missing from the menu search index');
    assert.equal(j1.kind, 'satellite');
    assert.equal(j1.route, '/jupiter-1');
    assert.equal(j1.satKey, 'jupiter-1');
    assert.equal(j1.name, 'Jupiter 1');
    assert.equal(j1.god, 'ARES');
  });

  it('Mars 1 is a search result: kind planet, planet:mars launch, under mars', () => {
    const entries = buildMenuIndex({ t, satIndex });
    const m1 = entries.find((e) => e.key === 'mars-1');
    assert.ok(m1, 'Mars 1 missing from the menu search index');
    assert.equal(m1.kind, 'planet');
    assert.equal(m1.route, 'planet:mars');
    assert.equal(m1.satKey, 'mars');
    assert.equal(m1.name, '🔴 Mars 1');
    assert.equal(m1.god, 'ARES');
  });

  it('searching "jupiter" offers Jupiter 1 + Jupiter 2; "mars" offers Mars, Mars 1, Mars 2', () => {
    const jGroups = filterMenuIndex('jupiter', { t, satIndex });
    const jNames = jGroups.flatMap((g) => g.results.map((r) => r.name));
    assert.ok(jNames.includes('Jupiter 1'), `jupiter search lacks Jupiter 1: ${jNames}`);
    assert.ok(jNames.some((n) => n === 'Jupiter 2'), `jupiter search lacks Jupiter 2: ${jNames}`);
    const mGroups = filterMenuIndex('mars', { t, satIndex });
    const mNames = mGroups.flatMap((g) => g.results.map((r) => r.name));
    assert.ok(mNames.includes('Mars'), `mars search lacks Mars: ${mNames}`);
    assert.ok(mNames.includes('🔴 Mars 1'), `mars search lacks Mars 1: ${mNames}`);
    assert.ok(mNames.includes('Mars 2'), `mars search lacks Mars 2: ${mNames}`);
  });

  it('no invented destinations: every index route is a real page or a planet: dive', () => {
    const entries = buildMenuIndex({ t, satIndex });
    for (const e of entries) {
      if (e.route.startsWith('planet:')) {
        const planet = e.route.slice('planet:'.length);
        if (planet === 'jupiter') {
          assert.ok(PLANETS.some((p) => p.key === 'jupiter'), 'jupiter dive needs an outer planet');
          assert.ok(planetSeedFor('jupiter'), 'jupiter dive needs a canonical seed');
        } else if (planet === 'mars') {
          assert.match(page, /setAppState\('mars_surface'\)/, 'mars dive needs the mars_surface realm');
        } else {
          assert.fail(`unknown planet dive: ${e.route}`);
        }
        continue;
      }
      if (e.route.startsWith('http')) continue;
      const path = e.route.split('?')[0].replace(/^\//, '');
      assert.ok(
        existsSync(`app/${path}/page.jsx`) || existsSync(`app/${path}.jsx`) || existsSync(`app/${path}`),
        `menu search route does not exist: ${e.route} (entry ${e.key})`,
      );
    }
  });

  it('the dive entries are the ONLY planet: launches — no other key smuggles one in', () => {
    const entries = buildMenuIndex({ t, satIndex });
    const dives = entries.filter((e) => e.route.startsWith('planet:'));
    // Jupiter 1 has its own route now (/jupiter-1) — only Mars 1 dives.
    assert.deepEqual(
      dives.map((e) => e.route).sort(),
      ['planet:mars'],
    );
  });
});

describe('Programs menu lists (components/SatelliteMenu.jsx)', () => {
  it('programsFor renders from PLANET_CHOOSERS — no second copy of the menu text', () => {
    assert.match(satMenu, /import \{ PLANET_CHOOSERS \} from '@\/lib\/planets\/planet-choosers';/);
    assert.match(satMenu, /const planetChooser = key === 'jupiter-2' \? PLANET_CHOOSERS\.jupiter/);
    assert.match(satMenu, /: key === 'mars' \? PLANET_CHOOSERS\.mars : null;/);
    assert.match(satMenu, /programs: planetChooser\.options\.map\(\(opt\) => \(\{/);
    assert.match(satMenu, /name: opt\.label,/);
    assert.match(satMenu, /sub: opt\.description,/);
    // The literal menu strings live only in the module, not the menu.
    assert.ok(!satMenu.includes('Choose your Jupiter'));
    assert.ok(!satMenu.includes('Choose your Mars'));
    assert.ok(!satMenu.includes('🪐 Jupiter 1'));
    assert.ok(!satMenu.includes('🔴 Mars 1'));
  });

  it('the Jupiter row names the planet, not one world', () => {
    assert.match(satMenu, /title: key === 'jupiter-2' \? 'Jupiter' : title,/);
  });

  it('dive rows ride planet: launches, route rows keep their standalone routes', () => {
    assert.match(satMenu, /route: opt\.target\.kind === 'route'/);
    assert.match(satMenu, /\? opt\.target\.route/);
    assert.match(satMenu, /`planet:\$\{opt\.target\.key\}`/);
    assert.match(satMenu, /: 'planet:mars',/);
  });

  it('the menu still launches every program through the one onLaunch path', () => {
    assert.match(satMenu, /onClick=\{\(\) => onLaunch\(p\.route, key, sat\.pos\)\}/);
    assert.match(satMenu, /onClick=\{\(\) => onLaunch\(r\.route, r\.satKey, r\.pos\)\}/);
  });
});

describe('hub launch wiring (app/page.jsx)', () => {
  it('handleMenuLaunch sends planet: dives to the exact hub handlers', () => {
    assert.match(page, /const handleMenuLaunch = \(route, key, pos\) => \{/);
    assert.match(page, /if \(route === 'planet:jupiter'\) \{\s*setIsMenuExpanded\(false\);\s*pickJupiter\(\{ target: \{ kind: 'planet', key: 'jupiter' \} \}\);/);
    assert.match(page, /if \(route === 'planet:mars'\) \{\s*setIsMenuExpanded\(false\);\s*pickMars\(\{ target: \{ kind: 'mars' \} \}\);/);
    assert.match(page, /launchPocketUniverse\(route, key, pos\);/);
    assert.match(page, /onLaunch=\{handleMenuLaunch\}/);
  });

  it('portal-wall planet-chooser event opens the matching hub chooser', () => {
    assert.match(page, /window\.addEventListener\('olympus:planet-chooser', handler\);/);
    assert.match(page, /const planet = e\?\.detail\?\.planet;/);
    assert.match(page, /if \(planet === 'jupiter'\) beginJupiterDive\(\);/);
    assert.match(page, /else if \(planet === 'mars'\) beginMarsDive\(\);/);
    assert.match(page, /window\.removeEventListener\('olympus:planet-chooser', handler\);/);
  });

  it('?enter=jupiter / ?enter=mars open the matching chooser on arrival', () => {
    assert.match(page, /const planetDeepLinkRef = useRef\(false\);/);
    assert.match(page, /if \(enter === 'jupiter'\) \{\s*planetDeepLinkRef\.current = true;\s*beginJupiterDive\(\);/);
    assert.match(page, /else if \(enter === 'mars'\) \{\s*planetDeepLinkRef\.current = true;\s*beginMarsDive\(\);/);
  });

  it('Earth wiring is untouched — chooser, deep link, Omega lamp all still there', () => {
    assert.match(page, /const chooseEarth1 = \(\) => \{/);
    assert.match(page, /new URLSearchParams\(window\.location\.search\)\.get\('enter'\) === 'earth'/);
    assert.ok(page.includes('Ω OMEGA PORTAL'), 'Earth chooser lost the Omega Portal lamp');
    assert.match(page, /aria-label="Choose your Earth"/);
  });
});

describe('portal wall lists (components/ConcoursePortals.jsx)', () => {
  it('tapping the Jupiter 2 / Mars tile opens the planet list, not a direct trip', () => {
    assert.match(wall, /if \(!isConcourseItem\(program\) && \(program\.key === 'jupiter-2' \|\| program\.key === 'mars'\)\) \{/);
    assert.match(wall, /const planet = program\.key === 'jupiter-2' \? 'jupiter' : 'mars';/);
    assert.match(wall, /window\.dispatchEvent\(new CustomEvent\('olympus:planet-chooser', \{ detail: \{ planet \} \}\)\);/);
    assert.match(wall, /window\.location\.href = `\/\?enter=\$\{planet\}`;/);
  });

  it('the intercept sits in enterProgram — the single funnel for both tap paths', () => {
    const enterIdx = wall.indexOf('const enterProgram = (program) => {');
    const interceptIdx = wall.indexOf("program.key === 'jupiter-2'");
    assert.ok(enterIdx !== -1 && interceptIdx > enterIdx, 'intercept must live inside enterProgram');
    assert.ok(interceptIdx < wall.indexOf('const reduced =', enterIdx), 'intercept must run before the travel branches');
  });

  it('only the two planet tiles are intercepted — every other portal still travels', () => {
    assert.match(wall, /if \(reduced\) \{\s*router\.push\(program\.route\);/);
    assert.match(wall, /setEntering\(program\);/);
  });
});

describe('no invented routes or registry entries', () => {
  it('every route target in the planet choosers exists on disk', () => {
    for (const chooser of Object.values(PLANET_CHOOSERS)) {
      for (const opt of chooser.options) {
        if (opt.target.kind !== 'route') continue;
        const path = opt.target.route.replace(/^\//, '');
        assert.ok(existsSync(`app/${path}/page.jsx`), `${opt.id} route missing: ${opt.target.route}`);
      }
    }
    assert.ok(existsSync('app/jupiter-2/page.jsx'), '/jupiter-2 route missing');
    assert.ok(existsSync('app/mars-2/page.jsx'), '/mars-2 route missing');
  });

  it('Jupiter 1 / Mars 1 have no routes and no registry entries — dives only, like Earth 1', () => {
    assert.ok(!existsSync('app/jupiter/page.jsx'), 'Jupiter 1 must not gain an invented /jupiter route');
    assert.ok(!existsSync('app/mars-1/page.jsx'), 'Mars 1 must not gain an invented /mars-1 route');
    assert.ok(!GOD_MENUS.some((m) => (m.satellites || []).includes('jupiter')), 'jupiter must not be a god-menu satellite (no route)');
    assert.equal(SATELLITES.find((s) => s.key === 'jupiter'), undefined, 'jupiter must not be in satellites.ts (no route)');
  });

  it('mars, jupiter-2, mars-2 stay exactly as they were (ARES / ARGUS, one menu each)', () => {
    for (const [key, route] of [['mars', '/mars'], ['jupiter-2', '/jupiter-2'], ['mars-2', '/mars-2']]) {
      const menus = GOD_MENUS.filter((m) => (m.satellites || []).includes(key));
      assert.equal(menus.length, 1, `${key} must live in exactly one god menu`);
      assert.equal(menus[0].god, 'ARES');
      const entry = SATELLITES.find((s) => s.key === key);
      assert.ok(entry, `${key} missing from satellites.ts`);
      assert.equal(entry.route, route);
    }
  });
});
