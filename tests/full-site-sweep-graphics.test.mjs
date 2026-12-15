// tests/full-site-sweep-graphics.test.mjs — the full-site-sweep graphics round (Merlin, Dec 10, 2026).
// The Graphics Muse sent the pack via Merlin (Dec 10 ~11:53): 12 zips,
// 151 graphics, 0 problems — per-zip counts exact, every file valid at
// its stated size, every MD5 matching full-site-sweep-graphics-map-final.csv.
// This file pins the groups whose wiring is a code change: the dino
// thumbs, the music sheet headers, the Concourse tiles, the TRON
// backpack face and the Skyscraper radial faces. Menu rows + god
// banners are pinned by tests/menu-art-wiring.test.js (file existence);
// Mars 2 + Jupiter 2 panels by tests/mars2-wraps.test.mjs and
// tests/jupiter2-panels.test.mjs.
// Run: node --test tests/full-site-sweep-graphics.test.mjs (from the repo root)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const concourseSrc = readFileSync(join(ROOT, 'components/Concourse.jsx'), 'utf8');
const orbSrc = readFileSync(join(ROOT, 'components/world/OrbButton.jsx'), 'utf8');
const coreSrc = readFileSync(join(ROOT, 'components/world/ControlsCore.jsx'), 'utf8');
const dinoSrc = readFileSync(join(ROOT, 'components/earth2/DinoSelectionMenu.jsx'), 'utf8');
const radialSrc = readFileSync(join(ROOT, 'app/skyscraper/components/RadialMenu.jsx'), 'utf8');
const musicSrc = readFileSync(join(ROOT, 'app/music/page.jsx'), 'utf8');

const DINOS = ['tyrannosaurus', 'velociraptor', 'triceratops', 'pteranodon', 'stegosaurus',
  'parasaurolophus', 'ankylosaurus', 'dilophosaurus', 'gallimimus', 'brachiosaurus'];
const RADIAL = ['inventory', 'map', 'settings', 'comms', 'auction', 'forge', 'telemetry', 'artemis', 'aquarium', 'about'];

test('the catalog holds 867 entries (646 + 24 full-site-sweep graphics + 10 solar-suite wraps + 15 perfect-storm loop wraps + 16 perfect-storm round-2 wraps + 12 alien-predator round-2 wraps + 58 backpack graphics + 10 wallet graphics)', () => {
  assert.equal(TEXTURE_DATABASE.length, 867);
});

test('the 10 dino thumbs are registered, 1170x1170, and their files exist', () => {
  for (const d of DINOS) {
    const id = `dino-${d}`;
    const entry = textureById(id);
    assert.ok(entry, `${id} is registered`);
    assert.equal(entry.file, `/textures/earth2/dinos/dino-${d}.jpg`);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 1170, `${id} width`);
    assert.equal(entry.height, 1170, `${id} height`);
    assert.ok(existsSync(join(ROOT, 'public', entry.file.slice(1))), `${id} file exists`);
    assert.equal(texturePath(id), entry.file);
  }
  assert.ok(dinoSrc.includes('function DinoThumb'), 'picker renders a thumb per dino');
  assert.ok(dinoSrc.includes('texturePath(`dino-${dino.id}`)'), 'thumb resolves through the catalog');
});

test('the 2 music sheet headers are registered, 1170x1170, and their files exist', () => {
  for (const id of ['music-sheet-track', 'music-sheet-playlist']) {
    const entry = textureById(id);
    assert.ok(entry, `${id} is registered`);
    assert.equal(entry.file, `/textures/music/${id}.jpg`);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 1170, `${id} width`);
    assert.equal(entry.height, 1170, `${id} height`);
    assert.ok(existsSync(join(ROOT, 'public', entry.file.slice(1))), `${id} file exists`);
    assert.equal(texturePath(id), entry.file);
  }
  assert.ok(musicSrc.includes("texturePath('music-sheet-track')"), 'track sheet wears its header');
  assert.ok(musicSrc.includes("texturePath('music-sheet-playlist')"), 'playlist sheet wears its header');
});

test('the 5 Concourse tiles wear art; their files exist', () => {
  const tiles = [
    ['portals', 'Menu', '/concourse-icons/menu.webp'],
    ['portalroom', 'Portals', '/concourse-icons/portals.webp'],
    ['settings', 'Settings', '/concourse-icons/settings.webp'],
    ['fintrac', 'FINTRAC', '/concourse-icons/fintrac.webp'],
    ['molly', 'ARES', '/concourse-icons/ares.webp'],
  ];
  for (const [id, label, art] of tiles) {
    assert.ok(concourseSrc.includes(`art: '${art}'`), `${label} tile carries ${art}`);
    assert.ok(existsSync(join(ROOT, 'public', art.slice(1))), `${label} tile file exists`);
  }
  // The Portals face is the fresh 512x512 gold-Omega draw: the old
  // 256x256 swirl at the same path was checked first and was not it.
  assert.ok(concourseSrc.includes("id: 'portalroom'"), 'Portals tile present');
});

test('the TRON backpack face is registered and the orb wears it', () => {
  assert.ok(orbSrc.includes("backpack: { label: 'PACK', art: '/images/shadow-realm/ui/tron-backpack.webp' }"),
    'ORB_FUNCTIONS carries backpack');
  assert.ok(existsSync(join(ROOT, 'public/images/shadow-realm/ui/tron-backpack.webp')),
    'backpack face file exists');
  assert.ok(coreSrc.includes('fn="backpack"'), 'ControlsCore passes fn="backpack" to the orb');
  assert.ok(!coreSrc.includes('BACKPACK has no TRON face yet'), 'stale no-face comment gone');
});

test('the 10 Skyscraper radial discs wear art; their files exist', () => {
  for (const name of RADIAL) {
    const art = `/images/skyscraper/radial/skyscraper-radial-${name}.webp`;
    assert.ok(radialSrc.includes(`art: "${art}"`), `${name} disc carries ${art}`);
    assert.ok(existsSync(join(ROOT, 'public', art.slice(1))), `${name} disc file exists`);
  }
  assert.ok(radialSrc.includes('{item.art && ('), 'disc renders its face with the emoji fallback');
});
