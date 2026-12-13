// tests/babel-treatment.test.mjs — Babel treatment (Dec 12, 2026):
// the GTA district wired as /babel/district (menu + search + SEO
// seats), tower page circle orbs with fullscreen top-right, 7-second
// info fade, per-mode persistence + BASE (babel / babel-gta), and
// the pure walk-spawn resolution behind pose restore.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolveWalkSpawn, isWalkPose, WALK_AREAS } from '../lib/babel/walk.js';
import { ROUTE_SEO } from '../lib/seo-routes.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('district route wires the finished GTA page', () => {
  assert.ok(existsSync(new URL('../app/babel/district/page.jsx', import.meta.url)));
  const page = read('app/babel/district/page.jsx');
  assert.ok(page.includes("export { default } from '../page-gta'"), 'district re-exports page-gta');
  const layout = read('app/babel/district/layout.jsx');
  assert.ok(layout.includes("routeMetadata('babel/district')"), 'district SEO layout');
});

test('district has an SEO seat with sitemap entry', () => {
  const entry = ROUTE_SEO['babel/district'];
  assert.ok(entry, 'ROUTE_SEO babel/district missing');
  assert.equal(entry.sitemap, true);
  assert.ok(entry.title && entry.description, 'title + description present');
});

test('district is seated in the satellite menu and menu search', () => {
  const menu = read('components/SatelliteMenu.jsx');
  assert.ok(menu.includes("key: 'babel-district'"), 'satellite menu district row');
  assert.ok(menu.includes("route: '/babel/district'"), 'satellite menu district route');
  const search = read('lib/menu-search.js');
  assert.ok(search.includes("key: 'babel-district'"), 'menu search district entry');
  assert.ok(search.includes("route: '/babel/district'"), 'menu search district route');
});

test('district page persistence rides its own route + key', () => {
  const src = read('app/babel/page-gta.jsx');
  assert.ok(src.includes("key: 'babel-gta'"), 'adapter key babel-gta');
  assert.ok(src.includes("route: '/babel/district'"), 'adapter route is the district');
  assert.ok(src.includes("router.push('/babel')"), 'TOWER orb returns to the tower page');
});

test('tower page carries persistence + BASE, orbs, 7s info fade', () => {
  const src = read('app/babel/page.jsx');
  assert.ok(src.includes('useWorldPersistence'), 'no persistence adapter');
  assert.ok(src.includes("key: 'babel'"), 'adapter key babel');
  assert.ok(src.includes("route: '/babel'"), 'adapter route /babel');
  assert.ok(src.includes('canReturn: () => mode === \'walk\''), 'BASE gated to walk mode');
  assert.ok(src.includes('autoFadeMs: 7000'), '7-second info fade armed');
  assert.ok(src.includes('fn="fullscreen"'), 'fullscreen orb missing');
  assert.ok(src.includes("top: 16, right: 16"), 'fullscreen not top-right');
  assert.ok(src.includes('fn="info"'), 'INFO orb missing');
  assert.ok(src.includes("travel('/babel/district', 'The District')"), 'DISTRICT orb missing');
  assert.ok(!src.includes('min-h-[44px] px-5 rounded border'), 'rectangle control remains');
});

test('info fade hook auto-fade is opt-in (tap realms unchanged)', () => {
  const src = read('components/useRealmInfoFade.js');
  assert.ok(src.includes('autoFadeMs = 0'), 'auto fade defaults off');
  assert.ok(src.includes('setTimeout(() => setInfoHidden(true), autoFadeMs)'), 'timer hides info');
});

test('aquarium close and duat fire are plain circle orbs', () => {
  const aq = read('components/babel/AquariumViewport.jsx');
  assert.ok(aq.includes('fn="close"'), 'aquarium close orb');
  assert.ok(!aq.includes('min-h-[44px] px-5 rounded border'), 'aquarium rectangle remains');
  const combat = read('components/babel/DuatCombat.jsx');
  assert.ok(combat.includes('rounded-full'), 'fire orb stays a circle');
  assert.ok(!combat.includes('shadow-[0_0_24px'), 'fire orb glow shadow removed');
});

test('resolveWalkSpawn: spawn by default, restored pose when saved', () => {
  const spawn = resolveWalkSpawn('sylva', null);
  assert.equal(spawn.restored, false);
  assert.equal(spawn.x, WALK_AREAS.sylva.spawn.x);
  assert.equal(spawn.z, WALK_AREAS.sylva.spawn.z);

  const restored = resolveWalkSpawn('sylva', { x: 10, z: -5, yaw: 1.2, pitch: 0.3 });
  assert.equal(restored.restored, true);
  assert.equal(restored.x, 10);
  assert.equal(restored.z, -5);
  assert.equal(restored.yaw, 1.2);
  assert.equal(restored.pitch, 0.3);
});

test('resolveWalkSpawn: stale saves cannot strand the walker', () => {
  // Inside the tower shaft (ring min 12) clamps back out to the plaza.
  const inShaft = resolveWalkSpawn('tower', { x: 1, z: 0, yaw: 0, pitch: 99 });
  assert.ok(Math.hypot(inShaft.x, inShaft.z) >= 12, 'clamped out of the shaft');
  assert.ok(inShaft.pitch <= 1.45, 'pitch clamped');
  // Garbage overrides fall back to spawn.
  assert.equal(isWalkPose({ x: NaN, z: 0, yaw: 0 }), false);
  assert.equal(resolveWalkSpawn('duat', { x: 'a', z: 0, yaw: 0 }).restored, false);
  assert.equal(resolveWalkSpawn('nope', null).restored, false);
});
