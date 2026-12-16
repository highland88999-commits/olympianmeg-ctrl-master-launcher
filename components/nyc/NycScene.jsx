'use client';
// NycScene — NYC accurate mirror, Phases 0-1 (Merlin Dec 16 2026).
// Renders what lib/nyc data says: true 1811 grid + Broadway diagonal,
// five borough fabrics, far skyline impostor ring, walkable bridges,
// harbour islands + ferry, solid collision. The whole city group is
// rotated 29 deg so uptown reads north-northeast; player/collision
// stay in city-local axes. Procedural canvas wraps per fabric until
// the relayed nyc wrap packs return and are verified (catalogue in
// geography.js NYC_WRAP_PLAN); Liberty keeps her repo wraps + flame.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  CENTRAL_PARK, ELLIS_POS, FERRY_ROUTE, GOVERNORS_POS, LIBERTY_POS,
  NYC_AVENUES, NYC_BRIDGES, NYC_CHUNK_M, NYC_GRID_TILT_RAD, NYC_HEIGHT_SCALE,
  NYC_LANDMARKS, NYC_WRAP_PLAN, SHIP_CHANNEL, SPAWN, boroughAt, isWaterZone,
  nycChunkBuildings, nycChunksAround, nycCollide, nycFarChunkBuildings,
  nycFarChunksAround, nycGroundHeight, nycLandmarkSolids, nycMove, nycZone,
  streetZ,
} from '@/lib/nyc/city';
import { nearestStation } from '@/lib/nyc/subway';
import { buildHorseFigure, updateHorseFigure, horseSpeed, HORSE_SEAT_EYE_M } from '@/lib/horse/figure';

function facadeTex(style) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = style.base; g.fillRect(0, 0, 128, 256);
  // Deterministic lit-window pattern (no Math.random: stable wraps).
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let y = 0; y < style.rows; y++) for (let x = 0; x < style.cols; x++) {
    g.fillStyle = rnd() < 0.18 ? '#ffd98a' : style.win;
    g.fillRect(8 + x * (112 / style.cols), 10 + y * (236 / style.rows), 112 / style.cols - 7, 236 / style.rows - 8);
  }
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, 128, 7); // cornice shadow
  if (style.stoop) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(52, 214, 24, 42); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const FAR_COLOURS = {
  brownstone: 0x6e4a38, limestone: 0xa79b88, walkup: 0x8a5f47, loft: 0x9a8a76,
  warehouse: 0x7a4636, 'queens-brick': 0x9c6a4a, 'bronx-deco': 0xb09a76,
  'staten-house': 0xc9bfa8, 'garden-apartment': 0xa87c58, slab: 0x7d8894,
  glass: 0x5f7d94, setback: 0xa89a84, 'jersey-tower': 0x6d8091,
};

export default function NycScene({ inputRef, modeRef, combatRef, registerFire, horseRef }) {
  const mountRef = useRef(null);
  useEffect(() => {
    const mount = mountRef.current; if (!mount) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fc4e0);
    scene.fog = new THREE.Fog(0x9fc4e0, 380, 2600);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 7000);
    scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x4a4438, 1.15));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
    sun.position.set(500, 700, 300); scene.add(sun);

    // City-local space, tilted to true compass.
    const world = new THREE.Group();
    world.rotation.y = NYC_GRID_TILT_RAD;
    scene.add(world);

    const resize = () => {
      const w = mount.clientWidth || window.innerWidth, h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize(); window.addEventListener('resize', resize);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400),
      new THREE.MeshLambertMaterial({ color: 0x6a6d63 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; world.add(ground);

    const mats = {};
    for (const [shape, style] of Object.entries(NYC_WRAP_PLAN))
      mats[shape] = new THREE.MeshLambertMaterial({ map: facadeTex(style) });
    const waterTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-harbour-water.jpg');
    waterTex.wrapS = waterTex.wrapT = THREE.MirroredRepeatWrapping; waterTex.repeat.set(3, 3);
    const waterMat = new THREE.MeshLambertMaterial({ map: waterTex, color: 0xa8cede });
    const parkMat = new THREE.MeshLambertMaterial({ color: 0x4a7d3c });
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x33373c });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x3d7a3a });
    const farMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const boxGeo = new THREE.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
    const flatGeo = new THREE.BoxGeometry(1, 1, 1); flatGeo.translate(0, 0.5, 0);
    const coneGeo = new THREE.ConeGeometry(1.7, 1, 7); coneGeo.translate(0, 0.5, 0);
    const dummy = new THREE.Object3D();
    const colour = new THREE.Color();

    const nearGroup = new THREE.Group(); world.add(nearGroup);
    const farGroup = new THREE.Group(); world.add(farGroup);
    let solids = nycLandmarkSolids();
    let chunkKey = '';
    let farPending = []; let farItems = []; let farDirty = false;
    const chunkCache = new Map();
    const cachedChunk = (cx, cz, far) => {
      const key = `${far ? 'f' : 'n'}${cx},${cz}`;
      if (!chunkCache.has(key)) {
        chunkCache.set(key, far ? nycFarChunkBuildings(cx, cz) : nycChunkBuildings(cx, cz));
        if (chunkCache.size > 520) chunkCache.delete(chunkCache.keys().next().value);
      }
      return chunkCache.get(key);
    };
    const clearGroup = (group) => {
      while (group.children.length) {
        const c = group.children.pop(); group.remove(c);
        if (c.dispose) c.dispose(); // instance buffers only; geometry shared
      }
    };
    const instanced = (group, geo, mat, list, place, colours) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((b, i) => {
        place(b);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        if (colours) { colour.setHex(colours(b)); im.setColorAt(i, colour); }
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      group.add(im);
    };

    function rebuildNear(px, pz) {
      const items = [];
      for (const [cx, cz] of nycChunksAround(px, pz)) items.push(...cachedChunk(cx, cz, false));
      clearGroup(nearGroup);
      solids = nycLandmarkSolids().concat(bridgeTowerSolids);
      const byShape = {};
      for (const b of items) {
        if (b.solid) solids.push(b);
        if (b.kind === 'building') (byShape[b.shape] = byShape[b.shape] || []).push(b);
      }
      for (const [shape, list] of Object.entries(byShape)) {
        instanced(nearGroup, boxGeo, mats[shape] || mats.slab, list, (b) => {
          dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
          dummy.scale.set(b.w, b.h, b.d);
        });
        const crowns = list.filter((b) => b.shape === 'setback' || b.waterTower);
        instanced(nearGroup, boxGeo, mats.setback, crowns, (b) => {
          const tower = b.waterTower && b.shape !== 'setback';
          dummy.position.set(b.x, b.h, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
          dummy.scale.set(tower ? 4 : b.w * 0.62, tower ? 5 : b.h * 0.22, tower ? 4 : b.d * 0.62);
        });
      }
      instanced(nearGroup, coneGeo, leafMat, items.filter((b) => b.kind === 'tree'), (b) => {
        dummy.position.set(b.x, 1.2, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1.4, b.h, 1.4);
      });
      instanced(nearGroup, flatGeo, roadMat, items.filter((b) => b.kind === 'road'), (b) => {
        dummy.position.set(b.x, 0.01, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, 0.06, b.d);
      });
      instanced(nearGroup, flatGeo, waterMat, items.filter((b) => b.kind === 'water'), (b) => {
        dummy.position.set(b.x, 0.0, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.1, b.d);
      });
      instanced(nearGroup, flatGeo, parkMat, items.filter((b) => b.kind === 'park-ground'), (b) => {
        dummy.position.set(b.x, 0.0, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.08, b.d);
      });
      ground.position.x = Math.round(px / NYC_CHUNK_M) * NYC_CHUNK_M;
      ground.position.z = Math.round(pz / NYC_CHUNK_M) * NYC_CHUNK_M;
    }
    function rebuildFar() {
      clearGroup(farGroup);
      instanced(farGroup, boxGeo, farMat, farItems.filter((b) => b.kind === 'building'), (b) => {
        dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, -(b.rot || 0), 0);
        dummy.scale.set(b.w, b.h, b.d);
      }, (b) => FAR_COLOURS[b.shape] || 0x8a8f96);
      instanced(farGroup, flatGeo, waterMat, farItems.filter((b) => b.kind === 'water'), (b) => {
        dummy.position.set(b.x, -0.02, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.1, b.d);
      });
      instanced(farGroup, flatGeo, parkMat, farItems.filter((b) => b.kind === 'park-ground'), (b) => {
        dummy.position.set(b.x, -0.02, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.08, b.d);
      });
    }
    // Region streaming: near ring rebuilds on chunk change (cached,
    // so only the entering row/column generates); far ring queues
    // and drains a few chunks per frame — no visible hitch.
    function streamChunks(px, pz) {
      const key = `${Math.floor(px / NYC_CHUNK_M)},${Math.floor(pz / NYC_CHUNK_M)}`;
      if (key !== chunkKey) {
        chunkKey = key;
        rebuildNear(px, pz);
        farPending = nycFarChunksAround(px, pz);
        farItems = []; farDirty = true;
      }
      if (farPending.length) {
        for (let i = 0; i < 10 && farPending.length; i++) {
          const [cx, cz] = farPending.shift();
          farItems.push(...cachedChunk(cx, cz, true));
        }
        farDirty = true;
      }
      if (farDirty && (farPending.length === 0 || farItems.length > 900)) {
        rebuildFar(); farDirty = false;
      }
    }

    // Landmarks: always present, they are the navigation system.
    const stone = new THREE.MeshLambertMaterial({ color: 0xb8a888 });
    const glassM = new THREE.MeshLambertMaterial({ color: 0x8fb8cc });
    const steelM = new THREE.MeshLambertMaterial({ color: 0xc8ccd2 });
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd98a });
    for (const L of NYC_LANDMARKS) {
      if (L.shape === 'statue') continue;
      const h = Math.max(3, L.h * NYC_HEIGHT_SCALE);
      const g = new THREE.Group(); g.position.set(L.x, 0, L.z); world.add(g);
      if (L.shape === 'plaza') { // Times Square: glowing panels, no baked words
        for (let i = 0; i < 8; i++) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(16, 12 + (i % 3) * 7, 2),
            i % 2 ? glowM : glassM);
          panel.position.set(i % 2 ? -20 : 20, 14 + (i % 3) * 6, -36 + i * 10);
          panel.rotation.y = i % 2 ? 0.5 : -0.5; g.add(panel);
        }
      } else if (L.shape === 'stadium') {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(L.w / 2, L.w / 2.3, h, 28, 1, true), stone);
        bowl.position.y = h / 2; g.add(bowl);
        const field = new THREE.Mesh(new THREE.CircleGeometry(L.w / 2.6, 28), parkMat);
        field.rotation.x = -Math.PI / 2; field.position.y = 1; g.add(field);
      } else if (L.shape === 'globe') {
        const globe = new THREE.Mesh(new THREE.SphereGeometry(h / 2, 18, 12),
          new THREE.MeshLambertMaterial({ color: 0xb8c4cc, wireframe: true }));
        globe.position.y = h / 2 + 4; g.add(globe);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 5, 12), stone);
        base.position.y = 2.5; g.add(base);
      } else if (L.shape === 'wheel') {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(h / 2, 0.8, 8, 32), steelM);
        rim.position.y = h / 2 + 2; g.add(rim);
        for (let i = 0; i < 6; i++) {
          const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, h, 5), steelM);
          spoke.position.y = h / 2 + 2; spoke.rotation.z = i * Math.PI / 6; g.add(spoke);
        }
      } else if (L.shape === 'hall') {
        const hall = new THREE.Mesh(new THREE.BoxGeometry(L.w, h, L.d || L.w), stone);
        hall.position.y = h / 2; g.add(hall);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(L.w * 1.04, 2.4, (L.d || L.w) * 1.04), steelM);
        roof.position.y = h + 1.2; g.add(roof);
      } else {
        const geo = L.shape === 'taper'
          ? new THREE.CylinderGeometry(L.w * 0.22, L.w * 0.55, h, 4)
          : L.shape === 'wedge' ? new THREE.CylinderGeometry(2, L.w * 0.6, h, 3)
          : new THREE.BoxGeometry(L.w, h, L.d || L.w);
        const m = new THREE.Mesh(geo, L.shape === 'taper' || L.shape === 'slab' ? glassM : stone);
        m.position.y = h / 2; if (L.shape === 'taper') m.rotation.y = Math.PI / 4;
        g.add(m);
        if (['setback-spire', 'crown', 'spire', 'setback'].includes(L.shape)) {
          const crown = new THREE.Mesh(
            L.shape === 'crown' ? new THREE.ConeGeometry(L.w * 0.34, h * 0.22, 12)
              : new THREE.CylinderGeometry(0.6, L.w * 0.2, h * 0.24, 8),
            L.shape === 'crown' ? steelM : stone);
          crown.position.y = h + h * 0.11; g.add(crown);
        }
      }
    }
    // Central Park reservoir + paths.
    const reservoir = new THREE.Mesh(new THREE.CircleGeometry(1, 28), waterMat);
    reservoir.rotation.x = -Math.PI / 2;
    reservoir.scale.set(62, 120, 1);
    reservoir.position.set((CENTRAL_PARK.minX + CENTRAL_PARK.maxX) / 2, 0.16, streetZ(96));
    world.add(reservoir);

    // Bridges: segmented walkable decks matching nycGroundHeight,
    // towers solid, suspension cables as sagging tubes.
    const bridgeTowerSolids = [];
    const bridgeMats = {
      stone, steel: steelM,
      'steel-blue': new THREE.MeshLambertMaterial({ color: 0x5a7d9c }),
      cantilever: new THREE.MeshLambertMaterial({ color: 0x8a9a8c }),
    };
    for (const b of NYC_BRIDGES) {
      const [x1, z1] = b.from; const [x2, z2] = b.to;
      const dx = x2 - x1; const dz = z2 - z1;
      const len = Math.hypot(dx, dz); const yaw = Math.atan2(dx, dz);
      const mat = bridgeMats[b.material] || steelM;
      const segments = 18;
      for (let i = 0; i < segments; i++) {
        const t = (i + 0.5) / segments;
        const sx = x1 + dx * t; const sz = z1 + dz * t;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(b.width, 1.6, len / segments + 0.6), mat);
        deck.position.set(sx, nycGroundHeight(sx, sz) - 0.8, sz);
        deck.rotation.y = yaw; world.add(deck);
      }
      for (const t of b.towers) {
        const tx = x1 + dx * t; const tz = z1 + dz * t;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(b.width + 3, b.towerH, 7), mat);
        tower.position.set(tx, b.towerH / 2 - 2, tz); tower.rotation.y = yaw; world.add(tower);
        bridgeTowerSolids.push({ x: tx, z: tz, w: b.width + 3, d: 7, rot: -yaw, solid: true });
      }
      for (const side of [-1, 1]) {
        const px = Math.cos(yaw) * side * b.width / 2; const pz = -Math.sin(yaw) * side * b.width / 2;
        const pts = [new THREE.Vector3(x1 + px, 3, z1 + pz)];
        for (const t of b.towers) pts.push(new THREE.Vector3(x1 + dx * t + px, b.towerH - 3, z1 + dz * t + pz));
        pts.push(new THREE.Vector3(x2 + px, 3, z2 + pz));
        const curve = new THREE.CatmullRomCurve3(pts);
        world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.4, 5), steelM));
      }
    }

    // Harbour islands: Ellis + Governors ground, Liberty detailed.
    const islandMat = new THREE.MeshLambertMaterial({ color: 0x6a7a5a });
    for (const [pos, rx, rz] of [[ELLIS_POS, 95, 42], [GOVERNORS_POS, 95, 70]]) {
      const island = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.12, 3, 24), islandMat);
      island.scale.set(rx, 1, rz); island.position.set(pos.x, 1, pos.z); world.add(island);
    }
    const liberty = new THREE.Group(); liberty.position.set(LIBERTY_POS.x, 3, LIBERTY_POS.z);
    const robeTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-robe.jpg');
    robeTex.wrapS = robeTex.wrapT = THREE.MirroredRepeatWrapping;
    const patina = new THREE.MeshLambertMaterial({ map: robeTex, color: 0xbfe0d4 });
    const libIsland = new THREE.Mesh(new THREE.CylinderGeometry(46, 54, 4, 24), islandMat);
    libIsland.position.y = -1; liberty.add(libIsland);
    const pedestalTex = new THREE.TextureLoader().load('/textures/god-planets/liberty-pedestal.jpg');
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(20, 26, 20),
      new THREE.MeshLambertMaterial({ map: pedestalTex }));
    pedestal.position.y = 14; liberty.add(pedestal);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 9.5, 30, 12), patina);
    robe.position.y = 42; liberty.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10), patina);
    head.position.y = 60; liberty.add(head);
    for (let i = 0; i < 7; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.55, 5.5, 6), patina);
      const a = (i / 6 - 0.5) * Math.PI * 1.15;
      spike.position.set(Math.sin(a) * 3.6, 64.5, Math.cos(a) * 1.2);
      spike.rotation.z = -a * 0.7; liberty.add(spike);
    }
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 17, 8), patina);
    arm.position.set(7.5, 63, 0); arm.rotation.z = -0.62; liberty.add(arm);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 1.2), patina);
    tablet.position.set(-6.5, 49, 2.5); tablet.rotation.z = 0.25; liberty.add(tablet);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8, 10),
      new THREE.MeshBasicMaterial({ color: 0xffb43c, transparent: true, opacity: 0.92, fog: false }));
    flame.position.set(12.6, 76, 0); liberty.add(flame);
    const flameLight = new THREE.PointLight(0xffa63c, 900, 300, 1.8);
    flameLight.position.copy(flame.position); liberty.add(flameLight);
    world.add(liberty);

    // Ferry running Battery <-> St. George past Liberty; a tug and a
    // container ship on the Narrows channel. Procedural until the
    // ferry/tug wraps return.
    const makeBoat = (hullColour, w, len, cabinH) => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, len),
        new THREE.MeshLambertMaterial({ color: hullColour }));
      hull.position.y = 1.7; boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, cabinH, len * 0.72),
        new THREE.MeshLambertMaterial({ color: 0xf2f0ea }));
      cabin.position.y = 3.4 + cabinH / 2; boat.add(cabin);
      world.add(boat); return boat;
    };
    const ferry = makeBoat(0xe8762a, 11, 34, 6);
    const tug = makeBoat(0x2c3138, 6, 15, 4);
    const ship = makeBoat(0x7a3b2e, 17, 86, 10);
    const routePoint = (route, t) => {
      const total = route.length - 1;
      const seg = Math.min(total - 1, Math.floor(t * total));
      const local = t * total - seg;
      const [ax, az] = route[seg]; const [bx, bz] = route[seg + 1];
      return { x: ax + (bx - ax) * local, z: az + (bz - az) * local, yaw: Math.atan2(bx - ax, bz - az) };
    };

    // Pedestrians + taxis (decorative life; traffic system is
    // Phase 3, pedestrians Phase 2 — attack orb kept as-is).
    const people = [];
    const peopleMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.34, 0.95, 3, 8),
      new THREE.MeshLambertMaterial({ color: 0xd8c8b0 }), 60);
    world.add(peopleMesh);
    for (let i = 0; i < 60; i++) people.push({
      x: (Math.random() - 0.5) * 420, z: 240 - Math.random() * 700,
      a: Math.random() * Math.PI * 2, sp: 1.1 + Math.random(), hp: 30, down: 0,
    });
    const taxis = [];
    const taxiMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.5, 4.6),
      new THREE.MeshLambertMaterial({ color: 0xf5b81e }), 26);
    world.add(taxiMesh);
    for (let i = 0; i < 26; i++) {
      const avenue = NYC_AVENUES[2 + (i % 8)];
      taxis.push({ lane: avenue.x + (avenue.dir || 1) * 2.4, z: 240 - Math.random() * 1200,
        sp: 9 + Math.random() * 7, dir: avenue.dir || (i % 2 ? 1 : -1) });
    }

    const player = { x: SPAWN.x, y: 1.7, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0.02, vy: 0 };
    const horseFig = buildHorseFigure(THREE); world.add(horseFig);
    let lookDrag = null;
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    const onDown = (e) => { lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const onMove = (e) => {
      if (!lookDrag || e.pointerId !== lookDrag.id) return;
      player.yaw -= (e.clientX - lookDrag.x) * 0.005;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - (e.clientY - lookDrag.y) * 0.004));
      lookDrag.x = e.clientX; lookDrag.y = e.clientY;
    };
    const onUp = () => { lookDrag = null; };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);

    if (registerFire) registerFire((profile) => {
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      let best = null, bestD = profile.rangeM || 45;
      for (const p of people) {
        if (p.down > 0) continue;
        const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
        if (d < bestD && (dx * fx + dz * fz) / (d || 1) > 0.86) { best = p; bestD = d; }
      }
      if (best) {
        best.hp -= profile.damage || 20;
        if (best.hp <= 0) { best.down = 20; best.hp = 30; }
        return { hit: true };
      }
      return { hit: false };
    });

    let raf = 0, last = performance.now(), diagAt = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      const inp = inputRef.current || { x: 0, y: 0 };
      const fly = modeRef.current === 'fly';
      const mounted = !fly && horseRef && horseRef.current.status === 'mounted';
      const zone = nycZone(player.x, player.z);
      const swimming = !fly && isWaterZone(zone) && nycGroundHeight(player.x, player.z) === 0;
      const speed = (fly ? 46 : horseSpeed(horseRef && horseRef.current, 9)) * (swimming ? 0.55 : 1);
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
      // Joystick true: right = screen right, up = forward.
      const delta = { x: (fx * inp.y + rx * inp.x) * speed * dt, z: (fz * inp.y + rz * inp.x) * speed * dt };
      const groundY = nycGroundHeight(player.x, player.z);
      const next = (!fly || player.y - groundY < 25)
        ? nycMove(player, delta, 0.4, solids)
        : { x: player.x + delta.x, z: player.z + delta.z };
      player.x = next.x; player.z = next.z;
      if (fly) player.y = Math.max(2, Math.min(420, player.y + (inp.up || 0) * 30 * dt));
      else player.y = groundY + (mounted ? HORSE_SEAT_EYE_M : swimming ? 0.95 : 1.7);
      if (horseRef) updateHorseFigure(horseFig, horseRef.current,
        { x: player.x, y: groundY, z: player.z, yaw: player.yaw,
          speed: Math.hypot(inp.x || 0, inp.y || 0) > 0.08 ? speed : 0 }, dt);
      else horseFig.visible = false;
      streamChunks(player.x, player.z);
      // Flame always rolling.
      flame.rotation.y = t * 2.6;
      flame.scale.set(1 + Math.sin(t * 7) * 0.14, 1 + Math.sin(t * 9.3) * 0.18, 1 + Math.cos(t * 6.1) * 0.14);
      flameLight.intensity = 850 + Math.sin(t * 8) * 160;
      // Harbour life.
      const ferryT = (Math.sin(t * 0.045) + 1) / 2;
      const fp = routePoint(FERRY_ROUTE, ferryT);
      ferry.position.set(fp.x, 0, fp.z);
      ferry.rotation.y = Math.cos(t * 0.045) >= 0 ? fp.yaw : fp.yaw + Math.PI;
      const tugA = t * 0.07;
      tug.position.set(-120 + Math.cos(tugA) * 150, 0, 560 + Math.sin(tugA) * 90);
      tug.rotation.y = -tugA;
      const shipT = (t * 0.008) % 1;
      const sp = routePoint(SHIP_CHANNEL, shipT);
      ship.position.set(sp.x, 0, sp.z); ship.rotation.y = sp.yaw;
      people.forEach((p, i) => {
        if (p.down > 0) p.down -= dt;
        else {
          p.x += Math.sin(p.a) * p.sp * dt; p.z += Math.cos(p.a) * p.sp * dt;
          if (Math.random() < 0.002) p.a += (Math.random() - 0.5) * 2;
          if (Math.hypot(p.x - player.x, p.z - player.z) > 340) {
            p.x = player.x + (Math.random() - 0.5) * 380; p.z = player.z - 120 - Math.random() * 260;
          }
        }
        dummy.position.set(p.x, nycGroundHeight(p.x, p.z) + (p.down > 0 ? 0.4 : 0.95), p.z);
        dummy.rotation.set(p.down > 0 ? Math.PI / 2 : 0, p.a, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        peopleMesh.setMatrixAt(i, dummy.matrix);
      });
      peopleMesh.instanceMatrix.needsUpdate = true;
      taxis.forEach((tx, i) => {
        tx.z += tx.sp * tx.dir * dt;
        if (Math.abs(tx.z - player.z) > 700) tx.z = player.z - tx.dir * 650;
        dummy.position.set(tx.lane, 0.85, tx.z);
        dummy.rotation.set(0, tx.dir > 0 ? 0 : Math.PI, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        taxiMesh.setMatrixAt(i, dummy.matrix);
      });
      taxiMesh.instanceMatrix.needsUpdate = true;
      // Local player -> world camera through the 29 deg tilt.
      const cosT = Math.cos(NYC_GRID_TILT_RAD); const sinT = Math.sin(NYC_GRID_TILT_RAD);
      camera.position.set(player.x * cosT + player.z * sinT, player.y,
        -player.x * sinT + player.z * cosT);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw + NYC_GRID_TILT_RAD;
      camera.rotation.x = player.pitch;
      if (now - diagAt > 500) {
        diagAt = now;
        const near = nearestStation(player.x, player.z);
        window.__olympusNyc = { x: player.x, z: player.z, zone, borough: boroughAt(player.x, player.z),
          solids: solids.length, chunks: chunkKey, farPending: farPending.length,
          nearestStation: near ? near.station.name : null };
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
      renderer.dispose(); mount.removeChild(el);
    };
  }, [inputRef, modeRef, combatRef, registerFire, horseRef]);
  return <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="New York City 3D" />;
}
