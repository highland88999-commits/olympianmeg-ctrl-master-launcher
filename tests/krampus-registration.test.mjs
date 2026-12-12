// tests/krampus-registration.test.mjs — Krampus takes its seat
// (Merlin, Dec 11, 2026 ~23:50: "finish the Krampus job"). The
// world was reachable only by direct URL / winter portals; now it
// is registered everywhere a program lives: satellites registry +
// ARTEMIS god menu (SANCTUM, beside Greeting Globes — same
// claim-a-globe loop), locale titles, SEO, menu art, Concourse
// roster derivation, Earth-2 picker, persistence adapter intact.
// Portal video is honestly waiting (cinematic remake owed): no
// key without a file, no substitute video.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { buildPortalRoster, withSignedInPortals } from '../lib/portal-roster.js';
import { portalHasVideo } from '../lib/portal-videos.js';
import { GOD_MENUS, godMenuFor, menuArtFor } from '../lib/god-menus.js';
import { SEO_DESCRIPTIONS } from '../lib/seo-descriptions.js';
import { SEO_IMAGES } from '../lib/seo-images.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

function registryEntries() {
  const src = read('lib/i18n/satellites.ts');
  return [...src.matchAll(/\{ key: "([^"]+)", route: "([^"]+)", pos: "([^"]+)", section: "([^"]+)", constellation: "([^"]+)" \}/g)]
    .map((m) => ({ key: m[1], route: m[2], pos: m[3], section: m[4], constellation: m[5] }));
}

test('registry seat: krampus exactly once, ARTEMIS/SANCTUM/ARTEMIS', () => {
  const entries = registryEntries();
  const seats = entries.filter((e) => e.key === 'krampus');
  assert.equal(seats.length, 1);
  assert.deepEqual(seats[0], {
    key: 'krampus', route: '/krampus', pos: 'ARTEMIS',
    section: 'SANCTUM', constellation: 'ARTEMIS',
  });
});

test('god menu: ARTEMIS owns krampus, exactly one menu claims it', () => {
  const owners = GOD_MENUS.filter((m) => m.satellites.includes('krampus'));
  assert.equal(owners.length, 1);
  assert.equal(owners[0].god, 'ARTEMIS');
  assert.equal(godMenuFor('krampus').god, 'ARTEMIS');
});

test('Concourse roster contains krampus once with title/subtitle', () => {
  const en = JSON.parse(read('lib/i18n/locales/en.json'));
  const roster = buildPortalRoster(
    registryEntries(),
    (k) => en[`sat.${k}.title`] || '',
    (k) => en[`sat.${k}.subtitle`] || '',
  );
  const rows = roster.filter((p) => p.key === 'krampus');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].route, '/krampus');
  assert.equal(rows[0].section, 'SANCTUM');
  assert.equal(rows[0].title, 'Krampus');
  assert.ok(rows[0].subtitle.includes('snow globe'));
  assert.equal(withSignedInPortals(roster, true).length, roster.length + 1);
});

test('locale titles present in the 7 core locales', () => {
  for (const loc of ['en', 'de', 'el', 'es', 'fr', 'it', 'pt']) {
    const json = JSON.parse(read(`lib/i18n/locales/${loc}.json`));
    assert.equal(json['sat.krampus.title'], 'Krampus', loc);
    assert.ok(json['sat.krampus.subtitle'], loc);
  }
});

test('menu art drop-in exists (placeholder until Graphics Muse art lands)', () => {
  assert.equal(menuArtFor('krampus'), '/images/menu/programs/krampus.webp');
  const abs = new URL('../public/images/menu/programs/krampus.webp', import.meta.url);
  assert.ok(existsSync(abs), 'krampus.webp missing');
  assert.ok(statSync(abs).size > 10 * 1024, 'placeholder is a real image, not a stub');
  const head = readFileSync(abs).subarray(0, 12).toString('latin1');
  assert.ok(head.startsWith('RIFF') && head.includes('WEBP'), 'webp magic');
  const info = new URL('../public/images/krampus/krampus-info-block.webp', import.meta.url);
  assert.ok(existsSync(info) && statSync(info).size > 5 * 1024, 'info-block art exists');
});

test('SEO: description + image in satellite tables, no duplicate route entry', () => {
  assert.ok(SEO_DESCRIPTIONS.krampus.includes('snow globe'));
  assert.equal(SEO_IMAGES.krampus, '/images/menu/programs/krampus.webp');
  assert.ok(!read('lib/seo-routes.js').includes('krampus:'), 'ROUTE_SEO duplicate removed');
});

test('portal video honestly waiting: key presence matches file on disk', () => {
  const file = existsSync(new URL('../public/videos/portals/krampus.mp4', import.meta.url));
  assert.equal(portalHasVideo('krampus'), file);
});

test('Earth-2 picker + persistence adapter intact', () => {
  const picker = read('lib/earth2/portal-destinations.js');
  assert.ok(picker.includes('allGodMenuSatellites'), 'picker derives from god menus');
  const page = read('app/krampus/page.jsx');
  assert.ok(page.includes('useWorldPersistence'), 'persistence adapter present');
  assert.ok(page.includes("world: 'krampus'") || page.includes('world="krampus"') || page.includes("'krampus'"), 'krampus world key');
});

test('7-second info block, no overlaps, loadeddata video fallback wiring', () => {
  const page = read('app/krampus/page.jsx');
  assert.ok(page.includes('setTimeout(() => setInfoHidden(true), 7000)'), 'info fades at 7 s');
  assert.ok(page.includes('data-testid="world-info"'), 'info block present');
  assert.ok(page.includes("bottom: 'calc(152px"), 'counts pill clear of joystick');
  assert.ok(page.includes("bottom: 'calc(528px"), 'minimized EDIT clear of NOTE stack');
  assert.ok(page.includes('loadeddata'), 'videos loadeddata-gated');
  const world = read('components/krampus/KrampusWorld.jsx');
  assert.ok(world.includes('setPadVideoTexture'), 'pad fallback setter');
  assert.ok(world.includes('setFloorVideoTexture'), 'floor fallback setter');
  assert.ok(world.includes('if (!floorVideoActive)'), 'scroll only under CGI face');
});
