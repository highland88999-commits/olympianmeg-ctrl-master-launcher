// tests/attractions-complex.test.mjs
// Pins: Coney Island has its own portal gate in the Attractions
// Complex (Merlin, Dec 25 2026), every portal route is unique
// (his next link batch appends rows; duplicates cannot stage),
// gates spread evenly at any count, and every scene surface
// wears a graphic wrap mirrored in every edge.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ATTRACTION_PORTALS,
  ATTRACTIONS_SCENE_WRAPS,
  portalAngle,
  portalByRoute,
} from '../lib/attractions-complex/portals.js';

let pass = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pass += 1; };

const coney = portalByRoute('/coney-island');
ok(coney, 'Coney Island portal registered');
ok(coney.name === 'Coney Island', 'Coney Island named in plain English');
ok(existsSync(new URL('../app/coney-island/', import.meta.url)), 'Coney Island route exists on disk');

const routes = ATTRACTION_PORTALS.map((p) => p.route);
ok(new Set(routes).size === routes.length, 'no duplicate portal routes');
const keys = ATTRACTION_PORTALS.map((p) => p.key);
ok(new Set(keys).size === keys.length, 'no duplicate portal keys');
for (const expected of ['/rollercoaster', '/merry-go-round', '/water-slide', '/hall-of-mirrors', '/coney-island']) {
  ok(routes.includes(expected), `register carries ${expected}`);
}
for (const p of ATTRACTION_PORTALS) {
  ok(p.name && p.icon && p.color, `${p.route} has name, icon and accent`);
  ok(p.wrap && existsSync(new URL(`../public${p.wrap}`, import.meta.url)), `${p.route} wrap on disk: ${p.wrap}`);
}

// Gates re-spread evenly whatever Merlin's next list grows to.
ok(portalAngle(0, 5) === 0, 'first gate at 0 degrees');
ok(portalAngle(1, 5) === 72, 'five gates spread 72 degrees apart');
ok(portalAngle(4, 5) === 288, 'fifth gate at 288 degrees');
ok(portalAngle(3, 12) === 90, 'twelve gates spread 30 degrees apart');
ok(portalAngle(0, 0) === 0, 'empty register is safe');

for (const [slot, wrap] of Object.entries(ATTRACTIONS_SCENE_WRAPS)) {
  const files = Array.isArray(wrap) ? wrap : [wrap];
  for (const file of files) {
    ok(existsSync(new URL(`../public${file}`, import.meta.url)), `scene wrap ${slot} on disk: ${file}`);
  }
}

const page = readFileSync(new URL('../app/attractions-complex/page.jsx', import.meta.url), 'utf8');
ok(page.includes("from '@/lib/attractions-complex/portals'"), 'page imports the portal register');
ok(page.includes('portalAngle(index, ATTRACTIONS.length)'), 'gates spread from the register count');
ok(page.includes('routerRef.current.push(portal.route)'), 'gate tap opens the registered route');
ok(page.includes('router.push(a.route)'), 'list button opens the registered route');
ok(page.includes('[p.mesh, p.doorway, p.ped]'), 'ring, doorway and pedestal all enter');
ok(page.includes('MirroredRepeatWrapping'), 'wraps mirrored in every edge');
ok(page.includes('emissiveMap'), 'wraps glow with themselves');
ok(page.includes('ATTRACTIONS_SCENE_WRAPS.sky'), 'skyline dome wrapped');
ok(page.includes('ATTRACTIONS_SCENE_WRAPS.midway'), 'midway ground wrapped');
ok(page.includes('ATTRACTIONS_SCENE_WRAPS.monument'), 'monument wrapped');
ok(page.includes('ATTRACTIONS_SCENE_WRAPS.titleLetters'), 'title letters filled with the graphic');
ok(page.includes('backgroundClip'), 'letter fill clipped to the letters');
ok(page.includes('url(${a.wrap})'), 'buttons wear each ride wrap');
// Zero bare flat-colour mesh surfaces left in the scene.
ok(!/Mesh(Basic|Standard)Material\(\{ color:/.test(page), 'no bare flat-colour mesh materials');
ok(!page.includes('coming soon'), 'no placeholder copy');

console.log(`attractions-complex PASS ${pass}`);
