'use client';

// components/earth-bolt/BoltScene.jsx — Bolt's living 3D scene.
//
// Bolt is built procedurally from three.js primitives (no GLB —
// Bolt has no model): an extruded bolt outline with a plush bevel,
// land-patch ellipsoids, cloud-puff sphere clusters, a fresnel rim
// shell, and the face as its own rig layer. The galaxy behind is
// procedural too (spiral points + starfield + nebula sprites) in
// the reference image's pastel palette, and the floor is a cloud
// field the user walks on.
//
// House CGI pattern, after components/molly/MollyHead3D.jsx: lazy
// `import('three')`, WebGLRenderer, guardCanvasContext, full GPU
// disposal on unmount, loading/ready/error status with a fallback.
// Walking uses the shared core (lib/world/controls-core.js):
// dragLookStep + dampDragLook — consumed, never re-implemented.
// No barriers: the walker is never clamped or turned back.
//
// The face is driven by the `expression` prop (idle / happy /
// thinking / speaking / surprised, lib/earth-bolt/expressions.js):
// the rig eases toward the pose each frame, plus a blink timer, a
// speaking mouth flap, an idle bob, and the face tracking the camera.

import { useEffect, useRef, useState } from 'react';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { expressionPose } from '@/lib/earth-bolt/expressions';
import {
  BOLT_OUTLINE,
  BOLT_DEPTH,
  BOLT_BEVEL,
  BOLT_HEIGHT_M,
  BOLT_PALETTE,
} from '@/lib/earth-bolt/shape';
import { dragLookStep, dampDragLook } from '@/lib/world/controls-core';

// The outline is 3.6 tall; Bolt stands BOLT_HEIGHT_M in the world.
const BOLT_SCALE = BOLT_HEIGHT_M / 3.6;
// Front face of the extruded bolt (outline units): half depth + bevel.
const FRONT_Z = BOLT_DEPTH / 2 + BOLT_BEVEL;
const BOLT_POS = { x: 0, y: 1.35, z: -5.2 };
const WALK_SPEED = 3.0;
const EYE_HEIGHT = 1.7;
const JUMP_VELOCITY = 3.0;
const GRAVITY = 9.81;
// Face layout (outline units, face centre x = -0.2 — the face sits
// on the bolt's broad upper-left mass, as in the reference image).
const FACE_X = -0.2;
const EYE_Y = 1.08;
const EYE_DX = 0.2;
const BROW_Y = 1.31;
const CHEEK_Y = 0.85;
const CHEEK_DX = 0.33;
const MOUTH_Y = 0.64;

/** Fresnel rim glow — the electric outline hugging Bolt (Molly's aura shape, Bolt's blue). */
function fresnelGlowMaterial(THREE) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float f = pow(1.0 - abs(dot(vNormal, vView)), 2.0);
        vec3 glow = vec3(0.5, 0.83, 1.0);
        float pulse = 0.75 + 0.25 * sin(uTime * 1.6);
        gl_FragColor = vec4(glow * f * pulse, f * 0.65);
      }`,
  });
}

/** sRGB (as authored, e.g. a hex) -> linear working space. Raw float
 * vertex colours bypass three's ColorManagement, so without this the
 * renderer lifts them on output and every pastel reads near-white. */
function srgbToLinear(rgb) {
  const f = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return [f(rgb[0]), f(rgb[1]), f(rgb[2])];
}

/** Soft radial-gradient canvas texture (nebula puffs, glow halos). */
function radialTexture(THREE, stops) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; // canvas 2D paints in sRGB
  return tex;
}

function makeStars(THREE, disposables) {
  const count = 900;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const tints = [
    [1, 1, 1],
    [0.81, 0.91, 1],
    [1, 0.85, 0.93],
    [0.71, 0.55, 1],
  ].map(srgbToLinear);
  for (let i = 0; i < count; i++) {
    // Sphere shell, radius 55..90 — the galaxy is far, the stars farther.
    const r = 55 + Math.random() * 35;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi) * 0.6;
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const tint = tints[Math.floor(Math.random() * tints.length)];
    const b = 0.5 + Math.random() * 0.5;
    col[i * 3] = tint[0] * b;
    col[i * 3 + 1] = tint[1] * b;
    col[i * 3 + 2] = tint[2] * b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const starTex = radialTexture(THREE, [
    [0, 'rgba(255,255,255,1)'],
    [0.4, 'rgba(255,255,255,0.6)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const mat = new THREE.PointsMaterial({
    size: 0.9, sizeAttenuation: true, vertexColors: true,
    map: starTex, alphaTest: 0.01,
    transparent: true, opacity: 0.95, depthWrite: false,
  });
  disposables.push(geo, mat, starTex);
  return new THREE.Points(geo, mat);
}

function makeSpiral(THREE, disposables) {
  const count = 1500;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const pink = srgbToLinear([1, 0.62, 0.81]);
  const purple = srgbToLinear([0.71, 0.55, 1]);
  const teal = srgbToLinear([0.44, 0.91, 0.85]);
  for (let i = 0; i < count; i++) {
    const arm = i % 2;
    const r = 2 + Math.random() * 16;
    const angle = arm * Math.PI + r * 0.55 + (Math.random() - 0.5) * 0.35;
    pos[i * 3] = Math.cos(angle) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 1.4;
    pos[i * 3 + 2] = Math.sin(angle) * r * 0.55;
    // Colour drifts pink -> purple -> teal from core to rim.
    const t = r / 18;
    const a = t < 0.5 ? pink : purple;
    const b = t < 0.5 ? purple : teal;
    const f = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const bright = 0.4 + Math.random() * 0.35;
    col[i * 3] = (a[0] + (b[0] - a[0]) * f) * bright;
    col[i * 3 + 1] = (a[1] + (b[1] - a[1]) * f) * bright;
    col[i * 3 + 2] = (a[2] + (b[2] - a[2]) * f) * bright;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const starTex = radialTexture(THREE, [
    [0, 'rgba(255,255,255,1)'],
    [0.4, 'rgba(255,255,255,0.6)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const mat = new THREE.PointsMaterial({
    size: 1.2, sizeAttenuation: true, vertexColors: true,
    map: starTex, alphaTest: 0.01,
    transparent: true, opacity: 0.85, depthWrite: false,
  });
  disposables.push(geo, mat, starTex);
  const spiral = new THREE.Points(geo, mat);
  // Face-on to the walking camera, tilted like the reference image's
  // diagonal galaxy, behind Bolt. (It was built lying flat before —
  // nearly edge-on from down here, so no galaxy ever showed.)
  spiral.position.set(-3, 4, -30);
  spiral.rotation.set(-1.15, 0, 0.35);
  return spiral;
}

function makeNebulaSprites(THREE, disposables) {
  const specs = [
    { color: ['rgba(255,158,207,0.4)', 'rgba(255,158,207,0)'], pos: [-5, 7, -28], scale: 18 },
    { color: ['rgba(180,140,255,0.35)', 'rgba(180,140,255,0)'], pos: [5, 7, -28], scale: 18 },
    { color: ['rgba(111,232,216,0.3)', 'rgba(111,232,216,0)'], pos: [0, 12, -30], scale: 22 },
  ];
  const out = [];
  for (const spec of specs) {
    const tex = radialTexture(THREE, [[0, spec.color[0]], [1, spec.color[1]]]);
    const mat = new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.6,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    sprite.scale.set(spec.scale, spec.scale, 1);
    disposables.push(tex, mat);
    out.push(sprite);
  }
  return out;
}

/** One fluffy cloud puff: a cluster of flattened white spheres. */
function makeCloudPuff(THREE, x, y, z, s, disposables) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: BOLT_PALETTE.cloud, roughness: 1, metalness: 0 });
  disposables.push(mat);
  const blobs = [
    [0, 0, 0, 0.15],
    [-0.13, -0.02, 0.01, 0.11],
    [0.13, -0.02, 0.01, 0.12],
    [0.02, 0.08, -0.01, 0.1],
  ];
  for (const [bx, by, bz, br] of blobs) {
    const geo = new THREE.SphereGeometry(br, 16, 12);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(bx, by, bz);
    mesh.scale.set(1, 0.72, 0.8);
    disposables.push(geo);
    group.add(mesh);
  }
  group.position.set(x, y, z);
  group.scale.setScalar(s);
  return group;
}

/**
 * Build Bolt. Returns { group, rig }: the group goes in the scene,
 * the rig is what applyPoseToRig drives. All positions are outline
 * units — the group scales them to world size.
 */
function buildBolt(THREE, disposables) {
  const group = new THREE.Group();
  // The lean group carries the image's diagonal tilt; the outer
  // group carries the yaw that tracks the camera.
  const lean = new THREE.Group();
  lean.rotation.z = -0.1;
  group.add(lean);

  const shape = new THREE.Shape();
  shape.moveTo(BOLT_OUTLINE[0][0], BOLT_OUTLINE[0][1]);
  for (let i = 1; i < BOLT_OUTLINE.length; i++) shape.lineTo(BOLT_OUTLINE[i][0], BOLT_OUTLINE[i][1]);
  shape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: BOLT_DEPTH, bevelEnabled: true,
    bevelThickness: BOLT_BEVEL, bevelSize: BOLT_BEVEL, bevelSegments: 4, steps: 1,
  });
  bodyGeo.translate(0, 0, -BOLT_DEPTH / 2);
  bodyGeo.computeVertexNormals();
  disposables.push(bodyGeo);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: BOLT_PALETTE.body, roughness: 0.85, metalness: 0,
  });
  disposables.push(bodyMat);
  lean.add(new THREE.Mesh(bodyGeo, bodyMat));

  // Rim shell — the same bolt, a touch larger, fresnel glow only.
  const rimMat = fresnelGlowMaterial(THREE);
  disposables.push(rimMat);
  const rim = new THREE.Mesh(bodyGeo, rimMat);
  rim.scale.set(1.03, 1.03, 1.1);
  lean.add(rim);

  // Land patches — flattened ellipsoids, half-embedded in the face.
  // Every patch was checked against the bolt outline at its height.
  const landMat = (color) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0 });
    disposables.push(m);
    return m;
  };
  const greenMat = landMat(BOLT_PALETTE.landGreen);
  const tanMat = landMat(BOLT_PALETTE.landTan);
  const patches = [
    { mat: greenMat, pos: [-0.48, 1.5, 0.36], scale: [0.16, 0.13, 0.09] },
    { mat: tanMat, pos: [0.3, 1.45, 0.36], scale: [0.14, 0.12, 0.09] },
    { mat: greenMat, pos: [0.32, 0.05, 0.36], scale: [0.3, 0.22, 0.1] },
    { mat: greenMat, pos: [-0.55, 0.62, 0.36], scale: [0.22, 0.16, 0.09] },
    { mat: tanMat, pos: [0.0, -1.0, 0.36], scale: [0.08, 0.18, 0.08] },
  ];
  for (const p of patches) {
    const geo = new THREE.SphereGeometry(1, 20, 14);
    const mesh = new THREE.Mesh(geo, p.mat);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.scale.set(p.scale[0], p.scale[1], p.scale[2]);
    disposables.push(geo);
    lean.add(mesh);
  }

  // Cloud puffs on the bolt.
  const puffs = [
    [0.15, 1.72, 0.42, 1],
    [-0.45, 1.78, 0.42, 1.0],
    [0.52, 0.3, 0.42, 0.9],
    [0.45, 1.6, 0.42, 0.7],
    [-0.75, -1.35, 0.55, 0.9],
  ];
  for (const [x, y, z, s] of puffs) lean.add(makeCloudPuff(THREE, x, y, z, s, disposables));

  // ---- The face (its own rig layer, on the front face) ----
  const face = new THREE.Group();
  face.position.set(0, 0, FRONT_Z + 0.05);
  lean.add(face);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: BOLT_PALETTE.eyeWhite, roughness: 0.35, metalness: 0 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: BOLT_PALETTE.pupil, roughness: 0.25, metalness: 0 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshStandardMaterial({ color: '#2a2a33', roughness: 0.6, metalness: 0 });
  const cheekMatL = new THREE.MeshStandardMaterial({
    color: BOLT_PALETTE.cheek, roughness: 0.9, metalness: 0,
    transparent: true, opacity: 0.6,
  });
  const cheekMatR = cheekMatL.clone();
  const mouthMat = new THREE.MeshStandardMaterial({ color: BOLT_PALETTE.mouthDark, roughness: 0.7, metalness: 0 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: BOLT_PALETTE.tongue, roughness: 0.7, metalness: 0 });
  disposables.push(eyeWhiteMat, pupilMat, highlightMat, browMat, cheekMatL, cheekMatR, mouthMat, tongueMat);

  function makeEye(cx) {
    const eye = new THREE.Group();
    eye.position.set(cx, EYE_Y, 0);
    const whiteGeo = new THREE.SphereGeometry(0.13, 20, 16);
    const white = new THREE.Mesh(whiteGeo, eyeWhiteMat);
    white.scale.set(1, 1.3, 0.45);
    disposables.push(whiteGeo);
    eye.add(white);
    const pupil = new THREE.Group();
    pupil.position.set(0, 0, 0.1);
    const pupilGeo = new THREE.SphereGeometry(0.068, 16, 12);
    const pupilMesh = new THREE.Mesh(pupilGeo, pupilMat);
    pupilMesh.scale.set(1, 1.3, 0.5);
    disposables.push(pupilGeo);
    pupil.add(pupilMesh);
    const hiGeo = new THREE.SphereGeometry(0.026, 10, 8);
    const hi = new THREE.Mesh(hiGeo, highlightMat);
    hi.position.set(-0.025, 0.035, 0.06);
    disposables.push(hiGeo);
    pupil.add(hi);
    eye.add(pupil);
    face.add(eye);
    return { eye, pupil };
  }
  const leftEye = makeEye(FACE_X - EYE_DX);
  const rightEye = makeEye(FACE_X + EYE_DX);

  function makeBrow(cx) {
    // A ∩ arc (torus, 140°), crowning above the eye.
    const geo = new THREE.TorusGeometry(0.14, 0.018, 8, 20, 2.44);
    const brow = new THREE.Mesh(geo, browMat);
    brow.position.set(cx, BROW_Y, 0.01);
    brow.rotation.z = 0.35;
    disposables.push(geo);
    face.add(brow);
    return brow;
  }
  const browL = makeBrow(FACE_X - EYE_DX);
  const browR = makeBrow(FACE_X + EYE_DX);

  function makeCheek(cx, mat) {
    const geo = new THREE.SphereGeometry(0.085, 16, 12);
    const cheek = new THREE.Mesh(geo, mat);
    cheek.position.set(cx, CHEEK_Y, 0.01);
    cheek.scale.set(1, 0.8, 0.4);
    disposables.push(geo);
    face.add(cheek);
    return cheek;
  }
  const cheekL = makeCheek(FACE_X - CHEEK_DX, cheekMatL);
  const cheekR = makeCheek(FACE_X + CHEEK_DX, cheekMatR);

  // Three mouth shapes; only one shows at a time.
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(FACE_X, MOUTH_Y, 0.01);
  face.add(mouthGroup);
  const smileGeo = new THREE.TorusGeometry(0.16, 0.024, 8, 24, Math.PI);
  const mouthSmile = new THREE.Mesh(smileGeo, mouthMat);
  mouthSmile.rotation.z = Math.PI; // ∪, a smile
  disposables.push(smileGeo);
  mouthGroup.add(mouthSmile);
  const mouthOpen = new THREE.Group();
  const openGeo = new THREE.CircleGeometry(0.08, 24);
  const openMesh = new THREE.Mesh(openGeo, mouthMat);
  disposables.push(openGeo);
  mouthOpen.add(openMesh);
  const tongueGeo = new THREE.SphereGeometry(0.045, 12, 8);
  const tongue = new THREE.Mesh(tongueGeo, tongueMat);
  tongue.position.set(0, -0.035, 0.01);
  tongue.scale.set(1, 0.6, 0.4);
  disposables.push(tongueGeo);
  mouthOpen.add(tongue);
  mouthGroup.add(mouthOpen);
  const oGeo = new THREE.TorusGeometry(0.065, 0.018, 8, 20);
  const mouthO = new THREE.Mesh(oGeo, mouthMat);
  disposables.push(oGeo);
  mouthGroup.add(mouthO);

  group.scale.setScalar(BOLT_SCALE);
  group.position.set(BOLT_POS.x, BOLT_POS.y, BOLT_POS.z);

  const rig = {
    group, rimMat,
    eyeL: leftEye.eye, eyeR: rightEye.eye,
    pupilL: leftEye.pupil, pupilR: rightEye.pupil,
    browL, browR,
    mouthSmile, mouthOpen, mouthO,
    cheekL, cheekR, cheekMatL, cheekMatR,
  };
  return { group, rig };
}

/** Ease the rig toward one pose (k = 0..1 per frame). Returns the new rig state. */
function applyPoseToRig(rig, pose, current, k, speakingFlap) {
  const lerp = (a, b) => a + (b - a) * k;
  const next = {
    eyeY: lerp(current.eyeY, pose.eyes.scaleY, k),
    eyeX: lerp(current.eyeX, pose.eyes.scaleX, k),
    lookX: lerp(current.lookX, pose.eyes.lookX, k),
    lookY: lerp(current.lookY, pose.eyes.lookY, k),
    browRaise: lerp(current.browRaise, pose.brows.raise, k),
    browTilt: lerp(current.browTilt, pose.brows.tilt, k),
    mouthOpen: lerp(current.mouthOpen, pose.mouth.open, k),
    cheekFlush: lerp(current.cheekFlush, pose.cheeks.flush, k),
    mouthShape: pose.mouth.shape,
  };
  rig.eyeL.scale.set(next.eyeX, next.eyeY, 1);
  rig.eyeR.scale.set(next.eyeX, next.eyeY, 1);
  rig.pupilL.position.x = next.lookX * 0.05;
  rig.pupilR.position.x = next.lookX * 0.05;
  rig.pupilL.position.y = next.lookY * 0.05;
  rig.pupilR.position.y = next.lookY * 0.05;
  rig.browL.position.y = BROW_Y + next.browRaise * 0.06;
  rig.browR.position.y = BROW_Y + next.browRaise * 0.06;
  rig.browL.rotation.z = 0.35 + next.browTilt * 0.3;
  rig.browR.rotation.z = 0.35 - next.browTilt * 0.3;
  const openScale = pose.mouth.shape === 'open' ? next.mouthOpen * speakingFlap : next.mouthOpen;
  rig.mouthSmile.visible = next.mouthShape === 'smile';
  rig.mouthOpen.visible = next.mouthShape === 'open';
  rig.mouthO.visible = next.mouthShape === 'o';
  rig.mouthSmile.scale.setScalar(0.7 + next.mouthOpen * 0.6);
  rig.mouthOpen.scale.setScalar(Math.max(0.15, openScale));
  rig.mouthO.scale.setScalar(0.5 + next.mouthOpen * 0.5);
  const cheekOpacity = 0.35 + 0.65 * next.cheekFlush;
  rig.cheekMatL.opacity = cheekOpacity;
  rig.cheekMatR.opacity = cheekOpacity;
  return next;
}

export default function BoltScene({ expression = 'idle', moveRef, jumpRef, onReady, fallback = null }) {
  const mountRef = useRef(null);
  const expressionRef = useRef(expression);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    expressionRef.current = expression;
  }, [expression]);

  useEffect(() => {
    let cancelled = false;
    let renderer = null;
    let raf = 0;
    let contextGuard = null;
    let resizeObserver = null;
    let domEl = null;
    let domHandlers = null;
    let windowHandlers = null;
    const disposables = [];

    (async () => {
      try {
        const THREE = await import('three');
        if (cancelled || !mountRef.current) return;
        const mount = mountRef.current;
        const w = mount.clientWidth || 360;
        const h = mount.clientHeight || 640;

        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(w, h);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        mount.appendChild(renderer.domElement);
        contextGuard = guardCanvasContext(renderer.domElement, { label: 'BOLT' });

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(BOLT_PALETTE.spaceDeep);
        const camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 200);

        // Warm key + cool fill + rim, as in the reference image.
        scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x2a2a44, 0.7));
        const key = new THREE.DirectionalLight(0xfff2dd, 1.8);
        key.position.set(4, 6, 5);
        scene.add(key);
        const fill = new THREE.DirectionalLight(0x9db8ff, 0.7);
        fill.position.set(-5, 2, 3);
        scene.add(fill);
        const rimLight = new THREE.PointLight(0x7fd4ff, 8, 12, 1.6);
        rimLight.position.set(0, 1.5, -6);
        scene.add(rimLight);

        // The galaxy + the stars.
        scene.add(makeStars(THREE, disposables));
        scene.add(makeSpiral(THREE, disposables));
        for (const sprite of makeNebulaSprites(THREE, disposables)) scene.add(sprite);
        // A soft electric halo behind Bolt.
        const haloTex = radialTexture(THREE, [
          [0, 'rgba(127,212,255,0.4)'],
          [1, 'rgba(127,212,255,0)'],
        ]);
        const haloMat = new THREE.SpriteMaterial({
          map: haloTex, transparent: true, depthWrite: false,
          blending: THREE.AdditiveBlending, opacity: 0.6,
        });
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(BOLT_POS.x, BOLT_POS.y, BOLT_POS.z - 1);
        halo.scale.set(4.5, 4.5, 1);
        disposables.push(haloTex, haloMat);
        scene.add(halo);

        // The cloud field — a pale disc fading into space, plus puffs.
        const groundCanvas = document.createElement('canvas');
        groundCanvas.width = 512;
        groundCanvas.height = 512;
        const gg = groundCanvas.getContext('2d');
        const ggrad = gg.createRadialGradient(256, 256, 20, 256, 256, 256);
        ggrad.addColorStop(0, '#141a2e');
        ggrad.addColorStop(0.5, '#0d0f20');
        ggrad.addColorStop(1, '#0a0a18');
        gg.fillStyle = ggrad;
        gg.fillRect(0, 0, 512, 512);
        const groundTex = new THREE.CanvasTexture(groundCanvas);
        groundTex.colorSpace = THREE.SRGBColorSpace; // painted in sRGB
        const groundGeo = new THREE.CircleGeometry(30, 48);
        const groundMat = new THREE.MeshBasicMaterial({ map: groundTex });
        disposables.push(groundTex, groundGeo, groundMat);
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(BOLT_POS.x, 0, BOLT_POS.z);
        scene.add(ground);
        const groundPuffMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 });
        disposables.push(groundPuffMat);
        for (let i = 0; i < 16; i++) {
          const angle = Math.random() * Math.PI * 2;
          const r = 8 + Math.random() * 37;
          const puffGeo = new THREE.SphereGeometry(0.35 + Math.random() * 0.55, 12, 8);
          const puff = new THREE.Mesh(puffGeo, groundPuffMat);
          puff.position.set(Math.cos(angle) * r, 0.25, Math.sin(angle) * r - 3);
          puff.scale.y = 0.45;
          disposables.push(puffGeo);
          scene.add(puff);
        }

        const { group: boltGroup, rig } = buildBolt(THREE, disposables);
        scene.add(boltGroup);

        // ---- Walker state (flat cloud field; never clamped — no barriers) ----
        const walk = {
          x: 0, z: 0.2, yaw: 0, pitch: 0,
          targetYaw: 0, targetPitch: 0,
          hopY: 0, vy: 0, grounded: true,
        };
        let dragging = false;
        let dragLast = { x: 0, y: 0 };
        const onPointerDown = (e) => {
          dragging = true;
          dragLast = { x: e.clientX, y: e.clientY };
        };
        const onPointerMove = (e) => {
          if (!dragging) return;
          const dx = e.clientX - dragLast.x;
          const dy = e.clientY - dragLast.y;
          dragLast = { x: e.clientX, y: e.clientY };
          const next = dragLookStep(
            { yaw: walk.targetYaw, pitch: walk.targetPitch },
            dx, dy, renderer.domElement.clientWidth || 360,
          );
          walk.targetYaw = next.yaw;
          walk.targetPitch = next.pitch;
        };
        const onPointerUp = () => { dragging = false; };
        domEl = renderer.domElement;
        domHandlers = { pointerdown: onPointerDown };
        windowHandlers = { pointermove: onPointerMove, pointerup: onPointerUp, pointercancel: onPointerUp };
        domEl.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);

        resizeObserver = new ResizeObserver(() => {
          if (!mountRef.current) return;
          const nw = mountRef.current.clientWidth || 360;
          const nh = mountRef.current.clientHeight || 640;
          renderer.setSize(nw, nh);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
        });
        resizeObserver.observe(mount);

        let rigState = {
          eyeY: 1, eyeX: 1, lookX: 0, lookY: 0,
          browRaise: 0, browTilt: 0, mouthOpen: 0.18, cheekFlush: 0.45,
          mouthShape: 'smile',
        };
        let nextBlinkAt = performance.now() + 2600;
        let blinkUntil = 0;
        let lastT = 0;

        const tick = (t) => {
          raf = requestAnimationFrame(tick);
          if (contextGuard && contextGuard.isLost()) return;
          const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
          lastT = t;

          // Joystick walk (shared core: x strafe, y forward).
          const mv = moveRef && moveRef.current ? moveRef.current : { x: 0, y: 0 };
          const fx = -Math.sin(walk.yaw);
          const fz = -Math.cos(walk.yaw);
          const rx = Math.cos(walk.yaw);
          const rz = -Math.sin(walk.yaw);
          const mx = fx * (mv.y || 0) + rx * (mv.x || 0);
          const mz = fz * (mv.y || 0) + rz * (mv.x || 0);
          const mLen = Math.hypot(mx, mz);
          if (mLen > 0.001) {
            const s = Math.min(1, mLen) * WALK_SPEED * dt;
            walk.x += (mx / mLen) * s;
            walk.z += (mz / mLen) * s;
          }
          // Jump — a small honest hop (3.0 m/s take-off, 9.81 gravity).
          if (jumpRef && jumpRef.current) {
            jumpRef.current = false;
            if (walk.grounded) {
              walk.vy = JUMP_VELOCITY;
              walk.grounded = false;
            }
          }
          if (!walk.grounded) {
            walk.vy -= GRAVITY * dt;
            walk.hopY += walk.vy * dt;
            if (walk.hopY <= 0) {
              walk.hopY = 0;
              walk.vy = 0;
              walk.grounded = true;
            }
          }

          // Eased drag-look (the shared 20/s ease).
          const damped = dampDragLook(
            { yaw: walk.yaw, pitch: walk.pitch },
            { yaw: walk.targetYaw, pitch: walk.targetPitch },
            dt,
          );
          walk.yaw = damped.yaw;
          walk.pitch = damped.pitch;
          camera.position.set(walk.x, EYE_HEIGHT + walk.hopY, walk.z);
          camera.rotation.order = 'YXZ';
          camera.rotation.y = walk.yaw;
          camera.rotation.x = walk.pitch;
          camera.rotation.z = 0;

          // Bolt idles: a gentle bob, and the face tracks the camera.
          const bobY = BOLT_POS.y + Math.sin(t / 1400) * 0.05;
          boltGroup.position.y = bobY;
          const toCamX = walk.x - BOLT_POS.x;
          const toCamZ = walk.z - BOLT_POS.z;
          const faceYaw = Math.max(-0.6, Math.min(0.6, Math.atan2(toCamX, toCamZ)));
          const kYaw = 1 - Math.exp(-6 * dt);
          boltGroup.rotation.y += (faceYaw - boltGroup.rotation.y) * kYaw;
          rig.rimMat.uniforms.uTime.value = t / 1000;

          // Blink: a quick squint every few seconds.
          if (t > nextBlinkAt) {
            blinkUntil = t + 120;
            nextBlinkAt = t + 2400 + Math.random() * 2600;
          }
          const blinking = t < blinkUntil;
          const pose = expressionPose(expressionRef.current);
          const kPose = 1 - Math.exp(-10 * dt);
          rigState = applyPoseToRig(rig, pose, rigState, kPose,
            expressionRef.current === 'speaking' ? 0.55 + 0.45 * Math.abs(Math.sin(t / 90)) : 1);
          if (blinking) {
            rig.eyeL.scale.y *= 0.12;
            rig.eyeR.scale.y *= 0.12;
          }

          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(tick);
        if (!cancelled) {
          setStatus('ready');
          if (onReady) onReady();
        }
      } catch (e) {
        if (!cancelled) {
          console.error('Bolt scene failed to load', e);
          setStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (resizeObserver) resizeObserver.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (domEl && domHandlers) domEl.removeEventListener('pointerdown', domHandlers.pointerdown);
      if (windowHandlers) {
        window.removeEventListener('pointermove', windowHandlers.pointermove);
        window.removeEventListener('pointerup', windowHandlers.pointerup);
        window.removeEventListener('pointercancel', windowHandlers.pointercancel);
      }
      if (contextGuard) contextGuard.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      }
      for (const d of disposables) {
        try {
          if (d && typeof d.dispose === 'function') d.dispose();
        } catch { /* teardown is best-effort */ }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status === 'error') return fallback;
  return (
    <div ref={mountRef} style={{ position: 'absolute', inset: 0, touchAction: 'none' }}>
      {status === 'loading' && (
        <p style={{
          position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
          color: '#cfe8ff', fontSize: 13, margin: 0,
        }}>
          Waking Bolt…
        </p>
      )}
    </div>
  );
}
