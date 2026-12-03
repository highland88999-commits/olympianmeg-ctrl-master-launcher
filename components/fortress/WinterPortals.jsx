// components/fortress/WinterPortals.jsx — the Fortress of Solitude's
// winter mountain-face portals (Merlin, Dec 1, 2026; expanded ~23:15
// to thirteen portals).
//
// Procedural only, no binaries except the one portal-menu video that
// exists (ice-dragon). One arch per portal mountain, in the sanctuary
// ward-line language (buildSanctuaryPortal, app/hollow-earth/
// sanctuary-portal.js): an arch torus + gold trim in the portal's hue,
// a face filling the arch (the portal-menu video where one exists,
// a procedural CGI face otherwise), a brighter core, and a gold
// foot-ring on the ground — plus a name plate above the arch, so the
// walker reads where each door goes before stepping through. NO
// COLLIDER is ever built for a portal: the walker passes straight
// through it, and the travel fires (the page checks the trigger).
//
// The snow: peak caps in Merlin's snow image over all 21 mountain
// peaks (the snowline trimmed into a feathered edge, so it sits
// naturally on the peak) + full shells over the six near shards.
// The portal faces stay clear — the caps start 55% up the mountain,
// well above the faces at the bottom.
//
// The snow: THREE.Points, ~900 flakes in a box over the world,
// visible only on Dec 24–25 local (isFortressSnowDay), falling +
// swaying, wrapping at the bottom.
//
// Pure builder: no THREE import — R (the THREE namespace) arrives as
// a parameter, the PlutoWorld/landmark pattern. Runs in the browser
// only (inside the page's engine effect); canvas textures need the DOM.

import {
  winterPortalSeats,
  winterFrostShards,
  isFortressSnowDay,
  FORTRESS_SNOW_COUNT,
  FORTRESS_SNOW_BOX,
  FORTRESS_SNOW_TOP_Y,
  FORTRESS_SNOW_BOTTOM_Y,
  WINTER_PORTAL_ARCH_R_M,
  WINTER_PORTAL_DISC_R_M,
  WINTER_PORTAL_GROUND_RING_R_M,
} from '@/lib/fortress/winter-portals';
import { mulberry32, plutoLayout } from '@/lib/fortress/pluto';
import { frostTexture, SNOW_IMAGE, SNOW_SHELL_REPEAT } from '@/lib/fortress/frost-textures';
import { makeSnowCapMaterial, snowCapGeometry } from '@/lib/fortress/snow-caps';

/** Gold trim / foot-ring, the sanctuary gold (warm, reads on ice). */
const PORTAL_GOLD = 0xffd76a;
/** Label plate: width in world units, height follows the canvas ratio. */
const LABEL_W_M = 5.2;
const LABEL_H_M = 0.85;
/** Label centre height above the ice plain. */
const LABEL_Y_M = WINTER_PORTAL_ARCH_R_M * 2 + 0.9;

/** A procedural CGI face for a portal with no video yet: the portal's
 * hue glowing from the middle, snow speckle, a bright rim — the face
 * reads as a lit doorway, never a blank disc. Exported for the shared
 * Fortress return portal (components/fortress/ReturnPortal.jsx), which
 * wears the same face language. */
export function makeCgiFaceTexture(R, hue) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(20261201);
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, hue);
  grad.addColorStop(0.8, '#0a2a4a');
  grad.addColorStop(1, '#061224');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  // Snow speckle drifting in the glow.
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 120;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.55})`;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 0.8 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // A bright rim so the disc reads against the mountain at distance.
  ctx.strokeStyle = hue;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const texture = new R.CanvasTexture(canvas);
  texture.colorSpace = R.SRGBColorSpace;
  return texture;
}

/** Rounded-rect path, with a plain-rect fallback for browsers that
 * predate ctx.roundRect (older phones). */
function roundRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
  }
}

/** The name plate above an arch: the destination in bold caps on a
 * dark glass strip, the portal's hue as the underline. Sized to fit
 * the longest label ("SANTA'S WORKSHOP") without shrinking the type
 * below legibility. Exported for the shared Fortress return portal. */
export function makeLabelTexture(R, label, hue) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(4, 12, 24, 0.72)';
  roundRectPath(ctx, 8, 18, 1008, 124, 28);
  ctx.fill();
  ctx.strokeStyle = hue;
  ctx.lineWidth = 5;
  roundRectPath(ctx, 8, 18, 1008, 124, 28);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 74;
  ctx.font = `bold ${size}px system-ui, -apple-system, sans-serif`;
  while (ctx.measureText(label).width > 940 && size > 28) {
    size -= 4;
    ctx.font = `bold ${size}px system-ui, -apple-system, sans-serif`;
  }
  ctx.fillText(label, 512, 84);
  const texture = new R.CanvasTexture(canvas);
  texture.colorSpace = R.SRGBColorSpace;
  return texture;
}

/**
 * Build the winter portals, the frost and the snow into `scene`.
 * options.makeVideoTexture(src) => THREE.VideoTexture | null — the
 * page's muted-loop video texture maker (the SET WALLS pattern).
 * Returns { group, snow, dispose } — snow.update(dt, timeS) falls the
 * flakes and follows the calendar; dispose() removes everything it
 * added and pauses any portal videos it started.
 */
export function buildWinterPortals(R, scene, options = {}) {
  const { makeVideoTexture } = options;
  const group = new R.Group();
  const disposables = [];
  const videos = [];
  const track = (obj) => { group.add(obj); return obj; };
  const trackDisposable = (d) => { disposables.push(d); return d; };

  const goldMat = trackDisposable(new R.MeshStandardMaterial({
    color: PORTAL_GOLD, emissive: PORTAL_GOLD, emissiveIntensity: 0.6,
    roughness: 0.4, metalness: 0.2,
  }));

  // ——— The thirteen portals, one arch per portal mountain. ———
  for (const seat of winterPortalSeats()) {
    const portal = new R.Group();
    portal.position.set(seat.x, seat.y, seat.z);
    portal.rotation.y = seat.yaw;
    portal.userData.winterPortal = true;
    portal.userData.key = seat.key;
    portal.userData.kind = seat.kind;
    portal.userData.route = seat.route;
    portal.userData.x = seat.x;
    portal.userData.z = seat.z;
    group.add(portal);

    const archMat = trackDisposable(new R.MeshStandardMaterial({
      color: seat.hue, emissive: seat.hue, emissiveIntensity: 0.9,
      roughness: 0.4, metalness: 0.1,
    }));
    const arch = new R.Mesh(new R.TorusGeometry(WINTER_PORTAL_ARCH_R_M, 0.22, 8, 40), archMat);
    arch.position.set(0, WINTER_PORTAL_ARCH_R_M, 0);
    portal.add(arch);
    disposables.push(arch.geometry);

    const trim = new R.Mesh(new R.TorusGeometry(WINTER_PORTAL_ARCH_R_M + 0.28, 0.06, 6, 40), goldMat);
    trim.position.set(0, WINTER_PORTAL_ARCH_R_M, 0);
    portal.add(trim);
    disposables.push(trim.geometry);

    // The face: the portal-menu video where one exists, the
    // procedural CGI face otherwise. DoubleSide so it reads from
    // either side; fog off so it still reads at 200 m.
    let faceTexture = null;
    if (seat.video && typeof makeVideoTexture === 'function') {
      faceTexture = makeVideoTexture(seat.video);
      if (faceTexture) {
        disposables.push(faceTexture);
        if (faceTexture.image && faceTexture.image.tagName === 'VIDEO') {
          videos.push(faceTexture.image);
        }
      }
    }
    if (!faceTexture) {
      faceTexture = trackDisposable(makeCgiFaceTexture(R, seat.hue));
    }
    const faceMat = trackDisposable(new R.MeshBasicMaterial({
      map: faceTexture, transparent: true, side: R.DoubleSide, fog: false,
    }));
    const face = new R.Mesh(new R.CircleGeometry(WINTER_PORTAL_DISC_R_M, 32), faceMat);
    face.position.set(0, WINTER_PORTAL_ARCH_R_M, 0);
    portal.add(face);
    disposables.push(face.geometry);

    // A brighter core: the face reads lit from its middle, not flat.
    const coreMat = trackDisposable(new R.MeshBasicMaterial({
      color: seat.hue, transparent: true, opacity: 0.35, side: R.DoubleSide,
      blending: R.AdditiveBlending, depthWrite: false, fog: false,
    }));
    const core = new R.Mesh(new R.CircleGeometry(WINTER_PORTAL_DISC_R_M * 0.6, 24), coreMat);
    core.position.set(0, WINTER_PORTAL_ARCH_R_M, 0);
    portal.add(core);
    disposables.push(core.geometry);

    // The foot-ring: a flat gold ring on the ground marking where
    // the gate stands. RingGeometry lies in XY; rotate it flat.
    const footMat = trackDisposable(new R.MeshBasicMaterial({
      color: PORTAL_GOLD, transparent: true, opacity: 0.7,
      side: R.DoubleSide, depthWrite: false, fog: false,
    }));
    const foot = new R.Mesh(
      new R.RingGeometry(WINTER_PORTAL_GROUND_RING_R_M - 0.25, WINTER_PORTAL_GROUND_RING_R_M, 40),
      footMat,
    );
    foot.rotation.x = -Math.PI / 2;
    foot.position.set(0, 0.15, 0);
    portal.add(foot);
    disposables.push(foot.geometry);

    // The name plate above the arch.
    const labelTexture = trackDisposable(makeLabelTexture(R, seat.label, seat.hue));
    const labelMat = trackDisposable(new R.MeshBasicMaterial({
      map: labelTexture, transparent: true, side: R.DoubleSide, fog: false,
    }));
    const label = new R.Mesh(new R.PlaneGeometry(LABEL_W_M, LABEL_H_M), labelMat);
    label.position.set(0, LABEL_Y_M, 0);
    portal.add(label);
    disposables.push(label.geometry);
  }

  // ——— The snow: peak caps on ALL 21 mountains + shells over the six
  // near shards. The caps cover the top 45% of each spire (snow starts
  // 55% up) — the snow sits on the peak, not the whole mountain. The
  // cap texture is Merlin's snow image with its baseline trimmed into
  // a jagged feathered edge (lib/fortress/snow-caps.js), so the
  // snowline breaks up where the snow meets the rock instead of
  // cutting straight across. The 13 portal mountains wear caps too —
  // the caps start at 55% height, well above the portal faces at the
  // bottom, so the faces stay clear. The shards keep their full
  // shells (they are shards, not mountains). ———
  // The caps + shells wear Merlin's snow image (Dec 2 ~02:58) from the
  // texture database — white snow, soft drifts, feathery frost. One
  // shared cap texture (feathered baseline) and one shared shell
  // texture for every peak / shard.
  const snowCapMat = trackDisposable(makeSnowCapMaterial(R));
  for (const spire of plutoLayout().spires) {
    const cap = snowCapGeometry(spire.r, spire.h);
    const peak = new R.Mesh(new R.ConeGeometry(cap.radius, cap.height, 7), snowCapMat);
    peak.position.set(spire.x, spire.y + cap.yOffset, spire.z);
    peak.rotation.y = spire.rotY;
    track(peak);
    disposables.push(peak.geometry);
  }
  const snowShellTexture = trackDisposable(
    frostTexture(R, new R.TextureLoader(), SNOW_IMAGE, SNOW_SHELL_REPEAT));
  const frostMat = trackDisposable(new R.MeshStandardMaterial({
    map: snowShellTexture, roughness: 0.9, metalness: 0,
    // 0.85, not 0.94: the blue rock shows through the coat, so the
    // mountain reads as rock with snow on it — not a flat white cone.
    transparent: true, opacity: 0.85,
  }));
  for (const shard of winterFrostShards()) {
    const shell = new R.Mesh(new R.ConeGeometry(shard.r * 1.15, shard.h * 1.05, 6), frostMat);
    shell.position.set(shard.x, shard.y, shard.z);
    shell.rotation.z = shard.rotZ;
    track(shell);
    disposables.push(shell.geometry);
  }

  // ——— The snow: ~900 flakes in a box over the world, falling +
  // swaying, wrapping at the bottom. Built always, visible only on
  // Dec 24–25 local — a session crossing midnight follows the
  // calendar without a rebuild. ———
  const snowRand = mulberry32(20261224);
  const positions = new Float32Array(FORTRESS_SNOW_COUNT * 3);
  const speeds = new Float32Array(FORTRESS_SNOW_COUNT);
  const phases = new Float32Array(FORTRESS_SNOW_COUNT);
  for (let i = 0; i < FORTRESS_SNOW_COUNT; i++) {
    positions[i * 3] = (snowRand() - 0.5) * FORTRESS_SNOW_BOX.w;
    positions[i * 3 + 1] = FORTRESS_SNOW_BOTTOM_Y + snowRand() * (FORTRESS_SNOW_TOP_Y - FORTRESS_SNOW_BOTTOM_Y);
    positions[i * 3 + 2] = (snowRand() - 0.5) * FORTRESS_SNOW_BOX.d;
    speeds[i] = 0.8 + snowRand() * 1.4;
    phases[i] = snowRand() * Math.PI * 2;
  }
  const snowGeo = trackDisposable(new R.BufferGeometry());
  snowGeo.setAttribute('position', new R.BufferAttribute(positions, 3));
  const snowMat = trackDisposable(new R.PointsMaterial({
    color: 0xffffff, size: 0.55, transparent: true, opacity: 0.9,
    sizeAttenuation: true, depthWrite: false,
  }));
  const snowPoints = new R.Points(snowGeo, snowMat);
  snowPoints.visible = isFortressSnowDay();
  snowPoints.frustumCulled = false;
  group.add(snowPoints);

  const snow = {
    points: snowPoints,
    update(dt, timeS) {
      const day = isFortressSnowDay();
      snowPoints.visible = day;
      if (!day || dt <= 0) return;
      const attr = snowGeo.getAttribute('position');
      const arr = attr.array;
      for (let i = 0; i < FORTRESS_SNOW_COUNT; i++) {
        arr[i * 3 + 1] -= speeds[i] * dt;
        arr[i * 3] += Math.sin(timeS * 0.7 + phases[i]) * 0.3 * dt;
        if (arr[i * 3 + 1] < FORTRESS_SNOW_BOTTOM_Y) {
          arr[i * 3 + 1] = FORTRESS_SNOW_TOP_Y;
        }
      }
      attr.needsUpdate = true;
    },
  };

  scene.add(group);

  return {
    group,
    snow,
    dispose() {
      for (const video of videos) {
        try { video.pause(); } catch { /* already gone */ }
        video.removeAttribute('src');
        video.load();
      }
      scene.remove(group);
      group.traverse((obj) => {
        if (obj.geometry && !disposables.includes(obj.geometry)) disposables.push(obj.geometry);
      });
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
  };
}
