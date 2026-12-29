'use client';

// components/ice-hunt/IceHuntWorld.jsx — OPEN-WORLD ICE HUNTING
// (Merlin, Dec 26 2026). One shared hunt world for /ice-monster
// and /ice-dragon: endless snowy ground under a wrap sky, ice
// spires streaming around the hunter, snowfall, the home
// (Skyscraper) controls — joystick, user-look persistent camera,
// 1ST/3RD, solid third-person body with backpack on the back and
// one weapon held, JUMP, ATTACK/PACK orbs from the universal
// combat set, target lock (melee full / ranged half).
//
// Ice Monster: Duat-style battle pacing — waves of mini ice
// monsters hunt you while the big Frost Behemoth roams, slams
// and breathes frost; clear the wave for the next, bigger one.
// The behemoth keeps its old soul: beaten, it kneels before it
// shatters (the trust game's kneel, kept).
// Ice Dragon: the Glacial Dragon circles, strafes with frost
// breath, swoops and lands to fight; ice drakes escort it. The
// Dec 25 PvP hunt lives on the page beside this world, untouched.
//
// Anti-Life kill field: if the decay is on the hunter, every
// creature within its 35 m radius drains too — everything dies
// in its radius, prey included.
//
// Numbers are derived (lib/ice-hunt/hunt.js), flagged to ratify.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  HUNT_KINDS, bossEnraged, bossHpFor, enemyStep, huntDamage,
  isMeleeProfile, miniHpFor, strikeReachM, waveComposition,
} from '@/lib/ice-hunt/hunt';
import { cameraPose, dragCamera, seedCameraLook, turnHeadingToward } from '@/lib/world/camera-law';
import { facingForMove } from '@/lib/world/facing-law';
import {
  createJumpStreak, jumpStreakBrokenByPause, landJumpStreak,
  pressJumpStreak, stepJump, stepJumpCameraFollow, cameraGroundFloorY,
} from '@/lib/skyscraper/movement';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';
import { vitalsDamage } from '@/lib/vitals/bridge';
import { GAZE_MAX_STATUES, gazeTargetsInCone } from '@/lib/combat/medusa-gaze';
import { loadCarrier, isCarrierActive } from '@/lib/anti-life/lingering';
import { DRAIN_HP_PER_SEC, KILL_RADIUS_M } from '@/lib/anti-life/kill-field';
import { paintBehemothSkin, paintGlacierIce } from '@/app/ice-monster/painters.js';
import { paintScales, paintFrost, paintIce } from '@/app/ice-dragon/painters.js';

const WALK_SPEED = 6;
const RUN_SPEED = 9.5;
const WRAPS = {
  monster: {
    bg: '/textures/worlds-creatures-dark/ice-monster-background.jpg',
    hero: '/textures/worlds-creatures-dark/ice-monster-hero.jpg',
  },
  dragon: {
    bg: '/textures/worlds-creatures-dark/ice-dragon-background.jpg',
    hero: '/textures/worlds-creatures-dark/ice-dragon-hero.jpg',
  },
};

function canvasTex(painter, w, h, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  painter(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  if (repeat) t.repeat.set(repeat, repeat);
  return t;
}
function wrapTex(url, repeat) {
  const t = new THREE.TextureLoader().load(url);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.repeat.set(repeat, repeat);
  return t;
}
function hash2(x, z) {
  let h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

// --- creature builders (the perfected monster / dragon) -------------

function monsterMaterials(kind) {
  const skin = new THREE.MeshStandardMaterial({
    map: canvasTex(paintBehemothSkin, 512, 512, 2),
    roughness: 0.5, metalness: 0.12, color: 0xeaf7ff,
    emissive: 0x0d3d55, emissiveIntensity: 0.35,
  });
  const crystal = new THREE.MeshStandardMaterial({
    map: wrapTex(WRAPS[kind].hero, 1),
    emissiveMap: wrapTex(WRAPS[kind].hero, 1),
    emissive: 0x9fe8ff, emissiveIntensity: 0.55,
    color: 0xbfe9ff, roughness: 0.22, metalness: 0.3,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x10222e, roughness: 0.8 });
  const eye = new THREE.MeshBasicMaterial({ color: 0xaef6ff });
  return { skin, crystal, dark, eye };
}

// Frost behemoth / mini: hunched torso, horned head with jaw and
// teeth, crystal back spikes, long arms with claws, tail, glowing
// core. Built facing +Z; scale 1 = mini (~2.2 m), boss ~3.4.
function buildMonster(mats) {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.5, 0.95), mats.skin);
  torso.position.y = 1.55;
  torso.rotation.x = 0.18;
  g.add(torso);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), mats.crystal);
  core.position.set(0, 1.62, 0.52);
  g.add(core);
  // crystal back spikes, biggest at the shoulders
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.13 - i * 0.015, 0.75 - i * 0.09, 5), mats.crystal);
    s.position.set(0, 2.25 - i * 0.24, -0.28 - i * 0.1);
    s.rotation.x = -0.45;
    g.add(s);
  }
  const head = new THREE.Group();
  head.position.set(0, 2.32, 0.34);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.66, 0.72), mats.skin);
  head.add(skull);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.62), mats.skin);
  jaw.position.set(0, -0.4, 0.1);
  head.add(jaw);
  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 4), mats.crystal);
    tooth.position.set(i * 0.13, -0.28, 0.38);
    tooth.rotation.x = Math.PI;
    head.add(tooth);
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 4), mats.crystal);
    fang.position.set(i * 0.13, -0.34, 0.36);
    head.add(fang);
  }
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 6), mats.crystal);
    horn.position.set(sx * 0.42, 0.42, -0.05);
    horn.rotation.z = sx * -0.55;
    head.add(horn);
    const eyeM = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), mats.eye);
    eyeM.position.set(sx * 0.19, 0.08, 0.37);
    head.add(eyeM);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.1), mats.dark);
    brow.position.set(sx * 0.19, 0.22, 0.36);
    brow.rotation.z = sx * -0.35;
    head.add(brow);
  }
  g.add(head);
  const limbs = {};
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.72, 2.05, 0.05);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 1.25, 8), mats.skin);
    upper.position.y = -0.6;
    arm.add(upper);
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), mats.skin);
    fist.position.y = -1.32;
    arm.add(fist);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 5), mats.crystal);
      claw.position.set(c * 0.14, -1.62, 0.08);
      claw.rotation.x = Math.PI;
      arm.add(claw);
    }
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 5), mats.crystal);
    spike.position.set(sx * 0.16, -0.15, -0.1);
    spike.rotation.z = sx * -0.7;
    arm.add(spike);
    g.add(arm);
    limbs[sx < 0 ? 'armL' : 'armR'] = arm;
    const leg = new THREE.Group();
    leg.position.set(sx * 0.36, 0.95, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.95, 8), mats.skin);
    thigh.position.y = -0.45;
    leg.add(thigh);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.62), mats.skin);
    foot.position.set(0, -0.92, 0.14);
    leg.add(foot);
    g.add(leg);
    limbs[sx < 0 ? 'legL' : 'legR'] = leg;
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.3, 1.5, 7), mats.skin);
  tail.position.set(0, 1.05, -0.95);
  tail.rotation.x = 1.15;
  g.add(tail);
  const tailSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 5), mats.crystal);
  tailSpike.position.set(0, 0.62, -1.62);
  tailSpike.rotation.x = -0.7;
  g.add(tailSpike);
  return { group: g, head, jaw, limbs, core };
}

function dragonMaterials(kind) {
  const scales = new THREE.MeshStandardMaterial({
    map: canvasTex(paintScales, 512, 512, 3),
    roughness: 0.45, metalness: 0.22, color: 0xeaf7ff,
    emissive: 0x0d3d55, emissiveIntensity: 0.3, side: THREE.DoubleSide,
  });
  const wing = new THREE.MeshStandardMaterial({
    map: canvasTex(paintFrost, 512, 512, 1),
    emissiveMap: wrapTex(WRAPS[kind].hero, 1),
    emissive: 0x6fc4e8, emissiveIntensity: 0.4,
    roughness: 0.55, metalness: 0.08, side: THREE.DoubleSide,
    transparent: true, opacity: 0.97,
  });
  const crystal = new THREE.MeshStandardMaterial({
    map: wrapTex(WRAPS[kind].hero, 1),
    emissiveMap: wrapTex(WRAPS[kind].hero, 1),
    emissive: 0x9fe8ff, emissiveIntensity: 0.6,
    color: 0xbfe9ff, roughness: 0.2, metalness: 0.3,
  });
  const eye = new THREE.MeshBasicMaterial({ color: 0xaef6ff });
  return { scales, wing, crystal, eye };
}

// Glacial dragon / drake: serpent neck, horned head with teeth,
// scalloped wrap wings, spine crystals, segmented tail with fin,
// clawed legs. Built facing +Z; scale 1 = drake, boss ~2.6.
function buildDragon(mats) {
  const g = new THREE.Group();
  const torsoGeo = new THREE.CylinderGeometry(0.55, 0.72, 3.1, 10);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, mats.scales);
  torso.position.y = 1.5;
  g.add(torso);
  const chest = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), mats.crystal);
  chest.position.set(0, 1.28, 1.15);
  g.add(chest);
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.13 - i * 0.012, 0.66 - i * 0.06, 5), mats.crystal);
    s.position.set(0, 2.12 - i * 0.07, 1.15 - i * 0.5);
    s.rotation.x = -0.35;
    g.add(s);
  }
  const neck = new THREE.Group();
  neck.position.set(0, 1.85, 1.35);
  const neckGeo = new THREE.CylinderGeometry(0.3, 0.48, 1.5, 9);
  neckGeo.rotateX(Math.PI / 3.2);
  const neckMesh = new THREE.Mesh(neckGeo, mats.scales);
  neckMesh.position.set(0, 0.42, 0.42);
  neck.add(neckMesh);
  const head = new THREE.Group();
  head.position.set(0, 0.95, 0.95);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 1.15), mats.scales);
  head.add(skull);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 1.0), mats.scales);
  jaw.position.set(0, -0.32, 0.05);
  head.add(jaw);
  for (let i = 0; i < 5; i++) {
    for (const sx of [-1, 1]) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.17, 4), mats.crystal);
      tooth.position.set(sx * 0.2, -0.26, 0.48 - i * 0.2);
      tooth.rotation.x = Math.PI;
      head.add(tooth);
    }
  }
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.8, 6), mats.crystal);
    horn.position.set(sx * 0.24, 0.38, -0.42);
    horn.rotation.x = -0.85;
    horn.rotation.z = sx * -0.25;
    head.add(horn);
    const eyeM = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), mats.eye);
    eyeM.position.set(sx * 0.29, 0.12, 0.28);
    head.add(eyeM);
  }
  neck.add(head);
  g.add(neck);
  // scalloped wings (the original extrude shape, scaled to metres)
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.9, 1.2, 2.4, 1.5);
  shape.quadraticCurveTo(2.3, 1.05, 3.0, 0.6);
  shape.quadraticCurveTo(2.3, 0.3, 2.9, -0.3);
  shape.quadraticCurveTo(1.8, -0.5, 2.4, -1.2);
  shape.quadraticCurveTo(1.2, -0.6, 1.5, -2.1);
  shape.quadraticCurveTo(0.6, -0.9, 0, -1.1);
  shape.lineTo(0, 0);
  const wingGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2,
  });
  const wings = {};
  for (const sx of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(sx * 0.42, 1.95, 0.55);
    const mesh = new THREE.Mesh(wingGeo, mats.wing);
    mesh.scale.set(sx, 1, 1);
    mesh.rotation.x = -Math.PI / 2.25;
    wing.add(mesh);
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 5), mats.crystal);
    claw.position.set(sx * 0.25, 0.28, 0.3);
    claw.rotation.z = sx * -0.6;
    wing.add(claw);
    g.add(wing);
    wings[sx < 0 ? 'wingL' : 'wingR'] = wing;
  }
  // segmented tail + fin
  const tailSegs = [];
  let parent = torso;
  for (let i = 0; i < 7; i++) {
    const r = 0.5 - i * 0.055;
    const geo = new THREE.CylinderGeometry(r * 0.82, r, 0.72, 9);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0, -0.36);
    const seg = new THREE.Mesh(geo, mats.scales);
    seg.position.set(0, i === 0 ? -0.08 : 0, i === 0 ? -1.45 : -0.7);
    parent.add(seg);
    tailSegs.push(seg);
    parent = seg;
  }
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 4), mats.crystal);
  fin.scale.set(0.18, 1, 1);
  fin.position.set(0, 0.3, -0.85);
  fin.rotation.x = -0.5;
  parent.add(fin);
  const limbs = {};
  for (const [name, x, z] of [['legFL', 0.58, 0.95], ['legFR', -0.58, 0.95], ['legBL', 0.58, -1.0], ['legBR', -0.58, -1.0]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 1.25, z);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 1.15, 8), mats.scales);
    thigh.position.y = -0.55;
    leg.add(thigh);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 5), mats.crystal);
      claw.position.set(c * 0.13, -1.22, 0.16);
      claw.rotation.x = Math.PI / 2.4;
      leg.add(claw);
    }
    g.add(leg);
    limbs[name] = leg;
  }
  return { group: g, head, jaw, neck, wings, limbs, tailSegs, core: chest };
}

// --- hunter body: solid third person, backpack back, one weapon held ---
function NativeHunter({ groupRef, limbRefs, wrapUrl }) {
  // Dec 28 2026 crash fix: this body renders INSIDE the R3F Canvas,
  // so it must never contain DOM elements - a hidden span data-wrap
  // pin here threw "Span is not part of the THREE namespace" and
  // killed /ice-dragon (and /ice-monster, same component) on load.
  // The wrap now actually faces the backpack panel, as intended.
  const cloth = { color: '#1d2f3d', roughness: 0.9 };
  const trim = { color: '#9fe8ff', roughness: 0.4, metalness: 0.4, emissive: '#0d3d55', emissiveIntensity: 0.6 };
  const packWrap = useMemo(() => (wrapUrl ? wrapTex(wrapUrl, 1) : null), [wrapUrl]);
  return (
    <group ref={groupRef}>
      {[-0.16, 0.16].map((x, i) => (
        <group key={x} position={[x, 0.92, 0]} ref={(g) => { limbRefs.current[i === 0 ? 'legL' : 'legR'] = g; }}>
          <mesh position={[0, -0.42, 0]}>
            <capsuleGeometry args={[0.13, 0.58, 4, 8]} />
            <meshStandardMaterial {...cloth} />
          </mesh>
          <mesh position={[0, -0.88, -0.06]}>
            <boxGeometry args={[0.2, 0.1, 0.34]} />
            <meshStandardMaterial color="#0d141b" roughness={0.95} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.28, 0]}>
        <capsuleGeometry args={[0.34, 0.55, 6, 12]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      <mesh position={[0, 1.58, 0]} rotation={[Math.PI / 2.3, 0, 0]}>
        <torusGeometry args={[0.3, 0.08, 8, 18]} />
        <meshStandardMaterial {...trim} />
      </mesh>
      {[-0.46, 0.46].map((x, i) => (
        <group key={x} position={[x, 1.52, 0]} ref={(g) => { limbRefs.current[i === 0 ? 'armL' : 'armR'] = g; }}>
          <mesh position={[0, -0.34, 0]}>
            <capsuleGeometry args={[0.11, 0.5, 4, 8]} />
            <meshStandardMaterial {...cloth} />
          </mesh>
          <mesh position={[0, -0.72, 0]}>
            <sphereGeometry args={[0.11, 10, 8]} />
            <meshStandardMaterial color="#c98e5f" roughness={0.8} />
          </mesh>
          {i === 1 && (
            // ONE weapon held, in the right hand; the rest of the
            // arsenal stays in the backpack (one-weapon law).
            <group position={[0, -0.74, -0.08]} rotation={[0.5, 0, 0]}>
              <mesh position={[0, -0.42, 0]}>
                <boxGeometry args={[0.05, 0.85, 0.11]} />
                <meshStandardMaterial color="#dff4ff" roughness={0.2} metalness={0.7}
                  emissive="#2a7ba8" emissiveIntensity={0.5} />
              </mesh>
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[0.2, 0.05, 0.06]} />
                <meshStandardMaterial {...trim} />
              </mesh>
            </group>
          )}
        </group>
      ))}
      <mesh position={[0, 1.86, 0]}>
        <sphereGeometry args={[0.27, 16, 12]} />
        <meshStandardMaterial color="#c98e5f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.0, 0.04]}>
        <sphereGeometry args={[0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        <meshStandardMaterial color="#dfeef7" roughness={0.95} />
      </mesh>
      {/* backpack on the BACK (+Z), wrap-faced, never the chest */}
      <group position={[0, 1.3, 0.36]}>
        <mesh>
          <boxGeometry args={[0.52, 0.68, 0.26]} />
          <meshStandardMaterial color="#16303f" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.05, 0.15]}>
          <boxGeometry args={[0.42, 0.5, 0.05]} />
          <meshStandardMaterial color="#ffffff" roughness={0.6}
            map={packWrap} emissiveMap={packWrap}
            emissive="#9fe8ff" emissiveIntensity={0.25} />
        </mesh>
      </group>
    </group>
  );
}

export default function IceHuntWorld({
  kind = 'monster', playerRef, inputRef, viewMode = 'third',
  registerFire, registerLockFrame, onHud, onKill, onPlayerDeath,
  reduced = false, altitudeRef = null, restartRef = null,
}) {
  const { scene, camera, size } = useThree();
  const stats = HUNT_KINDS[kind];
  const nativeRef = useRef(null);
  const limbRefs = useRef({});
  const lookRef = useRef(null);
  const hopRef = useRef({ y: 0, v: 0 });
  const streakRef = useRef(createJumpStreak());
  const followRef = useRef(0);
  const gaitRef = useRef(0);
  const travellerRef = useRef(null);
  const stateRef = useRef(null);
  const callbacksRef = useRef({ onHud, onKill, onPlayerDeath });
  callbacksRef.current = { onHud, onKill, onPlayerDeath };

  const env = useMemo(() => {
    const groundTex = canvasTex(kind === 'monster' ? paintGlacierIce : paintIce, 512, 512, 70);
    const heroTex = wrapTex(WRAPS[kind].hero, 3);
    return { groundTex, heroTex };
  }, [kind]);

  useEffect(() => {
    const traveller = createTravellingEmbodiment({
      parent: scene, surface: kind === 'monster' ? 'ice-monster' : 'ice-dragon',
      procSize: { x: 0.7, y: 1.9, z: 0.7 },
    });
    travellerRef.current = traveller;
    return () => { traveller.dispose(); travellerRef.current = null; };
  }, [scene, kind]);

  // Build the living world once: ground/sky/spires/snow + enemies.
  useEffect(() => {
    const root = new THREE.Group();
    scene.add(root);
    const mats = kind === 'monster' ? monsterMaterials(kind) : dragonMaterials(kind);

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(620, 32, 18),
      new THREE.MeshBasicMaterial({ map: wrapTex(WRAPS[kind].bg, 2), side: THREE.BackSide, fog: false }),
    );
    root.add(sky);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(620, 48),
      new THREE.MeshStandardMaterial({
        map: env.groundTex, emissiveMap: env.heroTex,
        emissive: 0x2a5a75, emissiveIntensity: 0.32,
        color: 0xdff2fa, roughness: 0.42, metalness: 0.1,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    root.add(ground);
    // distant glacier peaks ring, follows the hunter
    const peaks = new THREE.Group();
    const peakMat = new THREE.MeshStandardMaterial({
      map: env.heroTex, emissiveMap: env.heroTex, emissive: 0x1a4a66,
      emissiveIntensity: 0.4, color: 0xbfe0f2, roughness: 0.7,
    });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const h = 55 + hash2(i, 7) * 85;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(46 + hash2(i, 3) * 40, h, 6), peakMat);
      peak.position.set(Math.cos(a) * 470, h / 2 - 4, Math.sin(a) * 470);
      peak.rotation.y = hash2(i, 9) * Math.PI;
      peaks.add(peak);
    }
    root.add(peaks);
    // streaming ice spires (instanced, deterministic cells)
    const SPIRES = 220;
    const spireGeo = new THREE.ConeGeometry(1, 1, 6);
    spireGeo.translate(0, 0.5, 0);
    const spireMat = new THREE.MeshStandardMaterial({
      map: env.heroTex, emissiveMap: env.heroTex, emissive: 0x2a7ba8,
      emissiveIntensity: 0.45, color: 0xcfeeff, roughness: 0.28,
      metalness: 0.12, transparent: true, opacity: 0.96,
    });
    const spires = new THREE.InstancedMesh(spireGeo, spireMat, SPIRES);
    spires.frustumCulled = false;
    root.add(spires);
    // snowfall
    const SNOW = reduced ? 250 : 900;
    const snowPos = new Float32Array(SNOW * 3);
    for (let i = 0; i < SNOW; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 130;
      snowPos[i * 3 + 1] = Math.random() * 42;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 130;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
      color: 0xffffff, size: 0.14, transparent: true, opacity: 0.85, depthWrite: false,
    }));
    snow.frustumCulled = false;
    root.add(snow);
    // breath / shatter particle pool
    const P = 700;
    const pPos = new Float32Array(P * 3);
    const pVel = new Float32Array(P * 3);
    const pLife = new Float32Array(P);
    for (let i = 0; i < P; i++) pPos[i * 3 + 1] = -50;
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
      color: 0xcfeeff, size: 0.32, transparent: true, opacity: 0.75, depthWrite: false,
    }));
    particles.frustumCulled = false;
    root.add(particles);
    // slam telegraph ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 40),
      new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    const st = {
      root, sky, ground, peaks, spires, snow, snowPos,
      pPos, pVel, pLife, pGeo, pNext: 0, ring, mats,
      enemies: [], wave: 0, kills: 0, bossKills: 0,
      waveState: 'spawning', waveTimer: 0, hudAt: 0,
      spireCell: '', carrierAt: 0, carrier: false, deadAt: 0,
      message: '', messageAt: 0, seq: 0,
    };
    stateRef.current = st;

    const spawnParticles = (x, y, z, n, speed, up, life) => {
      for (let k = 0; k < n; k++) {
        const i = st.pNext; st.pNext = (st.pNext + 1) % P;
        pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
        const a = Math.random() * Math.PI * 2;
        pVel[i * 3] = Math.cos(a) * speed * Math.random();
        pVel[i * 3 + 1] = up * (0.4 + Math.random());
        pVel[i * 3 + 2] = Math.sin(a) * speed * Math.random();
        pLife[i] = life * (0.5 + Math.random() * 0.8);
      }
    };
    st.spawnParticles = spawnParticles;

    const makeEnemy = (boss, wave) => {
      const built = kind === 'monster' ? buildMonster(mats) : buildDragon(mats);
      const scale = boss ? (kind === 'monster' ? 3.3 : 2.6) : (kind === 'monster' ? 1 : 0.95);
      built.group.scale.setScalar(scale);
      // health bar: bg + fg planes, billboarded each frame
      const bar = new THREE.Group();
      const barW = boss ? 7 : 2.2;
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(barW, boss ? 0.5 : 0.28),
        new THREE.MeshBasicMaterial({ color: 0x08131c, transparent: true, opacity: 0.78, depthWrite: false }));
      const fg = new THREE.Mesh(new THREE.PlaneGeometry(barW, boss ? 0.38 : 0.2),
        new THREE.MeshBasicMaterial({ color: boss ? 0xff8a3c : 0x7fe3ff, depthWrite: false }));
      fg.position.z = 0.01;
      bar.add(bg, fg);
      root.add(bar);
      const maxHp = boss ? bossHpFor(kind, wave) : miniHpFor(kind, wave);
      const e = {
        id: `${kind}-${boss ? 'boss' : 'mini'}-${++st.seq}`,
        boss, built, bar, barFg: fg, barW,
        x: 0, z: 0, y: 0, hp: maxHp, maxHp,
        radiusM: boss ? (kind === 'monster' ? 3.4 : 4.2) : 1.15,
        scale, heading: 0, gait: Math.random() * 9,
        attackAt: 0, flashAt: -9, aggro: false, enraged: false,
        state: 'roam', stateAt: 0, orbitA: Math.random() * Math.PI * 2,
        kneel: 0, dead: false, breathAt: 0,
      };
      root.add(built.group);
      st.enemies.push(e);
      return e;
    };
    st.makeEnemy = makeEnemy;

    const placeAround = (e, player, dist) => {
      const a = Math.random() * Math.PI * 2;
      e.x = player.x + Math.cos(a) * dist;
      e.z = player.z + Math.sin(a) * dist;
      e.y = kind === 'dragon' ? (e.boss ? 22 : 9 + Math.random() * 6) : 0;
    };
    st.placeAround = placeAround;

    const startWave = (wave, player) => {
      st.wave = wave;
      const comp = waveComposition(kind, wave);
      // clear old minis, keep/replace boss
      for (const e of st.enemies) {
        if (!e.boss) { root.remove(e.built.group); root.remove(e.bar); }
      }
      st.enemies = st.enemies.filter((e) => e.boss && !e.dead);
      let boss = st.enemies.find((e) => e.boss);
      if (!boss) {
        boss = makeEnemy(true, wave);
        placeAround(boss, player, kind === 'dragon' ? 95 : 85);
      }
      for (let i = 0; i < comp.minis; i++) {
        const mini = makeEnemy(false, wave);
        placeAround(mini, player, 48 + Math.random() * 34);
      }
      st.waveState = 'fighting';
      st.message = wave === 1
        ? (kind === 'monster'
          ? 'Wave 1 — the minis come. The Behemoth roams beyond them.'
          : 'The Glacial Dragon circles. Drakes escort it — bring it down.')
        : `Wave ${wave} — ${comp.minis} ${kind === 'monster' ? 'mini ice monsters' : 'ice drakes'}.`;
      st.messageAt = performance.now();
    };
    st.startWave = startWave;

    if (restartRef) {
      restartRef.current = () => {
        const player = playerRef.current;
        for (const e of st.enemies) { root.remove(e.built.group); root.remove(e.bar); }
        st.enemies = [];
        st.kills = 0; st.bossKills = 0;
        startWave(1, player);
      };
    }

    // FIRE: locked target first (melee full / ranged half), else
    // the nearest creature in the facing cone within reach.
    if (registerFire) {
      registerFire((profile) => {
        const player = playerRef.current;
        const yaw = player.yaw || 0;
        // Medusa's gaze (Merlin, Dec 28): petrify up to five
        // in the 300 m cone — lifeless statues stand where
        // they fell (shared record via statueRows), never a
        // 0-damage strike that leaves them fighting.
        if (profile && profile.medusa) {
          const foes = st.enemies.filter((e) => !e.dead)
            .map((e) => ({ ...e, x: e.x, z: e.z }));
          const targets = gazeTargetsInCone(
            player.x, player.z, yaw, foes, GAZE_MAX_STATUES);
          if (!targets.length) return { hit: false, damage: 0, petrified: false };
          const statueRows = targets.map((t) => ({
            creatureKind: `ice-${kind}`,
            name: t.boss ? stats.bossName : stats.miniName,
            pos: [t.x, t.y || 0, t.z],
            heading: null,
          }));
          for (const t of targets) {
            const enemy = st.enemies.find((e) => e.id === t.id);
            if (enemy && !enemy.dead) { enemy.hp = 0; killEnemy(enemy); }
          }
          return {
            hit: true, damage: 0, killed: true, petrified: true,
            petrifiedIds: targets.map((t) => t.id), statueRows,
          };
        }
        const fx = -Math.sin(yaw); const fz = -Math.cos(yaw);
        let target = null;
        if (profile && profile.targetLock && profile.targetLock.id) {
          target = st.enemies.find((e) => e.id === profile.targetLock.id && !e.dead) || null;
        }
        if (!target) {
          let bestScore = -Infinity;
          for (const e of st.enemies) {
            if (e.dead) continue;
            const dx = e.x - player.x; const dz = e.z - player.z;
            const d = Math.hypot(dx, dz);
            if (d > strikeReachM(profile, e.radiusM)) continue;
            const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
            if (dot < (isMeleeProfile(profile) ? 0.15 : 0.72)) continue;
            const score = dot * 100 - d;
            if (score > bestScore) { bestScore = score; target = e; }
          }
        } else {
          const d = Math.hypot(target.x - player.x, target.z - player.z);
          if (d > strikeReachM(profile, target.radiusM)) {
            return { hit: false, reason: 'out-of-reach' };
          }
        }
        if (!target) return { hit: false };
        const dmg = huntDamage(profile);
        target.hp -= dmg;
        target.aggro = true;
        target.flashAt = performance.now() / 1000;
        const ty = target.y + (target.boss ? 4.5 : 1.7);
        spawnParticles(target.x, ty, target.z, target.boss ? 26 : 14, 3.2, 2.4, 0.7);
        const killed = target.hp <= 0 && !target.dead;
        if (killed) killEnemy(target);
        return {
          hit: true, damage: dmg, hpAfter: Math.max(0, target.hp),
          maxHp: target.maxHp, targetId: target.id, killed,
        };
      });
    }
    if (registerLockFrame) {
      registerLockFrame(() => {
        const player = playerRef.current;
        return {
          player: { x: player.x, y: player.y || 0, z: player.z },
          eye: { x: player.x, y: (player.y || 0) + 1.6, z: player.z },
          cameraYaw: player.yaw || 0,
          candidates: st.enemies.filter((e) => !e.dead).map((e) => ({
            id: e.id,
            name: e.boss ? stats.bossName : stats.miniName,
            pos: { x: e.x, y: e.y + (e.boss ? 4 : 1.6), z: e.z },
            hp: Math.max(0, e.hp), maxHp: e.maxHp,
            heightM: e.boss ? 8 : 2.4,
          })),
        };
      });
    }

    function killEnemy(e) {
      e.dead = true;
      st.kills += 1;
      if (e.boss) st.bossKills += 1;
      const ty = e.y + (e.boss ? 4 : 1.6);
      spawnParticles(e.x, ty, e.z, e.boss ? 160 : 55, e.boss ? 7 : 4.5, 4.5, 1.4);
      st.message = e.boss
        ? (kind === 'monster'
          ? 'The Behemoth kneels… then shatters. A stronger one will come.'
          : 'THE GLACIAL DRAGON FALLS. The glacier is quiet — for now.')
        : `${stats.miniName} shattered. ${st.kills} felled.`;
      st.messageAt = performance.now();
      if (callbacksRef.current.onKill) {
        callbacksRef.current.onKill({ boss: e.boss, kills: st.kills, bossKills: st.bossKills, wave: st.wave });
      }
      // Boss kneels (monster) / crashes (dragon) briefly, then the
      // next wave brings its successor. Minis shatter at once.
      e.state = 'dying';
      e.stateAt = performance.now() / 1000;
    }
    st.killEnemy = killEnemy;

    startWave(1, playerRef.current);
    return () => {
      scene.remove(root);
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      stateRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  useFrame((state, dtRaw) => {
    const st = stateRef.current;
    if (!st) return;
    const dt = Math.min(dtRaw, 0.05);
    const t = state.clock.elapsedTime;
    const player = playerRef.current;
    const input = inputRef.current;

    // --- hunter movement + user-look persistent camera (home law) ---
    if (!lookRef.current) lookRef.current = seedCameraLook(null, player.yaw || 0, 0.02);
    lookRef.current = { ...lookRef.current, viewMode: viewMode === 'first' ? 'first' : 'third' };
    if (input.lookDx || input.lookDy) {
      lookRef.current = dragCamera(lookRef.current, input.lookDx, input.lookDy, size.width || 390);
      input.lookDx = 0; input.lookDy = 0;
    }
    const look = lookRef.current;
    player.yaw = look.yaw;
    if (input.jumpQueued) {
      input.jumpQueued = false;
      const airborne = hopRef.current.y > 0.02 || hopRef.current.v !== 0;
      const press = pressJumpStreak(streakRef.current, { airborne, vy: hopRef.current.v, now: Date.now() });
      streakRef.current = press.state;
      if (press.launchVelocity > 0) hopRef.current = { y: hopRef.current.y, v: press.launchVelocity };
    }
    if (jumpStreakBrokenByPause(streakRef.current, Date.now())) streakRef.current = createJumpStreak();
    const wasAir = hopRef.current.y > 0 || hopRef.current.v !== 0;
    hopRef.current = stepJump(hopRef.current, dt);
    if (wasAir && !hopRef.current.airborne && hopRef.current.landed) {
      streakRef.current = landJumpStreak(streakRef.current, Date.now());
    }
    followRef.current = stepJumpCameraFollow(followRef.current, { hopY: hopRef.current.y, vy: hopRef.current.v, dt });
    player.y = hopRef.current.y;
    const speedCap = input.run ? RUN_SPEED : WALK_SPEED;
    const facing = facingForMove({
      cameraYaw: look.yaw,
      joy: { x: input.x || 0, y: input.y || 0 },
      backMode: input.backMode || 'turn-run',
      heading: player.heading ?? look.yaw,
      speed: speedCap,
    });
    const moveSpeed = Math.hypot(facing.vx, facing.vz);
    if (moveSpeed > 0.01) {
      player.x += facing.vx * dt;
      player.z += facing.vz * dt;
      player.heading = turnHeadingToward(player.heading ?? look.yaw, facing.faceYaw, dt);
    }
    const heading = player.heading ?? look.yaw;
    // solid spires + solid creatures: push out, never pass through
    for (const e of st.enemies) {
      if (e.dead || e.y > 3.2) continue;
      const dx = player.x - e.x; const dz = player.z - e.z;
      const d = Math.hypot(dx, dz);
      const minD = e.radiusM * 0.72 + 0.45;
      if (d > 0.001 && d < minD) {
        player.x = e.x + (dx / d) * minD;
        player.z = e.z + (dz / d) * minD;
      }
    }
    const firstPerson = look.viewMode === 'first';
    const traveller = travellerRef.current;
    const showing = traveller ? traveller.update({
      x: player.x, y: hopRef.current.y, z: player.z,
      yaw: heading + Math.PI, speed: moveSpeed, hidden: firstPerson,
      dt, now: t,
    }) : false;
    const native = nativeRef.current;
    if (native) {
      native.visible = !showing && !firstPerson;
      native.position.set(player.x, hopRef.current.y, player.z);
      native.rotation.set(0, heading, 0);
      if (!reduced) {
        gaitRef.current += dt * Math.min(moveSpeed, RUN_SPEED) * 0.85;
        const swing = Math.sin(gaitRef.current) * Math.min(0.65, moveSpeed / WALK_SPEED * 0.55);
        const limbs = limbRefs.current;
        if (limbs.legL) limbs.legL.rotation.x = swing;
        if (limbs.legR) limbs.legR.rotation.x = -swing;
        if (limbs.armL) limbs.armL.rotation.x = -swing * 0.8;
        if (limbs.armR) limbs.armR.rotation.x = swing * 0.8;
      }
    }
    const pose = cameraPose({ x: player.x, y: 1.6, z: player.z }, look, { hopY: followRef.current });
    camera.position.set(pose.position.x, Math.max(cameraGroundFloorY(0), pose.position.y), pose.position.z);
    camera.lookAt(pose.look.x, pose.look.y, pose.look.z);

    // --- environment follows the hunter (endless, no barriers) ---
    st.sky.position.set(player.x, 0, player.z);
    st.peaks.position.set(player.x, 0, player.z);
    const gx = Math.round(player.x / 10) * 10;
    const gz = Math.round(player.z / 10) * 10;
    st.ground.position.set(gx, 0, gz);
    const cellKey = `${Math.floor(player.x / 26)},${Math.floor(player.z / 26)}`;
    if (cellKey !== st.spireCell) {
      st.spireCell = cellKey;
      const dummy = new THREE.Object3D();
      let idx = 0;
      const cx = Math.floor(player.x / 26); const cz = Math.floor(player.z / 26);
      for (let ix = cx - 7; ix <= cx + 7 && idx < 220; ix++) {
        for (let iz = cz - 7; iz <= cz + 7 && idx < 220; iz++) {
          const h1 = hash2(ix, iz);
          if (h1 < 0.42) continue;
          const x = ix * 26 + hash2(ix, iz + 40) * 20;
          const z = iz * 26 + hash2(ix + 40, iz) * 20;
          if (Math.hypot(x - player.x, z - player.z) < 9) continue;
          const h = 3 + h1 * 13;
          dummy.position.set(x, 0, z);
          dummy.rotation.set((h1 - 0.5) * 0.22, h1 * Math.PI, (hash2(iz, ix) - 0.5) * 0.22);
          dummy.scale.set(0.8 + h1 * 1.7, h, 0.8 + h1 * 1.7);
          dummy.updateMatrix();
          st.spires.setMatrixAt(idx++, dummy.matrix);
        }
      }
      st.spires.count = idx;
      st.spires.instanceMatrix.needsUpdate = true;
    }
    // snowfall around the hunter
    st.snow.position.set(player.x, 0, player.z);
    if (!reduced) {
      const pos = st.snowPos;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] -= dt * (2.2 + (i % 7) * 0.22);
        pos[i] += dt * Math.sin(t * 0.9 + i) * 0.7;
        if (pos[i + 1] < 0) pos[i + 1] = 42;
      }
      st.snow.geometry.attributes.position.needsUpdate = true;
    }
    // particles
    {
      const { pPos, pVel, pLife } = st;
      for (let i = 0; i < pLife.length; i++) {
        if (pLife[i] <= 0) continue;
        pLife[i] -= dt;
        pVel[i * 3 + 1] -= dt * 5.5;
        pPos[i * 3] += pVel[i * 3] * dt;
        pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
        pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
        if (pLife[i] <= 0 || pPos[i * 3 + 1] < 0) { pPos[i * 3 + 1] = -50; pLife[i] = 0; }
      }
      st.pGeo.attributes.position.needsUpdate = true;
    }

    // Anti-Life carrier check (1 Hz): prey in radius drains too.
    if (t - st.carrierAt > 1) {
      st.carrierAt = t;
      try { st.carrier = isCarrierActive(loadCarrier(window.localStorage)); }
      catch { st.carrier = false; }
    }

    // --- enemies ---
    const nowS = performance.now() / 1000;
    let aliveMinis = 0;
    let bossAlive = null;
    for (const e of st.enemies) {
      const built = e.built;
      if (e.dead) {
        // kneel / crash, sink, then remove
        const age = nowS - e.stateAt;
        if (kind === 'monster' && e.boss) {
          e.kneel = Math.min(1, age / 1.6);
          built.group.position.y = -e.kneel * 2.6;
          built.group.rotation.x = e.kneel * 0.34;
          built.head.rotation.x = e.kneel * 0.55;
        } else if (kind === 'dragon' && e.boss) {
          e.y = Math.max(0, e.y - dt * 9);
          built.group.rotation.z = Math.min(1.2, age * 0.7);
          built.group.position.y = e.y;
        } else {
          built.group.position.y = -age * 2.2;
          built.group.rotation.x = age * 0.8;
        }
        e.bar.visible = false;
        continue;
      }
      if (e.boss) bossAlive = e; else aliveMinis += 1;
      e.enraged = e.boss && bossEnraged(e.hp, e.maxHp);
      const dx = player.x - e.x; const dz = player.z - e.z;
      const distP = Math.hypot(dx, dz);
      if (!e.aggro && distP < (e.boss ? stats.bossAggroM : stats.miniAggroM)) e.aggro = true;

      // Anti-Life kill field on prey
      if (st.carrier && distP <= KILL_RADIUS_M) {
        e.hp -= DRAIN_HP_PER_SEC * dt;
        if (Math.random() < dt * 2) {
          st.spawnParticles(e.x, e.y + 1.8, e.z, 3, 0.8, 1.2, 0.9);
        }
        if (e.hp <= 0) { st.killEnemy(e); continue; }
      }

      if (kind === 'monster') {
        if (e.aggro) {
          const step = enemyStep(e, player, st.enemies, dt, stats);
          e.x = step.x; e.z = step.z; e.heading = step.heading;
          e.gait += dt * (step.moving ? (e.boss ? 2.1 : 5.2) : 0.6);
          // attack: mini swipe / boss slam with telegraph ring
          if (step.inRange && nowS >= e.attackAt) {
            e.attackAt = nowS + stats.attackCooldownS * (e.enraged ? 0.7 : 1);
            const dmg = e.boss ? stats.bossDamage : stats.miniDamage;
            const verdict = vitalsDamage(dmg, { weaponClass: 'native', realm: 'ice-monster' });
            st.spawnParticles(player.x, 1.4, player.z, 12, 2.4, 2, 0.6);
            if (verdict && verdict.dead && nowS - st.deadAt > 3) {
              st.deadAt = nowS;
              if (callbacksRef.current.onPlayerDeath) callbacksRef.current.onPlayerDeath();
            }
            if (e.boss) {
              st.ring.position.set(e.x, 0.08, e.z);
              st.ring.scale.setScalar(stats.bossAttackRangeM + 2.5);
              st.ring.material.opacity = 0.85;
            }
          }
          // boss frost breath at mid range
          if (e.boss && distP > stats.bossAttackRangeM && distP < 34 && nowS >= e.breathAt) {
            e.breathAt = nowS + (e.enraged ? 2.6 : 4.2);
            built.jaw.position.y = -0.62;
            for (let k = 0; k < 46; k++) {
              const f = k / 46;
              st.spawnParticles(
                e.x + (dx / distP) * f * distP * 0.92,
                5.6 - f * 3.6, e.z + (dz / distP) * f * distP * 0.92,
                1, 1.6, 0.4, 0.85,
              );
            }
            if (distP < 30) {
              const verdict = vitalsDamage(7, { weaponClass: 'native', realm: 'ice-monster' });
              if (verdict && verdict.dead && nowS - st.deadAt > 3) {
                st.deadAt = nowS;
                if (callbacksRef.current.onPlayerDeath) callbacksRef.current.onPlayerDeath();
              }
            }
          }
        } else {
          // roam the open snow
          e.orbitA += dt * 0.05;
          e.x += Math.cos(e.orbitA + e.gait) * dt * 1.1;
          e.z += Math.sin(e.orbitA + e.gait) * dt * 1.1;
          e.heading = Math.atan2(Math.cos(e.orbitA + e.gait), Math.sin(e.orbitA + e.gait));
          e.gait += dt * 1.4;
        }
        built.group.position.set(e.x, 0, e.z);
        built.group.rotation.y = e.heading;
        const swing = Math.sin(e.gait) * 0.55;
        if (built.limbs.armL) built.limbs.armL.rotation.x = swing;
        if (built.limbs.armR) built.limbs.armR.rotation.x = -swing;
        if (built.limbs.legL) built.limbs.legL.rotation.x = -swing * 0.8;
        if (built.limbs.legR) built.limbs.legR.rotation.x = swing * 0.8;
        built.head.rotation.y = Math.sin(t * 0.7 + e.gait) * 0.14;
        if (built.jaw.position.y < -0.4) built.jaw.position.y += dt * 0.5;
      } else {
        // DRAGON: circle, strafe-breath, swoop, land and fight.
        const cruise = altitudeRef && altitudeRef.current
          ? Math.max(9, Math.min(42, altitudeRef.current / 55))
          : 22;
        if (e.boss) {
          const cycle = (t + e.gait * 10) % 34;
          const landed = e.aggro && cycle > 25;
          const swoop = e.aggro && cycle > 17 && cycle <= 25;
          e.orbitA += dt * (landed ? 0 : swoop ? 0.34 : 0.16) * (e.enraged ? 1.3 : 1);
          const orbitR = landed ? 13 : swoop ? 20 : 46;
          const tx = player.x + Math.cos(e.orbitA) * orbitR;
          const tz = player.z + Math.sin(e.orbitA) * orbitR;
          const ty = landed ? 0 : swoop ? 5.5 : cruise;
          const k = Math.min(1, dt * (landed ? 0.55 : 0.9));
          e.x += (tx - e.x) * k;
          e.z += (tz - e.z) * k;
          e.y += (ty - e.y) * Math.min(1, dt * 0.8);
          e.heading = landed
            ? Math.atan2(dx, dz)
            : Math.atan2(-Math.sin(e.orbitA), Math.cos(e.orbitA)) + (Math.cos(e.orbitA) >= 0 ? 0 : 0);
          // breath strafe while swooping / landed
          if (e.aggro && (swoop || landed) && distP < stats.bossAttackRangeM + 8 && nowS >= e.breathAt) {
            e.breathAt = nowS + (e.enraged ? 2.2 : 3.4);
            built.jaw.position.y = -0.5;
            for (let j = 0; j < 52; j++) {
              const f = j / 52;
              st.spawnParticles(
                e.x + (dx / (distP || 1)) * f * distP,
                e.y + 3.4 - f * (e.y + 1.8),
                e.z + (dz / (distP || 1)) * f * distP,
                1, 1.8, 0.3, 0.9,
              );
            }
            const verdict = vitalsDamage(stats.bossDamage, { weaponClass: 'native', realm: 'ice-dragon' });
            if (verdict && verdict.dead && nowS - st.deadAt > 3) {
              st.deadAt = nowS;
              if (callbacksRef.current.onPlayerDeath) callbacksRef.current.onPlayerDeath();
            }
          }
          if (landed && distP < 9 && nowS >= e.attackAt) {
            e.attackAt = nowS + stats.attackCooldownS;
            const verdict = vitalsDamage(11, { weaponClass: 'native', realm: 'ice-dragon' });
            if (verdict && verdict.dead && nowS - st.deadAt > 3) {
              st.deadAt = nowS;
              if (callbacksRef.current.onPlayerDeath) callbacksRef.current.onPlayerDeath();
            }
          }
        } else {
          // drakes dive at the hunter
          e.orbitA += dt * 0.55;
          const tx = player.x + Math.cos(e.orbitA) * 11;
          const tz = player.z + Math.sin(e.orbitA) * 11;
          e.x += (tx - e.x) * Math.min(1, dt * 0.85);
          e.z += (tz - e.z) * Math.min(1, dt * 0.85);
          e.y += ((4.6 + Math.sin(t * 1.7 + e.gait) * 1.6) - e.y) * Math.min(1, dt * 1.4);
          e.heading = Math.atan2(dx, dz);
          if (e.aggro && distP < stats.miniAttackRangeM && nowS >= e.attackAt) {
            e.attackAt = nowS + stats.attackCooldownS;
            const verdict = vitalsDamage(stats.miniDamage, { weaponClass: 'native', realm: 'ice-dragon' });
            st.spawnParticles(player.x, 1.5, player.z, 10, 2.2, 1.8, 0.6);
            if (verdict && verdict.dead && nowS - st.deadAt > 3) {
              st.deadAt = nowS;
              if (callbacksRef.current.onPlayerDeath) callbacksRef.current.onPlayerDeath();
            }
          }
        }
        built.group.position.set(e.x, e.y, e.z);
        built.group.rotation.y = e.heading;
        const flap = Math.sin(t * (e.y > 1 ? 5.2 : 1.1) + e.gait) * (e.y > 1 ? 0.62 : 0.12);
        if (built.wings.wingL) built.wings.wingL.rotation.z = flap;
        if (built.wings.wingR) built.wings.wingR.rotation.z = -flap;
        built.tailSegs.forEach((seg, i) => { seg.rotation.y = Math.sin(t * 2.1 - i * 0.7 + e.gait) * 0.16; });
        built.neck.rotation.y = Math.sin(t * 0.8 + e.gait) * 0.2;
        if (built.jaw.position.y < -0.32) built.jaw.position.y += dt * 0.4;
      }

      // hit flash + core pulse + health bar billboard
      const flash = Math.max(0, 1 - (nowS - e.flashAt) * 5);
      built.group.scale.setScalar(e.scale * (1 + flash * 0.045));
      if (built.core) built.core.rotation.y = t * 1.8;
      e.bar.position.set(e.x, e.y + (e.boss ? 9.6 : 3.1), e.z);
      e.bar.quaternion.copy(camera.quaternion);
      const frac = Math.max(0, Math.min(1, e.hp / e.maxHp));
      e.barFg.scale.x = Math.max(0.001, frac);
      e.barFg.position.x = -(e.barW * (1 - frac)) / 2;
      e.bar.visible = frac < 1 || e.boss;
    }
    if (st.ring.material.opacity > 0) st.ring.material.opacity = Math.max(0, st.ring.material.opacity - dt * 1.4);

    // wave flow: minis cleared AND boss down -> next wave
    if (st.waveState === 'fighting' && aliveMinis === 0 && !bossAlive) {
      st.waveState = 'breath';
      st.waveTimer = t + 4;
      st.message = 'Wave cleared. Catch your breath — the snow is already moving.';
      st.messageAt = performance.now();
    } else if (st.waveState === 'breath' && t >= st.waveTimer) {
      // remove corpses, bring the next wave + successor boss
      for (const e of st.enemies) { st.root.remove(e.built.group); st.root.remove(e.bar); }
      st.enemies = [];
      st.startWave(st.wave + 1, player);
    } else if (st.waveState === 'fighting' && aliveMinis === 0 && bossAlive && !bossAlive.aggro) {
      bossAlive.aggro = true;
    }

    // HUD, throttled
    if (t - st.hudAt > 0.25 && callbacksRef.current.onHud) {
      st.hudAt = t;
      const boss = st.enemies.find((e) => e.boss && !e.dead);
      callbacksRef.current.onHud({
        wave: st.wave,
        aliveMinis,
        kills: st.kills,
        bossKills: st.bossKills,
        bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
        bossMax: boss ? boss.maxHp : 0,
        bossDist: boss ? Math.round(Math.hypot(boss.x - player.x, boss.z - player.z)) : null,
        message: performance.now() - st.messageAt < 6500 ? st.message : '',
        carrier: st.carrier,
      });
    }
  });

  return (
    <>
      <fog attach="fog" args={['#0a1c2a', 55, 520]} />
      <ambientLight intensity={0.85} color="#bfe0ff" />
      <hemisphereLight args={['#cfeaff', '#1a2f42', 0.9]} />
      <directionalLight position={[-60, 90, 40]} intensity={1.7} color="#dff2ff" />
      <NativeHunter groupRef={nativeRef} limbRefs={limbRefs} wrapUrl={WRAPS[kind].hero} />
    </>
  );
}
