// components/christmas-market/ChristmasMarketWorld.jsx — the Christmas
// Market (Merlin, Dec 1, 2026): a walkable Christmas market built in
// procedural CGI, no models, no video. Two rows of gift stalls with
// striped awnings and goods on the counters, string lights strung
// across the aisle between them, a big ornamented Christmas tree in
// the middle with a gold star, lamp posts, pines at the edges —
// dusk sky, falling snow.
//
// Builder pattern (PlutoWorld): buildChristmasMarketWorld(THREE, scene)
// adds the world and returns { colliders, groundHeight, snow, update,
// dispose }. The floor is flat (groundHeight is 0 everywhere); the
// colliders are the tree, stalls and lamps — the walker walks between
// the stalls, never through them. Unbounded: the snowy plain runs on
// past the market (the no-barriers law). update() twinkles the string
// lights; the snow has its own update on the returned snow object.

import { mulberry32 } from '@/lib/fortress/pluto';
import { wireWrapTexture } from '@/lib/hub/wrap-textures';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Market layout seed — the stalls, tree ornaments and lights sit in the same places every visit. */
const MARKET_SEED = 20261211;
/** Snowfall flakes over the market. */
const SNOW_COUNT = 400;
/** Ornaments on the big tree. */
const TREE_ORNAMENTS = 26;

export function buildChristmasMarketWorld(THREE, scene) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(MARKET_SEED);
  const track = (obj) => { group.add(obj); return obj; };
  const makeMat = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeGeo = (g) => { disposables.push(g); return g; };

  // Hub graphics (Dec 8, 2026): the market wraps — loaded with a
  // TextureLoader (this builds imperatively) and applied when they
  // land; plain colours meanwhile, never a hole. One shared material
  // per wrap so each graphic loads once.
  const wrapLoader = new THREE.TextureLoader();
  const wireWrap = (material, surface) => wireWrapTexture(THREE, wrapLoader, material, surface);

  // ——— Light: dusk blue ambient, a cold moon, warm glow from the tree and lamps. ———
  group.add(new THREE.AmbientLight(0x8fa8cc, 0.75));
  const moon = new THREE.DirectionalLight(0xcfe4ff, 1.0);
  moon.position.set(40, 80, -30);
  group.add(moon);
  const treeGlow = new THREE.PointLight(0xffc46b, 40, 30, 1.6);
  treeGlow.position.set(0, 5, 0);
  group.add(treeGlow);
  const lampGlowA = new THREE.PointLight(0xffc46b, 26, 22, 1.6);
  lampGlowA.position.set(0, 4, 24);
  group.add(lampGlowA);
  const lampGlowB = new THREE.PointLight(0xffc46b, 26, 22, 1.6);
  lampGlowB.position.set(0, 4, -24);
  group.add(lampGlowB);

  // ——— The sky: a dusk dome, deep blue up top, warm rose at the horizon. ———
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#070d26');
  skyGrad.addColorStop(0.55, '#14294f');
  skyGrad.addColorStop(0.8, '#3a4a72');
  skyGrad.addColorStop(1, '#b45a4e');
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

  // ——— The ground: a wide snow field with a packed-snow market square. ———
  const groundMat = makeMat({ color: 0xe8f2ff, roughness: 0.95, metalness: 0 });
  wireWrap(groundMat, 'market-snow-ground');
  const ground = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(150, 48)),
    groundMat,
  );
  ground.rotation.x = -Math.PI / 2;
  track(ground);
  const squareMat = makeMat({ color: 0xd7e6f5, roughness: 1, metalness: 0 });
  wireWrap(squareMat, 'market-ice-rink');
  const square = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(30, 40)),
    squareMat,
  );
  square.rotation.x = -Math.PI / 2;
  square.position.y = 0.02;
  track(square);

  // ——— The big Christmas tree in the middle, ornaments and a gold star. ———
  const treeGreenMat = makeMat({ color: 0x1d5c2e, roughness: 0.95, metalness: 0 });
  wireWrap(treeGreenMat, 'market-tree-green');
  const trunkMat = makeMat({ color: 0x4a3220, roughness: 0.95, metalness: 0 });
  wireWrap(trunkMat, 'market-tree-trunk');
  // The star is a light source — map AND emissiveMap, keeping its
  // gold emissive and 2.2. The ornaments are baubles — one near-white
  // graphic, tinted per colour; emissiveMap at 0.6 so they glow softly.
  const starMat = makeMat({ color: 0xffd34d, emissive: 0xffb300, emissiveIntensity: 2.2 });
  wireWrap(starMat, 'market-tree-star');
  const ORNAMENT_SURFACES = ['market-tree-ornament-red', 'market-tree-ornament-green', 'market-tree-ornament-blue', 'market-tree-ornament-gold', 'market-tree-ornament-pink'];
  const ornamentMats = [
    makeMat({ color: 0xd23b2e, roughness: 0.3, metalness: 0.4 }),
    makeMat({ color: 0x2e7d46, roughness: 0.3, metalness: 0.4 }),
    makeMat({ color: 0x2456c9, roughness: 0.3, metalness: 0.4 }),
    makeMat({ color: 0xffd34d, roughness: 0.3, metalness: 0.5 }),
    makeMat({ color: 0xc93b8a, roughness: 0.3, metalness: 0.4 }),
  ];
  ornamentMats.forEach((m, i) => wireWrap(m, ORNAMENT_SURFACES[i]));
  const tree = new THREE.Group();
  tree.position.set(0, 0, 0);
  const treeTrunk = new THREE.Mesh(makeGeo(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 8)), trunkMat);
  treeTrunk.position.y = 0.8;
  tree.add(treeTrunk);
  const treeConeGeoA = makeGeo(new THREE.ConeGeometry(4.6, 3.6, 10));
  const treeConeGeoB = makeGeo(new THREE.ConeGeometry(3.5, 3.4, 10));
  const treeConeGeoC = makeGeo(new THREE.ConeGeometry(2.4, 3.2, 10));
  const coneA = new THREE.Mesh(treeConeGeoA, treeGreenMat);
  coneA.position.y = 3.2;
  tree.add(coneA);
  const coneB = new THREE.Mesh(treeConeGeoB, treeGreenMat);
  coneB.position.y = 5.6;
  tree.add(coneB);
  const coneC = new THREE.Mesh(treeConeGeoC, treeGreenMat);
  coneC.position.y = 7.8;
  tree.add(coneC);
  const ornamentGeo = makeGeo(new THREE.SphereGeometry(0.22, 10, 8));
  const coneLayers = [
    { y0: 1.8, y1: 4.8, r0: 4.3, r1: 0.6 },
    { y0: 4.4, y1: 7.0, r0: 3.2, r1: 0.5 },
    { y0: 6.6, y1: 9.2, r0: 2.2, r1: 0.4 },
  ];
  for (let i = 0; i < TREE_ORNAMENTS; i++) {
    const layer = coneLayers[i % coneLayers.length];
    const t = rand();
    const y = layer.y0 + t * (layer.y1 - layer.y0);
    const r = layer.r0 + t * (layer.r1 - layer.r0);
    const a = rand() * Math.PI * 2;
    const ornament = new THREE.Mesh(ornamentGeo, ornamentMats[i % ornamentMats.length]);
    ornament.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    tree.add(ornament);
  }
  const star = new THREE.Mesh(makeGeo(new THREE.OctahedronGeometry(0.7)), starMat);
  star.position.y = 10.4;
  star.scale.y = 1.4;
  tree.add(star);
  track(tree);
  colliders.push({ x: 0, z: 0, r: 3.2 });

  // ——— Striped awning texture: red and cream stripes, shared by every stall. ———
  const stripeCanvas = document.createElement('canvas');
  stripeCanvas.width = 128;
  stripeCanvas.height = 64;
  const stripeCtx = stripeCanvas.getContext('2d');
  for (let i = 0; i < 8; i++) {
    stripeCtx.fillStyle = i % 2 === 0 ? '#c93b2e' : '#f7ead2';
    stripeCtx.fillRect(i * 16, 0, 16, 64);
  }
  const stripeTex = new THREE.CanvasTexture(stripeCanvas);
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.wrapT = THREE.RepeatWrapping;
  disposables.push(stripeTex);
  const awningMat = makeMat({ map: stripeTex, roughness: 0.85, metalness: 0 });
  // The awning top already wears its red-and-cream stripe canvas
  // texture — it never gets a graphic. The cream underside and the
  // coloured trim are separate: the underside is a plane under the
  // awning, the trim is the thin edge strip, one colour per stall.
  const awningUndersideMat = makeMat({ color: 0xf7ead2, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  wireWrap(awningUndersideMat, 'market-awning-underside');
  const TRIM_SURFACES = ['market-stall-trim-red', 'market-stall-trim-blue', 'market-stall-trim-green', 'market-stall-trim-gold'];
  const trimMats = [
    makeMat({ color: 0xd23b2e, roughness: 0.8, metalness: 0 }),
    makeMat({ color: 0x2456c9, roughness: 0.8, metalness: 0 }),
    makeMat({ color: 0x2e7d46, roughness: 0.8, metalness: 0 }),
    makeMat({ color: 0xffd34d, roughness: 0.8, metalness: 0 }),
  ];
  trimMats.forEach((m, i) => wireWrap(m, TRIM_SURFACES[i]));

  // ——— Gift stalls: two rows facing each other across the aisle.
  // Each stall: counter, corner posts, striped awning, and goods —
  // ornament spheres, gift boxes with bows, mugs. ———
  const stallWoodMat = makeMat({ color: 0x6b4423, roughness: 0.9, metalness: 0 });
  wireWrap(stallWoodMat, 'market-stall-wood');
  const stallCounterMat = makeMat({ color: 0x8a5a2e, roughness: 0.85, metalness: 0 });
  wireWrap(stallCounterMat, 'market-stall-counter');
  // Gift boxes: one near-white graphic, tinted per box colour.
  const giftMats = [
    makeMat({ color: 0xd23b2e, roughness: 0.6, metalness: 0 }),
    makeMat({ color: 0x2e7d46, roughness: 0.6, metalness: 0 }),
    makeMat({ color: 0x2456c9, roughness: 0.6, metalness: 0 }),
    makeMat({ color: 0xffd34d, roughness: 0.6, metalness: 0 }),
  ];
  giftMats.forEach((m) => wireWrap(m, 'market-gift-box'));
  const bowMat = makeMat({ color: 0xffd34d, roughness: 0.5, metalness: 0.4 });
  wireWrap(bowMat, 'market-bow');
  // Mugs: one near-white graphic, tinted per mug colour.
  const mugMats = [
    makeMat({ color: 0xd23b2e, roughness: 0.5, metalness: 0 }),
    makeMat({ color: 0x2e7d46, roughness: 0.5, metalness: 0 }),
  ];
  mugMats.forEach((m) => wireWrap(m, 'market-mug'));
  const counterGeo = makeGeo(new THREE.BoxGeometry(3.4, 1.1, 1.6));
  const stallPostGeo = makeGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 8));
  const awningGeo = makeGeo(new THREE.PlaneGeometry(4.0, 2.2));
  const awningEdgeGeo = makeGeo(new THREE.BoxGeometry(4.0, 0.08, 0.08));
  const giftBoxGeo = makeGeo(new THREE.BoxGeometry(0.42, 0.42, 0.42));
  const bowGeoA = makeGeo(new THREE.BoxGeometry(0.48, 0.06, 0.12));
  const bowGeoB = makeGeo(new THREE.BoxGeometry(0.12, 0.06, 0.48));
  const mugGeo = makeGeo(new THREE.CylinderGeometry(0.15, 0.13, 0.26, 10));
  const stallOrnamentGeo = makeGeo(new THREE.SphereGeometry(0.19, 10, 8));
  const stallRows = [-9, 9];
  const stallZs = [-15, -5, 5, 15];
  let stallIndex = 0;
  for (const sx of stallRows) {
    for (const sz of stallZs) {
      const stall = new THREE.Group();
      stall.position.set(sx, 0, sz);
      // Face the aisle: west row faces +x, east row faces -x.
      stall.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      const counter = new THREE.Mesh(counterGeo, stallCounterMat);
      counter.position.y = 0.55;
      stall.add(counter);
      for (const px of [-1.55, 1.55]) {
        for (const pz of [-0.7, 0.7]) {
          const post = new THREE.Mesh(stallPostGeo, stallWoodMat);
          post.position.set(px, 1.3, pz);
          stall.add(post);
        }
      }
      const awning = new THREE.Mesh(awningGeo, awningMat);
      awning.position.set(0, 2.75, 0.35);
      awning.rotation.x = -Math.PI / 2 + 0.45;
      stall.add(awning);
      // Cream underside under the awning (was see-through before).
      const awningUnder = new THREE.Mesh(awningGeo, awningUndersideMat);
      awningUnder.position.set(0, 2.73, 0.35);
      awningUnder.rotation.x = -Math.PI / 2 + 0.45;
      stall.add(awningUnder);
      // Coloured trim along the awning's front edge, one colour per stall.
      const awningEdge = new THREE.Mesh(awningEdgeGeo, trimMats[stallIndex % trimMats.length]);
      awningEdge.position.set(0, 2.28, 1.3);
      stall.add(awningEdge);
      stallIndex += 1;
      // Goods on the counter: ornaments, gift boxes, mugs.
      for (let g = 0; g < 5; g++) {
        const ornament = new THREE.Mesh(stallOrnamentGeo, ornamentMats[(g + stallZs.indexOf(sz)) % ornamentMats.length]);
        ornament.position.set(-1.3 + g * 0.65, 1.28, -0.35 + (g % 2) * 0.5);
        stall.add(ornament);
      }
      for (let g = 0; g < 3; g++) {
        const gift = new THREE.Group();
        gift.position.set(-1.1 + g * 1.1, 1.31, 0.45);
        const box = new THREE.Mesh(giftBoxGeo, giftMats[(g + stallRows.indexOf(sx)) % giftMats.length]);
        box.position.y = 0.21;
        gift.add(box);
        const bowA = new THREE.Mesh(bowGeoA, bowMat);
        bowA.position.y = 0.45;
        gift.add(bowA);
        const bowB = new THREE.Mesh(bowGeoB, bowMat);
        bowB.position.y = 0.45;
        gift.add(bowB);
        stall.add(gift);
      }
      for (let g = 0; g < 2; g++) {
        const mug = new THREE.Mesh(mugGeo, mugMats[g % mugMats.length]);
        mug.position.set(0.4 + g * 0.7, 1.23, -0.45);
        stall.add(mug);
      }
      track(stall);
      colliders.push({ x: sx, z: sz, r: 2.6 });
    }
  }

  // ——— String lights: strung across the aisle between facing stalls,
  // and along each row between neighbouring stalls. Bulbs sag on a
  // catenary-ish curve; a thin dark line is the wire. ———
  const bulbGeo = makeGeo(new THREE.SphereGeometry(0.1, 8, 6));
  const BULB_SURFACES = ['market-string-light-red', 'market-string-light-green', 'market-string-light-gold', 'market-string-light-blue'];
  const bulbMats = [
    makeMat({ color: 0xff5a4d, emissive: 0xff2a1a, emissiveIntensity: 1.8 }),
    makeMat({ color: 0x4dff88, emissive: 0x1ad95a, emissiveIntensity: 1.8 }),
    makeMat({ color: 0xffd34d, emissive: 0xffb300, emissiveIntensity: 1.8 }),
    makeMat({ color: 0x6bb8ff, emissive: 0x2a7fff, emissiveIntensity: 1.8 }),
  ];
  bulbMats.forEach((m, i) => wireWrap(m, BULB_SURFACES[i]));
  const wireMat = new THREE.LineBasicMaterial({ color: 0x222222 });
  disposables.push(wireMat);
  function stringLights(x1, y1, z1, x2, y2, z2) {
    const bulbs = 9;
    const pts = [];
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t - Math.sin(Math.PI * t) * 0.8;
      const pz = z1 + (z2 - z1) * t;
      pts.push(new THREE.Vector3(px, py, pz));
      if (i > 0 && i < bulbs) {
        const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
        bulb.position.set(px, py - 0.12, pz);
        track(bulb);
      }
    }
    const wireGeo = makeGeo(new THREE.BufferGeometry().setFromPoints(pts));
    const wire = new THREE.Line(wireGeo, wireMat);
    track(wire);
  }
  for (const sz of stallZs) {
    stringLights(-9, 2.9, sz, 9, 2.9, sz);
  }
  for (const sx of stallRows) {
    for (let i = 0; i < stallZs.length - 1; i++) {
      stringLights(sx, 2.9, stallZs[i], sx, 2.9, stallZs[i + 1]);
    }
  }

  // ——— Lamp posts: four, warm globes, at the market's corners. ———
  const poleMat = makeMat({ color: 0x2a2a2a, roughness: 0.6, metalness: 0.4 });
  const lampMat = makeMat({ color: 0xffe6a8, emissive: 0xffc46b, emissiveIntensity: 2.0 });
  const poleGeo = makeGeo(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 8));
  const lampGeo = makeGeo(new THREE.SphereGeometry(0.32, 12, 10));
  for (const [lx, lz] of [[-6, 24], [6, 24], [-6, -24], [6, -24]]) {
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(lx, 1.7, lz);
    track(pole);
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(lx, 3.55, lz);
    track(lamp);
    colliders.push({ x: lx, z: lz, r: 0.4 });
  }

  // ——— Pines: six, at the market's edges. ———
  const pineMat = makeMat({ color: 0x1d4d2b, roughness: 0.95, metalness: 0 });
  wireWrap(pineMat, 'market-pine');
  const pineTrunkGeo = makeGeo(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8));
  const pineGeoA = makeGeo(new THREE.ConeGeometry(2.2, 3.4, 8));
  const pineGeoB = makeGeo(new THREE.ConeGeometry(1.6, 2.8, 8));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const d = 48 + rand() * 18;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const s = 0.9 + rand() * 0.8;
    const treePine = new THREE.Group();
    treePine.position.set(x, 0, z);
    treePine.scale.setScalar(s);
    const trunk = new THREE.Mesh(pineTrunkGeo, trunkMat);
    trunk.position.y = 0.8;
    treePine.add(trunk);
    const coneA = new THREE.Mesh(pineGeoA, pineMat);
    coneA.position.y = 3.0;
    treePine.add(coneA);
    const coneB = new THREE.Mesh(pineGeoB, pineMat);
    coneB.position.y = 5.0;
    treePine.add(coneB);
    track(treePine);
    colliders.push({ x, z, r: 1.4 * s });
  }

  // ——— Falling snow over the market. ———
  const snowRand = mulberry32(20261214);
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
  scene.fog = new THREE.Fog(0x14294f, 70, 260);

  return {
    colliders,
    groundHeight: () => 0,
    snow,
    returnPortal,
    update(dt, timeS) {
      // The string lights twinkle: each bulb colour breathes in turn.
      for (let i = 0; i < bulbMats.length; i++) {
        bulbMats[i].emissiveIntensity = 1.5 + Math.sin(timeS * 2 + i * 1.7) * 0.6;
      }
    },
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
