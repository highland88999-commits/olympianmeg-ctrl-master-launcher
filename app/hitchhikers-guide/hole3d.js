// hole3d.js — the Hitchhiker's Guide singularity in true 3D (CGI pass).
//
// The 2D orbital plane (singularity.js, untouched) is laid onto a tilted
// group so bodies visibly swing around the hole with real depth. The black
// hole is now a real CGI object: a light-swallowing event-horizon sphere,
// a fresnel lensing-glow shell (gravitational lensing shader), a photon
// ring, a glowing textured accretion disk that slowly turns, and a soft
// volumetric glow sprite. Launched bodies are lit rock-textured spheres
// (house planet-cgi maps, tinted per tier); impact flashes are emissive
// rings; the starfield is three textured additive point layers with
// varied sizes and colours. Real lights throughout: ambient + key
// directional + a cyan point light at the hole itself.
//
// createHoleScene(canvas, { reducedMotion }) ->
//   { sync(world, slabImage, interceptor), render(dt), resize(w,h), dispose() }
//
// Interceptor evolution (Merlin, Dec 25 2026): the Dart Interceptor
// — green #00ff88, fastest thing in the sky — flies the field as a
// real 3D hull with engine glow and a light trail, and the star
// field streaks radially past the camera like Merlin's footage,
// hardest while the Dart is at full dive. Data Slabs render as
// slabs, not spheres.

import * as THREE from 'three';
import { TIERS } from './singularity.js';
import { INTERCEPTOR_GREEN, warpIntensity } from './interceptor.js';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { materialForPlanet } from '../../lib/planet-cgi/textures.js';

export const WORLD_SCALE = 0.022; // world px -> scene units
export const PLANE_TILT = -Math.PI / 3; // orbital plane tilt about the X axis
export const ACCRETION_COUNT = 56;
export const FLASH_TTL = 0.6; // matches singularity.js flash aging
export const WARP_STREAK_COUNT = 240; // radial speed lines
export const TRAIL_POINTS = 42; // interceptor light-trail length

// World (px) -> scene position inside the tilted orbital group.
export function bodyScenePos(x, y, w, h) {
  return [(x - w / 2) * WORLD_SCALE, 0, (y - h / 2) * WORLD_SCALE];
}

// Deterministic PRNG so the painted textures are identical every load.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Soft round dot: star points and the glow sprite share this shape.
function makeDotTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Wide soft halo for the volumetric glow sprite at the hole.
function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.25, 'rgba(160,220,255,0.45)');
  g.addColorStop(0.6, 'rgba(60,140,255,0.15)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Accretion disk map, painted in polar terms on a square canvas: the
// RingGeometry's planar UVs sample it as concentric heat bands, white-hot
// at the inner edge cooling through gold and orange to deep red, with
// turbulent streaks and hot speckles so the disk reads as churning gas
// rather than a flat gradient.
function makeAccretionTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, S / 2);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.18, '#fff3c4');
  g.addColorStop(0.32, '#ffb347');
  g.addColorStop(0.5, '#ff6a00');
  g.addColorStop(0.68, '#b31b00');
  g.addColorStop(0.85, 'rgba(60,0,20,0.9)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const rnd = mulberry32(0x42);
  // turbulent flow streaks: short arcs at staggered radii
  for (let i = 0; i < 260; i++) {
    const r = 40 + rnd() * 205;
    const a0 = rnd() * Math.PI * 2;
    const a1 = a0 + 0.25 + rnd() * 0.9;
    const hot = rnd() > 0.5;
    ctx.strokeStyle = hot
      ? `rgba(255,${200 + Math.floor(rnd() * 55)},150,${0.05 + rnd() * 0.09})`
      : `rgba(20,0,0,${0.05 + rnd() * 0.08})`;
    ctx.lineWidth = 1 + rnd() * 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.stroke();
  }
  // hot speckles
  for (let i = 0; i < 700; i++) {
    const r = 30 + rnd() * 215;
    const a = rnd() * Math.PI * 2;
    ctx.fillStyle = `rgba(255,${180 + Math.floor(rnd() * 75)},120,${0.08 + rnd() * 0.14})`;
    ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Gravitational-lensing halo: a fresnel shell seen from behind, so the
// glow hugs the black sphere's silhouette and bends brightest at the
// limb — the light-bending look, as a cheap shader, no postprocessing.
const LENSING_VERT = `
varying vec3 vNormal;
varying vec3 vViewPosition;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vViewPosition = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}`;
const LENSING_FRAG = `
varying vec3 vNormal;
varying vec3 vViewPosition;
void main() {
  float intensity = pow(0.72 - dot(vNormal, normalize(vViewPosition)), 2.0);
  gl_FragColor = vec4(0.55, 0.85, 1.0, 1.0) * intensity;
}`;

export function createHoleScene(canvas, opts = {}) {
  const reducedMotion = !!opts.reducedMotion;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Context-loss guard (fleet rollout 2026-10-15): transient losses heal
  // in place; a loss that stays gone surfaces the FEED LOST fallback,
  // and render() below freezes while the context is lost.
  const contextGuard = guardCanvasContext(canvas, { label: "HITCHHIKER'S GUIDE" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010103);

  // --- real lights: the scene is lit now, nothing is flat-unlit ---
  scene.add(new THREE.AmbientLight(0x8899bb, 0.55));
  const keyLight = new THREE.DirectionalLight(0xfff2dd, 1.4);
  keyLight.position.set(18, 24, 12);
  scene.add(keyLight);
  // the hole itself lights the neighbourhood: cyan accretion glow
  const holeLight = new THREE.PointLight(0x66e0ff, 90, 0, 2);
  holeLight.position.set(0, 0, 0);
  scene.add(holeLight);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
  const CAM_R = 27;
  const CAM_Y = 17;
  let camAngle = 0.7;
  function placeCamera() {
    camera.position.set(Math.sin(camAngle) * CAM_R, CAM_Y, Math.cos(camAngle) * CAM_R);
    camera.lookAt(0, 0, 0);
  }
  placeCamera();

  // Scene-painted textures (one set per scene; disposed in dispose()).
  const dotTexture = makeDotTexture();
  const glowTexture = makeGlowTexture();
  const accretionTexture = makeAccretionTexture();

  // The orbital plane: 2D world coords land in this group's XZ plane.
  const group = new THREE.Group();
  group.rotation.x = PLANE_TILT;
  scene.add(group);

  // --- 3D starfield shell: three textured additive layers, varied sizes
  // and colours (blue-white, warm gold, dim red) instead of one flat
  // PointsMaterial tint ---
  {
    const layers = [
      { n: 320, size: 1.4, opacity: 0.85 },
      { n: 160, size: 2.4, opacity: 0.9 },
      { n: 70, size: 3.8, opacity: 0.95 },
    ];
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xcfefff),
      new THREE.Color(0xffe9c4),
      new THREE.Color(0xffb27a),
    ];
    for (const layer of layers) {
      const pos = new Float32Array(layer.n * 3);
      const col = new Float32Array(layer.n * 3);
      for (let i = 0; i < layer.n; i++) {
        const r = 70 + Math.random() * 120;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.7 - 8;
        pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
        const c = palette[Math.floor(Math.random() * palette.length)];
        const dim = 0.55 + Math.random() * 0.45;
        col[i * 3] = c.r * dim;
        col[i * 3 + 1] = c.g * dim;
        col[i * 3 + 2] = c.b * dim;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const stars = new THREE.Points(
        g,
        new THREE.PointsMaterial({
          size: layer.size,
          map: dotTexture,
          vertexColors: true,
          transparent: true,
          opacity: layer.opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      scene.add(stars);
    }
  }

  // --- black hole (rebuilt when world dims change) ---
  let holeKey = '';
  const holeGroup = new THREE.Group();
  group.add(holeGroup);
  function ensureHole(w, h) {
    const key = `${w}x${h}`;
    if (key === holeKey) return;
    holeKey = key;
    while (holeGroup.children.length) {
      const c = holeGroup.children.pop();
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    }
    const hr = Math.max(28, Math.min(w, h) * 0.07) * WORLD_SCALE;
    // event horizon: a lit black sphere — it swallows the lights, so it
    // stays truly black while everything around it glows
    const black = new THREE.Mesh(
      new THREE.SphereGeometry(hr, 28, 20),
      new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1, metalness: 0 })
    );
    holeGroup.add(black);
    // gravitational-lensing halo: fresnel shader shell, brightest at the limb
    const lensing = new THREE.Mesh(
      new THREE.SphereGeometry(hr * 1.45, 32, 24),
      new THREE.ShaderMaterial({
        vertexShader: LENSING_VERT,
        fragmentShader: LENSING_FRAG,
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    holeGroup.add(lensing);
    // volumetric glow: soft additive sprite so the hole blooms into the dark
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0x7fd8ff,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.setScalar(hr * 11);
    holeGroup.add(glow);
    holeGroup.userData.glow = glow;
    // photon ring: thin, fiercely emissive torus at the horizon's edge
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(hr * 1.03, hr * 0.045, 10, 72),
      new THREE.MeshStandardMaterial({
        color: 0xfff6d8,
        emissive: 0xffe9a8,
        emissiveIntensity: 3,
        roughness: 0.4,
      })
    );
    rim.rotation.x = Math.PI / 2;
    holeGroup.add(rim);
    // two soft translucent dust bands around the rim, emissive now
    const bands = [
      [1.55, 0.07, 0x00ffff, 0.32],
      [2.15, 0.05, 0x0088aa, 0.18],
    ];
    for (const [rf, tube, color, op] of bands) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(hr * rf, hr * tube, 8, 72),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 1.2,
          transparent: true,
          opacity: op,
          roughness: 0.6,
        })
      );
      band.rotation.x = Math.PI / 2;
      holeGroup.add(band);
    }
    // accretion disk: real textured ring — hot churning gas, emissive so
    // it glows under its own light; spins slowly in render()
    const disk = new THREE.Mesh(
      new THREE.RingGeometry(hr * 1.25, hr * 3.2, 128, 1),
      new THREE.MeshStandardMaterial({
        map: accretionTexture,
        emissiveMap: accretionTexture,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 1.6,
        side: THREE.DoubleSide,
        transparent: true,
        roughness: 0.6,
      })
    );
    disk.rotation.x = -Math.PI / 2;
    holeGroup.add(disk);
    holeGroup.userData.disk = disk;
    // accretion flow: glowing ember particles orbiting at staggered radii
    const flow = new THREE.InstancedMesh(
      new THREE.SphereGeometry(hr * 0.09, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0xffd9a0,
        emissive: 0xff9a3c,
        emissiveIntensity: 2.4,
        roughness: 0.5,
      }),
      ACCRETION_COUNT
    );
    flow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flow.userData.parts = [];
    for (let i = 0; i < ACCRETION_COUNT; i++) {
      flow.userData.parts.push({
        r: hr * (1.35 + Math.random() * 0.9),
        a: Math.random() * Math.PI * 2,
        // inner particles orbit faster (Kepler-ish)
        w: (1.4 + Math.random() * 0.8) / (1 + (i % 5) * 0.22),
      });
    }
    holeGroup.add(flow);
    holeGroup.userData.flow = flow;
  }

  // --- warp streaks: radial speed lines streaming past the camera,
  // the look of Merlin's footage. Each streak is a short line segment
  // on a shell around the hole, stretched along its radial direction;
  // render() rushes them outward and recycles them, faster and
  // brighter as warpIntensity rises with the Interceptor's speed. ---
  const streakGeo = new THREE.BufferGeometry();
  const streakPos = new Float32Array(WARP_STREAK_COUNT * 6);
  const streakCol = new Float32Array(WARP_STREAK_COUNT * 6);
  const streaks = [];
  {
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(INTERCEPTOR_GREEN),
      new THREE.Color(0x66e0ff),
      new THREE.Color(0xff4dff),
    ];
    for (let i = 0; i < WARP_STREAK_COUNT; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const dir = new THREE.Vector3(
        Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.55, Math.sin(ph) * Math.sin(th)
      ).normalize();
      streaks.push({ dir, r: 6 + Math.random() * 46, speed: 14 + Math.random() * 26 });
      const c = palette[i % palette.length];
      streakCol.set([c.r, c.g, c.b, c.r * 0.15, c.g * 0.15, c.b * 0.15], i * 6);
    }
  }
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  streakGeo.setAttribute('color', new THREE.BufferAttribute(streakCol, 3));
  const streakLines = new THREE.LineSegments(
    streakGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  scene.add(streakLines);

  // --- the Dart Interceptor hull: sleek dart fuselage, swept wings,
  // glass canopy, interceptor-green trim and engine glow, every
  // surface lit (standard materials, emissive trim — no flat unlit).
  const dart = new THREE.Group();
  {
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0xdfe8f2, roughness: 0.32, metalness: 0.72,
      emissive: new THREE.Color(INTERCEPTOR_GREEN), emissiveIntensity: 0.14,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(INTERCEPTOR_GREEN),
      emissive: new THREE.Color(INTERCEPTOR_GREEN), emissiveIntensity: 2.2,
      roughness: 0.4,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0a2a33, roughness: 0.12, metalness: 0.4,
      emissive: 0x00ffcc, emissiveIntensity: 0.35,
    });
    // fuselage: long tapered dart, nose +X (heading axis)
    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.5, 14), hullMat);
    fuselage.rotation.z = -Math.PI / 2;
    dart.add(fuselage);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.3), hullMat);
    spine.position.x = -0.55;
    dart.add(spine);
    // canopy
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
    canopy.position.set(0.28, 0.14, 0);
    canopy.scale.set(1.5, 0.8, 0.9);
    dart.add(canopy);
    // swept wings with green tips
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 1.25), hullMat);
      wing.position.set(-0.72, -0.04, side * 0.72);
      wing.rotation.y = side * 0.62;
      dart.add(wing);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.16), trimMat);
      tip.position.set(-1.12, -0.02, side * 1.28);
      tip.rotation.y = side * 0.62;
      dart.add(tip);
    }
    // green spine stripe + engine ring
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.1), trimMat);
    stripe.position.set(-0.1, 0.2, 0);
    dart.add(stripe);
    const engine = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 10, 24), trimMat);
    engine.position.x = -1.42;
    engine.rotation.y = Math.PI / 2;
    dart.add(engine);
    const engineGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color: new THREE.Color(INTERCEPTOR_GREEN),
      transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    engineGlow.position.x = -1.62;
    engineGlow.scale.setScalar(1.5);
    dart.add(engineGlow);
    dart.userData.engineGlow = engineGlow;
  }
  dart.visible = false;
  group.add(dart);

  // light trail behind the Dart: fading green ribbon of past positions
  const trailGeo = new THREE.BufferGeometry();
  const trailPos = new Float32Array(TRAIL_POINTS * 3);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trail = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({
      color: new THREE.Color(INTERCEPTOR_GREEN), transparent: true, opacity: 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  trail.visible = false;
  group.add(trail);
  const trailHistory = [];

  // --- launched bodies: pooled spheres, lit rock-textured materials ---
  // House planet-cgi maps, tinted per tier colour: debris reads as lit
  // rock instead of flat coloured balls. Shared materials (userData.shared)
  // are never disposed here — the planet-cgi cache owns them.
  const bodyGeo = new THREE.SphereGeometry(1, 14, 10);
  // Data Slabs are slabs: a wide thin box wearing the injected image
  // on every face, like the giant slabs in Merlin's footage.
  const slabGeo = new THREE.BoxGeometry(1.7, 0.22, 1.15);
  const matCache = new Map();
  let slabTexture = null;
  function bodyMaterial(color, useSlab) {
    const key = `${color}|${useSlab ? 'slab' : 'flat'}`;
    if (!matCache.has(key)) {
      if (useSlab && slabTexture) {
        matCache.set(key, new THREE.MeshStandardMaterial({
          map: slabTexture,
          roughness: 0.65,
          metalness: 0.1,
        }));
      } else {
        matCache.set(key, materialForPlanet('rock', 'hitchhikers-debris', color));
      }
    }
    return matCache.get(key);
  }
  const bodyPool = [];
  // Photocopier GLB copies: miniature clones of the uploaded model,
  // pooled by body index. Shared geometry/materials belong to the
  // template — clones are removed, never disposed here.
  const glbPool = [];
  let glbTemplate = null;
  function glbClone(i) {
    if (!glbPool[i] && glbTemplate) {
      const c = glbTemplate.clone(true);
      c.visible = false;
      group.add(c);
      glbPool[i] = c;
    }
    return glbPool[i] || null;
  }
  function bodyMesh(i) {
    if (!bodyPool[i]) {
      const m = new THREE.Mesh(bodyGeo, bodyMaterial('#ffffff', false));
      m.visible = false;
      group.add(m);
      bodyPool[i] = m;
    }
    return bodyPool[i];
  }

  // --- impact flashes: pooled expanding rings, own emissive materials ---
  // (separate cache from bodies: sync animates flash opacity, which must
  // never leak onto a shared body material)
  const flashGeo = new THREE.TorusGeometry(1, 0.045, 8, 40);
  const flashMatCache = new Map();
  function flashMaterial(color) {
    if (!flashMatCache.has(color)) {
      flashMatCache.set(color, new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        emissive: new THREE.Color(color),
        emissiveIntensity: 2.5,
        transparent: true,
        roughness: 0.5,
      }));
    }
    return flashMatCache.get(color);
  }
  const flashPool = [];
  function flashMesh(i) {
    if (!flashPool[i]) {
      const m = new THREE.Mesh(flashGeo, flashMaterial('#ffffff'));
      m.rotation.x = Math.PI / 2;
      m.visible = false;
      group.add(m);
      flashPool[i] = m;
    }
    return flashPool[i];
  }

  const slabTierIndex = TIERS.length - 1;

  function sync(world, slabImage, interceptor, modelTemplate) {
    ensureHole(world.width, world.height);
    if (modelTemplate !== glbTemplate) {
      glbTemplate = modelTemplate || null;
      for (const c of glbPool) if (c) group.remove(c);
      glbPool.length = 0;
    }
    if (slabImage && slabImage !== sync._slabImg) {
      sync._slabImg = slabImage;
      if (slabTexture) slabTexture.dispose();
      // uploaded videos play on the slab; images sit still on it
      slabTexture = slabImage.tagName === 'VIDEO'
        ? new THREE.VideoTexture(slabImage)
        : new THREE.CanvasTexture(slabImage);
      slabTexture.colorSpace = THREE.SRGBColorSpace;
      // drop cached slab materials so they pick up the new texture
      for (const k of [...matCache.keys()]) {
        if (k.endsWith('|slab')) {
          matCache.get(k).dispose();
          matCache.delete(k);
        }
      }
    }

    for (let i = 0; i < world.bodies.length; i++) {
      const b = world.bodies[i];
      const m = bodyMesh(i);
      const isSlab = b.tierIndex === slabTierIndex;
      const useSlab = isSlab && !!slabTexture;
      const want = bodyMaterial(b.color, useSlab);
      if (m.material !== want) m.material = want;
      const wantGeo = isSlab ? slabGeo : bodyGeo;
      if (m.geometry !== wantGeo) m.geometry = wantGeo;
      const [px, , pz] = bodyScenePos(b.x, b.y, world.width, world.height);
      m.position.set(px, 0, pz);
      m.scale.setScalar(Math.max(0.06, b.radius * WORLD_SCALE));
      // photocopier mirror copies render flipped, like the variant
      // they are; faithful/spectrum/swarm copies keep true facing
      if (b.copyMirror) m.scale.x *= -1;
      // bodies tumble on their spin; slabs cartwheel slowly
      m.rotation.set(b.angle * 0.6, b.angle, b.angle * 0.35);
      // GLB original: slab bodies print as miniature models instead
      const clone = isSlab && glbTemplate ? glbClone(i) : null;
      if (clone) {
        clone.position.copy(m.position);
        clone.scale.copy(m.scale);
        clone.rotation.copy(m.rotation);
        clone.visible = true;
        m.visible = false;
      } else {
        if (glbPool[i]) glbPool[i].visible = false;
        m.visible = true;
      }
    }
    for (let i = world.bodies.length; i < bodyPool.length; i++) bodyPool[i].visible = false;
    for (let i = world.bodies.length; i < glbPool.length; i++) if (glbPool[i]) glbPool[i].visible = false;

    for (let i = 0; i < world.flashes.length; i++) {
      const f = world.flashes[i];
      const m = flashMesh(i);
      const want = flashMaterial(f.color);
      if (m.material !== want) m.material = want;
      // under reduced motion the world never ages flashes; show them popped
      const t = reducedMotion ? 0.85 : Math.min(1, f.age / FLASH_TTL);
      const [px, , pz] = bodyScenePos(f.x, f.y, world.width, world.height);
      m.position.set(px, 0, pz);
      m.scale.setScalar(Math.max(0.06, (6 + t * 46) * WORLD_SCALE));
      m.material.opacity = Math.max(0, 1 - t);
      m.visible = true;
    }
    for (let i = world.flashes.length; i < flashPool.length; i++) flashPool[i].visible = false;

    // the Dart itself: position in the orbital plane, nose on heading,
    // banked into its turn, engine glow breathing with speed
    const ship = interceptor;
    dart.visible = !!(ship && ship.active);
    trail.visible = dart.visible;
    if (dart.visible) {
      const [px, , pz] = bodyScenePos(ship.x, ship.y, world.width, world.height);
      dart.position.set(px, 0.55, pz);
      dart.rotation.set(0, -ship.heading, 0.28);
      const glow = dart.userData.engineGlow;
      if (glow) glow.scale.setScalar(1.1 + warpIntensity(ship) * 1.3);
      trailHistory.unshift([px, 0.55, pz]);
      if (trailHistory.length > TRAIL_POINTS) trailHistory.pop();
      for (let i = 0; i < TRAIL_POINTS; i++) {
        const h = trailHistory[Math.min(i, trailHistory.length - 1)] || [px, 0.55, pz];
        trailPos.set(h, i * 3);
      }
      trailGeo.attributes.position.needsUpdate = true;
    } else if (trailHistory.length) {
      trailHistory.length = 0;
    }
    sync._ship = ship || null;
    // Reverse gravity reads on the hole itself: violet light and
    // glow while it pushes out, cyan while it pulls in.
    const reversed = world.gravitySign < 0;
    sync._gravitySign = reversed ? -1 : 1;
    holeLight.color.set(reversed ? 0xb388ff : 0x66e0ff);
    const glow = holeGroup.userData.glow;
    if (glow) glow.material.color.set(reversed ? 0xb388ff : 0x7fd8ff);
    const disk = holeGroup.userData.disk;
    if (disk) disk.material.emissive.set(reversed ? 0xc9a8ff : 0xffffff);
  }

  const _m4 = new THREE.Matrix4();
  let elapsed = 0;

  function render(dt) {
    if (contextGuard.isLost()) return; // frozen while the context is gone
    elapsed += dt;
    const gravitySign = sync._gravitySign || 1;
    const flow = holeGroup.userData.flow;
    if (flow && !reducedMotion) {
      for (let i = 0; i < ACCRETION_COUNT; i++) {
        const p = flow.userData.parts[i];
        // accretion flow orbits backwards while gravity is reversed
        p.a += gravitySign * p.w * dt;
        _m4.makeTranslation(Math.cos(p.a) * p.r, 0, Math.sin(p.a) * p.r);
        flow.setMatrixAt(i, _m4);
      }
      flow.instanceMatrix.needsUpdate = true;
    }
    // the disk itself turns, slowly, in its own plane
    const disk = holeGroup.userData.disk;
    if (disk && !reducedMotion) disk.rotation.z += gravitySign * dt * 0.12;
    // the glow breathes gently with the disk
    const glow = holeGroup.userData.glow;
    if (glow && !reducedMotion) glow.material.opacity = 0.45 + Math.sin(elapsed * 1.4) * 0.1;
    if (!reducedMotion) {
      camAngle += dt * 0.05; // slow cinematic drift
      placeCamera();
      // warp streaks rush outward; the Interceptor at full dive
      // stretches and brightens the whole field
      const warp = warpIntensity(sync._ship);
      streakLines.material.opacity = 0.3 + warp * 0.55;
      for (let i = 0; i < WARP_STREAK_COUNT; i++) {
        const s = streaks[i];
        // streaks rush outward normally, stream back inward while
        // gravity is reversed — the whole field runs backwards
        s.r += gravitySign * s.speed * (0.35 + warp * 1.9) * dt;
        if (s.r > 58) s.r = 5 + Math.random() * 6;
        if (s.r < 5) s.r = 52 + Math.random() * 6;
        const len = 0.7 + warp * 2.6;
        const a = s.dir.clone().multiplyScalar(s.r);
        const b = s.dir.clone().multiplyScalar(s.r + len);
        streakPos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
      }
      streakGeo.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  function resize(w, h) {
    const cw = Math.max(1, Math.floor(w));
    const ch = Math.max(1, Math.floor(h));
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    camera.updateProjectionMatrix();
  }

  function dispose() {
    contextGuard.dispose();
    scene.traverse((obj) => {
      if (obj.isMesh || obj.isPoints || obj.isSprite) {
        if (obj.geometry && obj.geometry !== bodyGeo && obj.geometry !== slabGeo
          && obj.geometry !== flashGeo) obj.geometry.dispose();
        // shared planet-cgi materials belong to their cache — never dispose
        if (obj.material && !obj.material.userData?.shared) obj.material.dispose();
      }
    });
    bodyGeo.dispose();
    slabGeo.dispose();
    flashGeo.dispose();
    for (const m of matCache.values()) {
      if (!m.userData?.shared) m.dispose();
    }
    matCache.clear();
    for (const m of flashMatCache.values()) m.dispose();
    flashMatCache.clear();
    if (slabTexture) slabTexture.dispose();
    dotTexture.dispose();
    glowTexture.dispose();
    accretionTexture.dispose();
    renderer.dispose();
  }

  return { sync, render, resize, dispose };
}
