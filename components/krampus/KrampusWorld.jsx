// components/krampus/KrampusWorld.jsx — the Krampus world's frozen
// canyon world, built in CGI. Procedural three.js + canvas textures,
// in the Krampus dark-Christmas idiom: night sky + aurora, dark blue
// rock canyon arms, stone shelves, warm glowing snow globes, blizzard
// floor, falling snow. No imported models, no video (the floor pads
// wear their portal-menu videos where one exists — Middle-earth — and
// a procedural CGI face where one does not, yet).
//
// Merlin's sketch (Dec 1 ~23:24): a W of three canyon arms fanning
// north from the central plaza (friends NE, third hall N, foes NW —
// swapped Dec 2 ~00:50: friends on the RIGHT as you walk in, foes
// on the LEFT), three floor pads in a triangle below the W,
// "Endless" up the outer arms. The pads are FLOOR pads you walk
// onto (Dec 1 ~23:21).
//
// Ice archways over the two canyon entrances (Dec 2 ~00:50): ornate
// ice, glowing ice-blue titles — HALL OF FRIENDS (right), HALL OF
// FOES (left). The archways are ice standing proud of the dark blue
// rock faces — pale glowing ice against the dark rock, not a
// different wall: the rock stays dark blue, the ice is the lit
// dressing at the mouth. The foes side runs darker and more ominous
// (cold blue flame + shadowy horned figures deep inside); the
// friends side runs warmer (warm lights, warm globe glow).
//
// Light, kept light on a phone (Merlin, Dec 1 ~23:24): the globes do
// NOT each carry a real light. Each globe glows cheaply — an unlit
// photo disc, an additive glow sprite from one shared texture, a faint
// emissive on the glass. The real lights are 6 point lights total:
// 1 warm light riding the walker + 2 per addable arm + 1 in the third
// arm, plus a cold hemisphere and a cold moonlight directional. The
// foes arm's far light is cold blue (its near light stays warm, so
// the entrance globes still read warm); the cold blue flame deep
// inside is a sprite, not a light — the count stays 6.
//
// buildKrampusWorld(THREE, scene, opts) adds the world and returns:
//   { dispose, update, setPhotoTexture, setBackdropTexture,
//     setVideoTexture, colliders, counts, globeTargets }
// opts: { friends: [{name, file}], userGlobes: [{name, photoUrl, hall, slot, userId}],
//         padVideoTextures: { 'middle-earth': THREE.Texture | null },
//         floorVideoTexture: THREE.Texture | null (the real blizzard
//         video — when present it replaces the procedural streak face
//         and carries the floor's motion; see the ground build) }
// update(dt, t, walkerPos) steps the snow, aurora, blizzard floor,
// weather events and lights; it returns { weather } for the HUD hint.
// setPhotoTexture(key, texture) assigns a lazily loaded photo to a
// globe disc — key is `friends:<file>` or `user:<photoUrl>`.

import {
  FLOOR_PADS,
  FLOOR_PAD_R,
  PLAZA_R,
} from '@/lib/krampus/floor-pads';
import {
  GLOBE_R,
  BASE_H,
  SHELF_THICK,
  SHELF_DEPTH,
  SHELF_RUNS,
  HALL_MARGIN,
  globeTier,
  plaqueLabel,
  CANYON_HALF_WIDTH,
  CANYON_WALL_H,
  HALLS,
  armEntriesFor,
  ARCHWAY_TITLES,
  globePositions,
  shelfSpans,
  armLength,
  hallWallColliders,
} from '@/lib/krampus/halls';
import { isValidGlobeBg } from '@/lib/krampus/custom';

// Deterministic pseudo-random so the world sits the same every visit.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- canvas textures (all procedural — no video, no imports) -----------

function makeNightSkyTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#02040a');
  g.addColorStop(0.55, '#0a1226');
  g.addColorStop(0.8, '#1a2b52');
  g.addColorStop(1, '#24365e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const rand = mulberry32(777);
  for (let i = 0; i < 520; i++) {
    const y = rand() * rand() * 340;
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.65})`;
    const s = rand() < 0.1 ? 2 : 1;
    ctx.fillRect(rand() * 1024, y, s, s);
  }
  return new THREE.CanvasTexture(canvas);
}

// Aurora curtain gradient (Earth2World's shape): violet at the top,
// green at the bottom, fading out at both ends.
function makeAuroraTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(150,120,255,0)');
  g.addColorStop(0.3, 'rgba(150,120,255,0.20)');
  g.addColorStop(0.62, 'rgba(90,240,200,0.30)');
  g.addColorStop(0.85, 'rgba(110,255,180,0.60)');
  g.addColorStop(1, 'rgba(110,255,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 256);
  return new THREE.CanvasTexture(canvas);
}

// The blizzard floor: snow streaks blowing forward (along -z, into
// the arms). Vertical streaks on the canvas elongate along world Z;
// the page scrolls the texture offset so the snow always blows
// forward, never sideways, never down. The real blizzard video
// (Dec 2, public/videos/krampus-blizzard-floor.mp4) replaces this
// face when wired in through opts.floorVideoTexture; this canvas
// face is the fallback when no video is wired in.
function makeBlizzardTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b2740';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(20261201);
  for (let i = 0; i < 260; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 30 + rand() * 90;
    const w = 1 + rand() * 2;
    ctx.strokeStyle = `rgba(235,242,255,${0.12 + rand() * 0.4})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 6, y + len);
    ctx.stroke();
  }
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.1 + rand() * 0.35})`;
    ctx.fillRect(rand() * 512, rand() * 512, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  return tex;
}

// Dark blue rock for the canyon faces: dark blue base, darker strata
// bands, cracks, speckles, snow dust along the top edge. Dark blue,
// not grey, not brown (Merlin, Dec 1 ~23:25).
function makeRockTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1c2c4e');
  g.addColorStop(0.6, '#16233f');
  g.addColorStop(1, '#0e1830');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(5150);
  // Strata bands.
  for (let i = 0; i < 14; i++) {
    const y = rand() * 512;
    ctx.fillStyle = `rgba(6,10,24,${0.25 + rand() * 0.3})`;
    ctx.fillRect(0, y, 512, 4 + rand() * 14);
  }
  // Cracks.
  ctx.strokeStyle = 'rgba(5,8,20,0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 30; i++) {
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 90;
      y += rand() * 60;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Speckle.
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(120,150,210,${0.05 + rand() * 0.16})`;
    ctx.fillRect(rand() * 512, rand() * 512, 1.6, 1.6);
  }
  // Snow dust along the top edge.
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(230,240,255,${0.25 + rand() * 0.45})`;
    ctx.fillRect(rand() * 512, rand() * 22, 2 + rand() * 5, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

// Warm radial glow shared by every globe's glow sprite.
function makeGlowTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,196,90,0.85)');
  g.addColorStop(0.4, 'rgba(255,170,60,0.28)');
  g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

// A name on a globe's base PLAQUE: big, high-contrast, front-centre,
// same position and size on every globe (YouTube research, Dec 1 —
// the Guam sea-turtle globe's raised-letter base is the model).
// One plaque per globe, facing the walkway — not wrapped around the
// base, so the name is always where the walker looks.
function makePlaqueTexture(THREE, name) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#241a10';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 62px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plaqueLabel(name), 256, 66);
  return new THREE.CanvasTexture(canvas);
}

// A floating text sprite (pad labels, arm signs).
function makeLabelSprite(THREE, text, scale, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color || '#ffd97a';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 12;
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false,
  }));
  spr.scale.set(scale, scale / 4, 1);
  return spr;
}

// The ice archway's title band (Merlin, Dec 2 ~00:50): ornate ice
// arch, the hall title in glowing ice-blue lettering, snowflakes,
// icicles along the bottom edge. Transparent background — the band
// is a frame across the top of the canyon mouth, not a wall: the
// walker passes under it, the dark blue rock shows through around
// the ice. One texture per hall title.
function makeArchwayTexture(THREE, title) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(title === 'HALL OF FRIENDS' ? 31 : 37);
  // Ice arch: a thick glowing arc across the top.
  ctx.strokeStyle = 'rgba(190,230,255,0.95)';
  ctx.lineWidth = 24;
  ctx.shadowColor = '#7fd8ff';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.moveTo(30, 250);
  ctx.quadraticCurveTo(60, 30, 512, 26);
  ctx.quadraticCurveTo(964, 30, 994, 250);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, 250);
  ctx.quadraticCurveTo(60, 30, 512, 26);
  ctx.quadraticCurveTo(964, 30, 994, 250);
  ctx.stroke();
  // Keystone snowflake at the top centre.
  drawSnowflake(ctx, 512, 30, 26, 'rgba(220,244,255,0.95)');
  // Title: glowing ice-blue, centred in the band.
  ctx.font = 'bold 92px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = '6px'; } catch { /* older canvas: no letter-spacing */ }
  ctx.shadowColor = '#7fd8ff';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#dff6ff';
  ctx.fillText(title, 512, 148);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(10,42,74,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeText(title, 512, 148);
  // Snowflakes at the corners.
  drawSnowflake(ctx, 78, 78, 22, 'rgba(191,232,255,0.9)');
  drawSnowflake(ctx, 946, 78, 22, 'rgba(191,232,255,0.9)');
  drawSnowflake(ctx, 150, 190, 14, 'rgba(191,232,255,0.6)');
  drawSnowflake(ctx, 874, 190, 14, 'rgba(191,232,255,0.6)');
  // Icicles hanging from the bottom edge.
  for (let i = 0; i < 14; i++) {
    const x = 60 + i * 68 + rand() * 20;
    const len = 18 + rand() * 30;
    const w = 10 + rand() * 8;
    const g = ctx.createLinearGradient(0, 256 - len, 0, 256);
    g.addColorStop(0, 'rgba(190,230,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, 256 - len);
    ctx.lineTo(x + w / 2, 256 - len);
    ctx.lineTo(x, 256);
    ctx.closePath();
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

// A six-spoke snowflake asterisk.
function drawSnowflake(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.6);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.3, -r * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

// Carved-ice pillar face: pale ice gradient, snowflake motifs,
// vertical carved lines. The pillars stand proud of the dark blue
// rock at the canyon mouth — ice against rock, lit by its own glow.
function makeIcePillarTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#d8f2ff');
  g.addColorStop(0.5, '#8fc8e8');
  g.addColorStop(1, '#3a7aa8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  const rand = mulberry32(5151);
  // Vertical carved lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = 20 + rand() * 216;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rand() - 0.5) * 24, 512);
    ctx.stroke();
  }
  // Snowflake motifs down the pillar.
  for (let i = 0; i < 5; i++) {
    drawSnowflake(ctx, 40 + rand() * 176, 50 + i * 95 + rand() * 20, 20 + rand() * 10, 'rgba(240,250,255,0.85)');
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Fiery CGI face for the Hell pad (no hell portal-menu video yet).
function makeFireTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, '#ffe9a0');
  g.addColorStop(0.35, '#ff7a1f');
  g.addColorStop(0.7, '#c81e00');
  g.addColorStop(1, '#2a0500');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(666);
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2;
    const r = 20 + rand() * 100;
    ctx.fillStyle = `rgba(255,${140 + Math.floor(rand() * 90)},20,${0.25 + rand() * 0.5})`;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3 + rand() * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

// Ice-crystal CGI face for the Fortress pad (no fortress video yet).
function makeIceTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, '#eafcff');
  g.addColorStop(0.5, '#7fd8ff');
  g.addColorStop(1, '#0a2a4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(2026);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) {
    const x = 20 + rand() * 216;
    const y = 20 + rand() * 216;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 90, y + (rand() - 0.5) * 90);
    ctx.stroke();
  }
  return new THREE.CanvasTexture(canvas);
}

export function buildKrampusWorld(THREE, scene, opts) {
  const friends = (opts && Array.isArray(opts.friends)) ? opts.friends : [];
  const userGlobes = (opts && Array.isArray(opts.userGlobes)) ? opts.userGlobes : [];
  const padVideos = (opts && opts.padVideoTextures) || {};
  const added = [];
  const track = (obj) => {
    scene.add(obj);
    added.push(obj);
    return obj;
  };
  const disposables = [];
  const trackTex = (tex) => {
    disposables.push(tex);
    return tex;
  };

  scene.background = new THREE.Color(0x050914);
  scene.fog = new THREE.Fog(0x0a1226, 60, 300);

  // Light: cold moonlight from above, cold blue fill. The warmth comes
  // from the globes and the walker light (see below).
  const hemi = new THREE.HemisphereLight(0x8fb4ff, 0x1a1210, 0.35);
  track(hemi);
  const moon = new THREE.DirectionalLight(0xbfd4ff, 0.5);
  moon.position.set(60, 100, -40);
  track(moon);

  // The walker emits warm light as they move (Merlin, Dec 1 ~23:24).
  const walkerLight = new THREE.PointLight(0xffd9a0, 1.2, 18, 2);
  walkerLight.position.set(0, 2.4, 18);
  track(walkerLight);

  // --- sky: night dome + aurora ribbons (Earth2World's shape) --------
  const skyTex = trackTex(makeNightSkyTexture(THREE));
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(380, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  track(sky);

  const auroraTex = trackTex(makeAuroraTexture(THREE));
  const auroraRibbons = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(600, 70 + i * 20, 96, 1);
    const mat = new THREE.MeshBasicMaterial({
      map: auroraTex, transparent: true, opacity: 0.5 - i * 0.1,
      blending: THREE.AdditiveBlending, depthWrite: false,
      side: THREE.DoubleSide, fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 130 + i * 20, -180 - i * 40);
    mesh.frustumCulled = false;
    track(mesh);
    auroraRibbons.push({ mesh, base: geo.attributes.position.array.slice() });
  }

  // --- ground: the blizzard floor --------------------------------------
  // A real blizzard video (Dec 2 ~02:40, public/videos/
  // krampus-blizzard-floor.mp4) replaces the procedural streak face
  // when one is wired in through opts.floorVideoTexture: the video
  // carries the motion (streaks blowing forward, toward -z, inside
  // the frame), so the world does NOT scroll the texture offset
  // while the video is active — the offset scroll in update() is
  // the procedural face's motion only. Without the video the
  // procedural canvas face + offset scroll stand as before.
  const floorVideoTex = (opts && opts.floorVideoTexture) || null;
  if (floorVideoTex) {
    floorVideoTex.wrapS = THREE.RepeatWrapping;
    floorVideoTex.wrapT = THREE.RepeatWrapping;
    floorVideoTex.repeat.set(28, 28);
    trackTex(floorVideoTex);
  }
  const blizzardTex = trackTex(makeBlizzardTexture(THREE));
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(220, 64),
    new THREE.MeshStandardMaterial({ map: floorVideoTex || blizzardTex, color: 0xbfcbe0, roughness: 0.85, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  track(ground);

  // --- plaza + floor pads ----------------------------------------------
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(PLAZA_R, 48),
    new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.9, metalness: 0.05 }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.02;
  track(plaza);
  const plazaRim = new THREE.Mesh(
    new THREE.TorusGeometry(PLAZA_R, 0.14, 10, 72),
    new THREE.MeshBasicMaterial({ color: 0xc8102e, transparent: true, opacity: 0.7 }),
  );
  plazaRim.rotation.x = Math.PI / 2;
  plazaRim.position.y = 0.06;
  track(plazaRim);

  const fireTex = trackTex(makeFireTexture(THREE));
  const iceTex = trackTex(makeIceTexture(THREE));
  for (const pad of FLOOR_PADS) {
    const videoTex = padVideos[pad.key] || null;
    const faceMat = videoTex
      ? new THREE.MeshBasicMaterial({ map: videoTex })
      : new THREE.MeshBasicMaterial({ map: pad.style === 'fiery' ? fireTex : iceTex });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_PAD_R, 40), faceMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(pad.x, 0.04, pad.z);
    track(disc);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(FLOOR_PAD_R, 0.12, 10, 48),
      new THREE.MeshBasicMaterial({ color: pad.rim, transparent: true, opacity: 0.9 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(pad.x, 0.08, pad.z);
    track(rim);
    // A faint beam above the pad so it reads from across the plaza.
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(FLOOR_PAD_R * 0.9, FLOOR_PAD_R * 0.9, 8, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: pad.glow, transparent: true, opacity: 0.07,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    beam.position.set(pad.x, 4, pad.z);
    track(beam);
    const label = makeLabelSprite(THREE, pad.name.toUpperCase(), 5, '#ffd97a');
    label.position.set(pad.x, 3.4, pad.z);
    track(label);
  }

  // --- canyon arms: rock walls, stone shelves, horns, signs ------------
  const rockTex = trackTex(makeRockTexture(THREE));
  const wallMat = new THREE.MeshStandardMaterial({
    map: rockTex, color: 0x9fb4d8, roughness: 0.95, metalness: 0,
  });
  const shelfMat = new THREE.MeshStandardMaterial({
    color: 0x3a3f4a, roughness: 0.9, metalness: 0.05,
  });
  const shelfEdgeMat = new THREE.MeshBasicMaterial({
    color: 0xffc861, transparent: true, opacity: 0.55,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0x5a0e0e, roughness: 0.6, metalness: 0.2,
  });

  const colliders = [];
  const counts = { friends: friends.length, userGlobes: userGlobes.length, emptyFoes: 0, emptyFriends: 0 };

  // Globe entries per arm (Dec 2 ~01:26 — infinite halls):
  // populated globes first (nearest the plaza), then the empty
  // ones after them. Friends arm = the table + user globes that
  // chose friends, then the empty slots waiting at its far end;
  // foes arm = user globes that chose haters ('haters' is the
  // stored hall value, the display name is Foes), then its empty
  // slots. The third arm is held, nothing. A claimed slot leaves
  // the empty set and a fresh empty appears at the far end, so
  // each arm always offers 24 claimable spots.
  const armEntries = {
    friends: armEntriesFor('friends', friends, userGlobes),
    haters: armEntriesFor('haters', friends, userGlobes),
    third: [],
  };
  counts.emptyFriends = armEntries.friends.filter((e) => e.empty).length;
  counts.emptyFoes = armEntries.haters.filter((e) => e.empty).length;

  // Shared globe parts.
  const glassGeo = new THREE.SphereGeometry(GLOBE_R, 20, 14);
  // Not mirror glass (YouTube research, Dec 1 — glass that reflects
  // the camera reads as noise): low shine, low opacity, faint emissive.
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0xcfe8ff, transparent: true, opacity: 0.18,
    shininess: 40, specular: 0x888888, emissive: 0x223344, emissiveIntensity: 0.25,
  });
  const baseGeo = new THREE.CylinderGeometry(0.42, 0.48, BASE_H, 20);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x241a10, roughness: 0.8 });
  const plaqueGeo = new THREE.PlaneGeometry(0.55, 0.15);
  const photoGeo = new THREE.CircleGeometry(0.42, 20);
  // The custom backdrop is a bigger disc behind the photo (0.5 m
  // across, inside the 0.55 m glass); the video disc is the same
  // size as the photo, in front of it.
  const backdropGeo = new THREE.CircleGeometry(0.5, 20);
  const placeholderMat = new THREE.MeshBasicMaterial({ color: 0x2a2118 });
  const glowTex = trackTex(makeGlowTexture(THREE));
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex, transparent: true, opacity: 0.3, depthWrite: false,
  });

  // The photo disc for one globe (filled in later by setPhotoTexture).
  const photoDiscs = new Map();
  // The custom backdrop disc for one globe (filled in later by
  // setBackdropTexture when the backdrop is an image).
  const backdropDiscs = new Map();
  // The video disc for one globe (filled in later by
  // setVideoTexture, once the video has data).
  const videoDiscs = new Map();
  // Pick targets for tap-to-enter (Dec 2: tap a globe to go inside
  // it). One sphere per globe, in world metres — the page raycasts a
  // tap against these with pickGlobe() from lib/krampus/halls.js.
  const globeTargets = [];
  function buildGlobe(entry, pos, index, hallKey) {
    // Size tiers (YouTube research, Dec 1): hero globes at the aisle
    // ends (first of each run), small globes on the high shelf.
    const tier = globeTier(index);
    const group = new THREE.Group();
    group.position.set(pos.x, pos.y, pos.z);
    group.scale.setScalar(tier.scale);
    // The group scale lifts the globe centre and radius with it.
    globeTargets.push({
      key: entry.key,
      name: entry.name || '',
      hall: hallKey,
      cx: pos.x,
      cy: pos.y + (BASE_H + GLOBE_R) * tier.scale,
      cz: pos.z,
      r: GLOBE_R * tier.scale,
      faceX: pos.faceX,
      faceZ: pos.faceZ,
      empty: !!entry.empty,
      slot: entry.slot || null,
      // The globe's customization (note, backdrop, video, song)
      // and its owner, for the parchment / song / customizer.
      custom: entry.custom || null,
      userId: entry.userId || null,
      photoUrl: entry.photoUrl || null,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = BASE_H / 2;
    group.add(base);
    if (entry.name) {
      // Front-centre name plaque, facing the walkway — same position
      // and size on every globe.
      const plaque = new THREE.Mesh(
        plaqueGeo,
        new THREE.MeshBasicMaterial({ map: trackTex(makePlaqueTexture(THREE, entry.name)) }),
      );
      plaque.position.set(pos.faceX * 0.46, BASE_H / 2, pos.faceZ * 0.46);
      plaque.rotation.y = Math.atan2(pos.faceX, pos.faceZ);
      group.add(plaque);
    }
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.y = BASE_H + GLOBE_R;
    group.add(glass);
    if (!entry.empty) {
      const discMat = placeholderMat;
      const disc = new THREE.Mesh(photoGeo, discMat);
      disc.position.y = BASE_H + GLOBE_R;
      // Face the arm centreline (the walker).
      disc.rotation.y = Math.atan2(pos.faceX, pos.faceZ);
      group.add(disc);
      photoDiscs.set(entry.key, disc);
      // The globe's custom backdrop (Greeting Globes folded in,
      // Dec 2 ~02:00): a bigger disc behind the photo, in the
      // owner's colour or image. The photo sits in front of it.
      // The offset is along the face normal (pos.faceX/Z are unit
      // length), so the backdrop sits behind the photo from every
      // wall. An image backdrop keeps the placeholder until the
      // page fills it with setBackdropTexture.
      const bg = entry.custom || null;
      if (bg && (isValidGlobeBg(bg.globeBg) || bg.globeBgImageUrl)) {
        const bgMat = isValidGlobeBg(bg.globeBg)
          ? new THREE.MeshBasicMaterial({ color: bg.globeBg })
          : placeholderMat;
        const backdrop = new THREE.Mesh(backdropGeo, bgMat);
        backdrop.position.set(pos.faceX * -0.006, BASE_H + GLOBE_R, pos.faceZ * -0.006);
        backdrop.rotation.y = Math.atan2(pos.faceX, pos.faceZ);
        group.add(backdrop);
        backdropDiscs.set(entry.key, backdrop);
      }
      // The globe's video (1 per globe): a disc in front of the
      // photo, hidden until the video has data — the page calls
      // setVideoTexture from the video element's loadeddata, so a
      // globe whose video never loads keeps showing its photo.
      const videoDisc = new THREE.Mesh(photoGeo, placeholderMat);
      videoDisc.position.set(pos.faceX * 0.006, BASE_H + GLOBE_R, pos.faceZ * 0.006);
      videoDisc.rotation.y = Math.atan2(pos.faceX, pos.faceZ);
      videoDisc.visible = false;
      group.add(videoDisc);
      videoDiscs.set(entry.key, videoDisc);
    }
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(2.4, 2.4, 1);
    glow.position.y = BASE_H + GLOBE_R;
    group.add(glow);
    track(group);
    return group;
  }

  // Inner snow: one merged Points cloud per arm, 6 flakes per globe.
  function buildInnerSnow(armKey, positions) {
    if (!positions.length) return null;
    const flakes = positions.length * 6;
    const arr = new Float32Array(flakes * 3);
    const homes = [];
    const rand = mulberry32(armKey === 'friends' ? 11 : 22);
    let k = 0;
    for (const p of positions) {
      const cy = p.y + BASE_H + GLOBE_R;
      for (let f = 0; f < 6; f++) {
        const a = rand() * Math.PI * 2;
        const r = rand() * 0.38;
        arr[k * 3] = p.x + Math.cos(a) * r;
        arr[k * 3 + 1] = cy + (rand() - 0.5) * 0.7;
        arr[k * 3 + 2] = p.z + Math.sin(a) * r;
        homes.push({ x: p.x, z: p.z, cy });
        k++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xffffff, size: 0.05, transparent: true, opacity: 0.85,
    }));
    points.frustumCulled = false;
    track(points);
    return { points, homes, speeds: homes.map(() => 0.12 + rand() * 0.15) };
  }

  // Ice archway over a named canyon entrance (Dec 2 ~00:50): two
  // carved ice pillars flanking the mouth, a title band across the
  // top with the hall name in glowing ice-blue lettering, icicles
  // hanging below the band. The band sits at y 4.6–7.2 — above head
  // height, so the walker passes under it; the pillars flank the
  // mouth at ±4.6 m, leaving an ~8.3 m clear opening. The ice is
  // the lit dressing at the mouth; the dark blue rock walls run on
  // behind it.
  const pillarTex = trackTex(makeIcePillarTexture(THREE));
  const icePillarMat = new THREE.MeshStandardMaterial({
    map: pillarTex, roughness: 0.25, metalness: 0,
    emissive: 0x1a4a66, emissiveIntensity: 0.35,
  });
  const icicleMat = new THREE.MeshStandardMaterial({
    color: 0xbfe6f5, roughness: 0.2, metalness: 0,
    emissive: 0x1a4a66, emissiveIntensity: 0.3,
  });
  function buildIceArchway(hall, angle) {
    const title = ARCHWAY_TITLES[hall.key];
    if (!title) return;
    const faceAngle = Math.atan2(-hall.dirX, -hall.dirZ);
    const mx = hall.originX + hall.dirX * 0.5;
    const mz = hall.originZ + hall.dirZ * 0.5;
    // Title band across the top of the mouth, facing the plaza.
    const band = new THREE.Mesh(
      new THREE.PlaneGeometry(10.4, 2.6),
      new THREE.MeshBasicMaterial({
        map: trackTex(makeArchwayTexture(THREE, title)),
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
      }),
    );
    band.position.set(mx, 5.9, mz);
    band.rotation.y = faceAngle;
    track(band);
    // Carved ice pillars flanking the mouth.
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.5, 0.9), icePillarMat);
      pillar.rotation.y = angle;
      pillar.position.set(
        mx + hall.acrossX * side * 4.6,
        2.75,
        mz + hall.acrossZ * side * 4.6,
      );
      track(pillar);
    }
    // Icicles hanging below the band.
    const rand = mulberry32(hall.key === 'friends' ? 31 : 37);
    for (let i = 0; i < 6; i++) {
      const t = -4.2 + i * 1.68;
      const len = 0.5 + rand() * 0.7;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.11, len, 6), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(
        mx + hall.acrossX * t,
        4.6 - len / 2,
        mz + hall.acrossZ * t,
      );
      track(icicle);
    }
  }

  const innerSnows = [];
  for (const hallKey of ['friends', 'haters', 'third']) {
    const hall = HALLS[hallKey];
    const entries = armEntries[hallKey];
    const length = armLength(hallKey, entries.length);
    const angle = Math.atan2(hall.dirX, hall.dirZ);
    const midAlong = length / 2;
    // Rock walls, both sides (length along Z after the yaw).
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(1, CANYON_WALL_H, length),
        wallMat,
      );
      wall.rotation.y = angle;
      wall.position.set(
        hall.originX + hall.dirX * midAlong + hall.acrossX * side * CANYON_HALF_WIDTH,
        CANYON_WALL_H / 2,
        hall.originZ + hall.dirZ * midAlong + hall.acrossZ * side * CANYON_HALF_WIDTH,
      );
      track(wall);
    }
    // End wall on the held third arm only (the endless arms stay open).
    if (!hall.endless) {
      const end = new THREE.Mesh(
        new THREE.BoxGeometry(CANYON_HALF_WIDTH * 2, CANYON_WALL_H, 1),
        wallMat,
      );
      end.rotation.y = angle;
      end.position.set(
        hall.originX + hall.dirX * length,
        CANYON_WALL_H / 2,
        hall.originZ + hall.dirZ * length,
      );
      track(end);
    }
    // Entrance dressing (Dec 2 ~00:50): the two named arms wear the
    // ornate ice archway with its glowing title — the floating gold
    // sign the entrances wore before is gone, the archway title
    // carries the name now. The held third arm keeps the horn motif
    // (its purpose is unnamed: no archway, no title).
    if (hallKey === 'third') {
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 20, Math.PI * 0.7), hornMat);
        horn.position.set(
          hall.originX + hall.acrossX * side * 3.2,
          5.4,
          hall.originZ + hall.acrossZ * side * 3.2,
        );
        horn.rotation.set(0, angle, side * 0.5);
        track(horn);
      }
    } else {
      buildIceArchway(hall, angle);
    }
    // Stone shelves + globes.
    const positions = globePositions(hallKey, entries.length);
    // Face direction per globe: toward the arm centreline (the shelf
    // run's side tells which wall the globe sits against).
    for (let i = 0; i < positions.length; i++) {
      const p = positions[i];
      const side = SHELF_RUNS[p.run].side;
      p.faceX = -hall.acrossX * side;
      p.faceZ = -hall.acrossZ * side;
    }
    const spans = shelfSpans(hallKey, entries.length);
    for (const s of spans) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(SHELF_DEPTH, SHELF_THICK, s.length),
        shelfMat,
      );
      shelf.rotation.y = s.angle;
      shelf.position.set(s.x, s.y, s.z);
      track(shelf);
      // Lit shelf edge — a warm glow line along the front edge of
      // each row (YouTube research, Dec 1: lit plinth / glowing
      // shelf edge under each row).
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.04, s.length),
        shelfEdgeMat,
      );
      edge.rotation.y = s.angle;
      edge.position.set(
        s.x + hall.acrossX * (-s.side) * (SHELF_DEPTH / 2 - 0.03),
        s.y + SHELF_THICK / 2 - 0.02,
        s.z + hall.acrossZ * (-s.side) * (SHELF_DEPTH / 2 - 0.03),
      );
      track(edge);
    }
    for (let i = 0; i < entries.length; i++) {
      buildGlobe(entries[i], positions[i], i, hallKey);
    }
    const snow = buildInnerSnow(hallKey, positions);
    if (snow) innerSnows.push(snow);
    // Arm lights: 2 per addable arm, 1 in the held arm — warm, low.
    // The foes arm's far light is cold blue (Dec 2 ~00:50): the
    // near light stays warm, so the entrance globes still read warm
    // and the arm runs darker and more ominous as you go deeper.
    const lightCount = hallKey === 'third' ? 1 : 2;
    for (let li = 0; li < lightCount; li++) {
      const frac = (li + 1) / (lightCount + 1);
      const along = Math.max(HALL_MARGIN + 2, length * frac);
      const farFoes = hallKey === 'haters' && li === lightCount - 1;
      const light = new THREE.PointLight(farFoes ? 0x66c8ff : 0xffb84d, farFoes ? 1.0 : 0.9, 25, 2);
      light.position.set(
        hall.originX + hall.dirX * along,
        4,
        hall.originZ + hall.dirZ * along,
      );
      track(light);
    }
    // Foes mood, deep inside (Dec 2 ~00:50): a cold blue flame and
    // three shadowy horned figures standing in it, past the last
    // globes. The flame is a sprite and the figures are unlit black
    // — no new real lights, the count stays 6.
    if (hallKey === 'haters') {
      const flame = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0x66c8ff, transparent: true, opacity: 0.55, depthWrite: false,
      }));
      flame.scale.set(6, 6, 1);
      flame.position.set(
        hall.originX + hall.dirX * length * 0.88,
        2.4,
        hall.originZ + hall.dirZ * length * 0.88,
      );
      track(flame);
      const figureMat = new THREE.MeshBasicMaterial({ color: 0x04060a });
      for (const across of [-2.5, 0, 2.5]) {
        const fig = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.7, 8), figureMat);
        body.position.y = 0.85;
        fig.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), figureMat);
        head.position.y = 1.9;
        fig.add(head);
        for (const s of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 6), figureMat);
          horn.position.set(s * 0.2, 2.15, 0);
          horn.rotation.z = -s * 0.5;
          fig.add(horn);
        }
        fig.position.set(
          hall.originX + hall.dirX * length * 0.78 + hall.acrossX * across,
          0,
          hall.originZ + hall.dirZ * length * 0.78 + hall.acrossZ * across,
        );
        fig.rotation.y = angle;
        track(fig);
        colliders.push({ x: fig.position.x, z: fig.position.z, r: 0.5 });
      }
    }
  }

  // --- pines around the edge --------------------------------------------
  {
    const rand = mulberry32(31337);
    const pineGeo = new THREE.ConeGeometry(3.2, 13, 7);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x0a1f14, roughness: 1, flatShading: true });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + rand() * 0.25;
      const d = 120 + rand() * 80;
      const pine = new THREE.Mesh(pineGeo, pineMat);
      pine.position.set(Math.cos(a) * d, 6.5, Math.sin(a) * d);
      pine.rotation.y = rand() * Math.PI;
      track(pine);
      colliders.push({ x: pine.position.x, z: pine.position.z, r: 3.2 });
    }
  }

  // --- falling snow (follows the walker) ---------------------------------
  const SNOW_COUNT = 800;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowRand = mulberry32(4242);
  const snowSpeed = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPos[i * 3] = (snowRand() - 0.5) * 200;
    snowPos[i * 3 + 1] = snowRand() * 50;
    snowPos[i * 3 + 2] = (snowRand() - 0.5) * 200;
    snowSpeed[i] = 2 + snowRand() * 2;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.14, transparent: true, opacity: 0.85,
  }));
  snow.frustumCulled = false;
  track(snow);

  // --- weather: blizzard events + the occasional snow tornado -----------
  // Blizzard: a wall of blowing snow sweeping along -z, ~25 s, every
  // ~90–150 s. Tornado: a spiraling cone of snow on the plain, ~20 s,
  // every fourth event. Both are bounded Points clouds, reused.
  const BLIZZARD_COUNT = 1500;
  const blizzardGeo = new THREE.BufferGeometry();
  const blizzardPos = new Float32Array(BLIZZARD_COUNT * 3);
  const blizzardRand = mulberry32(90210);
  for (let i = 0; i < BLIZZARD_COUNT; i++) {
    blizzardPos[i * 3] = (blizzardRand() - 0.5) * 120;
    blizzardPos[i * 3 + 1] = blizzardRand() * 30;
    blizzardPos[i * 3 + 2] = (blizzardRand() - 0.5) * 120;
  }
  blizzardGeo.setAttribute('position', new THREE.BufferAttribute(blizzardPos, 3));
  const blizzard = new THREE.Points(blizzardGeo, new THREE.PointsMaterial({
    color: 0xeaf2ff, size: 0.22, transparent: true, opacity: 0.9,
  }));
  blizzard.frustumCulled = false;
  blizzard.visible = false;
  track(blizzard);

  const TORNADO_COUNT = 600;
  const tornadoGeo = new THREE.BufferGeometry();
  const tornadoPos = new Float32Array(TORNADO_COUNT * 3);
  const tornadoRand = mulberry32(777777);
  for (let i = 0; i < TORNADO_COUNT; i++) {
    const h = tornadoRand() * 22;
    const a = tornadoRand() * Math.PI * 2;
    const r = 1 + (h / 22) * 6;
    tornadoPos[i * 3] = Math.cos(a) * r;
    tornadoPos[i * 3 + 1] = h;
    tornadoPos[i * 3 + 2] = Math.sin(a) * r;
  }
  tornadoGeo.setAttribute('position', new THREE.BufferAttribute(tornadoPos, 3));
  const tornado = new THREE.Points(tornadoGeo, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.2, transparent: true, opacity: 0.85,
  }));
  tornado.frustumCulled = false;
  tornado.visible = false;
  track(tornado);
  const tornadoCentre = { x: 40, z: 40, angle: 0 };

  const weatherRand = mulberry32(20261201);
  const weather = { state: 'calm', timer: 90 + weatherRand() * 30, events: 0 };

  // Wall colliders for the page (it passes only the near ones per frame).
  for (const hallKey of ['friends', 'haters', 'third']) {
    colliders.push(...hallWallColliders(hallKey, armEntries[hallKey].length));
  }

  return {
    counts,
    colliders,
    globeTargets,
    setPhotoTexture(key, texture) {
      const disc = photoDiscs.get(key);
      if (!disc) return false;
      disc.material = new THREE.MeshBasicMaterial({ map: texture });
      return true;
    },
    setBackdropTexture(key, texture) {
      const disc = backdropDiscs.get(key);
      if (!disc) return false;
      disc.material = new THREE.MeshBasicMaterial({ map: texture });
      return true;
    },
    setVideoTexture(key, videoEl) {
      const disc = videoDiscs.get(key);
      if (!disc || !videoEl) return false;
      disc.material = new THREE.MeshBasicMaterial({ map: new THREE.VideoTexture(videoEl) });
      disc.visible = true;
      return true;
    },
    update(dt, t, walkerPos) {
      const wx = walkerPos ? walkerPos.x : 0;
      const wz = walkerPos ? walkerPos.z : 0;
      // Walker light rides the walker.
      walkerLight.position.set(wx, 2.4, wz);
      // Blizzard floor scrolls forward constantly (-z, into the arms)
      // — the procedural face only. With the real blizzard video the
      // motion lives inside the video; the offset stays put.
      if (!floorVideoTex) {
        const scrollSpeed = weather.state === 'blizzard' ? 0.18 : 0.06;
        blizzardTex.offset.y -= dt * scrollSpeed;
      }
      // Falling snow follows the walker and falls.
      snow.position.set(wx, 0, wz);
      {
        const arr = snowGeo.attributes.position.array;
        for (let i = 0; i < SNOW_COUNT; i++) {
          arr[i * 3 + 1] -= snowSpeed[i] * dt;
          arr[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.4;
          if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 50;
        }
        snowGeo.attributes.position.needsUpdate = true;
      }
      // Inner globe snow drifts down inside each globe.
      for (const s of innerSnows) {
        const arr = s.points.geometry.attributes.position.array;
        for (let i = 0; i < s.homes.length; i++) {
          arr[i * 3 + 1] -= s.speeds[i] * dt;
          if (arr[i * 3 + 1] < s.homes[i].cy - 0.4) arr[i * 3 + 1] = s.homes[i].cy + 0.4;
        }
        s.points.geometry.attributes.position.needsUpdate = true;
      }
      // Aurora ribbons ripple.
      for (let ri = 0; ri < auroraRibbons.length; ri++) {
        const { mesh, base } = auroraRibbons[ri];
        const attr = mesh.geometry.attributes.position;
        const arr = attr.array;
        for (let vi = 0; vi < arr.length; vi += 3) {
          const bx = base[vi];
          arr[vi + 2] = Math.sin(bx * 0.011 + t * 0.7 + ri * 1.7) * 14 + Math.sin(bx * 0.023 - t * 0.43 + ri) * 7;
          arr[vi + 1] = base[vi + 1] + Math.sin(bx * 0.017 + t * 0.5 + ri * 2.1) * 6;
        }
        attr.needsUpdate = true;
        mesh.material.opacity = (0.5 - ri * 0.1) * (0.85 + 0.15 * Math.sin(t * 0.4 + ri));
      }
      // Weather state machine.
      weather.timer -= dt;
      if (weather.timer <= 0) {
        if (weather.state === 'calm') {
          weather.events += 1;
          weather.state = weather.events % 4 === 0 ? 'tornado' : 'blizzard';
          weather.timer = weather.state === 'tornado' ? 20 : 25;
          if (weather.state === 'tornado') {
            const a = weatherRand() * Math.PI * 2;
            tornadoCentre.x = Math.cos(a) * 45;
            tornadoCentre.z = Math.sin(a) * 45;
            tornadoCentre.angle = 0;
          }
        } else {
          weather.state = 'calm';
          weather.timer = 90 + weatherRand() * 60;
        }
      }
      const inBlizzard = weather.state === 'blizzard';
      const inTornado = weather.state === 'tornado';
      blizzard.visible = inBlizzard;
      tornado.visible = inTornado;
      if (inBlizzard) {
        blizzard.position.set(wx, 0, wz);
        const arr = blizzardGeo.attributes.position.array;
        for (let i = 0; i < BLIZZARD_COUNT; i++) {
          arr[i * 3 + 2] -= 18 * dt;
          arr[i * 3 + 1] -= 3 * dt;
          if (arr[i * 3 + 2] < -60) arr[i * 3 + 2] = 60;
          if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 30;
        }
        blizzardGeo.attributes.position.needsUpdate = true;
        scene.fog.near = 12;
        scene.fog.far = 90;
      } else if (inTornado) {
        tornadoCentre.angle += dt * 0.35;
        tornadoCentre.x += Math.cos(tornadoCentre.angle) * dt * 0.5;
        tornadoCentre.z += Math.sin(tornadoCentre.angle) * dt * 0.5;
        tornado.position.set(tornadoCentre.x, 0, tornadoCentre.z);
        tornado.rotation.y += dt * 1.4;
        scene.fog.near = 40;
        scene.fog.far = 200;
      } else {
        scene.fog.near = 60;
        scene.fog.far = 300;
      }
      return { weather: weather.state };
    },
    dispose() {
      for (const obj of added) {
        scene.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && m.map) m.map.dispose();
          if (m) m.dispose();
        }
      }
      for (const tex of disposables) tex.dispose();
      scene.fog = null;
      scene.background = null;
    },
  };
}
