// tests/mars2-wraps.test.mjs — the Mars 2 menu graphics round (Merlin, Dec 10, 2026).
// The Graphics Muse sent the full-site-sweep pack via Merlin (Dec 10 ~11:53):
// 12 zips, 151 graphics, 0 problems — MD5-verified against
// full-site-sweep-graphics-map-final.csv. The 10 Mars 2 menu surfaces
// mirror Jupiter 1's eleven (its twin has them; Mars 2 had none).
// The status chip is registered but has no home yet: Jupiter 1's chip
// is the rig-count chip shown when build mode is off, and Mars 2 has
// no equivalent element — the roverbar already carries the status.
// Run: node --test tests/mars2-wraps.test.mjs (from the repo root)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import {
  MARS2_WRAP_PLAN,
  mars2WrapTextureId, mars2WrapSurfaces, mars2WrapMenuSurfaces,
  missingMars2Graphics, mars2MenuSurface,
} from '../lib/mars2/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const panelSrc = readFileSync(join(ROOT, 'components/mars2/BuildPanel.jsx'), 'utf8');
const pageSrc = readFileSync(join(ROOT, 'app/mars-2/page.jsx'), 'utf8');

test('the wrap plan covers 10 menu surfaces, no duplicates', () => {
  assert.equal(MARS2_WRAP_PLAN.length, 10);
  assert.equal(mars2WrapMenuSurfaces().length, 10);
  assert.equal(new Set(mars2WrapSurfaces()).size, 10, 'surface ids are unique');
  const catalogIds = MARS2_WRAP_PLAN.map((r) => r.catalogId);
  assert.equal(new Set(catalogIds).size, 10, '10 unique graphics across 10 rows');
  for (const row of MARS2_WRAP_PLAN) {
    assert.equal(row.type, 'menu', `${row.surface} has a type`);
    assert.equal(row.status, 'delivered');
  }
});

test('every wrap-plan row resolves to a registered catalog entry with the right file', () => {
  for (const row of MARS2_WRAP_PLAN) {
    const entry = textureById(row.catalogId);
    assert.ok(entry, `${row.catalogId} is registered`);
    assert.equal(entry.file, `/textures/mars2/menu/${row.promptId}`);
    assert.equal(entry.status, 'current');
    assert.equal(entry.width, 1170, `${row.catalogId} width`);
    assert.equal(entry.height, 1170, `${row.catalogId} height`);
    assert.ok(existsSync(join(ROOT, 'public', entry.file.slice(1))),
      `${row.catalogId} file exists in the tree`);
    assert.equal(texturePath(row.catalogId), entry.file);
  }
});

test('the 10 Mars 2 menu graphics are registered exactly once each (catalog 646 -> 670)', () => {
  const m2 = TEXTURE_DATABASE.filter((t) => t.file && t.file.startsWith('/textures/mars2/menu/'));
  assert.equal(m2.length, 10);
  const ids = m2.map((t) => t.id);
  assert.equal(new Set(ids).size, 10, 'each registered once');
  for (const t of m2) {
    assert.equal(t.status, 'current', t.id);
    assert.ok(t.md5 && /^[0-9a-f]{32}$/.test(t.md5), t.id + ' md5');
    assert.ok(t.bytes > 0, t.id + ' bytes');
  }
  assert.deepEqual(missingMars2Graphics(textureById), []);
});

test('mars2MenuSurface names the surfaces; non-string in -> null', () => {
  assert.equal(mars2MenuSurface('panel'), 'mars2-menu-panel');
  assert.equal(mars2MenuSurface('swap-from'), 'mars2-menu-swap-from');
  assert.equal(mars2MenuSurface('swap-to'), 'mars2-menu-swap-to');
  assert.equal(mars2MenuSurface('stick'), 'mars2-menu-stick');
  assert.equal(mars2MenuSurface(), null);
  assert.equal(mars2MenuSurface(123), null);
  assert.equal(mars2WrapTextureId('mars2-menu-panel'), 'mars2-menu-panel');
  assert.equal(mars2WrapTextureId('nope'), null);
});

test('the build panel wears 7 surfaces; the page wears infobar + stick', () => {
  for (const name of ['panel', 'callout', 'card', 'collapsed', 'swap-from', 'swap-to', 'toast']) {
    assert.ok(panelSrc.includes(`mars2MenuSurface('${name}')`), `BuildPanel wears ${name}`);
  }
  assert.ok(panelSrc.includes("import { texturePath } from '@/lib/textures/catalog'"));
  assert.ok(pageSrc.includes("mars2MenuSurface('infobar')"), 'page wears infobar');
  assert.ok(pageSrc.includes("mars2MenuSurface('stick')"), 'page wears stick');
  assert.ok(pageSrc.includes('joystickBg={stickBg}'), 'page passes the stick face to the joystick');
  // The chip is registered but has no home yet (see wraps.js header):
  // Mars 2 has no rig-count chip, so nothing references it.
  assert.ok(!panelSrc.includes("mars2MenuSurface('chip')"), 'chip unwired by design');
  assert.ok(!pageSrc.includes("mars2MenuSurface('chip')"), 'chip unwired by design');
});
