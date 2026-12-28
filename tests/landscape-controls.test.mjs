// tests/landscape-controls.test.mjs — Merlin Dec 27 2026:
// (1) controls adaptable to landscape, NO overlap portrait or
// landscape; (2) Thanos snap in every realm; (3) persistent
// overlay minimize, once minimized it won't load again per user.
// Run: node --test tests/landscape-controls.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  controlsLayout, controlsDockExclusions,
} from '../lib/world/controls-core.js';
import {
  sanitizeSnapRegistry, SNAP_REGISTRY_EVENT, SNAP_DUSTED_EVENT,
} from '../lib/combat/thanos-snap.js';
import {
  sanitizeOverlayMinimized, overlayDeviceKey, INFO_OVERLAY_KEY,
} from '../lib/world/overlay-prefs.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Pairs that can never be on screen together: panels are
// exclusive (opening one closes the other), SNAP + its toast
// hide while a panel is open, the hint hides while INFO is open.
const EXCLUSIVE = new Set([
  'infoPanel|realmPanel', 'infoPanel|snap', 'infoPanel|snapToast',
  'realmPanel|snap', 'realmPanel|snapToast', 'hint|infoPanel',
]);
const overlaps = (a, b) => a.w > 0 && b.w > 0
  && a.x < b.x + b.w && b.x < a.x + a.w
  && a.y < b.y + b.h && b.y < a.y + a.h;

test('no control rect overlaps another, portrait + landscape matrix', () => {
  for (const width of [320, 360, 390, 568, 740, 844, 932, 1024]) {
    for (const height of [320, 360, 390, 430, 568, 640, 667, 768, 844]) {
      for (const topOffsetPx of [0, 54, 116]) {
        for (const columnBottom of [14, 96]) {
          const L = controlsLayout({ width, height, topOffsetPx, columnBottom });
          const keys = Object.keys(L.rects);
          for (let i = 0; i < keys.length; i++) {
            for (let j = i + 1; j < keys.length; j++) {
              const pair = [keys[i], keys[j]].sort().join('|');
              assert.ok(
                EXCLUSIVE.has(pair) || !overlaps(L.rects[keys[i]], L.rects[keys[j]]),
                `${width}x${height} off${topOffsetPx} cb${columnBottom}: ${pair} overlap`,
              );
            }
          }
          // Every orb rect stays on screen.
          for (const k of ['joystick', 'backpack', 'fire', 'jump', 'info',
            'realm', 'character', 'grapple', 'view', 'aim', 'snap']) {
            const r = L.rects[k];
            assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= width && r.y + r.h <= height,
              `${width}x${height}: ${k} off screen ${JSON.stringify(r)}`);
          }
        }
      }
    }
  }
});

test('landscape root cause is gone: REALM off FIRE, CHARACTER off joystick', () => {
  const L = controlsLayout({ width: 844, height: 390 });
  assert.equal(L.compact, true);
  assert.ok(!overlaps(L.rects.realm, L.rects.fire));
  assert.ok(!overlaps(L.rects.character, L.rects.joystick));
  assert.ok(L.orbSize < 56 && L.joystickSize < 124);
});

test('portrait keeps the proven template spots exactly', () => {
  const L = controlsLayout({ width: 390, height: 844 });
  assert.equal(L.compact, false);
  assert.deepEqual(
    { x: L.rects.character.x, y: L.rects.character.y }, { x: 14, y: 254 });
  assert.deepEqual(
    { x: L.rects.realm.x, y: L.rects.realm.y }, { x: 320, y: 254 });
  assert.deepEqual(
    { x: L.rects.joystick.x, y: L.rects.joystick.y }, { x: 14, y: 706 });
  assert.equal(L.rects.jump.y, 844 - 14 - 56);
  assert.equal(L.orbSize, 56);
});

test('dock exclusions cover every fixed slot, homes owned', () => {
  const L = controlsLayout({ width: 844, height: 390 });
  const ex = controlsDockExclusions(L);
  assert.equal(ex.length, 14); // + combat FIRE + CHAIN/GAZE slots (Dec 28 footage)
  assert.deepEqual(ex.filter((e) => e.owner).map((e) => e.owner).sort(),
    ['backpack', 'fire', 'jump']);
});

test('ControlsCore renders from the layout, dock exclusions wired', () => {
  const core = read('components/world/ControlsCore.jsx');
  assert.ok(core.includes('controlsLayout({'));
  assert.ok(core.includes('controlsDockExclusions(layout)'));
  assert.ok(core.includes("window.addEventListener('orientationchange', measure)"));
  assert.ok(!core.includes('top: 254'), 'fixed portrait tops are gone');
  assert.ok(!core.includes('bottom: 244'), 'fixed grapple bottom is gone');
});

test('Thanos snap: universal host in core + shell, Skyscraper not doubled', () => {
  const core = read('components/world/ControlsCore.jsx');
  assert.ok(core.includes('<UniversalThanosSnap'));
  assert.ok(core.includes('isThanosCharacter(pickId)'));
  assert.ok(core.includes('hideThanosSnap'));
  const shell = read('components/world/UniversalRealmShell.jsx');
  assert.ok(shell.includes('<UniversalThanosSnap'));
  assert.ok(shell.includes("pathname === '/hub'"), 'hub controls untouched');
  assert.ok(shell.includes("pathname === '/skyscraper'"), 'bespoke host not doubled');
  const sky = read('app/skyscraper/page.jsx');
  assert.ok(sky.includes('hideThanosSnap'));
  const host = read('components/combat/ThanosSnap.jsx');
  assert.ok(host.includes('export function UniversalThanosSnap'));
  assert.ok(host.includes('recordSoulArrival'), 'ghost chain rides along');
  assert.equal(SNAP_REGISTRY_EVENT, 'olympus:thanos-registry');
  assert.equal(SNAP_DUSTED_EVENT, 'olympus:thanos-dusted');
});

test('snap registry sanitize: dedupe, Thanos excluded, junk dropped', () => {
  const out = sanitizeSnapRegistry([
    { id: 'a', name: 'A' }, { id: 'a', name: 'A again' },
    { id: 'q036-thanos', name: 'Thanos' }, { name: 'no id' },
    null, { id: 7, pos: [1, 2, 3], onDust: () => {} },
  ]);
  assert.deepEqual(out.map((c) => c.id), ['a', '7']);
  assert.equal(out[1].name, 'Character');
  assert.deepEqual(out[1].pos, [1, 2, 3]);
  assert.deepEqual(sanitizeSnapRegistry(null), []);
});

test('overlay minimize: sanitize + device key + MIN orb wiring', () => {
  assert.equal(sanitizeOverlayMinimized(true), true);
  assert.equal(sanitizeOverlayMinimized({ minimized: true }), true);
  assert.equal(sanitizeOverlayMinimized({ minimized: 'yes' }), false);
  assert.equal(sanitizeOverlayMinimized(null), false);
  assert.equal(overlayDeviceKey(), `olympus:overlay-minimized:${INFO_OVERLAY_KEY}`);
  const core = read('components/world/ControlsCore.jsx');
  assert.ok(core.includes('minimizeInfo'));
  assert.ok(core.includes('<OrbLabel>MIN</OrbLabel>'));
  assert.ok(core.includes('loadOverlayMinimized()'));
  assert.ok(core.includes('saveOverlayMinimized(true)'));
  assert.ok(core.includes('deviceMinimized()'), 'no flash-open before cloud replies');
  const lib = read('lib/world/overlay-prefs.js');
  assert.ok(lib.includes("from('overlay_prefs')"));
  assert.ok(lib.includes('master_world_overlay_prefs'),
    'reuse-vs-new decision is documented in the lib');
});

test('overlay prefs SQL written, keyed per user + overlay, RLS own-rows', () => {
  const sql = read('supabase/overlay-prefs.sql');
  assert.ok(sql.includes('create table if not exists public.overlay_prefs'));
  assert.ok(sql.includes('primary key (user_id, overlay_key)'));
  assert.ok(sql.includes('enable row level security'));
  assert.ok(sql.includes('DO NOT RUN without Merlin'));
});

test('Master World bookmark overlay: minimize persists, tap beats late load', () => {
  const mw = read('components/master-world/MasterWorld.jsx');
  assert.ok(mw.includes('prefsTouchedRef'));
  assert.ok(mw.includes('persistPrefs({ minimized: true, tab: bmTab })'));
  const bm = read('lib/master-world/bookmarks.js');
  assert.ok(bm.includes("from('master_world_overlay_prefs')"));
});
