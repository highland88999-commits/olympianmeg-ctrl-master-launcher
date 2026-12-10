// tests/jupiter2-panels.test.mjs — the Jupiter 2 panel graphics round (Merlin, Dec 10, 2026).
// The Graphics Muse sent the full-site-sweep pack via Merlin (Dec 10 ~11:53):
// 12 zips, 151 graphics, 0 problems — MD5-verified against
// full-site-sweep-graphics-map-final.csv. The 2 Jupiter 2 panels mirror
// Jupiter 1's: DOM backgrounds via texturePath, Jupiter 1 pattern.
// The trade panel has no home yet: the page has no deck trade panel —
// only comments anticipating one — so its graphic is registered and
// listed here for the panel when it is built; nothing references it.
// Run: node --test tests/jupiter2-panels.test.mjs (from the repo root)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import {
  JUPITER2_WRAP_PLAN,
  jupiter2WrapTextureId, jupiter2WrapSurfaces, jupiter2WrapMenuSurfaces,
  missingJupiter2Graphics, jupiter2PanelSurface,
} from '../lib/jupiter2/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pageSrc = readFileSync(join(ROOT, 'app/jupiter-2/page.jsx'), 'utf8');

test('the wrap plan covers 2 panel surfaces, no duplicates', () => {
  assert.equal(JUPITER2_WRAP_PLAN.length, 2);
  assert.equal(jupiter2WrapMenuSurfaces().length, 2);
  assert.equal(new Set(jupiter2WrapSurfaces()).size, 2, 'surface ids are unique');
  const catalogIds = JUPITER2_WRAP_PLAN.map((r) => r.catalogId);
  assert.equal(new Set(catalogIds).size, 2, '2 unique graphics across 2 rows');
  for (const row of JUPITER2_WRAP_PLAN) {
    assert.equal(row.type, 'menu', `${row.surface} has a type`);
    assert.equal(row.status, 'delivered');
  }
});

test('every wrap-plan row resolves to a registered catalog entry with the right file', () => {
  for (const row of JUPITER2_WRAP_PLAN) {
    const entry = textureById(row.catalogId);
    assert.ok(entry, `${row.catalogId} is registered`);
    assert.equal(entry.file, `/textures/jupiter2/panels/${row.promptId}`);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 1170, `${row.catalogId} width`);
    assert.equal(entry.height, 1170, `${row.catalogId} height`);
    assert.ok(existsSync(join(ROOT, 'public', entry.file.slice(1))),
      `${row.catalogId} file exists in the tree`);
    assert.equal(texturePath(row.catalogId), entry.file);
  }
});

test('the 2 Jupiter 2 panels are registered exactly once each (catalog 646 -> 670)', () => {
  const j2 = TEXTURE_DATABASE.filter((t) => t.file && t.file.startsWith('/textures/jupiter2/panels/'));
  assert.equal(j2.length, 2);
  const ids = j2.map((t) => t.id);
  assert.equal(new Set(ids).size, 2, 'each registered once');
  for (const t of j2) {
    assert.equal(t.status, 'current', t.id);
    assert.ok(t.md5 && /^[0-9a-f]{32}$/.test(t.md5), t.id + ' md5');
    assert.ok(t.bytes > 0, t.id + ' bytes');
  }
  assert.deepEqual(missingJupiter2Graphics(textureById), []);
});

test('jupiter2PanelSurface names the panels; non-string in -> null', () => {
  assert.equal(jupiter2PanelSurface('creature'), 'jupiter2-panel-creature');
  assert.equal(jupiter2PanelSurface('trade'), 'jupiter2-panel-trade');
  assert.equal(jupiter2PanelSurface(), null);
  assert.equal(jupiter2PanelSurface(123), null);
  assert.equal(jupiter2WrapTextureId('jupiter2-panel-creature'), 'jupiter2-panel-creature');
  assert.equal(jupiter2WrapTextureId('nope'), null);
});

test('the creature panel wears its header art; the trade panel has no home yet', () => {
  assert.ok(pageSrc.includes("jupiter2PanelSurface('creature')"), 'page wears the creature panel');
  assert.ok(pageSrc.includes("import { texturePath } from \"@/lib/textures/catalog\""));
  // The trade panel does not exist in the page (only comments
  // anticipating it), so nothing references its graphic yet.
  assert.ok(!pageSrc.includes("jupiter2PanelSurface('trade')"), 'trade unwired by design');
});
