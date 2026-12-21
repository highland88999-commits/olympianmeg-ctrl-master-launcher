// app/collapse-run/run3d.js — three.js renderer for Collapse Run.
// The world slides past a fixed runner: tiles are placed relative to the
// runner's distance, curving with the path. Pure render; all game state
// comes from engine.js.

import * as THREE from 'three';
import { pathCurve, TILE_M, TRACK_HALF } from './engine.js';
import {
  wrapForLevel, WRAP_SLOT_FLOOR, WRAP_SLOT_OBSTRUCTION, WRAP_SLOT_SOLID,
  WRAP_SLOT_CEILING,
} from './textures.js';

const TILE_W = 6.4;
const CEILING_Y = 8; // tunnel roof height above the track

// ---------------------------------------------------------------------------
// Vortex-graphic texture cache (Merlin, 2026-10-29): one graphic per realm
// per surface — floor tiles, obstruction cubes, solid cubes. Loaded lazily
// per level, LRU-capped so 100 realms don't bloat GPU memory.
// ---------------------------------------------------------------------------
const TEX_CACHE = new Map(); // url -> THREE.Texture
const TEX_LOADING = new Map(); // url -> Promise<THREE.Texture|null>
const TEX_CACHE_MAX = 40;

function loadVortexTexture(url) {
  if (!url) return Promise.resolve(null);
  const hit = TEX_CACHE.get(url);
  if (hit) return Promise.resolve(hit);
  const inflight = TEX_LOADING.get(url);
  if (inflight) return inflight;
  const p = new Promise((resolve) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        TEX_CACHE.set(url, tex);
        while (TEX_CACHE.size > TEX_CACHE_MAX) {
          const oldest = TEX_CACHE.keys().next().value;
          const t = TEX_CACHE.get(oldest);
          TEX_CACHE.delete(oldest);
          if (t) t.dispose();
        }
        resolve(tex);
      },
      undefined,
      () => resolve(null)
    );
  }).finally(() => TEX_LOADING.delete(url));
  TEX_LOADING.set(url, p);
  return p;
}

// Circular character badge from a preview PNG (previews are RGB-on-black,
// no alpha — the feathered circular clip handles that, same treatment as
// the vortex rider medallion).
function makeCharacterTexture(img) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.save();
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
  g.clip();
  const scale = Math.max(S / img.width, S / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
  g.restore();
  g.globalCompositeOperation = 'destination-in';
  const feather = g.createRadialGradient(S / 2, S / 2, S / 2 - 26, S / 2, S / 2, S / 2);
  feather.addColorStop(0, 'rgba(0,0,0,1)');
  feather.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = feather;
  g.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRunRenderer(mount, palette) {
  const W = () => mount.clientWidth || window.innerWidth;
  const H = () => mount.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W(), H());
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.skyTop);
  scene.fog = new THREE.Fog(new THREE.Color(palette.fog), 30, 110);

  const camera = new THREE.PerspectiveCamera(70, W() / H(), 0.1, 220);
  const baseFov = 70;

  // Lights.
  const amb = new THREE.AmbientLight(0xffffff, 0.75);
  const dir = new THREE.DirectionalLight(0xffffff, 1.1);
  dir.position.set(6, 12, 4);
  scene.add(amb, dir);

  // Stars.
  const starGeo = new THREE.BufferGeometry();
  {
    const n = 400;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 300;
      pos[i * 3 + 1] = 10 + Math.random() * 120;
      pos[i * 3 + 2] = -Math.random() * 220;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  const starMat = new THREE.PointsMaterial({ color: new THREE.Color(palette.star), size: 0.7, sizeAttenuation: true });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Tile pool.
  const tileGeo = new THREE.BoxGeometry(TILE_W, 0.6, TILE_M + 0.06);
  const tileMeshes = new Map(); // tileIndex -> { mesh, fallT }
  const tileMat = (color) => new THREE.MeshLambertMaterial({ color, transparent: true });

  // Ceiling pool: one roof segment per tile, following the path curve.
  const ceilGeo = new THREE.PlaneGeometry(TILE_W * 1.7, TILE_M + 0.1);
  const ceilMeshes = new Map(); // tileIndex -> mesh

  // Obstacle pool.
  const obsGeo = new THREE.BoxGeometry(1.4, 1.6, 1.4);
  const solidGeo = new THREE.BoxGeometry(2.2, 2.4, 2.2);
  const obsMeshes = new Map(); // obstacle object -> mesh

  // The runner (Merlin Dec 21): runs FORWARDS, back and backpack
  // to the user, camera behind. A real little body facing -Z
  // (away from camera): head, torso, swinging arms/legs, and the
  // backpack on the +Z side the user actually sees. The selected
  // character's preview rides the backpack display panel — never
  // a front-facing badge staring back at the player.
  const runnerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.runner), roughness: 0.55,
    emissive: new THREE.Color(palette.runner), emissiveIntensity: 0.25,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8c39a, roughness: 0.65 });
  const runner = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.62, 6, 14), runnerMat);
  torso.position.y = 1.18;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), skinMat);
  head.position.y = 1.86;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), darkMat);
  cap.position.y = 1.9;
  // Backpack: box + glowing display facing the camera (+Z).
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.3), darkMat);
  backpack.position.set(0, 1.24, 0.4);
  const packDisplayMat = new THREE.MeshBasicMaterial({ color: 0x9beaff, toneMapped: false });
  const packDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), packDisplayMat);
  packDisplay.position.set(0, 1.26, 0.56);
  const limb = (mat, r, len) => {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat);
    m.position.y = -(len / 2 + r);
    pivot.add(m);
    return pivot;
  };
  const armL = limb(runnerMat, 0.11, 0.52); armL.position.set(-0.46, 1.5, 0);
  const armR = limb(runnerMat, 0.11, 0.52); armR.position.set(0.46, 1.5, 0);
  const legL = limb(darkMat, 0.14, 0.58); legL.position.set(-0.2, 0.88, 0);
  const legR = limb(darkMat, 0.14, 0.58); legR.position.set(0.2, 0.88, 0);
  runner.add(torso, head, cap, backpack, packDisplay, armL, armR, legL, legR);
  // No yaw flip: backpack sits on +Z (camera side), so the
  // body faces -Z — forwards, away from the user.
  scene.add(runner);
  let characterUrl = null;
  let gaitPhase = 0;
  // Soft glow disc under the runner.
  const glowGeo = new THREE.CircleGeometry(0.9, 24);
  const glowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(palette.runner), transparent: true, opacity: 0.35,
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.rotation.x = -Math.PI / 2;
  scene.add(glow);

  /** Selected character preview rides the backpack display. */
  function setCharacter(previewUrl) {
    if (!previewUrl || previewUrl === characterUrl) return;
    characterUrl = previewUrl;
    const img = new Image();
    img.onload = () => {
      try {
        packDisplayMat.map = makeCharacterTexture(img);
        packDisplayMat.color.set(0xffffff);
        packDisplayMat.needsUpdate = true;
      } catch { /* glowing panel stands */ }
    };
    img.onerror = () => { /* glowing panel stands */ };
    img.src = previewUrl;
  }

  let pal = palette;
  let level = palette.level || 1;
  const tileTopColor = new THREE.Color(pal.tileTop);
  const tileSideColor = new THREE.Color(pal.tileSide);
  // Live textures for this realm (null until the async load lands).
  let floorTex = null;
  let obstructionTex = null;
  let solidTex = null;
  let ceilingTex = null;

  // Paint every live tile / cube with the realm's graphics once loaded.
  // Stale guard: a slow load from a previous realm never overwrites the new one.
  function paintRealmGraphics(lv) {
    const jobs = [
      { url: wrapForLevel(lv, WRAP_SLOT_FLOOR), apply: (tex) => {
        floorTex = tex;
        for (const { mesh } of tileMeshes.values()) {
          mesh.material.map = tex;
          mesh.material.color.set(0xffffff);
          mesh.material.needsUpdate = true;
        }
      } },
      { url: wrapForLevel(lv, WRAP_SLOT_OBSTRUCTION), apply: (tex) => {
        obstructionTex = tex;
        for (const m of obsMeshes.values()) {
          if (m.userData.kind !== 'solid') {
            m.material.map = tex;
            m.material.color.set(0xffffff);
            m.material.needsUpdate = true;
          }
        }
      } },
      { url: wrapForLevel(lv, WRAP_SLOT_SOLID), apply: (tex) => {
        solidTex = tex;
        for (const m of obsMeshes.values()) {
          if (m.userData.kind === 'solid') {
            m.material.map = tex;
            m.material.color.set(0xffffff);
            m.material.needsUpdate = true;
          }
        }
      } },
      { url: wrapForLevel(lv, WRAP_SLOT_CEILING), apply: (tex) => {
        ceilingTex = tex;
        for (const m of ceilMeshes.values()) {
          m.material.map = tex;
          m.material.color.set(0xffffff);
          m.material.needsUpdate = true;
        }
      } },
    ];
    for (const { url, apply } of jobs) {
      loadVortexTexture(url).then((tex) => {
        if (tex && lv === level) apply(tex);
      });
    }
  }

  function setPalette(p) {
    pal = p;
    level = p.level || 1;
    scene.background.set(p.skyTop);
    scene.fog.color.set(p.fog);
    starMat.color.set(p.star);
    tileTopColor.set(p.tileTop);
    tileSideColor.set(p.tileSide);
    runnerMat.color.set(p.runner);
    glowMat.color.set(p.runner);
    // Reset to flat realm colors first; the graphics paint over when loaded.
    floorTex = obstructionTex = solidTex = ceilingTex = null;
    for (const { mesh } of tileMeshes.values()) {
      mesh.material.map = null;
      mesh.material.color.copy(tileTopColor);
      mesh.material.needsUpdate = true;
    }
    for (const m of ceilMeshes.values()) {
      m.material.map = null;
      m.material.color.copy(tileTopColor).multiplyScalar(0.55);
      m.material.needsUpdate = true;
    }
    for (const m of obsMeshes.values()) {
      m.material.map = null;
      if (m.userData.kind === 'solid') m.material.color.set(p.solid);
      else m.material.color.set(p.obstacle);
      m.material.needsUpdate = true;
    }
    paintRealmGraphics(level);
  }

  function tileWorld(idx, runnerD) {
    const td = idx * TILE_M;
    return {
      x: pathCurve(td) - pathCurve(runnerD),
      z: -(td - runnerD),
      d: td,
    };
  }

  function update(g, dt, time) {
    const rd = g.distance;
    const rc = pathCurve(rd);

    // Runner: forwards, back/backpack to user. Gait phase is
    // distance-driven so legs match ground speed; arms counter-
    // swing; lean into steering, never turn to face camera.
    gaitPhase += dt * (4 + g.speed * 1.15);
    const swing = Math.sin(gaitPhase) * Math.min(1, g.speed / 9);
    legL.rotation.x = swing * 0.95;
    legR.rotation.x = -swing * 0.95;
    armL.rotation.x = -swing * 0.8;
    armR.rotation.x = swing * 0.8;
    runner.position.x = g.lateral;
    runner.position.y = Math.abs(Math.cos(gaitPhase)) * 0.09 * Math.min(1, g.speed / 9);
    runner.rotation.set(-0.1, -g.lateralVel * 0.035, -g.lateralVel * 0.025);
    glow.position.set(g.lateral, 0.32, 0);

    // Camera BEHIND and above (Merlin Dec 21): pulled back so
    // the floor falling out behind the runner is in frame at
    // the bottom, backpack centred, track ahead still readable.
    const aheadX = pathCurve(rd + 14) - rc;
    camera.position.set(g.lateral * 0.45, 6.4, 10.8);
    camera.lookAt(aheadX * 0.65 + g.lateral * 0.2, 0.2, -11);
    const targetFov = g.sprinting ? 84 : baseFov;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
    camera.updateProjectionMatrix();

    // Tiles.
    const seen = new Set();
    for (const [idx, st] of g.tiles) {
      const { x, z } = tileWorld(idx, rd);
      if (z > 12 || z < -105) continue;
      seen.add(idx);
      let rec = tileMeshes.get(idx);
      if (!rec) {
        const mat = tileMat(tileTopColor.clone());
        if (floorTex) { mat.map = floorTex; mat.color.set(0xffffff); }
        const mesh = new THREE.Mesh(tileGeo, mat);
        scene.add(mesh);
        rec = { mesh, fallT: 0, shakeSeed: Math.random() * 10 };
        tileMeshes.set(idx, rec);
      }
      const { mesh } = rec;
      mesh.position.x = x;
      mesh.position.z = z;
      // Roof segment above this tile (stays put when the tile falls).
      let cm = ceilMeshes.get(idx);
      if (!cm) {
        const cmat = new THREE.MeshBasicMaterial({ transparent: true });
        if (ceilingTex) { cmat.map = ceilingTex; cmat.color.set(0xffffff); }
        else cmat.color.copy(tileTopColor).multiplyScalar(0.55);
        cm = new THREE.Mesh(ceilGeo, cmat);
        cm.rotation.x = Math.PI / 2; // face down
        scene.add(cm);
        ceilMeshes.set(idx, cm);
      }
      cm.position.set(x, CEILING_Y, z);
      cm.material.opacity = mesh.material.opacity;
      if (st === 'solid') {
        mesh.position.y = 0;
        mesh.rotation.set(0, 0, 0);
        mesh.material.opacity = 1;
        rec.fallT = 0;
        cm.position.y = CEILING_Y;
      } else if (st === 'shaking') {
        // Warning tremble as the wave nears — readable behind.
        mesh.position.y = Math.sin(time * 42 + rec.shakeSeed) * 0.09;
        mesh.rotation.set(0, 0, Math.sin(time * 36 + rec.shakeSeed) * 0.03);
        mesh.material.opacity = 0.94;
        cm.position.y = CEILING_Y;
      } else if (st === 'falling') {
        // Falls out behind the runner, progressively: gravity
        // drop + tip away, roof segment drops with it.
        rec.fallT += dt;
        mesh.position.y = -rec.fallT * rec.fallT * 16;
        mesh.rotation.x = rec.fallT * 2.1;
        mesh.material.opacity = Math.max(0, 1 - rec.fallT * 1.25);
        cm.position.y = CEILING_Y - rec.fallT * rec.fallT * 10;
      }
    }
    for (const [idx, rec] of tileMeshes) {
      if (!seen.has(idx)) {
        scene.remove(rec.mesh);
        rec.mesh.material.dispose();
        tileMeshes.delete(idx);
        const cm = ceilMeshes.get(idx);
        if (cm) {
          scene.remove(cm);
          cm.material.dispose();
          ceilMeshes.delete(idx);
        }
      }
    }

    // Obstacles.
    const seenObs = new Set();
    for (const o of g.obstacles) {
      if (o.hit && o.vanish) continue;
      const z = -(o.d - rd);
      if (z > 10 || z < -100) continue;
      seenObs.add(o);
      let mesh = obsMeshes.get(o);
      if (!mesh) {
        const isSolid = o.kind === 'solid';
        const tex = isSolid ? solidTex : obstructionTex;
        const mat = new THREE.MeshLambertMaterial({
          color: new THREE.Color(isSolid ? pal.solid : pal.obstacle),
          emissive: new THREE.Color(isSolid ? pal.solid : pal.obstacle),
          emissiveIntensity: 0.35,
          transparent: true,
        });
        if (tex) { mat.map = tex; mat.color.set(0xffffff); mat.emissive.set(0xffffff); mat.emissiveIntensity = 0.15; }
        mesh = new THREE.Mesh(isSolid ? solidGeo : obsGeo, mat);
        mesh.userData.kind = o.kind;
        scene.add(mesh);
        obsMeshes.set(o, mesh);
      }
      mesh.position.set(pathCurve(o.d) - rc + o.lat, o.kind === 'solid' ? 1.2 : 0.8, z);
      mesh.rotation.y = time * (o.kind === 'solid' ? 0.6 : 1.2);
      if (o.hit) mesh.material.opacity = 0.25;
    }
    for (const [o, mesh] of obsMeshes) {
      if (!seenObs.has(o)) {
        scene.remove(mesh);
        mesh.material.dispose();
        obsMeshes.delete(o);
      }
    }

    // Stars drift with the run.
    stars.position.z = (rd % 40) * 0.5;

    renderer.render(scene, camera);
  }

  function onResize() {
    camera.aspect = W() / H();
    camera.updateProjectionMatrix();
    renderer.setSize(W(), H());
  }
  window.addEventListener('resize', onResize);

  function dispose() {
    window.removeEventListener('resize', onResize);
    tileGeo.dispose();
    obsGeo.dispose();
    solidGeo.dispose();
    glowGeo.dispose();
    runner.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    runnerMat.dispose(); darkMat.dispose(); skinMat.dispose();
    starGeo.dispose();
    if (packDisplayMat.map) packDisplayMat.map.dispose();
    packDisplayMat.dispose();
    for (const { mesh } of tileMeshes.values()) { scene.remove(mesh); mesh.material.dispose(); }
    for (const mesh of ceilMeshes.values()) { scene.remove(mesh); mesh.material.dispose(); }
    ceilGeo.dispose();
    for (const mesh of obsMeshes.values()) { scene.remove(mesh); mesh.material.dispose(); }
    renderer.dispose();
    if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
  }

  // Paint realm 1's graphics on boot (setPalette covers later realms).
  paintRealmGraphics(level);

  return { update, setPalette, setCharacter, dispose };
}
