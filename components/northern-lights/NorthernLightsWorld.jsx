// components/northern-lights/NorthernLightsWorld.jsx — the Northern
// Lights lookout (Merlin, Dec 1, 2026): a dark Arctic hilltop at
// night, built in procedural CGI, no models. A wooden
// lookout deck with two telescopes, snow ground, distant snow-capped
// mountains, a few pines — and the aurora overhead: six big curved
// ribbon planes with canvas gradient textures (green/teal/violet),
// gently swaying and breathing, north AND overhead AND east AND west.
// Stars, a pale moon, falling snow.
//
// Builder pattern (PlutoWorld): buildNorthernLightsWorld(THREE, scene)
// adds the world and returns { colliders, groundHeight, snow, update,
// telescopes, returnPortal, dispose }. The floor is flat; the deck
// top sits 6 cm above the snow (DECK_TOP_Y) so the deck and the ground
// never z-fight — the torn brown/white strips in Merlin's Dec 2 video
// were the deck top and the snow ground exactly coplanar at y=0.
// Colliders are the telescopes, deck rails and pines — the walker
// walks around them, never through them. Unbounded: the snowy plain
// runs on past the lookout (the no-barriers law).
//
// The telescopes are usable (Merlin, Dec 2): the builder exposes
// `telescopes` — each { x, z, eye, aim, meshes } — and the page
// raycasts taps against the meshes to enter the eyepiece view.
// The return portal (a green FORTRESS portal, the Fortress's own
// door language) stands on the snow north of the deck, in the first
// view from spawn; walking into it travels back to the Fortress.

import { mulberry32 } from '@/lib/fortress/pluto';
import {
  DECK_TOP_Y,
  DECK_HALF_W,
  DECK_Z_MIN,
  DECK_Z_MAX,
  northernLightsGroundHeight,
  TELESCOPE_TILT,
  TELESCOPE_POSITIONS,
  RETURN_PORTAL_POS,
  AURORA_RIBBON_SPECS,
} from '@/lib/fortress/northern-lights';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { NORTHERN_LIGHTS_WRAPS } from '@/lib/northern-lights/wraps';
import { NORTHERN_LIGHTS_VIDEO } from '@/lib/northern-lights/video';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Lookout layout seed — the mountains, pines and stars sit in the same places every visit. */
const LOOKOUT_SEED = 20261210;
/** Snowfall flakes over the lookout. */
const SNOW_COUNT = 350;
/** Stars in the night sky. */
const STAR_COUNT = 600;

// The pure lookout facts (deck height, ground height, telescope
// layout, aurora specs, return portal seat) live in
// lib/fortress/northern-lights.js and are re-exported here so the
// page and the tests have one import path.
export {
  DECK_TOP_Y,
  DECK_HALF_W,
  DECK_Z_MIN,
  DECK_Z_MAX,
  northernLightsGroundHeight,
  TELESCOPE_TILT,
  TELESCOPE_POSITIONS,
  RETURN_PORTAL_POS,
  AURORA_RIBBON_SPECS,
} from '@/lib/fortress/northern-lights';

export function buildNorthernLightsWorld(THREE, scene) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(LOOKOUT_SEED);
  const track = (obj) => { group.add(obj); return obj; };
  const makeMat = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeBasicMat = (opts) => {
    const m = new THREE.MeshBasicMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeGeo = (g) => { disposables.push(g); return g; };
  // Texture wraps (Merlin Dec 23): every surface wears a catalog
  // wrap, mirrored in every edge — no bare flat colours anywhere.
  const loadWrap = (file, rx = 1, ry = 1) => {
    const tex = new THREE.TextureLoader().load(file);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    disposables.push(tex);
    return tex;
  };
  const wrapMat = (key, opts = {}, rx = 1, ry = 1) =>
    makeMat({ ...opts, map: loadWrap(NORTHERN_LIGHTS_WRAPS[key], rx, ry) });

  // ——— Light: cold night ambient, a pale moon, one warm deck lamp. ———
  group.add(new THREE.AmbientLight(0x5a6f9e, 0.7));
  const moonLight = new THREE.DirectionalLight(0xd8e6ff, 1.0);
  moonLight.position.set(60, 90, -40);
  group.add(moonLight);
  const deckLamp = new THREE.PointLight(0xffc46b, 26, 22, 1.6);
  deckLamp.position.set(-6.5, 3.6, 9);
  group.add(deckLamp);

  // ——— The sky: a night dome wearing the catalog night-sky wrap,
  // mirrored every edge, tinted deep Arctic blue. ———
  const sky = new THREE.Mesh(
    makeGeo(new THREE.SphereGeometry(320, 24, 16)),
    makeBasicMat({
      map: loadWrap(NORTHERN_LIGHTS_WRAPS.sky, 4, 2),
      color: 0x5f7fb8, side: THREE.BackSide, fog: false,
    }),
  );
  track(sky);

  // ——— Stars: 600 points scattered over the upper dome. ———
  const starRand = mulberry32(20261212);
  const starPositions = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const a = starRand() * Math.PI * 2;
    const e = 0.08 + starRand() * 1.35;
    const r = 300;
    starPositions[i * 3] = Math.cos(a) * Math.cos(e) * r;
    starPositions[i * 3 + 1] = Math.sin(e) * r;
    starPositions[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  const starGeo = makeGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    map: loadWrap(NORTHERN_LIGHTS_WRAPS.starlight),
    color: 0xffffff, size: 2.2, sizeAttenuation: false,
    transparent: true, opacity: 0.9, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(starMat);
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  group.add(stars);

  // ——— The moon: a pale disc low in the east. ———
  const moon = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(9, 32)),
    makeBasicMat({ map: loadWrap(NORTHERN_LIGHTS_WRAPS.moon), color: 0xe8f0ff, fog: false }),
  );
  moon.position.set(150, 95, -190);
  moon.lookAt(0, 20, 0);
  track(moon);

  // ——— The aurora: six big curved ribbons — north, overhead, east,
  // west — sharing two canvas gradient textures (green/teal/violet
  // and violet-dominant). The page's update() sways them and drifts
  // the textures. ———
  const makeAuroraTexture = (stops) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of stops) grad.addColorStop(at, color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const edgeGrad = ctx.createLinearGradient(0, 0, 256, 0);
    edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    edgeGrad.addColorStop(0.25, 'rgba(0,0,0,1)');
    edgeGrad.addColorStop(0.75, 'rgba(0,0,0,1)');
    edgeGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    disposables.push(tex);
    return tex;
  };
  const auroraTexGreen = makeAuroraTexture([
    [0, 'rgba(160,107,255,0)'],
    [0.22, 'rgba(160,107,255,0.55)'],
    [0.5, 'rgba(46,230,200,0.75)'],
    [0.78, 'rgba(77,255,136,0.9)'],
    [1, 'rgba(77,255,136,0)'],
  ]);
  const auroraTexViolet = makeAuroraTexture([
    [0, 'rgba(77,255,136,0)'],
    [0.22, 'rgba(77,255,136,0.5)'],
    [0.5, 'rgba(46,230,200,0.65)'],
    [0.78, 'rgba(160,107,255,0.9)'],
    [1, 'rgba(200,120,255,0)'],
  ]);

  const ribbons = [];
  for (const spec of AURORA_RIBBON_SPECS) {
    const geo = makeGeo(new THREE.PlaneGeometry(spec.w, spec.h, 48, 6));
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.sin(x * 0.02 + spec.phase) * 7 + Math.cos(x * 0.008) * 4);
    }
    geo.computeVertexNormals();
    const mat = makeBasicMat({
      map: spec.tex === 'violet' ? auroraTexViolet : auroraTexGreen,
      transparent: true, opacity: 0.85,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      depthWrite: false, fog: false,
    });
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.position.set(spec.x || 0, spec.y, spec.z);
    ribbon.rotation.x = spec.tilt;
    if (spec.rotY) ribbon.rotation.y = spec.rotY;
    track(ribbon);
    ribbons.push({
      mesh: ribbon, baseX: spec.x || 0, baseY: spec.y, baseZ: spec.z,
      baseRotZ: 0, phase: spec.phase,
    });
  }

  // ——— The aurora film (Merlin, Dec 25 2026: "Place the northern
  // lights with a video of the northern lights - create one, make
  // it 5 minutes long?"): a five-minute aurora film on a curved
  // sky band across the north, looped. The procedural ribbons
  // above stay visible as the fallback until the film is actually
  // playing, then hide — a slow or failed load never blanks the
  // sky, and the film replaces the ribbons once it runs. ———
  const video = document.createElement('video');
  video.src = NORTHERN_LIGHTS_VIDEO.src;
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  const videoTex = new THREE.VideoTexture(video);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  // Inside of the cylinder mirrors the film; flip it back.
  videoTex.wrapS = THREE.RepeatWrapping;
  videoTex.repeat.x = -1;
  disposables.push(videoTex);
  const auroraFilm = new THREE.Mesh(
    makeGeo(new THREE.CylinderGeometry(245, 245, 170, 48, 1, true, Math.PI * 0.45, Math.PI * 1.1)),
    makeBasicMat({
      map: videoTex, side: THREE.BackSide, fog: false,
      transparent: true, opacity: 0.96, depthWrite: false,
    }),
  );
  auroraFilm.position.y = 78;
  auroraFilm.renderOrder = -1;
  track(auroraFilm);
  const startFilm = () => { video.play().catch(() => { /* retry on tap */ }); };
  video.addEventListener('playing', () => {
    for (const ribbon of ribbons) ribbon.mesh.visible = false;
  });
  video.addEventListener('error', () => {
    // Film failed: the ribbons stay as the aurora, honestly.
    auroraFilm.visible = false;
  });
  // Autoplay can be refused before any gesture; the first tap or
  // key anywhere starts the film.
  window.addEventListener('pointerdown', startFilm, { once: true });
  window.addEventListener('keydown', startFilm, { once: true });
  startFilm();

  // ——— The ground: a wide snow field. ———
  const ground = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(220, 48)),
    wrapMat('snowGround', { color: 0xdde9f7, roughness: 0.95, metalness: 0 }, 72, 72),
  );
  ground.rotation.x = -Math.PI / 2;
  track(ground);
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2;
    const d = 35 + rand() * 120;
    const mound = new THREE.Mesh(
      makeGeo(new THREE.SphereGeometry(4 + rand() * 8, 16, 10)),
      wrapMat('snowMound', { color: 0xd2e2f5, roughness: 1, metalness: 0 }, 3, 3),
    );
    mound.scale.y = 0.2;
    // Centred 0.25 above the ground: the dome meets the snow on a
    // steep slope, never tangent to it, so the rim never z-fights.
    mound.position.set(Math.cos(a) * d, 0.25, Math.sin(a) * d);
    track(mound);
  }

  // ——— The lookout deck: a wooden platform 6 cm above the snow
  // (top at DECK_TOP_Y), 16 wide by 12 deep, centred at (0, 0, 4). ———
  const deckMat = wrapMat('deckWood', { color: 0xb98d5f, roughness: 0.9, metalness: 0 }, 6, 4);
  const deck = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(16, 0.3, 12)), deckMat);
  deck.position.set(0, DECK_TOP_Y - 0.15, 4);
  track(deck);
  const railMat = wrapMat('railWood', { color: 0x9a7a55, roughness: 0.9, metalness: 0 }, 4, 1);
  const postGeo = makeGeo(new THREE.CylinderGeometry(0.09, 0.11, 1.0, 8));
  const railPosts = [];
  for (let x = -8; x <= 8; x += 2) {
    railPosts.push([x, -2]);
    if (Math.abs(x) > 2) railPosts.push([x, 10]);
  }
  for (let z = 0; z <= 8; z += 2) {
    railPosts.push([-8, z]);
    railPosts.push([8, z]);
  }
  for (const [px, pz] of railPosts) {
    const post = new THREE.Mesh(postGeo, railMat);
    post.position.set(px, DECK_TOP_Y + 0.5, pz);
    track(post);
    colliders.push({ x: px, z: pz, r: 0.3 });
  }
  const railBarGeo = makeGeo(new THREE.BoxGeometry(16, 0.09, 0.09));
  const railBarGeoSide = makeGeo(new THREE.BoxGeometry(0.09, 0.09, 12));
  for (const [bx, bz, geo, rotY] of [
    [0, -2, railBarGeo, 0],
    [-8, 4, railBarGeoSide, 0],
    [8, 4, railBarGeoSide, 0],
  ]) {
    const bar = new THREE.Mesh(geo, railMat);
    bar.position.set(bx, DECK_TOP_Y + 0.95, bz);
    bar.rotation.y = rotY;
    track(bar);
  }
  // South rail: two runs with a gap in the middle (|x| < 2) to walk off the deck.
  for (const [bx, bw] of [[-5, 6], [5, 6]]) {
    const bar = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(bw, 0.09, 0.09)), railMat);
    bar.position.set(bx, DECK_TOP_Y + 0.95, 10);
    track(bar);
  }

  // ——— Deck lamp: a post with a warm globe on the deck's west corner. ———
  const lampPoleMat = wrapMat('lampPole', { color: 0x8a8f96, roughness: 0.6, metalness: 0.4 }, 1, 3);
  const lampGlobeTex = loadWrap(NORTHERN_LIGHTS_WRAPS.lampGlobe, 2, 1);
  const lampGlobeMat = makeMat({
    map: lampGlobeTex, emissiveMap: lampGlobeTex,
    color: 0xffe6a8, emissive: 0xffc46b, emissiveIntensity: 2.0,
  });
  const lampPole = new THREE.Mesh(makeGeo(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 8)), lampPoleMat);
  lampPole.position.set(-6.5, DECK_TOP_Y + 1.7, 9);
  track(lampPole);
  const lampGlobe = new THREE.Mesh(makeGeo(new THREE.SphereGeometry(0.32, 12, 10)), lampGlobeMat);
  lampGlobe.position.set(-6.5, DECK_TOP_Y + 3.55, 9);
  track(lampGlobe);
  colliders.push({ x: -6.5, z: 9, r: 0.4 });

  // ——— Telescopes: two, on tripods on the deck, aimed up at the aurora.
  // Usable: the page raycasts taps against the tube + eyepiece + legs
  // (exposed as `telescopes`, with the eyepiece world position and the
  // aim direction for the eyepiece view). ———
  const scopeMat = wrapMat('scopeTube', { color: 0xaab4c0, roughness: 0.4, metalness: 0.7 }, 2, 1);
  const legMat = wrapMat('scopeLegs', { color: 0xa87f57, roughness: 0.9, metalness: 0 }, 1, 2);
  const lensMat = makeBasicMat({
    map: loadWrap(NORTHERN_LIGHTS_WRAPS.scopeLens),
    color: 0x9fd8ff, fog: false,
  });
  const legGeo = makeGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 6));
  const tubeGeo = makeGeo(new THREE.CylinderGeometry(0.18, 0.22, 1.7, 12));
  const eyeGeo = makeGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.25, 8));
  const telescopes = [];
  const aim = { x: 0, y: Math.sin(TELESCOPE_TILT), z: -Math.cos(TELESCOPE_TILT) };
  for (const [tx, tz] of TELESCOPE_POSITIONS) {
    const scope = new THREE.Group();
    scope.position.set(tx, DECK_TOP_Y, tz);
    const meshes = [];
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg / 3) * Math.PI * 2;
      const legMesh = new THREE.Mesh(legGeo, legMat);
      legMesh.position.set(Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35);
      legMesh.rotation.z = Math.cos(a) * 0.45;
      legMesh.rotation.x = -Math.sin(a) * 0.45;
      scope.add(legMesh);
      meshes.push(legMesh);
    }
    const tube = new THREE.Mesh(tubeGeo, scopeMat);
    tube.position.set(0, 1.75, -0.25);
    tube.rotation.x = -Math.PI / 2 + TELESCOPE_TILT;
    scope.add(tube);
    meshes.push(tube);
    const eye = new THREE.Mesh(eyeGeo, scopeMat);
    eye.position.set(0, 1.35, 0.42);
    eye.rotation.x = -Math.PI / 2 + TELESCOPE_TILT;
    scope.add(eye);
    meshes.push(eye);
    // The front lens: glass wrap, glinting at the tube's sky end.
    const lens = new THREE.Mesh(makeGeo(new THREE.CircleGeometry(0.16, 16)), lensMat);
    lens.position.set(0, 1.75 + Math.sin(TELESCOPE_TILT) * 0.86, -0.25 - Math.cos(TELESCOPE_TILT) * 0.86);
    lens.rotation.x = -TELESCOPE_TILT;
    scope.add(lens);
    meshes.push(lens);
    track(scope);
    colliders.push({ x: tx, z: tz, r: 0.9 });
    telescopes.push({
      x: tx,
      z: tz,
      eye: { x: tx, y: DECK_TOP_Y + 1.35, z: tz + 0.42 },
      aim: { ...aim },
      meshes,
    });
  }

  // ——— The return portal: a green FORTRESS portal on the snow just
  // north of the deck, in the first view from spawn — walk into it to
  // travel back to the Fortress of Solitude. ———
  const returnPortal = buildFortressReturnPortal(THREE, scene, {
    x: RETURN_PORTAL_POS.x,
    z: RETURN_PORTAL_POS.z,
    yaw: yawFacing(RETURN_PORTAL_POS.x, RETURN_PORTAL_POS.z, 0, 8),
  });

  // ——— Distant mountains: grey-blue cones with snow caps, ringing the far north and east. ———
  const rockMat = wrapMat('mountainRock', { color: 0x7d92b5, roughness: 1, metalness: 0 }, 4, 2);
  const capMat = wrapMat('mountainCap', { color: 0xf2f8ff, roughness: 0.95, metalness: 0 }, 3, 2);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.75 + (i / 6) * Math.PI * 1.5;
    const d = 150 + rand() * 40;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const r = 26 + rand() * 18;
    const h = 38 + rand() * 24;
    const mountain = new THREE.Mesh(makeGeo(new THREE.ConeGeometry(r, h, 7)), rockMat);
    mountain.position.set(x, h / 2 - 1, z);
    mountain.rotation.y = rand() * Math.PI;
    track(mountain);
    const capH = h * 0.32;
    const cap = new THREE.Mesh(
      makeGeo(new THREE.ConeGeometry(r * (capH / h), capH, 7)),
      capMat,
    );
    cap.position.set(x, h - capH / 2 - 0.8, z);
    cap.rotation.y = mountain.rotation.y;
    track(cap);
  }

  // ——— Pines: eight, scattered clear of the deck and the spawn lane. ———
  const pineMat = wrapMat('pine', { color: 0x4d7a58, roughness: 0.95, metalness: 0 }, 3, 2);
  const trunkMat = wrapMat('pineTrunk', { color: 0x8a6a4a, roughness: 0.95, metalness: 0 }, 1, 2);
  const trunkGeo = makeGeo(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8));
  const pineGeoA = makeGeo(new THREE.ConeGeometry(2.2, 3.4, 8));
  const pineGeoB = makeGeo(new THREE.ConeGeometry(1.6, 2.8, 8));
  let pines = 0;
  let pineGuard = 0;
  while (pines < 8 && pineGuard < 100) {
    pineGuard += 1;
    const a = rand() * Math.PI * 2;
    const d = 22 + rand() * 45;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(x) < 12 && z > -4 && z < 14) continue;
    if (Math.abs(x) < 4 && z > 8) continue;
    const s = 0.9 + rand() * 0.9;
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.8;
    tree.add(trunk);
    const coneA = new THREE.Mesh(pineGeoA, pineMat);
    coneA.position.y = 3.0;
    tree.add(coneA);
    const coneB = new THREE.Mesh(pineGeoB, pineMat);
    coneB.position.y = 5.0;
    tree.add(coneB);
    track(tree);
    colliders.push({ x, z, r: 1.4 * s });
    pines += 1;
  }

  // ——— Falling snow over the lookout. ———
  const snowRand = mulberry32(20261213);
  const positions = new Float32Array(SNOW_COUNT * 3);
  const speeds = new Float32Array(SNOW_COUNT);
  const phases = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    positions[i * 3] = (snowRand() - 0.5) * 170;
    positions[i * 3 + 1] = snowRand() * 45;
    positions[i * 3 + 2] = (snowRand() - 0.5) * 170;
    speeds[i] = 0.6 + snowRand() * 1.2;
    phases[i] = snowRand() * Math.PI * 2;
  }
  const snowGeo = makeGeo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snowMatPoints = new THREE.PointsMaterial({
    map: loadWrap(NORTHERN_LIGHTS_WRAPS.snowfall),
    color: 0xffffff, size: 0.5, transparent: true, opacity: 0.9,
    sizeAttenuation: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(snowMatPoints);
  const snowPoints = new THREE.Points(snowGeo, snowMatPoints);
  snowPoints.frustumCulled = false;
  group.add(snowPoints);
  const snow = {
    points: snowPoints,
    update(dt, timeS) {
      if (dt <= 0) return;
      const attr = snowGeo.getAttribute('position');
      const arr = attr.array;
      for (let i = 0; i < SNOW_COUNT; i++) {
        arr[i * 3 + 1] -= speeds[i] * dt;
        arr[i * 3] += Math.sin(timeS * 0.7 + phases[i]) * 0.25 * dt;
        if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 45;
      }
      attr.needsUpdate = true;
    },
  };

  scene.add(group);
  scene.fog = new THREE.Fog(0x0a1e33, 90, 300);

  return {
    colliders,
    groundHeight: northernLightsGroundHeight,
    snow,
    telescopes,
    returnPortal,
    update(dt, timeS, focus) {
      if (focus) {
        sky.position.set(focus.x, 0, focus.z);
        stars.position.set(focus.x, 0, focus.z);
        moon.position.set(focus.x + 150, 95, focus.z - 190);
        auroraFilm.position.set(focus.x, 78, focus.z);
        for (const ribbon of ribbons) {
          ribbon.mesh.position.x = (ribbon.baseX || 0) + focus.x;
          ribbon.mesh.position.z = ribbon.baseZ + focus.z;
        }
        // Snow field follows, snapped to its wrap tile so the
        // texture stays world-locked and never swims underfoot.
        const tile = 440 / 72;
        ground.position.set(
          Math.round(focus.x / tile) * tile, 0,
          Math.round(focus.z / tile) * tile,
        );
        snowPoints.position.set(focus.x, 0, focus.z);
      }
      // The aurora breathes: ribbons sway, bob, and their gradients drift.
      auroraTexGreen.offset.x = (timeS * 0.01) % 1;
      auroraTexViolet.offset.x = (timeS * 0.013 + 0.5) % 1;
      for (const ribbon of ribbons) {
        ribbon.mesh.rotation.z = ribbon.baseRotZ + Math.sin(timeS * 0.12 + ribbon.phase) * 0.03;
        ribbon.mesh.position.y = ribbon.baseY + Math.sin(timeS * 0.2 + ribbon.phase) * 1.5;
      }
    },
    dispose() {
      window.removeEventListener('pointerdown', startFilm);
      window.removeEventListener('keydown', startFilm);
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch { /* noop */ }
      scene.remove(group);
      scene.fog = null;
      try { returnPortal.dispose(); } catch { /* noop */ }
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
  };
}
