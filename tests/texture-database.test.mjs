// Texture database (Dec 2, 2026): every texture Merlin sent tonight,
// one catalog entry each, saved in the repo for the world engine and
// future builds — not as one-off copies.
//
// Verifies lib/textures/catalog.js: 28 entries, unique ids, every file

// in the tree, non-empty, byte-identical (md5) to the file Merlin sent
// and to the md5 recorded in the entry; the status split (25 current,
// 2 alternate, 1 unassigned); and the lookups the world engine uses.
// Entry 19 is the ghost aura (Dec 5) — PROCEDURAL, no file: the
// file/md5 checks skip it (file null, md5 null, bytes is the
// generated RGBA buffer size).
// The Fortress loaders resolve through the catalog — the last test
// proves the Fortress path constants ARE the catalog paths.
//
// MERGED Dec 5, 2026 (push-all-4): head 14 + solar-sail 2 + chain
// hot-metal 1 + lava walls/floors 2 (hermes' lava-floors use text wins)
// + hermes gold-floor + portal-frost 2 + stone 4 + ghost-aura 1 + drones 1 + sentinels emblem 1.
// fire-flames is 'current' now (chain round: flame shell around the
// Ghost Rider chain); rock-grey-green is the only unassigned entry.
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
  'rock-stone': 'EB9E3C89-9D74-4C2D-A0CF-565E3FF18CCB-photo-85CA6F6C-96C1-4608-AB5B-FC6E7A8D677B.jpg',
  'medusa-snake-scales': '35F194DE-0277-477E-AFA1-03ACE403D28D-photo-9719CA8C-4C85-4A76-8B05-1422F95735B2.jpg',
  'medusa-lair-floor': '31746D4C-8CC9-456F-9D1B-F71CF972A453-photo-61145944-036F-46D7-87C9-0E679E3068DE.jpg',
  'medusa-lair-walls': '71CE71D5-9FC1-4DEA-8183-9B18A433D6DD-photo-7DDB634E-E6ED-4377-98DD-4B357B57FF51.jpg',
  'solar-sail-gold-panels': 'CE8199F7-54EA-468B-90C3-63C78C03537B-photo-7DE70974-F3FE-4870-843B-A696AFDA42A1.jpg',
  'solar-sail-blue-grid': '48ADAA5C-35B4-4AB5-994F-187BF6C12933-photo-6B3A8664-C309-4E99-A78A-EC75922E6ACD.jpg',
  'ghost-rider-hot-metal': '14D2ECCC-2B6B-4C92-BEF0-1FBE6E1B2606-photo-FC3F7505-6CDD-459F-A33D-68304EBF6A7A.jpg',
  'ghost-rider-lava-walls': '7354FE68-1A04-459A-AA64-A11A111BD819-photo-514E41CC-88F6-45D8-ADE9-3B3CDF973EEE.jpg',
  'ghost-rider-lava-floors': 'C4ED2070-BDA5-4329-904D-08453A436DD4-photo-5F13E3A2-9CCF-421B-BE1D-B85E2F94A963.jpg',
  'hermes-mall-gold-floor': '05470EB0-6624-4935-941C-C4B9D9DEEA46-photo-9BAB0DC9-85DB-4CFE-A8C9-53C7DD8735ED.jpg',
  'streaming-drones-gold-streaks': '7068A727-65FD-4B83-B60E-450A0883976B-photo-5D825464-7FF5-48FA-A56B-6D63D42FB2CF.jpg',
  'hermes-portal-frost': 'C6563F51-4FF3-4D29-B998-0C1E5B779629-photo-D0FFB61A-12E9-4BC1-8299-E629C2646F37.jpg',
  'sentinels-emblem': '414B00BC-9F8D-43A6-A933-B270C300C1EF-photo-CF328511-D20E-4CB1-AC58-84DFE4AA451F.jpg',
  // Mars 2 night-lighting round (Merlin, Dec 6, 2026): the seven
  // Blade Runner wrap panels that dress the build-mode borders
  // (one per building/plot type) — Merlin's photos, same files
  // the texture-wrap round registered, md5-verified.
  'blade-runner-wrap-dragon': 'A9D0814C-9886-4ED4-8C6C-45886D8882D9-photo-EAF968B3-0097-4474-B3AE-428944D88C10.jpg',
  'blade-runner-wrap-phoenix': '6ADFB553-6872-4ED0-A1FC-28F6752994C6-photo-70D9017E-A974-4AE3-997D-58532787EF86.jpg',
  'blade-runner-wrap-jellyfish': 'D6EFF9C1-8296-4819-8567-0AAAFA846815-photo-ACB9FD93-9FA0-4C45-BC44-2E4F78801CDB.jpg',
  'blade-runner-wrap-wave': 'DF8D3F32-DA92-4B5F-A57A-7071B23BDF54-photo-895D9D9E-1977-4F6C-9B88-32C453BD32E7.jpg',
  'blade-runner-wrap-panther': '30C6E00E-5F62-4BC3-AA60-E529719C04E7-photo-68AEF8CD-ACF8-498F-8F22-8CF480C509B4.jpg',
  'blade-runner-wrap-tea-house': 'CE4943A0-24BA-4C9C-BC73-06CCB430B8B0-photo-39DC042A-5DAF-4EE9-BA09-EE406C5A486A.jpg',
  'blade-runner-wrap-harbor': '60B2120D-904D-4809-8810-9800FFB6E1BA-photo-340E4968-0040-4601-BB78-74B5D0FE3FC6.jpg',
};

const md5 = (path) => createHash('md5').update(readFileSync(path)).digest('hex');

test('the database holds all 35 textures, unique ids, known statuses', () => {
  assert.equal(TEXTURE_DATABASE.length, 35);

  const ids = TEXTURE_DATABASE.map((t) => t.id);
  assert.equal(new Set(ids).size, 35, 'ids are unique');

  for (const t of TEXTURE_DATABASE) {
    // A procedural entry (ghost-aura) has no file and no md5 —
    // the file checks below skip it; everything else still holds.
    assert.ok(t.id && t.name && t.use && t.source,
      `${t.id} carries id + name + use + source`);
    if (t.procedural) {
      assert.equal(t.file, null, `${t.id} is procedural: no file`);
      assert.equal(t.md5, null, `${t.id} is procedural: no md5`);
    } else {
      assert.ok(t.file, `${t.id} carries a file`);
      assert.ok(t.file.startsWith('/textures/'), `${t.id} lives under /textures/`);
      assert.match(t.md5, /^[0-9a-f]{32}$/, `${t.id} records an md5`);
    }
    assert.ok(['current', 'alternate', 'unassigned'].includes(t.status),
      `${t.id} has a known status`);
    assert.ok(Number.isInteger(t.width) && t.width > 0, `${t.id} records width`);
    assert.ok(Number.isInteger(t.height) && t.height > 0, `${t.id} records height`);
    assert.ok(Number.isInteger(t.bytes) && t.bytes > 1000, `${t.id} records bytes`);
  }
  assert.equal(texturesByStatus('current').length, 32);

  assert.equal(texturesByStatus('alternate').length, 2);
  assert.equal(texturesByStatus('unassigned').length, 1);
});

test('every database file is in the tree and byte-identical to Merlin\'s original', () => {
  for (const entry of TEXTURE_DATABASE) {
    if (entry.procedural) continue; // no file to check — see the ghost-aura test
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
  assert.equal(textureById('fire-flames').status, 'current', 'fire has its home now: the flame shell around the Ghost Rider chain');
  assert.equal(texturePath('ghost-rider-hot-metal'), '/textures/ghost-rider/hot-metal.jpg');
  assert.equal(textureById('ghost-rider-hot-metal').status, 'current', 'hot metal wraps the Ghost Rider chain');
  assert.equal(texturePath('ghost-rider-lava-walls'), '/textures/ghost-rider/lava-walls.jpg');
  assert.equal(textureById('ghost-rider-lava-walls').status, 'current', 'lava walls wrap the Rider world walls');
  assert.equal(texturePath('ghost-rider-lava-floors'), '/textures/ghost-rider/lava-floors.jpg');
  assert.equal(textureById('ghost-rider-lava-floors').status, 'current', 'lava floors has its homes: the Rider floor + the Hermes borders');
  assert.equal(texturePath('hermes-mall-gold-floor'), '/textures/mall/hermes-gold-floor.jpg');
  assert.equal(textureById('hermes-mall-gold-floor').status, 'current', 'gold floor has its home: the Hermes Mall concourse');
  assert.equal(texturePath('hermes-portal-frost'), '/textures/mall/hermes-portal-frost.jpg');
  assert.equal(textureById('hermes-portal-frost').status, 'current', 'portal frost has its home: the Hermes store portal');
  assert.equal(texturePath('solar-sail-gold-panels'), '/textures/solar-sail/gold-panels.jpg');
  assert.equal(textureById('solar-sail-gold-panels').status, 'current', 'gold panels wrap the hub glider sail');
  assert.equal(texturePath('solar-sail-blue-grid'), '/textures/solar-sail/blue-grid.jpg');
  assert.equal(textureById('solar-sail-blue-grid').status, 'current', 'blue grid wraps the hub glider board');
  assert.equal(textureById('no-such-texture'), null);
  assert.equal(texturePath('no-such-texture'), null);
  assert.equal(textureById('ghost-aura').procedural, true, 'ghost-aura is procedural');
  assert.equal(texturePath('ghost-aura'), null, 'a procedural wrap has no path to load');
  assert.deepEqual(
    texturesByStatus('alternate').map((t) => t.id).sort(),
    ['rock-granite', 'rock-obsidian']);
  assert.deepEqual(
    texturesByStatus('unassigned').map((t) => t.id).sort(),
    ['rock-grey-green']);
  assert.deepEqual(
    texturesByStatus('current').map((t) => t.id).sort(),
    ['acid-bubbling', 'blade-runner-wrap-dragon', 'blade-runner-wrap-harbor',
     'blade-runner-wrap-jellyfish', 'blade-runner-wrap-panther',
     'blade-runner-wrap-phoenix', 'blade-runner-wrap-tea-house',
     'blade-runner-wrap-wave', 'blood-flesh', 'fire-flames', 'fortress-blue-light',
     'fortress-crystal-frost', 'fortress-frost-floor-walls',
     'fortress-mountain-blue-rock', 'fortress-snow', 'ghost-aura',
     'ghost-rider-hot-metal', 'ghost-rider-lava-floors', 'ghost-rider-lava-walls',
     'hermes-mall-gold-floor', 'hermes-portal-frost', 'medusa-lair-floor',
     'medusa-lair-walls', 'medusa-snake-scales', 'ocean-water', 'rain-drops',
     'rock-sandstone', 'rock-stone', 'sentinels-emblem', 'solar-sail-blue-grid',
     'solar-sail-gold-panels', 'streaming-drones-gold-streaks']);

});

test('the Fortress world loads its textures FROM the database entries', () => {
  assert.equal(CRYSTAL_FROST_IMAGE, texturePath('fortress-crystal-frost'));
  assert.equal(FLOOR_WALL_FROST_IMAGE, texturePath('fortress-frost-floor-walls'));
  assert.equal(BLUE_LIGHT_IMAGE, texturePath('fortress-blue-light'));
  assert.equal(SNOW_IMAGE, texturePath('fortress-snow'));
  assert.equal(MOUNTAIN_BLUE_ROCK_IMAGE, texturePath('fortress-mountain-blue-rock'));
});
