// scene.js — Camelot, the Excalibur open world (Merlin,
// Dec 19 2026). First-person walker: castle courtyard, the Round
// Table with Arthur + twelve knights, Merlin by the stone,
// tournament tents, training lists, and Mordred's raiders
// patrolling beyond the walls for the ATTACK orb. The hilt
// sticks out of the stone; clicking it plays the ceremony scene
// (Merlin, Dec 20 2026): the traveller walks up, grabs the hilt,
// physically pulls the sword free as light answers, walks to the
// knights, and Arthur knights them Defender of Camelot and all
// its subsidiaries. Page owns grant/persistence + SKIP orb.
//
// Universal controls: joystick move (page's ControlsCore feeds
// moveRef), swipe/drag look with ease-back to heading (the shared
// recenterLookOffset — consumed, never re-implemented), heading
// turns toward travel while the stick is pushed. No barriers, no
// world clamp: solid objects (stone, table, towers, knights) push
// the walker out, the grass runs to the fog in every direction.
//
// Surfaces wear the wrap registry (lib/excalibur/wraps.js):
// procedural canvas fallbacks today, planned art swaps in per
// surface when the graphics package returns verified.

import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { vitalsNow, vitalsDamage, vitalsRespawn } from '../../lib/vitals/bridge.js';
import { dragLookStep, recenterLookOffset } from '../../lib/world/controls-core.js';
import { createGrappleHost } from '../../lib/world/grapple-host.js';
import {
  DUMMY_COUNT,
  DUMMY_HP,
  KNIGHTS,
  MERLIN_NPC,
  PULL_RANGE_M,
  RAIDER_COUNT,
  RAIDER_HP,
  lightningChain,
  pickTarget,
} from '../../lib/excalibur/core.js';
import { wrapById } from '../../lib/excalibur/wraps.js';
import { paintKnightingScroll } from '../../lib/excalibur/knighting-scroll.js';
import { playChoirSwell, playLightning } from '../../lib/excalibur/sound.js';
import {
  ARTHUR_MEET,
  CEREMONY_PHASES,
  KNEEL_SPOT,
  STONE_STAND,
  ceremonyStateAt,
  ceremonyTotalSeconds,
  easeInOut,
  swordCreep,
  swordFreeAtSeconds,
} from '../../lib/excalibur/ceremony.js';

export const SPAWN = Object.freeze({ x: 0, z: 34, yaw: 0 });
export const STONE_POS = Object.freeze({ x: 0, z: 0 });
const TABLE_POS = { x: 0, z: -26 };
const WALK_SPEED = 7; // m/s (derived walker pace)
const EYE_Y = 1.7;

function wrapTexture(id, rx = 1, ry = 1) {
  const w = wrapById(id);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = w ? w.base : '#cccccc';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = w ? w.accent : '#888888';
  g.strokeStyle = w ? w.accent : '#888888';
  const pattern = w ? w.pattern : 'plain';
  if (pattern === 'planks') {
    for (let y = 0; y < 256; y += 32) { g.globalAlpha = 0.55; g.fillRect(0, y, 256, 3); }
  } else if (pattern === 'stripes') {
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 256);
  } else if (pattern === 'dots') {
    for (let y = 16; y < 256; y += 42) for (let x = 16; x < 256; x += 42) {
      g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    }
  } else if (pattern === 'waves') {
    g.lineWidth = 5; g.globalAlpha = 0.7;
    for (let y = 12; y < 256; y += 28) {
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 22 + y) * 5);
      g.stroke();
    }
  } else if (pattern === 'lattice') {
    g.lineWidth = 7; g.globalAlpha = 0.65;
    for (let i = -256; i < 512; i += 42) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke();
      g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke();
    }
  } else if (pattern === 'panels') {
    g.lineWidth = 4; g.globalAlpha = 0.8;
    for (let i = 0; i <= 256; i += 64) {
      g.strokeRect(i, 0, 64, 256); g.strokeRect(0, i, 256, 64);
    }
    g.globalAlpha = 0.25; g.fillRect(8, 8, 48, 240);
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  // Wrap rule: mirrored repeat on both axes, seamless tiling.
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function nameSprite(text, colour = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.font = '700 44px system-ui, sans-serif';
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,0.85)';
  g.shadowBlur = 8;
  g.fillStyle = colour;
  g.fillText(text, 256, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false,
  }));
  sprite.scale.set(3.4, 0.64, 1);
  return sprite;
}

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.85, metalness: 0.05, ...opts,
});

// One standing figure: legs, tabard torso, arms, head, shield,
// sheathed sword. Knights wear their heraldic colours; raiders
// wear Mordred black/red; Merlin gets robe + pointed hat.
function buildFigure({ colour, accent, wizard = false, raider = false }) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  let armL = null;
  let armR = null;
  let legL = null;
  let legR = null;
  group.add(body);
  const cloth = mat(colour);
  const trim = mat(accent);
  const steel = mat(0xb8bcc4, { metalness: 0.75, roughness: 0.35 });
  const skin = mat(0xd9a37e);

  if (wizard) {
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.52, 1.55, 12), cloth);
    robe.position.y = 0.78;
    body.add(robe);
  } else {
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 8), mat(0x3a3f4a));
      leg.position.set(side * 0.16, 0.43, 0);
      body.add(leg);
      if (side < 0) legL = leg; else legR = leg;
    }
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.85, 12), cloth);
    torso.position.y = 1.28;
    body.add(torso);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 12), trim);
    belt.position.y = 0.92;
    body.add(belt);
  }
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.72, 8), cloth);
    arm.position.set(side * 0.44, 1.32, 0);
    arm.rotation.z = side * 0.18;
    body.add(arm);
    if (side < 0) armL = arm; else armR = arm;
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), skin);
  head.position.y = 1.92;
  body.add(head);
  if (wizard) {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.62, 10), mat(0xe8e8f0));
    beard.position.set(0, 1.62, 0.1);
    beard.rotation.x = Math.PI;
    body.add(beard);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 12), cloth);
    hat.position.y = 2.42;
    hat.rotation.z = 0.12;
    body.add(hat);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8), mat(0x6b4a2a));
    staff.position.set(0.55, 1.05, 0.1);
    body.add(staff);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 12, 10),
      mat(0x9fe8ff, { emissive: 0x33bbff, emissiveIntensity: 1.4 }),
    );
    orb.position.set(0.55, 2.16, 0.1);
    body.add(orb);
  } else {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.3, 12), steel);
    helm.position.y = 2.08;
    body.add(helm);
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.44), trim);
    plume.position.y = 2.32;
    body.add(plume);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.06), trim);
    shield.position.set(-0.52, 1.22, 0.18);
    shield.rotation.y = 0.35;
    body.add(shield);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.02), steel);
    sword.position.set(0.5, 0.85, 0.05);
    sword.rotation.z = 0.25;
    body.add(sword);
  }
  if (raider) body.rotation.x = 0.06; // hunched menace
  return { group, body, armL, armR, legL, legR };
}

function buildSword(scale = 1) {
  const group = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    map: wrapTexture('excalibur-blade', 1, 2),
    emissive: 0x66d9ff,
    emissiveIntensity: 0.85,
    color: 0xdff6ff,
    metalness: 0.9,
    roughness: 0.18,
  });
  const bladeGeo = new THREE.CylinderGeometry(0.012, 0.055, 1.05, 4);
  bladeGeo.translate(0, 0.525, 0);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.scale.set(1, 1, 0.28);
  group.add(blade);
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.05, 0.07),
    mat(0xc9a227, { metalness: 0.85, roughness: 0.3 }),
  );
  group.add(guard);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 10), mat(0x2a1a12));
  grip.position.y = -0.13;
  group.add(grip);
  const pommel = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 14, 12),
    mat(0x7a1f1f, { emissive: 0xaa2233, emissiveIntensity: 0.7 }),
  );
  pommel.position.y = -0.27;
  group.add(pommel);
  group.scale.setScalar(scale);
  return { group, bladeMat };
}

export function createCamelotScene(canvas, options = {}) {
  const {
    moveRef = { current: { x: 0, y: 0 } },
    jumpRef = { current: false },
    reducedMotion = false,
    onNearStone = () => {},
    onNearNpc = () => {},
    onHiltTap = () => {},
    onSwordDrawn = () => {},
    onCeremonyDone = () => {},
  } = options;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87bfe8);
  scene.fog = new THREE.Fog(0xa8cdea, 90, 320);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 900);
  scene.add(camera);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const contextGuard = guardCanvasContext(canvas, { label: 'CAMELOT' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Daylight with an ambient floor — nothing fully dark (glow law).
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x4a6b3a, 1.15));
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
  sun.position.set(60, 90, 30);
  scene.add(sun);
  const strikeLight = new THREE.PointLight(0x9fe8ff, 0, 90);
  strikeLight.position.set(0, 8, 0);
  scene.add(strikeLight);

  const solids = []; // { x, z, r } push-out circles
  const addSolid = (x, z, r) => solids.push({ x, z, r });

  // ── Ground: grass to the fog, flagstone courtyard, lake ──────
  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(420, 48),
    new THREE.MeshStandardMaterial({ map: wrapTexture('courtyard-grass', 90, 90), roughness: 1 }),
  );
  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);
  const courtyard = new THREE.Mesh(
    new THREE.CircleGeometry(24, 40),
    new THREE.MeshStandardMaterial({ map: wrapTexture('courtyard-stone', 14, 14), roughness: 0.95 }),
  );
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.y = 0.02;
  scene.add(courtyard);
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(34, 36),
    new THREE.MeshStandardMaterial({ map: wrapTexture('lake-water', 8, 8), roughness: 0.25, metalness: 0.35 }),
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(96, 0.03, -10);
  scene.add(lake);

  // ── Castle ring: curtain wall segments + towers, gate south ──
  const wallMat = new THREE.MeshStandardMaterial({ map: wrapTexture('castle-wall', 3, 1), roughness: 0.95 });
  const roofMat = new THREE.MeshStandardMaterial({ map: wrapTexture('tower-roof', 4, 1), roughness: 0.8 });
  const WALL_R = 48;
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * Math.PI * 2;
    // Gate gap facing spawn (south, +z): skip segments near a=PI/2.
    const gateDist = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
    if (gateDist < 0.24) continue;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(11, 9, 2.2), wallMat);
    seg.position.set(Math.cos(a) * WALL_R, 4.5, Math.sin(a) * WALL_R);
    seg.rotation.y = -a + Math.PI / 2;
    scene.add(seg);
  }
  for (const deg of [45, 135, 225, 315]) {
    const a = (deg * Math.PI) / 180;
    const x = Math.cos(a) * WALL_R;
    const z = Math.sin(a) * WALL_R;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 16, 14), wallMat);
    tower.position.set(x, 8, z);
    scene.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 6, 14), roofMat);
    roof.position.set(x, 19, z);
    scene.add(roof);
    addSolid(x, z, 5);
  }
  // Gate towers flanking the south entrance.
  for (const side of [-1, 1]) {
    const x = side * 9;
    const z = WALL_R - 2;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.7, 13, 14), wallMat);
    tower.position.set(x, 6.5, z);
    scene.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 5, 14), roofMat);
    roof.position.set(x, 15.5, z);
    scene.add(roof);
    addSolid(x, z, 3.9);
  }
  // Keep behind the Round Table.
  const keep = new THREE.Mesh(new THREE.BoxGeometry(26, 20, 12), wallMat);
  keep.position.set(0, 10, -58);
  scene.add(keep);
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(15, 8, 4), roofMat);
  keepRoof.position.set(0, 24, -58);
  keepRoof.rotation.y = Math.PI / 4;
  scene.add(keepRoof);
  addSolid(0, -58, 13);

  // Banners on poles around the courtyard.
  const bannerMat = new THREE.MeshStandardMaterial({
    map: wrapTexture('banner-camelot', 1, 1), side: THREE.DoubleSide, roughness: 0.9,
  });
  const banners = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const x = Math.cos(a) * 21;
    const z = Math.sin(a) * 21;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 6.4, 8), mat(0x6b4a2a));
    pole.position.set(x, 3.2, z);
    scene.add(pole);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.6), bannerMat);
    banner.position.set(x, 4.7, z);
    scene.add(banner);
    banners.push(banner);
    addSolid(x, z, 0.35);
  }

  // Tournament tents east + west.
  const tentMat = new THREE.MeshStandardMaterial({ map: wrapTexture('tent-canvas', 2, 1), roughness: 0.95 });
  for (const [x, z] of [[-30, -8], [-32, 6], [30, -8], [32, 6], [-28, -20], [28, -20]]) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(3.6, 4.6, 10), tentMat);
    tent.position.set(x, 2.3, z);
    scene.add(tent);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0xc9a227, { metalness: 0.8 }));
    finial.position.set(x, 4.85, z);
    scene.add(finial);
    addSolid(x, z, 3.4);
  }

  // Trees (deterministic scatter outside the walls + a few in).
  let seed = 20261219;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const trunkMat = mat(0x5a3d24);
  const leafMat = mat(0x2f6b2f);
  for (let i = 0; i < 70; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 58 + rand() * 130;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - 96, z + 10) < 38) continue; // keep the lake clear
    const h = 3.4 + rand() * 2.6;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, h, 7), trunkMat);
    trunk.position.set(x, h / 2, z);
    scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.7 + rand() * 1.1, 10, 8), leafMat);
    crown.position.set(x, h + 1.4, z);
    scene.add(crown);
    if (r < 75) addSolid(x, z, 0.6);
  }

  // ── The stone + Excalibur embedded ───────────────────────────
  const stoneGroup = new THREE.Group();
  stoneGroup.position.set(STONE_POS.x, 0, STONE_POS.z);
  const stoneMat = new THREE.MeshStandardMaterial({ map: wrapTexture('stone-anvil', 2, 2), roughness: 0.95 });
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), stoneMat);
  stone.scale.set(1.25, 0.85, 1.05);
  stone.position.y = 0.72;
  stoneGroup.add(stone);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.35, 20), stoneMat);
  plinth.position.y = 0.17;
  stoneGroup.add(plinth);
  scene.add(stoneGroup);
  addSolid(STONE_POS.x, STONE_POS.z, 1.9);

  // The hilt sticks out of the stone (Merlin, Dec 20 2026):
  // blade buried, guard at the stone's crown, grip + pommel
  // above it, waiting for a hand. Clicking the hilt starts the
  // ceremony.
  const STONE_SWORD_Y = 1.72;
  const stoneSword = buildSword(1.15);
  stoneSword.group.position.set(STONE_POS.x, STONE_SWORD_Y, STONE_POS.z);
  stoneSword.group.rotation.set(Math.PI, 0, 0.05);
  scene.add(stoneSword.group);
  const swordGlow = new THREE.PointLight(0x66d9ff, 14, 16);
  swordGlow.position.set(STONE_POS.x, 2.4, STONE_POS.z);
  scene.add(swordGlow);
  // Generous invisible tap target around the hilt (phone fingers).
  const hiltHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hiltHit.position.set(STONE_POS.x, 2.02, STONE_POS.z);
  scene.add(hiltHit);

  // Cracks of light across the stone, revealed as the pull
  // strains: jagged additive lines radiating from the blade slot.
  const crackMat = new THREE.LineBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  {
    let crackSeed = 19631225;
    const crand = () => {
      crackSeed = (crackSeed * 1664525 + 1013904223) >>> 0;
      return crackSeed / 4294967296;
    };
    for (let c = 0; c < 8; c += 1) {
      const a = (c / 8) * Math.PI * 2 + crand() * 0.5;
      const pts = [];
      let r = 0.12;
      let y = 1.78;
      let ang = a;
      for (let step = 0; step < 5; step += 1) {
        pts.push(new THREE.Vector3(
          STONE_POS.x + Math.cos(ang) * r * 1.2,
          y,
          STONE_POS.z + Math.sin(ang) * r,
        ));
        r += 0.24 + crand() * 0.18;
        y -= 0.16 + crand() * 0.14;
        ang += (crand() - 0.5) * 0.55;
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      scene.add(new THREE.Line(geo, crackMat));
    }
  }

  // Heavenly light beam over the stone (the legend's beat,
  // original staging): additive shaft, fades in on the grab,
  // full gold as the sword comes free.
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lightBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 2.5, 30, 20, 1, true),
    beamMat,
  );
  lightBeam.position.set(STONE_POS.x, 16.5, STONE_POS.z);
  scene.add(lightBeam);

  // Sparkles drifting in the beam.
  const SPARKLE_COUNT = 140;
  const sparklePos = new Float32Array(SPARKLE_COUNT * 3);
  const sparkleSeed = new Float32Array(SPARKLE_COUNT);
  for (let i = 0; i < SPARKLE_COUNT; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 2.1;
    sparklePos[i * 3] = STONE_POS.x + Math.cos(a) * r;
    sparklePos[i * 3 + 1] = Math.random() * 7;
    sparklePos[i * 3 + 2] = STONE_POS.z + Math.sin(a) * r;
    sparkleSeed[i] = Math.random() * Math.PI * 2;
  }
  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
  const sparkleMat = new THREE.PointsMaterial({
    color: 0xfff2c8, size: 0.09, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  scene.add(sparkles);

  // ── The Round Table + knights ────────────────────────────────
  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(5, 5, 0.32, 36),
    new THREE.MeshStandardMaterial({ map: wrapTexture('round-table', 3, 3), roughness: 0.7 }),
  );
  table.position.set(TABLE_POS.x, 1.02, TABLE_POS.z);
  scene.add(table);
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 0.9, 14), mat(0x4a3220));
  tableBase.position.set(TABLE_POS.x, 0.45, TABLE_POS.z);
  scene.add(tableBase);
  addSolid(TABLE_POS.x, TABLE_POS.z, 5.3);
  const tableSign = nameSprite('THE ROUND TABLE', '#ffe9a8');
  tableSign.position.set(TABLE_POS.x, 3.6, TABLE_POS.z);
  tableSign.scale.set(6.4, 1.2, 1);
  scene.add(tableSign);

  // THE KNIGHTING SCROLL (Merlin, Dec 21 2026): the ceremony
  // script as an original graphic banner behind the Round Table,
  // readable from the courtyard and the dubbing spot. Two faces
  // back-to-back on an opaque plate, so the words never mirror
  // from behind; the painted border motif mirrors on every edge
  // and the texture itself is MirroredRepeat on both axes.
  {
    const scrollCanvas = document.createElement('canvas');
    scrollCanvas.width = 1536;
    scrollCanvas.height = 864;
    paintKnightingScroll(scrollCanvas.getContext('2d'), scrollCanvas.width, scrollCanvas.height);
    const scrollTex = new THREE.CanvasTexture(scrollCanvas);
    scrollTex.wrapS = THREE.MirroredRepeatWrapping;
    scrollTex.wrapT = THREE.MirroredRepeatWrapping;
    scrollTex.colorSpace = THREE.SRGBColorSpace;
    scrollTex.anisotropy = 8;
    const scrollMat = new THREE.MeshStandardMaterial({
      map: scrollTex,
      emissive: 0xffffff,
      emissiveMap: scrollTex,
      emissiveIntensity: 0.32,
      roughness: 0.82,
    });
    const scrollGroup = new THREE.Group();
    scrollGroup.position.set(0, 5.35, -36.5);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(12.4, 7.1, 0.18),
      mat(0x2a1a12, { roughness: 0.9 }),
    );
    scrollGroup.add(plate);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(12, 6.75), scrollMat);
    front.position.z = 0.11;
    scrollGroup.add(front);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 6.75), scrollMat);
    back.position.z = -0.11;
    back.rotation.y = Math.PI;
    scrollGroup.add(back);
    const rollMat = mat(0x6b4a2a, { roughness: 0.75 });
    for (const y of [-3.62, 3.62]) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 13.1, 14), rollMat);
      roll.rotation.z = Math.PI / 2;
      roll.position.y = y;
      scrollGroup.add(roll);
    }
    for (const x of [-6.55, 6.55]) {
      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 14, 10),
        mat(0xc9a227, { metalness: 0.8, roughness: 0.3 }),
      );
      finial.position.set(x, 3.62, 0);
      scrollGroup.add(finial);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 9.4, 10), rollMat);
      post.position.set(x, -4.55, -0.28);
      scrollGroup.add(post);
      addSolid(x, -36.78, 0.35);
    }
    scene.add(scrollGroup);
  }

  const knightNpcs = KNIGHTS.map((knight, i) => {
    const a = (i / KNIGHTS.length) * Math.PI * 2 - Math.PI / 2;
    const x = TABLE_POS.x + Math.cos(a) * 6.6;
    const z = TABLE_POS.z + Math.sin(a) * 6.6;
    const fig = buildFigure(knight);
    fig.group.position.set(x, 0, z);
    fig.group.rotation.y = Math.atan2(TABLE_POS.x - x, TABLE_POS.z - z);
    scene.add(fig.group);
    const label = nameSprite(knight.name, '#ffffff');
    label.position.set(x, 2.95, z);
    scene.add(label);
    addSolid(x, z, 0.65);
    return {
      ...knight, x, z, group: fig.group, body: fig.body,
      armL: fig.armL, armR: fig.armR, phase: i * 0.7,
      homeRotY: fig.group.rotation.y,
    };
  });

  const merlinFig = buildFigure({ ...MERLIN_NPC, wizard: true });
  merlinFig.group.position.set(3.1, 0, 2.6);
  merlinFig.group.rotation.y = Math.atan2(STONE_POS.x - 3.1, STONE_POS.z - 2.6);
  scene.add(merlinFig.group);
  const merlinLabel = nameSprite('Merlin', '#bfe3ff');
  merlinLabel.position.set(3.1, 3.25, 2.6);
  scene.add(merlinLabel);
  addSolid(3.1, 2.6, 0.65);
  const merlinNpc = { ...MERLIN_NPC, x: 3.1, z: 2.6, group: merlinFig.group, body: merlinFig.body, phase: 0 };

  // The traveller's visible character, shown only during the
  // ceremony (play is first-person): deep blue + gold, no shield
  // until knighted — the sword is the point.
  const hero = buildFigure({ colour: '#27408b', accent: '#c9a227' });
  hero.group.visible = false;
  scene.add(hero.group);
  const heroSword = buildSword(0.95);
  heroSword.group.visible = false;
  scene.add(heroSword.group);
  // Arthur's dubbing sword, shown only for the shoulder taps.
  const arthurSword = buildSword(0.9);
  arthurSword.group.visible = false;
  scene.add(arthurSword.group);
  const arthur = knightNpcs[0];
  const arthurHome = { x: arthur.x, z: arthur.z, rotY: arthur.homeRotY };

  // ── Training dummies (the lists, west) ───────────────────────
  const dummyMat = new THREE.MeshStandardMaterial({ map: wrapTexture('training-dummy', 1, 1), roughness: 1 });
  const targets = [];
  for (let i = 0; i < DUMMY_COUNT; i += 1) {
    const x = -17;
    const z = 2 + i * 5;
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.5, 8), mat(0x6b4a2a));
    post.position.y = 0.75;
    group.add(post);
    const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.15, 10), dummyMat);
    sack.position.y = 1.55;
    group.add(sack);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.12), mat(0x6b4a2a));
    cross.position.y = 1.85;
    group.add(cross);
    scene.add(group);
    addSolid(x, z, 0.7);
    targets.push({
      id: `dummy-${i}`, kind: 'dummy', x, z, hp: DUMMY_HP, maxHp: DUMMY_HP,
      group, respawnAt: 0, flashUntil: 0, home: { x, z },
    });
  }

  // ── Mordred's raiders patrolling beyond the walls ────────────
  for (let i = 0; i < RAIDER_COUNT; i += 1) {
    const a = (i / RAIDER_COUNT) * Math.PI * 2 + 0.5;
    const home = { x: Math.cos(a) * 66, z: Math.sin(a) * 66 };
    const fig = buildFigure({ colour: 0x1c1c22, accent: 0x8e1f1f, raider: true });
    fig.group.position.set(home.x, 0, home.z);
    scene.add(fig.group);
    const label = nameSprite("Mordred's Raider", '#ff9a9a');
    label.position.set(home.x, 2.95, home.z);
    scene.add(label);
    targets.push({
      id: `raider-${i}`, kind: 'raider', x: home.x, z: home.z, hp: RAIDER_HP, maxHp: RAIDER_HP,
      group: fig.group, body: fig.body, label, respawnAt: 0, flashUntil: 0,
      home, waypoint: null, swingAt: 0, phase: i * 1.3,
    });
  }

  // ── Lightning bolt visuals (jagged line segments, short TTL) ─
  const bolts = [];
  function spawnBolt(from, to, colour = 0x9fe8ff) {
    const segments = 14;
    const positions = new Float32Array((segments + 1) * 3);
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const jitter = i === 0 || i === segments ? 0 : 0.55 * Math.sin(t * Math.PI);
      positions[i * 3] = from.x + (to.x - from.x) * t + (Math.random() - 0.5) * jitter;
      positions[i * 3 + 1] = from.y + (to.y - from.y) * t + (Math.random() - 0.5) * jitter;
      positions[i * 3 + 2] = from.z + (to.z - from.z) * t + (Math.random() - 0.5) * jitter;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
      color: colour, transparent: true, opacity: 1,
    }));
    scene.add(line);
    bolts.push({ line, bornAt: performance.now(), ttl: 260 });
    strikeLight.position.set(to.x, 3.2, to.z);
    strikeLight.intensity = 260;
  }

  // ── Viewmodel: Excalibur in hand when equipped ───────────────
  const handSword = buildSword(0.62);
  handSword.group.position.set(0.34, -0.42, -0.72);
  handSword.group.rotation.set(0.5, 0.15, -0.35);
  handSword.group.visible = false;
  handSword.group.userData.grappleSkip = true; // viewmodel is never a grapple target
  camera.add(handSword.group);
  let swingAt = -1e9;

  // ── Walker state ─────────────────────────────────────────────
  const player = { x: SPAWN.x, z: SPAWN.z, y: 0, vy: 0, yaw: SPAWN.yaw }; // HP: universal vitals only
  let look = { yaw: 0, pitch: 0 };
  let dragging = false;
  let dragLast = null;
  const keys = new Set();
  let swordInStone = true;
  let ceremony = null; // { kind, startAt, from, drawn, choirGrab }
  let kneelUntil = 0;
  let nearStone = false;
  let nearNpcId = null;
  let disposed = false;
  let rafId = 0;
  // UNIVERSAL GRAPPLE host adoption (Dec 21 2026): the
  // ControlsCore GRAPPLE orb drives Camelot through the shared
  // host (lib/world/grapple-host) — 200 m exact, dual tethers,
  // kinetic pull, perch on towers. Never during the ceremony.
  const grapple = createGrappleHost({
    world: 'excalibur',
    THREE, scene, camera, domElement: canvas,
    eyeHeight: EYE_Y,
    getWalker: () => ({ x: player.x, y: player.y, z: player.z }),
    setWalker: (w) => { player.x = w.x; player.z = w.z; player.y = w.y; player.vy = 0; },
    groundYAt: () => 0,
    collide: (x, z, y) => {
      if (y >= 2) return { x, z };
      let px = x; let pz = z;
      for (const sol of solids) {
        const dx = px - sol.x; const dz = pz - sol.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < sol.r + 0.45) {
          px = sol.x + (dx / d) * (sol.r + 0.45);
          pz = sol.z + (dz / d) * (sol.r + 0.45);
        }
      }
      return { x: px, z: pz };
    },
    canUse: () => (ceremony ? '🪝 Not during the ceremony.' : true),
  });
  const clock = new THREE.Clock();

  function forwardVec() {
    const yaw = player.yaw + look.yaw;
    return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  }

  let tapStart = null;
  function onPointerDown(e) {
    dragging = true;
    dragLast = { x: e.clientX, y: e.clientY };
    tapStart = { x: e.clientX, y: e.clientY, at: performance.now() };
  }
  const raycaster = new THREE.Raycaster();
  function onPointerUp(e) {
    dragging = false;
    dragLast = null;
    if (!tapStart || ceremony || !swordInStone) { tapStart = null; return; }
    const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
    const heldMs = performance.now() - tapStart.at;
    tapStart = null;
    if (moved > 14 || heldMs > 450) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects([hiltHit, stoneSword.group], true);
    if (hits.length) onHiltTap();
  }
  function onPointerMove(e) {
    if (!dragging || !dragLast) return;
    const dx = e.clientX - dragLast.x;
    const dy = e.clientY - dragLast.y;
    dragLast = { x: e.clientX, y: e.clientY };
    look = dragLookStep(look, dx, dy, canvas.clientWidth || window.innerWidth);
    look.yaw = Math.max(-2.4, Math.min(2.4, look.yaw));
  }
  function onKeyDown(e) { keys.add(e.key.toLowerCase()); }
  function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);

  function damageTarget(target, damage, now) {
    target.hp -= damage;
    target.flashUntil = now + 160;
    if (target.hp <= 0) {
      target.hp = 0;
      target.respawnAt = now + (target.kind === 'raider' ? 10000 : 6000);
      target.group.rotation.x = -Math.PI / 2.3; // felled
      target.group.position.y = 0.25;
      return true;
    }
    return false;
  }

  // ── The ceremony scene ───────────────────────────────────────
  // Click hilt -> walk up -> grab (light + choir answer) ->
  // strain (body effort, cracks of light, resistance) -> the
  // ease (sword slides free, beam, sparkles) -> procession to
  // the knights -> kneel -> Arthur dubs -> rise, knights bow.
  // Clock + phases: lib/excalibur/ceremony.js. SKIP (page orb)
  // and a failsafe past total+2s both land in finishCeremony —
  // no trap, ever.
  const camLook = new THREE.Vector3(STONE_POS.x, 1.8, STONE_POS.z);
  const camPosTarget = new THREE.Vector3();
  const camLookTarget = new THREE.Vector3();
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const lerpN = (a, b, t) => a + (b - a) * t;

  function heroWalkPose(nowMs, moving) {
    const swing = moving && !reducedMotion ? Math.sin(nowMs / 135) : 0;
    hero.group.position.y = moving && !reducedMotion ? Math.abs(Math.sin(nowMs / 135)) * 0.07 : 0;
    if (hero.legL) hero.legL.rotation.x = swing * 0.55;
    if (hero.legR) hero.legR.rotation.x = -swing * 0.55;
    hero.body.position.y = 0;
    hero.body.rotation.x = moving ? 0.06 : 0;
    return swing;
  }
  function armsPose(fig, lPos, rPos, lRotX, rRotX) {
    if (fig.armL) { fig.armL.position.set(lPos[0], lPos[1], lPos[2]); fig.armL.rotation.x = lRotX; }
    if (fig.armR) { fig.armR.position.set(rPos[0], rPos[1], rPos[2]); fig.armR.rotation.x = rRotX; }
  }
  const ARM_DOWN_L = [-0.44, 1.32, 0];
  const ARM_DOWN_R = [0.44, 1.32, 0];

  function finishCeremony() {
    if (!ceremony) return;
    const { kind } = ceremony;
    if (!ceremony.drawn) {
      ceremony.drawn = true;
      onSwordDrawn();
    }
    ceremony = null;
    swordInStone = false;
    stoneSword.group.visible = false;
    hero.group.visible = false;
    heroSword.group.visible = false;
    arthurSword.group.visible = false;
    beamMat.opacity = 0;
    sparkleMat.opacity = 0;
    crackMat.opacity = 0;
    swordGlow.intensity = 6;
    const end = kind === 'reclaim' ? STONE_STAND : KNEEL_SPOT;
    player.x = end.x;
    player.z = end.z;
    player.y = 0;
    player.vy = 0;
    player.yaw = end.yaw;
    look = { yaw: 0, pitch: 0 };
    kneelUntil = performance.now() + 4200; // knights bow
    onCeremonyDone();
  }

  function poseCeremony(nowMs, dt) {
    const elapsed = (nowMs - ceremony.startAt) / 1000;
    const kind = ceremony.kind;
    if (elapsed > ceremonyTotalSeconds(kind) + 2) { finishCeremony(); return; }
    const { phase, phaseT, done } = ceremonyStateAt(kind, elapsed);
    if (done) { finishCeremony(); return; }
    const P = CEREMONY_PHASES;

    if (!ceremony.drawn && elapsed >= swordFreeAtSeconds(kind)) {
      ceremony.drawn = true;
      onSwordDrawn();
      playChoirSwell(3.6);
      playLightning(2);
      spawnBolt(
        { x: STONE_POS.x, y: 42, z: STONE_POS.z },
        { x: STONE_POS.x, y: 2.6, z: STONE_POS.z },
        0xffffff,
      );
    }
    if (phase === P.GRAB && !ceremony.choirGrab) {
      ceremony.choirGrab = true;
      playChoirSwell(2.6);
    }

    // Beam + sparkles follow the action (stone, then the hero).
    const beamOverHero = phase === P.PROCESSION || phase === P.KNEEL
      || phase === P.DUBBING || phase === P.RISE;
    const beamX = beamOverHero ? hero.group.position.x : STONE_POS.x;
    const beamZ = beamOverHero ? hero.group.position.z : STONE_POS.z;
    lightBeam.position.x = beamX;
    lightBeam.position.z = beamZ;
    sparkles.position.set(beamX - STONE_POS.x, 0, beamZ - STONE_POS.z);
    if (sparkleMat.opacity > 0.01 && !reducedMotion) {
      const pos = sparkleGeo.attributes.position;
      for (let i = 0; i < SPARKLE_COUNT; i += 1) {
        let y = pos.getY(i) + dt * (0.35 + 0.3 * Math.sin(sparkleSeed[i]));
        if (y > 7.5) y = 0.1;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    if (phase === P.APPROACH) {
      const t = easeInOut(phaseT);
      const x = lerpN(ceremony.from.x, STONE_STAND.x, t);
      const z = lerpN(ceremony.from.z, STONE_STAND.z, t);
      hero.group.position.set(x, 0, z);
      const dx = STONE_STAND.x - ceremony.from.x;
      const dz = STONE_STAND.z - ceremony.from.z;
      hero.group.rotation.y = Math.atan2(dx, dz);
      const swing = heroWalkPose(nowMs, phaseT < 0.97);
      armsPose(hero, ARM_DOWN_L, ARM_DOWN_R, swing * 0.5, -swing * 0.5);
      stoneSword.group.visible = true;
      stoneSword.group.position.set(STONE_POS.x, STONE_SWORD_Y, STONE_POS.z);
      beamMat.opacity = 0.05 * phaseT;
      sparkleMat.opacity = 0.25 * phaseT;
      camPosTarget.set(6.8, 3.4, 10.5);
      camLookTarget.set(0, 1.6, 1.2);
    } else if (phase === P.GRAB) {
      const t = easeInOut(phaseT);
      hero.group.position.set(STONE_STAND.x, 0, STONE_STAND.z);
      hero.group.rotation.y = Math.PI; // face the stone (north)
      heroWalkPose(nowMs, false);
      hero.body.rotation.x = 0.2 * t; // lean in
      armsPose(
        hero,
        [lerpN(-0.44, -0.15, t), lerpN(1.32, 1.74, t), lerpN(0, 0.44, t)],
        [lerpN(0.44, 0.15, t), lerpN(1.32, 1.74, t), lerpN(0, 0.44, t)],
        0.95 * t, 0.95 * t,
      );
      beamMat.opacity = lerpN(0.05, 0.17, t);
      sparkleMat.opacity = lerpN(0.25, 0.55, t);
      swordGlow.intensity = lerpN(14, 34, t);
      camPosTarget.set(4.8, 2.7, 7.2);
      camLookTarget.set(0, 1.8, 0.7);
    } else if (phase === P.STRAIN) {
      const creep = swordCreep(phaseT);
      const effort = reducedMotion ? 0 : Math.sin(phaseT * Math.PI * 3.2);
      hero.group.position.set(STONE_STAND.x, 0, STONE_STAND.z);
      hero.group.rotation.y = Math.PI;
      heroWalkPose(nowMs, false);
      // Body strain: lean in, heave back, knees dip — easing as
      // the sword gives.
      hero.body.rotation.x = 0.22 - effort * 0.16 * (1 - creep * 0.7);
      hero.body.position.y = -0.07 * (0.5 + 0.5 * effort) * (1 - creep * 0.6);
      if (hero.legL) hero.legL.rotation.x = -0.35;
      if (hero.legR) hero.legR.rotation.x = 0.3;
      armsPose(hero, [-0.15, 1.74, 0.44], [0.15, 1.74, 0.44], 0.95, 0.95);
      const tremble = reducedMotion ? 0 : (1 - creep) * 0.02;
      stoneSword.group.visible = true;
      stoneSword.group.position.set(
        STONE_POS.x + (Math.random() - 0.5) * tremble,
        STONE_SWORD_Y + creep * 1.02,
        STONE_POS.z + (Math.random() - 0.5) * tremble,
      );
      stoneSword.bladeMat.emissiveIntensity = 0.85 + creep * 1.9;
      crackMat.opacity = creep * 0.95;
      swordGlow.intensity = 34 + creep * 66;
      beamMat.opacity = 0.17 + creep * 0.2;
      sparkleMat.opacity = 0.55 + creep * 0.45;
      camPosTarget.set(4.4, 2.6, 6.6);
      camLookTarget.set(0, 1.85, 0.6);
    } else if (phase === P.FREE) {
      const t = easeInOut(phaseT);
      hero.group.position.set(STONE_STAND.x, 0, STONE_STAND.z);
      hero.group.rotation.y = Math.PI;
      heroWalkPose(nowMs, false);
      hero.body.rotation.x = lerpN(0.1, -0.06, t); // stands tall
      armsPose(
        hero,
        ARM_DOWN_L,
        [lerpN(0.15, 0.52, t), lerpN(1.74, 2.0, t), lerpN(0.44, 0.12, t)],
        lerpN(0.95, 0, t), lerpN(0.95, 0.25, t),
      );
      // Sword slides the last of the way and rises in hand.
      stoneSword.group.visible = phaseT < 0.92;
      stoneSword.group.position.set(
        lerpN(STONE_POS.x, STONE_STAND.x + 0.52, t),
        lerpN(STONE_SWORD_Y + 1.02, 2.85, t),
        lerpN(STONE_POS.z, STONE_STAND.z - 0.12, t),
      );
      stoneSword.group.rotation.x = lerpN(Math.PI, 0, t);
      stoneSword.bladeMat.emissiveIntensity = 2.7;
      crackMat.opacity = 0.95 * (1 - t);
      swordGlow.intensity = 100 - t * 40;
      beamMat.opacity = 0.37;
      sparkleMat.opacity = 1;
      camPosTarget.set(5.6, 3.5, 8.4);
      camLookTarget.set(0, 2.1, 1);
    } else if (phase === P.PROCESSION) {
      const t = easeInOut(phaseT);
      const x = lerpN(STONE_STAND.x, KNEEL_SPOT.x, t);
      const z = lerpN(STONE_STAND.z, KNEEL_SPOT.z, t);
      hero.group.position.set(x, 0, z);
      hero.group.rotation.y = Math.PI; // north, to the knights
      const swing = heroWalkPose(nowMs, phaseT < 0.97);
      armsPose(hero, ARM_DOWN_L, [0.52, 1.62, 0.14], swing * 0.5, 0.25);
      stoneSword.group.visible = false;
      heroSword.group.visible = true;
      heroSword.group.position.set(x + 0.52, 1.95 + hero.group.position.y, z - 0.14);
      heroSword.group.rotation.set(0.12, 0, -0.08);
      // Arthur steps out to meet the traveller; knights turn.
      arthur.group.position.set(
        lerpN(arthurHome.x, ARTHUR_MEET.x, t), 0,
        lerpN(arthurHome.z, ARTHUR_MEET.z, t),
      );
      arthur.group.rotation.y = lerpN(arthurHome.rotY, 0, t);
      arthur.body.position.y = reducedMotion ? 0 : Math.abs(Math.sin(nowMs / 150)) * 0.05 * (phaseT < 0.97 ? 1 : 0);
      for (const npc of knightNpcs) {
        if (npc.id === 'arthur') continue;
        const face = Math.atan2(KNEEL_SPOT.x - npc.x, KNEEL_SPOT.z - npc.z);
        npc.group.rotation.y = lerpN(npc.homeRotY, face, t);
      }
      beamMat.opacity = 0.2;
      sparkleMat.opacity = 0.6;
      camPosTarget.set(x + 7.2, 3.6, z + 4.5);
      camLookTarget.set(x, 1.5, z - 1);
    } else if (phase === P.KNEEL || phase === P.DUBBING) {
      const kneelT = phase === P.KNEEL ? easeInOut(phaseT) : 1;
      hero.group.position.set(KNEEL_SPOT.x, 0, KNEEL_SPOT.z);
      hero.group.rotation.y = Math.PI;
      heroWalkPose(nowMs, false);
      hero.body.position.y = -0.55 * kneelT;
      hero.body.rotation.x = 0.34 * kneelT; // bowed head
      if (hero.legL) hero.legL.rotation.x = -0.9 * kneelT;
      if (hero.legR) hero.legR.rotation.x = 0.45 * kneelT;
      armsPose(hero, [-0.3, 0.98, 0.42], [0.3, 0.98, 0.42], 0.7, 0.7);
      heroSword.group.visible = true;
      heroSword.group.position.set(KNEEL_SPOT.x, lerpN(1.95, 1.02, kneelT), KNEEL_SPOT.z - 0.55);
      heroSword.group.rotation.set(lerpN(0.12, Math.PI, kneelT), 0, 0);
      arthur.group.position.set(ARTHUR_MEET.x, 0, ARTHUR_MEET.z);
      arthur.group.rotation.y = 0;
      if (phase === P.DUBBING) {
        // Three taps: left shoulder, right shoulder, head.
        const tapAt = [0.28, 0.55, 0.82];
        const tapPos = [
          [-0.3, 1.58, KNEEL_SPOT.z - 0.28],
          [0.3, 1.58, KNEEL_SPOT.z - 0.28],
          [0, 1.78, KNEEL_SPOT.z - 0.3],
        ];
        let swordPos = [0.52, 2.55, ARTHUR_MEET.z + 0.35];
        let swordRotX = 0.25;
        for (let i = 0; i < 3; i += 1) {
          const local = clamp01(1 - Math.abs(phaseT - tapAt[i]) / 0.13);
          const e = easeInOut(local);
          swordPos = [
            lerpN(swordPos[0], tapPos[i][0], e),
            lerpN(swordPos[1], tapPos[i][1], e),
            lerpN(swordPos[2], tapPos[i][2], e),
          ];
          swordRotX = lerpN(swordRotX, -1.05, e);
        }
        arthurSword.group.visible = true;
        arthurSword.group.position.set(swordPos[0], swordPos[1], swordPos[2]);
        arthurSword.group.rotation.set(swordRotX, 0, 0);
        armsPose(arthur, ARM_DOWN_L, [0.5, 1.85, 0.3], 0, 0.8);
        beamMat.opacity = 0.3;
        sparkleMat.opacity = 0.85;
      } else {
        arthurSword.group.visible = false;
        armsPose(arthur, ARM_DOWN_L, ARM_DOWN_R, 0, 0);
        beamMat.opacity = 0.22;
        sparkleMat.opacity = 0.65;
      }
      camPosTarget.set(6.6, 3.1, KNEEL_SPOT.z + 5.2);
      camLookTarget.set(0, 1.45, KNEEL_SPOT.z - 0.9);
    } else if (phase === P.RISE) {
      const t = easeInOut(phaseT);
      hero.group.position.set(KNEEL_SPOT.x, 0, KNEEL_SPOT.z);
      hero.group.rotation.y = Math.PI;
      heroWalkPose(nowMs, false);
      hero.body.position.y = -0.55 * (1 - t);
      hero.body.rotation.x = 0.34 * (1 - t) - 0.05 * t;
      if (hero.legL) hero.legL.rotation.x = -0.9 * (1 - t);
      if (hero.legR) hero.legR.rotation.x = 0.45 * (1 - t);
      armsPose(
        hero, ARM_DOWN_L,
        [lerpN(0.3, 0.52, t), lerpN(0.98, 2.0, t), lerpN(0.42, 0.12, t)],
        lerpN(0.7, 0, t), lerpN(0.7, 0.25, t),
      );
      heroSword.group.visible = true;
      heroSword.group.position.set(KNEEL_SPOT.x + 0.52 * t, lerpN(1.02, 2.85, t), KNEEL_SPOT.z - lerpN(0.55, 0.12, t));
      heroSword.group.rotation.set(lerpN(Math.PI, 0, t), 0, 0);
      arthurSword.group.visible = phaseT < 0.4;
      armsPose(arthur, ARM_DOWN_L, ARM_DOWN_R, 0, 0);
      kneelUntil = nowMs + 4200; // knights bow as you rise
      beamMat.opacity = lerpN(0.3, 0.08, t);
      sparkleMat.opacity = lerpN(0.85, 0.2, t);
      camPosTarget.set(6.2, 3.4, KNEEL_SPOT.z + 6);
      camLookTarget.set(0, 1.7, KNEEL_SPOT.z - 0.8);
    }

    // Cinematic camera: smooth dolly between phase framings,
    // portrait-safe distances, always looking at the action.
    const blend = 1 - Math.exp(-dt * 2.4);
    camera.position.lerp(camPosTarget, blend);
    camLook.lerp(camLookTarget, blend);
    camera.lookAt(camLook);
  }

  function loop() {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    if (contextGuard.isLost()) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const now = performance.now();
    const t = reducedMotion ? 0 : now / 1000;

    if (ceremony) poseCeremony(now, dt);

    // Movement: joystick (true analog) + WASD fallback. Heading
    // eases toward travel direction while pushed, so the stick
    // steers; look offset eases back to heading on release.
    const grappleOwns = grapple.ownsWalker();
    let strafe = !ceremony && !grappleOwns && moveRef.current ? moveRef.current.x || 0 : 0;
    let fwd = !ceremony && !grappleOwns && moveRef.current ? moveRef.current.y || 0 : 0;
    if (keys.has('w') || keys.has('arrowup')) fwd += 1;
    if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
    if (keys.has('a') || keys.has('arrowleft')) strafe -= 1;
    if (keys.has('d') || keys.has('arrowright')) strafe += 1;
    const stick = Math.min(1, Math.hypot(strafe, fwd));
    if (stick > 0.08) {
      const f = { x: -Math.sin(player.yaw), z: -Math.cos(player.yaw) };
      const r = { x: Math.cos(player.yaw), z: -Math.sin(player.yaw) };
      const mx = f.x * fwd + r.x * strafe;
      const mz = f.z * fwd + r.z * strafe;
      const desiredYaw = Math.atan2(-mx, -mz);
      let diff = desiredYaw - player.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      player.yaw += diff * Math.min(1, dt * 2.2) * stick;
      const nf = { x: -Math.sin(player.yaw), z: -Math.cos(player.yaw) };
      const nr = { x: Math.cos(player.yaw), z: -Math.sin(player.yaw) };
      player.x += (nf.x * fwd + nr.x * strafe) * WALK_SPEED * dt;
      player.z += (nf.z * fwd + nr.z * strafe) * WALK_SPEED * dt;
    }
    if (!dragging) look = recenterLookOffset(look, dt);

    // Jump + gravity (ground is flat; no clamp anywhere else).
    if (jumpRef.current && player.y <= 0.001) {
      player.vy = 5.2;
      jumpRef.current = false;
    }
    if (player.y > 0 || player.vy > 0) {
      player.vy -= 14 * dt;
      player.y = Math.max(0, player.y + player.vy * dt);
      if (player.y === 0) player.vy = 0;
    }

    // Solid objects push out; nothing else stops the walker.
    for (const s of solids) {
      const dx = player.x - s.x;
      const dz = player.z - s.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.001 && d < s.r + 0.45) {
        player.x = s.x + (dx / d) * (s.r + 0.45);
        player.z = s.z + (dz / d) * (s.r + 0.45);
      }
    }

    // Grapple pull/perch overrides jump gravity above.
    grapple.step(dt);

    if (!ceremony) {
      camera.position.set(player.x, EYE_Y + player.y, player.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw + look.yaw;
      camera.rotation.x = look.pitch;
    }

    // Stone proximity + NPC greetings (edge-triggered callbacks).
    const stoneDist = Math.hypot(player.x - STONE_POS.x, player.z - STONE_POS.z);
    const isNearStone = stoneDist <= PULL_RANGE_M;
    if (isNearStone !== nearStone) {
      nearStone = isNearStone;
      onNearStone(nearStone);
    }
    let nearestNpc = null;
    let nearestDist = 4.2;
    for (const npc of [merlinNpc, ...knightNpcs]) {
      const d = Math.hypot(player.x - npc.x, player.z - npc.z);
      if (d < nearestDist) { nearestDist = d; nearestNpc = npc; }
    }
    const npcId = nearestNpc ? nearestNpc.id : null;
    if (npcId !== nearNpcId) {
      nearNpcId = npcId;
      onNearNpc(nearestNpc);
    }

    // The hilt in the stone, idle: gentle glow pulse inviting
    // the click. During the ceremony poseCeremony owns it.
    if (!ceremony) {
      stoneSword.group.visible = swordInStone;
      if (swordInStone) {
        stoneSword.group.position.set(STONE_POS.x, STONE_SWORD_Y, STONE_POS.z);
        stoneSword.group.rotation.set(Math.PI, 0, 0.05);
        stoneSword.bladeMat.emissiveIntensity = 0.85
          + (reducedMotion ? 0 : Math.sin(t * 2.4) * 0.22);
        swordGlow.intensity = 14 + (reducedMotion ? 0 : Math.sin(t * 2.4) * 4);
      } else {
        swordGlow.intensity = 6;
      }
      beamMat.opacity *= Math.pow(0.001, dt);
      sparkleMat.opacity *= Math.pow(0.001, dt);
      crackMat.opacity *= Math.pow(0.001, dt);
    }

    // Knights idle sway; kneel through the ceremony aftermath.
    const kneeling = now < kneelUntil;
    for (const npc of knightNpcs) {
      if (ceremony && npc.id === 'arthur') continue; // poseCeremony owns him
      const sway = reducedMotion ? 0 : Math.sin(t * 1.3 + npc.phase) * 0.03;
      npc.body.position.y = kneeling ? -0.52 : Math.abs(sway) * 0.4;
      npc.body.rotation.x = kneeling ? 0.38 : sway;
      if (!ceremony) {
        // Drift back to the Round Table after a ceremony.
        npc.group.rotation.y += (npc.homeRotY - npc.group.rotation.y) * Math.min(1, dt * 1.6);
        if (npc.id === 'arthur') {
          npc.group.position.x += (arthurHome.x - npc.group.position.x) * Math.min(1, dt * 1.6);
          npc.group.position.z += (arthurHome.z - npc.group.position.z) * Math.min(1, dt * 1.6);
        }
      }
    }
    merlinNpc.body.rotation.y = reducedMotion ? 0 : Math.sin(t * 0.7) * 0.14;
    for (let i = 0; i < banners.length; i += 1) {
      banners[i].rotation.y = reducedMotion ? 0.4 : Math.sin(t * 1.6 + i) * 0.45;
    }

    // Targets: respawn, raider patrol/chase/swing, hit flash.
    // Frozen during the ceremony — no attacks mid-scene.
    for (const target of ceremony ? [] : targets) {
      if (target.hp <= 0) {
        if (now >= target.respawnAt) {
          target.hp = target.maxHp;
          target.x = target.home.x;
          target.z = target.home.z;
          target.group.rotation.x = 0;
          target.group.position.set(target.x, 0, target.z);
          if (target.label) target.label.position.set(target.x, 2.95, target.z);
        }
        continue;
      }
      const flash = now < target.flashUntil;
      target.group.scale.setScalar(flash ? 1.07 : 1);
      if (target.kind !== 'raider') continue;
      const dx = player.x - target.x;
      const dz = player.z - target.z;
      const dist = Math.hypot(dx, dz);
      let moveX = 0;
      let moveZ = 0;
      if (dist < 20 && dist > 2.1) {
        moveX = (dx / dist) * 2.6;
        moveZ = (dz / dist) * 2.6;
      } else if (dist >= 20) {
        if (!target.waypoint || Math.hypot(target.waypoint.x - target.x, target.waypoint.z - target.z) < 2) {
          const a = Math.atan2(target.home.z, target.home.x) + (rand() - 0.5) * 1.4;
          target.waypoint = { x: Math.cos(a) * 66, z: Math.sin(a) * 66 };
        }
        const wx = target.waypoint.x - target.x;
        const wz = target.waypoint.z - target.z;
        const wd = Math.hypot(wx, wz) || 1;
        moveX = (wx / wd) * 1.5;
        moveZ = (wz / wd) * 1.5;
      }
      target.x += moveX * dt;
      target.z += moveZ * dt;
      target.group.position.set(target.x, reducedMotion ? 0 : Math.abs(Math.sin(t * 5 + target.phase)) * 0.07, target.z);
      if (target.label) target.label.position.set(target.x, 2.95, target.z);
      if (moveX || moveZ) target.group.rotation.y = Math.atan2(moveX, moveZ);
      if (dist <= 2.3 && now - target.swingAt > 1400) {
        target.swingAt = now;
        // Universal vitals only (Merlin Dec 21): shield first, no local pool.
        const hurt = vitalsDamage(8);
        if (hurt.dead) {
          // Felled: wake at the gate, universal pool refilled, nothing lost.
          player.x = SPAWN.x;
          player.z = SPAWN.z;
          player.yaw = SPAWN.yaw;
          vitalsRespawn();
        }
      }
    }

    // Bolts fade; strike light settles.
    for (let i = bolts.length - 1; i >= 0; i -= 1) {
      const bolt = bolts[i];
      const age = now - bolt.bornAt;
      if (age > bolt.ttl) {
        scene.remove(bolt.line);
        bolt.line.geometry.dispose();
        bolt.line.material.dispose();
        bolts.splice(i, 1);
      } else {
        bolt.line.material.opacity = 1 - age / bolt.ttl;
      }
    }
    strikeLight.intensity *= Math.pow(0.001, dt * 2.2);

    // Hand sword swing arc.
    if (handSword.group.visible) {
      const swingT = (now - swingAt) / 320;
      if (swingT < 1) {
        const arc = Math.sin(swingT * Math.PI);
        handSword.group.rotation.set(0.5 - arc * 1.5, 0.15, -0.35 - arc * 0.7);
        handSword.group.position.z = -0.72 - arc * 0.22;
      } else {
        handSword.group.rotation.set(0.5, 0.15, -0.35);
        handSword.group.position.z = -0.72;
      }
    }

    renderer.render(scene, camera);
  }
  loop();

  return {
    /** ATTACK orb fire: profile from the universal bridge. With
     *  Excalibur equipped the profile carries lightning + 3x base
     *  damage; the bolt chains. Any other weapon strikes/tracers
     *  at its own profile numbers. Returns { hit, kills }. */
    fire(profile) {
      const now = performance.now();
      swingAt = now;
      const f = forwardVec();
      const origin = {
        x: player.x + f.x * 0.5,
        y: EYE_Y + player.y - 0.15,
        z: player.z + f.z * 0.5,
      };
      const range = profile && profile.range ? profile.range : 3.2;
      const cone = profile && profile.cone ? profile.cone : 0.85;
      const damage = profile && profile.damage ? profile.damage : 20;
      const primary = pickTarget({
        player, forward: f, targets, rangeM: range, coneRad: cone,
      });
      const end = primary
        ? { x: primary.x, y: 1.45, z: primary.z }
        : { x: player.x + f.x * range, y: EYE_Y - 0.1, z: player.z + f.z * range };
      let kills = 0;
      if (profile && profile.lightning) {
        const chain = primary ? lightningChain({ primary, targets, damage }) : [];
        spawnBolt(origin, end);
        let from = end;
        for (const link of chain.slice(1)) {
          const to = { x: link.target.x, y: 1.45, z: link.target.z };
          spawnBolt(from, to, 0xd8f6ff);
          from = to;
        }
        playLightning(Math.max(0, chain.length - 1));
        for (const link of chain) {
          if (damageTarget(link.target, link.damage, now)) kills += 1;
        }
        return { hit: !!primary, kills, chained: Math.max(0, chain.length - 1) };
      }
      spawnBolt(origin, end, profile && profile.hand === 'ranged' ? 0xffd98a : 0xffffff);
      if (primary && damageTarget(primary, damage, now)) kills += 1;
      return { hit: !!primary, kills, chained: 0 };
    },
    /** Start the ceremony scene (hilt clicked / PULL orb).
     *  kind 'full' = pull + procession + Arthur knights you;
     *  'reclaim' = short pull for an already-knighted traveller.
     *  Returns false if a ceremony is already running or the
     *  stone stands empty — never double-starts, never traps. */
    startCeremony(kind = 'full') {
      if (ceremony || !swordInStone) return false;
      grapple.release();
      // Approach start: where the traveller stands, clamped to
      // 9 m from the stone so the walk-up always reads as a walk.
      const dx = player.x - STONE_POS.x;
      const dz = player.z - STONE_POS.z;
      const dist = Math.hypot(dx, dz);
      const clamp = dist > 9 ? 9 / dist : 1;
      ceremony = {
        kind: kind === 'reclaim' ? 'reclaim' : 'full',
        startAt: performance.now(),
        from: {
          x: STONE_POS.x + dx * clamp,
          z: STONE_POS.z + dz * clamp,
        },
        drawn: false,
        choirGrab: false,
      };
      hero.group.visible = true;
      hero.group.position.set(ceremony.from.x, 0, ceremony.from.z);
      handSword.group.visible = false;
      camLook.set(STONE_POS.x, 1.8, STONE_POS.z);
      return true;
    },
    /** SKIP orb: land the ceremony's end state immediately
     *  (sword drawn + grant fired, player placed, knights bow). */
    skipCeremony() {
      finishCeremony();
    },
    isCeremonyRunning() {
      return !!ceremony;
    },
    /** Is Excalibur waiting in the stone? Page drives this from
     *  knighted + backpack state (empty once drawn; back in the
     *  stone for a knight whose sword is missing — RECLAIM). */
    setSwordInStone(value) {
      swordInStone = !!value;
      if (!ceremony) stoneSword.group.visible = swordInStone;
    },
    setSwordEquipped(equipped) {
      handSword.group.visible = !!equipped;
    },
    getPlayer() {
      return { x: player.x, z: player.z, yaw: player.yaw, hp: vitalsNow().hp };
    },
    dispose() {
      grapple.dispose();
      disposed = true;
      cancelAnimationFrame(rafId);
      contextGuard.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', resize);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m.map) m.map.dispose();
            m.dispose();
          }
        }
      });
      renderer.dispose();
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const lose = gl && gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    },
  };
}
