// Concourse portals organized exactly as the god planets
// (Merlin, Dec 26 2026): category title + god name tabs from
// the placement register (one source of truth, no duplicate
// register), alphabetical inside each god.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  buildGodPortalGroups, flattenGodPortalGroups, categoryForGod,
} from '../lib/portal-roster.js';
import { PLANET_PORTALS, RENDERABLE_PORTAL_COUNT } from '../lib/god-realms/planet-portals.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

// Roster stand-in: a few registry cards + one unplaced + Earth 2.
const roster = [
  { key: 'chess', route: '/chess', section: 'GAMES', title: 'Chess', subtitle: '' },
  { key: 'earth-2', route: '/earth-2', section: 'OBSERVATORY', title: 'Earth 2', subtitle: '' },
  { key: 'luge', route: '/luge', section: 'GAMES', title: 'Luge', subtitle: '' },
];
const groups = buildGodPortalGroups(roster);

// All 24 god planets present, each labelled Category · God.
const godGroups = groups.filter((g) => g.id !== 'unplaced');
ok(godGroups.length === 24, `24 god tabs got ${godGroups.length}`);
for (const g of godGroups) {
  ok(g.label === `${g.category} · ${g.god}`, `label ${g.label}`);
  ok(g.category && g.god, 'category + god present');
}
ok(groups.some((g) => g.label === 'Battle & Competition · Ares'), 'Ares category tab');
ok(groups.some((g) => g.label === 'Heaven Realms · Heaven'), 'Heaven tab (Kur renamed)');
ok(categoryForGod('Kur') === 'Heaven Realms', 'Kur category follows rename');
ok(categoryForGod('Ares') === 'Battle & Competition', 'category from god menus');

// Tabs ordered category A-Z, then god A-Z.
const keys = godGroups.map((g) => `${g.category}|${g.god}`);
ok(JSON.stringify(keys) === JSON.stringify([...keys].sort((a, b) => a.localeCompare(b))),
  'tabs category/god alphabetical');

// Exactly the register's renderable placements, each once,
// alphabetical by title inside every god.
const placed = godGroups.flatMap((g) => g.items);
ok(placed.length === RENDERABLE_PORTAL_COUNT,
  `placed cards ${placed.length} == register ${RENDERABLE_PORTAL_COUNT}`);
ok(new Set(placed.map((p) => p.route)).size === placed.length, 'no duplicate portal');
for (const entry of PLANET_PORTALS) {
  const g = godGroups.find((x) => x.god === entry.name);
  ok(g, `${entry.name} tab exists`);
  const want = entry.portals.map((p) => p.route).sort();
  const got = g.items.map((p) => p.route).sort();
  ok(JSON.stringify(want) === JSON.stringify(got), `${entry.name} exactly its register portals`);
  const titles = g.items.map((p) => p.title);
  ok(JSON.stringify(titles) === JSON.stringify(
    [...titles].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))),
  `${entry.name} alphabetical within`);
}
// Heaven realms alphabetical (artifact rows order in Concourse).
const heaven = godGroups.find((g) => g.god === 'Heaven');
ok(heaven.items.length === 13, 'Heaven 13 portals');
ok(heaven.items[0].title <= heaven.items[1].title, 'Heaven starts alphabetical');

// Empty planets keep honest 0 tabs.
for (const god of ['Hades', 'Mictlan', 'Naraka', 'Plutus']) {
  const g = godGroups.find((x) => x.god === god);
  ok(g && g.items.length === 0, `${god} empty tab present`);
}

// Unplaced stays reachable, alphabetical, last.
const unplaced = groups[groups.length - 1];
ok(unplaced.id === 'unplaced' && unplaced.label === 'Awaiting Sorting · Unplaced', 'unplaced last');
ok(unplaced.items.some((p) => p.route === '/luge'), 'unplaced program reachable');

// Signed-out: Earth 2 card is never synthesized.
const signedOut = buildGodPortalGroups(roster.filter((p) => p.route !== '/earth-2'));
ok(!flattenGodPortalGroups(signedOut).some((p) => p.route === '/earth-2'),
  'Earth 2 not synthesized signed-out');
ok(flattenGodPortalGroups(groups).some((p) => p.route === '/earth-2'),
  'Earth 2 present when roster carries it');

// No duplicate register: helper reads PLANET_PORTALS, panel
// contains no placement list of its own.
const rosterSrc = readFileSync(new URL('../lib/portal-roster.js', import.meta.url), 'utf8');
ok(rosterSrc.includes("from './god-realms/planet-portals.js'"), 'reuses placement register');
const panel = readFileSync(new URL('../components/ConcoursePortals.jsx', import.meta.url), 'utf8');
ok(panel.includes('buildGodPortalGroups(programs)'), 'panel derives god groups');
ok(panel.includes('g.label'), 'panel tabs wear category · god');
ok(!panel.includes('SECTION_ORDER'), 'old section tabs gone from panel');
ok(panel.includes('this planet is empty'), 'empty planet honest copy');

console.log(`concourse-god-organization PASS ${n}`);
