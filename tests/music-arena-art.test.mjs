// tests/music-arena-art.test.mjs — Music Arena catalog art wired
// onto the persymphony surfaces (Dec 16, 2026 relay bundle: 24
// verified catalog entries under public/textures/music-arena/).
// Run: node --test tests/music-arena-art.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ARENA_ART, instrumentIconFor } from '../app/persymphony/art.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

const SURFACES = [
  'app/persymphony/page.jsx',
  'app/persymphony/art.js',
  'app/persymphony/art.jsx',
  'app/persymphony/tickets/page.jsx',
  'app/persymphony/tickets/[id]/page.jsx',
  'app/persymphony/tickets/[id]/enter/page.jsx',
  'app/persymphony/tickets/create/page.jsx',
  'app/persymphony/tickets/dashboard/page.jsx',
  'app/persymphony/tickets/success/page.jsx',
  'app/persymphony/performers/[id]/page.jsx',
].map(read).join('\n');

test('every catalogued music-arena file is on a surface', () => {
  const files = [
    'arena-nebula.jpg', 'arena-digital-rain.jpg', 'arena-storm-engine.jpg',
    'arena-burning-fractal.jpg', 'arena-canyon.jpg', 'arena-mega-city.jpg',
    'arena-neural-web.jpg', 'arena-pearl.jpg', 'arena-singularity.jpg',
    'arena-interior-balconies.jpg', 'stage-proscenium.jpg',
    'stage-floor-wrap.jpg', 'crowd-silhouettes.jpg',
    'lighting-rig-beams.jpg', 'sound-ribbons-wrap.jpg', 'icon-lyre.webp',
    'icon-grand-piano.webp', 'icon-violin.webp', 'icon-hand-drum.webp',
    'icon-horn.webp', 'icon-flute.webp', 'panel-tile-lyre.jpg',
    'tickets-panel-backdrop.jpg', 'performer-backdrop.jpg',
  ];
  assert.equal(files.length, 24);
  for (const f of files) {
    assert.ok(existsSync(new URL(`../public/textures/music-arena/${f}`, import.meta.url)),
      `${f} exists in public`);
    // Arena beds ride the arena-${id} template; the rest are named.
    const wired = SURFACES.includes(f) || (f.startsWith('arena-') && SURFACES.includes('arena-${'));
    assert.ok(wired, `${f} wired onto a surface`);
  }
  for (const [key, path] of Object.entries(ARENA_ART)) {
    assert.ok(path.startsWith('/textures/music-arena/'), `${key} is catalog art`);
  }
});

test('instrument disc comes from the show type alone — no fake data', () => {
  assert.equal(instrumentIconFor('piano recital').label, 'Grand piano');
  assert.equal(instrumentIconFor('Violin').label, 'Violin');
  assert.equal(instrumentIconFor('drum circle').label, 'Hand drum');
  assert.equal(instrumentIconFor('brass band').label, 'Horn');
  assert.equal(instrumentIconFor('flute').label, 'Flute');
  assert.equal(instrumentIconFor('music').label, 'Music Arena');
  assert.equal(instrumentIconFor('comedy'), null);
  assert.equal(instrumentIconFor('theater'), null);
  assert.equal(instrumentIconFor(''), null);
  assert.equal(instrumentIconFor(null), null);
});

test('hall dressing + tickets/performer bands are mounted', () => {
  const hall = read('app/persymphony/page.jsx');
  for (const key of ['proscenium', 'lighting', 'stageFloor', 'crowd', 'ribbons']) {
    assert.ok(hall.includes(`ARENA_ART.${key}`), `hall wears ${key}`);
  }
  assert.ok(hall.includes('<LyreMark'), 'lyre mark in the hall header');
  assert.ok(read('app/persymphony/tickets/page.jsx').includes('ARENA_ART.hall'), 'tickets hero');
  assert.ok(read('app/persymphony/performers/[id]/page.jsx').includes('ARENA_ART.performer'),
    'performer backdrop');
  assert.ok(read('app/persymphony/tickets/dashboard/page.jsx').includes('ARENA_ART.performer'),
    'dashboard backdrop');
});
