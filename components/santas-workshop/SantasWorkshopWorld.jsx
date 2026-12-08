// components/santas-workshop/SantasWorkshopWorld.jsx — Santa's Workshop
// (Merlin, Dec 1, 2026): a walkable timber workshop hall built in
// procedural CGI, no models, no video. A big open-sided hall — timber
// posts and a roof, a wooden floor, workbenches with toy parts, a
// conveyor belt carrying moving toy boxes, a stone fireplace with a
// warm glow, a Christmas tree, Santa's desk with the paper list, toy
// sacks, and shelves of gift boxes. Snow falls outside the open sides.
//
// Builder pattern (PlutoWorld): buildSantasWorkshopWorld(THREE, scene)
// adds the world and returns { colliders, groundHeight, snow, dispose }.
// The floor is flat (groundHeight is 0 everywhere); the colliders are
// the benches, conveyor, fireplace wall, tree, desk, sacks, shelves and
// posts — the walker walks around them, never through them. Unbounded:
// the hall is open-sided and the snowy ground runs on past it (the
// no-barriers law). The conveyor animation rides inside snow.update so
// the page's per-frame call drives it.

import { mulberry32 } from '@/lib/fortress/pluto';
import { wireWrapTexture } from '@/lib/hub/wrap-textures';
import { buildFortressReturnPortal } from '@/components/fortress/ReturnPortal';
import { yawFacing } from '@/lib/fortress/return-portal';

/** Workshop layout seed — the benches stand in the same places every visit. */
const WORKSHOP_SEED = 20261210;
/** Snowfall flakes over and around the hall. */
const SNOW_COUNT = 400;

export function buildSantasWorkshopWorld(THREE, scene) {
  const group = new THREE.Group();
  const disposables = [];
  const colliders = [];
  const rand = mulberry32(WORKSHOP_SEED);
  const track = (obj) => { group.add(obj); return obj; };
  const makeMat = (opts) => {
    const m = new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const makeGeo = (g) => { disposables.push(g); return g; };

  // Hub graphics (Dec 8, 2026): the workshop wraps — loaded with a
  // TextureLoader (this builds imperatively) and applied when they
  // land; plain colours meanwhile, never a hole. One shared material
  // per wrap so each graphic loads once.
  const wrapLoader = new THREE.TextureLoader();
  const wireWrap = (material, surface) => wireWrapTexture(THREE, wrapLoader, material, surface);

  // ——— Light: warm interior glow, a cool blue spill from outside. ———
  group.add(new THREE.AmbientLight(0xffe0b3, 0.55));
  const fireLight = new THREE.PointLight(0xff8c3a, 60, 30, 1.5);
  fireLight.position.set(0, 2.5, -13.5);
  group.add(fireLight);
  const hallLightA = new THREE.PointLight(0xffc46b, 40, 26, 1.6);
  hallLightA.position.set(-8, 6, 2);
  group.add(hallLightA);
  const hallLightB = new THREE.PointLight(0xffc46b, 40, 26, 1.6);
  hallLightB.position.set(8, 6, 2);
  group.add(hallLightB);
  const coldSpill = new THREE.DirectionalLight(0xbcd6ff, 0.5);
  coldSpill.position.set(30, 60, 40);
  group.add(coldSpill);

  // ——— The sky: a deep winter-night dome, stars implied by the dark. ———
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyCtx = skyCanvas.getContext('2d');
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, '#040a1e');
  skyGrad.addColorStop(0.6, '#10233f');
  skyGrad.addColorStop(0.85, '#2c3d63');
  skyGrad.addColorStop(1, '#7a5a68');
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

  // ——— The ground: snow outside, a wooden plank floor inside the hall. ———
  const snowGroundMat = makeMat({ color: 0xe8f2ff, roughness: 0.95, metalness: 0 });
  wireWrap(snowGroundMat, 'workshop-snow-ground');
  const snowGround = new THREE.Mesh(
    makeGeo(new THREE.CircleGeometry(130, 48)),
    snowGroundMat,
  );
  snowGround.rotation.x = -Math.PI / 2;
  track(snowGround);
  const floorMat = makeMat({ color: 0x8a5a30, roughness: 0.85, metalness: 0 });
  wireWrap(floorMat, 'workshop-floor');
  const floor = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(36, 0.2, 30)), floorMat);
  floor.position.set(0, 0.1, 0);
  track(floor);
  // Plank seams across the wooden floor.
  const seamMat = makeMat({ color: 0x6e4522, roughness: 0.9, metalness: 0 });
  const seamGeo = makeGeo(new THREE.BoxGeometry(36, 0.02, 0.12));
  for (let i = -6; i <= 6; i++) {
    const seam = new THREE.Mesh(seamGeo, seamMat);
    seam.position.set(0, 0.21, i * 2.3);
    track(seam);
  }

  // ——— The hall frame: timber posts, roof beams, a pitched roof. ———
  const timberMat = makeMat({ color: 0x5a3a1e, roughness: 0.9, metalness: 0 });
  wireWrap(timberMat, 'workshop-timber');
  const roofMat = makeMat({ color: 0x7a2e22, roughness: 0.9, metalness: 0 });
  wireWrap(roofMat, 'workshop-roof');
  const postGeo = makeGeo(new THREE.BoxGeometry(0.6, 7, 0.6));
  const postSpots = [
    [-17, -14], [17, -14], [-17, 0], [17, 0], [-17, 14], [17, 14],
    [-8.5, -14], [8.5, -14], [-8.5, 14], [8.5, 14],
  ];
  for (const [px, pz] of postSpots) {
    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(px, 3.5, pz);
    track(post);
    colliders.push({ x: px, z: pz, r: 0.7 });
  }
  const beamGeo = makeGeo(new THREE.BoxGeometry(36, 0.5, 0.6));
  for (const bz of [-14, 0, 14]) {
    const beam = new THREE.Mesh(beamGeo, timberMat);
    beam.position.set(0, 7, bz);
    track(beam);
  }
  const roofSlabGeo = makeGeo(new THREE.BoxGeometry(40, 0.25, 17));
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(roofSlabGeo, roofMat);
    slab.position.set(0, 9.2, s * 7.6);
    slab.rotation.x = s * 0.42;
    track(slab);
  }
  // Snow piled on the roof.
  const roofSnowMat = makeMat({ color: 0xf2f8ff, roughness: 1, metalness: 0 });
  wireWrap(roofSnowMat, 'workshop-roof-snow');
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(40, 0.3, 17)), roofSnowMat);
    cap.position.set(0, 9.55, s * 7.6);
    cap.rotation.x = s * 0.42;
    track(cap);
  }

  // ——— The back wall (north end): timber with the stone fireplace and
  // two windows showing the snowfall outside. The sides stay open. ———
  const wallMat = makeMat({ color: 0x7a5230, roughness: 0.9, metalness: 0 });
  wireWrap(wallMat, 'workshop-walls');
  const backWall = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(36, 8, 0.6)), wallMat);
  backWall.position.set(0, 4, -15);
  track(backWall);
  colliders.push({ x: 0, z: -15, r: 2 });
  const stoneMat = makeMat({ color: 0x8d8d94, roughness: 0.95, metalness: 0 });
  wireWrap(stoneMat, 'workshop-fireplace-firebox');
  const firebox = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(6, 4.5, 1.6)), stoneMat);
  firebox.position.set(0, 2.25, -14.2);
  track(firebox);
  colliders.push({ x: 0, z: -14.2, r: 3.6 });
  const hearth = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(7.5, 0.4, 2.4)), stoneMat);
  hearth.position.set(0, 0.2, -13.6);
  track(hearth);
  const chimney = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.6, 5, 1.6)), stoneMat);
  chimney.position.set(0, 9, -14.4);
  track(chimney);
  // The fire: emissive logs and a flickering glow box.
  const logMat = makeMat({ color: 0x3a2410, roughness: 1, metalness: 0 });
  wireWrap(logMat, 'workshop-logs');
  const logGeo = makeGeo(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 8));
  for (const s of [-1, 1]) {
    const log = new THREE.Mesh(logGeo, logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = s * 0.35;
    log.position.set(0, 0.7, -13.4);
    track(log);
  }
  const flameMat = makeMat({ color: 0xffa63d, emissive: 0xff7a00, emissiveIntensity: 3.0 });
  const flame = new THREE.Mesh(makeGeo(new THREE.ConeGeometry(1.1, 2.4, 10)), flameMat);
  flame.position.set(0, 1.6, -13.4);
  track(flame);
  const emberMat = makeMat({ color: 0xff5a1a, emissive: 0xff3d00, emissiveIntensity: 2.2 });
  const embers = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(2.6, 0.3, 1.0)), emberMat);
  embers.position.set(0, 0.45, -13.4);
  track(embers);
  // Windows flanking the fireplace: pale glass + timber frames.
  const glassMat = makeMat({
    color: 0xcfe4ff, emissive: 0x9fc4e8, emissiveIntensity: 0.5,
    roughness: 0.2, metalness: 0.1,
  });
  const frameMat = makeMat({ color: 0x4a2e14, roughness: 0.9, metalness: 0 });
  wireWrap(frameMat, 'workshop-window-frame');
  const winGlassGeo = makeGeo(new THREE.PlaneGeometry(3, 4));
  const winFrameGeo = makeGeo(new THREE.BoxGeometry(3.5, 4.5, 0.15));
  for (const wx of [-11, 11]) {
    const frame = new THREE.Mesh(winFrameGeo, frameMat);
    frame.position.set(wx, 4, -14.6);
    track(frame);
    const glass = new THREE.Mesh(winGlassGeo, glassMat);
    glass.position.set(wx, 4, -14.5);
    track(glass);
    const crossV = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.12, 4, 0.06)), frameMat);
    crossV.position.set(wx, 4, -14.45);
    track(crossV);
    const crossH = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(3, 0.12, 0.06)), frameMat);
    crossH.position.set(wx, 4, -14.45);
    track(crossH);
  }

  // ——— Workbenches: four, with toy parts on top. ———
  const benchTopMat = makeMat({ color: 0x9c6b3a, roughness: 0.85, metalness: 0 });
  wireWrap(benchTopMat, 'workshop-workbench');
  const benchTopGeo = makeGeo(new THREE.BoxGeometry(4.4, 0.25, 1.8));
  const benchLegGeo = makeGeo(new THREE.BoxGeometry(0.25, 1.1, 0.25));
  // Toy boxes: one near-white graphic, tinted per colour. The same
  // materials dress the bench boxes, the belt boxes and the shelf
  // gifts — so the belt-toy-box surface shares this graphic too.
  const TOY_BOX_SURFACES = ['workshop-toy-box-red', 'workshop-toy-box-green', 'workshop-toy-box-blue', 'workshop-toy-box-gold'];
  const toyBoxMats = [
    makeMat({ color: 0xd23b2e, roughness: 0.7, metalness: 0 }),
    makeMat({ color: 0x2e7d46, roughness: 0.7, metalness: 0 }),
    makeMat({ color: 0x2456c9, roughness: 0.7, metalness: 0 }),
    makeMat({ color: 0xe8b93a, roughness: 0.7, metalness: 0 }),
  ];
  toyBoxMats.forEach((m, i) => wireWrap(m, TOY_BOX_SURFACES[i]));
  const wheelMat = makeMat({ color: 0x222222, roughness: 0.5, metalness: 0.3 });
  wireWrap(wheelMat, 'workshop-toy-wheel');
  const ballMat = makeMat({ color: 0xe8e8e8, roughness: 0.4, metalness: 0 });
  wireWrap(ballMat, 'workshop-toy-ball');
  const toyBoxGeo = makeGeo(new THREE.BoxGeometry(0.5, 0.5, 0.5));
  const wheelGeo = makeGeo(new THREE.TorusGeometry(0.28, 0.1, 8, 16));
  const toyBallGeo = makeGeo(new THREE.SphereGeometry(0.3, 12, 10));
  const benchSpots = [
    [-11, -6, 0.4], [11, -6, -0.4], [-11, 6, -0.3], [11, 6, 0.3],
  ];
  for (const [bx, bz, brot] of benchSpots) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = brot;
    const top = new THREE.Mesh(benchTopGeo, benchTopMat);
    top.position.y = 1.25;
    bench.add(top);
    for (const lx of [-2, 2]) {
      for (const lz of [-0.7, 0.7]) {
        const leg = new THREE.Mesh(benchLegGeo, timberMat);
        leg.position.set(lx, 0.55, lz);
        bench.add(leg);
      }
    }
    // Toy parts scattered on the bench top.
    for (let i = 0; i < 5; i++) {
      const kind = Math.floor(rand() * 3);
      const px = -1.7 + rand() * 3.4;
      const pz = -0.6 + rand() * 1.2;
      if (kind === 0) {
        const box = new THREE.Mesh(toyBoxGeo, toyBoxMats[Math.floor(rand() * 4)]);
        box.position.set(px, 1.63, pz);
        box.rotation.y = rand() * Math.PI;
        bench.add(box);
      } else if (kind === 1) {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.position.set(px, 1.7, pz);
        wheel.rotation.x = Math.PI / 2;
        bench.add(wheel);
      } else {
        const ball = new THREE.Mesh(toyBallGeo, ballMat);
        ball.position.set(px, 1.68, pz);
        bench.add(ball);
      }
    }
    track(bench);
    colliders.push({ x: bx, z: bz, r: 2.6 });
  }

  // ——— The conveyor belt: a long belt down the middle of the hall,
  // carrying toy boxes from the benches toward the fireplace end.
  // The boxes loop: they ride to the end, then hop back to the start. ———
  const beltFrameMat = makeMat({ color: 0x3a3a3a, roughness: 0.6, metalness: 0.4 });
  wireWrap(beltFrameMat, 'workshop-belt-frame');
  const beltMat = makeMat({ color: 0x1c1c1c, roughness: 0.4, metalness: 0.2 });
  wireWrap(beltMat, 'workshop-belt');
  const beltBase = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.6, 0.9, 22)), beltFrameMat);
  beltBase.position.set(0, 0.45, 0);
  track(beltBase);
  const beltTop = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.4, 0.12, 22)), beltMat);
  beltTop.position.set(0, 0.95, 0);
  track(beltTop);
  colliders.push({ x: 0, z: 0, r: 2.2 });
  colliders.push({ x: 0, z: -8, r: 2.2 });
  colliders.push({ x: 0, z: 8, r: 2.2 });
  const beltStripeGeo = makeGeo(new THREE.BoxGeometry(1.42, 0.02, 0.5));
  const beltStripeMat = makeMat({ color: 0x555555, roughness: 0.5, metalness: 0.2 });
  const beltStripes = [];
  for (let i = 0; i < 10; i++) {
    const stripe = new THREE.Mesh(beltStripeGeo, beltStripeMat);
    stripe.position.set(0, 1.02, -10 + i * 2.2);
    track(stripe);
    beltStripes.push(stripe);
  }
  const beltBoxes = [];
  const beltBoxGeo = makeGeo(new THREE.BoxGeometry(0.7, 0.7, 0.7));
  const beltBoxSpots = [-9, -5.5, -2, 1.5, 5, 8.5];
  for (let i = 0; i < beltBoxSpots.length; i++) {
    const box = new THREE.Mesh(beltBoxGeo, toyBoxMats[i % toyBoxMats.length]);
    box.position.set(0, 1.4, beltBoxSpots[i]);
    box.rotation.y = (i % 2) * 0.4;
    track(box);
    beltBoxes.push(box);
  }

  // ——— The Christmas tree, by the fireplace, ornaments and a star. ———
  const pineMat = makeMat({ color: 0x1d5c2e, roughness: 0.95, metalness: 0 });
  wireWrap(pineMat, 'workshop-pine');
  // Pine ornaments: baubles — one near-white graphic, tinted per
  // colour; emissiveMap at 0.6 so they glow softly.
  const PINE_ORNAMENT_SURFACES = ['workshop-pine-ornament-red', 'workshop-pine-ornament-gold', 'workshop-pine-ornament-blue', 'workshop-pine-ornament-pink'];
  const ornamentMats = [
    makeMat({ color: 0xff3b30, roughness: 0.25, metalness: 0.4 }),
    makeMat({ color: 0xffd23e, roughness: 0.25, metalness: 0.4 }),
    makeMat({ color: 0x3a7bff, roughness: 0.25, metalness: 0.4 }),
    makeMat({ color: 0xff8fd0, roughness: 0.25, metalness: 0.4 }),
  ];
  ornamentMats.forEach((m, i) => wireWrap(m, PINE_ORNAMENT_SURFACES[i]));
  const starMat = makeMat({ color: 0xffe27a, emissive: 0xffc93a, emissiveIntensity: 2.2 });
  wireWrap(starMat, 'workshop-pine-star');
  const tree = new THREE.Group();
  tree.position.set(-13, 0, -11);
  const trunk = new THREE.Mesh(makeGeo(new THREE.CylinderGeometry(0.3, 0.4, 1.2, 8)), timberMat);
  trunk.position.y = 0.6;
  tree.add(trunk);
  const treeConeGeoA = makeGeo(new THREE.ConeGeometry(2.6, 3.2, 10));
  const treeConeGeoB = makeGeo(new THREE.ConeGeometry(2.0, 2.8, 10));
  const treeConeGeoC = makeGeo(new THREE.ConeGeometry(1.3, 2.4, 10));
  const coneA = new THREE.Mesh(treeConeGeoA, pineMat);
  coneA.position.y = 2.6;
  tree.add(coneA);
  const coneB = new THREE.Mesh(treeConeGeoB, pineMat);
  coneB.position.y = 4.4;
  tree.add(coneB);
  const coneC = new THREE.Mesh(treeConeGeoC, pineMat);
  coneC.position.y = 6.0;
  tree.add(coneC);
  const ornamentGeo = makeGeo(new THREE.SphereGeometry(0.22, 10, 8));
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2;
    const level = Math.floor(rand() * 3);
    const levelY = [2.6, 4.4, 6.0][level];
    const levelR = [2.3, 1.7, 1.1][level];
    const orb = new THREE.Mesh(ornamentGeo, ornamentMats[i % ornamentMats.length]);
    orb.position.set(Math.cos(a) * levelR * 0.85, levelY + (rand() - 0.5) * 1.2, Math.sin(a) * levelR * 0.85);
    tree.add(orb);
  }
  const star = new THREE.Mesh(makeGeo(new THREE.OctahedronGeometry(0.45)), starMat);
  star.position.y = 7.6;
  tree.add(star);
  track(tree);
  colliders.push({ x: -13, z: -11, r: 3.0 });

  // ——— Santa's desk, by the east wall, with the paper list. ———
  const deskMat = makeMat({ color: 0x6b4423, roughness: 0.85, metalness: 0 });
  const desk = new THREE.Group();
  desk.position.set(13.5, 0, 4);
  desk.rotation.y = -Math.PI / 2;
  const deskTop = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(3.4, 0.2, 1.6)), deskMat);
  deskTop.position.y = 1.1;
  desk.add(deskTop);
  for (const lx of [-1.5, 1.5]) {
    const side = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.2, 1.1, 1.5)), deskMat);
    side.position.set(lx, 0.55, 0);
    desk.add(side);
  }
  const paperMat = makeMat({ color: 0xfff6dd, roughness: 0.9, metalness: 0 });
  const paper = new THREE.Mesh(makeGeo(new THREE.PlaneGeometry(0.9, 1.2)), paperMat);
  paper.rotation.x = -Math.PI / 2;
  paper.rotation.z = 0.2;
  paper.position.set(-0.4, 1.21, 0.2);
  desk.add(paper);
  // Lines on the list, as thin dark strips on the paper.
  const inkMat = makeMat({ color: 0x333333, roughness: 0.9, metalness: 0 });
  const inkGeo = makeGeo(new THREE.BoxGeometry(0.6, 0.01, 0.05));
  for (let i = 0; i < 5; i++) {
    const line = new THREE.Mesh(inkGeo, inkMat);
    line.position.set(-0.4, 1.22, -0.15 + i * 0.18);
    line.rotation.y = 0.2;
    desk.add(line);
  }
  const inkwellMat = makeMat({ color: 0x141414, roughness: 0.6, metalness: 0 });
  const inkwell = new THREE.Mesh(makeGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10)), inkwellMat);
  inkwell.position.set(1.1, 1.3, -0.4);
  desk.add(inkwell);
  track(desk);
  colliders.push({ x: 13.5, z: 4, r: 2.2 });
  // Santa's chair behind the desk.
  const chair = new THREE.Group();
  chair.position.set(15.2, 0, 4);
  chair.rotation.y = -Math.PI / 2;
  const chairSeat = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.1, 0.12, 1.1)), deskMat);
  chairSeat.position.y = 0.9;
  chair.add(chairSeat);
  const chairBack = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(1.1, 1.4, 0.12)), deskMat);
  chairBack.position.set(0, 1.6, 0.55);
  chair.add(chairBack);
  for (const lx of [-0.45, 0.45]) {
    for (const lz of [-0.45, 0.45]) {
      const leg = new THREE.Mesh(makeGeo(new THREE.BoxGeometry(0.12, 0.9, 0.12)), deskMat);
      leg.position.set(lx, 0.45, lz);
      chair.add(leg);
    }
  }
  track(chair);
  colliders.push({ x: 15.2, z: 4, r: 0.9 });

  // ——— Toy sacks: lumpy red sacks by the door and the benches. ———
  const sackMat = makeMat({ color: 0xa32a22, roughness: 0.95, metalness: 0 });
  const sackTieMat = makeMat({ color: 0xe8b93a, roughness: 0.8, metalness: 0 });
  const sackGeo = makeGeo(new THREE.SphereGeometry(1.1, 14, 12));
  const sackTieGeo = makeGeo(new THREE.TorusGeometry(0.35, 0.12, 8, 14));
  const sackSpots = [[-6, 11, 1.1], [6.5, 11.5, 1.3], [-14.5, 0, 1.0], [13, -11, 1.2]];
  for (const [sx, sz, ss] of sackSpots) {
    const sack = new THREE.Group();
    sack.position.set(sx, 0, sz);
    sack.scale.setScalar(ss);
    const body = new THREE.Mesh(sackGeo, sackMat);
    body.scale.y = 0.85;
    body.position.y = 0.9;
    sack.add(body);
    const tie = new THREE.Mesh(sackTieGeo, sackTieMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.y = 1.85;
    sack.add(tie);
    track(sack);
    colliders.push({ x: sx, z: sz, r: 1.4 * ss });
  }

  // ——— Shelves on the west wall, stacked with gift boxes. ———
  const shelfMat = makeMat({ color: 0x6b4423, roughness: 0.85, metalness: 0 });
  const ribbonMat = makeMat({ color: 0xe8b93a, roughness: 0.6, metalness: 0.2 });
  const shelfGeo = makeGeo(new THREE.BoxGeometry(0.9, 0.15, 7));
  const giftGeo = makeGeo(new THREE.BoxGeometry(0.6, 0.6, 0.6));
  const ribbonGeoA = makeGeo(new THREE.BoxGeometry(0.64, 0.62, 0.12));
  const ribbonGeoB = makeGeo(new THREE.BoxGeometry(0.12, 0.62, 0.64));
  for (const sy of [1.6, 3.0, 4.4]) {
    const shelf = new THREE.Mesh(shelfGeo, shelfMat);
    shelf.position.set(-16.8, sy, 2);
    track(shelf);
    for (let i = 0; i < 4; i++) {
      const gz = -0.6 + i * 1.7;
      const gift = new THREE.Mesh(giftGeo, toyBoxMats[(i + Math.floor(sy)) % toyBoxMats.length]);
      gift.position.set(-16.8, sy + 0.38, gz);
      track(gift);
      const ribA = new THREE.Mesh(ribbonGeoA, ribbonMat);
      ribA.position.set(-16.8, sy + 0.38, gz);
      track(ribA);
      const ribB = new THREE.Mesh(ribbonGeoB, ribbonMat);
      ribB.position.set(-16.8, sy + 0.38, gz);
      track(ribB);
    }
  }
  colliders.push({ x: -16.8, z: 2, r: 1.2 });

  // ——— Falling snow over the hall and the ground outside. ———
  const snowRand = mulberry32(20261211);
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
      // The fire flickers; the conveyor carries its boxes toward the
      // fireplace end, then each box loops back to the start.
      flame.scale.y = 1 + Math.sin(timeS * 9) * 0.08 + Math.sin(timeS * 23) * 0.04;
      fireLight.intensity = 60 + Math.sin(timeS * 7) * 6 + Math.sin(timeS * 17) * 3;
      for (const stripe of beltStripes) {
        stripe.position.z += 1.2 * dt;
        if (stripe.position.z > 11) stripe.position.z -= 22;
      }
      for (const box of beltBoxes) {
        box.position.z -= 1.2 * dt;
        if (box.position.z < -10.5) box.position.z += 21;
      }
    },
  };

  // ——— The return portal: a green FORTRESS portal, in the first view
  // from spawn — walk into it to travel back to the Fortress of
  // Solitude. (Merlin, Dec 2: every Fortress portal world leads back.) ———
  const returnPortal = buildFortressReturnPortal(THREE, scene, {
    x: 4.5,
    z: -4,
    yaw: yawFacing(4.5, -4, 0, 14),
  });

  scene.add(group);
  scene.fog = new THREE.Fog(0x14233f, 70, 260);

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
