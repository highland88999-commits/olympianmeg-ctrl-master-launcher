// lib/solar/render.js
// USER SYSTEM SCENE — renders a user-created solar system
// (Blade Runner / spacecraft push, Merlin Dec 6, 2026).
//
// Reuses the Hercules pattern (app/hercules/solarSystem.js): a
// three.js solar scene factory — Sun point light + starfield +
// planets, OrbitControls, flyTo, setFreeLook, mission API. The
// differences: the suns come from the user's system (star choice
// sets colour + aura via the house sun wrap), the planets are the
// generator-seeded ones, and multi-star systems place each sun at
// its style offset. No telemetry, no network, no bloom pass — the
// suns glow via a restrained emissive material + a soft sprite halo
// only, same lighting rule as Hercules (planet surfaces stay
// readable, no wash-out).
//
// Browser-only at call time (canvas + window); importing this
// module in node is safe — nothing runs until createUserSystemScene
// is called.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { guardCanvasContext } from '../scene-context-guard.js';
import { starById } from './stars.js';
import { RING_RADII, clampRingCount } from './planets.js';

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
 * offset, seeded planets). Returns the Hercules-shaped mission API:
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

  // Picked planets on their rings.
  const planets = [];
  for (const p of system.planets || []) {
    const volcanic = p.kind === 'volcanic' || p.terrain === 'volcanic';
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.radius, 48, 48),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(p.color), roughness: 0.85, metalness: 0.05,
        ...(volcanic ? { emissive: new THREE.Color('#ff5a1a'), emissiveIntensity: 0.45 } : {}),
      })
    );
    mesh.userData.planetId = p.id;
    scene.add(mesh);
    if (p.kind === 'ringed' || p.terrain === 'ringed') {
      const disc = new THREE.Mesh(
        new THREE.RingGeometry(p.radius * 1.4, p.radius * 2.2, 96),
        new THREE.MeshBasicMaterial({ color: 0xd8c49a, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
      );
      disc.rotation.x = Math.PI / 2.4;
      mesh.add(disc);
    }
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

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    if (contextGuard.isLost()) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reducedMotion) {
      starField.rotation.y += dt * 0.004;
      for (const sun of suns) sun.mesh.rotation.y += dt * 0.02;
      for (const pl of planets) {
        pl.angle += dt * 0.02;
        pl.mesh.position.set(Math.cos(pl.angle) * pl.data.distance, 0, Math.sin(pl.angle) * pl.data.distance);
        pl.mesh.rotation.y += dt * 0.12;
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
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      haloTextures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
