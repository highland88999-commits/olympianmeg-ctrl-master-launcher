// 293 floors, one per /x realm, grouped god planet sections
// (Merlin Dec 23 2026) — replaces the 100-floor system.
import assert from 'node:assert';
import { readdirSync, existsSync } from 'node:fs';
import { DIRECTORY } from '../lib/skyscraper/tower-directory.js';
import { REALM_ROUTES } from '../lib/skyscraper/realm-routes.js';
import { REALM_FLOOR_COPY } from '../lib/skyscraper/realm-floor-copy.js';
import {
  GOD_SECTIONS, REALM_FLOORS, REALM_FLOOR_COUNT, isRealmFloor,
  addressedDirectory, sectionsOnRealmFloor, sectionLayout,
  realmDestinations, groupedRealmFloors, addressEntry,
} from '../lib/skyscraper/realm-floors.js';
import { elevatorDestinations, searchDestinations } from '../lib/skyscraper/elevator.js';

let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Register matches the real top-level /x routes exactly.
const appRoutes = readdirSync(new URL('../app', import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory()
    && ['page.jsx', 'page.tsx', 'page.js', 'page.ts']
      .some((f) => existsSync(new URL(`../app/${d.name}/${f}`, import.meta.url))))
  .map((d) => d.name).sort();
ok(appRoutes.length === 293, `293 /x realms got ${appRoutes.length}`);
assert.deepEqual([...REALM_ROUTES].sort(), appRoutes); n++;

ok(REALM_FLOOR_COUNT === 293, '293 realm floors');
ok(new Set(REALM_FLOORS.map((r) => r.slug)).size === 293, 'one floor per realm, no duplicates');
ok(new Set(REALM_FLOORS.map((r) => r.floor)).size === 293, 'floor ids unique');
ok(REALM_FLOORS.every((r) => r.floor >= 101 && r.floor <= 393), 'ids 101-393');
ok(GOD_SECTIONS.length === 24, '24 god sections');
ok(Object.keys(REALM_FLOOR_COPY).length === 293, 'copy for 293 floors');
ok(REALM_ROUTES.every((slug) => REALM_FLOOR_COPY[slug]), 'every realm has title + description');
ok(REALM_FLOORS.every((r) => r.title && r.description), 'floors carry title + description');
ok(new Set(REALM_FLOORS.map((r) => r.title)).size === 293, 'titles unique');
ok(new Set(REALM_FLOORS.map((r) => r.description)).size === 293, 'descriptions unique');
ok(REALM_FLOORS.every((r) => r.title.length <= 42), 'titles short');
ok(REALM_FLOORS.every((r) => r.description.length >= 35 && r.description.length <= 110), 'descriptions short');
ok(REALM_FLOORS.every((r) => /[.!]$/.test(r.description)), 'descriptions complete sentences');
ok(!REALM_FLOORS.some((r) => /coming soon|under construction/i.test(`${r.title} ${r.description}`)), 'no placeholder copy');

// Grouped by god planet sections, every floor in exactly one.
const groups = groupedRealmFloors();
ok(groups.length === 24, '24 god groups');
ok(groups.reduce((a, g) => a + g.floors.length, 0) === 293, 'all floors grouped');
ok(groups.every((g) => g.floors.every((r) => r.god === g.god)), 'floors under their god');
// Floor ids run in god-group order.
const godOrder = REALM_FLOORS.map((r) => GOD_SECTIONS.findIndex((s) => s.god === r.god));
ok(godOrder.every((v, i) => i === 0 || v >= godOrder[i - 1]), 'ids grouped by god');

const addressed = addressedDirectory();
ok(addressed.length === DIRECTORY.length, 'every program addressed');
ok(addressed.every((e) => isRealmFloor(e.realmFloor)), 'every program on its realm floor');
const bc = addressed.find((e) => e.route === '/british-columbia');
ok(bc.realmName === 'British Columbia' && bc.realmGod === 'Artemis', `BC own floor, Artemis section: ${bc.address}`);
const ares = addressed.find((e) => e.route === '/god-realm/ares');
ok(ares.realmName === 'Ares' && ares.realmGod === 'Ares', 'god realm own floor in own section');
ok(addressEntry({ floor: 1, name: 'Bug Reports', route: '/admin/bug-reports' }).realmRoute === '/wallet',
  'admin alias to wallet realm');

// Hall: programs divided into god wedges on their realm floor.
for (const r of [REALM_FLOORS[0], REALM_FLOORS[150], REALM_FLOORS[292]]) {
  const sections = sectionsOnRealmFloor(r.floor);
  ok(sections.length === 24, `${r.name} hall 24 wedges`);
  ok(sections.some((s) => s.entries.some((e) => e.route === r.route)),
    `${r.name} own portal in hall`);
  ok(sectionLayout(r.floor).length === 24, `${r.name} wedge layout`);
}

// Elevator: Ground + 293 realm floors + flame + Miles.
const dest = elevatorDestinations(0);
ok(dest.length === 296, `296 destinations got ${dest.length}`);
ok(dest.filter((d) => d.sections === 24).length === 293, '293 realm destinations');
ok(!dest.some((d) => d.floor >= 1 && d.floor <= 98), 'no old suite/god/world floors');
ok(searchDestinations('atlantis', 0).some((d) => d.route === '/atlantis'), 'realm search');
ok(searchDestinations('ares section', 0).length >= 20, 'god section search');
ok(dest.filter((d) => d.sections === 24).every((d) => d.title && d.description), 'elevator copy all floors');
ok(searchDestinations('true size underneath', 0).some((d) => d.route === '/british-columbia'), 'description search');
ok(addressEntry({ floor: 9, name: 'British Columbia', route: '/british-columbia' }).realmDescription.includes('true size'), 'address copy');
ok(realmDestinations(103).find((d) => d.floor === 103).current, 'current marked');


// Realm graphics main look + 9 sun types god-section accent.
const { REALM_FLOOR_GRAPHICS, GOD_SECTION_SUN, sunForGodSection } =
  await import('../lib/skyscraper/realm-floor-graphics.js');
const { STAR_TEXTURES } = await import('../lib/stars/textures.js');
const { hallTheme } = await import('../lib/skyscraper/tower-halls.js');
const fs = await import('node:fs');
ok(Object.keys(REALM_FLOOR_GRAPHICS).length === 293, 'graphics every realm');
ok(REALM_FLOORS.every((r) => r.graphics && r.sun), 'floor graphics+sun');
for (const [slug, g] of Object.entries(REALM_FLOOR_GRAPHICS)) {
  if (g.kind === 'realm-procedural') { ok(!!g.pattern, `${slug} pattern`); continue; }
  for (const k of ['sky','ground','centre','border'])
    ok(fs.existsSync(new URL(`../public${g[k]}`, import.meta.url)), `${slug} ${k} exists`);
}
const kinds = {};
for (const g of Object.values(REALM_FLOOR_GRAPHICS)) kinds[g.kind] = (kinds[g.kind]||0)+1;
ok(kinds['menu-art'] === 238 && kinds['catalog-art'] === 37 && kinds['realm-procedural'] === 18,
  `graphics kinds ${JSON.stringify(kinds)}`);
ok(STAR_TEXTURES.length === 9, '9 sun types');
ok(Object.keys(GOD_SECTION_SUN).length === 24, 'sun every god section');
ok(new Set(Object.values(GOD_SECTION_SUN)).size === 9, 'all 9 suns used');
ok(GOD_SECTIONS.every((s) => sunForGodSection(s.god).file.startsWith('/textures/stars/')), 'sun files');
for (const r of REALM_FLOORS) {
  const t = hallTheme(r.floor);
  ok(t.graphics === r.graphics && t.sun === r.sun, `${r.slug} hall realm graphics + sun accent`);
  ok(!String(t.sky||'').includes('god-planets') || String(t.sky).includes(`/${r.slug}-`), `${r.slug} realm art main look`);
}
ok(sectionLayout(REALM_FLOORS[0].floor).every((s) => s.sun && s.sun.color), 'wedge suns');
console.log(`realm-floors PASS ${n} checks`);
