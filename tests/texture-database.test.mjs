// Texture database (Dec 2, 2026): every texture Merlin sent tonight,
// one catalog entry each, saved in the repo for the world engine and
// future builds — not as one-off copies.
//
// Verifies lib/textures/catalog.js: 14 entries, unique ids, every file
// in the tree, non-empty, byte-identical (md5) to the file Merlin sent
// and to the md5 recorded in the entry; the status split (10 current,
// 2 alternate, 2 unassigned); and the lookups the world engine uses.
// The Fortress loaders resolve through the catalog — the last test
// proves the Fortress path constants ARE the catalog paths.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TEXTURE_DATABASE,
  textureById,
  texturePath,
  texturesByStatus,
} from '../lib/textures/catalog.js';
import {
  CRYSTAL_FROST_IMAGE,
  FLOOR_WALL_FROST_IMAGE,
  BLUE_LIGHT_IMAGE,
  SNOW_IMAGE,
  MOUNTAIN_BLUE_ROCK_IMAGE,
} from '../lib/fortress/frost-textures.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const USER_FILES = '/home/hatch/workspace/user/files';

// Merlin's original filename per catalog id (the source of truth the
// tree file must match byte-for-byte).
const ORIGINALS = {
  'fortress-crystal-frost': '02D8EC46-E256-450C-A5C1-4257E4C86A20-photo-3B257AB2-325C-4D2B-9454-71D54D0315AA.jpg',
  'fortress-frost-floor-walls': 'A7D46355-AD0A-4046-9C3F-C2BE849F47AD-photo-D1BFFF71-85C2-4D10-A6D1-AE7EE14D5597.jpg',
  'fortress-blue-light': '05DC3A7A-BACE-4480-8CE4-04644D27E340-photo-2D180FB8-C4EA-44E0-93F5-E009F75BBD26.jpg',
  'fortress-snow': 'AFF32260-3CFA-4C7D-A305-7730F9058856-photo-0EAA8A27-0075-4500-88B6-B0ED0F2D2B79.jpg',
  'fortress-mountain-blue-rock': '540BB153-6E02-4FE1-9A45-4CDA44FB323B-photo-C4A52267-7C35-42F8-9964-7095806C17AF.jpg',
  'rock-granite': '595AE0E7-6018-4B79-A017-D2DEB8404624-photo-DD870D59-4210-4FB2-9738-9BD7D278DD98.jpg',
  'rock-obsidian': 'B9282204-BE12-4F94-A00F-8D86FCBE105A-photo-D1C8A66B-FD47-44FE-9C97-E28952570D84.jpg',
  'rock-grey-green': '4A4A81E2-767A-4FCC-B979-E870EB52B24B-photo-7CD7716F-120F-4F8E-A83F-29D9B04C0A64.jpg',
  'rock-sandstone': '200E2328-9091-4119-B428-CAC51C7C3E15-photo-AB5D8CE2-1D7D-4BF4-B3A3-F79C90E74B26.jpg',
  'fire-flames': '12E9C236-576C-4BBD-A573-5754585F72B3-photo-7DFA35A8-F09C-4390-AA45-8AC0A7CB7E31.jpg',
  'rain-drops': '85E19BEC-A0D1-4E37-A541-982023F743C3-photo-1AC77B19-3E45-4CD3-9544-7FDD1BBD3074.jpg',
  'ocean-water': 'C75ABCD2-F75D-4034-A0A1-0B4C8A28B231-photo-7B276FD3-A7C6-4ED4-87D2-D6CBC9C689E0.jpg',
  'blood-flesh': '5E93300D-186D-490C-A424-31D057A4045F-photo-9B336F15-7C7C-4C7A-B9C5-AC631DC3CC19.jpg',
  'acid-bubbling': '4F8188F0-6ED1-4E62-9499-8B2E9480F063-photo-9C3F07FA-5742-4705-ADC9-6F1480452076.jpg',
};

const md5 = (path) => createHash('md5').update(readFileSync(path)).digest('hex');

test('the database holds all 14 textures, unique ids, known statuses', () => {
  assert.equal(TEXTURE_DATABASE.length, 14);
  const ids = TEXTURE_DATABASE.map((t) => t.id);
  assert.equal(new Set(ids).size, 14, 'ids are unique');
  for (const t of TEXTURE_DATABASE) {
    assert.ok(t.id && t.name && t.file && t.use && t.source,
      `${t.id} carries id + name + file + use + source`);
    assert.ok(['current', 'alternate', 'unassigned'].includes(t.status),
      `${t.id} has a known status`);
    assert.ok(t.file.startsWith('/textures/'), `${t.id} lives under /textures/`);
    assert.ok(Number.isInteger(t.width) && t.width > 0, `${t.id} records width`);
    assert.ok(Number.isInteger(t.height) && t.height > 0, `${t.id} records height`);
    assert.ok(Number.isInteger(t.bytes) && t.bytes > 1000, `${t.id} records bytes`);
    assert.match(t.md5, /^[0-9a-f]{32}$/, `${t.id} records an md5`);
  }
  assert.equal(texturesByStatus('current').length, 10);
  assert.equal(texturesByStatus('alternate').length, 2);
  assert.equal(texturesByStatus('unassigned').length, 2);
});

test('every database file is in the tree and byte-identical to Merlin\'s original', () => {
  for (const entry of TEXTURE_DATABASE) {
    const treePath = join(REPO, 'public', entry.file);
    assert.ok(existsSync(treePath), `${entry.id}: ${entry.file} exists in the tree`);
    assert.equal(statSync(treePath).size, entry.bytes,
      `${entry.id}: tree size matches the catalog`);
    assert.equal(md5(treePath), entry.md5,
      `${entry.id}: tree md5 matches the catalog`);
    const origPath = join(USER_FILES, ORIGINALS[entry.id]);
    assert.ok(existsSync(origPath), `${entry.id}: Merlin's original is still there`);
    assert.equal(md5(treePath), md5(origPath),
      `${entry.id}: tree file matches Merlin's original byte-for-byte`);
  }
});

test('lookups: by id, by path, by status; unknown id is null', () => {
  assert.equal(textureById('fortress-snow').name, 'Snow');
  assert.equal(texturePath('fortress-snow'), '/textures/fortress/snow.jpg');
  assert.equal(texturePath('rock-sandstone'), '/textures/rock/sandstone.jpg');
  assert.equal(texturePath('rain-drops'), '/textures/rain/rain.jpg');
  assert.equal(texturePath('ocean-water'), '/textures/ocean/ocean.jpg');
  assert.equal(texturePath('blood-flesh'), '/textures/blood/blood.jpg');
  assert.equal(texturePath('acid-bubbling'), '/textures/acid/acid.jpg');
  assert.equal(textureById('rock-sandstone').status, 'current', 'sandstone has its home now: sand grains in sandstorms');
  assert.equal(textureById('fire-flames').status, 'unassigned', 'fire still has no home');
  assert.equal(textureById('no-such-texture'), null);
  assert.equal(texturePath('no-such-texture'), null);
  assert.deepEqual(
    texturesByStatus('alternate').map((t) => t.id).sort(),
    ['rock-granite', 'rock-obsidian']);
  assert.deepEqual(
    texturesByStatus('unassigned').map((t) => t.id).sort(),
    ['fire-flames', 'rock-grey-green']);
  assert.deepEqual(
    texturesByStatus('current').map((t) => t.id).sort(),
    ['acid-bubbling', 'blood-flesh', 'fortress-blue-light', 'fortress-crystal-frost',
     'fortress-frost-floor-walls', 'fortress-mountain-blue-rock', 'fortress-snow',
     'ocean-water', 'rain-drops', 'rock-sandstone']);
});

test('the Fortress world loads its textures FROM the database entries', () => {
  assert.equal(CRYSTAL_FROST_IMAGE, texturePath('fortress-crystal-frost'));
  assert.equal(FLOOR_WALL_FROST_IMAGE, texturePath('fortress-frost-floor-walls'));
  assert.equal(BLUE_LIGHT_IMAGE, texturePath('fortress-blue-light'));
  assert.equal(SNOW_IMAGE, texturePath('fortress-snow'));
  assert.equal(MOUNTAIN_BLUE_ROCK_IMAGE, texturePath('fortress-mountain-blue-rock'));
});
