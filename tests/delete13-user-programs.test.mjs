// Delete-13 execution + Earth renames + User Programs
// (Merlin Dec 26 2026). Run: node tests/delete13-user-programs.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  PLANET_PORTALS, PLACED_PORTAL_COUNT, RENDERABLE_PORTAL_COUNT,
  DELETE_BUCKET, DELETED_ROUTES, PLACED_NO_ROUTE, portalsOnPlanet,
} from '../lib/god-realms/planet-portals.js';
import { GOD_MENUS } from '../lib/god-menus.js';
import { categoryForGod, buildGodPortalGroups } from '../lib/portal-roster.js';
import {
  USER_PROGRAM_GODS, USER_PROGRAM_SLOTS, isUserProgramGod,
  normalizeProgramUrl, validateClaim, slotPortals,
  PORTAL_VIDEO_PROMPT_EXAMPLES,
} from '../lib/user-programs/programs.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };

// Delete-13 executed: routes gone, bucket empty, record kept.
ok(DELETE_BUCKET.length === 0, 'delete bucket executed/empty');
ok(DELETED_ROUTES.length === 13, '13 deleted routes recorded');
for (const route of DELETED_ROUTES) {
  ok(!existsSync(`app${route}/page.jsx`), `${route} route deleted`);
  ok(!PLANET_PORTALS.some((p) => p.placed.includes(route)),
    `${route} stands on no planet`);
}
// Shared Molly PIN gate survives (Yomi/Ares stand on it).
ok(existsSync('app/api/molly/gate/route.js'), 'molly PIN gate kept');

// Earth 4 renamed Earth 3: one Earth 3, no duplicate.
ok(existsSync('app/earth-3/page.jsx'), '/earth-3 route exists');
ok(!existsSync('app/earth-4/page.jsx'), '/earth-4 route gone');
const dionysus = portalsOnPlanet('Dionysus').map((p) => p.route);
ok(dionysus.filter((r) => r === '/earth-3').length === 1, 'one Earth 3 portal');
ok(!dionysus.includes('/earth-4'), 'no Earth 4 portal');
ok(!PLACED_NO_ROUTE.includes('/earth-3'), 'earth-3 no longer held');
const config = readFileSync('next.config.js', 'utf8');
ok(config.includes("source: '/earth-4'") && config.includes("destination: '/earth-3'"),
  '/earth-4 308s to /earth-3, no duplicate copy');

// Earth 1 on Hestia beside the Statue of Liberty.
const hestia = portalsOnPlanet('Hestia').map((p) => p.route);
ok(hestia.includes('/earth-1'), 'Earth 1 stands on Hestia');
ok(hestia.indexOf('/earth-1') === hestia.indexOf('/statue-of-liberty') + 1,
  'Earth 1 beside Statue of Liberty');
ok(existsSync('app/earth-1/page.jsx'), '/earth-1 door exists');
ok(readFileSync('app/page.jsx', 'utf8').includes("enter === 'earth1'"),
  'hub opens Earth 1 vehicle menu from the portal');
ok(PLACED_PORTAL_COUNT === 199, `placed 199 got ${PLACED_PORTAL_COUNT}`);
ok(RENDERABLE_PORTAL_COUNT === 198, `renderable 198 got ${RENDERABLE_PORTAL_COUNT}`);

// Categories Merlin assigned.
const cat = (god) => GOD_MENUS.find((m) => m.god === god)?.category;
ok(cat('ANNWN') === 'Water', 'Annwn = Water');
ok(cat('DUAT') === 'Help', 'Duat = Help');
ok(cat('NAV') === 'Renewal', 'Nav = Renewal');
ok(cat('ORUN') === 'News', 'Orun = News');
ok(cat('XIBALBA') === 'Insects', 'Xibalba = Insects');
for (const god of USER_PROGRAM_GODS) {
  ok(cat(god.toUpperCase()) === 'User Programs', `${god} = User Programs`);
  ok(categoryForGod(god) === 'User Programs', `${god} concourse category`);
  ok(isUserProgramGod(god), `${god} is a user-programs planet`);
}

// 14 claimable portals each, honest unclaimed state.
for (const god of USER_PROGRAM_GODS) {
  const slots = slotPortals(god, []);
  ok(slots.length === USER_PROGRAM_SLOTS, `${god} has 14 portals`);
  ok(slots.every((s) => !s.claimed && s.route === null && s.title === 'Add your link'),
    `${god} unclaimed portals open the gate, never a dead doorway`);
}
const claimed = slotPortals('Hades', [{
  god: 'Hades', slot: 3, title: 'My Game', url: 'https://example.com/game',
  media_url: 'https://example.com/face.mp4', media_kind: 'video',
}]);
ok(claimed[2].claimed && claimed[2].route === 'https://example.com/game'
  && claimed[2].mediaKind === 'video', 'claimed portal links out with its face');

// No duplicates: normalization + validation.
ok(normalizeProgramUrl('https://www.Example.com/game/?utm_source=x#top')
  === 'https://example.com/game', 'normalized link strips www/tracking/fragment');
ok(normalizeProgramUrl('http://example.com') === null, 'http link refused');
ok(normalizeProgramUrl('javascript:alert(1)') === null, 'javascript link refused');
ok(validateClaim({ god: 'Hades', slot: 15, title: 'X Game', url: 'https://example.com' }).ok === false,
  'slot past 14 refused');
ok(validateClaim({ god: 'Ares', slot: 1, title: 'X Game', url: 'https://example.com' }).ok === false,
  'non-user-program planet refused');
ok(validateClaim({ god: 'Plutus', slot: 1, title: 'X Game', url: 'https://example.com', mediaUrl: 'https://example.com/face.txt' }).ok === false,
  'non-media face refused');
ok(validateClaim({ god: 'Plutus', slot: 1, title: 'X Game', url: 'https://example.com', mediaUrl: 'https://example.com/face.webp' }).ok === true,
  'still face accepted');

// SQL written, not run: unique constraints carry no-duplicates.
const sql = readFileSync('supabase/user-programs.sql', 'utf8');
ok(sql.includes('unique (god, slot)'), 'SQL: one claim per slot');
ok(sql.includes('unique (normalized_url)'), 'SQL: no duplicate links');
ok(sql.includes('unique (owner_id, god)'), 'SQL: one portal per person per planet');
ok(sql.includes('enable row level security'), 'SQL: RLS deny-all');
ok(sql.includes('NOT RUN'), 'SQL file says not run');

// Muse portal-video prompt examples ride the gate.
ok(PORTAL_VIDEO_PROMPT_EXAMPLES.length >= 3, 'prompt examples present');
ok(PORTAL_VIDEO_PROMPT_EXAMPLES.every((p) => p.includes('Muse')), 'prompts address Muse');
const gate = readFileSync('components/god-realms/UserProgramGate.jsx', 'utf8');
ok(gate.includes('PORTAL_VIDEO_PROMPT_EXAMPLES'), 'gate shows prompt examples');
ok(gate.includes('USER_PROGRAMS_LOCKED_MESSAGE'), 'gate shows honest locked state');

// Concourse: user-program planets keep tabs under their category.
const groups = buildGodPortalGroups([]);
for (const god of USER_PROGRAM_GODS) {
  const g = groups.find((x) => x.god === god);
  ok(g && g.label === `User Programs · ${god}`, `${god} concourse tab`);
}

console.log(`delete13-user-programs PASS ${n}`);
