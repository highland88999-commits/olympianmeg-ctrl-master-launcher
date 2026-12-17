// components/christmas-light-drive/ChristmasLightDriveWorld.jsx —
// the Christmas light drive (Merlin, Dec 1, 2026): a driveable
// Christmas realm in procedural CGI, no models, no video. A dark
// asphalt ring road (~600 m around) through Christmas lights —
// light arches over the road, strings of coloured bulbs on poles,
// lit pines, a tunnel of lights, snow on the verges, a start line.
// The house supercar parks at the start; the walker spawns beside
// it. Night sky, falling snow.
//
// Builder pattern (PlutoWorld): buildChristmasLightDriveWorld(THREE,
// scene) adds the world and returns { colliders, groundHeight, snow,
// dispose, start, spawn }. The floor is flat (groundHeight is 0
// everywhere); the colliders are the arch poles, light poles and
// pines — the car and the walker go around them, never through them.
// Unbounded: the snowy plain runs on past the road (the
// no-barriers law) and the car may leave the road onto the snow.
// The car itself is NOT built here — the page loads the existing
// house supercar (wedge-supercar) through lib/earth/vehicle-model.

import { mulberry32 } from '@/lib/fortress/pluto';
import { wireWrapTexture } from '@/lib/hub/wrap-textures';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';
import { wireDriveWrap } from '@/lib/christmas-light-drive/wraps';

/** Layout seed — the arches, poles and trees sit in the same places every visit. */
const DRIVE_SEED = 20261201;
/** Snowfall flakes over the drive. */
const SNOW_COUNT = 500;
/** The road is a ring: centreline radius 90, half-width 4 —
// ~565 m around the loop. */
const ROAD_R = 90;
const ROAD_HALF_WIDTH = 4;
/** The car parks at the start line (angle 0, the +x point of the
 * ring) and faces -z, down the road. Heading uses the car
 * convention: forward = (sin heading, cos heading), so heading
 * Math.PI faces -z. */
export const DRIVE_START = { x: ROAD_R, z: 0, heading: Math.PI };
/** The walker spawns beside the car, on its right, facing it. */
export const DRIVE_SPAWN = { x: ROAD_R + 5, z: 3, yaw: 1.03 };

/** Point on the road centreline at ring angle a (radians). */
function roadPoint(a) {
  return { x: Math.cos(a) * ROAD_R, z: Math.sin(a) * ROAD_R };
}

export function buildChristmasLightDriveWorld(THREE, scene) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(DRIVE_SEED);
  const track = (obj) => { group.add(obj); return obj; };
  const makeMat = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeGeo = (g) => { disposables.push(g); return g; };

  // Hub graphics (Dec 8, 2026): the light-drive wraps — loaded with a
  // TextureLoader (this builds imperatively) and applied when they
  // land; plain colours meanwhile, never a hole. One shared material
  // per wrap so each graphic loads once.
  const wrapLoader = new THREE.TextureLoader();
  const wireWrap = (material, surface) => wireWrapTexture(THREE, wrapLoader, material, surface);
  // Dec 16 upgrade wraps (lit houses, dressed trees, poles, dashes,
  // sky): plain fallback colour first, art drops in from the bundle.
  const wireNew = (material, id) => wireDriveWrap(THREE, wrapLoader, material, id, (t) => disposables.push(t));

  // ——— Light: night ambient, a cold moon, warm pools at the start. ———
  group.add(new THREE.AmbientLight(0x8fa8cc, 0.7));
  const moon = new THREE.DirectionalLight(0xcfe4ff, 1.0);
  moon.position.set(40, 80, -30);
  group.add(moon);
  const startLight = new THREE.PointLight(0xffe066, 40, 30, 1.6);
  startLight.position.set(ROAD_R, 5, 0);
  group.add(startLight);
  const tunnelLight = new THREE.PointLight(0xff6b9d, 30, 26, 1.6);
  const tunnelMid = roadPoint(3.93);
  tunnelLight.position.set(tunnelMid.x, 5, tunnelMid.z);
  group.add(tunnelLight);
  const farLight = new THREE.PointLight(0x7dd8ff, 30, 26, 1.6);
  const farPoint = roadPoint(Math.PI);
  farLight.position.set(farPoint.x, 5, farPoint.z);
  group.add(farLight);

  // ——— The sky: a night dome, deep blue up top, teal at the horizon. ———
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#020617');
  skyGrad.addColorStop(0.55, '#0a1a3a');
  skyGrad.addColorStop(0.8, '#14324e');
  skyGrad.addColorStop(1, '#2a5a6b');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 4, 256);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(skyTex);
  const sky = new THREE.Mesh(
    makeGeo(new THREE.SphereGeometry(320, 24, 16)),
    (() => { const m = makeMat({ map: skyTex, side: THREE.BackSide, fog: false }); wireNew(m, 'night-sky'); return m; })(),
  );
  track(sky);

  // ——— Stars over the drive. ———
  const starRand = mulberry32(20261202);
  const starCount = 300;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const a = starRand() * Math.PI * 2;
    const e = 0.15 + starRand() * 1.2;
    const r = 300;
    starPos[i * 3] = Math.cos(a) * Math.cos(e) * r;
    starPos[i * 3 + 1] = Math.sin(e) * r;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  const starGeo = makeGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff, size: 1.4, transparent: true, opacity: 0.85,
    sizeAttenuation: false, depthWrite: false,
  });
  disposables.push(starMat);
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  group.add(stars);

  // ——— The ground: a wide snow field with soft drift mounds. ———
  const groundMat = makeMat({ color: 0xdfeaf8, roughness: 0.95, metalness: 0 });
  wireWrap(groundMat, 'lightdrive-snow-ground');
  const ground = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(220, 48)),
    groundMat,
  );
  ground.rotation.x = -Math.PI / 2;
  track(ground);
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2;
    const d = 115 + rand() * 90;
    const moundMat = makeMat({ color: 0xd7e6f5, roughness: 1, metalness: 0 });
    wireWrap(moundMat, 'lightdrive-snow-mounds');
    const mound = new THREE.Mesh(
      makeGeo(new THREE.SphereGeometry(4 + rand() * 7, 16, 10)),
      moundMat,
    );
    mound.scale.y = 0.22;
    mound.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    track(mound);
  }

  // ——— The road: a dark asphalt ring, pale edge lines, dashes. ———
  const roadMat = makeMat({ color: 0x1c1e24, roughness: 0.9, metalness: 0 });
  wireWrap(roadMat, 'lightdrive-road');
  const road = new THREE.Mesh(
    makeGeo(new THREE.RingGeometry(ROAD_R - ROAD_HALF_WIDTH, ROAD_R + ROAD_HALF_WIDTH, 96)),
    roadMat,
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.02;
  track(road);
  const edgeMat = makeMat({ color: 0xe8e8e8, roughness: 0.8, metalness: 0 });
  wireWrap(edgeMat, 'lightdrive-road-edge');
  for (const [inner, outer] of [
    [ROAD_R - ROAD_HALF_WIDTH - 0.3, ROAD_R - ROAD_HALF_WIDTH + 0.15],
    [ROAD_R + ROAD_HALF_WIDTH - 0.15, ROAD_R + ROAD_HALF_WIDTH + 0.3],
  ]) {
    const edge = new THREE.Mesh(makeGeo(new THREE.RingGeometry(inner, outer, 96)), edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.y = 0.03;
    track(edge);
  }
  const dashGeo = makeGeo(new THREE.PlaneGeometry(0.35, 2.2));
  const dashMat = makeMat({ color: 0xf5f5f5, roughness: 0.8, metalness: 0, emissive: 0x888888, emissiveIntensity: 0.35 });
  wireNew(dashMat, 'road-dash');
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const p = roadPoint(a);
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.rotation.z = -a;
    dash.position.set(p.x, 0.04, p.z);
    track(dash);
  }

  // ——— Start line: a white strip across the road at angle 0. ———
  const crosswalkMat = makeMat({ color: 0xffffff, roughness: 0.7, metalness: 0 });
  wireWrap(crosswalkMat, 'lightdrive-crosswalk');
  const startStrip = new THREE.Mesh(
    makeGeo(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 1.2)),
    crosswalkMat,
  );
  startStrip.rotation.x = -Math.PI / 2;
  startStrip.rotation.z = Math.PI / 2;
  startStrip.position.set(ROAD_R, 0.05, 0);
  track(startStrip);

  // ——— Bulbs: five shared colours, one shared sphere. ———
  const bulbGeo = makeGeo(new THREE.SphereGeometry(0.14, 8, 6));
  const BULB_SURFACES = ['lightdrive-bulb-red', 'lightdrive-bulb-green', 'lightdrive-bulb-gold', 'lightdrive-bulb-blue', 'lightdrive-bulb-pink'];
  const bulbMats = [
    makeMat({ color: 0xff4d4d, emissive: 0xff2222, emissiveIntensity: 2.2 }),
    makeMat({ color: 0x51ff7a, emissive: 0x22cc44, emissiveIntensity: 2.2 }),
    makeMat({ color: 0xffe066, emissive: 0xffc400, emissiveIntensity: 2.2 }),
    makeMat({ color: 0x66b3ff, emissive: 0x2288ff, emissiveIntensity: 2.2 }),
    makeMat({ color: 0xff8ce6, emissive: 0xff44cc, emissiveIntensity: 2.2 }),
  ];
  bulbMats.forEach((m, i) => wireWrap(m, BULB_SURFACES[i]));
  let bulbIndex = 0;
  const addBulb = (x, y, z) => {
    const bulb = new THREE.Mesh(bulbGeo, bulbMats[bulbIndex % bulbMats.length]);
    bulbIndex += 1;
    bulb.position.set(x, y, z);
    track(bulb);
    return bulb;
  };
  const goldBulbMat = makeMat({ color: 0xffe066, emissive: 0xffc400, emissiveIntensity: 2.4 });
  wireWrap(goldBulbMat, 'lightdrive-bulb-gold-2');
  const addGoldBulb = (x, y, z) => {
    const bulb = new THREE.Mesh(bulbGeo, goldBulbMat);
    bulb.position.set(x, y, z);
    track(bulb);
    return bulb;
  };

  // ——— Light arches over the road: two poles + a half-torus top
  // strung with bulbs. The arch group is turned so its plane sits
  // across the road (normal along the road tangent). ———
  const poleMat = makeMat({ color: 0x1d3a2a, roughness: 0.6, metalness: 0.4, emissive: 0x664411, emissiveIntensity: 0.35 });
  wireNew(poleMat, 'arch-pole');
  const archPoleGeo = makeGeo(new THREE.CylinderGeometry(0.12, 0.15, 3.4, 8));
  const archTopGeo = makeGeo(new THREE.TorusGeometry(ROAD_HALF_WIDTH - 0.25, 0.1, 6, 24, Math.PI));
  const archTopMat = makeMat({ color: 0x1d3a2a, roughness: 0.6, metalness: 0.4, emissive: 0x664411, emissiveIntensity: 0.35 });
  wireNew(archTopMat, 'arch-pole');
  function makeArch(a, gold) {
    const c = roadPoint(a);
    const radialX = Math.cos(a);
    const radialZ = Math.sin(a);
    const arch = new THREE.Group();
    arch.position.set(c.x, 0, c.z);
    arch.rotation.y = -a;
    for (const s of [-1, 1]) {
      const pole = new THREE.Mesh(archPoleGeo, poleMat);
      pole.position.set(s * (ROAD_HALF_WIDTH - 0.25), 1.7, 0);
      arch.add(pole);
    }
    const top = new THREE.Mesh(archTopGeo, archTopMat);
    top.position.y = 3.4;
    arch.add(top);
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * Math.PI;
      const bx = Math.cos(t) * (ROAD_HALF_WIDTH - 0.25);
      const by = 3.4 + Math.sin(t) * (ROAD_HALF_WIDTH - 0.25);
      const bulb = new THREE.Mesh(bulbGeo, gold ? goldBulbMat : bulbMats[bulbIndex % bulbMats.length]);
      if (!gold) bulbIndex += 1;
      bulb.position.set(bx, by, 0);
      arch.add(bulb);
    }
    track(arch);
    for (const s of [-1, 1]) {
      colliders.push({
        x: c.x + radialX * s * (ROAD_HALF_WIDTH - 0.25),
        z: c.z + radialZ * s * (ROAD_HALF_WIDTH - 0.25),
        r: 0.5,
      });
    }
    return arch;
  }
  // The start arch (gold bulbs) and nine more around the loop.
  makeArch(0, true);
  for (let i = 0; i < 9; i++) {
    makeArch((i / 9) * Math.PI * 2 + 0.35, false);
  }
  // The tunnel of lights: six arches close together on one stretch
  // (angles ~200°–250°), so the drive passes through a lit tunnel.
  for (let i = 0; i < 6; i++) {
    makeArch(3.49 + i * 0.145, false);
  }

  // ——— Bulb strings on poles: twenty poles just outside the road,
  // each strung to the next with a sagging line of bulbs. ———
  const stringPoleGeo = makeGeo(new THREE.CylinderGeometry(0.09, 0.12, 4.2, 8));
  const stringTops = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.16;
    const r = ROAD_R + ROAD_HALF_WIDTH + 2.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const pole = new THREE.Mesh(stringPoleGeo, poleMat);
    pole.position.set(x, 2.1, z);
    track(pole);
    addBulb(x, 4.35, z);
    stringTops.push({ x, z });
    colliders.push({ x, z, r: 0.4 });
  }
  for (let i = 0; i < 20; i++) {
    const a = stringTops[i];
    const b = stringTops[(i + 1) % 20];
    for (let j = 1; j <= 5; j++) {
      const t = j / 6;
      const sag = Math.sin(t * Math.PI) * 0.9;
      addBulb(
        a.x + (b.x - a.x) * t,
        4.3 - sag,
        a.z + (b.z - a.z) * t,
      );
    }
  }

  // ——— Lit pines: inside and outside the ring, clear of the road,
  // each wearing a few coloured bulbs. ———
  const pineMat = makeMat({ color: 0x1d4d2b, roughness: 0.95, metalness: 0 });
  wireWrap(pineMat, 'lightdrive-pine');
  const trunkMat = makeMat({ color: 0x4a3220, roughness: 0.95, metalness: 0 });
  wireWrap(trunkMat, 'lightdrive-pine-trunk');
  const trunkGeo = makeGeo(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8));
  const pineGeoA = makeGeo(new THREE.ConeGeometry(2.2, 3.4, 8));
  const pineGeoB = makeGeo(new THREE.ConeGeometry(1.6, 2.8, 8));
  const treePositions = [];
  const baubleGeo = makeGeo(new THREE.SphereGeometry(0.24, 12, 10));
  const baubleMats = [0xd81f2a, 0xffc400, 0x2266dd].map((c) => {
    const m = makeMat({ color: c, roughness: 0.22, metalness: 0.85, emissive: c, emissiveIntensity: 0.45 });
    wireNew(m, 'tree-bauble');
    return m;
  });
  const tinselGoldMat = makeMat({ color: 0xffd23f, roughness: 0.3, metalness: 0.9, emissive: 0xcc8800, emissiveIntensity: 0.8 });
  wireNew(tinselGoldMat, 'tree-tinsel-gold');
  const tinselSilverMat = makeMat({ color: 0xe8f2ff, roughness: 0.3, metalness: 0.9, emissive: 0x8899bb, emissiveIntensity: 0.8 });
  wireNew(tinselSilverMat, 'tree-tinsel-silver');
  const topperGeo = makeGeo(new THREE.OctahedronGeometry(0.42));
  const topperMat = makeMat({ color: 0xffe066, roughness: 0.25, metalness: 0.6, emissive: 0xffc400, emissiveIntensity: 2.0 });
  wireNew(topperMat, 'tree-star');
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.3;
    const inside = i % 2 === 0;
    const d = inside ? 68 + rand() * 12 : 104 + rand() * 18;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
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
    // Dressed tree (Merlin Dec 16: balls, tinsel, lights): a spiral
    // string of coloured lights winding up the cones...
    for (let b = 0; b < 12; b++) {
      const t = b / 11;
      const ba = t * Math.PI * 4 + rand() * 0.3;
      const br = 1.85 - t * 1.25;
      const bulb = new THREE.Mesh(bulbGeo, bulbMats[bulbIndex % bulbMats.length]);
      bulbIndex += 1;
      bulb.position.set(Math.cos(ba) * br, 1.9 + t * 4.3, Math.sin(ba) * br);
      tree.add(bulb);
    }
    // ...shiny Christmas balls (baubles) hung on the branches...
    for (let b = 0; b < 6; b++) {
      const ba = rand() * Math.PI * 2;
      const by = 2.1 + rand() * 3.6;
      const br = Math.max(0.45, 2.0 - (by - 1.9) * 0.3);
      const ball = new THREE.Mesh(baubleGeo, baubleMats[b % baubleMats.length]);
      ball.position.set(Math.cos(ba) * br, by, Math.sin(ba) * br);
      tree.add(ball);
    }
    // ...tinsel garlands ringed around the cones (gold + silver)...
    for (const [ty, tr, tm] of [[2.6, 1.95, tinselGoldMat], [4.1, 1.45, tinselSilverMat], [5.4, 0.95, tinselGoldMat]]) {
      const ring = new THREE.Mesh(makeGeo(new THREE.TorusGeometry(tr, 0.07, 6, 28)), tm);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ty;
      tree.add(ring);
    }
    // ...and a glowing star on top.
    const star = new THREE.Mesh(topperGeo, topperMat);
    star.position.y = 6.75;
    tree.add(star);
    treePositions.push({ x, z, r: 2.6 * s });
    track(tree);
    colliders.push({ x, z, r: 1.4 * s });
  }


  // ——— Lit houses (Merlin Dec 16: the dark houses are lit): cottages
  // inside and outside the ring facing the road — warm lit walls,
  // glowing windows, snowy roofs, wreath doors, eave light strings.
  // Nothing dark: every wall and window carries emissive. ———
  const houseWallMats = [0xf2d8a8, 0xe8b8a0, 0xb8d0e8, 0xc8e0b8].map((c) => {
    const m = makeMat({ color: c, roughness: 0.85, metalness: 0, emissive: c, emissiveIntensity: 0.38 });
    wireNew(m, 'house-wall');
    return m;
  });
  const houseRoofMat = makeMat({ color: 0xeaf2ff, roughness: 0.9, metalness: 0, emissive: 0x445577, emissiveIntensity: 0.35 });
  wireNew(houseRoofMat, 'house-roof-snow');
  const houseWindowMat = makeMat({ color: 0xffd98a, roughness: 0.4, metalness: 0, emissive: 0xffb840, emissiveIntensity: 2.4 });
  wireNew(houseWindowMat, 'house-window-lit');
  const houseDoorMat = makeMat({ color: 0xa01824, roughness: 0.7, metalness: 0, emissive: 0x661018, emissiveIntensity: 0.6 });
  wireNew(houseDoorMat, 'house-door-wreath');
  const eaveMat = makeMat({ color: 0xffe8b0, roughness: 0.5, metalness: 0, emissive: 0xffcc66, emissiveIntensity: 1.6 });
  wireNew(eaveMat, 'house-eave-lights');
  const wreathMat = makeMat({ color: 0x1d6b2f, roughness: 0.9, metalness: 0, emissive: 0x0d4418, emissiveIntensity: 0.7 });
  const houseBodyGeo = makeGeo(new THREE.BoxGeometry(7, 4.2, 6));
  const houseRoofGeo = makeGeo(new THREE.ConeGeometry(5.4, 2.8, 4));
  const houseWindowGeo = makeGeo(new THREE.PlaneGeometry(1.1, 1.4));
  const houseDoorGeo = makeGeo(new THREE.PlaneGeometry(1.2, 2.4));
  const wreathGeo = makeGeo(new THREE.TorusGeometry(0.42, 0.14, 8, 18));
  const chimneyGeo = makeGeo(new THREE.BoxGeometry(0.9, 1.8, 0.9));
  function makeHouse(a, d, i) {
    let x = Math.cos(a) * d;
    let z = Math.sin(a) * d;
    // Nudge clear of any dressed tree so houses never swallow one.
    for (const t of treePositions) {
      if (Math.hypot(x - t.x, z - t.z) < t.r + 5) { x += 7; z += 7; }
    }
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.rotation.y = -a + (d < ROAD_R ? Math.PI / 2 : -Math.PI / 2); // front (+z) faces the road
    const body = new THREE.Mesh(houseBodyGeo, houseWallMats[i % houseWallMats.length]);
    body.position.y = 2.1;
    house.add(body);
    const roof = new THREE.Mesh(houseRoofGeo, houseRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1, 1.02);
    roof.position.y = 5.6;
    house.add(roof);
    const chimney = new THREE.Mesh(chimneyGeo, houseWallMats[(i + 1) % houseWallMats.length]);
    chimney.position.set(2.2, 6.2, 0.8);
    house.add(chimney);
    // Lit windows + wreath door on the road-facing front (+z local).
    for (const wx of [-2.2, 2.2]) {
      const win = new THREE.Mesh(houseWindowGeo, houseWindowMat);
      win.position.set(wx, 2.5, 3.03);
      house.add(win);
    }
    const winTop = new THREE.Mesh(houseWindowGeo, houseWindowMat);
    winTop.position.set(0, 3.4, 3.03);
    winTop.scale.setScalar(0.8);
    house.add(winTop);
    const door = new THREE.Mesh(houseDoorGeo, houseDoorMat);
    door.position.set(0, 1.2, 3.03);
    house.add(door);
    const wreath = new THREE.Mesh(wreathGeo, wreathMat);
    wreath.position.set(0, 1.75, 3.14);
    house.add(wreath);
    // Eave light string across the front, coloured bulbs.
    for (let b = 0; b < 7; b++) {
      const bulb = new THREE.Mesh(bulbGeo, bulbMats[bulbIndex % bulbMats.length]);
      bulbIndex += 1;
      bulb.position.set(-3.3 + b * 1.1, 4.35 - Math.sin((b / 6) * Math.PI) * 0.25, 3.2);
      house.add(bulb);
    }
    const eaveBar = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(7.2, 0.09, 0.09)), eaveMat);
    eaveBar.position.set(0, 4.42, 3.2);
    house.add(eaveBar);
    track(house);
    colliders.push({ x, z, r: 5.2 });
    return house;
  }
  for (let i = 0; i < 10; i++) makeHouse((i / 10) * Math.PI * 2 + 0.31, 112 + (i % 3) * 6, i);
  for (let i = 0; i < 6; i++) makeHouse((i / 6) * Math.PI * 2 + 0.85, 64, i + 10);

  // ——— Falling snow over the drive (always — it is a Christmas drive). ———
  const snowRand = mulberry32(20261203);
  const positions = new Float32Array(SNOW_COUNT * 3);
  const speeds = new Float32Array(SNOW_COUNT);
  const phases = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    positions[i * 3] = (snowRand() - 0.5) * 260;
    positions[i * 3 + 1] = snowRand() * 45;
    positions[i * 3 + 2] = (snowRand() - 0.5) * 260;
    speeds[i] = 0.6 + snowRand() * 1.2;
    phases[i] = snowRand() * Math.PI * 2;
  }
  const snowGeo = makeGeo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snowMatPoints = new THREE.PointsMaterial({
    color: 0xffffff, size: 0.5, transparent: true, opacity: 0.9,
    sizeAttenuation: true, depthWrite: false,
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

  // ——— The return portal: a green FORTRESS portal, in the first view
  // from spawn — walk into it to travel back to the Fortress of
  // Solitude. (Merlin, Dec 2: every Fortress portal world leads back.) ———
  const returnPortal = buildFortressReturnPortal(THREE, scene, {
    x: 82,
    z: -8,
    yaw: yawFacing(82, -8, 95, 3),
  });

  scene.add(group);
  scene.fog = new THREE.Fog(0x0a1a3a, 60, 240);

  return {
    colliders,
    groundHeight: () => 0,
    snow,
    returnPortal,
    dispose() {
      scene.remove(group);
      scene.fog = null;
      try { returnPortal.dispose(); } catch { /* noop */ }
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
    start: DRIVE_START,
    spawn: DRIVE_SPAWN,
  };
}
