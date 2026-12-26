// lib/guillotine/machine.js — THE guillotine machine, one builder.
//
// Extracted verbatim from app/guillotine/scene.js (Merlin, Dec 26
// 2026): /guillotine and the physical machine standing behind the
// Paris spawn are built by this same function, so the Paris model
// is exactly the machine as it appears in /guillotine — same
// proportions, same wrap materials, same log, winch and torches.
// Units are the original scene units (platform 400 x 250, uprights
// 600 tall); hosts scale the group (Paris: 0.01, so ~6.5 m tall).
// wrapTex(url) is supplied by the host (mirrored catalog wraps).

export const BLADE_DOWN_Y = 175;
export const BLADE_TOP_Y = 530;
export const LOG_Y = 121;

export function buildGuillotineMachine(THREE, wrapTex) {
  // ── The machine ──────────────────────────────────────────────────────
  const machine = new THREE.Group();
  // Real wraps (Dec 20): weathered timber uprights/deck, steel
  // blade — catalog art mirrored every edge over canvas fallback.
  const obsidianMat = new THREE.MeshStandardMaterial({
    map: wrapTex('/textures/blade-runner/ruin-weathered-wood.jpg'),
    color: 0xb99a72, roughness: 0.85, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({
    map: wrapTex('/textures/blade-runner/ruin-weathered-wood.jpg'),
    color: 0xc7a87c, roughness: 0.85, metalness: 0.05 });

  // Platform + oak deck.
  const platform = new THREE.Mesh(new THREE.BoxGeometry(400, 20, 250), obsidianMat);
  platform.position.set(0, 10, 0);
  machine.add(platform);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(420, 8, 270), woodMat);
  deck.position.set(0, 24, 0);
  machine.add(deck);

  // Uprights.
  const towerGeo = new THREE.BoxGeometry(40, 600, 40);
  const towerL = new THREE.Mesh(towerGeo, obsidianMat);
  towerL.position.set(-100, 320, 0);
  machine.add(towerL);
  const towerR = new THREE.Mesh(towerGeo, obsidianMat);
  towerR.position.set(100, 320, 0);
  machine.add(towerR);

  // Crossbar.
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(280, 50, 50), obsidianMat);
  crossbar.position.set(0, 620, 0);
  machine.add(crossbar);

  // Collar (two-part block the blade rests on).
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x8a6f4a, roughness: 0.85, metalness: 0.05 });
  const collarBottom = new THREE.Mesh(new THREE.BoxGeometry(160, 50, 60), collarMat);
  collarBottom.position.set(0, 70, 0);
  machine.add(collarBottom);
  const collarTop = new THREE.Mesh(new THREE.BoxGeometry(160, 40, 60), collarMat);
  collarTop.position.set(0, 140, 0);
  machine.add(collarTop);

  // ── Blade group ──────────────────────────────────────────────────────
  const bladeGroup = new THREE.Group();
  const weight = new THREE.Mesh(
    new THREE.BoxGeometry(156, 60, 20),
    new THREE.MeshStandardMaterial({ color: 0x4c545e, metalness: 0.85, roughness: 0.45 })
  );
  weight.position.set(0, 40, 0);
  bladeGroup.add(weight);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-78, 10);
  bladeShape.lineTo(78, -50); // slanted cutting edge
  bladeShape.lineTo(78, 10);
  bladeShape.lineTo(-78, 10);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 4, bevelEnabled: true, bevelThickness: 1, bevelSize: 2, bevelSegments: 3,
  });
  bladeGeo.center();
  const bladeMat = new THREE.MeshStandardMaterial({
    map: wrapTex('/textures/blade-runner/ruin-steel-plates.jpg'),
    color: 0xd6dde6, metalness: 0.9, roughness: 0.32,
  });
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.position.set(0, -10, 0);
  bladeGroup.add(bladeMesh);
  bladeGroup.position.set(0, BLADE_DOWN_Y, 0);
  machine.add(bladeGroup);

  // ── The log (timber for the demonstration) ───────────────────────────
  const logGroup = new THREE.Group();
  const logGeo = new THREE.CylinderGeometry(26, 26, 65, 24);
  logGeo.rotateZ(Math.PI / 2); // axis along X
  const halfL = new THREE.Mesh(logGeo, woodMat);
  halfL.position.set(-32.5, LOG_Y, 0);
  const halfR = new THREE.Mesh(logGeo, woodMat);
  halfR.position.set(32.5, LOG_Y, 0);
  // Bark ends: darker caps.
  const capMat = new THREE.MeshStandardMaterial({ color: 0x241608, roughness: 0.9 });
  for (const half of [halfL, halfR]) {
    const cap = new THREE.Mesh(new THREE.CircleGeometry(26, 24), capMat);
    cap.position.x = half === halfL ? -32.6 : 32.6;
    cap.rotation.y = half === halfL ? -Math.PI / 2 : Math.PI / 2;
    half.add(cap);
  }
  logGroup.add(halfL, halfR);
  machine.add(logGroup);

  // ── Head Chop character (cartoon, playful — no gore) ─────────────
  // Body lies on a bench to the right of the collar, head resting in
  // the lunette where the log sits in timber mode. The head is a
  // round smiling face; chopped, it hops off with dizzy spiral eyes
  // and a gold star burst, rolls on the deck, then respawns back on
  // the neck with an elastic pop. Hidden until head mode.
  const charGroup = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2b98a, roughness: 0.65, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2e7a8a, roughness: 0.8, metalness: 0.02 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3a3f6a, roughness: 0.85, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.9, metalness: 0.02 });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x26221e });

  // Bench the body lies on.
  const bench = new THREE.Mesh(new THREE.BoxGeometry(300, 14, 90), woodMat);
  bench.position.set(215, 82, 0);
  charGroup.add(bench);
  for (const bx of [95, 335]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(16, 56, 70), woodMat);
    leg.position.set(bx, 48, 0);
    charGroup.add(leg);
  }
  // Torso + legs stretched along the bench, feet kicked up a little.
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(34, 95, 6, 14), shirtMat);
  torso.rotation.z = Math.PI / 2;
  torso.scale.set(1, 1, 0.82); // prone on the bench, back up
  torso.position.set(165, LOG_Y, 0);
  charGroup.add(torso);
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(26, 110, 6, 12), pantsMat);
  legs.rotation.z = Math.PI / 2 - 0.12;
  legs.position.set(300, LOG_Y + 8, 0);
  charGroup.add(legs);
  for (const fz of [-18, 18]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(17, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xc23a3a, roughness: 0.6 }));
    shoe.scale.set(1.5, 0.8, 0.9);
    shoe.position.set(382, LOG_Y + 22, fz);
    charGroup.add(shoe);
  }
  // Arms resting along the torso; they wave when the head is off.
  const arms = [];
  for (const az of [-40, 40]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(13, 70, 5, 10), shirtMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(175, LOG_Y - 6, az);
    charGroup.add(arm);
    arms.push(arm);
  }
  // Neck stub (what the head respawns onto).
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(17, 19, 34, 14), skinMat);
  neck.rotation.z = Math.PI / 2;
  neck.position.set(72, LOG_Y, 0);
  charGroup.add(neck);
  // Lunette boards (Dec 20, facing the right way): the two-part
  // board the neck rests in, hole around the neck, blade path
  // directly above it. Body prone on the bench to the right,
  // head through the lunette toward the basket on the left.
  const lunetteMat = new THREE.MeshStandardMaterial({
    map: wrapTex('/textures/blade-runner/ruin-weathered-wood.jpg'),
    color: 0xa8825c, roughness: 0.85 });
  for (const ly of [LOG_Y - 26, LOG_Y + 26]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(16, 34, 96), lunetteMat);
    board.position.set(52, ly, 0);
    charGroup.add(board);
  }
  // The basket, under the head side, where the head falls.
  const basket = new THREE.Group();
  const basketMat = new THREE.MeshStandardMaterial({
    color: 0x9a7a4a, roughness: 0.95, side: THREE.DoubleSide });
  const basketWall = new THREE.Mesh(
    new THREE.CylinderGeometry(58, 44, 62, 14, 1, true), basketMat);
  basketWall.position.y = 31;
  const basketBase = new THREE.Mesh(new THREE.CircleGeometry(44, 14), basketMat);
  basketBase.rotation.x = -Math.PI / 2; basketBase.position.y = 2;
  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(58, 5, 8, 22), basketMat);
  basketRim.rotation.x = Math.PI / 2; basketRim.position.y = 62;
  basket.add(basketWall, basketBase, basketRim);
  basket.position.set(-118, 28, 0);
  charGroup.add(basket);

  // The head itself: sphere + hair cap + face on +z.
  const headGroup = new THREE.Group();
  const headBall = new THREE.Mesh(new THREE.SphereGeometry(36, 28, 22), skinMat);
  headGroup.add(headBall);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(37.5, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), hairMat);
  hair.rotation.z = -0.5;
  headGroup.add(hair);
  const eyeGeo = new THREE.SphereGeometry(4.2, 10, 8);
  const eyes = [];
  for (const ex of [-13, 13]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.position.set(ex, 7, 32);
    headGroup.add(eye);
    eyes.push(eye);
  }
  // Dizzy X eyes, shown only while chopped.
  const xEyes = new THREE.Group();
  for (const ex of [-13, 13]) {
    for (const rot of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(15, 3.4, 2), darkMat);
      bar.position.set(ex, 7, 33);
      bar.rotation.z = rot;
      xEyes.add(bar);
    }
  }
  xEyes.visible = false;
  headGroup.add(xEyes);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(6, 10, 8), skinMat);
  nose.position.set(0, -2, 35);
  headGroup.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(13, 2.6, 8, 20, Math.PI), darkMat);
  smile.position.set(0, -9, 31);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);
  for (const cx of [-21, 21]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(7, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xf28a7a, transparent: true, opacity: 0.65 }));
    cheek.scale.set(1, 0.7, 0.4);
    cheek.position.set(cx, -7, 29);
    headGroup.add(cheek);
  }
  const HEAD_HOME = new THREE.Vector3(18, LOG_Y, 0);
  // Prone, face DOWN through the lunette (Dec 20): face (+z local)
  // rotates to -y, crown toward the basket (-x side reads from
  // the crowd), neck under the blade at x=52..72.
  const HEAD_PRONE = new THREE.Euler(Math.PI / 2, 0, -0.35);
  headGroup.rotation.copy(HEAD_PRONE);
  headGroup.position.copy(HEAD_HOME);
  charGroup.add(headGroup);
  charGroup.visible = false;
  machine.add(charGroup);

  // ── Winch wheel ──────────────────────────────────────────────────────
  const leverGroup = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c1c24, metalness: 0.9, roughness: 0.4 });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(34, 7, 16, 40), wheelMat);
  wheel.rotation.y = Math.PI / 2;
  leverGroup.add(wheel);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(4, 62, 4), wheelMat);
    spoke.rotation.x = (i * Math.PI) / 3;
    leverGroup.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 30, 16), wheelMat);
  hub.rotation.z = Math.PI / 2;
  leverGroup.add(hub);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 26, 12), woodMat);
  grip.rotation.z = Math.PI / 2;
  grip.position.set(14, 30, 0);
  leverGroup.add(grip);
  leverGroup.position.set(150, 540, 0);
  machine.add(leverGroup);

  return {
    machine, platform, deck, towerL, towerR, crossbar,
    collarBottom, collarTop, bladeGroup, bladeMesh,
    logGroup, halfL, halfR, charGroup, headGroup, xEyes, arms, torso, eyes,
    leverGroup, woodMat, obsidianMat, HEAD_HOME, HEAD_PRONE,
  };
}

// The three free-standing torch braziers around the machine, same
// stands/flames as /guillotine. Lights are optional: Paris already
// lights its plaza, so it takes the stands + flames only.
export function buildGuillotineTorches(THREE, positions, { lights = true, baseIntensity = 220 } = {}) {
  const torchLights = [];
  const torchFlames = [];
  const torchGroup = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({ color: 0x151217, roughness: 0.7, metalness: 0.8 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa63f });
  for (const [tx, tz] of positions) {
    const stand = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 250, 10), standMat);
    pole.position.y = 125;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(28, 16, 24, 12), standMat);
    bowl.position.y = 258;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(13, 12, 10), flameMat);
    flame.position.y = 282;
    stand.add(pole, bowl, flame);
    if (lights) {
      const light = new THREE.PointLight(0xff8c3a, baseIntensity, 900, 2);
      light.position.y = 290;
      stand.add(light);
      torchLights.push(light);
    }
    stand.position.set(tx, 0, tz);
    torchGroup.add(stand);
    torchFlames.push(flame);
  }
  return { torchGroup, torchLights, torchFlames };
}
