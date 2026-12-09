// God-planet graphics (Merlin, Dec 8, 2026): the Graphics Muse's 24
// god-planet graphics (one zip per god) registered in the texture
// catalog and mapped to god-planet surfaces, replacing the procedural
// wraps (lib/hub-planet-wraps.js) one planet at a time. Each graphic
// is the map AND the glow, mirrored in every edge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import {
  HUB_WRAP_PLAN,
  hubWrapTextureId,
  godPlanetSurface,
  godPlanetZips,
  hubWrapRow,
} from '../lib/hub/wraps.js';
import { GOD_MENUS } from '../lib/god-menus.js';

const GODS = GOD_MENUS.map((m) => m.god);

test('the 24 god planets each have exactly one wrap-plan row', () => {
  assert.equal(GODS.length, 24);
  const rows = HUB_WRAP_PLAN.filter((r) => r.surface.startsWith('god-planet-'));
  assert.equal(rows.length, 24);
  const surfaces = rows.map((r) => r.surface).sort();
  assert.deepEqual(surfaces, GODS.map((g) => `god-planet-${g.toLowerCase()}`).sort());
  // One zip per god, one graphic per god, no sharing.
  assert.equal(new Set(rows.map((r) => r.zip)).size, 24);
  assert.equal(new Set(rows.map((r) => r.catalogId)).size, 24);
  for (const row of rows) {
    assert.equal(row.type, '3d');
    assert.equal(row.status, 'delivered');
    assert.equal(row.glow, true, row.surface + ' glows (map AND glow)');
    assert.equal(row.tint, false, row.surface + ' reads true, not tinted');
    assert.equal(row.emissiveIntensity, 0.6, row.surface + ' emissive 0.6');
    assert.equal(row.zip, `${row.catalogId}.zip`);
    assert.equal(row.promptId, `${row.catalogId}.jpg`);
  }
});

test('every god-planet graphic is registered, 1170x1170, file on disk', () => {
  const godEntries = TEXTURE_DATABASE.filter(
    (t) => (t.file || '').startsWith('/textures/hub/god-planets/'),
  );
  assert.equal(godEntries.length, 24);
  for (const row of HUB_WRAP_PLAN.filter((r) => r.surface.startsWith('god-planet-'))) {
    const entry = textureById(row.catalogId);
    assert.ok(entry, row.catalogId + ' in catalog');
    assert.equal(entry.file, `/textures/hub/god-planets/${row.catalogId}.jpg`);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 1170, row.catalogId + ' width');
    assert.equal(entry.height, 1170, row.catalogId + ' height');
    assert.ok(entry.md5 && /^[0-9a-f]{32}$/.test(entry.md5), row.catalogId + ' md5');
    assert.ok(entry.bytes > 0, row.catalogId + ' bytes');
    assert.ok(existsSync('public' + entry.file), row.catalogId + ' file exists');
    assert.equal(texturePath(row.catalogId), entry.file);
  }
});

test('godPlanetSurface lowercases the UPPERCASE god name from god-menus', () => {
  for (const god of GODS) {
    assert.equal(godPlanetSurface(god), `god-planet-${god.toLowerCase()}`);
    assert.equal(hubWrapTextureId(godPlanetSurface(god)), `god-planet-${god.toLowerCase()}`);
  }
  assert.equal(godPlanetSurface(''), null);
  assert.equal(godPlanetSurface(null), null);
  // Any non-empty name lowercases into a surface id; whether the
  // surface exists in the plan is hubWrapTextureId's job.
  assert.equal(godPlanetSurface('not-a-god'), 'god-planet-not-a-god');
  assert.equal(hubWrapTextureId('god-planet-not-a-god'), null);
});

test('godPlanetZips returns one zip per god, in plan order', () => {
  const zips = godPlanetZips();
  assert.equal(zips.length, 24);
  assert.deepEqual(zips, GODS.map((g) => `god-planet-${g.toLowerCase()}.zip`));
});

test('UTILITIES is wired as packaged — a planet, not a god', () => {
  // UTILITIES is the tools menu, themed as the workshop of everyday
  // tools. It has a planet and a graphic like every other god — the
  // build must never "correct" it into a deity.
  const row = hubWrapRow('god-planet-utilities');
  assert.ok(row, 'utilities row exists');
  assert.equal(row.catalogId, 'god-planet-utilities');
  assert.equal(row.glow, true);
  const entry = textureById('god-planet-utilities');
  assert.ok(entry);
  assert.ok(entry.use.includes('Utilities'), 'use names Utilities, not a god');
});
