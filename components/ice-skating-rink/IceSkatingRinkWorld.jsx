// components/ice-skating-rink/IceSkatingRinkWorld.jsx — the Ice-Skating
// Rink (Merlin, Dec 1, 2026): a frozen lake built in procedural CGI, no
// models, no video. A big glossy ice disc with skate-mark curves, pine
// trees ringing the shore, a warming hut with warm windows, benches,
// and string lights on poles — falling snow over it all.
//
// Builder pattern (PlutoWorld): buildIceSkatingRinkWorld(THREE, scene)
// adds the world and returns { colliders, groundHeight, snow, dispose }.
// The ice is flat (groundHeight is 0 everywhere); the colliders are
// the hut, benches, poles and pines — the walker skates/walks around
// them, never through them. Unbounded: the frozen lake and the snowy
// shore run on past the rink (the no-barriers law).

import { mulberry32 } from '@/lib/fortress/pluto';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Rink layout seed — the trees and benches stand in the same places every visit. */
const RINK_SEED = 20261212;
/** Snowfall flakes over the lake. */
const SNOW_COUNT = 500;

export function buildIceSkatingRinkWorld(THREE, scene) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(RINK_SEED);
  const track = (obj) => { group.add(obj); return obj; };
  const makeMat = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeGeo = (g) => { disposables.push(g); return g; };

  // ——— Light: cold moonlight, warm hut glow, soft dusk ambient. ———
  group.add(new THREE.AmbientLight(0x9fb4d8, 0.7));
  const moon = new THREE.DirectionalLight(0xd6e6ff, 1.2);
  moon.position.set(40, 80, -30);
  group.add(moon);
  const hutLight = new THREE.PointLight(0xffc46b, 50, 30, 1.6);
  hutLight.position.set(30, 3.5, 30);
  group.add(hutLight);
  const rinkLight = new THREE.PointLight(0xfff2cc, 25, 40, 1.6);
  rinkLight.position.set(0, 8, 0);
  group.add(rinkLight);

  // ——— The sky: a dusk dome, deep blue up top, rose at the horizon. ———
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#050c22');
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

  // ——— The ground: snow on the shore, glossy ice on the lake. ———
  const snowGround = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(130, 48)),
    makeMat({ color: 0xe8f2ff, roughness: 0.95, metalness: 0 }),
  );
  snowGround.rotation.x = -Math.PI / 2;
  track(snowGround);
  const ice = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(45, 64)),
    makeMat({ color: 0xaadcf0, roughness: 0.08, metalness: 0.05 }),
  );
  ice.rotation.x = -Math.PI / 2;
  ice.position.y = 0.02;
  track(ice);
  // A pale rim where the ice meets the snow.
  const rim = new THREE.Mesh(
    makeGeo(new THREE.TorusGeometry(45, 0.35, 8, 64)),
    makeMat({ color: 0xffffff, roughness: 0.9, metalness: 0 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  track(rim);

  // ——— Skate-mark curves on the ice: thin pale arcs, laid flat. ———
  const markMat = makeMat({ color: 0xe6f6ff, roughness: 0.3, metalness: 0 });
  for (let i = 0; i < 16; i++) {
    const r = 4 + rand() * 36;
    const start = rand() * Math.PI * 2;
    const arc = 0.6 + rand() * 1.8;
    const mark = new THREE.Mesh(
      makeGeo(new THREE.TorusGeometry(r, 0.09, 6, 48, arc)),
      markMat,
    );
    mark.rotation.x = Math.PI / 2;
    mark.rotation.z = start;
    mark.position.y = 0.05;
    track(mark);
  }
  // A centre circle, painted on the ice.
  const centreRing = new THREE.Mesh(
    makeGeo(new THREE.TorusGeometry(6, 0.25, 6, 48)),
    makeMat({ color: 0xffffff, roughness: 0.4, metalness: 0 }),
  );
  centreRing.rotation.x = Math.PI / 2;
  centreRing.position.y = 0.05;
  track(centreRing);

  // ——— Pine trees ringing the shore. ———
  const pineMat = makeMat({ color: 0x1d4d2b, roughness: 0.95, metalness: 0 });
  const trunkMat = makeMat({ color: 0x4a3220, roughness: 0.95, metalness: 0 });
  const trunkGeo = makeGeo(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8));
  const pineGeoA = makeGeo(new THREE.ConeGeometry(2.2, 3.4, 8));
  const pineGeoB = makeGeo(new THREE.ConeGeometry(1.6, 2.8, 8));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rand() * 0.25;
    const d = 52 + rand() * 22;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    // Keep the spawn lane (|x| < 4, z > 44) and the hut clear.
    if (Math.abs(x) < 5 && z > 42) continue;
    if (Math.hypot(x - 30, z - 30) < 10) continue;
    const s = 0.9 + rand() * 1.0;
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
  // Snow-dusted drift mounds on the shore.
  for (let i = 0; i < 8; i++) {
    const a = rand() * Math.PI * 2;
    const d = 55 + rand() * 50;
    const mound = new THREE.Mesh(
      makeGeo(new THREE.SphereGeometry(4 + rand() * 6, 16, 10)),
      makeMat({ color: 0xdfeeff, roughness: 1, metalness: 0 }),
    );
    mound.scale.y = 0.22;
    mound.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    track(mound);
  }

  // ——— The warming hut: a small cottage on the shore, warm windows. ———
  const wallMat = makeMat({ color: 0xf4ede0, roughness: 0.9, metalness: 0 });
  const roofMat = makeMat({ color: 0xb8442e, roughness: 0.85, metalness: 0 });
  const windowMat = makeMat({ color: 0xffc46b, emissive: 0xffb347, emissiveIntensity: 1.6 });
  const doorMat = makeMat({ color: 0x5a3a1e, roughness: 0.9, metalness: 0 });
  const hut = new THREE.Group();
  hut.position.set(30, 0, 30);
  hut.rotation.y = -Math.PI / 4 - Math.PI / 2;
  const hutWalls = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(7, 4.2, 6)), wallMat);
  hutWalls.position.y = 2.1;
  hut.add(hutWalls);
  const hutRoof = new THREE.Mesh(makeGeo(new THREE.ConeGeometry(5.6, 3.0, 4)), roofMat);
  hutRoof.position.y = 5.7;
  hutRoof.rotation.y = Math.PI / 4;
  hut.add(hutRoof);
  const hutChimney = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.8, 1.8, 0.8)), wallMat);
  hutChimney.position.set(2, 6.6, 0);
  hut.add(hutChimney);
  const hutWindowGeo = makeGeo(new THREE.PlaneGeometry(1.0, 1.2));
  for (const wx of [-2, 2]) {
    const win = new THREE.Mesh(hutWindowGeo, windowMat);
    win.position.set(wx, 2.3, 3.01);
    hut.add(win);
  }
  const hutDoor = new THREE.Mesh(makeGeo(new THREE.PlaneGeometry(1.2, 2.2)), doorMat);
  hutDoor.position.set(0, 1.1, 3.01);
  hut.add(hutDoor);
  // A little porch light over the hut door.
  const porchMat = makeMat({ color: 0xffe6a8, emissive: 0xffc46b, emissiveIntensity: 2.0 });
  const porch = new THREE.Mesh(makeGeo(new THREE.SphereGeometry(0.25, 10, 8)), porchMat);
  porch.position.set(0, 2.8, 3.15);
  hut.add(porch);
  track(hut);
  colliders.push({ x: 30, z: 30, r: 5.2 });

  // ——— Benches around the rink edge, for lacing up. ———
  const benchWoodMat = makeMat({ color: 0x8a5a30, roughness: 0.85, metalness: 0 });
  const benchSeatGeo = makeGeo(new THREE.BoxGeometry(3, 0.18, 0.9));
  const benchBackGeo = makeGeo(new THREE.BoxGeometry(3, 0.9, 0.15));
  const benchLegGeo = makeGeo(new THREE.BoxGeometry(0.18, 0.7, 0.18));
  const benchSpots = [
    [0, -48, 0], [-42, -20, Math.PI / 3], [42, -20, -Math.PI / 3],
    [-42, 24, Math.PI / 2.2], [42, 24, -Math.PI / 2.2],
  ];
  for (const [bx, bz, brot] of benchSpots) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = brot;
    const seat = new THREE.Mesh(benchSeatGeo, benchWoodMat);
    seat.position.y = 0.75;
    bench.add(seat);
    const back = new THREE.Mesh(benchBackGeo, benchWoodMat);
    back.position.set(0, 1.3, -0.4);
    bench.add(back);
    for (const lx of [-1.3, 1.3]) {
      for (const lz of [-0.3, 0.3]) {
        const leg = new THREE.Mesh(benchLegGeo, benchWoodMat);
        leg.position.set(lx, 0.35, lz);
        bench.add(leg);
      }
    }
    track(bench);
    colliders.push({ x: bx, z: bz, r: 1.9 });
  }

  // ——— String lights on poles around the rink: poles, a sagging wire,
  // and a row of warm bulb spheres hanging between each pair. ———
  const poleMat = makeMat({ color: 0x2a2a2a, roughness: 0.6, metalness: 0.4 });
  const bulbMats = [
    makeMat({ color: 0xffe6a8, emissive: 0xffc46b, emissiveIntensity: 2.0 }),
    makeMat({ color: 0xff9d9d, emissive: 0xff5a4a, emissiveIntensity: 2.0 }),
    makeMat({ color: 0x9dc8ff, emissive: 0x4a8cff, emissiveIntensity: 2.0 }),
    makeMat({ color: 0xa8e6a8, emissive: 0x4ac94a, emissiveIntensity: 2.0 }),
  ];
  const poleGeo = makeGeo(new THREE.CylinderGeometry(0.09, 0.12, 4.2, 8));
  const bulbGeo = makeGeo(new THREE.SphereGeometry(0.16, 10, 8));
  const wireMat = makeMat({ color: 0x111111, roughness: 0.8, metalness: 0 });
  const poleSpots = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const x = Math.cos(a) * 49;
    const z = Math.sin(a) * 49;
    poleSpots.push([x, z]);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 2.1, z);
    track(pole);
    colliders.push({ x, z, r: 0.4 });
  }
  for (let i = 0; i < poleSpots.length; i++) {
    const [x0, z0] = poleSpots[i];
    const [x1, z1] = poleSpots[(i + 1) % poleSpots.length];
    const steps = 9;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const sag = Math.sin(t * Math.PI) * 0.9;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      const by = 4.1 - sag;
      const bulb = new THREE.Mesh(bulbGeo, bulbMats[s % bulbMats.length]);
      bulb.position.set(bx, by, bz);
      track(bulb);
    }
    // The wire itself, as a thin sagging tube between the pole tops.
    const midX = (x0 + x1) / 2;
    const midZ = (z0 + z1) / 2;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const wire = new THREE.Mesh(makeGeo(new THREE.CylinderGeometry(0.03, 0.03, len, 5)), wireMat);
    wire.position.set(midX, 3.75, midZ);
    wire.rotation.z = Math.PI / 2;
    wire.rotation.y = -Math.atan2(dz, dx);
    track(wire);
  }

  // ——— A pair of skates left on the ice, and a snowman watching the rink. ———
  const skateMat = makeMat({ color: 0xdddddd, roughness: 0.3, metalness: 0.6 });
  const bladeMat = makeMat({ color: 0xbbbbbb, roughness: 0.2, metalness: 0.8 });
  for (const [sx, sz, srot] of [[-3, 6, 0.3], [-2.2, 6.4, -0.2]]) {
    const skate = new THREE.Group();
    skate.position.set(sx, 0.05, sz);
    skate.rotation.y = srot;
    const boot = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.35, 0.4, 0.9)), skateMat);
    boot.position.y = 0.3;
    skate.add(boot);
    const blade = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.04, 0.15, 0.95)), bladeMat);
    blade.position.y = 0.08;
    skate.add(blade);
    track(skate);
  }
  const snowMat = makeMat({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const coalMat = makeMat({ color: 0x141414, roughness: 0.6, metalness: 0 });
  const watchman = new THREE.Group();
  watchman.position.set(-48, 0, 38);
  watchman.rotation.y = Math.PI / 4;
  const wBottom = new THREE.Mesh(makeGeo(new THREE.SphereGeometry(1.1, 18, 14)), snowMat);
  wBottom.position.y = 1.1;
  watchman.add(wBottom);
  const wMid = new THREE.Mesh(makeGeo(new THREE.SphereGeometry(0.8, 18, 14)), snowMat);
  wMid.position.y = 2.75;
  watchman.add(wMid);
  const wHead = new THREE.Mesh(makeGeo(new THREE.SphereGeometry(0.55, 18, 14)), snowMat);
  wHead.position.y = 3.9;
  watchman.add(wHead);
  const wEyeGeo = makeGeo(new THREE.SphereGeometry(0.09, 10, 8));
  for (const ex of [-0.2, 0.2]) {
    const eye = new THREE.Mesh(wEyeGeo, coalMat);
    eye.position.set(ex, 4.02, 0.48);
    watchman.add(eye);
  }
  const wScarf = new THREE.Mesh(
    makeGeo(new THREE.TorusGeometry(0.6, 0.14, 8, 20)),
    makeMat({ color: 0xd23b2e, roughness: 0.85, metalness: 0 }),
  );
  wScarf.rotation.x = Math.PI / 2;
  wScarf.position.y = 3.32;
  watchman.add(wScarf);
  track(watchman);
  colliders.push({ x: -48, z: 38, r: 1.6 });

  // ——— Falling snow over the lake. ———
  const snowRand = mulberry32(20261213);
  const positions = new Float32Array(SNOW_COUNT * 3);
  const speeds = new Float32Array(SNOW_COUNT);
  const phases = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    positions[i * 3] = (snowRand() - 0.5) * 180;
    positions[i * 3 + 1] = snowRand() * 45;
    positions[i * 3 + 2] = (snowRand() - 0.5) * 180;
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
    z: 40,
    yaw: yawFacing(3, 40, 0, 52),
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
