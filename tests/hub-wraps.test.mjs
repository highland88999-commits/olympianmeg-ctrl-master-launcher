// Hub + Christmas wrap plan (Merlin, Dec 8, 2026): the Graphics Muse's
// 14-zip delivery (92 graphics, 148 map rows) registered in the texture
// catalog and mapped to hub/Christmas surfaces, with the emissive
// (light-under-the-wrap) metadata from Merlin's Dec 8 ~09:27 addition.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import {
  HUB_WRAP_PLAN,
  hubWrapTextureId,
  hubWrap3DSurfaces,
  hubWrapMenuSurfaces,
  hubWrapGlowSurfaces,
  hubWrapTextureIds,
  missingHubGraphics,
} from '../lib/hub/wraps.js';
import { applyWrapToMaterial } from '../lib/hub/wrap-textures.js';
import { PLANET_SURFACE_EMISSIVE_INTENSITY } from '../lib/ships/glow.js';

test('hub wrap plan: 177 rows, 121 unique graphics, 170 3d + 7 menu', () => {
  assert.equal(HUB_WRAP_PLAN.length, 177);
  assert.equal(hubWrapTextureIds().length, 121);
  assert.equal(hubWrap3DSurfaces().length, 170);
  assert.equal(hubWrapMenuSurfaces().length, 7);
  assert.deepEqual(hubWrapMenuSurfaces().sort(), ['angle-view-orb', 'baseball-quit-orb', 'flight-axis-pill', 'glider-dismount-orb', 'home-button', 'omega-portal', 'tap-hint-pill']);
  // Every surface id is unique.
  assert.equal(new Set(HUB_WRAP_PLAN.map((r) => r.surface)).size, 177);
});

test('every plan catalog id exists in the catalog and its file is on disk', () => {
  assert.equal(missingHubGraphics(textureById).length, 0);
  for (const id of hubWrapTextureIds()) {
    const entry = textureById(id);
    assert.ok(entry, id + ' in catalog');
    assert.ok(existsSync('public' + entry.file), id + ' file exists: ' + entry.file);
    assert.equal(entry.width, 1170, id + ' width');
    assert.equal(entry.height, 1170, id + ' height');
  }
});

test('catalog grew by exactly the 122 hub graphics (92 hub + Christmas + 24 god planets + 6 suite/hub icons)', () => {
  const hub = TEXTURE_DATABASE.filter((t) => (t.file || '').startsWith('/textures/hub/'));
  assert.equal(hub.length, 122);
  assert.equal(TEXTURE_DATABASE.length, 867); // 545 + 89 Phase 4 named-buildings graphics + 12 solar suite interface graphics (Dec 9) + 24 full-site-sweep graphics (Dec 10) + 10 solar-suite wraps (Dec 13) + 15 perfect-storm loop wraps (Dec 14) + 16 perfect-storm round-2 wraps (Dec 15) + 12 alien-predator round-2 wraps (Dec 15) + 58 backpack graphics (Dec 15) + 10 wallet graphics (Dec 15)
  for (const t of hub) {
    assert.equal(t.status, 'current', t.id);
    assert.ok(t.md5 && /^[0-9a-f]{32}$/.test(t.md5), t.id + ' md5');
    assert.ok(t.bytes > 0, t.id + ' bytes');
  }
});

test('every plan row carries a valid glow/tint/emissiveIntensity', () => {
  for (const row of HUB_WRAP_PLAN) {
    assert.equal(typeof row.glow, 'boolean', row.surface + ' glow');
    assert.equal(typeof row.tint, 'boolean', row.surface + ' tint');
    assert.ok(
      row.emissiveIntensity === null || row.emissiveIntensity === PLANET_SURFACE_EMISSIVE_INTENSITY
        // Dec 16 white-flash repair: tree foliage sits at spawn inside
        // its aura, so its emissive rides gentler than planet surfaces.
        || (row.surface === 'tree-foliage' && row.emissiveIntensity === 0.35),
      row.surface + ' emissiveIntensity is null or 0.6',
    );
    assert.equal(row.status, 'delivered', row.surface + ' status');
    assert.ok(texturePath(row.catalogId), row.surface + ' has a path');
  }
});

test('glow surfaces are the light sources; snow/wood/stone/backing/menu never glow', () => {
  const glow = new Set(hubWrapGlowSurfaces());
  assert.ok(glow.size > 0 && glow.size < HUB_WRAP_PLAN.length);
  // Never-glow spot checks (package glow rule).
  for (const surface of [
    'god-tower-backing', 'flight-axis-pill', 'tap-hint-pill',
    'tree-trunk', 'market-snow-ground', 'workshop-floor', 'workshop-timber',
    'workshop-roof', 'workshop-walls', 'workshop-fireplace-hearth',
    'decor-tree-platform', 'decor-mistletoe-stem', 'snowman-body',
    'lightdrive-road', 'candycane-snow-ground', 'krampus-base', 'krampus-pine',
  ]) {
    assert.ok(!glow.has(surface), surface + ' must not glow');
  }
  // Glow spot checks (map+glow graphics are light sources at night).
  for (const surface of [
    'god-orbit-line', 'system-ring', 'exp-ring-gold', 'drone-body',
    'drone-lens', 'drone-omega-inlay', 'tree-foliage', 'tree-lights',
    'tree-star-topper', 'garland-lights', 'decor-string-lights',
    'market-tree-star', 'market-string-light-red', 'workshop-pine-star',
    'lightdrive-road-edge', 'lightdrive-crosswalk', 'lightdrive-bulb-red',
    'god-planet-ares', 'god-planet-utilities', 'god-planet-orun',
  ]) {
    assert.ok(glow.has(surface), surface + ' must glow');
  }
});

test('applyWrapToMaterial: standard glow surface gets emissiveMap at 0.6', () => {
  const material = {
    color: { set(v) { this.value = v; } },
    emissive: { set(v) { this.value = v; } },
    emissiveIntensity: 0,
    isMeshBasicMaterial: false,
    needsUpdate: false,
  };
  const row = { glow: true, tint: false, emissiveIntensity: 0.6 };
  applyWrapToMaterial(material, { fake: 'texture' }, row);
  assert.equal(material.map.fake, 'texture');
  assert.equal(material.emissiveMap.fake, 'texture');
  assert.equal(material.color.value, 0xffffff);
  assert.equal(material.emissive.value, 0xffffff);
  assert.equal(material.emissiveIntensity, 0.6);
  assert.equal(material.needsUpdate, true);
});

test('applyWrapToMaterial: tinted glow surface keeps colour + intensity', () => {
  const material = {
    color: { value: 0xff2a2a, set(v) { this.value = v; } },
    emissive: { value: 0xff2a2a, set(v) { this.value = v; }, getHex() { return this.value; } },
    emissiveIntensity: 0.45,
    isMeshBasicMaterial: false,
    needsUpdate: false,
  };
  const row = { glow: true, tint: true, emissiveIntensity: null };
  applyWrapToMaterial(material, { fake: 'texture' }, row);
  assert.equal(material.map.fake, 'texture');
  assert.equal(material.emissiveMap.fake, 'texture');
  assert.equal(material.color.value, 0xff2a2a, 'tint kept');
  assert.equal(material.emissive.value, 0xff2a2a, 'emissive tint kept');
  assert.equal(material.emissiveIntensity, 0.45, 'existing intensity kept');
});

test('applyWrapToMaterial: tinted glow surface with no emissive takes the tint', () => {
  const material = {
    color: { value: 0xd23b2e, set(v) { this.value = v; } },
    emissive: {
      value: 0x000000,
      set(v) { this.value = v; },
      getHex() { return this.value; },
      copy(c) { this.value = c.value; },
    },
    emissiveIntensity: 1,
    isMeshBasicMaterial: false,
    needsUpdate: false,
  };
  const row = { glow: true, tint: true, emissiveIntensity: 0.6 };
  applyWrapToMaterial(material, { fake: 'texture' }, row);
  assert.equal(material.emissiveMap.fake, 'texture');
  assert.equal(material.emissive.value, 0xd23b2e, 'emissive takes the tint colour');
  assert.equal(material.emissiveIntensity, 0.6);
});

test('applyWrapToMaterial: basic material gets map only, no emissiveMap', () => {
  const material = {
    color: { set(v) { this.value = v; } },
    isMeshBasicMaterial: true,
    needsUpdate: false,
  };
  const row = { glow: true, tint: false, emissiveIntensity: null };
  applyWrapToMaterial(material, { fake: 'texture' }, row);
  assert.equal(material.map.fake, 'texture');
  assert.equal(material.emissiveMap, undefined);
  assert.equal(material.color.value, 0xffffff);
});

test('applyWrapToMaterial: non-glow surface gets map only, no emissive', () => {
  const material = {
    color: { set(v) { this.value = v; } },
    emissive: { value: 0x000000, set(v) { this.value = v; } },
    emissiveIntensity: 0,
    isMeshBasicMaterial: false,
    needsUpdate: false,
  };
  const row = { glow: false, tint: false, emissiveIntensity: null };
  applyWrapToMaterial(material, { fake: 'texture' }, row);
  assert.equal(material.map.fake, 'texture');
  assert.equal(material.emissiveMap, undefined);
  assert.equal(material.color.value, 0xffffff);
  assert.equal(material.emissive.value, 0x000000);
});

test('hubWrapTextureId resolves every surface; unknown surfaces are null', () => {
  for (const row of HUB_WRAP_PLAN) {
    assert.equal(hubWrapTextureId(row.surface), row.catalogId, row.surface);
  }
  assert.equal(hubWrapTextureId('not-a-surface'), null);
});
