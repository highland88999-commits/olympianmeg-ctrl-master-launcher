// World Engine — PrecisionEngine (completed).
//
// The original implementation referenced setupRenderer / setupCamera /
// setupLighting / setupControls but never defined them, so the class crashed
// on construction. This version implements all of them plus a procedural
// world builder driven by clamped AestheticEngine parameters.
//
// Lighting rule: light never drowns out texture or geometry. No bloom pass,
// no camera-facing halos — a single sun light, soft ambient, and restrained
// emissive accents only.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { guardCanvasContext } from '../scene-context-guard.js';
import { lifeSeedFromParams } from './life-seed.js';
import { buildFloraSpecimen, buildFaunaSpecimen } from './life-render.js';
// Render constants live in the 3D Engine datasheet
// (lib/world-engine/datasheets/engine.js) — the single source of truth.
import { ENGINE_RENDER } from './datasheets/engine.js';
import { moveVector, easeLookOffset, dragLook } from '../world/user-world-controls.js';
import { clampGraphics } from './graphics.js';

// Time-of-day skies: gradient stops + sun/ambient floors. Ambient never
// drops to black — nothing in a built world is fully dark (glow law).
export const TIME_SKIES = {
  dawn: { top: '#2b4a7a', mid: '#e8906a', low: '#ffd9a0', fog: 0x8a6a72, sun: 0xffc490, sunI: 1.5, amb: 0.55, stars: 0.25 },
  day: { top: '#2e6fd8', mid: '#7fc4ee', low: '#dff3ff', fog: 0xa8c8e0, sun: 0xfff2d8, sunI: 1.9, amb: 0.7, stars: 0 },
  dusk: { top: '#2a2a5e', mid: '#c65a7a', low: '#ffb37a', fog: 0x6a5570, sun: 0xff9a6a, sunI: 1.3, amb: 0.5, stars: 0.4 },
  night: { top: '#060a24', mid: '#14204a', low: '#2a3a6a', fog: 0x101a38, sun: 0xbfd4ff, sunI: 0.7, amb: 0.42, stars: 1 },
};

// Seeded RNG for deterministic world generation.
function hashStr(s) {
  let h = 2166136261;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Walk mode: pure helpers (unit-tested in tests/engine-walk.test.mjs) ---

/** Terrain displacement params for a seed/type/roughness — the same seeded
 *  offsets buildTerrain() has always used, factored out so walk mode can
 *  stand on the exact same ground the mesh shows. */
export function deriveTerrainParams(seed, type, roughness) {
  const terrainRand = mulberry32(hashStr(`terrain:${seed || 'unseeded'}`));
  return {
    ox: terrainRand() * 100,
    oz: terrainRand() * 100,
    f1: 0.06 + terrainRand() * 0.05,
    f2: 0.25 + terrainRand() * 0.15,
    peak: ENGINE_RENDER.terrain.peaks[type] ?? ENGINE_RENDER.terrain.peaks.plains,
    roughness: clampNum(roughness, 0.1, 1.0, 0.8),
  };
}

/** Ground height at (x, z) — the exact displacement buildTerrain() writes
 *  into the plane vertices. Returns 0 when no terrain params are known. */
export function computeGroundHeight(params, x, z) {
  if (!params) return 0;
  const { ox, oz, f1, f2, peak, roughness } = params;
  return (
    Math.sin((x + ox) * f1) * Math.cos((z + oz) * 0.07) * peak * roughness +
    Math.sin((x + ox) * f2 + (z + oz) * 0.2) * 1.6 * roughness
  );
}

/** Keep the walker inside the terrain: clamp each axis to ±halfBound. */
export function clampWalkPosition(x, z, halfBound) {
  const b = Math.abs(halfBound);
  return { x: Math.max(-b, Math.min(b, x)), z: Math.max(-b, Math.min(b, z)) };
}

const WALK_FORWARD_KEYS = new Set(['KeyW', 'ArrowUp']);
const WALK_BACK_KEYS = new Set(['KeyS', 'ArrowDown']);
const WALK_LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
const WALK_RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);

/** One walk step: WASD/arrows move the walker in camera-relative yaw
 *  direction. Diagonal input is normalised so it is no faster than
 *  straight ahead. Returns the new { x, z } (input state untouched). */
export function walkStep(state, keys, dt, speed) {
  let fx = 0;
  let fz = 0;
  for (const k of keys) {
    if (WALK_FORWARD_KEYS.has(k)) { fx += -Math.sin(state.yaw); fz += -Math.cos(state.yaw); }
    else if (WALK_BACK_KEYS.has(k)) { fx += Math.sin(state.yaw); fz += Math.cos(state.yaw); }
    else if (WALK_LEFT_KEYS.has(k)) { fx += -Math.cos(state.yaw); fz += Math.sin(state.yaw); }
    else if (WALK_RIGHT_KEYS.has(k)) { fx += Math.cos(state.yaw); fz += -Math.sin(state.yaw); }
  }
  const len = Math.hypot(fx, fz);
  if (len === 0 || dt <= 0) return { x: state.x, z: state.z };
  const step = (speed * dt) / len;
  return { x: state.x + fx * step, z: state.z + fz * step };
}

/** Yaw/pitch (YXZ euler) matching a camera look direction. */
export function yawPitchFromDirection(dx, dy, dz) {
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.asin(Math.max(-1, Math.min(1, dy))) };
}

/** Mode toggle: orbit <-> walk. */
export function nextWalkMode(mode) {
  return mode === 'walk' ? 'orbit' : 'walk';
}

function isTypingTarget(target) {
  if (!target || !target.tagName) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || !!target.isContentEditable;
}

export class PrecisionEngine {
  constructor(containerElement, config = null) {
    this.container = containerElement;
    this.config = config || {};

    this.scene = new THREE.Scene();
    this.camera = null;
    this.renderer = null;
    this.clock = new THREE.Clock();

    this.entities = new Map();
    this.updatables = [];

    // Walk mode state (orbit stays the default). terrainParams is filled
    // by buildTerrain() so the walker stands on the real displaced mesh.
    this.walkMode = 'orbit';
    this.walker = { x: 0, z: 0, yaw: 0, pitch: 0, lookOffset: 0 };
    this.walkJoystick = { x: 0, y: 0 };
    this.walkSpawn = null;
    this.walkSaveAt = 0;
    this.walkKeys = new Set();
    this.walkDragging = false;
    this.walkLastPointer = { x: 0, y: 0 };
    this.terrainParams = null;

    this.init();
  }

  init() {
    this.setupRenderer();
    this.setupCamera();
    this.setupLighting();
    this.setupEnvironment();
    this.setupControls();
    this.setupWalkInput();

    this.renderLoop = this.renderLoop.bind(this);
    this.handleResize = this.handleResize.bind(this);

    window.addEventListener('resize', this.handleResize, false);
    this.renderer.setAnimationLoop(this.renderLoop);

    if (this.config && this.config.programName) {
      console.log(`Booting ${this.config.programName} sequence...`);
    }
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    // Restrained tone mapping so bright accents stay localized.
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.container.appendChild(this.renderer.domElement);
    // Context-loss guard (fleet rollout 2026-10-15): transient losses heal
    // in place; a loss that stays gone surfaces the FEED LOST fallback,
    // and renderLoop() below freezes while the context is lost.
    this.contextGuard = guardCanvasContext(this.renderer.domElement, { label: 'WORLD ENGINE' });
  }

  setupCamera() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.camera = new THREE.PerspectiveCamera(ENGINE_RENDER.camera.fov, w / h, ENGINE_RENDER.camera.near, ENGINE_RENDER.camera.far);
    this.camera.position.set(...ENGINE_RENDER.camera.position);
    this.camera.lookAt(...ENGINE_RENDER.camera.lookAt);
  }

  setupLighting() {
    const sunColor = new THREE.Color(this.config.sunColor || '#ffffff');
    const ambientIntensity = clampNum(this.config.ambientLightIntensity, 0.1, 2.0, 0.5);

    // Soft ambient base — never overpowering.
    const gfx = clampGraphics(this.config);
    const sky = TIME_SKIES[gfx.timeOfDay];
    const ambient = new THREE.AmbientLight(0xffffff, Math.max(sky.amb, ambientIntensity * ENGINE_RENDER.ambientLightFactor) * gfx.lightIntensity);
    this.scene.add(ambient);
    this.entities.set('__ambient', ambient);

    // Single directional "sun". Intensity is capped; no bloom halo.
    const sun = new THREE.DirectionalLight(sunColor, sky.sunI * gfx.lightIntensity);
    sun.position.set(...ENGINE_RENDER.sunLight.position);
    this.scene.add(sun);
    this.entities.set('__sun', sun);

    // Faint hemisphere fill for depth without wash-out.
    const hemi = new THREE.HemisphereLight(0x9fc4e8, 0x3a4a3a, 0.55);
    this.scene.add(hemi);
    this.entities.set('__hemi', hemi);
  }

  setupControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = ENGINE_RENDER.controls.enableDamping;
    this.controls.dampingFactor = ENGINE_RENDER.controls.dampingFactor;
    this.controls.minDistance = ENGINE_RENDER.controls.minDistance;
    this.controls.maxDistance = ENGINE_RENDER.controls.maxDistance;
    this.controls.maxPolarAngle = Math.PI * ENGINE_RENDER.controls.maxPolarAngleFactor; // stay above the ground plane
  }

  // Walk mode input: V toggles orbit/walk (the page button dispatches the
  // same toggle as a 'world-engine:toggle-walk' event), WASD/arrows move,
  // pointer-drag looks. Keys are ignored while typing in a form field, and
  // stuck keys clear on window blur. All listeners are removed in dispose().
  setupWalkInput() {
    this.handleWalkKeyDown = (e) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === `Key${ENGINE_RENDER.walk.toggleKey}` && !e.repeat) {
        this.setWalkMode(nextWalkMode(this.walkMode));
        return;
      }
      if (this.walkMode !== 'walk') return;
      if (
        WALK_FORWARD_KEYS.has(e.code) || WALK_BACK_KEYS.has(e.code) ||
        WALK_LEFT_KEYS.has(e.code) || WALK_RIGHT_KEYS.has(e.code)
      ) {
        this.walkKeys.add(e.code);
        if (e.code.startsWith('Arrow')) e.preventDefault();
      }
    };
    this.handleWalkKeyUp = (e) => {
      this.walkKeys.delete(e.code);
    };
    this.handleWalkPointerDown = (e) => {
      if (this.walkMode !== 'walk') return;
      this.walkDragging = true;
      this.walkLastPointer = { x: e.clientX, y: e.clientY };
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch (err) {
        // Older browsers without pointer capture: drag still tracks via window.
      }
    };
    this.handleWalkPointerMove = (e) => {
      if (!this.walkDragging || this.walkMode !== 'walk') return;
      const dx = e.clientX - this.walkLastPointer.x;
      const dy = e.clientY - this.walkLastPointer.y;
      this.walkLastPointer = { x: e.clientX, y: e.clientY };
      const sens = ENGINE_RENDER.walk.lookSensitivity;
      const maxPitch = ENGINE_RENDER.walk.maxPitch;
      const look = dragLook(this.walker.lookOffset || 0, this.walker.pitch, dx, dy, sens, maxPitch);
      this.walker.lookOffset = look.offset;
      this.walker.pitch = look.pitch;
    };
    this.handleWalkPointerUp = () => {
      this.walkDragging = false;
    };
    this.handleWalkBlur = () => {
      this.walkKeys.clear();
      this.walkDragging = false;
    };
    this.handleWalkToggleEvent = () => {
      this.setWalkMode(nextWalkMode(this.walkMode));
    };
    // Universal controls (Merlin Dec 19): shared WalkJoystick feeds
    // the walker; BASE orb returns to spawn.
    this.handleWalkJoystick = (e) => {
      const d = (e && e.detail) || {};
      this.walkJoystick = { x: Number(d.x) || 0, y: Number(d.y) || 0 };
    };
    this.handleWalkBase = () => {
      if (this.walkMode !== 'walk' || !this.walkSpawn) return;
      this.walker.x = this.walkSpawn.x; this.walker.z = this.walkSpawn.z;
      this.walker.yaw = this.walkSpawn.yaw; this.walker.lookOffset = 0; this.walker.pitch = 0;
      this.applyWalkerToCamera();
    };

    window.addEventListener('keydown', this.handleWalkKeyDown);
    window.addEventListener('keyup', this.handleWalkKeyUp);
    window.addEventListener('pointermove', this.handleWalkPointerMove);
    window.addEventListener('pointerup', this.handleWalkPointerUp);
    window.addEventListener('pointercancel', this.handleWalkPointerUp);
    window.addEventListener('blur', this.handleWalkBlur);
    window.addEventListener('world-engine:toggle-walk', this.handleWalkToggleEvent);
    window.addEventListener('world-engine:joystick', this.handleWalkJoystick);
    window.addEventListener('world-engine:base', this.handleWalkBase);
    this.renderer.domElement.addEventListener('pointerdown', this.handleWalkPointerDown);
  }

  /** Switch between orbit (default) and first-person walk. Entering walk
   *  drops the camera to eye height on the ground under its current
   *  position, facing the way it was looking; OrbitControls is disabled
   *  while walking so it cannot fight the walker. Returning to orbit
   *  restores the default orbit camera. The page listens for the
   *  'world-engine:walk-mode' event to swap its button + hint. */
  setWalkMode(mode) {
    const next = mode === 'walk' ? 'walk' : 'orbit';
    if (next === this.walkMode) return;
    this.walkMode = next;
    if (next === 'walk') {
      if (this.controls) this.controls.enabled = false;
      const spawn = clampWalkPosition(
        this.camera.position.x,
        this.camera.position.z,
        ENGINE_RENDER.walk.halfBound
      );
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      const { yaw, pitch } = yawPitchFromDirection(dir.x, dir.y, dir.z);
      const maxPitch = ENGINE_RENDER.walk.maxPitch;
      this.walkSpawn = { x: spawn.x, z: spawn.z, yaw };
      let restored = null;
      try { restored = JSON.parse(window.localStorage.getItem('uwc:walker:' + (this.config.seed || 'unseeded')) || 'null'); } catch (err) { restored = null; }
      const rp = restored && Number.isFinite(restored.x) && Number.isFinite(restored.z)
        ? clampWalkPosition(restored.x, restored.z, ENGINE_RENDER.walk.halfBound) : spawn;
      this.walker = {
        x: rp.x,
        z: rp.z,
        yaw: restored && Number.isFinite(restored.yaw) ? restored.yaw : yaw,
        pitch: Math.max(-maxPitch, Math.min(maxPitch, pitch)),
        lookOffset: 0,
      };
      this.walkKeys.clear();
      this.applyWalkerToCamera();
    } else {
      this.walkKeys.clear();
      this.walkDragging = false;
      this.camera.position.set(...ENGINE_RENDER.camera.position);
      this.camera.lookAt(...ENGINE_RENDER.camera.lookAt);
      if (this.controls) {
        this.controls.target.set(...ENGINE_RENDER.camera.lookAt);
        this.controls.enabled = true;
        this.controls.update();
      }
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('world-engine:walk-mode', { detail: { mode: next } }));
    }
  }

  /** Ground height under (x, z) on the live terrain (0 before first build). */
  groundHeight(x, z) {
    return computeGroundHeight(this.terrainParams, x, z);
  }

  /** Put the camera at the walker's eye: terrain height + eye height. */
  applyWalkerToCamera() {
    this.camera.position.set(
      this.walker.x,
      this.groundHeight(this.walker.x, this.walker.z) + ENGINE_RENDER.walk.eyeHeight,
      this.walker.z
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.walker.pitch, this.walker.yaw + (this.walker.lookOffset || 0), 0);
  }

  /** One frame of walking: step, clamp inside the terrain, re-ground. */
  updateWalk(delta) {
    const dt = Math.max(0, Math.min(delta, 0.1));
    const camYaw = this.walker.yaw + (this.walker.lookOffset || 0);
    const stepped = walkStep({ ...this.walker, yaw: camYaw }, this.walkKeys, dt, ENGINE_RENDER.walk.walkSpeed);
    const joy = moveVector(camYaw, this.walkJoystick.x, this.walkJoystick.y);
    const joyStep = ENGINE_RENDER.walk.walkSpeed * dt;
    const clamped = clampWalkPosition(stepped.x + joy.x * joyStep, stepped.z + joy.z * joyStep, ENGINE_RENDER.walk.halfBound);
    this.walker.x = clamped.x;
    this.walker.z = clamped.z;
    const moving = this.walkKeys.size > 0 || Math.hypot(this.walkJoystick.x, this.walkJoystick.y) > 0.08;
    this.walker.lookOffset = easeLookOffset(this.walker.lookOffset || 0, dt, moving);
    const now = Date.now();
    if (moving && now - this.walkSaveAt > 1000) {
      this.walkSaveAt = now;
      try { window.localStorage.setItem('uwc:walker:' + (this.config.seed || 'unseeded'), JSON.stringify({ x: this.walker.x, z: this.walker.z, yaw: this.walker.yaw })); } catch (err) {}
    }
    this.applyWalkerToCamera();
  }

  // Catalog wrap -> mirrored-repeat texture (standing wrap rule).
  wrapTexture(path, repeat = 8) {
    if (!this._texLoader) this._texLoader = new THREE.TextureLoader();
    if (!this._texCache) this._texCache = new Map();
    const key = path + '@' + repeat;
    if (!this._texCache.has(key)) {
      const tex = this._texLoader.load(path);
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.repeat.set(repeat, repeat);
      tex.colorSpace = THREE.SRGBColorSpace;
      this._texCache.set(key, tex);
    }
    return this._texCache.get(key);
  }

  setupEnvironment() {
    const gfx = clampGraphics(this.config);
    const sky = TIME_SKIES[gfx.timeOfDay];
    this.scene.background = new THREE.Color(sky.mid);
    const density = clampNum(this.config.atmosphereDensity, 0, 1, 0.2);
    this.scene.fog = new THREE.FogExp2(sky.fog, 0.0015 + gfx.fogDensity * 0.008 + density * 0.004);
    this.buildSkyDome(gfx, sky);
    this.buildStars();
    this.buildTerrain();
    this.buildWeather();
  }

  // Gradient sky dome wearing the chosen sky wrap, sun disc included.
  buildSkyDome(gfx, sky) {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, sky.top); grad.addColorStop(0.55, sky.mid); grad.addColorStop(1, sky.low);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 256);
    const gradTex = new THREE.CanvasTexture(canvas);
    gradTex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(700, 32, 20),
      new THREE.MeshBasicMaterial({ map: gradTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    dome.name = '__sky';
    this.addEntity('__sky', dome);
    const wrapDome = new THREE.Mesh(
      new THREE.SphereGeometry(690, 32, 20),
      new THREE.MeshBasicMaterial({ map: this.wrapTexture(gfx.wraps.sky, 3), side: THREE.BackSide, fog: false, transparent: true, opacity: 0.35, depthWrite: false })
    );
    this.addEntity('__skywrap', wrapDome);
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(gfx.timeOfDay === 'night' ? 14 : 26, 32),
      new THREE.MeshBasicMaterial({ color: sky.sun, fog: false, transparent: true, opacity: 0.95 })
    );
    sunDisc.position.set(260, gfx.timeOfDay === 'day' ? 300 : 110, -420);
    sunDisc.lookAt(0, 0, 0);
    this.addEntity('__sundisc', sunDisc);
  }

  buildStars() {
    const count = ENGINE_RENDER.stars.count;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 400 + Math.random() * 300;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random());
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.6 + 10;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sky = TIME_SKIES[clampGraphics(this.config).timeOfDay];
    const mat = new THREE.PointsMaterial({ color: 0xbfd4ff, size: 1.2, sizeAttenuation: false, transparent: true, opacity: sky.stars * 0.9 });
    const stars = new THREE.Points(geo, mat);
    this.addEntity('__stars', stars);
  }

  terrainColorFor(type) {
    switch (type) {
      case 'mountains': return 0x5a6b7a;
      case 'desert': return 0xc2a35c;
      case 'ocean': return 0x0d3b66;
      case 'alien': return 0x3d2b5c;
      default: return 0x2e4a3a; // plains
    }
  }

  buildTerrain() {
    const roughness = clampNum(this.config.terrainRoughness, 0.1, 1.0, 0.8);
    const type = this.config.terrainType || 'plains';
    // Seeded terrain: the world's seed drives the noise offsets, so every
    // seed grows a UNIQUE planet (previously hardcoded offsets meant every
    // "mountains/0.8" world was literally the same shape). The params are
    // kept on the instance so walk mode stands on this exact ground.
    const seed = this.config.seed || 'unseeded';
    const gfx = clampGraphics(this.config);
    this.terrainParams = deriveTerrainParams(seed, type, roughness);
    this.terrainParams.peak *= 0.35 + gfx.mountainHeight * 1.3;

    const geo = new THREE.PlaneGeometry(ENGINE_RENDER.terrain.size, ENGINE_RENDER.terrain.size, ENGINE_RENDER.terrain.segments, ENGINE_RENDER.terrain.segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, computeGroundHeight(this.terrainParams, x, z));
    }
    geo.computeVertexNormals();

    // Vertex-colour blend by height (shore -> ground -> high -> snow/
    // accent) UNDER the chosen terrain wrap: textured, never flat green.
    const palettes = {
      plains: [0xc2b280, 0x4a8f4f, 0x6fae5a, 0xe8f2e8],
      mountains: [0x8a94a0, 0x5a6b7a, 0x9aa8b8, 0xffffff],
      desert: [0xe0c090, 0xd9a05b, 0xc98a4a, 0xf5e0b8],
      ocean: [0xe8d8a8, 0x3d8b6f, 0x5aa87a, 0xe8f2e8],
      alien: [0x4a2a7a, 0x6b21a8, 0x9a5fd0, 0x2dd4bf],
    };
    const pal = (palettes[type] || palettes.plains).map((c) => new THREE.Color(c));
    const colors = new Float32Array(pos.count * 3);
    const tmpC = new THREE.Color();
    const peakH = Math.max(1, this.terrainParams.peak);
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getY(i);
      const t = Math.max(0, Math.min(1, (h + peakH * 0.4) / (peakH * 1.4)));
      if (t < 0.35) tmpC.copy(pal[0]).lerp(pal[1], t / 0.35);
      else if (t < 0.75) tmpC.copy(pal[1]).lerp(pal[2], (t - 0.35) / 0.4);
      else tmpC.copy(pal[2]).lerp(pal[3], (t - 0.75) / 0.25);
      colors[i * 3] = tmpC.r; colors[i * 3 + 1] = tmpC.g; colors[i * 3 + 2] = tmpC.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshStandardMaterial({
      map: this.wrapTexture(gfx.wraps.terrain, gfx.quality === 'low' ? 10 : 18),
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0,
    });
    const terrain = new THREE.Mesh(geo, mat);
    this.addEntity('__terrain', terrain);

    // Water at the chosen level, wearing the water wrap. Level 0 hides
    // it; every biome can hold a lake, not just ocean worlds.
    if (gfx.waterLevel > 0.02) {
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(ENGINE_RENDER.water.radius, 48),
        new THREE.MeshStandardMaterial({
          map: this.wrapTexture(gfx.wraps.water, 6),
          color: 0x9fd4ff, roughness: 0.15, metalness: 0.35,
          transparent: true, opacity: 0.82,
        })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = -peakH * 0.55 + gfx.waterLevel * peakH * 0.9;
      water.userData.update = (dt, t) => {
        const tex = water.material.map;
        if (tex) { tex.offset.x = (t * 0.008) % 1; tex.offset.y = (t * 0.005) % 1; }
      };
      this.addEntity('__water', water, true);
    }

    this.buildScenery(gfx, seed);

    // LIFE: seeded flora + fauna from the world's life seed.
    // Replaces the old single green cone cloned via Math.random().
    const life = lifeSeedFromParams(this.config);
    const propRand = mulberry32(hashStr(`props:${seed}`));
    if (life && (life.flora.length > 0 || life.fauna.length > 0)) {
      const lifeGroup = new THREE.Group();
      // Ground height function (matches the terrain displacement above)
      const groundH = (x, z) => computeGroundHeight(this.terrainParams, x, z);

      // Flora
      for (const flora of life.flora) {
        const specimen = buildFloraSpecimen(THREE, flora);
        const count = Math.round((10 + flora.density * 30) * (0.25 + gfx.vegetationDensity));
        for (let i = 0; i < count; i++) {
          const inst = specimen.clone();
          const x = (propRand() - 0.5) * 140;
          const z = (propRand() - 0.5) * 140;
          inst.position.set(x, groundH(x, z), z);
          inst.rotation.y = propRand() * Math.PI * 2;
          inst.scale.setScalar(0.8 + propRand() * 0.9);
          lifeGroup.add(inst);
        }
      }
      // Fauna (a few representatives)
      for (const fauna of life.fauna.slice(0, 4)) {
        const specimen = buildFaunaSpecimen(THREE, fauna);
        const count = Math.min(5, fauna.count);
        for (let i = 0; i < count; i++) {
          const inst = specimen.clone(true);
          const x = (propRand() - 0.5) * 130;
          const z = (propRand() - 0.5) * 130;
          inst.position.set(x, groundH(x, z), z);
          inst.rotation.y = propRand() * Math.PI * 2;
          lifeGroup.add(inst);
        }
      }
      this.addEntity('__life', lifeGroup);
    } else {
      // Fallback: seeded props (not Math.random) for seedless worlds
      const density = clampNum(this.config.objectDensity, 0, 1, 0.5) * gfx.vegetationDensity;
      const propCount = Math.floor(60 * density);
      const propGeo = new THREE.ConeGeometry(0.7, 2.4, 7);
      const propMat = new THREE.MeshStandardMaterial({ map: this.wrapTexture(gfx.wraps.vegetation, 2), roughness: 1 });
      const props = new THREE.InstancedMesh(propGeo, propMat, Math.max(propCount, 1));
      const dummy = new THREE.Object3D();
      for (let i = 0; i < Math.max(propCount, 1); i++) {
        const px = (propRand() - 0.5) * 140; const pz = (propRand() - 0.5) * 140;
        dummy.position.set(px, computeGroundHeight(this.terrainParams, px, pz) + 1.1, pz);
        dummy.scale.setScalar(0.6 + propRand() * 1.4);
        dummy.rotation.y = propRand() * Math.PI;
        dummy.updateMatrix();
        props.setMatrixAt(i, dummy.matrix);
      }
      this.addEntity('__props', props);
    }
  }

  // Trees with trunks + layered canopies, wrapped rocks, huts and a
  // mountain ring — real shapes wearing the chosen catalog wraps.
  // Counts follow vegetation density + quality; placement is seeded.
  buildScenery(gfx, seed) {
    const rand = mulberry32(hashStr(`scenery:${seed}`));
    const group = new THREE.Group();
    group.name = '__scenery';
    const groundH = (x, z) => computeGroundHeight(this.terrainParams, x, z);
    const qMul = gfx.quality === 'low' ? 0.45 : gfx.quality === 'medium' ? 0.75 : 1;
    const vegMat = new THREE.MeshStandardMaterial({ map: this.wrapTexture(gfx.wraps.vegetation, 2), roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4028, roughness: 1 });
    const rockMat = new THREE.MeshStandardMaterial({ map: this.wrapTexture(gfx.wraps.rock, 2), roughness: 0.95, flatShading: true });
    const buildMat = new THREE.MeshStandardMaterial({ map: this.wrapTexture(gfx.wraps.building, 2), roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x7a3a2a, roughness: 0.9, flatShading: true });

    const treeCount = Math.round(90 * gfx.vegetationDensity * qMul);
    for (let i = 0; i < treeCount; i++) {
      const x = (rand() - 0.5) * 140; const z = (rand() - 0.5) * 140;
      if (Math.hypot(x, z) < 7) continue; // keep the landing clear
      const tree = new THREE.Group();
      const h = 2.6 + rand() * 2.6;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, h * 0.4, 7), trunkMat);
      trunk.position.y = h * 0.2; tree.add(trunk);
      if (rand() < 0.55) {
        for (let k = 0; k < 3; k++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15 - k * 0.3, h * 0.42, 9), vegMat);
          cone.position.y = h * (0.42 + k * 0.22); tree.add(cone);
        }
      } else {
        for (let k = 0; k < 3; k++) {
          const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 - k * 0.18, 1), vegMat);
          blob.position.set((rand() - 0.5) * 0.7, h * (0.55 + k * 0.2), (rand() - 0.5) * 0.7);
          tree.add(blob);
        }
      }
      tree.position.set(x, groundH(x, z) - 0.05, z);
      tree.rotation.y = rand() * Math.PI * 2;
      group.add(tree);
    }

    const rockCount = Math.round(46 * qMul);
    for (let i = 0; i < rockCount; i++) {
      const x = (rand() - 0.5) * 145; const z = (rand() - 0.5) * 145;
      const r = 0.5 + rand() * 1.7;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      rock.position.set(x, groundH(x, z) + r * 0.35, z);
      rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      rock.scale.y = 0.65 + rand() * 0.6;
      group.add(rock);
    }

    // A small settlement near the landing: huts wearing the building wrap.
    const hutCount = Math.round(7 * qMul) + 2;
    for (let i = 0; i < hutCount; i++) {
      const ang = (i / hutCount) * Math.PI * 2 + rand() * 0.5;
      const dist = 13 + rand() * 16;
      const x = Math.cos(ang) * dist; const z = Math.sin(ang) * dist;
      const hut = new THREE.Group();
      const w = 2.4 + rand() * 1.6; const h = 1.9 + rand() * 1.1;
      const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.85), buildMat);
      walls.position.y = h / 2; hut.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, h * 0.62, 4), roofMat);
      roof.position.y = h + h * 0.31; roof.rotation.y = Math.PI / 4; hut.add(roof);
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 0.6),
        new THREE.MeshBasicMaterial({ color: 0xffd98a })
      );
      win.position.set(0, h * 0.55, w * 0.43 + 0.01); hut.add(win);
      hut.position.set(x, groundH(x, z) - 0.05, z);
      hut.rotation.y = rand() * Math.PI * 2;
      group.add(hut);
    }

    // Mountain ring on the horizon, height from the mountain slider.
    const ringCount = 14;
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * Math.PI * 2 + rand() * 0.3;
      const dist = 105 + rand() * 45;
      const h = (14 + rand() * 22) * (0.3 + gfx.mountainHeight * 1.2);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(16 + rand() * 14, h, 7), rockMat);
      peak.position.set(Math.cos(ang) * dist, h / 2 - 3, Math.sin(ang) * dist);
      peak.rotation.y = rand() * Math.PI;
      group.add(peak);
      if (gfx.mountainHeight > 0.45) {
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry((16) * 0.34, h * 0.3, 7),
          new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.7, flatShading: true })
        );
        cap.position.copy(peak.position); cap.position.y = h - 3 - h * 0.15;
        cap.rotation.y = peak.rotation.y;
        group.add(cap);
      }
    }
    this.addEntity('__scenery', group);
  }

  buildWeather() {
    const type = this.config.weatherType || 'clear';
    if (type === 'clear') return;
    const seed = this.config.seed || 'unseeded';
    const weatherRand = mulberry32(hashStr(`weather:${seed}`));
    const intensity = clampNum(this.config.precipitationIntensity, 0, 1, 0.3);
    const count = Math.floor(ENGINE_RENDER.weather.baseParticles * Math.max(intensity, ENGINE_RENDER.weather.minIntensity));
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) {
      positions[i] = (weatherRand() - 0.5) * 120;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const color = type === 'snow' || type === 'ash' ? 0xdfe6ee : 0x7fb2ff;
    const mat = new THREE.PointsMaterial({ color, size: 0.35, transparent: true, opacity: 0.7 });
    const particles = new THREE.Points(geo, mat);
    const fallSpeed = type === 'storm' ? ENGINE_RENDER.weather.fallSpeed.storm : ENGINE_RENDER.weather.fallSpeed.other;
    particles.update = () => {
      const arr = geo.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= fallSpeed;
        if (arr[i] < -4) arr[i] = 40;
      }
      geo.attributes.position.needsUpdate = true;
    };
    this.addEntity('__weather', particles, true);
  }

  /**
   * Rebuild the world from a new (already clamped) parameter set.
   */
  applyWorldParams(params = {}) {
    this.config = { ...this.config, ...params };
    for (const id of ['__sky', '__skywrap', '__sundisc', '__stars', '__terrain', '__water', '__props', '__weather', '__life', '__scenery']) {
      if (this.entities.has(id)) this.removeEntity(id);
    }
    // Sun color / ambient follow the new params.
    const sun = this.entities.get('__sun');
    if (sun && params.sunColor) sun.color.set(params.sunColor);
    const ambient = this.entities.get('__ambient');
    if (ambient && params.ambientLightIntensity !== undefined) {
      ambient.intensity = clampNum(params.ambientLightIntensity, 0.1, 2.0, 0.5) * 0.6;
    }
    const gfx = clampGraphics(this.config);
    const sky = TIME_SKIES[gfx.timeOfDay];
    this.scene.background = new THREE.Color(sky.mid);
    const density = clampNum(this.config.atmosphereDensity, 0, 1, 0.2);
    this.scene.fog = new THREE.FogExp2(sky.fog, 0.0015 + gfx.fogDensity * 0.008 + density * 0.004);
    if (sun) sun.intensity = sky.sunI * gfx.lightIntensity;
    if (ambient) ambient.intensity = Math.max(sky.amb, ambient.intensity) * gfx.lightIntensity;
    this.buildSkyDome(gfx, sky);
    this.buildStars();
    this.buildTerrain();
    this.buildWeather();
  }

  addEntity(id, object, hasUpdateFunction = false) {
    this.scene.add(object);
    this.entities.set(id, object);
    if (hasUpdateFunction && typeof object.update === 'function') {
      this.updatables.push(object);
    }
  }

  removeEntity(id) {
    const object = this.entities.get(id);
    if (object) {
      this.scene.remove(object);
      this.entities.delete(id);
      this.updatables = this.updatables.filter((obj) => obj !== object);
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        Array.isArray(object.material)
          ? object.material.forEach((mat) => mat.dispose())
          : object.material.dispose();
      }
    }
  }

  handleResize() {
    if (!this.container || !this.camera || !this.renderer) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  renderLoop() {
    if (this.contextGuard && this.contextGuard.isLost()) return; // frozen while the context is gone
    const delta = this.clock.getDelta();
    const elapsedTime = this.clock.getElapsedTime();
    for (const object of this.updatables) {
      object.update(delta, elapsedTime);
    }
    if (this.walkMode === 'walk') {
      this.updateWalk(delta);
    } else if (this.controls) {
      this.controls.update();
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleWalkKeyDown);
    window.removeEventListener('keyup', this.handleWalkKeyUp);
    window.removeEventListener('pointermove', this.handleWalkPointerMove);
    window.removeEventListener('pointerup', this.handleWalkPointerUp);
    window.removeEventListener('pointercancel', this.handleWalkPointerUp);
    window.removeEventListener('blur', this.handleWalkBlur);
    window.removeEventListener('world-engine:toggle-walk', this.handleWalkToggleEvent);
    window.removeEventListener('world-engine:joystick', this.handleWalkJoystick);
    window.removeEventListener('world-engine:base', this.handleWalkBase);
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this.handleWalkPointerDown);
    }
    if (this.contextGuard) this.contextGuard.dispose();
    if (this.renderer) this.renderer.setAnimationLoop(null);
    for (const id of Array.from(this.entities.keys())) this.removeEntity(id);
    this.entities.clear();
    this.updatables = [];
    if (this.controls) this.controls.dispose();
    if (this.container && this.renderer && this.renderer.domElement) {
      this.container.removeChild(this.renderer.domElement);
    }
    if (this.renderer) this.renderer.dispose();
  }
}

function clampNum(val, min, max, fallback) {
  const num = typeof val === 'number' ? val : parseFloat(val);
  return Number.isFinite(num) ? Math.max(min, Math.min(max, num)) : fallback;
}
