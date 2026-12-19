// lib/solar/render.js
// USER SYSTEM SCENE — renders a user-created solar system
// (Blade Runner / spacecraft push, Merlin Dec 6, 2026; Solar
// Suite Round 1 ring bands, Round 2 wraps + placements).
//
// Reuses the Hercules pattern (app/hercules/solarSystem.js): a
// three.js solar scene factory — Sun point light + starfield +
// planets, OrbitControls, flyTo, setFreeLook, mission API. The
// suns come from the user's system (star choice sets colour +
// aura), planets sit on their shared ring bands (1–5), and since
// Round 2 planets WEAR CATALOG WRAPS instead of plain colours:
// mirrored in every edge (MirroredRepeatWrapping on S and T, the
// standing wrap rule) with animated light (slow drift, lava/fire
// emissive flicker — lib/solar/wraps.js wrapAnimationFor). A wrap
// that fails to load falls back to the archetype colour, never a
// blank sphere. Placed blueprints (buildings, landscape pieces,
// interiors, city slices) ride the planet's surface as small
// structures scaled by their placement slider. Round 7: a
// from-scratch planet may wear the owner's own graphic — served
// as a short-lived signed URL only while it is 'ready' (a
// reported graphic is hidden server-side and the wrap underneath
// shows instead; takedown is real). No telemetry, no network
// beyond the wrap images and that signed graphic, no bloom pass
// — suns glow via
// emissive + sprite halo, ambient floor so nothing is fully dark.
// PLANETS GLOW (ships/planets glow round, Dec 15, 2026): planet
// emissive is white with emissiveMap = the wrap (volcanic keeps
// its orange), ramped by camera distance on the shared glow rule
// (lib/glow-distance.js) composing multiplicatively with the
// animated flicker; suns scale by sunColorScale; every planet
// wears the fresnel glow shell (archetype tint, inside any
// atmosphere shell) + a far beacon sprite, both updated in the
// tick loop. DPR capped at 1.75.
//
// Browser-only at call time (canvas + window); importing this
// module in node is safe — nothing runs until createUserSystemScene
// is called.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { guardCanvasContext } from '../scene-context-guard.js';
import { texturePath } from '../textures/catalog.js';
import { starById } from './stars.js';
import { starTexturePath } from '../stars/textures.js';
import { RING_RADII, clampRingCount, archetypeById } from './planets.js';
import { planetWrap, wrapAnimationFor, isOfferableWrapId } from './wraps.js';
import { blueprintById } from './blueprints.js';
import {
  PORT_SURFACES, BASE_PORTAL_WRAP, BASE_PORTAL_FACE_WRAP,
  baseInteriorFor, portLayout, baseLayout, collectorState,
} from './bases.js';
import { PORT_GLOW, PORT_PLATFORM_LIGHT, PLANET_GLOW_SHELL_SCALE } from '../ships/glow.js';
import {
  distanceGlowIntensity, sunColorScale, beaconScale, beaconOpacity, BEACON_MIN_SCALE_R,
} from '../glow-distance.js';

const SUN_LIGHT_INTENSITY = 3.2;

function makeHaloTexture(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.4, `${color}55`);
  g.addColorStop(1, `${color}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shared neutral beacon gradient (Dec 15, 2026): one canvas
// texture for every solar planet beacon, tinted per planet by
// the sprite material colour. Never disposed — it outlives any
// single scene, exactly like components/PlanetBeacon.jsx.
let _beaconTexture = null;
function beaconTexture() {
  if (_beaconTexture) return _beaconTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _beaconTexture = tex;
  return tex;
}

// Fresnel glow shell (Dec 15, 2026): the hub PlanetGlowShell
// shader (HomeScene.jsx) — BackSide, additive, depthWrite off,
// brighter at the limb. renderOrder 1, inside the atmosphere
// shell (1.06R) and under the beacon sprite (renderOrder 2).
function makeGlowShell(radius, color) {
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 48),
    new THREE.ShaderMaterial({
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: { glowColor: { value: new THREE.Color(color) } },
      vertexShader: `
        varying vec3 vNormalWorld;
        void main() {
          vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormalWorld;
        void main() {
          vec3 cameraDir = normalize(cameraPosition - vNormalWorld);
          float intensity = pow(0.6 - dot(normalize(vNormalWorld), cameraDir), 2.0);
          vec3 atmosphere = glowColor * intensity;
          gl_FragColor = vec4(atmosphere, 1.0) * (intensity * 1.5);
        }
      `,
    }));
  shell.scale.setScalar(PLANET_GLOW_SHELL_SCALE);
  shell.renderOrder = 1;
  return shell;
}

/**
 * Build the three.js scene for a user-created system.
 * `system` is the object createSystem() returns (stars with type +
 * offset, planets on rings, wraps + placements since Round 2).
 * Returns the Hercules-shaped mission API:
 * { flyTo, setFreeLook, goHome, dispose }.
 */
export function createUserSystemScene(canvas, system, { reducedMotion = false, onArrive = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const contextGuard = guardCanvasContext(canvas, { label: 'USER-SYSTEM' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 12000);
  camera.position.set(0, 260, 700);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 1.1;
  controls.minDistance = 30;
  controls.maxDistance = 4200;
  controls.enablePan = false;
  controls.enabled = false;

  // Wrap textures: one load per catalog id, mirrored in every
  // edge, animated in the tick. Load failure keeps the colour.
  const loader = new THREE.TextureLoader();
  const wrapTextures = new Map();
  const animated = []; // { tex, driftX, driftY, material, flicker, baseEmissive }
  function loadWrap(wrapId, repeat = 2) {
    if (!wrapId || !isOfferableWrapId(wrapId)) return null;
    const key = `${wrapId}@${repeat}`;
    if (wrapTextures.has(key)) return wrapTextures.get(key);
    const path = texturePath(wrapId);
    if (!path) return null;
    const tex = loader.load(path, undefined, undefined, () => {
      // A missing wrap file must never blank the planet — the
      // material colour underneath stays the read.
      tex.image = null;
      tex.needsUpdate = true;
    });
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = THREE.SRGBColorSpace;
    wrapTextures.set(key, tex);
    return tex;
  }
  function animateWrap(tex, wrapId, material = null, baseEmissive = 0, planetGlow = null) {
    if (!tex) return;
    const anim = wrapAnimationFor(wrapId);
    animated.push({ tex, ...anim, material, baseEmissive, planetGlow });
  }

  // Round 7 custom graphics: the owner's own picture, fetched as
  // a short-lived signed URL (private bucket; served only while
  // 'ready'). Mirrored in every edge, light drifting like any
  // wrap. Any failure — hidden after a report, pending storage,
  // offline — leaves the catalog wrap underneath as the read,
  // never a blank or magenta planet.
  const customTextures = [];
  let sceneDisposed = false;
  function loadCustomGraphic(graphicId, material, planetGlow = null, volcanic = false) {
    fetch(`/api/solar-custom-graphics?id=${encodeURIComponent(graphicId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (sceneDisposed || !data || !data.ok || !data.url) return;
        const tex = loader.load(data.url, () => {
          if (sceneDisposed) { tex.dispose(); return; }
          material.map = tex;
          // The owner's graphic glows too (Dec 15, 2026): emissiveMap
          // follows the map swap, white so it reads true — volcanic
          // keeps its orange emissive tint.
          material.emissiveMap = tex;
          if (!volcanic) material.emissive.set('#ffffff');
          material.color.set('#ffffff');
          material.needsUpdate = true;
        }, undefined, () => { tex.image = null; tex.needsUpdate = true; });
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(2, 2);
        tex.colorSpace = THREE.SRGBColorSpace;
        customTextures.push(tex);
        animateWrap(tex, 'custom-graphic', material, material.emissiveIntensity, planetGlow);
      })
      .catch(() => { /* the wrap underneath stays the read */ });
  }

  // Starfield.
  const starGeo = new THREE.BufferGeometry();
  const starCount = 1200;
  const verts = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    verts[i * 3] = (Math.random() - 0.5) * 5000;
    verts[i * 3 + 1] = (Math.random() - 0.5) * 5000;
    verts[i * 3 + 2] = (Math.random() - 0.5) * 5000;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 2.2, color: 0xcfe8ff, transparent: true, opacity: 0.75, sizeAttenuation: true,
  }));
  scene.add(starField);
  // Ambient floor — nothing fully dark (glow rule).
  scene.add(new THREE.AmbientLight(0xbfd4ff, 0.35));

  // Suns — one per star, at its style offset, coloured by its type.
  const suns = [];
  const haloTextures = [];
  for (const star of system.stars || []) {
    const def = starById(star.type) || starById('yellow');
    const color = new THREE.Color(def.color);
    const offset = star.offset || { x: 0, y: 0, z: 0 };
    // Star surface texture by type (Merlin Dec 19): the created
    // star wears the exact wrap picked in the creation picker,
    // mirrored every edge; colour fallback until/if it fails.
    const starTexPath = starTexturePath(def.id);
    const starTex = starTexPath ? loader.load(starTexPath, undefined, undefined,
      () => { sunMesh.material.map = null; sunMesh.material.emissiveMap = null; sunMesh.material.needsUpdate = true; }) : null;
    if (starTex) {
      starTex.wrapS = THREE.MirroredRepeatWrapping;
      starTex.wrapT = THREE.MirroredRepeatWrapping;
      starTex.colorSpace = THREE.SRGBColorSpace;
    }
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius, 48, 48),
      // Emissive colour is scaled by sunColorScale(distance) in the
      // tick (Dec 15, 2026) — intensity 1 so the scale IS the value
      // (0.75 up close, 1.25 far: slightly brighter than planets).
      // With a texture, map+emissiveMap carry the surface and the
      // emissive tint goes white so the wrap reads true.
      new THREE.MeshStandardMaterial({
        color: starTex ? new THREE.Color('#ffffff') : color,
        map: starTex || undefined,
        emissive: starTex ? new THREE.Color('#ffffff') : color.clone(),
        emissiveMap: starTex || undefined,
        emissiveIntensity: 1, roughness: 1,
      })
    );
    sunMesh.position.set(offset.x, offset.y, offset.z);
    sunMesh.userData.starType = def.id;
    scene.add(sunMesh);
    const light = new THREE.PointLight(new THREE.Color(def.lightColor), SUN_LIGHT_INTENSITY, 4000, 1.6);
    light.position.copy(sunMesh.position);
    scene.add(light);
    const haloTex = makeHaloTexture(def.auraColor);
    haloTextures.push(haloTex);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, color: new THREE.Color(def.auraColor),
      transparent: true, opacity: 0.35, depthWrite: false,
    }));
    halo.scale.set(def.radius * 4.2, def.radius * 4.2, 1);
    halo.position.copy(sunMesh.position);
    scene.add(halo);
    suns.push({ def, mesh: sunMesh, offset, baseEmissive: starTex ? new THREE.Color('#ffffff') : color.clone() });
  }

  // Ring bands (Round 1): one shared band per ring the user picked
  // (1–5), planets sit on their ring. Systems born before rings
  // existed fall back to a band per planet distance.
  const ringCount = Number.isFinite(system.ringCount) ? clampRingCount(system.ringCount) : null;
  const bandRadii = ringCount
    ? RING_RADII.slice(0, ringCount)
    : [...new Set((system.planets || []).map((p) => p.distance))];
  for (const r of bandRadii) {
    const band = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.6, r + 0.6, 180),
      new THREE.MeshBasicMaterial({ color: 0x3d5a80, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
    );
    band.rotation.x = Math.PI / 2;
    scene.add(band);
  }

  // A placed blueprint as a small structure on the surface.
  // Visual size is derived (flagged): base metres mapped onto the
  // planet's radius, times the placement slider scale.
  function placementMesh(placement, planetRadius) {
    const bp = blueprintById(placement.blueprintId);
    if (!bp) return null;
    const scale = Number(placement.scale) || 1;
    const size = Math.min(0.62, Math.max(0.16, (bp.baseSizeM || 6) / 36))
      * planetRadius * scale;
    const wrapId = placement.wrapId && isOfferableWrapId(placement.wrapId)
      ? placement.wrapId
      : (bp.wrapId || null);
    const tex = loadWrap(wrapId, 1);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(bp.tint || '#cfd8e6'),
      map: tex || undefined,
      roughness: 0.85, metalness: 0.05,
      emissive: new THREE.Color('#1a2436'), emissiveIntensity: 0.35,
    });
    animateWrap(tex, wrapId, material, 0.35);
    const group = new THREE.Group();
    if (bp.kind === 'landscape') {
      const h = Math.max(0.12, Math.min(0.8, (bp.heightM || 1) / 12)) * size;
      let geo;
      if (bp.shape === 'cone') geo = new THREE.ConeGeometry(size * 0.62, h * 2.2, 24);
      else if (bp.shape === 'box') geo = new THREE.BoxGeometry(size, h * 2, size * 0.8);
      else if (bp.shape === 'ridge') geo = new THREE.BoxGeometry(size * 1.3, h * 1.6, size * 0.45);
      else geo = new THREE.CylinderGeometry(size * 0.62, size * 0.72, Math.max(h, size * 0.1), 28);
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.y = (bp.shape === 'cone' ? h * 1.1 : h * 0.8);
      group.add(mesh);
    } else {
      // Building / interior / city: walls block + roof cap.
      const tall = bp.kind === 'city' ? 1.5 : bp.kind === 'interior' ? 1.15 : 0.72;
      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(size * 0.8, size * tall, size * 0.8), material);
      walls.position.y = (size * tall) / 2;
      group.add(walls);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(size * 0.62, size * 0.42, 4),
        new THREE.MeshStandardMaterial({
          color: 0x8d6b4a, roughness: 0.9,
          emissive: new THREE.Color('#241a10'), emissiveIntensity: 0.4,
        }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = size * tall + size * 0.21;
      group.add(roof);
    }
    group.userData.placementId = placement.id;
    group.userData.blueprintId = bp.id;
    return group;
  }

  // Picked planets on their rings, wearing catalog wraps.
  const planets = [];
  for (const p of system.planets || []) {
    const volcanic = p.kind === 'volcanic' || p.terrain === 'volcanic';
    const wrap = planetWrap(p);
    const tex = loadWrap(wrap.wrapId, 2);
    const emissiveTex = wrap.emissiveWrapId ? loadWrap(wrap.emissiveWrapId, 2) : null;
    const archetype = archetypeById(p.archetypeId || p.kind || p.terrain);
    // Glow tint: the archetype colour; volcanic glows its lava
    // orange (its archetype colour is near-black rock — derived).
    const glowColor = volcanic ? '#ff5a1a' : ((archetype && archetype.color) || p.color || '#88aaff');
    // Per-planet glow state: the animated flicker writes
    // flickerMul, the tick multiplies it by the distance ramp —
    // the two compose, neither overwrites the other.
    const planetGlow = { flickerMul: 1 };
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(tex ? wrap.tint : p.color),
      map: tex || undefined,
      roughness: volcanic ? 0.95 : 0.72, metalness: 0.05,
      // Emissive white + emissiveMap = the wrap, so the graphic
      // reads true and glows like a god planet (Dec 15, 2026);
      // volcanic keeps its orange (emissive companion wrap when
      // it has one, the surface wrap otherwise). No wrap loaded:
      // emissive falls back to the planet colour, never white.
      // Intensity starts at the unified floor; the tick ramps it.
      emissive: new THREE.Color(volcanic ? '#ff5a1a' : (tex || emissiveTex ? '#ffffff' : glowColor)),
      emissiveIntensity: 0.6,
      ...((emissiveTex || tex) ? { emissiveMap: emissiveTex || tex } : {}),
    });
    animateWrap(tex, wrap.wrapId, material, material.emissiveIntensity, planetGlow);
    if (emissiveTex) animateWrap(emissiveTex, wrap.emissiveWrapId, material, 0.6, planetGlow);
    if (wrap.customGraphicId) loadCustomGraphic(wrap.customGraphicId, material, planetGlow, volcanic);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 48, 48), material);
    mesh.userData.planetId = p.id;
    mesh.userData.wrapId = wrap.wrapId;
    mesh.userData.customGraphicId = wrap.customGraphicId;
    scene.add(mesh);

    // Glow shell + far beacon (Dec 15, 2026): shell inside any
    // atmosphere shell below (1.04R vs 1.06R), beacon sprite at
    // the centre (depthTest occludes its core behind the body).
    mesh.add(makeGlowShell(p.radius, glowColor));
    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({
      map: beaconTexture(),
      color: new THREE.Color(glowColor),
      transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false, depthTest: true, fog: false,
    }));
    beacon.scale.set(p.radius * BEACON_MIN_SCALE_R, p.radius * BEACON_MIN_SCALE_R, 1);
    beacon.renderOrder = 2;
    beacon.frustumCulled = false;
    mesh.add(beacon);

    // From-scratch atmosphere: a translucent shell in the picked
    // sky colour, opacity by thickness (derived opacities).
    if (p.atmosphere && p.atmosphere.color) {
      const opacity = { thin: 0.1, medium: 0.18, thick: 0.3 }[p.atmosphere.thickness] || 0.18;
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(p.radius * 1.06, 40, 40),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(p.atmosphere.color),
          transparent: true, opacity, depthWrite: false,
        }));
      mesh.add(shell);
    }

    if (p.kind === 'ringed' || p.terrain === 'ringed') {
      const discTex = loadWrap('solar-sail-gold-panels', 6);
      const disc = new THREE.Mesh(
        new THREE.RingGeometry(p.radius * 1.4, p.radius * 2.2, 96),
        new THREE.MeshBasicMaterial({
          color: 0xd8c49a, map: discTex || undefined,
          side: THREE.DoubleSide, transparent: true, opacity: 0.55,
        }));
      disc.rotation.x = Math.PI / 2.4;
      mesh.add(disc);
      animateWrap(discTex, 'solar-sail-gold-panels');
    }

    // Placed blueprints ride the surface (golden-angle spread so
    // placements never overlap each other on the sphere).
    (p.placements || []).forEach((placement, i) => {
      const group = placementMesh(placement, p.radius);
      if (!group) return;
      const golden = Math.PI * (3 - Math.sqrt(5));
      const y = 1 - ((i + 0.5) / Math.max(1, (p.placements || []).length)) * 1.6;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i + 0.7;
      const normal = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r).normalize();
      group.position.copy(normal.clone().multiplyScalar(p.radius * 0.995));
      group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      mesh.add(group);
    });

    planets.push({ data: p, mesh, angle: p.angle || 0, material, beacon, planetGlow });
  }

  // ── Round 4 structures: per-system Venus port + star bases ──
  // The port is the hub port's shape (arm, dome, two hab
  // modules, platform, beacon) in the four dark blue metallic
  // wraps, scaled to the system, standing over the innermost
  // ring above the planet plane (lib/solar/bases.js portLayout
  // — derived anchor, flagged there). Each star's base is a
  // station beside its star: platform, dome, hab, a neon-edged
  // walk-in portal facing outward, and the helium collector
  // spire whose orb grows with what the collector holds.
  function structureMaterial(wrapId, repeat = 1) {
    const tex = loadWrap(wrapId, repeat);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(tex ? '#ffffff' : '#1e3a5f'),
      map: tex || undefined,
      emissive: new THREE.Color(PORT_GLOW.emissive),
      emissiveIntensity: PORT_GLOW.emissiveIntensity,
      ...(tex ? { emissiveMap: tex } : {}),
      roughness: 0.55, metalness: 0.7,
    });
    animateWrap(tex, wrapId, material, PORT_GLOW.emissiveIntensity);
    return material;
  }

  // Round 5: Muse-directed port surface overrides ride the
  // definition (system.port.surfaceWraps); offerable wraps only,
  // house dark-blue set otherwise.
  const portWraps = (system.port && system.port.surfaceWraps) || {};
  const portSurface = (key) => (isOfferableWrapId(portWraps[key]) ? portWraps[key] : PORT_SURFACES[key]);
  const port = portLayout(system);
  const portGroup = new THREE.Group();
  portGroup.position.set(port.anchor.x, port.anchor.y, port.anchor.z);
  portGroup.scale.setScalar(port.scale);
  portGroup.userData.structureId = 'venus-port';
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(5, 9, 70, 12), structureMaterial(portSurface('arm')));
  arm.position.y = 35;
  portGroup.add(arm);
  const portDome = new THREE.Mesh(
    new THREE.SphereGeometry(14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    structureMaterial(portSurface('dome')));
  portDome.position.y = 6;
  portGroup.add(portDome);
  for (const [hx, hz] of [[12, 6], [-12, -6]]) {
    const hab = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 16, 12), structureMaterial(portSurface('hab')));
    hab.position.set(hx, 3, hz);
    hab.rotation.z = Math.PI / 2;
    portGroup.add(hab);
  }
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(26, 26, 3, 32), structureMaterial(portSurface('platform')));
  platform.position.y = 72;
  portGroup.add(platform);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 16, 16),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffd76a'),
      emissive: new THREE.Color('#ffbe4a'), emissiveIntensity: 1.4,
    }));
  beacon.position.y = 76;
  portGroup.add(beacon);
  const portLight = new THREE.PointLight(
    new THREE.Color(PORT_PLATFORM_LIGHT.color),
    PORT_PLATFORM_LIGHT.intensity, PORT_PLATFORM_LIGHT.distance);
  portLight.position.y = 82;
  portGroup.add(portLight);
  scene.add(portGroup);

  const bases = (system.stars || []).map((star, i) => {
    const layout = baseLayout(system, i);
    const group = new THREE.Group();
    group.position.set(layout.centre.x, layout.centre.y, layout.centre.z);
    group.rotation.y = Math.atan2(layout.dir.x, layout.dir.z);
    group.userData.structureId = `star-base-${i + 1}`;
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 17, 3, 32),
      structureMaterial(PORT_SURFACES.platform));
    group.add(deck);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      structureMaterial(PORT_SURFACES.dome));
    dome.position.y = 1.5;
    group.add(dome);
    const hab = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 14, 12),
      structureMaterial(PORT_SURFACES.hab));
    hab.position.set(11, 2.6, -4);
    hab.rotation.z = Math.PI / 2;
    group.add(hab);
    // Neon walk-in portal on the outward face — frame posts +
    // lintel in the kit neon wrap, glowing face inside. No tap
    // door, no loading door: you walk through it (the orb in
    // the system view is the same step, for thumbs).
    const baseWraps = (star.base && star.base.surfaceWraps) || {};
    const neonMat = structureMaterial(
      isOfferableWrapId(baseWraps.portal) ? baseWraps.portal : BASE_PORTAL_WRAP);
    neonMat.emissive = new THREE.Color('#67e8f9');
    neonMat.emissiveIntensity = 0.9;
    for (const px of [-2.6, 2.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8, 0.9), neonMat);
      post.position.set(px, 4, 15.2);
      group.add(post);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.9, 0.9), neonMat);
    lintel.position.set(0, 8.2, 15.2);
    group.add(lintel);
    const faceTex = loadWrap(BASE_PORTAL_FACE_WRAP, 1);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 7.6),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#bfe9ff'),
        map: faceTex || undefined,
        transparent: true, opacity: 0.55, side: THREE.DoubleSide,
      }));
    face.position.set(0, 4, 15.2);
    group.add(face);
    animateWrap(faceTex, BASE_PORTAL_FACE_WRAP);
    // Helium collector spire: the orb grows as the collector
    // fills toward its cap, so the read is honest at a glance.
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.9, 9, 8),
      structureMaterial(PORT_SURFACES.arm));
    spire.position.y = 15;
    group.add(spire);
    const held = collectorState(system, i);
    const fill = held.cap > 0 ? Math.min(1, held.accrued / held.cap) : 0;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(1.1 + fill * 1.6, 20, 20),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#f4f8ff'),
        emissive: new THREE.Color('#cfe4ff'),
        emissiveIntensity: 0.7 + fill * 0.9,
        transparent: true, opacity: 0.92,
      }));
    orb.position.y = 20.5;
    group.add(orb);
    const baseLight = new THREE.PointLight(new THREE.Color('#bfe9ff'), 0.7, 70);
    baseLight.position.set(0, 10, 10);
    group.add(baseLight);
    scene.add(group);
    return { layout, group, orb };
  });

  const byId = (id) => {
    if (id === 'sun' || id === 'star-1') return suns[0] ? { mesh: suns[0].mesh, data: { radius: suns[0].def.radius, id } } : null;
    if (id === 'port') {
      return {
        mesh: portGroup,
        data: { radius: port.platformRadius, id },
        position: new THREE.Vector3(port.parkPosition.x, port.parkPosition.y, port.parkPosition.z),
        lookAt: new THREE.Vector3(0, 0, 0),
        cameraOffset: new THREE.Vector3(0, 14, -46),
      };
    }
    const baseMatch = /^base-(\d+)$/.exec(id || '');
    if (baseMatch && bases[Number(baseMatch[1]) - 1]) {
      const base = bases[Number(baseMatch[1]) - 1];
      const p = base.layout.portalPosition;
      return {
        mesh: base.group,
        data: { radius: base.layout.radius, id },
        position: new THREE.Vector3(p.x, p.y, p.z),
        lookAt: new THREE.Vector3(base.layout.centre.x, base.layout.centre.y + 4, base.layout.centre.z),
        cameraOffset: new THREE.Vector3(base.layout.dir.x * 44, 12, base.layout.dir.z * 44),
      };
    }
    const found = planets.find((pl) => pl.data.id === id);
    return found ? { mesh: found.mesh, data: found.data } : null;
  };

  let flight = null;
  const tmpV = new THREE.Vector3();
  const arrivedAt = { id: null };

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function flyTo(id, durationMs = 3600) {
    const target = byId(id);
    if (!target) return false;
    controls.enabled = false;
    const sys = planets.find((pl) => pl.data.id === id);
    const destPos = target.position
      ? target.position.clone()
      : sys
        ? new THREE.Vector3(Math.cos(sys.angle) * sys.data.distance, 0, Math.sin(sys.angle) * sys.data.distance)
        : new THREE.Vector3(0, 0, 0);
    const lookPos = target.lookAt ? target.lookAt.clone() : destPos.clone();
    const dir = destPos.clone().normalize();
    if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
    const standOff = Math.max(target.data.radius * 5.5, 34);
    const to = target.cameraOffset
      ? destPos.clone().add(target.cameraOffset)
      : destPos.clone().add(dir.multiplyScalar(standOff)).add(new THREE.Vector3(0, standOff * 0.45, 0));
    flight = {
      from: camera.position.clone(), to,
      lookFrom: controls.target.clone(), lookTo: lookPos,
      t: 0, dur: Math.max(600, durationMs) / 1000,
      onDone: () => {
        controls.target.copy(lookPos);
        controls.enabled = true;
        controls.minDistance = Math.max(target.data.radius * 2.2, 12);
        controls.maxDistance = Math.max(standOff * 6, 200);
        if (onArrive) onArrive(id);
      },
    };
    if (reducedMotion) {
      camera.position.copy(to);
      flight.onDone();
      flight = null;
    }
    return true;
  }

  function setFreeLook(on) {
    controls.enabled = !!on;
  }

  function goHome() {
    controls.enabled = false;
    camera.position.set(0, 260, 700);
    controls.target.set(0, 0, 0);
    controls.minDistance = 30;
    controls.maxDistance = 4200;
  }

  let raf = 0;
  let last = performance.now();
  let running = true;
  let elapsed = 0;

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    if (contextGuard.isLost()) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (!reducedMotion) {
      starField.rotation.y += dt * 0.004;
      for (const sun of suns) sun.mesh.rotation.y += dt * 0.02;
      for (const pl of planets) {
        pl.angle += dt * 0.02;
        pl.mesh.position.set(Math.cos(pl.angle) * pl.data.distance, 0, Math.sin(pl.angle) * pl.data.distance);
        pl.mesh.rotation.y += dt * 0.12;
      }
      // Animated wrap light: mirrored tiles drift; lava/fire
      // emissive flickers. The wrap never sits still.
      for (const a of animated) {
        a.tex.offset.x = (a.tex.offset.x + a.driftX * dt) % 1;
        a.tex.offset.y = (a.tex.offset.y + a.driftY * dt) % 1;
        if (a.flicker && a.material) {
          const flickerMul = 1 + a.flicker * Math.sin(elapsed * 2.7 + a.tex.offset.x * 20);
          // Planet materials: stash the multiplier — the glow
          // update below multiplies it by the distance ramp.
          // Everything else keeps the direct write.
          if (a.planetGlow) a.planetGlow.flickerMul = flickerMul;
          else a.material.emissiveIntensity = a.baseEmissive * flickerMul;
        }
      }
    } else {
      for (const pl of planets) {
        pl.mesh.position.set(Math.cos(pl.angle) * pl.data.distance, 0, Math.sin(pl.angle) * pl.data.distance);
      }
    }
    if (flight) {
      flight.t += dt;
      const k = smoothstep(Math.min(1, flight.t / flight.dur));
      camera.position.lerpVectors(flight.from, flight.to, k);
      controls.target.lerpVectors(flight.lookFrom, flight.lookTo, k);
      camera.lookAt(controls.target);
      if (flight.t >= flight.dur) {
        const done = flight.onDone;
        flight = null;
        done();
      }
    } else if (arrivedAt.id) {
      const sys = planets.find((pl) => pl.data.id === arrivedAt.id);
      if (sys && controls.enabled) {
        tmpV.set(Math.cos(sys.angle) * sys.data.distance, 0, Math.sin(sys.angle) * sys.data.distance);
        const delta = tmpV.clone().sub(controls.target);
        controls.target.copy(tmpV);
        camera.position.add(delta);
      }
    }
    controls.update();
    // Glow rule (Dec 15, 2026): planets ramp on the shared
    // distance curve (flicker composing multiplicatively),
    // beacons scale/fade by the beacon law, suns scale by
    // sunColorScale. Runs even under reduced motion — the
    // camera still moves; only the flicker freezes.
    for (const pl of planets) {
      const d = camera.position.distanceTo(pl.mesh.position);
      pl.material.emissiveIntensity = distanceGlowIntensity(d, 1) * pl.planetGlow.flickerMul;
      const bs = beaconScale(pl.data.radius, d);
      pl.beacon.scale.set(bs, bs, 1);
      pl.beacon.material.opacity = beaconOpacity(d);
    }
    for (const sun of suns) {
      const d = camera.position.distanceTo(sun.mesh.position);
      sun.mesh.material.emissive.copy(sun.baseEmissive).multiplyScalar(sunColorScale(d));
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(tick);

  return {
    // Click planet -> spawn on its surface (Merlin Dec 16, god-planet
    // treatment): raycast pick, generous radius so tiny planets tap true.
    pickPlanet(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1,
        -((clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      let best = null, bestD = Infinity;
      for (const pl of planets) {
        const c = pl.mesh.position;
        const d = ray.ray.distanceToPoint(c);
        const reach = Math.max(pl.data.radius * 2.4, 16);
        if (d < reach && d < bestD) { best = pl; bestD = d; }
      }
      return best ? { id: best.data.id, kind: best.data.archetypeId || best.data.kind || 'terran',
        name: best.data.name || null } : null;
    },
    flyTo: (id, ms) => { arrivedAt.id = id; return flyTo(id, ms); },
    setFreeLook,
    goHome: () => { arrivedAt.id = null; goHome(); },
    dispose() {
      running = false;
      sceneDisposed = true;
      contextGuard.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { m.dispose(); });
        }
      });
      wrapTextures.forEach((t) => t.dispose());
      customTextures.forEach((t) => t.dispose());
      haloTextures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}

// ── Star base interior (Round 4) ─────────────────────────────────
// Inside the base: one room wearing the mapped real interior's
// own surfaces (lib/solar/bases.js BASE_INTERIOR_MAP — call 14
// PROPOSED mapping), mirrored in every edge with animated light,
// the neon portal frame you walked through on the south wall
// (exit faces the way you came), and the helium collector
// console. Ambient floor so nothing is fully dark. Browser-only
// at call time, like createUserSystemScene.

export function createBaseInteriorScene(canvas, interiorId, { reducedMotion = false, surfaceWraps = null } = {}) {
  const mapped = baseInteriorFor(interiorId);
  // Round 5: Muse-directed base surface overrides; offerable
  // wraps only, mapped interior surfaces otherwise.
  const pick = (key) => (surfaceWraps && isOfferableWrapId(surfaceWraps[key])
    ? surfaceWraps[key] : mapped.surfaces[key]);
  const interior = {
    ...mapped,
    surfaces: { wall: pick('wall'), floor: pick('floor'), ceiling: pick('ceiling') },
  };
  const portalWrap = surfaceWraps && isOfferableWrapId(surfaceWraps.portal)
    ? surfaceWraps.portal : BASE_PORTAL_WRAP;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const contextGuard = guardCanvasContext(canvas, { label: 'STAR-BASE' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 300);
  camera.position.set(0, 4.6, 10.5);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.8;
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 15;
  controls.target.set(0, 3.6, -2);
  controls.enabled = true;

  const loader = new THREE.TextureLoader();
  const textures = [];
  const animated = [];
  function loadSurface(wrapId, repeat = 3) {
    if (!wrapId || !isOfferableWrapId(wrapId)) return null;
    const path = texturePath(wrapId);
    if (!path) return null;
    const tex = loader.load(path, undefined, undefined, () => {
      tex.image = null;
      tex.needsUpdate = true;
    });
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = THREE.SRGBColorSpace;
    textures.push(tex);
    animated.push({ tex, ...wrapAnimationFor(wrapId) });
    return tex;
  }
  function surfaceMaterial(wrapId, repeat = 3) {
    const tex = loadSurface(wrapId, repeat);
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(tex ? '#ffffff' : '#2a3852'),
      map: tex || undefined,
      emissive: new THREE.Color('#141e30'), emissiveIntensity: 0.5,
      ...(tex ? { emissiveMap: tex } : {}),
      roughness: 0.8, metalness: 0.15,
      side: THREE.DoubleSide,
    });
  }

  // Room: 24 wide, 10 tall, 24 deep. Portal on the south wall
  // (behind the camera's start), collector console north.
  const W = 24; const H = 10; const D = 24;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D), surfaceMaterial(interior.surfaces.floor));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D), surfaceMaterial(interior.surfaces.ceiling));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  scene.add(ceiling);
  const wallMat = surfaceMaterial(interior.surfaces.wall);
  const north = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
  north.position.set(0, H / 2, -D / 2);
  scene.add(north);
  const south = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
  south.position.set(0, H / 2, D / 2);
  south.rotation.y = Math.PI;
  scene.add(south);
  const east = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  east.position.set(W / 2, H / 2, 0);
  east.rotation.y = -Math.PI / 2;
  scene.add(east);
  const west = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  west.position.set(-W / 2, H / 2, 0);
  west.rotation.y = Math.PI / 2;
  scene.add(west);

  // The portal you came through — neon frame + glowing face on
  // the south wall, exit facing back out to the star.
  const neonTex = loadSurface(portalWrap, 1);
  const neonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: neonTex || undefined,
    emissive: new THREE.Color('#67e8f9'), emissiveIntensity: 0.9,
    ...(neonTex ? { emissiveMap: neonTex } : {}),
    roughness: 0.4, metalness: 0.4,
  });
  for (const px of [-2.6, 2.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8, 0.9), neonMat);
    post.position.set(px, 4, D / 2 - 0.6);
    scene.add(post);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.9, 0.9), neonMat);
  lintel.position.set(0, 8.2, D / 2 - 0.6);
  scene.add(lintel);
  const faceTex = loadSurface(BASE_PORTAL_FACE_WRAP, 1);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 7.6),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#bfe9ff'),
      map: faceTex || undefined,
      transparent: true, opacity: 0.5, side: THREE.DoubleSide,
    }));
  face.position.set(0, 4, D / 2 - 0.6);
  scene.add(face);

  // Helium collector console against the north wall: dark body,
  // pale glowing top — the collector the orb banks from.
  const consoleBody = new THREE.Mesh(
    new THREE.BoxGeometry(6, 2.6, 2),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#16233c'),
      emissive: new THREE.Color('#0d1626'), emissiveIntensity: 0.6,
      roughness: 0.5, metalness: 0.6,
    }));
  consoleBody.position.set(0, 1.3, -D / 2 + 1.6);
  scene.add(consoleBody);
  const consoleTop = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.3, 1.7),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f4f8ff'),
      emissive: new THREE.Color('#cfe4ff'), emissiveIntensity: 1.1,
      roughness: 0.3, metalness: 0.2,
    }));
  consoleTop.position.set(0, 2.75, -D / 2 + 1.6);
  scene.add(consoleTop);
  const collectorOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 20, 20),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f4f8ff'),
      emissive: new THREE.Color('#cfe4ff'), emissiveIntensity: 1.2,
      transparent: true, opacity: 0.92,
    }));
  collectorOrb.position.set(0, 4.4, -D / 2 + 1.6);
  scene.add(collectorOrb);

  scene.add(new THREE.AmbientLight(0xbfd4ff, 0.55));
  const roomLight = new THREE.PointLight(new THREE.Color('#ffe9c4'), 1.6, 60);
  roomLight.position.set(0, H - 1.5, 0);
  scene.add(roomLight);
  const portalLight = new THREE.PointLight(new THREE.Color('#67e8f9'), 0.9, 30);
  portalLight.position.set(0, 5, D / 2 - 2.5);
  scene.add(portalLight);

  let raf = 0;
  let last = performance.now();
  let running = true;
  let elapsed = 0;
  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    if (contextGuard.isLost()) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (!reducedMotion) {
      for (const a of animated) {
        a.tex.offset.x = (a.tex.offset.x + a.driftX * dt) % 1;
        a.tex.offset.y = (a.tex.offset.y + a.driftY * dt) % 1;
      }
      collectorOrb.position.y = 4.4 + Math.sin(elapsed * 1.4) * 0.22;
      collectorOrb.rotation.y += dt * 0.6;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(tick);

  return {
    dispose() {
      running = false;
      contextGuard.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { m.dispose(); });
        }
      });
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
