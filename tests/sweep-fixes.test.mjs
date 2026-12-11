// Sweep fixes (Dec 10, 2026) — wiring pins for F5/F6/F7/F12/F13/F14.
// Source pins (the repo's convention for wiring): the file must carry
// the wiring, so a later stale-tree push fails the tests instead of
// shipping a dead control. F7's list builder is plain JS and is
// tested directly with a fake translator.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { allGodMenuSatellites } from '../lib/god-menus.js';
import { portalProgramDestinations, CURATED_PROGRAM_DESTINATIONS } from '../lib/earth2/portal-destinations.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

test('F5: J1 trade selects wear the swap faces', () => {
  const s = src('components/jupiter1/Jupiter1BuildPanel.jsx');
  assert.ok(s.includes("jupiter1MenuSurface('swap-from')"), 'swap-from surface read');
  assert.ok(s.includes("jupiter1MenuSurface('swap-to')"), 'swap-to surface read');
  assert.ok(s.includes('backgroundImage: swapFromBg'), 'from select wears swap-from');
  assert.ok(s.includes('backgroundImage: swapToBg'), 'to select wears swap-to');
});

test('F6: J1 orbs wear TRON faces', () => {
  const s = src('app/jupiter-1/page.jsx');
  assert.ok(s.includes("fn={fullscreen ? 'fullscreen-exit' : 'fullscreen'}"), 'fullscreen toggles its face');
  for (const fn of ['portal', 'visit', 'build', 'home']) {
    assert.ok(s.includes(`fn="${fn}"`), `J1 wears ${fn}`);
  }
});

test('F6: J2 orbs wear TRON faces', () => {
  const s = src('app/jupiter-2/page.jsx');
  for (const fn of ['fullscreen', 'fullscreen-exit', 'jump', 'close', 'live-time', 'walk', 'orbit']) {
    assert.ok(s.includes(`fn="${fn}"`), `J2 wears ${fn}`);
  }
  assert.ok(s.includes('fn={`time-${label.toLowerCase()}`}'), 'time presets wear their time face');
});

test('F7: portal picker lists every registered program', () => {
  const fakeT = (key) => {
    const known = {
      'sat.chess.title': 'Chess',
      'sat.chess.subtitle': 'The classic game of kings.',
      'sat.hawkins.title': 'Hawkins',
      'sat.hawkins.subtitle': 'The Stranger Things world.',
    };
    return known[key] || key;
  };
  const list = portalProgramDestinations(fakeT);
  const registry = [...new Set(allGodMenuSatellites())];
  // 238 rows: 237 registered + crocodile-swamp, the one curated
  // entry with no god menu (a parked program — its portal already
  // works, so it stays).
  assert.equal(list.length, registry.length + 1, 'one row per registered program plus crocodile-swamp');
  assert.deepEqual(
    list.slice(0, CURATED_PROGRAM_DESTINATIONS.length),
    CURATED_PROGRAM_DESTINATIONS,
    'curated five stay first, word for word',
  );
  const ids = list.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate destinations');
  const curatedIds = new Set(CURATED_PROGRAM_DESTINATIONS.map((d) => d.id));
  for (const d of list) {
    if (!curatedIds.has(d.id)) assert.ok(registry.includes(d.id), `${d.id} is registered`);
    assert.ok(d.label && d.label.length > 0, `${d.id} has a label`);
    assert.equal(typeof d.desc, 'string', `${d.id} has a desc string`);
  }
});

test('F12: soul panel Dismiss wears the TRON close face', () => {
  const s = src('app/blade-runner/page.jsx');
  assert.ok(s.includes('fn="close"'), 'Dismiss carries fn="close"');
  assert.ok(!s.includes('>Dismiss</button>'), 'no plain Dismiss button left');
});

test('F13: hub menu header + settings dropdown wear the menu accent', () => {
  assert.ok(src('app/page.jsx').includes('border-b border-cyan-500/25'), 'menu header divider is cyan-tinted');
  const gear = src('components/SettingsGear.tsx');
  assert.ok(gear.includes('border border-cyan-500/25'), 'settings dropdown border is cyan-tinted');
  assert.ok(gear.includes('border-t border-cyan-500/20'), 'settings divider is cyan-tinted');
});

test('F14: ARES panels share one input style', () => {
  const page = src('app/ares/page.jsx');
  assert.ok(page.includes('.ares-input {'), 'shared .ares-input class exists');
  assert.ok(page.includes('className="ares-input px-4 py-3 text-base'), 'gate passcode wears it');
  assert.ok(src('components/ares/AttackSources.jsx').includes('className="ares-input min-h-11'), 'release-by wears it');
  assert.ok(src('components/ares/MollyPanel.jsx').includes('className="ares-input flex-1'), 'Molly ask wears it');
  const cmd = src('components/ares/CommandPanel.jsx');
  assert.ok(cmd.includes('className="ares-input mt-1 w-full px-4 py-3 text-base'), 'command direction/force wear it');
  assert.ok(cmd.includes('className="ares-input mt-1 w-full px-3 py-2 font-mono text-xs'), 'command JSON/note wear it');
  assert.ok(cmd.includes('className="ares-input w-full px-3 py-2 font-mono text-xs'), 'retry textarea wears it');
});
