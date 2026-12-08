// components/candy-cane-village/CandyCaneVillageWorld.jsx — the Candy
// Cane Village (Merlin, Dec 1, 2026): a walkable Christmas village in
// procedural CGI, no models, no video. Candy houses with red-white
// striped roofs and walls, candy-cane lamp posts, gumdrop bushes,
// peppermint paths, a big candy-cane arch at the entrance, snow
// ground, pines with ornaments — pink dusk sky, falling snow.
//
// Builder pattern (PlutoWorld): buildCandyCaneVillageWorld(THREE, scene)
// adds the world and returns { colliders, groundHeight, snow, dispose }.
// The village floor is flat (groundHeight is 0 everywhere); the
// colliders are the houses, arch poles, lamps, gumdrops and pines —
// the walker walks around them, never through them. Unbounded: the
// snowy plain runs on past the village (the no-barriers law).

import { mulberry32 } from '@/lib/fortress/pluto';
import { wireWrapTexture } from '@/lib/hub/wrap-textures';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Village layout seed — the candy stands in the same places every visit. */
const VILLAGE_SEED = 20261211;
/** Snowfall flakes over the village. */
const SNOW_COUNT = 400;

export function buildCandyCaneVillageWorld(THREE, scene) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(VILLAGE_SEED);
  const track = (obj) => { group.add(obj); return obj; };
  const makeMat = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeGeo = (g) => { disposables.push(g); return g; };

  // Hub graphics (Dec 8, 2026): the candy-cane wraps — loaded with a
  // TextureLoader (this builds imperatively) and applied when they
  // land; plain colours meanwhile, never a hole. One shared material
  // per wrap so each graphic loads once.
  const wrapLoader = new THREE.TextureLoader();
  const wireWrap = (material, surface) => wireWrapTexture(THREE, wrapLoader, material, surface);

  // ——— Red-white stripe canvas texture (candy cane / peppermint). ———
  function makeStripeTexture(colorA, colorB, stripes) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = colorB;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = colorA;
    const w = 128 / stripes;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(i * w, 0, w, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    disposables.push(tex);
    return tex;
  }
  const caneTex = makeStripeTexture('#d21f3c', '#ffffff', 8);
  const peppermintTex = makeStripeTexture('#e0244a', '#ffffff', 12);

  // ——— Light: pink dusk ambient, a cold moon, warm windows. ———
  group.add(new THREE.AmbientLight(0xb9a8d8, 0.85));
  const moon = new THREE.DirectionalLight(0xffd9ec, 1.0);
  moon.position.set(40, 80, -30);
  group.add(moon);
  const warmA = new THREE.PointLight(0xffc46b, 30, 26, 1.6);
  warmA.position.set(6, 4, 6);
  group.add(warmA);
  const warmB = new THREE.PointLight(0xffc46b, 30, 26, 1.6);
  warmB.position.set(-7, 4, -6);
  group.add(warmB);

  // ——— The sky: a candy dusk dome, deep purple up top, pink at the horizon. ———
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#160a2e');
  skyGrad.addColorStop(0.55, '#3d1f5e');
  skyGrad.addColorStop(0.8, '#8a3a6e');
  skyGrad.addColorStop(1, '#ff9eb0');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 4, 256);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(skyTex);
  const sky = new THREE.Mesh(
    makeGeo(new THREE.SphereGeometry(320, 24, 16)),
    makeMat({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  track(sky);

  // ——— The ground: a wide snow field with soft drift mounds. ———
  const groundMat = makeMat({ color: 0xf2e8ff, roughness: 0.95, metalness: 0 });
  wireWrap(groundMat, 'candycane-snow-ground');
  const ground = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(130, 48)),
    groundMat,
  );
  ground.rotation.x = -Math.PI / 2;
  track(ground);
  for (let i = 0; i < 10; i++) {
    const a = rand() * Math.PI * 2;
    const d = 30 + rand() * 80;
    const moundMat = makeMat({ color: 0xe6dcff, roughness: 1, metalness: 0 });
    wireWrap(moundMat, 'candycane-snow-mounds');
    const mound = new THREE.Mesh(
      makeGeo(new THREE.SphereGeometry(4 + rand() * 7, 16, 10)),
      moundMat,
    );
    mound.scale.y = 0.22;
    mound.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    track(mound);
  }

  // ——— Candy houses: six, striped walls and roofs, warm windows. ———
  const wallMat = makeMat({ map: caneTex, roughness: 0.85, metalness: 0 });
  const roofMat = makeMat({ map: peppermintTex, roughness: 0.8, metalness: 0 });
  const windowMat = makeMat({ color: 0xffc46b, emissive: 0xffb347, emissiveIntensity: 1.4 });
  const doorMat = makeMat({ color: 0x7a2d5e, roughness: 0.9, metalness: 0 });
  wireWrap(doorMat, 'candycane-door');
  const trimMat = makeMat({ color: 0xffffff, roughness: 0.7, metalness: 0 });
  wireWrap(trimMat, 'candycane-trim');
  const houseWallGeo = makeGeo(new THREE.BoxGeometry(6, 4, 5));
  const houseRoofGeo = makeGeo(new THREE.ConeGeometry(4.8, 2.8, 4));
  const houseChimneyGeo = makeGeo(new THREE.BoxGeometry(0.7, 1.6, 0.7));
  const houseWindowGeo = makeGeo(new THREE.PlaneGeometry(0.9, 1.1));
  const houseDoorGeo = makeGeo(new THREE.PlaneGeometry(1.1, 2.0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const d = 62 + (i % 2) * 8;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = -a + Math.PI / 2;
    const walls = new THREE.Mesh(houseWallGeo, wallMat);
    walls.position.y = 2;
    c.add(walls);
    const roof = new THREE.Mesh(houseRoofGeo, roofMat);
    roof.position.y = 5.4;
    roof.rotation.y = Math.PI / 4;
    c.add(roof);
    const chimney = new THREE.Mesh(houseChimneyGeo, trimMat);
    chimney.position.set(1.6, 6.2, 0);
    c.add(chimney);
    for (const wx of [-1.7, 1.7]) {
      const win = new THREE.Mesh(houseWindowGeo, windowMat);
      win.position.set(wx, 2.2, 2.51);
      c.add(win);
    }
    const door = new THREE.Mesh(houseDoorGeo, doorMat);
    door.position.set(0, 1.0, 2.51);
    c.add(door);
    track(c);
    colliders.push({ x, z, r: 4.6 });
  }

  // ——— The big candy-cane arch at the entrance (south, +z). ———
  const archPoleGeo = makeGeo(new THREE.CylinderGeometry(0.35, 0.35, 6.5, 12));
  const archTopGeo = makeGeo(new THREE.TorusGeometry(3, 0.35, 10, 24, Math.PI));
  const archPoleMat = makeMat({ map: caneTex, roughness: 0.6, metalness: 0 });
  for (const sx of [-3, 3]) {
    const pole = new THREE.Mesh(archPoleGeo, archPoleMat);
    pole.position.set(sx, 3.25, 28);
    track(pole);
    colliders.push({ x: sx, z: 28, r: 0.7 });
  }
  const archTop = new THREE.Mesh(archTopGeo, archPoleMat);
  archTop.position.set(0, 6.5, 28);
  track(archTop);
  // Peppermint baubles hanging from the arch.
  const BAUBLE_SURFACES = ['candycane-bauble-red', 'candycane-bauble-blue', 'candycane-bauble-green'];
  const baubleMats = [
    makeMat({ color: 0xff2d55, roughness: 0.3, metalness: 0 }),
    makeMat({ color: 0x2dd4ff, roughness: 0.3, metalness: 0 }),
    makeMat({ color: 0x7dff5e, roughness: 0.3, metalness: 0 }),
  ];
  baubleMats.forEach((m, i) => wireWrap(m, BAUBLE_SURFACES[i]));
  const baubleGeo = makeGeo(new THREE.SphereGeometry(0.35, 12, 10));
  for (let i = 0; i < 5; i++) {
    const bx = -2.4 + i * 1.2;
    const by = 6.5 + Math.sqrt(Math.max(0, 9 - bx * bx)) - 0.9;
    const bauble = new THREE.Mesh(baubleGeo, baubleMats[i % baubleMats.length]);
    bauble.position.set(bx, by, 28);
    track(bauble);
  }

  // ——— Candy-cane lamp posts: striped pole, hook top, warm globe. ———
  const lampPoleGeo = makeGeo(new THREE.CylinderGeometry(0.12, 0.15, 3.4, 10));
  const lampHookGeo = makeGeo(new THREE.TorusGeometry(0.45, 0.1, 8, 14, Math.PI));
  const lampGlobeGeo = makeGeo(new THREE.SphereGeometry(0.32, 12, 10));
  const lampGlobeMat = makeMat({ color: 0xffe6a8, emissive: 0xffc46b, emissiveIntensity: 2.0 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const d = 20 + (i % 2) * 7;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const pole = new THREE.Mesh(lampPoleGeo, archPoleMat);
    pole.position.set(x, 1.7, z);
    track(pole);
    const hook = new THREE.Mesh(lampHookGeo, archPoleMat);
    hook.position.set(x, 3.4, z);
    track(hook);
    const globe = new THREE.Mesh(lampGlobeGeo, lampGlobeMat);
    globe.position.set(x, 3.55, z);
    track(globe);
    colliders.push({ x, z, r: 0.4 });
  }

  // ——— Gumdrop bushes: bright squashed spheres, sugar-bright. ———
  const GUMDROP_SURFACES = ['candycane-gumdrop-pink', 'candycane-gumdrop-blue', 'candycane-gumdrop-green', 'candycane-gumdrop-orange', 'candycane-gumdrop-purple'];
  const gumdropMats = [
    makeMat({ color: 0xff2d78, roughness: 0.35, metalness: 0 }),
    makeMat({ color: 0x2dd4ff, roughness: 0.35, metalness: 0 }),
    makeMat({ color: 0x7dff5e, roughness: 0.35, metalness: 0 }),
    makeMat({ color: 0xffa62d, roughness: 0.35, metalness: 0 }),
    makeMat({ color: 0xb45eff, roughness: 0.35, metalness: 0 }),
  ];
  gumdropMats.forEach((m, i) => wireWrap(m, GUMDROP_SURFACES[i]));
  const gumdropGeo = makeGeo(new THREE.SphereGeometry(1, 14, 10));
  let gumdrops = 0;
  let gumGuard = 0;
  while (gumdrops < 12 && gumGuard < 200) {
    gumGuard += 1;
    const a = rand() * Math.PI * 2;
    const d = 14 + rand() * 40;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(x) < 4 && z > 14) continue;
    if (Math.hypot(x, z) < 9) continue;
    const s = 0.8 + rand() * 0.9;
    const drop = new THREE.Mesh(gumdropGeo, gumdropMats[gumdrops % gumdropMats.length]);
    drop.scale.set(s, s * 0.62, s);
    drop.position.set(x, s * 0.55, z);
    track(drop);
    colliders.push({ x, z, r: 1.1 * s });
    gumdrops += 1;
  }

  // ——— Peppermint paths: red-white discs from the arch to the green. ———
  const pepRedMat = makeMat({ color: 0xe0244a, roughness: 1, metalness: 0 });
  wireWrap(pepRedMat, 'candycane-peppermint-red');
  const pepWhiteMat = makeMat({ color: 0xffffff, roughness: 1, metalness: 0 });
  wireWrap(pepWhiteMat, 'candycane-peppermint-white');
  const pepGeo = makeGeo(new THREE.CircleGeometry(1.3, 20));
  for (let i = 0; i < 9; i++) {
    const disc = new THREE.Mesh(pepGeo, i % 2 === 0 ? pepRedMat : pepWhiteMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(0, 0.02, 26 - i * 3);
    track(disc);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const disc = new THREE.Mesh(pepGeo, i % 2 === 0 ? pepWhiteMat : pepRedMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(Math.cos(a) * 9, 0.02, Math.sin(a) * 9);
    track(disc);
  }

  // ——— Pines with ornaments: eighteen, ringing the village. ———
  const pineMat = makeMat({ color: 0x1d4d2b, roughness: 0.95, metalness: 0 });
  wireWrap(pineMat, 'candycane-pine');
  const trunkMat = makeMat({ color: 0x4a3220, roughness: 0.95, metalness: 0 });
  wireWrap(trunkMat, 'candycane-pine-trunk');
  const trunkGeo = makeGeo(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8));
  const pineGeoA = makeGeo(new THREE.ConeGeometry(2.2, 3.4, 8));
  const pineGeoB = makeGeo(new THREE.ConeGeometry(1.6, 2.8, 8));
  const ornamentGeo = makeGeo(new THREE.SphereGeometry(0.18, 10, 8));
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + rand() * 0.3;
    const d = 78 + rand() * 26;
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
    for (let o = 0; o < 5; o++) {
      const oa = rand() * Math.PI * 2;
      const orr = 1.1 + rand() * 0.8;
      const ornament = new THREE.Mesh(ornamentGeo, baubleMats[(i + o) % baubleMats.length]);
      ornament.position.set(Math.cos(oa) * orr, 2.2 + rand() * 3.2, Math.sin(oa) * orr);
      tree.add(ornament);
    }
    track(tree);
    colliders.push({ x, z, r: 1.4 * s });
  }

  // ——— Falling snow over the village (always — it is a snow village). ———
  const snowRand = mulberry32(20261212);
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
    x: 3,
    z: 22,
    yaw: yawFacing(3, 22, 0, 34),
  });

  scene.add(group);
  scene.fog = new THREE.Fog(0x3d1f5e, 70, 260);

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
  };
}
