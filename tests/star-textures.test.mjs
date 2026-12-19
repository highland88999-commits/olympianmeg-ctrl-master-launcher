import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { STAR_TEXTURES, starTextureFor, starTexturePath } from '../lib/stars/textures.js';
import { STAR_TYPES, starById } from '../lib/solar/stars.js';
import { textureById } from '../lib/textures/catalog.js';
import { heliumFromStar } from '../lib/ships/helium.js';

test('star textures: 9 spectral types, titled, files exist byte-true', () => {
  assert.equal(STAR_TEXTURES.length, 9);
  const titles = STAR_TEXTURES.map((s) => s.title);
  for (const t of ['O — Blue-White', 'B — Blue Giant', 'A — White', 'F — Yellow-White',
    'G — Yellow Sun', 'K — Orange', 'M — Red Dwarf', 'Red Giant', 'White Dwarf']) {
    assert.ok(titles.includes(t), t);
  }
  for (const s of STAR_TEXTURES) {
    const path = new URL(`../public${s.file}`, import.meta.url);
    const data = fs.readFileSync(path);
    assert.ok(data.length > 50000, s.file);
    const cat = textureById(s.catalogId);
    assert.ok(cat, s.catalogId);
    assert.equal(cat.file, s.file);
    assert.equal(cat.md5, crypto.createHash('md5').update(data).digest('hex'));
    assert.equal(cat.width, 1170); assert.equal(cat.height, 585);
  }
});

test('solar suite: every creation type has a texture + helium rate', () => {
  assert.equal(STAR_TYPES.length, 9);
  for (const s of STAR_TYPES) {
    assert.ok(starTextureFor(s.id), s.id);
    assert.ok(starTexturePath(s.id).startsWith('/textures/stars/'));
    assert.ok(heliumFromStar(s.id) > 0, s.id);
  }
  // legacy ids persisted in existing systems still resolve
  for (const id of ['red-dwarf', 'orange-dwarf', 'yellow', 'white-dwarf', 'red-giant', 'blue-giant']) {
    assert.ok(starById(id), id);
  }
  assert.equal(starTexturePath('nope'), null);
});

test('blue giant above tree: B texture surface, no blue glow halo', () => {
  const baseball = fs.readFileSync(new URL('../components/hub-baseball/Baseball.jsx', import.meta.url), 'utf8');
  const blue = baseball.slice(baseball.indexOf('function BlueGiantStar'), baseball.indexOf('export default function Baseball'));
  assert.ok(blue.includes('/textures/stars/b-blue-giant.jpg'));
  assert.ok(!blue.includes('AdditiveBlending'), 'no glow shells/sprite');
  assert.ok(!blue.includes('<sprite'), 'no halo sprite');
  const tree = fs.readFileSync(new URL('../lib/seasonal/tree.js', import.meta.url), 'utf8');
  assert.ok(tree.includes('/textures/stars/b-blue-giant.jpg'));
  assert.ok(!tree.includes('sunGlow = new THREE.Sprite'), 'tree topper glow gone');
});

test('picker: titled wrap preview cards, selected state', () => {
  const suite = fs.readFileSync(new URL('../components/solar/SolarSuite.jsx', import.meta.url), 'utf8');
  assert.ok(suite.includes('starTextureFor(s.id)'));
  assert.ok(suite.includes('tex.title'));
  assert.ok(suite.includes('aria-pressed={picked}'));
  const render = fs.readFileSync(new URL('../lib/solar/render.js', import.meta.url), 'utf8');
  assert.ok(render.includes('starTexturePath(def.id)'));
  assert.ok(render.includes('MirroredRepeatWrapping'));
});
