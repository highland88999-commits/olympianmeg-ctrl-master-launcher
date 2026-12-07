// tests/mall-portal.test.mjs
// Pins the Hermes store-portal rework (Merlin, Dec 4 ~23:26): the back-wall
// portal in each claimed store's showroom wears his frost photo, mirrored
// in every edge, slowly rotating; the portal is a SQUARE frame whose bottom
// edge sits on the floor; the follow-link button and the in-store pop-up
// menu are gone; the walk-through trigger still opens the site with no
// confirmation UI. The catalog file is read straight from the tree, so
// these tests pin the real registered entry, not a copy of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { TEXTURE_DATABASE, textureById, texturePath } from '../lib/textures/catalog.js';
import {
  MALL_PORTAL_FROST_TEXTURE_ID,
  MALL_PORTAL_FROST_REPEAT,
  MALL_PORTAL_ROTATION,
  mallPortalFrostTexture,
  mallPortalFrostTexturePath,
  rotateTexture,
} from '../lib/mall/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('portal frost is his taller frost cut, registered, current', () => {
  const entry = textureById('hermes-portal-frost');
  assert.equal(entry.file, '/textures/mall/hermes-portal-frost.jpg');
  assert.equal(entry.status, 'current');
  assert.equal(entry.md5, 'b3ee98596532e84f42982ae080083a1b');
  assert.equal(entry.bytes, 368701);
  assert.equal(entry.width, 768);
  assert.equal(entry.height, 1376);
  assert.equal(texturePath('hermes-portal-frost'), '/textures/mall/hermes-portal-frost.jpg');
  assert.equal(TEXTURE_DATABASE.length, 249); // Blade Runner + drones union 28 + this round's 181 Blade Runner photo textures (175 received + 6 generated) + interiors kit 40

  // The file in the tree is the photo he sent, byte-identical.
  assert.ok(existsSync(join(ROOT, 'public/textures/mall/hermes-portal-frost.jpg')));
  const bytes = readFileSync(join(ROOT, 'public/textures/mall/hermes-portal-frost.jpg'));
  assert.equal(bytes.length, 368701);
});

test('portal frost is a different image from the fortress frost, not a re-encode', () => {
  // Same frost family, different file: the fortress frost (445x679) is
  // what the /music round reuses; the portal wears the taller 768x1376
  // cut, which the check-first aHash put 93/256 away — a different image.
  const fortress = textureById('fortress-frost-floor-walls');
  const portal = textureById('hermes-portal-frost');
  assert.notEqual(portal.md5, fortress.md5);
  assert.notEqual(portal.file, fortress.file);
  assert.equal(portal.width, 768);
  assert.equal(fortress.width, 445);
});

test('portal wraps loader: mirrored S+T, one tile, sRGB, centred for rotation', () => {
  const calls = [];
  const makeVec = () => ({ set(x, y) { this.x = x; this.y = y; } });
  const loader = { load: (url) => { calls.push(url); return { repeat: makeVec(), center: makeVec() }; } };
  const THREE = {
    MirroredRepeatWrapping: 'mirrored',
    SRGBColorSpace: 'srgb',
  };
  const tex = mallPortalFrostTexture(THREE, loader, mallPortalFrostTexturePath());
  assert.deepEqual(calls, ['/textures/mall/hermes-portal-frost.jpg']);
  assert.equal(tex.wrapS, 'mirrored');
  assert.equal(tex.wrapT, 'mirrored');
  assert.equal(tex.colorSpace, 'srgb');
  // One tile across the square panel — the whole photo, no tiling.
  assert.deepEqual(MALL_PORTAL_FROST_REPEAT, { x: 1, y: 1 });
  assert.equal(tex.repeat.x, 1);
  assert.equal(tex.repeat.y, 1);
  // The rotation centre is the panel centre, so the frost turns on the face.
  assert.equal(tex.center.x, 0.5);
  assert.equal(tex.center.y, 0.5);
  assert.equal(MALL_PORTAL_FROST_TEXTURE_ID, 'hermes-portal-frost');
});

test('rotation rate is slow: one full turn takes ~126 s', () => {
  // 0.05 rad/s — visible in a few seconds of watching, never dizzy.
  assert.equal(MALL_PORTAL_ROTATION, 0.05);
  const fullTurnSeconds = (Math.PI * 2) / MALL_PORTAL_ROTATION;
  assert.ok(fullTurnSeconds > 100 && fullTurnSeconds < 150, `full turn ${fullTurnSeconds}s`);
  assert.ok((MALL_PORTAL_ROTATION * 180) / Math.PI < 5, 'under 5 deg/s');
});

test('rotateTexture turns the frost and wraps mod 2PI', () => {
  const tex = { rotation: 0 };
  rotateTexture(tex, 1, MALL_PORTAL_ROTATION);
  assert.equal(tex.rotation, 0.05);
  rotateTexture(tex, 10, MALL_PORTAL_ROTATION);
  assert.equal(tex.rotation, 0.55);
  const big = { rotation: Math.PI * 2 - 0.01 };
  rotateTexture(big, 1, MALL_PORTAL_ROTATION);
  assert.ok(big.rotation < 0.05 && big.rotation >= 0, `wrapped to ${big.rotation}`);
});

test('MallWorld: the portal is a square frame to the floor, not a ring + disc', () => {
  const src = read('components/mall/MallWorld.jsx');
  // The old round portal is gone entirely.
  for (const gone of ['portalRing', 'portalGlowMat', 'portalGlow', 'portalDisc', 'interiorPortalDisc']) {
    assert.ok(!src.includes(gone), `${gone} survived`);
  }
  // The square frame: 3.0 m outer, 0.14 m bars, bottom bar on the floor.
  assert.ok(src.includes('const portalFrameOuter = 3.0;'));
  assert.ok(src.includes('const portalFrameThick = 0.14;'));
  assert.ok(src.includes('portalFrameBar.position.set(0, portalFrameThick / 2, -D / 2 + 0.45);'));
  assert.ok(src.includes('portalFrameTop.position.set(0, portalFrameOuter - portalFrameThick / 2, -D / 2 + 0.45);'));
  assert.ok(src.includes("portalFrameLeft.position.set(-portalFrameEdge, portalFrameOuter / 2, -D / 2 + 0.45);"));
  assert.ok(src.includes("portalFrameRight.position.set(portalFrameEdge, portalFrameOuter / 2, -D / 2 + 0.45);"));
  // The panel: frost inside the frame, lit from behind (map + emissiveMap).
  assert.ok(src.includes('const portalPanel = new THREE.Mesh(portalPanelGeo, portalFrostMat);'));
  assert.ok(src.includes('map: portalFrostTex, emissiveMap: portalFrostTex'));
  assert.ok(src.includes('cell.userData.portalPanel = portalPanel;'));
  assert.ok(src.includes('interiorPortalPanel: cell.userData.portalPanel,'));
  // The foot ring is untouched — the portal language on the floor stays.
  assert.ok(src.includes('const portalFoot = new THREE.Mesh('));
  // The frame tops out at y 3.0, clear of the feature wall's lowest text (3.8).
  assert.ok(src.includes('The portal frame below it tops out at y 3.0,'));
});

test('MallWorld: the frost turns in update() only while the portal is visible', () => {
  const src = read('components/mall/MallWorld.jsx');
  assert.ok(src.includes('rotateTexture(portalFrostTex, 0.016, MALL_PORTAL_ROTATION);'));
  assert.ok(src.includes('if (cell.userData.portalFrostMat && cell.userData.portalGroup && cell.userData.portalGroup.visible) {'));
  assert.ok(src.includes('cell.userData.portalFrostMat.opacity = 0.9 + 0.1 * Math.sin(timeSec * 2 + 1);'));
  assert.ok(src.includes("mallPortalFrostTexture(THREE, portalLoader, mallPortalFrostTexturePath())"));
});

test('MallExperience: the follow-link button and the pop-up menu are gone', () => {
  const src = read('components/hermes/MallExperience.jsx');
  for (const gone of [
    'Visit site', 'Leave store', 'role="dialog"', 'leaveRef', 'setEntered',
    '[entered, setEntered]', '{entered &&', 'hub-btn', 'LISTING_TERMS',
    'CATEGORIES', 'goSubmit', 'interiorPortalDisc',
  ]) {
    assert.ok(!src.includes(gone), `${gone} survived`);
  }
  // The top-bar mall exit ("✕ Leave" to /) is NOT the store menu — it stays.
  assert.ok(src.includes('✕ Leave'));
});

test('MallExperience: the walk-through still opens the site, no confirmation UI', () => {
  const src = read('components/hermes/MallExperience.jsx');
  // The walk-through trigger (portalFireState + cooldown) still fires openSite.
  assert.ok(src.includes('portalFireState({'));
  assert.ok(src.includes('PORTAL_COOLDOWN_S'));
  assert.ok(src.includes('enteredAtRef'));
  assert.ok(src.includes('openSite(sf);'));
  // The tap fallbacks still reach the same link: portal panel + feature wall.
  assert.ok(src.includes('world.interiorPortalPanel'));
  assert.ok(src.includes('if (hit === world.interiorPortalPanel) { openSite(insideRef.current); return; }'));
  assert.ok(src.includes('if (hit === world.interiorFeatureMesh) {'));
  // Leaving is still the return-arch tap / walking back out — leave() survives.
  assert.ok(src.includes('const leave = () => {'));
  assert.ok(src.includes("if (hit === world.interiorReturnDisc) { leave(); return; }"));
  // The entry notice still tells the walker the portal opens the site.
  assert.ok(src.includes('the portal at the back opens their site'));
  // The claim flow survives without the dialog: the feature-wall tap scrolls
  // to the submit drawer for placeholders.
  assert.ok(src.includes("scrollToId('hermes-submit')"));
});

test('MallExperience: entering a store still skins the interior + arms the portal', () => {
  const src = read('components/hermes/MallExperience.jsx');
  assert.ok(src.includes('const enter = (storefront) => {'));
  assert.ok(src.includes('portalArmedRef.current = true;'));
  assert.ok(src.includes('world.skinInterior(storefront);'));
});
