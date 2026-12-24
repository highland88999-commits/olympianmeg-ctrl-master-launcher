// tests/flying-dutchman-wraps.test.mjs
// Merlin, Dec 23 2026: "Wrap the Flying Dutchman and perfect that
// world"; Dec 24: wraps for the entire menu, background to buttons
// to the letters. Pins: every wrap file exists in public/, every mesh
// material in the world builders carries a map (zero bare flat
// colours), wraps mirror in every edge, gameplay controls are plain
// circle orbs (no rectangles), fullscreen on sail, and non-default
// skins keep a catalog wrap instead of going bare.
// Run: node --test tests/flying-dutchman-wraps.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { DUTCHMAN_WRAPS } from '../lib/flying-dutchman/wraps.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const page = read('../app/flying-dutchman/page.jsx');
const sea = read('../app/flying-dutchman/sea3d.js');
const ship = read('../app/flying-dutchman/ship3d.js');
const world = read('../app/flying-dutchman/world3d.js');
const cgi = read('../lib/flying-dutchman/cgi.js');
const wraps = read('../lib/flying-dutchman/wraps.js');

test('every Dutchman wrap file exists in public/', () => {
  const entries = Object.entries(DUTCHMAN_WRAPS);
  assert.ok(entries.length >= 20, `register too small: ${entries.length}`);
  for (const [name, file] of entries) {
    assert.ok(file.startsWith('/textures/'), `${name} not a catalog wrap: ${file}`);
    assert.ok(
      existsSync(new URL(`../public${file}`, import.meta.url)),
      `${name} wrap missing on disk: ${file}`,
    );
  }
});

test('wraps mirror in every edge', () => {
  assert.match(wraps, /tex\.wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(wraps, /tex\.wrapT = THREE\.MirroredRepeatWrapping/);
  for (const [name, src] of [['sea', sea], ['ship', ship], ['world', world], ['cgi', cgi]]) {
    assert.ok(!/THREE\.RepeatWrapping/.test(src.replace(/MirroredRepeatWrapping/g, '')),
      `${name} still has a non-mirrored repeat wrap`);
  }
});

test('zero bare flat-colour mesh materials in the world builders', () => {
  // Every Mesh*Material construction must carry a map in its options
  // (catalog wrap, procedural canvas, or sprite texture).
  for (const [name, src] of [['sea3d', sea], ['ship3d', ship], ['world3d', world], ['cgi', cgi], ['page', page]]) {
    const constructions = src.match(/new THREE\.Mesh(?:Standard|Basic|Phong|Lambert)Material\(\{[\s\S]*?\}\)/g) || [];
    assert.ok(constructions.length > 0, `${name}: no materials found`);
    for (const c of constructions) {
      assert.match(c, /map:/, `${name}: bare material: ${c.slice(0, 120)}`);
    }
  }
});

test('sea, sky, hull, islands and kraken wear their wraps', () => {
  assert.match(sea, /DUTCHMAN_WRAPS\.sea/);
  assert.match(sea, /DUTCHMAN_WRAPS\.sky/);
  assert.match(sea, /DUTCHMAN_WRAPS\.kraken/);
  assert.match(ship, /DUTCHMAN_WRAPS\.hull/);
  assert.match(ship, /DUTCHMAN_WRAPS\.deck/);
  assert.match(ship, /DUTCHMAN_WRAPS\.crew/);
  assert.match(world, /DUTCHMAN_WRAPS\.rock/);
  assert.match(world, /DUTCHMAN_WRAPS\.sand/);
  assert.match(world, /setAttribute\('uv'/, 'island geometry needs UVs for its wrap');
});

test('non-default skins keep a catalog wrap, default keeps blue metal', () => {
  assert.match(ship, /applyScratchedToMaterial\(m, 'blue'\)/);
  assert.match(ship, /applyDutchmanWrap\(m, DUTCHMAN_WRAPS\.hull, 4, 2\)/);
  assert.match(ship, /applyDutchmanWrap\(m, DUTCHMAN_WRAPS\.iron, 3, 1\)/);
  assert.ok(!/m\.map = null/.test(ship), 'a skin change must never strip the wrap bare');
});

test('gameplay controls are plain circle orbs, fullscreen on sail', () => {
  for (const label of ['Fire port broadside', 'Fire starboard broadside', 'Drop anchor', 'Dock']) {
    assert.ok(page.includes(`aria-label="${label}"`) || page.includes(`'${label}'`),
      `missing orb control: ${label}`);
  }
  assert.match(page, /h-\[72px\] w-\[72px\][^"]*rounded-full/);
  assert.ok(!/w-\[88px\] rounded-xl/.test(page), 'rectangle cannon buttons deleted');
  assert.ok(!/WEIGH ANCHOR' : '⚓ ANCHOR/.test(page), 'rectangle anchor button deleted');
  assert.match(page, /function goFullscreen\(\)/);
  assert.match(page, /function startSolo\(\) \{\s*goFullscreen\(\);/);
  assert.ok(!/requestFullscreen[\s\S]{0,200}button/i.test(page), 'no fullscreen button');
});

test('entire menu wrapped: background, buttons, letters', () => {
  const menu = page.slice(page.indexOf('function menuWrapBg'), page.indexOf('function WaitingScreen'));
  assert.ok(menu.length > 0, 'menu wrap helpers present');
  // Background wears storm sky + sea wraps.
  assert.match(menu, /DUTCHMAN_WRAPS\.sky/);
  assert.match(menu, /DUTCHMAN_WRAPS\.sea/);
  // Letters are filled with the graphic itself.
  assert.match(menu, /WebkitBackgroundClip: 'text'/);
  assert.match(menu, /backgroundClip: 'text'/);
  assert.match(menu, /WebkitTextFillColor: 'transparent'/);
  for (const label of ['THE CURSED SEA', 'THE FLYING', 'SOLO VOYAGE', 'DUEL ANOTHER CAPTAIN', 'CREATE DUEL', 'JOIN']) {
    assert.ok(menu.includes(label), `menu label missing: ${label}`);
  }
  // Buttons + code input wear wraps (sea / kraken / deck / dark wood).
  for (const wrap of ['sea', 'kraken', 'deck', 'darkWood', 'gold', 'sail']) {
    assert.ok(menu.includes(`DUTCHMAN_WRAPS.${wrap}`), `menu missing ${wrap} wrap`);
  }
  assert.match(menu, /menuWrapBg\(DUTCHMAN_WRAPS\.sea/);
  assert.match(menu, /menuWrapBg\(DUTCHMAN_WRAPS\.kraken/);
  assert.match(menu, /menuWrapBg\(DUTCHMAN_WRAPS\.deck/);
  assert.match(menu, /dutchman-code-input::placeholder/);
  // No bare flat-colour menu surfaces left.
  for (const flat of ['bg-[#020608]', 'bg-emerald-500', 'bg-red-950', 'bg-black/60', 'bg-zinc-800', 'text-emerald-100', 'text-zinc-400']) {
    assert.ok(!menu.includes(flat), `flat menu surface left: ${flat}`);
  }
});
