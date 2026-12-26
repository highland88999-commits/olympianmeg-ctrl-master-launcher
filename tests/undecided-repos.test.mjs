// Undecided batch 4 (Dec 26 2026): five programs replaced from
// Merlin's own GitHub repos. Static audits: his content markers
// present, telemetry/keys/CDN stripped, circle orbs, wraps,
// Hell placement for /the-afterlife at the 14 cap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PLANET_PORTALS, UNDECIDED_BUCKET, PLACED_PORTAL_COUNT,
  RENDERABLE_PORTAL_COUNT, PLANET_PORTAL_MAX, planetHoldingRoute,
} from '../lib/god-realms/planet-portals.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const PAGES = {
  afterlife: 'app/the-afterlife/page.jsx',
  mandates: 'app/merlin-mandates/page.jsx',
  bigBang: 'app/the-big-bang/page.jsx',
  t1000: 'app/t-1000/page.jsx',
  meaning: 'app/meaning-of-life/page.jsx',
};
const src = Object.fromEntries(
  Object.entries(PAGES).map(([k, rel]) => [k, read(rel)]),
);

test('no telemetry, brain-uplink, keys or CDN in any replaced page', () => {
  const banned = [
    'central_telemetry', 'track_ping', 'nexus_visitor_id',
    'logBrainAction', 'brain-uplink', 'OMEGA MIND', 'connected_repos',
    'api.ipify', 'supabase.co', 'unpkg.com', 'jsdelivr', 'cdnjs',
    'fonts.googleapis',
  ];
  for (const [name, code] of Object.entries(src)) {
    for (const s of banned) {
      assert.ok(!code.includes(s), `${name} carries banned string: ${s}`);
    }
    assert.ok(!/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/.test(code),
      `${name} carries a JWT-shaped token`);
  }
});

test('every replaced page uses circle orbs and its catalog wrap', () => {
  for (const [name, code] of Object.entries(src)) {
    assert.ok(code.includes('OrbButton'), `${name} has no OrbButton`);
    assert.ok(code.includes('-orbs.jpg'), `${name} orb faces unwrapped`);
    assert.ok(code.includes('-panel.jpg'), `${name} panel unwrapped`);
    assert.ok(code.includes('-letter.jpg'), `${name} letter unwrapped`);
    assert.ok(!code.includes('coming soon'), `${name} has a placeholder`);
  }
});

test('afterlife: Elysium Odyssey, Anubis lines, ten casket stores', () => {
  assert.ok(src.afterlife.includes('ELYSIUM ODYSSEY'));
  assert.ok(src.afterlife.includes('Welcome to the afterlife.'));
  assert.ok(src.afterlife.includes('perma-bed'));
  assert.ok(src.afterlife.includes('files.catbox.moe/znctv1.mp4'));
  for (const store of ['Titan Casket', 'Costco Caskets', 'Trusted Caskets',
    'Walmart Funeral', 'Overnight Caskets', 'Casket Depot', 'Skyline Caskets',
    'Eternal Caskets', 'Best Price Caskets', 'Fast Caskets']) {
    assert.ok(src.afterlife.includes(store), `missing store ${store}`);
  }
});

test('mandates: repo program is INNODIGYM Quantum Arcade, flagged plainly', () => {
  assert.ok(src.mandates.includes('INNODIGYM'));
  assert.ok(src.mandates.includes('P1 PLUS // DIGITAL STRENGTH'));
  assert.ok(src.mandates.includes('SHOP NOW!'));
  assert.ok(src.mandates.includes('KAPOW!'));
  assert.ok(src.mandates.includes('innodigym.com/products/innodigym-p1-plus'));
  assert.ok(src.mandates.includes('files.catbox.moe/xvrnpk.mp4'));
  assert.ok(src.mandates.includes('NO mandates text'),
    'the content mismatch must stay flagged in the source');
  assert.ok(!src.mandates.includes('window.location.href'),
    'click-anywhere-to-shop must not return');
});

test('big bang: Cosmic Genesis phases, planets, hold to accelerate', () => {
  for (const marker of ['COSMIC GENESIS', 'BEGIN', 'FIND EARTH',
    'Hold screen to accelerate', 'listen.moe/fallback',
    "'mercury'", "'earth'", "'neptune'", 'WORMHOLE', 'COSMIC EXPANSION']) {
    assert.ok(src.bigBang.includes(marker), `missing ${marker}`);
  }
});

test('t-1000: Liquid Metal Holo-Dome, four modes, media inject', () => {
  for (const marker of ['Liquid Metal Holo-Dome', 'Mode 1: Liquid Reflection',
    'Mode 2: Fluid Displacement', 'Mode 3: Sharp Displacement',
    'Mode 4: Holo-Dome Theater', 'Inject Media Feed', 'OrbitControls']) {
    assert.ok(src.t1000.includes(marker), `missing ${marker}`);
  }
});

test('meaning of life: his visualizer words and raymarch shader', () => {
  assert.ok(src.meaning.includes('Genesis'));
  assert.ok(src.meaning.includes('Interconnection'));
  assert.ok(src.meaning.includes('Transcendence'));
  assert.ok(src.meaning.includes('The universe experiencing itself'));
  assert.ok(src.meaning.includes('MAX_STEPS 90'));
  assert.ok(src.meaning.includes('Central Consciousness Core'));
});

test('old helper modules are gone with the old contents', () => {
  for (const rel of [
    'app/merlin-mandates/mandates.js',
    'app/the-big-bang/cosmos.js',
    'app/the-big-bang/universe3d.js',
    'app/t-1000/liquid.js',
    'app/t-1000/shader.js',
    'app/meaning-of-life/art.js',
    'app/meaning-of-life/movements.js',
  ]) {
    assert.ok(!existsSync(join(root, rel)), `${rel} should be deleted`);
  }
});

test('afterlife stands on Hell as the 14th portal, at the cap', () => {
  const hell = PLANET_PORTALS.find((p) => p.god === 'Hell');
  assert.ok(hell, 'Hell planet exists');
  assert.equal(hell.placed.length, 14);
  assert.equal(hell.placed[13], '/the-afterlife');
  assert.ok(hell.placed.length <= PLANET_PORTAL_MAX);
  assert.equal(planetHoldingRoute('/the-afterlife')?.god, 'Hell');
  assert.ok(!UNDECIDED_BUCKET.includes('/the-afterlife'));
  assert.equal(PLACED_PORTAL_COUNT, 199);
  assert.equal(RENDERABLE_PORTAL_COUNT, 197);
  // The other four stay undecided until Merlin places them.
  for (const route of ['/merlin-mandates', '/the-big-bang', '/t-1000', '/meaning-of-life']) {
    assert.ok(UNDECIDED_BUCKET.includes(route), `${route} still undecided`);
    assert.equal(planetHoldingRoute(route), null);
  }
});
