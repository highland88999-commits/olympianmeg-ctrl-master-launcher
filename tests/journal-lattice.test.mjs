// Tests for the unified Journal thought lattice (Merlin Dec 26
// 2026): /journal kept, duplicate /omega-mind deleted, its unique
// lattice/dream folded in, legacy device thoughts migratable, and
// no second thought store.
// Run with: node --test tests/journal-lattice.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import {
  buildNetwork, fireThought, stepPulses, pulsePosition, hashString,
  summarizeThought, dreamResponse, parseLegacyThoughts,
  legacyThoughtEntry, LAYERS, LEGACY_THOUGHT_KEY, LEGACY_THOUGHT_CAP,
} from '../lib/journal/lattice.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const exists = (rel) => existsSync(new URL(`../${rel}`, import.meta.url));

// --- Network ----------------------------------------------------------------------
test('buildNetwork creates layered nodes and full connectivity', () => {
  const net = buildNetwork();
  const total = LAYERS.reduce((a, b) => a + b, 0);
  assert.equal(net.nodes.length, total);
  const expectedEdges = LAYERS.slice(0, -1)
    .reduce((a, c, i) => a + c * LAYERS[i + 1], 0);
  assert.equal(net.edges.length, expectedEdges);
  assert.deepEqual(net.layerNodes.map((row) => row.length), LAYERS);
  for (const n of net.nodes) {
    assert.ok(n.x >= 0 && n.x <= 1 && n.y >= 0 && n.y <= 1);
    assert.equal(net.byId[n.id], n);
  }
});

test('buildNetwork is deterministic', () => {
  assert.deepEqual(buildNetwork(), buildNetwork());
});

// --- Pulses --------------------------------------------------------------------------
test('fireThought emits pulses from input to output layer', () => {
  const net = buildNetwork();
  const pulses = fireThought(net, 'hello lattice');
  assert.ok(pulses.length >= 3);
  for (const p of pulses) {
    assert.equal(p.path.length, LAYERS.length);
    assert.equal(net.byId[p.path[0]].layer, 0);
    assert.equal(net.byId[p.path[p.path.length - 1]].layer, LAYERS.length - 1);
    assert.ok(p.duration > 0 && p.hue >= 190);
  }
});

test('fireThought is deterministic per text', () => {
  const net = buildNetwork();
  assert.deepEqual(fireThought(net, 'same'), fireThought(net, 'same'));
  assert.notDeepEqual(fireThought(net, 'same'), fireThought(net, 'different'));
});

test('stepPulses retires finished pulses and honors launch delay', () => {
  let pulses = [{ path: ['a', 'b'], t: 0, duration: 100, delay: 0, hue: 200 }];
  pulses = stepPulses(pulses, 50);
  assert.equal(pulses.length, 1);
  pulses = stepPulses(pulses, 60);
  assert.equal(pulses.length, 0);

  const delayed = [{ path: ['a', 'b'], t: 0, duration: 100, delay: 200, hue: 200 }];
  stepPulses(delayed, 50);
  assert.equal(delayed[0].t, 0, 'not started while delayed');
});

test('pulsePosition interpolates along the path', () => {
  const net = buildNetwork([2, 2]);
  const start = net.byId.L0N0;
  const end = net.byId.L1N0;
  const pos0 = pulsePosition({ path: ['L0N0', 'L1N0'], t: 0, duration: 100 }, net.byId);
  const pos1 = pulsePosition({ path: ['L0N0', 'L1N0'], t: 100, duration: 100 }, net.byId);
  assert.ok(Math.abs(pos0.x - start.x) < 1e-9 && Math.abs(pos0.y - start.y) < 1e-9);
  assert.ok(Math.abs(pos1.x - end.x) < 1e-9 && Math.abs(pos1.y - end.y) < 1e-9);
});

test('hashString is stable and text-sensitive', () => {
  assert.equal(hashString('journal'), hashString('journal'));
  assert.notEqual(hashString('journal'), hashString('lattice'));
});

// --- Dream responder ----------------------------------------------------------------------
test('dreamResponse is labeled as simulation and echoes the thought', () => {
  const d = dreamResponse('the stars are loud tonight');
  assert.ok(d.label.toLowerCase().includes('simulation'));
  assert.ok(d.label.toLowerCase().includes('not a real ai'));
  assert.ok(d.text.includes('the stars are loud tonight'));
});

test('dreamResponse is deterministic and truncates long thoughts', () => {
  assert.deepEqual(dreamResponse('abc'), dreamResponse('abc'));
  assert.ok(dreamResponse('x'.repeat(200)).text.includes('…'));
});

test('summarizeThought counts words and chars', () => {
  assert.deepEqual(summarizeThought('  hello   world '), { chars: 16, words: 2 });
  assert.deepEqual(summarizeThought(''), { chars: 0, words: 0 });
});

// --- Legacy migration -------------------------------------------------------------------
test('parseLegacyThoughts sanitizes corrupt storage', () => {
  assert.deepEqual(parseLegacyThoughts(null), []);
  assert.deepEqual(parseLegacyThoughts('not json'), []);
  assert.deepEqual(parseLegacyThoughts('{"nope":true}'), []);
  const parsed = parseLegacyThoughts(JSON.stringify([
    { id: 'a', text: 'first', at: '2026-12-01T00:00:00.000Z' },
    { text: 42, at: '2026-12-01T00:00:00.000Z' },
    { text: '   ', at: '2026-12-01T00:00:00.000Z' },
    { text: 'ok', at: 'yesterday' },
    null,
  ]));
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].id, 'a');
  assert.equal(parsed[1].text, 'ok');
  assert.ok(parsed[1].id, 'missing ids get a stable migration id');
});

test('parseLegacyThoughts caps at the legacy limit', () => {
  const many = Array.from({ length: LEGACY_THOUGHT_CAP + 10 }, (_, i) => ({
    id: `t${i}`, text: `thought ${i}`, at: '2026-12-01T00:00:00.000Z',
  }));
  assert.equal(parseLegacyThoughts(many).length, LEGACY_THOUGHT_CAP);
});

test('legacyThoughtEntry keeps the original device date in the body', () => {
  const entry = legacyThoughtEntry({
    id: 'x', text: 'A quiet thought\nwith more below',
    at: '2026-12-01T12:00:00.000Z',
  });
  assert.equal(entry.title, 'A quiet thought');
  assert.ok(entry.body.startsWith('A quiet thought\nwith more below'));
  assert.ok(entry.body.includes('originally filed on this device'));
});

// --- Unification pins -------------------------------------------------------------------
test('duplicate route is gone; journal is the one journal', () => {
  assert.equal(exists('app/omega-mind/page.jsx'), false);
  assert.equal(exists('app/omega-mind/layout.jsx'), false);
  assert.equal(exists('app/omega-mind/mind.js'), false);
  assert.equal(exists('app/journal/page.jsx'), true);
  assert.equal(exists('public/videos/portals/omega-mind.mp4'), false);
  assert.equal(exists('public/images/menu/programs/omega-mind.webp'), false);
});

test('lattice has no second thought store', () => {
  const src = read('lib/journal/lattice.js');
  for (const forbidden of [
    'saveThought', 'loadThoughts', 'deleteThought',
    'localStorage', 'supabase', 'https://', 'http://',
  ]) {
    assert.ok(!src.includes(forbidden), `lattice must not contain ${forbidden}`);
  }
  assert.ok(src.includes(LEGACY_THOUGHT_KEY), 'legacy key kept for migration');
});

test('journal page wires lattice, migration, and one create path', () => {
  const page = read('app/journal/page.jsx');
  assert.ok(page.includes('ThoughtLattice'));
  assert.ok(page.includes('LEGACY_THOUGHT_KEY'));
  assert.ok(page.includes('parseLegacyThoughts'));
  assert.ok(page.includes('legacyThoughtEntry'));
  assert.ok(page.includes('journal-lattice-toggle'));
  assert.equal(page.split('method: "POST"').length - 1, 1,
    'one POST create path shared by composer and migration');
  assert.ok(!page.includes('"/omega-mind"') && !page.includes("'/omega-mind'"));
});

test('lattice component labels simulation and respects reduced motion', () => {
  const src = read('components/journal/ThoughtLattice.jsx');
  assert.ok(src.includes('dream.label'));
  assert.ok(src.includes('prefers-reduced-motion'));
  assert.ok(src.includes('Use in entry'));
  assert.ok(src.includes('Move in'));
  assert.ok(!src.includes('"/omega-mind"') && !src.includes("'/omega-mind'"));
});

test('no registry still routes to the deleted duplicate', () => {
  const registries = [
    'app/world-nexus/world-names.js',
    'lib/i18n/satellites.ts',
    'lib/god-menus.js',
    'lib/portal-videos.js',
    'lib/world/universal-controls.js',
    'lib/seo-copy.js',
    'lib/seo-descriptions.js',
    'lib/seo-images.js',
    'lib/skyscraper/tower-directory.js',
    'lib/skyscraper/realm-routes.js',
    'lib/skyscraper/realm-floor-copy.js',
    'lib/skyscraper/realm-floor-graphics.js',
    'lib/all-links/wrap-map.js',
  ];
  for (const rel of registries) {
    assert.ok(!read(rel).includes('omega-mind'), `${rel} still references omega-mind`);
    assert.ok(!read(rel).includes('Omega Mind'), `${rel} still references Omega Mind`);
  }
});
