// Main elevator system (Merlin Dec 25 2026): portal clear
// + Merlin's placements register, floor directory carousel
// law, omega floors with exactly one chosen-planet portal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PLANET_PORTALS, PLANET_PORTAL_MAX, PLACED_NO_ROUTE,
  PLACED_PORTAL_COUNT, RENDERABLE_PORTAL_COUNT,
  DELETE_BUCKET, UNDECIDED_BUCKET,
  planetHoldingRoute, portalsOnPlanet,
} from '../lib/god-realms/planet-portals.js';
import { godRealmPortals, godRealmPortalLayout } from '../lib/god-realms/portal-media.js';
import {
  DIRECTORY_PLANETS, DIRECTORY_SPECIALS, OMEGA_WALL,
  carouselIndexForGod, chosenPlanetPortal, classifyGesture,
  omegaLayout, rollCarousel, searchPrograms,
} from '../lib/skyscraper/floor-directory.js';
import { GOD_MENUS } from '../lib/god-menus.js';

const EXPECTED = {
  Annwn: ['/aquarium', '/atlantis-2', '/flying-dutchman', '/perfect-storm', '/abyssal-voyage', '/tidal-rush', '/water-slide', '/battleship', '/aethelgard', '/swamp-run', '/blade-runner', '/earth-2', '/jupiter-2'],
  Aphrodite: ['/agora', '/sentinels', '/omega-comms', '/phone-home', '/affiliates', '/magic-mirror', '/nexus-vortex', '/achievements'],
  Apollo: ['/holoframe', '/music', '/live-recordings', '/nexus-symbiote', '/persephone', '/social-media-cheat-code', '/light-particle-engine', '/hyperion-gravitas', '/maestro', '/to-infinity-and-beyond', '/convergence', '/pearl', '/tree', '/northern-lights'],
  Ares: ['/colosseum', '/kombat', '/enyo', '/hollow-earth', '/star-wars', '/middle-earth', '/raptor-rush', '/chess', '/hamunaptra', '/alien', '/predator', '/alien-predator', '/zeus-v-hades', '/hawkins'],
  Artemis: ['/argo', '/starforge', '/neon-void', '/omega-pinball', '/dk-hero', '/orbital-ascent', '/astra', '/starblood', '/tornado', '/arachnid-weaver', '/undulatus', '/collapse-run', '/sports-complex', '/excalibur'],
  Athena: ['/vault', '/wallet', '/request-billboard', '/dream-engine', '/venus-wifi', '/order-67', '/ar', '/cloud-gaming', '/console'],
  Dionysus: ['/solar-suite', '/earth-3', '/earth-4', '/mars-1', '/mars-2', '/jupiter-1', '/nova', '/sun-base', '/earth-walk', '/moon', '/myriad', '/babel', '/mega-city', '/hub'],
  Diyu: ['/omega-500', '/shadow-realm', '/neon-racer', '/checker-tracks', '/quidditch', '/training-ground', '/tetrus', '/monopoly', '/life', '/zeus-protocol', '/labyrinth', '/krampus', '/trampoline', '/iq-test'],
  Duat: ['/grief-gully', '/social-assistance', '/housing', '/resume', '/job-board', '/education', '/business-services'],
  Helheim: ['/hercules', '/meet-the-gods'],
  Hell: ['/hell', '/diyu', '/nether-realm', '/helheim', '/kur', '/naraka', '/xibalba', '/yomi', '/duat', '/mictlan', '/nav', '/land-of-the-dead'],
  Hephaestus: ['/vortex', '/world-engine', '/geometry-engine', '/nexus-model-generation'],
  Hermes: ['/alexandria', '/hermes', '/store', '/fortress-of-solitude', '/greeting-globes', '/keepsake', '/museum', '/referral-system', '/olympus-b2b'],
  Hestia: ['/statue-of-liberty', '/truman', '/new-earth'],
  Nav: ['/aetheris', '/olympus-aetheris', '/waste-extraction', '/mordor-smelting', '/aura-genesis', '/lit-roads', '/beyond-the-gods', '/renewal', '/renewal-plan'],
  Orun: ['/trifold'],
  Utilities: ['/cloud-phone', '/browsers-castle', '/notepad', '/calculator', '/calendar', '/compass', '/weather', '/journal', '/earth-bolt', '/hygieia', '/terminal', '/plutus', '/privacy'],
  Xibalba: ['/beehive', '/beekeeper'],
  Yomi: ['/ad-spaces', '/miles-vault', '/hive', '/olympus-energy', '/ares'],
};
const EMPTY = ['Hades', 'Kur', 'Mictlan', 'Naraka', 'Plutus'];

test('register: 24 gods once, max 14, placements exact, empty gods empty', () => {
  assert.equal(PLANET_PORTALS.length, 24);
  assert.equal(new Set(PLANET_PORTALS.map((p) => p.god)).size, 24);
  for (const entry of PLANET_PORTALS) {
    assert.ok(entry.placed.length <= PLANET_PORTAL_MAX, entry.god);
    assert.deepEqual([...entry.placed], EXPECTED[entry.god] || [], entry.god);
  }
  for (const god of EMPTY) {
    assert.equal(portalsOnPlanet(god).length, 0, `${god} empty after clear`);
    assert.equal(godRealmPortals(god.toUpperCase()).length, 0, god);
  }
  assert.equal(PLACED_PORTAL_COUNT, 167);
  assert.equal(RENDERABLE_PORTAL_COUNT, 165);
});

test('no route on two planets; every rendered route exists on disk', () => {
  const seen = new Set();
  for (const entry of PLANET_PORTALS) {
    for (const portal of entry.portals) {
      assert.ok(!seen.has(portal.route), `dupe ${portal.route}`);
      seen.add(portal.route);
      const slug = portal.route.slice(1);
      const hasPage = ['page.jsx', 'page.tsx', 'page.js'].some((f) =>
        fs.existsSync(new URL(`../app/${slug}/${f}`, import.meta.url)));
      assert.ok(hasPage, `${portal.route} route exists`);
      assert.equal(portal.key, slug);
    }
  }
  assert.equal(seen.size, 165);
});

test('placed-but-no-route held out of rendering, buckets exact', () => {
  assert.deepEqual([...PLACED_NO_ROUTE], ['/earth-3', '/mars-1']);
  for (const route of PLACED_NO_ROUTE) {
    const slug = route.slice(1);
    const hasPage = ['page.jsx', 'page.tsx', 'page.js'].some((f) =>
      fs.existsSync(new URL(`../app/${slug}/${f}`, import.meta.url)));
    assert.equal(hasPage, false, `${route} still has no route — revisit register`);
    assert.equal(planetHoldingRoute(route), null);
  }
  const dionysus = PLANET_PORTALS.find((p) => p.god === 'Dionysus');
  assert.deepEqual([...dionysus.heldNoRoute],
    ['/earth-3', '/mars-1']);
  // Hermes now carries /keepsake singular, which renders.
  assert.ok(portalsOnPlanet('Hermes').some((p) => p.route === '/keepsake'));
  // Merlin's Dec 26 sorting buckets, exact; sorting only.
  assert.deepEqual([...DELETE_BUCKET],
    ['/bearth', '/lightning-bolt', '/molly', '/omega', '/world-nexus', '/omega-mansion', '/prime', '/olympus-eclipse', '/project-khaos', '/artemis-hub', '/omega-hub', '/underworld-awakening', '/omega-postal']);
  assert.deepEqual([...UNDECIDED_BUCKET],
    ['/skyscraper', '/data-management', '/liquid-gold', '/loki', '/mars', '/mars-moon', '/mount-doom', '/planet-surface', '/erebus', '/maya-sky', '/housing-architecture', '/nv2-video-library', '/hitchhikers-guide', '/languages', '/olympian-education', '/auction-house', '/user-profile', '/profile', '/agent-forge', '/hephaestus', '/saber-forge', '/forge', '/blueprint-protocol', '/tools', '/architectural-legacy', '/the-afterlife', '/apollo-realm', '/styx', '/creator', '/guillotine', '/ghost-rider', '/attractions-complex', '/oblivion', '/sound-studio', '/rogers-arena', '/persymphony', '/coney-island', '/underworld', '/merlin-mandates', '/air-hockey', '/playbook', '/oracle', '/lightning-bolt', '/communiverse', '/cerberus', '/planet-x', '/the-big-bang', '/prometheus', '/muse-referral', '/t-1000', '/ice-monster', '/ice-dragon', '/anti-life', '/meaning-of-life']);
  // /lightning-bolt sits in both buckets in his list — kept
  // in both until he rules; no bucket route stands placed.
  for (const route of [...DELETE_BUCKET, ...UNDECIDED_BUCKET]) {
    assert.equal(planetHoldingRoute(route), null, route);
  }
});

test('portal clear: god-realm portals come only from the register', () => {
  // Sports Complex entrance cleared from Ares; menus intact.
  assert.ok(!godRealmPortals('ARES').some((p) => p.key === 'sports-complex'));
  assert.equal(godRealmPortals('ARES').length, 14);
  assert.equal(godRealmPortals('APOLLO').length, 14);
  assert.equal(GOD_MENUS.length, 24);
  assert.ok(GOD_MENUS.find((m) => m.god === 'ARES').satellites.includes('sports-complex'),
    'GOD_MENUS untouched — programs stay reachable');
  const layout = godRealmPortalLayout('ANNWN');
  assert.equal(layout.length, 13);
  for (const p of layout) {
    assert.ok(Math.abs(Math.hypot(p.x, p.z) - Math.max(30, Math.ceil((13 * 9) / (2 * Math.PI)))) < 1e-9);
  }
  const scene = fs.readFileSync(new URL('../components/god-realms/GodRealmPage.jsx', import.meta.url), 'utf8');
  assert.ok(!scene.includes('SportsComplexEntrance'), 'entrance building cleared');
  assert.ok(!scene.includes('ALL SPORTS INSIDE'), 'entrance sign cleared');
});

test('carousel: 24 planets, one centred, roll wraps, swipe is not select', () => {
  assert.equal(DIRECTORY_PLANETS.length, 24);
  assert.equal(rollCarousel(23, 1), 0);
  assert.equal(rollCarousel(0, -1), 23);
  assert.equal(rollCarousel(5, 1), 6);
  assert.deepEqual(classifyGesture(0, -80), { kind: 'roll', dir: 1 });
  assert.deepEqual(classifyGesture(0, 80), { kind: 'roll', dir: -1 });
  assert.deepEqual(classifyGesture(3, -4), { kind: 'tap', dir: 0 });
  assert.equal(carouselIndexForGod('ares'), DIRECTORY_PLANETS.findIndex((p) => p.god === 'Ares'));
  const suns = new Set(DIRECTORY_PLANETS.map((p) => p.sun.file));
  assert.equal(suns.size, 9, 'exactly the 9 sun types behind the carousel');
  for (const p of DIRECTORY_PLANETS) {
    assert.equal(p.planet, `/textures/god-planets/god-planet-${p.slug}.jpg`);
    assert.ok(fs.existsSync(new URL(`../public${p.planet}`, import.meta.url)), p.planet);
    assert.ok(fs.existsSync(new URL(`../public${p.sun.file}`, import.meta.url)), p.sun.file);
  }
  assert.deepEqual(DIRECTORY_SPECIALS.map((s) => s.floor), [0, 99, 100]);
  const ui = fs.readFileSync(new URL('../app/skyscraper/components/FloorDirectory.jsx', import.meta.url), 'utf8');
  assert.ok(ui.includes('FLOOR DIRECTORY'));
  assert.ok(!ui.includes('hfe-neighbour'), 'no neighbour planets peeking');
});

test('search rolls to the holding planet, everything stays reachable', () => {
  const hits = searchPrograms('kombat');
  assert.ok(hits.some((h) => h.route === '/kombat' && h.god === 'Ares'
    && h.carouselIndex === carouselIndexForGod('Ares')));
  const godHits = searchPrograms('athena');
  assert.ok(godHits.some((h) => h.god === 'Athena'));
  assert.deepEqual(searchPrograms(''), []);
});

test('omega: 24 planets on front-wall edges, clear of each other', () => {
  const layout = omegaLayout();
  assert.equal(layout.length, 24);
  for (const p of layout) {
    assert.equal(p.z, OMEGA_WALL.z);
    assert.ok(p.z < 0, 'front wall, never lobby side');
    assert.ok(Math.abs(p.x) <= OMEGA_WALL.halfWidth + 0.001, p.god);
    assert.ok(p.y >= OMEGA_WALL.baseY - 0.001 && p.y <= OMEGA_WALL.topY + 0.001, p.god);
  }
  // Feet at the bottom corners, crown across the top.
  assert.ok(layout[0].x < -20 && layout[0].y < 4, 'left foot');
  assert.ok(layout[23].x > 20 && layout[23].y < 4, 'right foot');
  assert.ok(Math.max(...layout.map((p) => p.y)) > 20, 'crown reaches top');
  for (let i = 0; i < layout.length; i++) {
    for (let j = i + 1; j < layout.length; j++) {
      const d = Math.hypot(layout[i].x - layout[j].x, layout[i].y - layout[j].y);
      assert.ok(d > 3.1, `${layout[i].god}/${layout[j].god} overlap ${d}`);
    }
  }
});

test('exactly one chosen portal ahead of exit, no lobby portal', () => {
  const chosen = chosenPlanetPortal('Ares', 150);
  assert.equal(chosen.god, 'Ares');
  assert.equal(chosen.route, '/god-realm/ares');
  assert.ok(chosen.position.z < 0, 'ahead of elevator exit, not lobby side');
  assert.equal(chosen.position.x, 0);
  assert.equal(chosenPlanetPortal('Apollo', 150).route, '/apollo-realm');
  // Direct arrival defaults to the floor god section.
  assert.equal(chosenPlanetPortal(null, 23).god, 'Ares'); // god floor 20+3
  assert.ok(chosenPlanetPortal(null, 99).god);
  const hall = fs.readFileSync(new URL('../app/skyscraper/components/TowerHall.jsx', import.meta.url), 'utf8');
  assert.ok(hall.includes('OmegaPlanets'));
  assert.ok(!hall.includes('s.portals.slice'), 'section portal rings removed');
  assert.ok(!hall.includes('portals.map'), 'hall portal rings removed');
});

test('directory overlaps: portal to body, planet fits phone height', () => {
  const src = fs.readFileSync(new URL('../app/skyscraper/components/FloorDirectory.jsx', import.meta.url), 'utf8');
  // Skyscraper root z-index 1 trapped the dialog under global
  // mail/STATS/master orbs (Merlin Dec 25 screenshot).
  assert.ok(src.includes("from 'react-dom'") && src.includes('createPortal'));
  assert.ok(src.includes('document.body'));
  // 46dvh planet pushed NEXT under the search bar on phones.
  assert.ok(src.includes('33dvh') && !src.includes('46dvh'));
  assert.ok(src.includes('paddingLeft: 76'), 'header clear of CLOSE orb');
});

test('directory planet is 3D hub-held: glowing rotating sphere, wrapped word', () => {
  const src = fs.readFileSync(new URL('../app/skyscraper/components/FloorDirectory.jsx', import.meta.url), 'utf8');
  // Real 3D space like /hub, not a flat image disc.
  assert.ok(src.includes('@react-three/fiber') && src.includes('<Canvas'));
  assert.ok(src.includes('sphereGeometry'), 'planet is a sphere');
  assert.ok(!src.includes("backgroundImage: `url(${planet.planet})`, backgroundSize: 'cover',\n                  backgroundPosition: 'center',\n                  boxShadow"), 'flat disc gone');
  // Glows with itself: surface is map AND emissive map at
  // the hub intensity, plus the hub glow shell + ring.
  assert.ok(src.includes('emissiveMap={texture'));
  assert.ok(src.includes('PLANET_SURFACE_EMISSIVE_INTENSITY'));
  assert.ok(src.includes('OMEGA_GLOW_SCALE') && src.includes('AdditiveBlending'));
  assert.ok(src.includes('torusGeometry') && src.includes('OMEGA_RING_RATIO'));
  // Rotates on its axis, frame-rate independent.
  assert.ok(src.includes('spin.rotation.y +='));
  // God-name letters filled with that planet's own wrap.
  assert.ok(src.includes("WebkitBackgroundClip: 'text'"));
  assert.ok(src.includes('backgroundImage: `url(${planet.planet})`'));
  // Carousel controls untouched (Merlin: perfect): swipe
  // rolls, still tap rides, PREV/NEXT orbs stay.
  assert.ok(src.includes('classifyGesture'));
  assert.ok(src.includes('>PREV</OrbLabel>') && src.includes('>NEXT</OrbLabel>'));
  assert.ok(src.includes('gestureEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY, true)'));
});
