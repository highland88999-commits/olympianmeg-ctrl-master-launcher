// components/snowman-village/SnowmanVillageWorld.jsx — the Snowman
// Village (Merlin, Dec 1, 2026): a walkable Christmas village built in
// procedural CGI, no models, no video. A snowy green ringed by
// snowmen, cottages with warm windows, lamp posts, pines, and one big
// chief snowman in the middle — dusk blue sky, falling snow.
//
// Builder pattern (PlutoWorld): buildSnowmanVillageWorld(THREE, scene)
// adds the world and returns { colliders, groundHeight, snow, dispose }.
// The village floor is flat (groundHeight is 0 everywhere); the
// colliders are the snowmen, cottages, lamps and pines — the walker
// walks around them, never through them. Unbounded: the snowy plain
// runs on past the village (the no-barriers law).

import { mulberry32 } from '@/lib/fortress/pluto';
import { wireWrapTexture } from '@/lib/hub/wrap-textures';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Village layout seed — the snowmen stand in the same places every visit. */
const VILLAGE_SEED = 20261208;
/** Snowfall flakes over the village. */
const SNOW_COUNT = 400;

export function buildSnowmanVillageWorld(THREE, scene) {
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

  // Hub graphics (Dec 8, 2026): the snowman wraps — loaded with a
  // TextureLoader (this builds imperatively) and applied when they
  // land; plain colours meanwhile, never a hole. One shared material
  // per wrap so each graphic loads once.
  const wrapLoader = new THREE.TextureLoader();
  const wireWrap = (material, surface) => wireWrapTexture(THREE, wrapLoader, material, surface);

  // ——— Light: dusk blue ambient, a cold moon, warm lamps. ———
  group.add(new THREE.AmbientLight(0x8fa8cc, 0.8));
  const moon = new THREE.DirectionalLight(0xcfe4ff, 1.1);
  moon.position.set(40, 80, -30);
  group.add(moon);
  const warmA = new THREE.PointLight(0xffc46b, 30, 26, 1.6);
  warmA.position.set(6, 4, 6);
  group.add(warmA);
  const warmB = new THREE.PointLight(0xffc46b, 30, 26, 1.6);
  warmB.position.set(-7, 4, -6);
  group.add(warmB);

  // ——— The sky: a dusk dome, deep blue up top, pink at the horizon. ———
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#060d24');
  skyGrad.addColorStop(0.55, '#12294f');
  skyGrad.addColorStop(0.8, '#3a4a72');
  skyGrad.addColorStop(1, '#c96a5e');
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
  const groundMat = makeMat({ color: 0xe8f2ff, roughness: 0.95, metalness: 0 });
  wireWrap(groundMat, 'snowman-snow-ground');
  const ground = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(130, 48)),
    groundMat,
  );
  ground.rotation.x = -Math.PI / 2;
  track(ground);
  for (let i = 0; i < 10; i++) {
    const a = rand() * Math.PI * 2;
    const d = 30 + rand() * 80;
    const moundMat = makeMat({ color: 0xdfeeff, roughness: 1, metalness: 0 });
    wireWrap(moundMat, 'snowman-snow-mounds');
    const mound = new THREE.Mesh(
      makeGeo(new THREE.SphereGeometry(4 + rand() * 7, 16, 10)),
      moundMat,
    );
    mound.scale.y = 0.22;
    mound.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    track(mound);
  }

  // ——— Shared snowman parts (unit scale; each snowman scales its group). ———
  const snowMat = makeMat({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  wireWrap(snowMat, 'snowman-body');
  const coalMat = makeMat({ color: 0x141414, roughness: 0.6, metalness: 0 });
  wireWrap(coalMat, 'snowman-coal-eyes');
  const carrotMat = makeMat({ color: 0xff7a1a, roughness: 0.5, metalness: 0 });
  wireWrap(carrotMat, 'snowman-carrot');
  const woodMat = makeMat({ color: 0x6b4423, roughness: 0.9, metalness: 0 });
  wireWrap(woodMat, 'snowman-stick-arms');
  const hatMat = makeMat({ color: 0x1a1a1a, roughness: 0.5, metalness: 0 });
  wireWrap(hatMat, 'snowman-hat');
  // Scarves: one near-white graphic, tinted per scarf colour.
  const SCARF_SURFACES = ['snowman-scarf-red', 'snowman-scarf-green', 'snowman-scarf-blue'];
  const scarfMats = [
    makeMat({ color: 0xd23b2e, roughness: 0.85, metalness: 0 }),
    makeMat({ color: 0x2e7d46, roughness: 0.85, metalness: 0 }),
    makeMat({ color: 0x2456c9, roughness: 0.85, metalness: 0 }),
  ];
  scarfMats.forEach((m, i) => wireWrap(m, SCARF_SURFACES[i]));
  const ballGeo = (r) => makeGeo(new THREE.SphereGeometry(r, 20, 16));
  const eyeGeo = makeGeo(new THREE.SphereGeometry(0.09, 10, 8));
  const noseGeo = makeGeo(new THREE.ConeGeometry(0.12, 0.55, 8));
  const buttonGeo = makeGeo(new THREE.SphereGeometry(0.08, 10, 8));
  const armGeo = makeGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6));
  const scarfGeo = makeGeo(new THREE.TorusGeometry(0.6, 0.14, 8, 20));
  const hatTopGeo = makeGeo(new THREE.CylinderGeometry(0.42, 0.45, 0.55, 14));
  const hatBrimGeo = makeGeo(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 14));

  /** One snowman at unit scale (4.4 tall): three balls, coal eyes,
   * carrot nose, buttons, stick arms, a scarf, a top hat. Faces +z. */
  function makeSnowman(scarfMat) {
    const g = new THREE.Group();
    const bottom = new THREE.Mesh(ballGeo(1.1), snowMat);
    bottom.position.y = 1.1;
    g.add(bottom);
    const mid = new THREE.Mesh(ballGeo(0.8), snowMat);
    mid.position.y = 2.75;
    g.add(mid);
    const head = new THREE.Mesh(ballGeo(0.55), snowMat);
    head.position.y = 3.9;
    g.add(head);
    for (const sx of [-0.2, 0.2]) {
      const eye = new THREE.Mesh(eyeGeo, coalMat);
      eye.position.set(sx, 4.02, 0.48);
      g.add(eye);
    }
    const nose = new THREE.Mesh(noseGeo, carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.88, 0.75);
    g.add(nose);
    for (const by of [2.6, 2.95, 3.3]) {
      const button = new THREE.Mesh(buttonGeo, coalMat);
      button.position.set(0, by, 0.78);
      g.add(button);
    }
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, woodMat);
      arm.position.set(s * 1.15, 2.9, 0);
      arm.rotation.z = s * -1.1;
      g.add(arm);
    }
    const scarf = new THREE.Mesh(scarfGeo, scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 3.32;
    g.add(scarf);
    const hatTop = new THREE.Mesh(hatTopGeo, hatMat);
    hatTop.position.y = 4.65;
    g.add(hatTop);
    const hatBrim = new THREE.Mesh(hatBrimGeo, hatMat);
    hatBrim.position.y = 4.4;
    g.add(hatBrim);
    return g;
  }

  // The chief: the big snowman in the middle of the green, facing the
  // spawn path (south, +z) in a red scarf.
  const chief = makeSnowman(scarfMats[0]);
  chief.scale.setScalar(1.5);
  chief.position.set(0, 0, 0);
  track(chief);
  colliders.push({ x: 0, z: 0, r: 2.1 });

  // The villagers: twelve snowmen ringing the green, clear of the
  // spawn lane (|x| < 4, z > 16) so the walker arrives unobstructed.
  let placed = 0;
  let guard = 0;
  while (placed < 12 && guard < 200) {
    guard += 1;
    const a = rand() * Math.PI * 2;
    const d = 12 + rand() * 42;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(x) < 4 && z > 14) continue;
    if (Math.hypot(x, z) < 9) continue;
    const s = 0.8 + rand() * 0.5;
    const man = makeSnowman(scarfMats[placed % scarfMats.length]);
    man.scale.setScalar(s);
    man.position.set(x, 0, z);
    man.rotation.y = rand() * Math.PI * 2;
    track(man);
    colliders.push({ x, z, r: 1.4 * s });
    placed += 1;
  }

  // ——— Cottages: six snow cottages around the green, warm windows. ———
  const wallMat = makeMat({ color: 0xf4ede0, roughness: 0.9, metalness: 0 });
  wireWrap(wallMat, 'snowman-cottage-wall');
  const roofMat = makeMat({ color: 0xb8442e, roughness: 0.85, metalness: 0 });
  wireWrap(roofMat, 'snowman-cottage-roof');
  const windowMat = makeMat({ color: 0xffc46b, emissive: 0xffb347, emissiveIntensity: 1.4 });
  const doorMat = makeMat({ color: 0x5a3a1e, roughness: 0.9, metalness: 0 });
  wireWrap(doorMat, 'snowman-cottage-door');
  const cottageWallGeo = makeGeo(new THREE.BoxGeometry(6, 4, 5));
  const cottageRoofGeo = makeGeo(new THREE.ConeGeometry(4.8, 2.8, 4));
  const cottageChimneyGeo = makeGeo(new THREE.BoxGeometry(0.7, 1.6, 0.7));
  const cottageWindowGeo = makeGeo(new THREE.PlaneGeometry(0.9, 1.1));
  const cottageDoorGeo = makeGeo(new THREE.PlaneGeometry(1.1, 2.0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const d = 62 + (i % 2) * 8;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = -a + Math.PI / 2;
    const walls = new THREE.Mesh(cottageWallGeo, wallMat);
    walls.position.y = 2;
    c.add(walls);
    const roof = new THREE.Mesh(cottageRoofGeo, roofMat);
    roof.position.y = 5.4;
    roof.rotation.y = Math.PI / 4;
    c.add(roof);
    const chimney = new THREE.Mesh(cottageChimneyGeo, wallMat);
    chimney.position.set(1.6, 6.2, 0);
    c.add(chimney);
    for (const wx of [-1.7, 1.7]) {
      const win = new THREE.Mesh(cottageWindowGeo, windowMat);
      win.position.set(wx, 2.2, 2.51);
      c.add(win);
    }
    const door = new THREE.Mesh(cottageDoorGeo, doorMat);
    door.position.set(0, 1.0, 2.51);
    c.add(door);
    track(c);
    colliders.push({ x, z, r: 4.6 });
  }

  // ——— Lamp posts: eight, warm globes, around the green. ———
  const poleMat = makeMat({ color: 0x2a2a2a, roughness: 0.6, metalness: 0.4 });
  const lampMat = makeMat({ color: 0xffe6a8, emissive: 0xffc46b, emissiveIntensity: 2.0 });
  const poleGeo = makeGeo(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 8));
  const lampGeo = makeGeo(new THREE.SphereGeometry(0.32, 12, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const d = 20 + (i % 2) * 7;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 1.7, z);
    track(pole);
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(x, 3.55, z);
    track(lamp);
    colliders.push({ x, z, r: 0.4 });
  }

  // ——— Pines: eighteen, ringing the village. ———
  const pineMat = makeMat({ color: 0x1d4d2b, roughness: 0.95, metalness: 0 });
  wireWrap(pineMat, 'snowman-pine');
  const trunkMat = makeMat({ color: 0x4a3220, roughness: 0.95, metalness: 0 });
  wireWrap(trunkMat, 'snowman-pine-trunk');
  const trunkGeo = makeGeo(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8));
  const pineGeoA = makeGeo(new THREE.ConeGeometry(2.2, 3.4, 8));
  const pineGeoB = makeGeo(new THREE.ConeGeometry(1.6, 2.8, 8));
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
    track(tree);
    colliders.push({ x, z, r: 1.4 * s });
  }

  // ——— Packed-snow paths: spawn to the green, and around it. ———
  const pathMat = makeMat({ color: 0xd7e6f5, roughness: 1, metalness: 0 });
  wireWrap(pathMat, 'snowman-path');
  for (const [px, pz, pr] of [[0, 20, 3.2], [0, 8, 3.2], [0, 0, 9], [14, 4, 2.4], [-14, 4, 2.4]]) {
    const path = new THREE.Mesh(makeGeo(new THREE.CircleGeometry(pr, 24)), pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(px, 0.02, pz);
    track(path);
  }

  // ——— Falling snow over the village (always — it is a snow village). ———
  const snowRand = mulberry32(20261209);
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
    z: 18,
    yaw: yawFacing(3, 18, 0, 30),
  });

  scene.add(group);
  scene.fog = new THREE.Fog(0x12294f, 70, 260);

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
