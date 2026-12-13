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
// structures scaled by their placement slider. No telemetry, no
// network beyond the wrap images, no bloom pass — suns glow via
// emissive + sprite halo, ambient floor so nothing is fully dark.
//
// Browser-only at call time (canvas + window); importing this
// module in node is safe — nothing runs until createUserSystemScene
// is called.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { guardCanvasContext } from '../scene-context-guard.js';
import { texturePath } from '../textures/catalog.js';
import { starById } from './stars.js';
import { RING_RADII, clampRingCount } from './planets.js';
import { planetWrap, wrapAnimationFor, isOfferableWrapId } from './wraps.js';
import { blueprintById } from './blueprints.js';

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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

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
  function animateWrap(tex, wrapId, material = null, baseEmissive = 0) {
    if (!tex) return;
    const anim = wrapAnimationFor(wrapId);
    animated.push({ tex, ...anim, material, baseEmissive });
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
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius, 48, 48),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.15, roughness: 1 })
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
    suns.push({ def, mesh: sunMesh, offset });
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
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(tex ? wrap.tint : p.color),
      map: tex || undefined,
      roughness: volcanic ? 0.95 : 0.72, metalness: 0.05,
      ...(volcanic || emissiveTex
        ? {
            emissive: new THREE.Color('#ff5a1a'),
            emissiveIntensity: 0.5,
            ...(emissiveTex ? { emissiveMap: emissiveTex } : {}),
          }
        : { emissive: new THREE.Color('#101826'), emissiveIntensity: 0.32 }),
    });
    animateWrap(tex, wrap.wrapId, material, material.emissiveIntensity);
    if (emissiveTex) animateWrap(emissiveTex, wrap.emissiveWrapId, material, 0.5);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 48, 48), material);
    mesh.userData.planetId = p.id;
    mesh.userData.wrapId = wrap.wrapId;
    scene.add(mesh);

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

    planets.push({ data: p, mesh, angle: p.angle || 0 });
  }

  const byId = (id) => {
    if (id === 'sun' || id === 'star-1') return suns[0] ? { mesh: suns[0].mesh, data: { radius: suns[0].def.radius, id } } : null;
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
    const destPos = sys
      ? new THREE.Vector3(Math.cos(sys.angle) * sys.data.distance, 0, Math.sin(sys.angle) * sys.data.distance)
      : new THREE.Vector3(0, 0, 0);
    const dir = destPos.clone().normalize();
    if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
    const standOff = Math.max(target.data.radius * 5.5, 34);
    const to = destPos.clone().add(dir.multiplyScalar(standOff)).add(new THREE.Vector3(0, standOff * 0.45, 0));
    flight = {
      from: camera.position.clone(), to,
      lookFrom: controls.target.clone(), lookTo: destPos.clone(),
      t: 0, dur: Math.max(600, durationMs) / 1000,
      onDone: () => {
        controls.target.copy(destPos);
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
          a.material.emissiveIntensity = a.baseEmissive
            * (1 + a.flicker * Math.sin(elapsed * 2.7 + a.tex.offset.x * 20));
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
    flyTo: (id, ms) => { arrivedAt.id = id; return flyTo(id, ms); },
    setFreeLook,
    goHome: () => { arrivedAt.id = null; goHome(); },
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
      wrapTextures.forEach((t) => t.dispose());
      haloTextures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
