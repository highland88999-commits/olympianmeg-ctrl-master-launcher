// Solar suite interface graphics (Merlin, Dec 9, 2026): the Graphics
// Muse's 12-graphic delivery (3 zips: solar-suite-interface,
// hub-icons, christmas-coca-cola-banner) registered in the texture
// catalog — 6 suite interface faces (incl. the REGEN panel header:
// planets on shared faint system rings around the central star, no
// individual rings), 5 hub icon faces, 1 Christmas Coca-Cola banner
// wired as the house entry on all 96 tower boards. The 44-cap is
// gone (raised to 96 Dec 9): the manifest overrides all 96 boards.
// Run: node tests/solar-suite-interface-graphics.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import { hubWrapRow } from '../lib/hub/wraps.js';
import { manifestToOverrides } from '../lib/billboards/overrides.js';

const EXPECTED = [
  { id: 'solar-suite-orb', file: '/textures/solar-suite/solar-suite-orb.jpg', md5: '8065994039653ac71e0b85fec4fd50c6', width: 1170, height: 1170, bytes: 106023 },
  { id: 'solar-suite-panel-header', file: '/textures/solar-suite/solar-suite-panel-header.jpg', md5: '2b39e2c4400b205b6917d423e4e326be', width: 1170, height: 1170, bytes: 142027 },
  { id: 'solar-suite-tab-create', file: '/textures/solar-suite/solar-suite-tab-create.jpg', md5: '1ebbb8bd7c1e178ff39e10c33545e89a', width: 1170, height: 1170, bytes: 102422 },
  { id: 'solar-suite-tab-bookmarks', file: '/textures/solar-suite/solar-suite-tab-bookmarks.jpg', md5: 'd8f7119a7c9df2ea594eed3304a86ccf', width: 1170, height: 1170, bytes: 111124 },
  { id: 'solar-suite-tab-stars', file: '/textures/solar-suite/solar-suite-tab-stars.jpg', md5: 'cb1c1967e5c0156b5a6cde41878e7f9e', width: 1170, height: 1170, bytes: 71085 },
  { id: 'solar-suite-starter-card', file: '/textures/solar-suite/solar-suite-starter-card.jpg', md5: '10491461a1422f1012e57cdd7f555654', width: 1170, height: 1170, bytes: 201317 },
  { id: 'hub-angle-view-orb', file: '/textures/hub/menu/hub-angle-view-orb.jpg', md5: 'dfd2e2f3a582834288e825a6533088b0', width: 1170, height: 1170, bytes: 142102 },
  { id: 'hub-glider-dismount-orb', file: '/textures/hub/menu/hub-glider-dismount-orb.jpg', md5: '8199452aaea670e0b6bc5e02c018474a', width: 1170, height: 1170, bytes: 60045 },
  { id: 'hub-baseball-quit-orb', file: '/textures/hub/menu/hub-baseball-quit-orb.jpg', md5: '03503bc1a428440df6ddaa87f8e3d868', width: 1170, height: 1170, bytes: 103478 },
  { id: 'hub-omega-portal', file: '/textures/hub/menu/hub-omega-portal.jpg', md5: 'f421af4f53861b0a041b50d84526dcf6', width: 1170, height: 1170, bytes: 68165 },
  { id: 'hub-home-button', file: '/textures/hub/menu/hub-home-button.jpg', md5: '369f7acdfc4957d06aee36473a4eb5d1', width: 1170, height: 1170, bytes: 47614 },
  { id: 'christmas-coca-cola-banner', file: '/textures/hub/tower/christmas-coca-cola-banner.jpg', md5: '57f14fef08c6008c94c0070d0c309203', width: 1264, height: 2733, bytes: 691250 },
];

test('all 12 graphics are registered, 1170x1170 except the 1264x2733 banner', () => {
  assert.equal(TEXTURE_DATABASE.length, 791); // 634 + 12 (Dec 9) + 24 full-site-sweep graphics (Dec 10) + 10 solar-suite wraps (Dec 13) + 15 perfect-storm loop wraps (Dec 14) + 16 perfect-storm round-2 wraps (Dec 15) + 12 alien-predator round-2 wraps (Dec 15) + 58 backpack graphics (Dec 15) + 10 wallet graphics (Dec 15)
  for (const e of EXPECTED) {
    const entry = textureById(e.id);
    assert.ok(entry, e.id + ' in catalog');
    assert.equal(entry.file, e.file, e.id + ' file');
    assert.equal(entry.md5, e.md5, e.id + ' md5');
    assert.equal(entry.width, e.width, e.id + ' width');
    assert.equal(entry.height, e.height, e.id + ' height');
    assert.equal(entry.bytes, e.bytes, e.id + ' bytes');
    assert.equal(entry.status, 'current', e.id + ' current');
    assert.ok(existsSync('public' + e.file), e.id + ' file on disk');
    assert.equal(texturePath(e.id), e.file, e.id + ' resolves');
  }
});

test('the panel header is the REGEN (shared rings), not the first delivery', () => {
  assert.equal(
    textureById('solar-suite-panel-header').md5,
    '2b39e2c4400b205b6917d423e4e326be',
    'regen md5, not the first delivery (15e7698fa915e702cd257b2109763c1f)',
  );
});

test('the 5 hub icons are mapped in the wrap plan as menu rows', () => {
  const rows = [
    ['angle-view-orb', 'hub-angle-view-orb'],
    ['glider-dismount-orb', 'hub-glider-dismount-orb'],
    ['baseball-quit-orb', 'hub-baseball-quit-orb'],
    ['omega-portal', 'hub-omega-portal'],
    ['home-button', 'hub-home-button'],
  ];
  for (const [surface, catalogId] of rows) {
    const row = hubWrapRow(surface);
    assert.ok(row, surface + ' in wrap plan');
    assert.equal(row.catalogId, catalogId, surface + ' catalog id');
    assert.equal(row.type, 'menu', surface + ' menu');
    assert.equal(row.status, 'delivered', surface + ' delivered');
    assert.equal(row.glow, false, surface + ' never glows');
  }
});

test('the home-button face is wired live in app/page.jsx (the orb landed with the hub-home-button round)', () => {
  const page = readFileSync(new URL('../app/page.jsx', import.meta.url), 'utf8');
  assert.ok(page.includes("const HUB_HOME_BUTTON_FACE = texturePath('hub-home-button');"), 'home face const');
  assert.ok(page.includes('src={HUB_HOME_BUTTON_FACE}'), 'home face span in the orb');
  for (const c of ['HUB_ANGLE_VIEW_ORB_FACE', 'HUB_GLIDER_DISMOUNT_ORB_FACE', 'HUB_BASEBALL_QUIT_ORB_FACE', 'HUB_OMEGA_PORTAL_FACE']) {
    assert.ok(page.includes('src={' + c + '}'), c + ' span in its orb');
  }
});

test('the banner is the house entry on all 96 boards', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../public/billboards/manifest.json', import.meta.url), 'utf8'),
  );
  assert.equal(manifest.version, 1);
  assert.equal(Object.keys(manifest.billboards).length, 96);
  for (let n = 1; n <= 96; n++) {
    const board = manifest.billboards[String(n)];
    assert.ok(board, 'board ' + n);
    assert.equal(board.intervalSeconds, 15, 'board ' + n + ' interval');
    assert.equal(board.entries.length, 1, 'board ' + n + ' one entry');
    const e = board.entries[0];
    assert.equal(e.company, 'Olympus');
    assert.equal(e.link, 'https://olympusverse.com');
    assert.equal(e.creativeType, 'image');
    assert.equal(e.creativeUrl, '/textures/hub/tower/christmas-coca-cola-banner.jpg');
    assert.equal(e.house, true);
  }
  // The raised cap: the manifest resolves all 96 boards, not just 1–44.
  const overrides = manifestToOverrides(manifest);
  assert.equal(overrides.size, 96);
  for (let n = 1; n <= 96; n++) {
    assert.equal(overrides.get(n).entries[0].creativeUrl,
      '/textures/hub/tower/christmas-coca-cola-banner.jpg', 'board ' + n + ' resolves');
  }
});
