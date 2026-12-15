// tests/ships-wraps.test.mjs — the 61 ship graphics: registration + wiring.
// The graphics Muse sent 6 zips via Merlin (Dec 8 ~02:50): Astraeus 20
// (5 exterior + 15 interior), Ixion 17 (7 + 10), Placeus 24 (7 + 17) =
// 61 unique JPGs, all 1170x1170, md5-verified against ship-wraps-map.csv
// (76 rows, 0 problems). The map wires 76 surface ids to the 61 graphics;
// 5 graphics are shared across several surfaces. The 4 real-glass
// surfaces (astraeus-bow-dome, ixion-cockpit-canopy, placeus-canopy,
// placeus-porthole) have no graphic and no wrap-plan row — the glass
// stays real glass. The bow-ring graphic wires to the RING only; the
// bow dome itself is clear glass (map note).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import { SHIP_WRAP_PLAN, shipWrapTextureId, shipWrapSurfaces, missingShipGraphics } from '../lib/ships/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAP_ROWS = 76;

test('the wrap plan covers all 76 map surfaces (26 Astraeus + 23 Ixion + 27 Placeus)', () => {
  assert.equal(shipWrapSurfaces('astraeus').length, 26);
  assert.equal(shipWrapSurfaces('ixion').length, 23);
  assert.equal(shipWrapSurfaces('placeus').length, 27);
  const all = [...shipWrapSurfaces('astraeus'), ...shipWrapSurfaces('ixion'), ...shipWrapSurfaces('placeus')];
  assert.equal(all.length, MAP_ROWS);
  assert.equal(new Set(all).size, MAP_ROWS, 'surface ids are unique across ships');
});

test('every wrap-plan row resolves to a registered catalog entry with the right file', () => {
  for (const [ship, rows] of Object.entries(SHIP_WRAP_PLAN)) {
    for (const row of rows) {
      const entry = textureById(row.catalogId);
      assert.ok(entry, `${ship}:${row.surface} -> catalog ${row.catalogId} exists`);
      assert.equal(entry.file, `/textures/ships/${ship}/${row.promptId}`,
        `${ship}:${row.surface} file path`);
      assert.equal(entry.status, 'current', `${row.catalogId} is current`);
      assert.equal(entry.width, 1170, `${row.catalogId} width`);
      assert.equal(entry.height, 1170, `${row.catalogId} height`);
      assert.ok(existsSync(join(ROOT, 'public', entry.file.slice(1))),
        `${row.catalogId} file exists in the tree`);
    }
  }
});

test('the 61 graphics are registered exactly once each (catalog 322 -> 711 with the 4 Venus Port wraps + 42 Jupiter 1 wraps + 92 hub + Christmas wraps + 24 god-planet graphics + 89 Phase 4 named-buildings graphics + 12 solar suite interface graphics + 24 full-site-sweep graphics + 10 solar-suite wraps + 15 perfect-storm loop wraps + 16 perfect-storm round-2 wraps + 12 alien-predator round-2 wraps + 58 backpack graphics + 10 wallet graphics)', () => {
  assert.equal(TEXTURE_DATABASE.length, 867);
  const shipEntries = TEXTURE_DATABASE.filter((t) => t.file && t.file.startsWith('/textures/ships/'));
  assert.equal(shipEntries.length, 103); // 61 Dec 8 + 42 ships-glow Dec 15
  const ids = shipEntries.map((t) => t.id);
  assert.equal(new Set(ids).size, 103, 'ship catalog ids are unique');
  for (const t of shipEntries) {
    assert.match(t.md5, /^[0-9a-f]{32}$/, `${t.id} records an md5`);
    assert.ok(t.source.includes('Graphics Muse, Dec'), `${t.id} source names the graphics Muse`);
  }
});

test('shared wraps: one graphic serves several surfaces, same catalog id', () => {
  const shared = {
    'astraeus-forward-hull': ['astraeus-forward-hull', 'astraeus-habitat-spokes', 'astraeus-spine', 'astraeus-reactor-frame', 'astraeus-engine-ring', 'astraeus-escort-1', 'astraeus-escort-2'],
    'ixion-pod': ['ixion-pod-1', 'ixion-pod-2', 'ixion-pod-3', 'ixion-pod-4'],
    'ixion-hall': ['ixion-hall-1', 'ixion-hall-2', 'ixion-hall-3', 'ixion-hall-4'],
    'placeus-gold-disc': ['placeus-gold-disc-top', 'placeus-gold-disc-bottom'],
    'placeus-jet': ['placeus-jet-1', 'placeus-jet-2', 'placeus-jet-3'],
  };
  for (const [catalogId, surfaces] of Object.entries(shared)) {
    for (const surface of surfaces) {
      const ship = catalogId.split('-')[0];
      assert.equal(shipWrapTextureId(ship, surface), catalogId,
        `${surface} wires to shared ${catalogId}`);
    }
  }
  // exactly 5 shared graphics; every other graphic serves exactly one surface
  const counts = {};
  for (const rows of Object.values(SHIP_WRAP_PLAN)) {
    for (const row of rows) counts[row.catalogId] = (counts[row.catalogId] || 0) + 1;
  }
  const sharedIds = Object.entries(counts).filter(([, n]) => n > 1).map(([id]) => id);
  assert.deepEqual(sharedIds.sort(), Object.keys(shared).sort());
});

test('real glass has no wrap: bow dome, cockpit canopy, canopy, portholes', () => {
  assert.equal(shipWrapTextureId('astraeus', 'astraeus-bow-dome'), null);
  assert.equal(shipWrapTextureId('ixion', 'ixion-cockpit-canopy'), null);
  assert.equal(shipWrapTextureId('placeus', 'placeus-canopy'), null);
  assert.equal(shipWrapTextureId('placeus', 'placeus-porthole'), null);
  // the bow-ring graphic wires to the ring only — the dome glass stays clear
  assert.equal(shipWrapTextureId('astraeus', 'astraeus-bow-ring'), 'astraeus-bow-ring');
  assert.equal(texturePath('astraeus-bow-ring'), '/textures/ships/astraeus/astraeus-bow-ring.jpg');
});

test('missingShipGraphics() is empty — every wrapped surface has its graphic', () => {
  assert.deepEqual(missingShipGraphics(textureById), []);
});

test('every placed JPG is byte-identical to its catalog md5', () => {
  for (const t of TEXTURE_DATABASE.filter((e) => e.file && e.file.startsWith('/textures/ships/'))) {
    const buf = readFileSync(join(ROOT, 'public', t.file.slice(1)));
    const md5 = createHash('md5').update(buf).digest('hex');
    assert.equal(md5, t.md5, `${t.id} tree file matches catalog md5`);
  }
});
