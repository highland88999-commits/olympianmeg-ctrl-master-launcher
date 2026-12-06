// components/mall/MallWorld.jsx — the 3D Hermes mall scene.
//
// buildMallWorld(THREE, scene, { listings }) adds the mall and returns:
//   { update(walkerPos, openDoorways), skinInterior(storefront),
//     doorwayMeshes(), interiorFeatureMesh, dispose }
//
// THE MALL (Merlin, Nov 28 ~02:55-02:58): the /hermes directory
// rebuilt as a walkable 3D space after West Edmonton Mall, only
// INFINITE — one concourse spine along Z with storefronts on both
// sides, streaming in a window around the walker (Mars 2 streaming
// pattern, one-dimensional: no edge, no wall, no turn-back).
//
// House pieces, reused not reinvented:
//   · floor as light source — emissive floor panels (the floor IS
//     the light, with one hemi + one dir light for shading);
//   · ceiling sky video — the house store-space background video
//     (dark nebula, checked on disk) as a VideoTexture on the
//     ceiling, with a painted nebula plane behind it as fallback;
//   · sky dome — a painted nebula dome that rides the walker (the
//     hub infinite-space pattern);
//   · storefront doorways — the sanctuary-portal pattern (arch
//     torus + glow disc + foot ring, no collider on the portal
//     itself; the walk-through trigger lives in layout.js);
//   · storefront signs — the billboard-face pattern (canvas
//     texture planes).
//
// Lava-wrapped neon frames on every storefront frontage (his order,
 // Dec 4 ~23:23 — the magenta borders wear the Rider's lava-crack
 // graphic, spiralling slowly around each frame).
// No invented tenants: a slot is a real paid listing or a
// 'YOUR STORE HERE' placeholder. The shared interior cell
// (INTERIOR_CELL) is re-skinned per entry — the business's CGI
// showroom, NOT an iframe, NOT a new tab.

import {
  MALL_MAGENTA,
  MALL_CEILING_VIDEO,
  STORE_FRONT_X_M,
  STORE_DEPTH_M,
  STORE_FRONT_W_M,
  STORE_HEIGHT_M,
  SLOT_SPACING_M,
  DOOR_W_M,
  DOOR_H_M,
  WINDOW_M,
  CEILING_Y_M,
  FLOOR_SEG_M,
  INTERIOR_CELL,
  INTERIOR_HALF_W_M,
  INTERIOR_HALF_D_M,
  INTERIOR_HEIGHT_M,
  PLACEHOLDER_NAME,
  slotsInWindow,
  slotSetDiff,
  storefrontAt,
  storefrontTextureIndex,
  infillsInWindow,
  infillSetDiff,
  infillTextureIndex,
  assignListings,
  floorSegmentsInWindow,
  hasPortal,
  mulberry32,
} from '@/lib/mall/layout';
import {
  MALL_WALL_TEXTURE_IDS,
  wallTexturePath,
  mallWallTexture,
  scrollTexture,
  MALL_WALL_DRIFT,
  MALL_SKY_DRIFT,
  MALL_FLOOR_DRIFT,
  mallFloorTexture,
  mallFloorTexturePath,
  mallBorderTexture,
  mallBorderTexturePath,
  MALL_BORDER_BEAM_REPEAT,
  MALL_BORDER_POST_REPEAT,
  MALL_BORDER_SPIRAL_BEAM,
  MALL_BORDER_SPIRAL_POST,
  MALL_PORTAL_ROTATION,
  mallPortalFrostTexture,
  mallPortalFrostTexturePath,
  rotateTexture,
  mallBackdropTexture,
  mallBackdropTexturePath,
  MALL_BORDER_PORTAL_BEAM_REPEAT,
  MALL_BORDER_PORTAL_POST_REPEAT,
  MALL_BORDER_RING_REPEAT,
  MALL_BORDER_SPIRAL_RING,
  makeCeilingFadeTexture,
} from '@/lib/mall/wraps';
import { makeLavaRockMaterial, scrollLava } from '@/lib/textures/lava-rock';
import { CATEGORIES, LISTING_TERMS } from '@/lib/hermes/listings';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Floor stream width: concourse (28 m) + both storefront rows. */
const FLOOR_W_M = 2 * (STORE_FRONT_X_M + STORE_DEPTH_M);
/** Ceiling planes ride the walker: this long, centred on them. */
const CEILING_LEN_M = 2 * WINDOW_M + 80;
/** The ceiling video tiles: the house video is portrait 9:16. */
const CEILING_VIDEO_REPEAT = { x: 2, y: 7 };

// The painted nebula: dark violet sky with magenta/blue wisps
// and stars — the ceiling fallback and the sky dome, in the
// same look as the house store-space video.
function makeNebulaTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#05030f');
  g.addColorStop(0.5, '#12082b');
  g.addColorStop(1, '#1d0b33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const rand = mulberry32(99);
  // Nebula wisps: magenta and blue, soft and low.
  for (const color of ['255, 0, 255', '0, 229, 255', '120, 80, 255']) {
    for (let i = 0; i < 9; i++) {
      const x = rand() * 1024;
      const y = 60 + rand() * 380;
      const r = 60 + rand() * 150;
      const rg = ctx.createRadialGradient(x, y, 4, x, y, r);
      rg.addColorStop(0, `rgba(${color}, 0.20)`);
      rg.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + rand() * 0.6})`;
    const s = rand() < 0.1 ? 2 : 1;
    ctx.fillRect(rand() * 1024, rand() * 512, s, s);
  }
  const tex = new THREE.CanvasTexture(canvas);
  // Mirrored on both edges (Merlin, Dec 3): the mall sky is mirrored,
  // so the nebula tiles without a visible seam as it drifts.
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// A storefront sign: the business name big, its category small,
// a magenta underline — the billboard-face pattern. Placeholders
// read YOUR STORE HERE with the $2/year claim line.
// Paint the lava-crack photo into a canvas border ring (the pink-border
// rule, Dec 5 ~18:25, for the painted borders: the sign outline and the
// feature-wall outline). The ring is the frame `inset` px in from each
// edge; the photo is cover-fit across the whole face and only the ring
// shows. Returns false when the image is not loaded yet, so the caller
// falls back to the magenta stroke — the panel is never blank.
function paintLavaBorder(ctx, w, h, img, inset) {
  if (!img || !img.complete || !img.naturalWidth) return false;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.rect(inset, inset, w - 2 * inset, h - 2 * inset);
  ctx.clip('evenodd');
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.restore();
  return true;
}

function drawSign(ctx, w, h, storefront, lavaImg = null) {
  ctx.fillStyle = '#0b0714';
  ctx.fillRect(0, 0, w, h);
  // The sign's magenta outline wears the lava wrap too (Dec 5 ~18:25
  // — every magenta border): the lava photo in the border ring while
  // it is loaded; the magenta stroke is the fallback until then.
  if (!paintLavaBorder(ctx, w, h, lavaImg, 7)) {
    ctx.strokeStyle = MALL_MAGENTA;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px system-ui, sans-serif';
  const name = storefront.name || PLACEHOLDER_NAME;
  ctx.fillText(name.length > 24 ? name.slice(0, 24) : name, w / 2, h / 2 - 6, w - 80);
  ctx.font = '600 44px system-ui, sans-serif';
  if (storefront.placeholder) {
    ctx.fillStyle = MALL_MAGENTA;
    ctx.fillText(`${LISTING_TERMS.feeDisplay} / YEAR — CLAIM THIS STORE`, w / 2, h / 2 + 62, w - 80);
  } else {
    ctx.fillStyle = storefront.accent || '#00e5ff';
    const label = CATEGORIES[storefront.listing.category] || storefront.listing.category || '';
    ctx.fillText(label, w / 2, h / 2 + 62, w - 80);
  }
}

// The interior feature wall: the business, big, in its own
// showroom — name, category, domain, and the way out: the
// back-wall portal (Merlin, Nov 28 ~16:04). Placeholders get
// the claim panel instead, and no portal. Positions are
// fractions of h and fonts scale with h, so the same draw
// serves the 10x5 storefront glimpse (h=512) and the 12x3
// interior wall (h=256) without stretching.
function drawFeature(ctx, w, h, storefront, frostImg = null, lavaImg = null) {
  // The claim billboard's background is the crystalline fortress
  // graphic (Merlin, Dec 5 ~18:34 — the claim panels stay, on
  // crystalline). The frost photo is cover-fit across the face; a
  // dark scrim sits under the text so the words stay readable on the
  // bright ice. Until the photo lands, the dark fill is the fallback.
  // Claimed stores keep the dark background — their storefront panel
  // is gone; this branch now draws only the interior wall.
  if (storefront.placeholder && frostImg && frostImg.complete && frostImg.naturalWidth) {
    const scale = Math.max(w / frostImg.naturalWidth, h / frostImg.naturalHeight);
    const dw = frostImg.naturalWidth * scale;
    const dh = frostImg.naturalHeight * scale;
    ctx.drawImage(frostImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.fillStyle = 'rgba(10, 7, 20, 0.45)';
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = '#0d0918';
    ctx.fillRect(0, 0, w, h);
  }
  // The magenta outline wears the lava wrap (Dec 5 ~18:25); the
  // magenta stroke is the fallback until the lava photo lands.
  if (!paintLavaBorder(ctx, w, h, lavaImg, 10)) {
    ctx.strokeStyle = MALL_MAGENTA;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  }
  ctx.textAlign = 'center';
  const s = h / 512;
  if (storefront.placeholder) {
    ctx.fillStyle = MALL_MAGENTA;
    ctx.font = `800 ${Math.round(92 * s)}px system-ui, sans-serif`;
    ctx.fillText('YOUR STORE HERE', w / 2, h * 0.24, w - 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 ${Math.round(52 * s)}px system-ui, sans-serif`;
    ctx.fillText('Claim this storefront', w / 2, h * 0.44, w - 120);
    ctx.fillStyle = MALL_MAGENTA;
    ctx.font = `800 ${Math.round(52 * s)}px system-ui, sans-serif`;
    ctx.fillText(`${LISTING_TERMS.feeDisplay} / year`, w / 2, h * 0.62, w - 120);
    ctx.fillStyle = '#b8b0cc';
    ctx.font = `500 ${Math.round(44 * s)}px system-ui, sans-serif`;
    ctx.fillText('Tap this wall to list your site', w / 2, h * 0.80, w - 120);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(96 * s)}px system-ui, sans-serif`;
    ctx.fillText(storefront.name || PLACEHOLDER_NAME, w / 2, h * 0.20, w - 120);
    ctx.fillStyle = storefront.accent || '#00e5ff';
    ctx.font = `600 ${Math.round(54 * s)}px system-ui, sans-serif`;
    const label = CATEGORIES[storefront.listing.category] || storefront.listing.category || '';
    ctx.fillText(label, w / 2, h * 0.38, w - 120);
    ctx.fillStyle = '#b8b0cc';
    ctx.font = `500 ${Math.round(46 * s)}px system-ui, sans-serif`;
    ctx.fillText(storefront.listing.root_domain || storefront.listing.url || '', w / 2, h * 0.56, w - 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 ${Math.round(40 * s)}px system-ui, sans-serif`;
    ctx.fillText('Walk through the portal', w / 2, h * 0.74, w - 120);
    ctx.fillText('to visit the site', w / 2, h * 0.88, w - 120);
  }
}

export function buildMallWorld(THREE, scene, { listings = [] } = {}) {
  const added = [];
  const track = (obj) => { scene.add(obj); added.push(obj); return obj; };
  const listingsBySlot = assignListings(listings);

  scene.background = new THREE.Color(0x0a0618);
  scene.fog = new THREE.Fog(0x0a0618, 60, 240);

  // Light: the floor does the glowing; one hemi + one dir light
  // (following the walker) do the shading. No shadow maps — the
  // house games rounds keep the light count low on purpose.
  const hemi = new THREE.HemisphereLight(0xffffff, 0x331133, 0.75);
  track(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.0);
  sun.position.set(20, 60, -10);
  track(sun);
  track(sun.target);

  // The sky dome: painted nebula, riding the walker (the hub
  // infinite-space pattern) so the mall never runs out of sky.
  const nebulaTex = makeNebulaTexture(THREE);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(380, 32, 24),
    new THREE.MeshBasicMaterial({ map: nebulaTex, side: THREE.BackSide, fog: false }),
  );
  track(dome);

  // The ceiling: the house store-space video playing overhead,
  // with the painted nebula plane behind it as the fallback if
  // the video never plays. Both planes ride the walker.
  // The ceiling blend (Merlin, Dec 5 ~18:28): the purple dome foot
  // meets the black sky video along these planes' edges with a hard
  // diagonal seam. The video itself is untouched — both ceiling planes
  // (the nebula fallback here, the video below) wear the same soft
  // alpha falloff, so the sky dissolves into the dome instead of
  // cutting across it. The middle of the sky reads exactly as before.
  const ceilingFadeTex = makeCeilingFadeTexture(THREE);
  const ceilingNebula = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR_W_M, CEILING_LEN_M),
    new THREE.MeshBasicMaterial({ map: nebulaTex, alphaMap: ceilingFadeTex, transparent: true, fog: false }),
  );
  ceilingNebula.rotation.x = Math.PI / 2; // face down
  ceilingNebula.position.y = CEILING_Y_M;
  track(ceilingNebula);

  const video = document.createElement('video');
  video.src = MALL_CEILING_VIDEO;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.preload = 'auto';
  const videoTex = new THREE.VideoTexture(video);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  // Mirrored on both edges (Merlin, Dec 3): the mall sky is mirrored —
  // the ceiling video tiles 2×7 without a visible seam.
  videoTex.wrapS = THREE.MirroredRepeatWrapping;
  videoTex.wrapT = THREE.MirroredRepeatWrapping;
  videoTex.repeat.set(CEILING_VIDEO_REPEAT.x, CEILING_VIDEO_REPEAT.y);
  const ceilingVideo = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR_W_M, CEILING_LEN_M),
    new THREE.MeshBasicMaterial({ map: videoTex, alphaMap: ceilingFadeTex, transparent: true, fog: false }),
  );
  ceilingVideo.rotation.x = Math.PI / 2; // face down
  ceilingVideo.position.y = CEILING_Y_M - 0.1; // below the nebula plane: seen first
  track(ceilingVideo);
  let videoLive = false;
  const hideVideo = () => {
    if (videoLive) return;
    ceilingVideo.visible = false;
  };
  video.addEventListener('error', hideVideo);
  video.play().then(() => { videoLive = true; }).catch(hideVideo);

  // ---- Side backdrop (Merlin, Dec 5 ~18:24, sides only ~18:27) ----
  // The crystalline fortress graphic behind the shop rows: two tall
  // planes at x = ±31 (1 m behind the back-wall plane at ±30), floor
  // to above the ceiling, riding the walker in Z only (fixed in X —
  // the corridor runs along Z). They sit BEHIND the shops and BEHIND
  // the signs, so no name or address is ever covered. STATIC by
  // order: the texture is never scrolled, never rotated — it reads
  // as a distant painted backdrop, fixed in view (the dome and the
  // ceiling ride the walker the same way). The planes run 444 m, so
  // their ends sit beyond the fog — no visible edge, no pop-in.
  const BACKDROP_X_M = STORE_FRONT_X_M + STORE_DEPTH_M + 1;
  const BACKDROP_H_M = CEILING_Y_M + 2;
  const backdropLoader = new THREE.TextureLoader();
  const backdropTex = mallBackdropTexture(THREE, backdropLoader, mallBackdropTexturePath());
  const backdropGeo = new THREE.PlaneGeometry(CEILING_LEN_M, BACKDROP_H_M);
  const backdropMat = new THREE.MeshStandardMaterial({
    map: backdropTex, emissiveMap: backdropTex, emissive: 0xffffff,
    emissiveIntensity: 0.25, roughness: 0.9, metalness: 0,
  });
  backdropMat.userData.shared = true;
  backdropTex.userData.shared = true;
  const backdropPlanes = [];
  for (const s of [-1, 1]) {
    const plane = new THREE.Mesh(backdropGeo, backdropMat);
    plane.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    plane.position.set(s * BACKDROP_X_M, BACKDROP_H_M / 2, 0);
    track(plane);
    backdropPlanes.push(plane);
  }

  // ---- Floor stream (Mars 2 pattern, one-dimensional) ----
  // Merlin, Dec 4 ~23:02: the concourse floor wears his gold-streaks
  // photo — gold vertical light streaks on a dark ground. ONE texture
  // instance, tiled 7x6 per 52 m segment and copied across every
  // streamed segment (one shared material + geometry) — never one
  // giant stretched texture, never a texture per tile. Mirrored on
  // both edges (the standing wrap rule) so the tiles connect with no
  // seam. The streaks scroll AWAY from the user — see MALL_FLOOR_DRIFT
  // (lib/mall/wraps.js): the texture's V axis runs down the corridor
  // toward -Z, and the negative drift moves the pattern that way.
  // The floor is still the light source: the texture doubles as the
  // emissive map, so the gold streaks glow and the dark ground stays dark.
  const floorLoader = new THREE.TextureLoader();
  const floorTex = mallFloorTexture(THREE, floorLoader, mallFloorTexturePath());
  const floorGeo = new THREE.PlaneGeometry(FLOOR_W_M, FLOOR_SEG_M);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex, emissiveMap: floorTex, emissive: 0xffffff,
    emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.1,
  });
  const floorSegments = new Map(); // k -> mesh
  const syncFloor = (walkerZ) => {
    const want = new Set(floorSegmentsInWindow(walkerZ));
    for (const [k, mesh] of [...floorSegments]) {
      if (!want.has(k)) {
        scene.remove(mesh);
        // The geometry is SHARED across segments — never dispose
        // it here (dispose() owns it, once, at teardown).
        floorSegments.delete(k);
      }
    }
    for (const k of want) {
      if (floorSegments.has(k)) continue;
      const mesh = new THREE.Mesh(floorGeo, floorMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, 0, k * FLOOR_SEG_M + FLOOR_SEG_M / 2);
      scene.add(mesh);
      floorSegments.set(k, mesh);
    }
  };

  // ---- Shared materials (one per mall, not per storefront) ----
  // Wall wraps (Merlin, Dec 3): the black space wrapped in the house
  // rock textures, mirrored on every edge (the standing wrap rule),
  // drifting slowly in update() — living light. The four dark rocks
  // cycle per building (lib/mall/layout.js: storefrontTextureIndex /
  // infillTextureIndex) so no two neighbouring buildings share a
  // texture. One texture + two material roles per cycle step, shared
  // across every building wearing that texture — marked shared so the
  // streaming drop-dispose never frees them while other buildings
  // still use them (see disposeStreamed below).
  const wallLoader = new THREE.TextureLoader();
  const wallTextures = MALL_WALL_TEXTURE_IDS.map((id, i) =>
    mallWallTexture(THREE, wallLoader, wallTexturePath(i)),
  );
  const wallMaterials = wallTextures.map((tex) => {
    const wall = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.85, metalness: 0.05 });
    const dark = new THREE.MeshStandardMaterial({ map: tex, color: 0x8a8a8a, roughness: 0.9, metalness: 0.05 });
    wall.userData.shared = true;
    dark.userData.shared = true;
    tex.userData.shared = true;
    return { wall, dark };
  });
  const wallMatsFor = (index) => wallMaterials[index % wallMaterials.length];
  // Lava borders (Merlin, Dec 4 ~23:23): the magenta neon frames wear
  // the Rider's lava-crack graphic (same image as the Rider's floors —
  // one graphic, two uses; the file is public/textures/ghost-rider/
  // lava-floors.jpg, catalog entry ghost-rider-lava-floors). The photo
  // is BOTH map and emissiveMap (the Rider light effect, shared via
  // lib/textures/lava-rock.js): the cracks illuminate like lava flowing
  // underneath, so the borders glow orange instead of flat magenta.
  // Two shared materials from two instances of the same image — beams
  // scroll along their length, posts scroll up their length — so the
  // lava spirals around each frame: up the left post, across the top
  // beam, down the right post. fog:false is kept from the old neon
  // frames (they read at distance). Both materials + textures are
  // marked shared: disposeStreamed must never free them while other
  // buildings still use them (see disposeStreamed above).
  const lavaLoader = new THREE.TextureLoader();
  const frameBeamTex = mallBorderTexture(THREE, lavaLoader, mallBorderTexturePath(), MALL_BORDER_BEAM_REPEAT);
  const framePostTex = mallBorderTexture(THREE, lavaLoader, mallBorderTexturePath(), MALL_BORDER_POST_REPEAT);

  // The store portal frost (Merlin, Dec 4 ~23:26): one instance, loaded
  // once — the turning frost window on every claimed store's back wall.
  const portalLoader = new THREE.TextureLoader();
  const portalFrostTex = mallPortalFrostTexture(THREE, portalLoader, mallPortalFrostTexturePath());
  // The repeats ride along explicitly: the material builder's floor
  // default is (6,6), which would flatten the border spiral — the
  // beams tile (18,1), the posts (1,7) (push-all-4 merge fix, Dec 5).
  const frameBeamMat = makeLavaRockMaterial(THREE, frameBeamTex, { repeat: MALL_BORDER_BEAM_REPEAT });
  const framePostMat = makeLavaRockMaterial(THREE, framePostTex, { repeat: MALL_BORDER_POST_REPEAT });
  frameBeamMat.fog = false;
  framePostMat.fog = false;
  frameBeamMat.userData.shared = true;
  framePostMat.userData.shared = true;
  frameBeamTex.userData.shared = true;
  framePostTex.userData.shared = true;
  // The pink-border rule (Merlin, Dec 5 ~18:25): every flat magenta
  // border in the mall wears the same lava wrap — the doorway arches,
  // the foot rings, the portal frame, the sign trims. Three more shared
  // materials from three more instances of the same image (one tile
  // ~1 m on each, so the crack scale matches the corridor borders):
  // portal-frame beams (3,1) + posts (1,3), and the floor rings (4,4
  // — ring UVs are planar, so the repeat is square). They spiral with
  // the same scrollLava calls as the corridor frames.
  const portalFrameBeamTex = mallBorderTexture(THREE, lavaLoader, mallBorderTexturePath(), MALL_BORDER_PORTAL_BEAM_REPEAT);
  const portalFramePostTex = mallBorderTexture(THREE, lavaLoader, mallBorderTexturePath(), MALL_BORDER_PORTAL_POST_REPEAT);
  const ringTex = mallBorderTexture(THREE, lavaLoader, mallBorderTexturePath(), MALL_BORDER_RING_REPEAT);
  const portalFrameBeamMat = makeLavaRockMaterial(THREE, portalFrameBeamTex, { repeat: MALL_BORDER_PORTAL_BEAM_REPEAT });
  const portalFramePostMat = makeLavaRockMaterial(THREE, portalFramePostTex, { repeat: MALL_BORDER_PORTAL_POST_REPEAT });
  const ringMat = makeLavaRockMaterial(THREE, ringTex, { repeat: MALL_BORDER_RING_REPEAT });
  portalFrameBeamMat.fog = false;
  portalFramePostMat.fog = false;
  ringMat.fog = false;
  portalFrameBeamMat.userData.shared = true;
  portalFramePostMat.userData.shared = true;
  ringMat.userData.shared = true;
  portalFrameBeamTex.userData.shared = true;
  portalFramePostTex.userData.shared = true;
  ringTex.userData.shared = true;

  // The painted borders + claim backgrounds (Dec 5 ~18:25 / ~18:34):
  // the frost photo (claim panels) and the lava photo (painted border
  // rings) load once as images. The panels draw with them when they
  // are ready and fall back to the dark fill / magenta stroke until
  // then; when either lands, every live sign + claim panel is
  // redrawn in place. New storefronts built after the loads draw
  // with the photos immediately.
  let claimFrostImg = null;
  let lavaBorderImg = null;
  const refreshPaintedPanels = () => {
    for (const group of storefrontGroups.values()) {
      if (group.userData.redrawSign) group.userData.redrawSign();
      if (group.userData.redrawFeature) group.userData.redrawFeature();
    }
    skinInterior(currentInterior);
  };
  const frostImage = new Image();
  frostImage.onload = () => { claimFrostImg = frostImage; refreshPaintedPanels(); };
  frostImage.src = mallBackdropTexturePath();
  const lavaImage = new Image();
  lavaImage.onload = () => { lavaBorderImg = lavaImage; refreshPaintedPanels(); };
  lavaImage.src = mallBorderTexturePath();

  // Dispose a streamed group's resources — but never a SHARED
  // material or texture (the wall wraps are shared across buildings;
  // freeing one on a drop would thrash every building wearing it).
  // Used on the streaming drop paths only; dispose() (teardown)
  // frees everything, shared or not.
  const disposeStreamed = (group) => {
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map && !(m.map.userData && m.map.userData.shared)) m.map.dispose();
          if (!(m.userData && m.userData.shared)) m.dispose();
        });
      }
    });
  };

  // ---- One storefront (frontage + doorway + sign + glimpse) ----
  // Local space: the front faces local +Z (toward the concourse);
  // depth extends local -Z (away from it). The group is seated
  // at the frontage plane and yawed to face the concourse.
  function buildStorefront(storefront) {
    const g = new THREE.Group();
    const W = STORE_FRONT_W_M;
    const H = STORE_HEIGHT_M;
    const D = STORE_DEPTH_M;
    const halfDoor = DOOR_W_M / 2;
    const flankW = (W / 2 - halfDoor);
    const flankCentre = halfDoor + flankW / 2;
    const wallT = 0.4;
    const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };

    // The building's wall wrap: its cycle texture (alternating per
    // building — lib/mall/layout.js storefrontTextureIndex), mirrored
    // on every edge. Front flanks + lintel wear the wall role; sides,
    // back, roof and inner floor wear the darker role.
    const texIndex = storefrontTextureIndex(storefront.n);
    const { wall: wallMat, dark: wallDarkMat } = wallMatsFor(texIndex);

    // Front wall flanks + lintel above the doorway.
    for (const s of [-1, 1]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(flankW, H, wallT), wallMat), s * flankCentre, H / 2, 0);
    }
    add(new THREE.Mesh(new THREE.BoxGeometry(DOOR_W_M, H - DOOR_H_M, wallT), wallMat), 0, DOOR_H_M + (H - DOOR_H_M) / 2, 0);
    // Side walls, back wall, roof, interior floor.
    for (const s of [-1, 1]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(wallT, H, D), wallDarkMat), s * (W / 2), H / 2, -D / 2);
    }
    add(new THREE.Mesh(new THREE.BoxGeometry(W + wallT, H, wallT), wallDarkMat), 0, H / 2, -D);
    add(new THREE.Mesh(new THREE.BoxGeometry(W + wallT, 0.3, D + wallT), wallDarkMat), 0, H + 0.15, -D / 2);
    const innerFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({
        map: wallTextures[texIndex], emissiveMap: wallTextures[texIndex],
        emissive: 0xffffff, emissiveIntensity: 0.18,
        roughness: 0.4, metalness: 0.1,
      }),
    );
    innerFloor.rotation.x = -Math.PI / 2;
    add(innerFloor, 0, 0.06, -D / 2);

    // Lava border frame: top beam + side posts around the frontage.
    // The lava spirals around the frame — up the left post, across the
    // top beam, down the right post. The right post (s = +1, the
    // walker's right on both rows) is rotated PI about its own X axis:
    // the box is symmetric, so the silhouette is unchanged, but its
    // front face's V runs top-to-bottom, so the one shared post offset
    // reads as DOWN on the right and UP on the left (one spiral, one
    // offset — see lib/mall/wraps.js MALL_BORDER_SPIRAL_POST).
    add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.25, 0.3), frameBeamMat), 0, H + 0.1, 0.25);
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, H + 0.2, 0.3), framePostMat);
      if (s === 1) post.rotation.x = Math.PI;
      add(post, s * (W / 2 + 0.2), H / 2, 0.25);
    }
    // Doorway arch (sanctuary-portal pattern) + glow disc + foot ring.
    // The doorway arch wears the lava wrap (Dec 5 ~18:25): the shared
    // beam material, so the lava spirals around the ring with the
    // rest of the borders. The glow disc inside it stays the store's
    // accent colour — it is light, not a border.
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 40), frameBeamMat);
    add(arch, 0, 2.2, 0.3);
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(storefront.accent || '#00e5ff'),
      transparent: true, opacity: 0.4, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    const glow = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), glowMat);
    add(glow, 0, 2.2, 0.28);
    const foot = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.6, 40), ringMat);
    foot.rotation.x = -Math.PI / 2;
    add(foot, 0, 0.08, 0.7);

    // Sign band above the frontage — the billboard-face pattern.
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    signCanvas.height = 256;
    const signCtx = signCanvas.getContext('2d');
    drawSign(signCtx, 1024, 256, storefront, lavaBorderImg);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 4),
      new THREE.MeshBasicMaterial({ map: signTex, fog: false }),
    );
    add(sign, 0, H + 2.1, 0.35);
    for (const s of [-1, 1]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 0.15), portalFramePostMat), s * 7, H + 0.7, 0.3);
    }

    // The claim billboard — placeholders ONLY (Merlin, Dec 5 ~18:34).
    // The claimed-store entry billboard ("GearUP / Gaming / ... /
    // Walk through the portal to visit the site") is REMOVED (Dec 5
    // ~18:24): the store name already rides at the top of the shop.
    // The claim panel stays, on the crystalline background, so an
    // unclaimed shop still advertises itself through its doorway.
    // Claimed shops show the dark back wall through the doorway —
    // the room, the portal and the claim flow are untouched.
    if (storefront.placeholder) {
      const featureCanvas = document.createElement('canvas');
      featureCanvas.width = 1024;
      featureCanvas.height = 512;
      const featureCtx = featureCanvas.getContext('2d');
      drawFeature(featureCtx, 1024, 512, storefront, claimFrostImg, lavaBorderImg);
      const featureTex = new THREE.CanvasTexture(featureCanvas);
      featureTex.colorSpace = THREE.SRGBColorSpace;
      const feature = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 5),
        new THREE.MeshBasicMaterial({ map: featureTex }),
      );
      add(feature, 0, 3, -D + 0.3);
      g.userData.redrawFeature = () => { drawFeature(featureCtx, 1024, 512, storefront, claimFrostImg, lavaBorderImg); featureTex.needsUpdate = true; };
    }

    g.position.set(storefront.x, 0, storefront.z);
    g.rotation.y = storefront.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.userData.n = storefront.n;
    g.userData.storefront = storefront;
    g.userData.doorwayDisc = glow;
    g.userData.glowMat = glowMat;
    g.userData.signTex = signTex;
    // Repaint handle for the async lava-photo load (above): when the
    // photo lands, every live sign is redrawn with it — no reload.
    g.userData.redrawSign = () => { drawSign(signCtx, 1024, 256, storefront, lavaBorderImg); signTex.needsUpdate = true; };
    return g;
  }

  // ---- Streamed storefronts ----
  const storefrontGroups = new Map(); // n -> group
  let liveSlots = [];
  const syncStorefronts = (walkerZ) => {
    const want = slotsInWindow(walkerZ);
    const { build, drop } = slotSetDiff(liveSlots, want);
    for (const seat of drop) {
      const group = storefrontGroups.get(seat.n);
      if (!group) continue;
      scene.remove(group);
      disposeStreamed(group);
      storefrontGroups.delete(seat.n);
    }
    for (const seat of build) {
      const storefront = storefrontAt(seat.n, listingsBySlot);
      const group = buildStorefront(storefront);
      scene.add(group);
      storefrontGroups.set(seat.n, group);
    }
    liveSlots = want;
  };

  // ---- In-fill buildings (Merlin, Dec 3): the 8 m gaps between
  // adjacent storefronts get a facade building of their own, so the
  // street reads continuous — no black gaps. Facade-only: no doorway,
  // no sign, no interior (a doorway would need a listing, and no
  // tenants are invented). Same window, same streaming, same texture
  // cycle (infillTextureIndex — always different from both neighbours).
  // Local space mirrors buildStorefront: the front faces local +Z
  // (toward the concourse); depth extends local -Z.
  function buildInfill(infill) {
    const g = new THREE.Group();
    const W = SLOT_SPACING_M - STORE_FRONT_W_M; // 8 m, the gap
    const H = STORE_HEIGHT_M;
    const D = STORE_DEPTH_M;
    const wallT = 0.4;
    const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };
    const { wall: wallMat, dark: wallDarkMat } = wallMatsFor(
      infillTextureIndex(infill.k, infill.dir, infill.side),
    );
    // Front wall (the face the walker sees), side walls, back wall, roof.
    add(new THREE.Mesh(new THREE.BoxGeometry(W, H, wallT), wallMat), 0, H / 2, 0);
    for (const s of [-1, 1]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(wallT, H, D), wallDarkMat), s * (W / 2), H / 2, -D / 2);
    }
    add(new THREE.Mesh(new THREE.BoxGeometry(W + wallT, H, wallT), wallDarkMat), 0, H / 2, -D);
    add(new THREE.Mesh(new THREE.BoxGeometry(W + wallT, 0.3, D + wallT), wallDarkMat), 0, H + 0.15, -D / 2);
    // Lava border frame: top beam + side posts, matching the storefronts.
    add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.25, 0.3), frameBeamMat), 0, H + 0.1, 0.25);
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, H + 0.2, 0.3), framePostMat);
      if (s === 1) post.rotation.x = Math.PI;
      add(post, s * (W / 2 + 0.2), H / 2, 0.25);
    }
    g.position.set(infill.x, 0, infill.z);
    g.rotation.y = infill.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.userData.infillId = infill.id;
    return g;
  }

  // ---- Streamed in-fills ----
  const infillGroups = new Map(); // id -> group
  let liveInfills = [];
  const syncInfills = (walkerZ) => {
    const want = infillsInWindow(walkerZ);
    const { add, drop } = infillSetDiff(liveInfills, want);
    for (const seat of drop) {
      const group = infillGroups.get(seat.id);
      if (!group) continue;
      scene.remove(group);
      disposeStreamed(group);
      infillGroups.delete(seat.id);
    }
    for (const seat of add) {
      const group = buildInfill(seat);
      scene.add(group);
      infillGroups.set(seat.id, group);
    }
    liveInfills = want;
  };

  // ---- The shared interior cell (one CGI showroom, re-skinned
  // per entry) — far off-axis at INTERIOR_CELL. ----
  const cell = new THREE.Group();
  {
    const W = INTERIOR_HALF_W_M * 2;
    const D = INTERIOR_HALF_D_M * 2;
    const H = INTERIOR_HEIGHT_M;
    const wallT = 0.4;
    const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); cell.add(mesh); return mesh; };
    // The showroom floor + walls wear the wall wraps too — the room
    // matches its shopfront (see skinInterior). Obsidian (cycle 0)
    // until the first entry re-skins it.
    const cellFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({
        map: wallTextures[0], emissiveMap: wallTextures[0],
        emissive: 0xffffff, emissiveIntensity: 0.35,
        roughness: 0.35, metalness: 0.1,
      }),
    );
    cellFloor.rotation.x = -Math.PI / 2;
    add(cellFloor, 0, 0.05, 0);
    cell.userData.floorMesh = cellFloor;
    cell.userData.wallMeshes = [];
    const cellWall = (mesh, role) => {
      mesh.userData.cellWallRole = role;
      cell.userData.wallMeshes.push(mesh);
      return mesh;
    };
    const { wall: cellWallMat, dark: cellDarkMat } = wallMatsFor(0);
    for (const s of [-1, 1]) {
      add(cellWall(new THREE.Mesh(new THREE.BoxGeometry(wallT, H, D), cellWallMat), 'wall'), s * (W / 2), H / 2, 0);
    }
    add(cellWall(new THREE.Mesh(new THREE.BoxGeometry(W + wallT, H, wallT), cellDarkMat), 'dark'), 0, H / 2, -D / 2);
    add(cellWall(new THREE.Mesh(new THREE.BoxGeometry(W + wallT, H, wallT), cellDarkMat), 'dark'), 0, H / 2, D / 2);
    // Lava frame around the room's top edge (same beam material — the
    // lava scrolls along the room's top edge too).
    add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.2, 0.2), frameBeamMat), 0, H + 0.05, -D / 2);
    add(new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.2, 0.2), frameBeamMat), 0, H + 0.05, D / 2);
    // Return arch on the south wall (the way back to the mall).
    // The return arch wears the lava wrap too (Dec 5 ~18:25) — the
    // shared beam material, spiralling with the rest of the borders.
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 40), frameBeamMat);
    add(arch, 0, 2.2, D / 2 - 0.6);
    arch.rotation.y = Math.PI;
    const returnGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff00ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    const returnGlow = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), returnGlowMat);
    add(returnGlow, 0, 2.2, D / 2 - 0.62);
    returnGlow.rotation.y = Math.PI;
    cell.userData.returnGlowMat = returnGlowMat;
    cell.userData.returnDisc = returnGlow;
    // Back-wall portal (north wall, the feature wall): the way
    // out to the business's website (Merlin, Nov 28 ~16:04).
    // A SQUARE frame to the floor + a frost panel that turns
    // slowly (Merlin, Dec 4 ~23:26) — the portal is a doorway
    // now, not a floating ring. The frame: 3.0 m square, bottom
    // bar on the floor. The panel: his frost photo, mirrored in
    // every edge, lit from behind (map + emissiveMap) so the ice
    // glows, breathing gently. Hidden until skinInterior shows
    // it for a claimed listing with a URL; placeholders never
    // get one.
    const portalGroup = new THREE.Group();
    // The portal frame wears the lava wrap (Dec 5 ~18:25): beams
    // across the top and bottom, posts down the sides — the same
    // materials as the corridor frames, spiralling with them.
    const portalFrameOuter = 3.0;
    const portalFrameThick = 0.14;
    const portalFrameEdge = portalFrameOuter / 2 - portalFrameThick / 2;
    const portalFrameBar = new THREE.Mesh(new THREE.BoxGeometry(portalFrameOuter, portalFrameThick, 0.12), portalFrameBeamMat);
    portalFrameBar.position.set(0, portalFrameThick / 2, -D / 2 + 0.45);
    portalGroup.add(portalFrameBar);
    const portalFrameTop = new THREE.Mesh(new THREE.BoxGeometry(portalFrameOuter, portalFrameThick, 0.12), portalFrameBeamMat);
    portalFrameTop.position.set(0, portalFrameOuter - portalFrameThick / 2, -D / 2 + 0.45);
    portalGroup.add(portalFrameTop);
    const portalFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(portalFrameThick, portalFrameOuter - 2 * portalFrameThick, 0.12), portalFramePostMat);
    portalFrameLeft.position.set(-portalFrameEdge, portalFrameOuter / 2, -D / 2 + 0.45);
    portalGroup.add(portalFrameLeft);
    const portalFrameRight = new THREE.Mesh(new THREE.BoxGeometry(portalFrameThick, portalFrameOuter - 2 * portalFrameThick, 0.12), portalFramePostMat);
    portalFrameRight.position.set(portalFrameEdge, portalFrameOuter / 2, -D / 2 + 0.45);
    portalGroup.add(portalFrameRight);
    const portalPanelGeo = new THREE.PlaneGeometry(portalFrameOuter - 2 * portalFrameThick, portalFrameOuter - 2 * portalFrameThick);
    const portalFrostMat = new THREE.MeshStandardMaterial({ map: portalFrostTex, emissiveMap: portalFrostTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.55, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const portalPanel = new THREE.Mesh(portalPanelGeo, portalFrostMat);
    portalPanel.position.set(0, portalFrameOuter / 2, -D / 2 + 0.43);
    portalGroup.add(portalPanel);
    const portalFoot = new THREE.Mesh(new THREE.RingGeometry(1.65, 1.9, 40), ringMat);
    portalFoot.rotation.x = -Math.PI / 2;
    portalFoot.position.set(0, 0.08, -D / 2 + 0.9);
    portalGroup.add(portalFoot);
    portalGroup.visible = false;
    cell.add(portalGroup);
    cell.userData.portalGroup = portalGroup;
    cell.userData.portalFrostMat = portalFrostMat;
    cell.userData.portalPanel = portalPanel;
  }
  cell.position.set(INTERIOR_CELL.x, 0, INTERIOR_CELL.z);
  track(cell);

  // The feature wall: re-skinned per entry (the business's name,
  // category, domain, and the portal instruction — or the claim
  // panel for a placeholder). It rides high on the back wall
  // (8x2 at y=4.8, spanning y 3.8..5.8): a 12 m panel's text ran
  // wider than the entry view — a portrait phone sees ~3.9 m of
  // wall from the door — so the 8 m panel reads whole from the
  // entry pose. The portal frame below it tops out at y 3.0,
  // clear of the lowest line of text.
  const featureCanvas = document.createElement('canvas');
  featureCanvas.width = 1024;
  featureCanvas.height = 256;
  const featureCtx = featureCanvas.getContext('2d');
  const featureTex = new THREE.CanvasTexture(featureCanvas);
  featureTex.colorSpace = THREE.SRGBColorSpace;
  const featureWall = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 2),
    new THREE.MeshBasicMaterial({ map: featureTex }),
  );
  featureWall.position.set(INTERIOR_CELL.x, 4.8, INTERIOR_CELL.z - INTERIOR_HALF_D_M + 0.3);
  track(featureWall);

  let currentInterior = null;
  const skinInterior = (storefront) => {
    currentInterior = storefront || null;
    drawFeature(featureCtx, 1024, 256, storefront || { placeholder: true, name: PLACEHOLDER_NAME }, claimFrostImg, lavaBorderImg);
    featureTex.needsUpdate = true;
    if (cell.userData.portalGroup) {
      cell.userData.portalGroup.visible = hasPortal(storefront);
    }
    // The showroom wears the entered storefront's wall wrap — the
    // room matches its shopfront (obsidian for no storefront).
    const texIndex = storefront ? storefrontTextureIndex(storefront.n) : 0;
    const { wall, dark } = wallMatsFor(texIndex);
    for (const mesh of cell.userData.wallMeshes || []) {
      mesh.material = mesh.userData.cellWallRole === 'dark' ? dark : wall;
    }
    if (cell.userData.floorMesh) {
      const tex = wallTextures[texIndex];
      cell.userData.floorMesh.material.map = tex;
      cell.userData.floorMesh.material.emissiveMap = tex;
      cell.userData.floorMesh.material.needsUpdate = true;
    }
  };
  skinInterior(null);

  let timeSec = 0;
  const update = (walkerPos, openDoorways) => {
    timeSec += 0.016;
    // The sky, the ceiling and the light ride the walker.
    dome.position.set(walkerPos.x, 0, walkerPos.z);
    ceilingNebula.position.set(walkerPos.x, CEILING_Y_M, walkerPos.z);
    ceilingVideo.position.set(walkerPos.x, CEILING_Y_M - 0.1, walkerPos.z);
    // The side backdrop rides the walker in Z only — its X stays at
    // ±31, behind the shops. (Its texture is never scrolled: static.)
    for (const plane of backdropPlanes) plane.position.z = walkerPos.z;
    sun.position.set(walkerPos.x + 20, 60, walkerPos.z - 10);
    sun.target.position.set(walkerPos.x, 0, walkerPos.z);
    sun.target.updateMatrixWorld();
    syncFloor(walkerPos.z);
    syncStorefronts(walkerPos.z);
    syncInfills(walkerPos.z);
    // Living light: the wall wraps and the sky drift slowly.
    for (const tex of wallTextures) scrollTexture(tex, 0.016, MALL_WALL_DRIFT);
    scrollTexture(nebulaTex, 0.016, MALL_SKY_DRIFT);
    // The floor streaks flow away from the user, down the corridor
    // (MALL_FLOOR_DRIFT is negative on V — see lib/mall/wraps.js).
    scrollTexture(floorTex, 0.016, MALL_FLOOR_DRIFT);
    // The lava borders spiral: up the left post, across the top beam,
    // down the right post — one slow continuous loop (rates in
    // lib/mall/wraps.js). scrollLava breathes the emissive too, so the
    // cracks pulse like lava flowing underneath.
    scrollLava(frameBeamMat, 0.016, timeSec, MALL_BORDER_SPIRAL_BEAM);
    scrollLava(framePostMat, 0.016, timeSec, MALL_BORDER_SPIRAL_POST);
    // The pink-border rule's borders spiral with the same loop: the
    // portal frame beams/posts and the floor rings.
    scrollLava(portalFrameBeamMat, 0.016, timeSec, MALL_BORDER_SPIRAL_BEAM);
    scrollLava(portalFramePostMat, 0.016, timeSec, MALL_BORDER_SPIRAL_POST);
    scrollLava(ringMat, 0.016, timeSec, MALL_BORDER_SPIRAL_RING);
    // The doorway discs breathe; a doorway on cooldown reads dim.
    for (const group of storefrontGroups.values()) {
      const open = !openDoorways || openDoorways.has(group.userData.n);
      group.userData.glowMat.opacity = open
        ? 0.35 + 0.15 * Math.sin(timeSec * 2 + group.userData.n)
        : 0.12;
    }
    if (cell.userData.returnGlowMat) {
      cell.userData.returnGlowMat.opacity = 0.35 + 0.15 * Math.sin(timeSec * 2);
    }
    if (cell.userData.portalFrostMat && cell.userData.portalGroup && cell.userData.portalGroup.visible) {
      rotateTexture(portalFrostTex, 0.016, MALL_PORTAL_ROTATION);
      cell.userData.portalFrostMat.opacity = 0.9 + 0.1 * Math.sin(timeSec * 2 + 1);
    }
    return liveSlots.map((seat) => storefrontAt(seat.n, listingsBySlot));
  };

  const doorwayMeshes = () => {
    const out = [];
    for (const group of storefrontGroups.values()) {
      if (group.userData.doorwayDisc) out.push(group.userData.doorwayDisc);
    }
    return out;
  };

  const dispose = () => {
    for (const group of [...storefrontGroups.values()]) {
      scene.remove(group);
      group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
    }
    storefrontGroups.clear();
    for (const group of [...infillGroups.values()]) {
      scene.remove(group);
      group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
    }
    infillGroups.clear();
    if (cell.userData.portalGroup) {
      cell.userData.portalGroup.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
    }
    for (const mesh of [...floorSegments.values()]) {
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    floorSegments.clear();
    if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
    if (videoTex) videoTex.dispose();
    for (const obj of added) {
      scene.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    }
    floorGeo.dispose();
    floorMat.dispose();
    scene.fog = null;
    scene.background = null;
    try { returnPortal.dispose(); } catch { /* noop */ }
  };

  // ——— The return portal: a green FORTRESS portal BEHIND the spawn
  // (Merlin, Dec 3): the player spawns facing the shops (−Z); turning
  // around reveals the portal on the wall behind them — walk into it
  // to travel back to the Fortress of Solitude the same way they came.
  // It stands 12 m behind the spawn, centred, facing the spawn
  // (yaw π) — the same 12 m the old portal stood ahead of it. There
  // is no wall behind the spawn in code: the concourse streams
  // infinitely both ways by the no-barriers law, so the portal stands
  // freestanding (its designed form: arch + disc + foot ring, as in
  // the other eight realms), clear of the storefront rows (nearest
  // front ~20 m away) and of the walkway — the trigger lives in
  // MallExperience's frame loop. ———
  const returnPortal = buildFortressReturnPortal(THREE, scene, {
    x: 0,
    z: 22,
    yaw: yawFacing(0, 22, 0, 10),
  });

  return {
    update,
    skinInterior,
    doorwayMeshes,
    interiorFeatureMesh: featureWall,
    interiorReturnDisc: cell.userData.returnDisc,
    interiorPortalPanel: cell.userData.portalPanel,
    get currentInterior() { return currentInterior; },
    get liveStorefrontCount() { return storefrontGroups.size; },
    get liveInfillCount() { return infillGroups.size; },
    returnPortal,
    dispose,
  };
}
