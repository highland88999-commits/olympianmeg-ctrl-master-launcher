// Tests for the Hermes mall backdrop + billboard round (Merlin, Dec 5 ~18:24
// + extensions ~18:25/18:26/18:27/18:28/18:34).
//
//   · crystalline side backdrop (Fortress frost, sides only, STATIC)
//   · claimed-store entry billboard REMOVED, claim billboard KEPT on crystalline
//   · every flat magenta border lava-wrapped
//   · ceiling purple-to-black blend (soft alpha falloff, sky video untouched)
//   · fullscreen by default + pinch-zoom off by default with a ZOOM toggle orb
//
// Wraps functions are proved with stubbed THREE + loader (the module takes
// both); MallWorld / MallExperience are proved by static source analysis
// (the same pattern as the other mall tests — the world needs a GL context).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  MALL_BACKDROP_TEXTURE_ID,
  mallBackdropTexturePath,
  MALL_BACKDROP_REPEAT,
  mallBackdropTexture,
  MALL_BORDER_PORTAL_BEAM_REPEAT,
  MALL_BORDER_PORTAL_POST_REPEAT,
  MALL_BORDER_RING_REPEAT,
  MALL_BORDER_SPIRAL,
  MALL_BORDER_SPIRAL_RING,
  MALL_CEILING_FADE,
  makeCeilingFadeTexture,
} from '../lib/mall/wraps.js';
import { texturePath, TEXTURE_DATABASE } from '../lib/textures/catalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const mallWorld = readFileSync(join(repo, 'components', 'mall', 'MallWorld.jsx'), 'utf8');
const mallExperience = readFileSync(join(repo, 'components', 'hermes', 'MallExperience.jsx'), 'utf8');

// A minimal THREE stub: wrapping constants, colour space, DataTexture.
class StubDataTexture {
  constructor(data, width, height) {
    this.data = data;
    this.width = width;
    this.height = height;
    this.needsUpdate = false;
  }
}
const THREE = {
  MirroredRepeatWrapping: 1008,
  RepeatWrapping: 1000,
  SRGBColorSpace: 'srgb',
  DataTexture: StubDataTexture,
};

function stubTexture() {
  return {
    wrapS: null,
    wrapT: null,
    repeat: { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } },
    offset: { x: 0, y: 0 },
    colorSpace: null,
    userData: {},
  };
}

// ---------------------------------------------------------------------------
// The crystalline side backdrop: reuse, never a new file
// ---------------------------------------------------------------------------

test('backdrop: the Fortress frost, reused through the catalog — no new file', () => {
  assert.equal(MALL_BACKDROP_TEXTURE_ID, 'fortress-frost-floor-walls');
  assert.equal(mallBackdropTexturePath(), '/textures/fortress/frost-floor-walls.jpg');
  assert.equal(mallBackdropTexturePath(), texturePath('fortress-frost-floor-walls'));
  const entry = TEXTURE_DATABASE.find((t) => t.id === 'fortress-frost-floor-walls');
  assert.ok(entry, 'catalog entry exists');
  assert.equal(entry.md5, '61cb3e07a3612a311b764701ed1f66cf', 'the md5 Merlin quoted');
  assert.equal(entry.status, 'current');
  // The file on disk is the catalog file, byte for byte.
  const file = join(repo, 'public', 'textures', 'fortress', 'frost-floor-walls.jpg');
  assert.ok(existsSync(file), 'the frost file is in the repo');
  const md5 = createHash('md5').update(readFileSync(file)).digest('hex');
  assert.equal(md5, entry.md5, 'disk md5 matches the catalog');
  // No new catalog entry for the backdrop: the reuse adds none.
  assert.ok(!TEXTURE_DATABASE.some((t) => t.id === 'mall-backdrop'), 'no new backdrop entry');
});

test('mallBackdropTexture: mirrored on both edges, sRGB, tiled 96x2', () => {
  let loadedUrl = null;
  const loader = { load: (url) => { loadedUrl = url; return stubTexture(); } };
  const tex = mallBackdropTexture(THREE, loader, '/textures/fortress/frost-floor-walls.jpg');
  assert.equal(loadedUrl, '/textures/fortress/frost-floor-walls.jpg');
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored in S');
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping, 'mirrored in T');
  assert.equal(tex.colorSpace, THREE.SRGBColorSpace, 'sRGB photo texture');
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [96, 2], 'tiled by MALL_BACKDROP_REPEAT');
  assert.deepEqual(MALL_BACKDROP_REPEAT, { x: 96, y: 2 });
  // A custom repeat is honoured.
  const tex2 = mallBackdropTexture(THREE, loader, '/textures/fortress/frost-floor-walls.jpg', { x: 2, y: 1 });
  assert.deepEqual([tex2.repeat.x, tex2.repeat.y], [2, 1]);
});

test('backdrop: the new border repeats keep one tile ~1 m on each border', () => {
  assert.deepEqual(MALL_BORDER_PORTAL_BEAM_REPEAT, { x: 3, y: 1 }, '3 m portal bars: 3 tiles');
  assert.deepEqual(MALL_BORDER_PORTAL_POST_REPEAT, { x: 1, y: 3 }, '2.72 m portal posts: 3 tiles');
  assert.deepEqual(MALL_BORDER_RING_REPEAT, { x: 4, y: 4 }, 'planar ring UVs: square repeat');
  assert.deepEqual(MALL_BORDER_SPIRAL_RING, { x: -MALL_BORDER_SPIRAL, y: 0 }, 'ring crawls like the beams');
  assert.equal(MALL_BORDER_SPIRAL, 0.02, 'the spiral rate is unchanged');
});

// ---------------------------------------------------------------------------
// The ceiling blend: soft alpha falloff, sky video untouched
// ---------------------------------------------------------------------------

test('makeCeilingFadeTexture: opaque centre, transparent edges, 18% falloff', () => {
  assert.equal(MALL_CEILING_FADE, 0.18);
  const tex = makeCeilingFadeTexture(THREE);
  assert.ok(tex instanceof StubDataTexture, 'a DataTexture (no DOM — the module stays pure)');
  assert.equal(tex.width, 256);
  assert.equal(tex.height, 256);
  assert.equal(tex.needsUpdate, true, 'uploaded on first use');
  const at = (x, y) => tex.data[(y * 256 + x) * 4 + 1]; // green channel carries the alpha
  assert.equal(at(128, 128), 255, 'the middle of the sky is fully opaque');
  assert.equal(at(0, 0), 0, 'the corners are fully transparent');
  assert.equal(at(255, 128), 0, 'the side edges are fully transparent');
  assert.equal(at(128, 0), 0, 'the end edges are fully transparent');
  // Inside the falloff the alpha is between 0 and 255 (a smooth ramp, not a step).
  const mid = at(23, 128); // halfway through the 18% band (0.18 * 256 = 46 px)
  assert.ok(mid > 0 && mid < 255, `mid-fade alpha is a ramp, got ${mid}`);
  // Symmetric: the fade is the same on every edge.
  assert.equal(at(23, 128), at(232, 128), 'left and right match');
  assert.equal(at(128, 23), at(128, 232), 'top and bottom match');
});

// ---------------------------------------------------------------------------
// MallWorld source: side backdrop planes
// ---------------------------------------------------------------------------

test('MallWorld: crystalline side planes behind the shops, static, riding in Z only', () => {
  assert.ok(mallWorld.includes('mallBackdropTexture(THREE, backdropLoader, mallBackdropTexturePath())'), 'loads the frost through the catalog');
  assert.ok(mallWorld.includes('BACKDROP_X_M = STORE_FRONT_X_M + STORE_DEPTH_M + 1'), '1 m behind the back-wall plane (x = ±31)');
  assert.ok(mallWorld.includes('BACKDROP_H_M = CEILING_Y_M + 2'), 'floor to above the ceiling (14 m)');
  assert.ok(mallWorld.includes('PlaneGeometry(CEILING_LEN_M, BACKDROP_H_M)'), 'as long as the ceiling (444 m)');
  assert.ok(mallWorld.includes('emissiveIntensity: 0.25'), 'a faint glow so it never reads black');
  // Two planes, one per side, facing the concourse.
  assert.ok(mallWorld.includes('plane.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2'), 'both sides face inward');
  // They ride the walker in Z only — X stays fixed behind the shops.
  assert.ok(mallWorld.includes('for (const plane of backdropPlanes) plane.position.z = walkerPos.z;'), 'ride in Z');
  assert.ok(!mallWorld.includes('backdropPlanes) plane.position.x'), 'never move in X');
  // STATIC: the backdrop texture is never scrolled or rotated.
  assert.ok(!mallWorld.includes('scrollTexture(backdropTex'), 'no drift on the backdrop');
  assert.ok(!mallWorld.includes('scrollLava(backdrop'), 'no lava scroll on the backdrop');
  assert.ok(!mallWorld.includes('rotateTexture(backdropTex'), 'no rotation on the backdrop');
  // The backdrop material is shared, like the other shared materials.
  assert.ok(mallWorld.includes('backdropMat.userData.shared = true'), 'shared material');
  assert.ok(mallWorld.includes('backdropTex.userData.shared = true'), 'shared texture');
});

test('MallWorld: the ceiling planes wear the fade; the sky video is untouched', () => {
  assert.ok(mallWorld.includes('makeCeilingFadeTexture(THREE)'), 'the fade texture is made');
  const fadeUses = mallWorld.match(/alphaMap: ceilingFadeTex, transparent: true/g) || [];
  assert.equal(fadeUses.length, 2, 'BOTH ceiling planes (nebula + video) wear the fade');
  // The video itself is untouched: same source, same texture, still plays.
  assert.ok(mallWorld.includes('video.src = MALL_CEILING_VIDEO'), 'video source unchanged');
  assert.ok(mallWorld.includes("new THREE.VideoTexture(video)"), 'video texture unchanged');
  assert.ok(mallWorld.includes('video.play()'), 'the video still plays');
  assert.ok(mallWorld.includes('videoTex.repeat.set(CEILING_VIDEO_REPEAT.x, CEILING_VIDEO_REPEAT.y)'), 'video tiling unchanged');
  // The dome is untouched: same sphere, same nebula, same drift.
  assert.ok(mallWorld.includes('new THREE.SphereGeometry(380, 32, 24)'), 'dome geometry unchanged');
  assert.ok(mallWorld.includes('scrollTexture(nebulaTex, 0.016, MALL_SKY_DRIFT)'), 'dome drift unchanged');
});

// ---------------------------------------------------------------------------
// MallWorld source: the billboard split
// ---------------------------------------------------------------------------

test('MallWorld: the claimed-store entry billboard is gone; the claim billboard stays', () => {
  // The glimpse panel is built ONLY for placeholders.
  assert.ok(mallWorld.includes('if (storefront.placeholder) {'), 'the feature panel is placeholder-gated');
  const addFeature = mallWorld.match(/add\(feature, 0, 3, -D \+ 0\.3\);/g) || [];
  assert.equal(addFeature.length, 1, 'exactly one glimpse panel is ever added');
  // The storefront no longer keeps a feature texture around.
  assert.ok(!mallWorld.includes('g.userData.featureTex'), 'no storefront featureTex left');
  // The claim panel still advertises through the doorway (crystalline bg + scrim).
  assert.ok(mallWorld.includes('drawImage(frostImg'), 'the claim background is the frost photo');
  assert.ok(mallWorld.includes("rgba(10, 7, 20, 0.45)"), 'a dark scrim keeps the claim text readable');
  // The claim flow is intact: the interior wall, its tap, and the portal.
  assert.ok(mallWorld.includes('interiorFeatureMesh: featureWall'), 'the interior feature wall is exposed');
  assert.ok(mallWorld.includes('interiorPortalPanel: cell.userData.portalPanel'), 'the portal panel is exposed');
  assert.ok(mallWorld.includes('skinInterior'), 're-skinning still exists');
  // The interior wall draws with the photos too (same drawFeature branch).
  assert.ok(mallWorld.includes('drawFeature(featureCtx, 1024, 256, storefront || { placeholder: true, name: PLACEHOLDER_NAME }, claimFrostImg, lavaBorderImg)'), 'the interior wall gets the photos');
  // The photos load once and repaint every live panel when they land.
  assert.ok(mallWorld.includes('frostImage.src = mallBackdropTexturePath()'), 'the frost photo loads from the backdrop path');
  assert.ok(mallWorld.includes('lavaImage.src = mallBorderTexturePath()'), 'the lava photo loads from the border path');
  assert.ok(mallWorld.includes('refreshPaintedPanels'), 'live panels repaint on load');
});

// ---------------------------------------------------------------------------
// MallWorld source: every flat magenta border is lava-wrapped
// ---------------------------------------------------------------------------

test('MallWorld: no flat magenta border materials remain (glows excepted)', () => {
  assert.ok(!mallWorld.includes('trimMat'), 'the sign-trim flat magenta is gone');
  assert.ok(!mallWorld.includes('portalFrameMat'), 'the portal-frame flat magenta is gone');
  assert.ok(!mallWorld.includes('archMat'), 'both flat magenta arch materials are gone');
  // No flat magenta standard material is constructed anywhere.
  assert.ok(!mallWorld.includes('color: 0xff00ff, emissive: 0xff00ff'), 'no flat magenta emissive material left');
  // The only 0xff00ff literal left is the return glow disc — light, not a border.
  const pinks = mallWorld.match(/0xff00ff/g) || [];
  assert.equal(pinks.length, 1, `one magenta literal left (the return glow), got ${pinks.length}`);
  assert.ok(mallWorld.includes('returnGlowMat'), 'the return glow disc still exists');
});

test('MallWorld: the new lava borders are wired and spiral', () => {
  for (const mat of ['portalFrameBeamMat', 'portalFramePostMat', 'ringMat']) {
    assert.ok(mallWorld.includes(`makeLavaRockMaterial(THREE, ${mat.replace('Mat', 'Tex')}`), `${mat} is built from the lava photo`);
    assert.ok(mallWorld.includes(`${mat}.userData.shared = true`), `${mat} is shared`);
    assert.ok(mallWorld.includes(`${mat}.fog = false`), `${mat} reads at distance like the old neon`);
  }
  // The arches wear the shared beam material; the foot rings the ring material.
  assert.ok(mallWorld.includes('new THREE.TorusGeometry(2.2, 0.14, 8, 40), frameBeamMat'), 'both arches wear the beam lava');
  assert.ok(mallWorld.includes('new THREE.RingGeometry(2.35, 2.6, 40), ringMat'), 'the doorway foot ring wears the ring lava');
  assert.ok(mallWorld.includes('new THREE.RingGeometry(1.65, 1.9, 40), ringMat'), 'the portal foot ring wears the ring lava');
  assert.ok(mallWorld.includes('new THREE.BoxGeometry(0.15, 1.2, 0.15), portalFramePostMat'), 'the sign trims wear the post lava');
  // All three new materials spiral in update().
  assert.ok(mallWorld.includes('scrollLava(portalFrameBeamMat, 0.016, timeSec, MALL_BORDER_SPIRAL_BEAM)'), 'portal beams spiral');
  assert.ok(mallWorld.includes('scrollLava(portalFramePostMat, 0.016, timeSec, MALL_BORDER_SPIRAL_POST)'), 'portal posts spiral');
  assert.ok(mallWorld.includes('scrollLava(ringMat, 0.016, timeSec, MALL_BORDER_SPIRAL_RING)'), 'rings spiral');
  // The painted borders (sign + feature outlines) wear the lava photo in canvas.
  assert.ok(mallWorld.includes('function paintLavaBorder(ctx, w, h, img, inset)'), 'the canvas lava-ring painter exists');
  assert.ok(mallWorld.includes('paintLavaBorder(ctx, w, h, lavaImg, 7)'), 'the sign outline paints lava');
  assert.ok(mallWorld.includes('paintLavaBorder(ctx, w, h, lavaImg, 10)'), 'the feature outline paints lava');
});

// ---------------------------------------------------------------------------
// MallExperience source: fullscreen by default + zoom toggle orb
// ---------------------------------------------------------------------------

test('MallExperience: fullscreen by default (the dive-round pattern)', () => {
  assert.ok(mallExperience.includes('const [fullscreen, setFullscreen] = useState(true)'), 'mounts fullscreen');
  assert.ok(!mallExperience.includes('const [fullscreen, setFullscreen] = useState(false)'), 'no boxed default left');
  assert.ok(mallExperience.includes("position: 'fixed', inset: 0, zIndex: 80"), 'the fullscreen stage is the fixed inset-0 overlay');
  assert.ok(mallExperience.includes('Escape'), 'Escape still leaves fullscreen');
  assert.ok(mallExperience.includes('goDirectory'), 'the DIRECTORY orb still exits fullscreen to scroll down');
});

test('MallExperience: pinch-zoom off by default, ZOOM orb turns it back on', () => {
  assert.ok(mallExperience.includes('const [zoomEnabled, setZoomEnabled] = useState(false)'), 'zoom starts off');
  const touchActions = mallExperience.match(/touchAction: zoomEnabled \? 'auto' : 'none'/g) || [];
  assert.equal(touchActions.length, 2, 'both stage modes (fullscreen + boxed) follow the toggle');
  // The toggle orb: plain circle orb, active state, user-controlled.
  assert.ok(mallExperience.includes('<OrbLabel>ZOOM</OrbLabel>'), 'a ZOOM orb exists');
  assert.ok(mallExperience.includes('active={zoomEnabled}'), 'filled accent = zoom on');
  assert.ok(mallExperience.includes('aria-pressed={zoomEnabled}'), 'the pressed state is announced');
  assert.ok(mallExperience.includes("ariaLabel={zoomEnabled ? 'Turn zoom off' : 'Turn zoom on'}"), 'the label follows the state');
  assert.ok(mallExperience.includes("flashNotice(zoomEnabled ? 'Zoom off' : 'Zoom on — pinch to zoom')"), 'toggling tells the user');
  // Placement: left, above the joystick (joystick home: left 14, bottom 14, size 124 —
  // it ends 138 px up; the orb at bottom 158 clears it by 20 px, and SHOPS is right).
  assert.ok(mallExperience.includes("left: 14, bottom: 'calc(158px + env(safe-area-inset-bottom))'"), 'the orb sits left above the joystick');
});

test('MallExperience: the claim flow and the portal walk-through are untouched', () => {
  assert.ok(mallExperience.includes('world.interiorFeatureMesh'), 'the feature-wall tap target survives');
  assert.ok(mallExperience.includes('world.interiorReturnDisc'), 'the return-arch tap target survives');
  assert.ok(mallExperience.includes('world.interiorPortalPanel'), 'the portal tap target survives');
  assert.ok(mallExperience.includes('openSite'), 'the site opener survives');
  assert.ok(mallExperience.includes('portalFireState'), 'the one-fire-per-entry guard survives');
  assert.ok(mallExperience.includes("scrollToId('hermes-submit')"), 'the placeholder claim scroll survives');
  assert.ok(mallExperience.includes("scrollToId('hermes-directory')"), 'the directory scroll survives');
  assert.ok(mallExperience.includes('✕ Leave'), 'the Leave exit survives');
});
