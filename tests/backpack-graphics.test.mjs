// tests/backpack-graphics.test.mjs
// Backpack graphics wiring (Merlin, Dec 15, 2026): 58 delivered
// graphics registered in the catalog (723 -> 781) and wired to
// the realm HUD panel, profile section and portal card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { TEXTURE_DATABASE } from '../lib/textures/catalog.js';
import {
  PACK_ICON, PACK_KIND_ICON, PACK_PANEL_BY_STYLE, PACK_RARITY_FRAME,
  PACK_SLOT, PACK_WEAPON_CARD, packItemIconPath, packPanelPath,
  packRarityFramePath, packWeaponCardPath,
} from '../lib/backpack/art.js';
import { BACKPACK_STYLES } from '../lib/backpack/backpack.js';
import { BACKPACK_KIND_GROUPS } from '../lib/backpack/groups.js';
import { FORGE_WEAPONS } from '../lib/backpack/weapons.js';

const packEntries = TEXTURE_DATABASE.filter((t) => t.id.startsWith('backpack-'));

test('catalog holds 791 entries, 58 backpack + 10 wallet graphics', () => {
  assert.equal(TEXTURE_DATABASE.length, 791);
  assert.equal(packEntries.length, 58);
});

test('every backpack catalog file exists on disk, md5 true', () => {
  for (const t of packEntries) {
    const path = new URL(`../public${t.file}`, import.meta.url);
    assert.ok(existsSync(path), t.file);
    const md5 = createHash('md5').update(readFileSync(path)).digest('hex');
    assert.equal(md5, t.md5, t.id);
    assert.equal(t.status, 'current', t.id);
  }
});

test('every pack style has panel art; unknown style falls back', () => {
  for (const s of BACKPACK_STYLES) assert.ok(PACK_PANEL_BY_STYLE[s.id], s.id);
  assert.equal(packPanelPath('nope'), PACK_PANEL_BY_STYLE['gta-street']);
});

test('every kind group has a kind icon', () => {
  for (const g of BACKPACK_KIND_GROUPS) assert.ok(PACK_KIND_ICON[g.kind], g.kind);
});

test('every forge weapon has named card art and a rarity frame', () => {
  assert.equal(FORGE_WEAPONS.length, 13);
  for (const w of FORGE_WEAPONS) {
    assert.ok(PACK_WEAPON_CARD[w.id], w.id);
    assert.ok(PACK_RARITY_FRAME[w.rarity], w.rarity);
    assert.equal(packWeaponCardPath({ id: w.id }), PACK_WEAPON_CARD[w.id]);
    assert.equal(packRarityFramePath({ meta: { rarity: w.rarity } }), PACK_RARITY_FRAME[w.rarity]);
  }
});

test('slot tiles and item/currency icons all present', () => {
  assert.deepEqual(Object.keys(PACK_SLOT).sort(), ['empty', 'filled', 'locked', 'selected']);
  for (const k of ['backpack', 'gold', 'aether', 'soul', 'fossil', 'bloodSac',
    'egg', 'eggCold', 'peach', 'pickaxe', 'portalDevice', 'saberHilt', 'trash', 'close']) {
    assert.ok(PACK_ICON[k], k);
  }
});

test('item icon resolution: fossil, sac, pickaxe, peach, cold egg', () => {
  assert.equal(packItemIconPath({ id: 'fossil' }), PACK_ICON.fossil);
  assert.equal(packItemIconPath({ id: 'x', meta: { fossil: {} } }), PACK_ICON.fossil);
  assert.equal(packItemIconPath({ id: 'blood-sac' }), PACK_ICON.bloodSac);
  assert.equal(packItemIconPath({ id: 'pickaxe-to-moria' }), PACK_ICON.pickaxe);
  assert.equal(packItemIconPath({ id: 'p1', name: 'Peach of Immortality' }), PACK_ICON.peach);
  assert.equal(packItemIconPath({ id: 'egg1' }, { coldEgg: true }), PACK_ICON.eggCold);
  assert.equal(packItemIconPath({ id: 'rock', name: 'Rock' }), null);
  assert.equal(packItemIconPath(null), null);
});

test('both panels and the portal card render the delivered art', () => {
  const hud = readFileSync(new URL('../components/backpack/BackpackHud.jsx', import.meta.url), 'utf8');
  const profile = readFileSync(new URL('../components/profile/BackpackSection.jsx', import.meta.url), 'utf8');
  const portal = readFileSync(new URL('../components/PortalGunCard.jsx', import.meta.url), 'utf8');
  for (const src of [hud, profile]) {
    assert.match(src, /PackArt/);
    assert.match(src, /packPanelPath/);
    assert.match(src, /WeaponThumb|WeaponFace/);
    assert.match(src, /KindIcon/);
    assert.match(src, /PackDivider/);
    assert.match(src, /PackFrameEdge/);
    assert.match(src, /LockedSlot/);
  }
  assert.match(portal, /PACK_CARD_PORTAL/);
  assert.match(portal, /portalDevice/);
});

test('wallet graphics: 10 registered, heroes + backdrop wired', () => {
  const wallet = TEXTURE_DATABASE.filter((t) => t.id.startsWith('wallet-'));
  assert.equal(wallet.length, 10);
  for (const t of wallet) {
    const path = new URL(`../public${t.file}`, import.meta.url);
    assert.ok(existsSync(path), t.file);
    assert.equal(createHash('md5').update(readFileSync(path)).digest('hex'), t.md5, t.id);
  }
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.match(read('app/wallet/page.jsx'), /wallet-hero-vault\.jpg/);
  assert.match(read('app/profile/page.jsx'), /profile-hero-rider\.jpg/);
  assert.match(read('components/backpack/BackpackHud.jsx'), /backpack-panel-backdrop\.jpg/);
  assert.match(read('components/profile/BackpackSection.jsx'), /backpack-panel-backdrop\.jpg/);
  assert.match(read('lib/wallet/currencies.js'), /icon-gold-coin\.webp/);
});
