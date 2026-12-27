// Universal controls round guard (Merlin, Dec 21 2026):
// fullscreen default + NO FULL/minimize button, INFO orb overlay
// (scrollable, close/back orb, 7 s fade), realm controls inside
// the REALM orb, stats minimizable orb persisted local+account,
// camera-law slots (1ST/3RD, Enyo AIM) in ControlsCore.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  UNIVERSAL_INFO_FADE_MS,
  STATS_HUD_STORAGE_KEY,
  STATS_HUD_UI_STATE_KEY,
  sanitizeStatsHud,
  parseStatsHud,
  shouldRequestFullscreen,
  isUniversalRealmRoute,
  UNIVERSAL_REALM_ROUTES,
} from '../lib/world/universal-controls.js';
import { resolveControlsCore } from '../lib/world/controls-core.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const core = read('../components/world/ControlsCore.jsx');
const shell = read('../components/world/UniversalRealmShell.jsx');
const vitals = read('../components/vitals/VitalsHud.jsx');
const uiState = read('../app/api/ui-state/route.js');
const atlantis = read('../app/atlantis/page.jsx');
const layout = read('../app/layout.jsx');

test('7-second INFO fade law', () => {
  assert.equal(UNIVERSAL_INFO_FADE_MS, 7000);
  assert.match(core, /UNIVERSAL_INFO_FADE_MS/);
});

test('fullscreen is default state, never a button', () => {
  assert.equal(shouldRequestFullscreen({ isRealm: true, supported: true }), true);
  assert.equal(shouldRequestFullscreen({ isRealm: true, supported: true, alreadyFullscreen: true }), false);
  assert.equal(shouldRequestFullscreen({ isRealm: true, supported: true, attempted: true }), false);
  assert.equal(shouldRequestFullscreen({ isRealm: false, supported: true }), false);
  assert.equal(shouldRequestFullscreen({ isRealm: true, supported: false }), false);
  assert.doesNotMatch(core, /fn="fullscreen|OrbLabel>FULL|Exit fullscreen|Enter fullscreen/);
  assert.equal(resolveControlsCore({ world: 'x', showFullscreen: true }).showFullscreen, false);
  assert.match(layout, /UniversalRealmShell/);
  assert.match(shell, /requestFullscreen/);
});

test('realm registry covers 3D realms, not programs', () => {
  assert.ok(UNIVERSAL_REALM_ROUTES.length >= 100);
  assert.equal(isUniversalRealmRoute('/atlantis'), true);
  assert.equal(isUniversalRealmRoute('/earth-2'), true);
  assert.equal(isUniversalRealmRoute('/god-realm/zeus'), true);
  assert.equal(isUniversalRealmRoute('/wallet'), false);
  assert.equal(isUniversalRealmRoute('/store'), false);
  assert.equal(isUniversalRealmRoute(null), false);
});

test('INFO orb overlay: scrollable, close/back orb', () => {
  assert.match(core, /OrbLabel>INFO</);
  assert.match(core, /OrbLabel>BACK</);
  assert.match(core, /overflowY: 'auto'/);
  assert.match(core, /aria-label="Realm information"/);
});

test('realm controls live inside the REALM orb panel', () => {
  assert.match(core, /OrbLabel>REALM</);
  assert.match(core, /aria-label="Realm controls panel"/);
  assert.match(core, /\{children\}/);
});

test('camera-law slots: 1ST/3RD toggle + Enyo AIM orb', () => {
  assert.match(core, /onToggleView/);
  assert.match(core, /OrbLabel>AIM</);
  assert.match(core, /onAimStart/);
});

test('stats orb minimizes/expands, persists local + account', () => {
  assert.deepEqual(sanitizeStatsHud({ minimized: true }), { minimized: true });
  assert.deepEqual(sanitizeStatsHud({ minimized: 'yes' }), { minimized: false });
  assert.deepEqual(sanitizeStatsHud(null), { minimized: false });
  assert.deepEqual(parseStatsHud('{"minimized":true}'), { minimized: true });
  assert.deepEqual(parseStatsHud('junk'), { minimized: false });
  assert.equal(STATS_HUD_UI_STATE_KEY, 'stats_hud');
  assert.ok(STATS_HUD_STORAGE_KEY.includes('stats-hud'));
  assert.match(vitals, /Expand stats panel/);
  assert.match(vitals, /Minimize stats to orb/);
  assert.match(vitals, /STATS_HUD_STORAGE_KEY/);
  assert.match(uiState, /stats_hud/);
  assert.match(uiState, /sanitizeStatsHud/);
});

test('Atlantis converted: core + old info in overlay, no FULL/stick', () => {
  assert.match(atlantis, /ControlsCore world="atlantis"/);
  assert.match(atlantis, /500 housing units/);
  assert.match(atlantis, /specRows\(scaleMode\)/);
  assert.doesNotMatch(atlantis, /WalkJoystick|goFull|OrbLabel>FULL/);
});

test('stats panel + INFO overlay + REALM orb clear the orb columns (Dec 22 footage)', async () => {
  const { statsWidthForViewport, hudRects, rectsOverlap } = await import('../lib/world/hud-layout.js');
  // 390 px phone: panel centred, clear of both 56px columns.
  assert.equal(statsWidthForViewport(390), 214);
  assert.equal(statsWidthForViewport(1200), 224);
  const r = hudRects(390, 844);
  assert.ok(!rectsOverlap(r.stats, r.message), 'stats clear MESSAGE');
  assert.ok(!rectsOverlap(r.stats, r.pack), 'stats clear PACK');
  assert.ok(!rectsOverlap(r.stats, r.search), 'stats clear Search');
  assert.ok(!rectsOverlap(r.stats, r.info), 'stats clear INFO');
  assert.ok(r.stats.x >= 84 && r.stats.x + r.stats.w <= 306, 'stats between columns');
  assert.match(vitals, /calc\(100vw - 176px\)/);
  // INFO overlay parks between columns; REALM orb clear of
  // PACK/ATTACK — both from the orientation layout (Dec 27
  // landscape law), portrait spots unchanged.
  assert.match(core, /left: R\.infoPanel\.x, top: R\.infoPanel\.y/);
  assert.match(core, /left: R\.realm\.x, top: R\.realm\.y/);
  assert.doesNotMatch(core, /top: 254/);
  const { controlsLayout } = await import('../lib/world/controls-core.js');
  const portrait = controlsLayout({ width: 390, height: 844 });
  assert.equal(portrait.rects.infoPanel.x, 84);
  assert.equal(portrait.rects.realm.y, 254);
});
