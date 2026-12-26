// Batch 2 undecided queue (Merlin Dec 26 2026): placements,
// Heaven rename, PIN locks, Code Editor rename, deletions.
// Run: node --test tests/undecided-placements.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PLANET_PORTALS, DELETE_BUCKET, UNDECIDED_BUCKET,
  planetDisplayName, planetHoldingRoute, portalsOnPlanet,
} from '../lib/god-realms/planet-portals.js';
import {
  DIRECTORY_PLANETS, chosenPlanetPortal, searchPrograms,
} from '../lib/skyscraper/floor-directory.js';
import { ALEXANDRIA_PROGRAMS } from '../lib/alexandria/programs.js';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const exists = (rel) => fs.existsSync(new URL(`../${rel}`, import.meta.url));

test('placements: Yomi, Heaven, Utilities, Hell exact', () => {
  assert.deepEqual(portalsOnPlanet('Yomi').map((p) => p.route),
    ['/ad-spaces', '/miles-vault', '/hive', '/olympus-energy', '/ares',
     '/oblivion', '/data-management', '/housing-architecture',
     '/nv2-video-library', '/hephaestus', '/blueprint-protocol',
     '/architectural-legacy']);
  assert.deepEqual(portalsOnPlanet('Kur').map((p) => p.route),
    ['/maya-sky', '/tir-na-nog', '/tlalocan', '/aaru', '/elysium',
     '/orun', '/svarga', '/takamagahara', '/valhalla', '/vyraj',
     '/tiangong', '/mount-olympus', '/olympus']);
  const utilities = portalsOnPlanet('Utilities');
  assert.equal(utilities.length, 14, 'Utilities at cap with Code Editor');
  assert.equal(utilities.at(-1).route, '/forge');
  assert.equal(utilities.at(-1).title, 'Code Editor');
  assert.equal(planetHoldingRoute('/oracle'), null, 'oracle held by cap');
  assert.equal(planetHoldingRoute('/ghost-rider').god, 'Hell');
  // Batch 4: /the-afterlife joins Hell as the 14th, at the cap.
  assert.equal(portalsOnPlanet('Hell').length, 14);
  assert.equal(planetHoldingRoute('/the-afterlife').god, 'Hell');
  for (const entry of PLANET_PORTALS) {
    assert.ok(entry.placed.length <= 14, `${entry.god} over cap`);
  }
});

test('staging-artifact sync landed, nothing duplicated', () => {
  const sync = {
    '/communiverse': 'Annwn', '/auction-house': 'Aphrodite',
    '/attractions-complex': 'Hestia', '/ice-monster': 'Hestia',
    '/mars-moon': 'Hestia', '/planet-x': 'Hestia', '/erebus': 'Hestia',
    '/saber-forge': 'Hephaestus', '/sound-studio': 'Hephaestus',
    '/oblivion': 'Yomi',
  };
  for (const [route, god] of Object.entries(sync)) {
    assert.equal(planetHoldingRoute(route)?.god, god, route);
  }
  assert.equal(planetHoldingRoute('/mars'), null, 'mars held: Dionysus full');
  assert.equal(planetHoldingRoute('/skyscraper'), null, 'landing house unplaced');
  assert.equal(planetHoldingRoute('/liquid-gold'), null, 'liquid gold unplaced');
  assert.equal(planetHoldingRoute('/apollo-realm'), null, 'apollo-realm ignored');
});

test('Kur planet renamed Heaven, id and route stable', () => {
  assert.equal(planetDisplayName('Kur'), 'Heaven');
  const kur = PLANET_PORTALS.find((p) => p.god === 'Kur');
  assert.equal(kur.name, 'Heaven');
  assert.equal(kur.slug, 'kur');
  assert.equal(kur.realmRoute, '/god-realm/kur');
  const planet = DIRECTORY_PLANETS.find((p) => p.god === 'Kur');
  assert.equal(planet.name, 'Heaven');
  assert.equal(planet.index, 15, 'planet number 16');
  assert.equal(chosenPlanetPortal('Kur', 150).label, 'HEAVEN PLANET');
  assert.ok(searchPrograms('heaven').some((h) => h.god === 'Kur'));
  assert.ok(searchPrograms('maya').some((h) => h.godName === 'Heaven'));
  assert.ok(exists('app/kur/page.jsx'), '/kur realm itself untouched');
});

test('PIN locks reuse the Ares door, no passcode in client', () => {
  const gate = read('components/PinGate.jsx');
  assert.ok(gate.includes("fetch('/api/molly/gate'"), 'same server check as Ares');
  assert.ok(gate.includes("'ares-unlocked'"), 'same tab flag as Ares');
  const realm = read('components/god-realms/GodRealmPage.jsx');
  assert.ok(realm.includes("god === 'Yomi'") && realm.includes('<PinGate'));
  const gold = read('app/liquid-gold/page.jsx');
  assert.ok(gold.includes('<PinGate') && gold.includes('LiquidGoldInner'));
});

test('deleted entry points gone, neighbours alive', () => {
  for (const slug of ['tools', 'styx', 'mount-doom', 'lightning-bolt']) {
    assert.equal(exists(`app/${slug}/page.jsx`), false, slug);
    assert.equal(planetHoldingRoute(`/${slug}`), null, slug);
    assert.ok(!DELETE_BUCKET.includes(`/${slug}`), slug);
    assert.ok(!UNDECIDED_BUCKET.includes(`/${slug}`), slug);
  }
  // Programs /tools linked and Middle-earth's own Mount Doom stay.
  assert.ok(exists('app/forge/page.jsx') && exists('app/terminal/page.jsx'));
  assert.ok(read('app/middle-earth/landmarks.js').includes("'mount-doom'"));
  assert.ok(exists('lib/tools/registry.js'), 'holoframe still uses the registry');
});

test('playbook in Alexandria, air hockey via Sports Complex', () => {
  assert.ok(ALEXANDRIA_PROGRAMS.some((p) => p.route === '/playbook'));
  assert.ok(read('app/sports-complex/page.jsx').includes("'air-hockey'"));
  assert.ok(exists('app/air-hockey/page.jsx'), 'route alive for Sports Complex');
  assert.ok(!read('lib/god-menus.js').includes("'air-hockey'"),
    'no standalone god-menu listing');
  assert.ok(read('app/hermes/page.jsx').includes('muse-referral'),
    'muse-referral stays in hermes');
});
