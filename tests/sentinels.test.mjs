// tests/sentinels.test.mjs — headless tests for the Sentinels program.
// Run: node --test tests/sentinels.test.mjs (from the repo root).
// No browser, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';

const EMBLEM_MD5 = 'f134d18579f6c6cd1bb42c0e65dce935';
const EMBLEM_BYTES = 11487;
const EMBLEM_FILE = 'public/textures/sentinels/emblem.jpg';

function md5(path) {
  return createHash('md5').update(readFileSync(path)).digest('hex');
}

function read(path) {
  return readFileSync(path, 'utf8');
}

// Comments describe the rule; the code must obey it. Strip comments first,
// the way tests/god-menus.test.js does.
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

// --- the emblem asset -------------------------------------------------------
test('emblem file exists, byte-identical to the graphic Merlin sent', () => {
  assert.ok(existsSync(EMBLEM_FILE), `${EMBLEM_FILE} exists`);
  assert.equal(statSync(EMBLEM_FILE).size, EMBLEM_BYTES);
  assert.equal(md5(EMBLEM_FILE), EMBLEM_MD5);
});

test('emblem is hardlinked to the original, not a copy', () => {
  const original =
    '/home/hatch/workspace/user/files/414B00BC-9F8D-43A6-A933-B270C300C1EF-photo-CF328511-D20E-4CB1-AC58-84DFE4AA451F.jpg';
  assert.ok(existsSync(original), 'the original graphic still exists');
  assert.equal(md5(original), EMBLEM_MD5);
  assert.equal(
    statSync(EMBLEM_FILE).ino,
    statSync(original).ino,
    'same inode — one file, two names',
  );
});

// --- the catalog entry ------------------------------------------------------
test('catalog carries the sentinels-emblem entry', async () => {
  const { TEXTURE_DATABASE, textureById, texturePath } = await import('../lib/textures/catalog.js');
  const entry = textureById('sentinels-emblem');
  assert.ok(entry, 'sentinels-emblem resolves');
  assert.equal(entry.file, '/textures/sentinels/emblem.jpg');
  assert.equal(entry.md5, EMBLEM_MD5);
  assert.equal(entry.width, 179);
  assert.equal(entry.height, 184);
  assert.equal(entry.bytes, EMBLEM_BYTES);
  assert.equal(entry.status, 'current');
  assert.equal(texturePath('sentinels-emblem'), '/textures/sentinels/emblem.jpg');
  const ids = TEXTURE_DATABASE.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'catalog ids stay unique');
});

// --- program data -----------------------------------------------------------
test('program data: emblem, role and mission in plain words', async () => {
  const { SENTINELS_PROGRAM, SENTINELS_EMBLEM_PATH } = await import('../lib/sentinels/program.js');
  assert.equal(SENTINELS_PROGRAM.id, 'sentinels');
  assert.equal(SENTINELS_PROGRAM.route, '/sentinels');
  assert.equal(SENTINELS_EMBLEM_PATH, '/textures/sentinels/emblem.jpg');
  assert.ok(SENTINELS_PROGRAM.role.length > 10, 'role copy exists');
  assert.ok(SENTINELS_PROGRAM.mission.length > 40, 'mission copy exists');
  assert.ok(SENTINELS_PROGRAM.oath.length > 5, 'oath copy exists');
});

// --- dual registry: the hub entry -------------------------------------------
test('god-menus.js homes sentinels under ARTEMIS', () => {
  const src = read('lib/god-menus.js');
  assert.ok(src.includes("god: 'ARTEMIS'"));
  assert.ok(src.includes("'sentinels'"));
  const home = src.split("god: 'ARTEMIS'")[1].split('},')[0];
  assert.ok(home.includes("'sentinels'"), 'sentinels sits in the ARTEMIS satellites array');
});

test('satellites.ts registers sentinels under ARTEMIS (dual-registry rule)', () => {
  const src = read('lib/i18n/satellites.ts');
  assert.ok(
    src.includes('key: "sentinels", route: "/sentinels", pos: "ARTEMIS"'),
    'satellites.ts entry present',
  );
});

test('en.json carries the sentinels display strings', () => {
  const en = JSON.parse(read('lib/i18n/locales/en.json'));
  assert.equal(en['sat.sentinels.title'], 'Sentinels');
  assert.equal(en['sat.sentinels.subtitle'], 'The watch of the Blade Runner world');
});

test('the route resolves to a page and the 3D display exists', () => {
  assert.ok(existsSync('app/sentinels/page.jsx'), 'app/sentinels/page.jsx exists');
  assert.ok(existsSync('app/sentinels/world3d.js'), 'app/sentinels/world3d.js exists');
  assert.ok(existsSync('components/sentinels/SentinelEmblem.jsx'), 'emblem component exists');
  assert.ok(existsSync('lib/sentinels/program.js'), 'lib/sentinels/program.js exists');
  assert.ok(existsSync('lib/sentinels/roster.js'), 'lib/sentinels/roster.js exists');
});

// --- roster: device-local only ----------------------------------------------
test('roster state is device-local: localStorage, no fetch, no Supabase', () => {
  const src = stripComments(read('lib/sentinels/roster.js'));
  assert.ok(src.includes('localStorage'), 'roster reads/writes localStorage');
  assert.ok(!src.includes('fetch('), 'no network fetch in the roster');
  assert.ok(!src.toLowerCase().includes('supabase'), 'no Supabase in the roster');
  assert.ok(src.includes('sentinels-roster-v1'), 'versioned storage key');
});

// --- NAMING COLLISION: the ARES Sentinel agent is never touched -------------
// "Sentinel" already means the ARES learning agent (lib/ares/agents.js +
// lib/ares/config.js). This program must not import it, reference it, or
// change it. The program lives in lib/sentinels/ + app/sentinels/ +
// components/sentinels/ only.
test('no Sentinels file imports or references lib/ares', () => {
  const dirs = ['lib/sentinels', 'app/sentinels', 'components/sentinels'];
  for (const dir of dirs) {
    for (const file of readdirSync(dir)) {
      const src = stripComments(read(`${dir}/${file}`));
      assert.ok(!src.includes('lib/ares'), `${dir}/${file} must not reference lib/ares`);
      assert.ok(!src.includes('ares/agents'), `${dir}/${file} must not reference ares/agents`);
      assert.ok(!src.includes('sentinelEnabled'), `${dir}/${file} must not touch sentinelEnabled`);
    }
  }
});

test('the ARES Sentinel agent files carry no sentinels-program trace', () => {
  for (const file of ['lib/ares/agents.js', 'lib/ares/config.js']) {
    assert.ok(existsSync(file), `${file} still exists`);
    const src = read(file);
    assert.ok(!src.includes('sentinels'), `${file} must not mention the Sentinels program`);
    assert.ok(!src.includes('Sentinels'), `${file} must not mention the Sentinels program`);
  }
  // The pre-existing ARES agent is still there, untouched.
  assert.ok(read('lib/ares/agents.js').includes("name: 'Sentinel'"));
  assert.ok(read('lib/ares/config.js').includes('sentinelEnabled'));
});

// --- controls law: orbs, not rectangles; no barriers -------------------------
test('page controls are circle orbs and the page sets no barriers', () => {
  const src = read('app/sentinels/page.jsx');
  assert.ok(src.includes('OrbButton'), 'controls use the shared OrbButton');
  assert.ok(!src.includes('<button'), 'no raw rectangular <button> elements');
  assert.ok(!src.toLowerCase().includes('barrier'), 'no barriers anywhere on the page');
  assert.ok(!src.toLowerCase().includes('clamp('), 'no clamps anywhere on the page');
  assert.ok(src.includes('/blade-runner'), 'gate orb points at the Blade Runner world');
});
