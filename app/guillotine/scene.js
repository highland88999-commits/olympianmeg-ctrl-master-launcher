// scene.js — Guillotine three.js scene.
// Port of highland88999-commits/Guillotine ("Nexus Vortex – The Guillotine").
// Changes from the original:
//  - Telemetry removed (no network requests of any kind).
//  - All textures are procedural canvas paintings (painters.js) — the original
//    hotlinked remote video files, which is forbidden here.
//  - Bloom restrained per the lighting rule: strength 2.0 -> 0.75, threshold
//    0.1 -> 0.8, so only the blade's glow blooms and the frame stays readable.
//  - Taste: the original's automatic blade cycle is gone. The blade only
//    moves when the visitor works the winch, and it drops onto a fresh-cut
//    log — timber, nothing else. The scene is a craftsman's demonstration.
//  - Pixel ratio capped at 1.5 for battery life.
//  - Exposes an API for the React page: beginZoom, hitLever, hitBlade,
//    hitPart, hitGoldPiece, setGoldPieceVisible, setLift, setRaising,
//    beginDrop, setDropProgress, triggerSplit, resetLog, dispose.
//  - Head Chop game subject: a cartoon character whose head pops off
//    with a star burst and respawns with a springy pop (playful,
//    no gore). setSubject('log'|'head'), triggerChop(),
//    triggerEscape(), resetSubject().
//  - Three flickering wall torches (cheap point lights, no shadows) light
//    the room; intensity stays restrained per the lighting rule.
//  - Camera controls are eased: pan enabled, softer damping, wider pull-back,
//    and the orbit target is clamped near the machine (see cameraRig.js).

import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { paintSky, paintEnergy, paintFloor, paintWood } from './painters.js';
import { torchFlicker, TORCH_BASE_INTENSITY, TORCH_POSITIONS } from './torches.js';
import { CAMERA_LIMITS, clampTarget } from './cameraRig.js';

// Plain-English labels for the examine mode.
export const PART_LABELS = {
  blade: { name: 'The blade', blurb: 'A heavy, angled blade. It slides between the uprights.' },
  lever: { name: 'The winch', blurb: 'Hold the winch wheel to wind the blade up.' },
  upright: { name: 'The uprights', blurb: 'Two tall guides that keep the blade falling straight.' },
  crossbar: { name: 'The crossbar', blurb: 'Locks the two uprights together at the top.' },
  collar: { name: 'The collar', blurb: 'A two-part block the blade comes to rest on.' },
  log: { name: 'The log', blurb: 'Fresh-cut timber. The blade splits wood here — nothing else.' },
  head: { name: 'Your head', blurb: 'Cartoon rules: it pops off, rolls around dizzy, and respawns. Yank it out before the blade lands.' },
  deck: { name: 'The deck', blurb: 'An oak platform that carries the whole machine.' },
};

const BLADE_DOWN_Y = 175;
const BLADE_TOP_Y = 530;
const LOG_Y = 121;

function canvasTexture(painter, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  painter(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGuillotineScene(canvas, options = {}) {
  const { reducedMotion = false, onZoomComplete = () => {}, onSplit = () => {} } = options;

  const scene = new THREE.Scene();
  // Daylight plaza (Merlin Dec 20: light the whole world up).
  scene.fog = new THREE.FogExp2(0xd8e4ec, 0.00045);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.001, 8000);
  camera.position.set(0, 230, 1000);
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // Context-loss guard (fleet rollout 2026-10-15): transient losses heal
  // in place; a loss that stays gone surfaces the FEED LOST fallback,
  // and the loop below freezes while the context is lost.
  const contextGuard = guardCanvasContext(canvas, { label: 'GUILLOTINE' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // RESTRAINED bloom (lighting rule): strength 0.75, radius 0.45, threshold 0.8.
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.25, 0.45, 0.85);
  composer.addPass(bloomPass);

  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true;
  // Eased camera limits (see cameraRig.js): pan allowed, softer damping,
  // wider pull-back, and the target is clamped to the scene each frame so
  // a wild swipe can't strand the camera in empty fog.
  controls.dampingFactor = CAMERA_LIMITS.dampingFactor;
  controls.enablePan = CAMERA_LIMITS.enablePan;
  controls.panSpeed = CAMERA_LIMITS.panSpeed;
  controls.screenSpacePanning = CAMERA_LIMITS.screenSpacePanning;
  controls.target.set(0, 300, 0);
  controls.minPolarAngle = CAMERA_LIMITS.minPolarAngle;
  controls.maxPolarAngle = CAMERA_LIMITS.maxPolarAngle;
  controls.minDistance = CAMERA_LIMITS.minDistance;
  controls.maxDistance = CAMERA_LIMITS.maxDistance;

  // ── Procedural textures (zero network) ──────────────────────────────
  const skyTex = canvasTexture(paintSky, 1024, 512);
  const energyTex = canvasTexture(paintEnergy, 128, 512);
  const floorTex = canvasTexture(paintFloor, 512, 512);
  const woodTex = canvasTexture(paintWood, 512, 512);
  energyTex.wrapS = energyTex.wrapT = THREE.MirroredRepeatWrapping;
  energyTex.repeat.set(1, 4);
  floorTex.wrapS = floorTex.wrapT = THREE.MirroredRepeatWrapping;
  floorTex.repeat.set(12, 12);
  woodTex.wrapS = woodTex.wrapT = THREE.MirroredRepeatWrapping;

  // ── Environment ──────────────────────────────────────────────────────
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(3500, 48, 24), skyMat));

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex, roughness: 0.9, metalness: 0.02,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // ── The machine ──────────────────────────────────────────────────────
  const machine = new THREE.Group();
  // Real wraps (Dec 20): weathered timber uprights/deck, steel
  // blade — catalog art mirrored every edge over canvas fallback.
  const wrapTex = (url) => {
    const t = new THREE.TextureLoader().load(url);
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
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

  // Gold star burst for the chop / respawn pop.
  const STAR_COUNT = 70;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starVel = new Float32Array(STAR_COUNT * 3);
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffd76a, size: 9, transparent: true, opacity: 0, sizeAttenuation: true,
  });
  const starBurst = new THREE.Points(starGeo, starMat);
  starBurst.frustumCulled = false;
  scene.add(starBurst);
  let starLife = -1;
  function burstStars(x, y, z) {
    for (let i = 0; i < STAR_COUNT; i++) {
      starPos[i * 3] = x;
      starPos[i * 3 + 1] = y;
      starPos[i * 3 + 2] = z;
      starVel[i * 3] = (Math.random() - 0.5) * 420;
      starVel[i * 3 + 1] = Math.random() * 420 + 80;
      starVel[i * 3 + 2] = (Math.random() - 0.5) * 420;
    }
    starGeo.attributes.position.needsUpdate = true;
    starLife = 0;
    starMat.opacity = 1;
  }

  // Head animation state.
  let subject = 'log'; // 'log' | 'head'
  let headAnim = 'home'; // home | chopped | escaping | respawning
  let headT = 0;
  const headVel = new THREE.Vector3();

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

  scene.add(machine);

  // ── Sawdust burst (spawned on the split) ──────────────────────────────
  const SAW_COUNT = 90;
  const sawGeo = new THREE.BufferGeometry();
  const sawPos = new Float32Array(SAW_COUNT * 3);
  const sawVel = new Float32Array(SAW_COUNT * 3);
  sawGeo.setAttribute('position', new THREE.BufferAttribute(sawPos, 3));
  const sawMat = new THREE.PointsMaterial({
    color: 0xd8a85c, size: 7, transparent: true, opacity: 0, sizeAttenuation: true,
  });
  const sawdust = new THREE.Points(sawGeo, sawMat);
  sawdust.frustumCulled = false;
  scene.add(sawdust);
  let sawLife = -1; // -1 = idle

  function burstSawdust() {
    for (let i = 0; i < SAW_COUNT; i++) {
      sawPos[i * 3] = (Math.random() - 0.5) * 60;
      sawPos[i * 3 + 1] = LOG_Y + 20 + Math.random() * 20;
      sawPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
      sawVel[i * 3] = (Math.random() - 0.5) * 260;
      sawVel[i * 3 + 1] = Math.random() * 320 + 60;
      sawVel[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    sawGeo.attributes.position.needsUpdate = true;
    sawLife = 0;
    sawMat.opacity = 0.95;
  }

  // ── Lighting: full daylight (Dec 20) ────────────────────────────────
  scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x9a8a6a, 1.35));
  scene.add(new THREE.AmbientLight(0xfff4e0, 0.55));
  const rimLightGold = new THREE.DirectionalLight(0xfff0d0, 2.6);
  rimLightGold.position.set(-500, 900, 450);
  scene.add(rimLightGold);
  const fillLight = new THREE.DirectionalLight(0xd8e8ff, 0.7);
  fillLight.position.set(600, 400, -500);
  scene.add(fillLight);
  // Restrained impact flash (never a white-out).
  const impactLight = new THREE.PointLight(0xffffff, 0, 1500);
  impactLight.position.set(0, 160, 50);
  scene.add(impactLight);
  const bladeGlow = new THREE.PointLight(0xfff2d8, 60, 600);
  bladeGlow.position.set(0, 100, 0);
  bladeGroup.add(bladeGlow);

  // ── Wall torches (3 flickering point lights, no shadow maps — iPhone-cheap)
  // The scene has no wall meshes, so these are free-standing braziers on the
  // floor around the machine. Warm and dim enough to never drown out the
  // texture wraps; each light flickers via torchFlicker() in the frame loop.
  const torchLights = [];
  const torchFlames = [];
  const torchGroup = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({ color: 0x151217, roughness: 0.7, metalness: 0.8 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa63f });
  for (const [tx, tz] of TORCH_POSITIONS) {
    const stand = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 250, 10), standMat);
    pole.position.y = 125;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(28, 16, 24, 12), standMat);
    bowl.position.y = 258;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(13, 12, 10), flameMat);
    flame.position.y = 282;
    const light = new THREE.PointLight(0xff8c3a, TORCH_BASE_INTENSITY, 900, 2);
    light.position.y = 290;
    stand.add(pole, bowl, flame, light);
    stand.position.set(tx, 0, tz);
    torchGroup.add(stand);
    torchLights.push(light);
    torchFlames.push(flame);
  }
  scene.add(torchGroup);

  // ── The collectible gold piece (one per calendar month) ─────────────
  // Floats beside the deck; tap it and the page posts to /api/gold/collect.
  // The server is the authority on crediting — the scene only shows/hides it.
  const goldGroup = new THREE.Group();
  const goldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(22, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffd700, metalness: 1.0, roughness: 0.25,
      emissive: 0xaa7700, emissiveIntensity: 0.8,
    })
  );
  const goldBaseY = 74;
  goldGroup.add(goldMesh);
  goldGroup.position.set(250, goldBaseY, 110);
  scene.add(goldGroup);

  // ── Interaction state ────────────────────────────────────────────────
  let raising = false;
  let lift = 0;
  let dropping = false;
  let splitT = -1; // -1 = whole log, 0..1 = splitting animation
  let splitDone = false;
  let engineState = 'ORBITING';
  let orbitAngle = 0.6;
  const insideCameraPos = new THREE.Vector3(0, 0.001, 330);
  const centerTarget = new THREE.Vector3(0, 300, 0);
  const clock = new THREE.Clock();
  let elapsed = 0;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let rafId = 0;
  let disposed = false;

  // Part hit-testing registry (priority order matters).
  const partTargets = [
    { id: 'lever', objects: [leverGroup] },
    { id: 'blade', objects: [bladeGroup] },
    { id: 'log', objects: [logGroup] },
    { id: 'collar', objects: [collarBottom, collarTop] },
    { id: 'upright', objects: [towerL, towerR] },
    { id: 'crossbar', objects: [crossbar] },
    { id: 'deck', objects: [deck, platform] },
  ];

  function castAt(clientX, clientY, objects) {
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(objects, true).length > 0;
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
  }
  resize();
  window.addEventListener('resize', resize);

  function loop() {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    if (contextGuard.isLost()) return; // frozen while the context is gone
    const dt = reducedMotion ? 0 : Math.min(clock.getDelta(), 0.1);
    elapsed += dt;
    const t = reducedMotion ? 0 : elapsed;


    // Winch wheel spins while winding.
    if (raising && !reducedMotion) {
      leverGroup.rotation.x += dt * 4;
    }

    // Split animation: halves tip outward and settle.
    if (splitT >= 0 && splitT < 1 && !reducedMotion) {
      splitT = Math.min(1, splitT + dt / 0.9);
      const e = splitT * splitT;
      halfL.rotation.z = e * 1.1;
      halfL.position.x = -32.5 - e * 55;
      halfL.position.y = LOG_Y - e * e * 95;
      halfR.rotation.z = -e * 1.1;
      halfR.position.x = 32.5 + e * 55;
      halfR.position.y = LOG_Y - e * e * 95;
    }

    // Sawdust physics.
    if (sawLife >= 0 && !reducedMotion) {
      sawLife += dt;
      for (let i = 0; i < SAW_COUNT; i++) {
        sawVel[i * 3 + 1] -= 500 * dt;
        sawPos[i * 3] += sawVel[i * 3] * dt;
        sawPos[i * 3 + 1] += sawVel[i * 3 + 1] * dt;
        sawPos[i * 3 + 2] += sawVel[i * 3 + 2] * dt;
        if (sawPos[i * 3 + 1] < 24) sawPos[i * 3 + 1] = 24;
      }
      sawGeo.attributes.position.needsUpdate = true;
      sawMat.opacity = Math.max(0, 0.95 * (1 - sawLife / 1.2));
      if (sawLife > 1.2) sawLife = -1;
    }

    // Head Chop animation: pop off, roll, dizzy; escape yank;
    // elastic respawn pop. All playful, all stars, no gore.
    if (subject === 'head' && headAnim !== 'home') {
      headT += reducedMotion ? 1 : dt;
      if (headAnim === 'chopped') {
        headVel.y -= 900 * dt;
        headGroup.position.addScaledVector(headVel, dt);
        headGroup.rotation.z -= dt * 3;
        // Falls into the basket (x=-118, rim y=90) and settles.
        const inBasket = Math.hypot(headGroup.position.x + 118,
          headGroup.position.z) < 52;
        const floorY = inBasket ? 96 : 64;
        if (headGroup.position.y < floorY) {
          headGroup.position.y = floorY;
          headVel.y = Math.abs(headVel.y) * 0.3;
          headVel.x *= 0.55;
          headVel.z *= 0.55;
          if (inBasket) { // settle toward basket centre
            headGroup.position.x += (-118 - headGroup.position.x) * 0.12;
            headGroup.position.z += (0 - headGroup.position.z) * 0.12;
          }
        }
        // Body wiggles, arms wave — cartoon, not grim.
        torso.rotation.x = Math.sin(t * 18) * 0.08;
        arms.forEach((arm, i) => { arm.rotation.x = Math.sin(t * 14 + i * 2) * 0.7; });
      } else if (headAnim === 'escaping') {
        const e = Math.min(1, headT / 0.45);
        const back = 1 - Math.pow(1 - e, 3);
        headGroup.position.set(HEAD_HOME.x + back * 150, LOG_Y + Math.sin(e * Math.PI) * 26, 0);
        headGroup.rotation.set(Math.PI / 2 - back * 0.9, 0, -0.35 - back * 0.2);
        if (e >= 1) headAnim = 'escaped-hold';
      } else if (headAnim === 'respawning') {
        const e = Math.min(1, headT / 0.55);
        // Elastic pop back onto the neck.
        const pop = 1 + Math.sin(e * Math.PI) * 0.45 * (1 - e);
        headGroup.position.lerp(HEAD_HOME, reducedMotion ? 1 : 0.22);
        headGroup.rotation.z *= 0.8;
        headGroup.rotation.x *= 0.8;
        headGroup.scale.setScalar(Math.max(0.01, e) * pop);
        if (e >= 1) {
          headGroup.position.copy(HEAD_HOME);
          headGroup.rotation.copy(HEAD_PRONE);
          headGroup.scale.setScalar(1);
          eyes.forEach((eye) => { eye.visible = true; });
          xEyes.visible = false;
          headAnim = 'home';
        }
      }
    }
    // Star burst physics.
    if (starLife >= 0 && !reducedMotion) {
      starLife += dt;
      for (let i = 0; i < STAR_COUNT; i++) {
        starVel[i * 3 + 1] -= 620 * dt;
        starPos[i * 3] += starVel[i * 3] * dt;
        starPos[i * 3 + 1] += starVel[i * 3 + 1] * dt;
        starPos[i * 3 + 2] += starVel[i * 3 + 2] * dt;
      }
      starGeo.attributes.position.needsUpdate = true;
      starMat.opacity = Math.max(0, 1 - starLife / 1.1);
      if (starLife > 1.1) starLife = -1;
    }

    // Impact flash fades fast (restrained: peak 500, no white-out).
    impactLight.intensity = THREE.MathUtils.lerp(impactLight.intensity, 0, reducedMotion ? 1 : 0.15);

    // Torch flicker: cheap sin-based intensity wobble (frozen in calm mode).
    if (!reducedMotion) {
      for (let i = 0; i < torchLights.length; i++) {
        const f = torchFlicker(i, t);
        torchLights[i].intensity = TORCH_BASE_INTENSITY * f;
        torchFlames[i].scale.setScalar(1 + (f - 1) * 0.9);
      }
    }

    // Gold piece: slow spin and gentle bob (frozen in calm mode).
    if (goldGroup.visible && !reducedMotion) {
      goldMesh.rotation.y += dt * 0.9;
      goldGroup.position.y = goldBaseY + Math.sin(t * 2) * 9;
    }

    if (engineState === 'ORBITING') {
      if (!reducedMotion) {
        orbitAngle += 0.002;
        camera.position.set(
          Math.sin(orbitAngle) * 700,
          230 + Math.sin(t * 0.8) * 30,
          Math.cos(orbitAngle) * 700
        );
        camera.lookAt(centerTarget);
      } else {
        camera.position.set(Math.sin(orbitAngle) * 700, 230, Math.cos(orbitAngle) * 700);
        camera.lookAt(centerTarget);
      }
    } else if (engineState === 'ZOOMING') {
      if (reducedMotion) {
        camera.position.copy(insideCameraPos);
        engineState = 'INSIDE';
        controls.enabled = true;
        controls.target.copy(centerTarget);
        onZoomComplete();
      } else {
        camera.position.lerp(insideCameraPos, 0.025);
        camera.lookAt(centerTarget);
        if (camera.position.distanceTo(insideCameraPos) < 2.0) {
          engineState = 'INSIDE';
          controls.enabled = true;
          controls.target.copy(centerTarget);
          onZoomComplete();
        }
      }
    } else if (engineState === 'INSIDE') {
      controls.update();
      // Keep the pan target near the machine so the camera can't be lost.
      const clamped = clampTarget(controls.target);
      controls.target.set(clamped.x, clamped.y, clamped.z);
    }

    composer.render();
  }
  loop();

  return {
    beginZoom() {
      if (engineState === 'ORBITING') engineState = 'ZOOMING';
    },
    hitLever(clientX, clientY) {
      return castAt(clientX, clientY, [leverGroup]);
    },
    hitBlade(clientX, clientY) {
      return castAt(clientX, clientY, [bladeGroup]);
    },
    // Returns a part id for the examine mode, or null.
    hitPart(clientX, clientY) {
      for (const part of partTargets) {
        if (castAt(clientX, clientY, part.objects)) return part.id;
      }
      return null;
    },
    // True when the pointer lands on the visible gold piece. Hidden pieces
    // (collected until next month) never hit — raycast could still find an
    // invisible group, so the visibility guard is explicit.
    hitGoldPiece(clientX, clientY) {
      if (!goldGroup.visible) return false;
      return castAt(clientX, clientY, [goldGroup]);
    },
    // Hide (after collection) or restore the gold piece. The server decides
    // whether a collection credits; the page decides when to hide.
    setGoldPieceVisible(v) {
      goldGroup.visible = !!v;
    },
    setLift(v) {
      lift = Math.max(0, Math.min(1, v));
      bladeGroup.position.y = THREE.MathUtils.lerp(BLADE_DOWN_Y, BLADE_TOP_Y, lift);
    },
    setRaising(active) {
      raising = active;
    },
    beginDrop() {
      dropping = true;
    },
    // p: 0..1 drop progress; eased as a free-fall inside the scene.
    setDropProgress(p) {
      const e = Math.pow(Math.max(0, Math.min(1, p)), 3);
      bladeGroup.position.y = THREE.MathUtils.lerp(BLADE_TOP_Y, BLADE_DOWN_Y, e);
      if (reducedMotion) {
        bladeGroup.position.y = BLADE_DOWN_Y;
      }
    },
    triggerSplit() {
      if (splitDone) return;
      splitDone = true;
      dropping = false;
      raising = false;
      if (reducedMotion) {
        splitT = 1;
        halfL.rotation.z = 1.1;
        halfL.position.set(-87.5, 26, 0);
        halfR.rotation.z = -1.1;
        halfR.position.set(87.5, 26, 0);
      } else {
        splitT = 0;
        burstSawdust();
        impactLight.intensity = 500; // restrained flash
      }
      onSplit();
    },
    resetLog() {
      splitDone = false;
      splitT = -1;
      halfL.rotation.z = 0;
      halfL.position.set(-32.5, LOG_Y, 0);
      halfR.rotation.z = 0;
      halfR.position.set(32.5, LOG_Y, 0);
      bladeGroup.position.y = BLADE_DOWN_Y;
      sawLife = -1;
      sawMat.opacity = 0;
    },
    // Head Chop: swap the subject on the machine.
    setSubject(next) {
      subject = next === 'head' ? 'head' : 'log';
      charGroup.visible = subject === 'head';
      logGroup.visible = subject === 'log';
      if (subject === 'head') this.resetSubject();
    },
    getSubject() {
      return subject;
    },
    // Blade landed: head pops off with stars, dizzy X eyes.
    triggerChop() {
      if (subject !== 'head') return;
      headAnim = 'chopped';
      headT = 0;
      // Toward the basket, a cartoon hop — not across the plaza.
      headVel.set(-150 - Math.random() * 40, 240, (Math.random() - 0.5) * 60);
      eyes.forEach((eye) => { eye.visible = false; });
      xEyes.visible = true;
      burstStars(HEAD_HOME.x, LOG_Y + 16, 30);
      impactLight.intensity = 380;
      onSplit(); // page thunk/haptics, same as the log split
    },
    // Yanked out in time: head + grin slide clear of the blade.
    triggerEscape() {
      if (subject !== 'head') return;
      headAnim = 'escaping';
      headT = 0;
      burstStars(HEAD_HOME.x + 60, LOG_Y + 30, 30);
    },
    // Respawn: head pops back onto the neck, good as new.
    respawnHead() {
      if (subject !== 'head') return;
      headAnim = 'respawning';
      headT = 0;
      headGroup.scale.setScalar(0.01);
      torso.rotation.x = 0;
      arms.forEach((arm) => { arm.rotation.x = 0; });
      burstStars(HEAD_HOME.x, LOG_Y + 20, 30);
    },
    resetSubject() {
      headAnim = 'home';
      headT = 0;
      headGroup.position.copy(HEAD_HOME);
      headGroup.rotation.copy(HEAD_PRONE);
      headGroup.scale.setScalar(1);
      eyes.forEach((eye) => { eye.visible = true; });
      xEyes.visible = false;
      torso.rotation.x = 0;
      arms.forEach((arm) => { arm.rotation.x = 0; });
      starLife = -1;
      starMat.opacity = 0;
    },
    dispose() {
      contextGuard.dispose();
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            for (const key of Object.keys(m)) {
              const v = m[key];
              if (v && v.isTexture) v.dispose();
            }
            m.dispose();
          }
        }
      });
      if (composer.dispose) composer.dispose();
      renderer.dispose();
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const lose = gl && gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    },
  };
}
