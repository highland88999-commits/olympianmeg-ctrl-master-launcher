// components/sleigh-ride/SleighRideWorld.jsx — the Sleigh Ride (Merlin,
// Dec 1, 2026): a guided sleigh ride over snowy mountains in
// procedural CGI, no models, no video. A red-and-gold sleigh waits
// parked at a snowy station platform; the RIDE orb sends it along a
// closed loop over procedural mountain cones with snow caps, a frozen
// lake and pine valleys below, under a starry night sky with falling
// snow.
//
// Builder pattern (PlutoWorld): buildSleighRideWorld(THREE, scene)
// adds the world and returns { colliders, groundHeight, snow, sleigh,
// rideCurve, rideLength, sleighCollider, poseSleigh, dispose }.
// The station floor is flat (groundHeight is 0 everywhere); the
// colliders are the sign post, the parked sleigh, the pines and the
// mountain bases — the walker walks around them, never through them.
// Unbounded: the snowy plain runs on past the station (the
// no-barriers law). The mountains are far scenery; their colliders
// keep a walker who hikes out to them from walking through a slope.
// poseSleigh(t) parks the sleigh on the ride curve at 0..1 and
// returns the point + tangent so the page can drive the follow camera.
// sleighCollider is the live collider object for the sleigh — the
// page keeps its x/z on the sleigh each frame.

import { mulberry32 } from '@/lib/fortress/pluto';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Realm layout seed — the mountains stand in the same places every visit. */
const RIDE_SEED = 20261213;
/** Snowfall flakes over the station and the mountains. */
const SNOW_COUNT = 500;
/** Stars in the night sky. */
const STAR_COUNT = 300;
/** The ride cruises at about 12 m/s over the mountains. */
const RIDE_SPEED = 12;

export function buildSleighRideWorld(THREE, scene) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(RIDE_SEED);
  const track = (obj) => { group.add(obj); return obj; };
  const makeMat = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeGeo = (g) => { disposables.push(g); return g; };

  // ——— Light: starry-night ambient, a bright moon, warm station lamps. ———
  group.add(new THREE.AmbientLight(0x8fa8cc, 0.7));
  const moon = new THREE.DirectionalLight(0xd6e6ff, 1.2);
  moon.position.set(60, 100, -40);
  group.add(moon);
  const stationLight = new THREE.PointLight(0xffc46b, 40, 30, 1.6);
  stationLight.position.set(0, 5, 0);
  group.add(stationLight);

  // ——— The sky: a night dome, near-black up top, blue at the horizon. ———
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#02040f');
  skyGrad.addColorStop(0.55, '#0a1a3d');
  skyGrad.addColorStop(0.8, '#1d3a66');
  skyGrad.addColorStop(1, '#4a6a94');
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

  // ——— Stars: small white points pinned to the dome. ———
  const starRand = mulberry32(20261214);
  const starPositions = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const a = starRand() * Math.PI * 2;
    const e = 0.15 + starRand() * 1.2;
    const r = 300;
    starPositions[i * 3] = Math.cos(a) * Math.cos(e) * r;
    starPositions[i * 3 + 1] = Math.sin(e) * r;
    starPositions[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  const starGeo = makeGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff, size: 1.4, transparent: true, opacity: 0.9,
    sizeAttenuation: false, depthWrite: false, fog: false,
  });
  disposables.push(starMat);
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  track(stars);

  // ——— The ground: a wide snow field with soft drift mounds. ———
  const ground = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(260, 48)),
    makeMat({ color: 0xe8f2ff, roughness: 0.95, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  track(ground);
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2;
    const d = 20 + rand() * 60;
    const mound = new THREE.Mesh(
      makeGeo(new THREE.SphereGeometry(4 + rand() * 7, 16, 10)),
      makeMat({ color: 0xdfeeff, roughness: 1, metalness: 0 }),
    );
    mound.scale.y = 0.22;
    mound.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    track(mound);
  }

  // ——— The station: a snow-covered platform and a sign. ———
  const platformMat = makeMat({ color: 0xf4ede0, roughness: 0.9, metalness: 0 });
  const platform = new THREE.Mesh(makeGeo(new THREE.CircleGeometry(8, 32)), platformMat);
  platform.rotation.x = -Math.PI / 2;
  platform.position.y = 0.03;
  track(platform);
  const platformRim = new THREE.Mesh(
    makeGeo(new THREE.TorusGeometry(8, 0.18, 8, 40)),
    makeMat({ color: 0xd4af37, roughness: 0.5, metalness: 0.6 }),
  );
  platformRim.rotation.x = Math.PI / 2;
  platformRim.position.y = 0.05;
  track(platformRim);
  // Sign: a post and a board that reads SLEIGH RIDE.
  const signPostMat = makeMat({ color: 0x4a3220, roughness: 0.95, metalness: 0 });
  const signPost = new THREE.Mesh(makeGeo(new THREE.CylinderGeometry(0.12, 0.15, 3.2, 8)), signPostMat);
  signPost.position.set(4.5, 1.6, -3.5);
  track(signPost);
  colliders.push({ x: 4.5, z: -3.5, r: 0.5 });
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 192;
  const signCtx = signCanvas.getContext('2d');
  signCtx.fillStyle = '#5a1a1a';
  signCtx.fillRect(0, 0, 512, 192);
  signCtx.strokeStyle = '#d4af37';
  signCtx.lineWidth = 10;
  signCtx.strokeRect(8, 8, 496, 176);
  signCtx.fillStyle = '#ffe9b0';
  signCtx.font = 'bold 64px sans-serif';
  signCtx.textAlign = 'center';
  signCtx.textBaseline = 'middle';
  signCtx.fillText('SLEIGH RIDE', 256, 82);
  signCtx.font = 'bold 30px sans-serif';
  signCtx.fillText('★ TAP RIDE TO FLY ★', 256, 148);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(signTex);
  const signBoard = new THREE.Mesh(
    makeGeo(new THREE.BoxGeometry(3.4, 1.3, 0.12)),
    makeMat({ map: signTex, roughness: 0.85, metalness: 0 }),
  );
  signBoard.position.set(4.5, 3.2, -3.5);
  signBoard.rotation.y = -Math.PI / 4;
  track(signBoard);
  // Station lamps: two warm globes on posts.
  const lampMat = makeMat({ color: 0xffe6a8, emissive: 0xffc46b, emissiveIntensity: 2.0 });
  const lampPoleGeo = makeGeo(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 8));
  const lampGlobeGeo = makeGeo(new THREE.SphereGeometry(0.32, 12, 10));
  for (const [lx, lz] of [[-5, -4], [5, 4]]) {
    const pole = new THREE.Mesh(lampPoleGeo, signPostMat);
    pole.position.set(lx, 1.7, lz);
    track(pole);
    const globe = new THREE.Mesh(lampGlobeGeo, lampMat);
    globe.position.set(lx, 3.55, lz);
    track(globe);
    colliders.push({ x: lx, z: lz, r: 0.4 });
  }

  // ——— The sleigh: red bench and back rail, gold trim, curved runners. ———
  const sleighRedMat = makeMat({ color: 0xc0202e, roughness: 0.45, metalness: 0.1 });
  const goldMat = makeMat({ color: 0xd4af37, roughness: 0.35, metalness: 0.7 });
  const darkWoodMat = makeMat({ color: 0x3a2418, roughness: 0.9, metalness: 0 });
  const sleigh = new THREE.Group();
  const runnerGeo = makeGeo(new THREE.TorusGeometry(1.7, 0.09, 8, 20, Math.PI * 0.85));
  for (const sx of [-0.75, 0.75]) {
    const runner = new THREE.Mesh(runnerGeo, goldMat);
    // Torus arc in the ZY plane: curls up at the front (+z).
    runner.rotation.y = Math.PI / 2;
    runner.rotation.x = Math.PI * 0.075;
    runner.position.set(sx, 0.35, -0.15);
    sleigh.add(runner);
  }
  const runnerBarGeo = makeGeo(new THREE.BoxGeometry(0.1, 0.1, 2.4));
  for (const sx of [-0.75, 0.75]) {
    const bar = new THREE.Mesh(runnerBarGeo, goldMat);
    bar.position.set(sx, 0.55, 0);
    sleigh.add(bar);
  }
  for (const sz of [-0.9, 0.9]) {
    const strut = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.09, 0.45, 0.09)), darkWoodMat);
    strut.position.set(0, 0.75, sz);
    sleigh.add(strut);
  }
  const seat = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.7, 0.18, 2.0)), sleighRedMat);
  seat.position.y = 1.0;
  sleigh.add(seat);
  const seatTrim = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.76, 0.06, 2.06)), goldMat);
  seatTrim.position.y = 1.1;
  sleigh.add(seatTrim);
  const backRail = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.7, 0.7, 0.12)), sleighRedMat);
  backRail.position.set(0, 1.45, -1.0);
  sleigh.add(backRail);
  const backTrim = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.76, 0.08, 0.16)), goldMat);
  backTrim.position.set(0, 1.82, -1.0);
  sleigh.add(backTrim);
  for (const sx of [-0.8, 0.8]) {
    const sideRail = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.08, 0.5, 1.9)), sleighRedMat);
    sideRail.position.set(sx, 1.35, 0);
    sleigh.add(sideRail);
  }
  track(sleigh);
  const sleighCollider = { x: 0, z: 0, r: 2.2 };
  colliders.push(sleighCollider);

  // ——— The ride loop: a closed curve over the mountains. ———
  const rideCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.2, 0),
    new THREE.Vector3(45, 22, -55),
    new THREE.Vector3(95, 30, -20),
    new THREE.Vector3(70, 26, 65),
    new THREE.Vector3(10, 34, 105),
    new THREE.Vector3(-60, 28, 70),
    new THREE.Vector3(-105, 24, -10),
    new THREE.Vector3(-50, 20, -75),
  ], true);
  const rideLength = rideCurve.getLength();

  /** Park the sleigh on the ride curve at t (0..1) and return the
   * point + tangent so the page can drive the follow camera. */
  const poseSleigh = (t) => {
    const p = rideCurve.getPointAt(((t % 1) + 1) % 1);
    const tan = rideCurve.getTangentAt(((t % 1) + 1) % 1);
    sleigh.position.set(p.x, p.y, p.z);
    const ahead = new THREE.Vector3(p.x + tan.x, p.y + tan.y, p.z + tan.z);
    sleigh.lookAt(ahead);
    sleighCollider.x = p.x;
    sleighCollider.z = p.z;
    return { x: p.x, y: p.y, z: p.z, tx: tan.x, ty: tan.y, tz: tan.z };
  };
  poseSleigh(0);

  // ——— Mountains: cones with snow caps, ringing the ride. ———
  const rockMat = makeMat({ color: 0x4a5568, roughness: 0.95, metalness: 0 });
  const snowCapMat = makeMat({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand() * 0.4;
    const d = 130 + rand() * 90;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = 28 + rand() * 34;
    const baseR = 22 + rand() * 18;
    const peak = new THREE.Mesh(makeGeo(new THREE.ConeGeometry(baseR, h, 8)), rockMat);
    peak.position.set(x, h / 2, z);
    track(peak);
    const capH = h * 0.35;
    const cap = new THREE.Mesh(makeGeo(new THREE.ConeGeometry(baseR * 0.35, capH, 8)), snowCapMat);
    cap.position.set(x, h - capH / 2, z);
    track(cap);
    colliders.push({ x, z, r: baseR * 0.9 });
  }

  // ——— The frozen lake: a still blue sheet in the valley. ———
  const lake = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(30, 40)),
    makeMat({ color: 0x9fd8ef, roughness: 0.15, metalness: 0.3 }),
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(45, 0.04, -70);
  track(lake);

  // ——— Pine valleys: pines scattered between the mountains. ———
  const pineMat = makeMat({ color: 0x1d4d2b, roughness: 0.95, metalness: 0 });
  const trunkMat = makeMat({ color: 0x4a3220, roughness: 0.95, metalness: 0 });
  const trunkGeo = makeGeo(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8));
  const pineGeoA = makeGeo(new THREE.ConeGeometry(2.2, 3.4, 8));
  const pineGeoB = makeGeo(new THREE.ConeGeometry(1.6, 2.8, 8));
  for (let i = 0; i < 40; i++) {
    const a = rand() * Math.PI * 2;
    const d = 45 + rand() * 75;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.hypot(x - 45, z + 70) < 32) continue;
    if (Math.hypot(x, z) < 14) continue;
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

  // ——— Falling snow over the station and the mountains. ———
  const snowRand = mulberry32(20261215);
  const positions = new Float32Array(SNOW_COUNT * 3);
  const speeds = new Float32Array(SNOW_COUNT);
  const phases = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    positions[i * 3] = (snowRand() - 0.5) * 260;
    positions[i * 3 + 1] = snowRand() * 50;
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
        if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 50;
      }
      attr.needsUpdate = true;
    },
  };

  // ——— The return portal: a green FORTRESS portal, in the first view
  // from spawn — walk into it to travel back to the Fortress of
  // Solitude. (Merlin, Dec 2: every Fortress portal world leads back.) ———
  const returnPortal = buildFortressReturnPortal(THREE, scene, {
    x: 2,
    z: -6,
    yaw: yawFacing(2, -6, 0, 10),
  });

  scene.add(group);
  scene.fog = new THREE.Fog(0x0a1a3d, 90, 300);

  return {
    colliders,
    groundHeight: () => 0,
    snow,
    returnPortal,
    sleigh,
    rideCurve,
    rideLength,
    rideSpeed: RIDE_SPEED,
    sleighCollider,
    poseSleigh,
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
