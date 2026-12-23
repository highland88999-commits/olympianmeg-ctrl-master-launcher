'use client';

// BritishColumbiaScene — British Columbia exact mirror (Merlin,
// Dec 22 2026). Researched first (BC-RESEARCH.md): ranges/peaks,
// highways, CN/CPKC/BC Rail + SkyTrain/West Coast Express/Rocky
// Mountaineer/VIA trains, BEC forest zones, bridges, BC Hydro dams
// + transmission, ports, parks, lakes, rivers, farms, tunnels,
// drinking-water/sewer systems, caves, ferry terminals + ships,
// train stations, city streets + address numbers, and park
// picnic-table counts (researched exact
// where published, honest estimate ranges where not — the signs
// say which). Geography lives in lib/british-columbia/geography.js:
// true lat/lon relative positions, north = -z, east = +x, scaled
// so the province is walkable/flyable. Honest scaled mirror, not
// a survey. Every surface carries a procedural texture wrap, all
// MirroredRepeatWrapping, zero bare. Sky wrap + sun + ambient
// floor, WebGL guard, solid character with backpack, grapple.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { createGrappleHost } from '@/lib/world/grapple-host';
import {
  BC_PLACES, BC_MOUNTAINS, BC_RANGES, BC_REGIONS, BC_FOREST_ZONES,
  BC_LAKES, BC_RIVERS, BC_ROADS, BC_RAILWAYS, BC_FERRIES, BC_BRIDGES,
  BC_DAMS, BC_POWER_LINES, BC_SUBSTATIONS, BC_PORTS, BC_PARKS,
  BC_FARMS, BC_LANDMARKS, BC_PORTALS, BC_TUNNELS, BC_WATER_SYSTEMS,
  BC_CAVES, BC_FERRY_TERMINALS, BC_TRAIN_STATIONS, BC_PICNIC_SITES,
  BC_STREETS, BC_ADDRESS_PLAQUES, streetPoints, streetPointAt,
  placeByName, nearestPlace, groundHeightXZ, elevationLatLon,
  unproject, forestZoneAt, forestZoneById, isLandXZ, ELEV_UNITS_PER_M,
} from '@/lib/british-columbia/geography';

// Seeded rng so the mirror builds the same every visit.
function makeRng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// Procedural texture wrap for every surface kind. MirroredRepeat.
function wrapTexture(base, accent, kind = 'fleck') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  let seed = 17;
  for (const ch of `${base}${accent}${kind}`) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 320; i++) {
    x.globalAlpha = 0.05 + rnd() * 0.18;
    x.fillStyle = rnd() < 0.55 ? accent : '#101408';
    x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  x.globalAlpha = 1;
  if (kind === 'windows') {
    for (let wy = 7; wy < 118; wy += 15) for (let wx = 7; wx < 118; wx += 15) {
      const lit = rnd();
      x.globalAlpha = lit < 0.22 ? 0.9 : 0.6;
      x.fillStyle = lit < 0.22 ? accent : '#16222e';
      x.fillRect(wx, wy, 9, 10);
    }
  } else if (kind === 'road') {
    x.globalAlpha = 0.9; x.fillStyle = accent;
    x.fillRect(60, 0, 8, 44); x.fillRect(60, 84, 8, 44);
    x.globalAlpha = 0.5; x.fillStyle = '#e8e8e8';
    x.fillRect(4, 0, 3, 128); x.fillRect(121, 0, 3, 128);
  } else if (kind === 'rail') {
    x.fillStyle = '#4a3826';
    for (let ty = 4; ty < 128; ty += 18) x.fillRect(8, ty, 112, 9);
    x.fillStyle = accent;
    x.fillRect(30, 0, 6, 128); x.fillRect(92, 0, 6, 128);
  } else if (kind === 'water') {
    x.strokeStyle = accent; x.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      x.globalAlpha = 0.25 + rnd() * 0.4;
      const wy = rnd() * 128;
      x.beginPath(); x.moveTo(rnd() * 40, wy);
      x.quadraticCurveTo(64, wy - 6 + rnd() * 12, 90 + rnd() * 38, wy); x.stroke();
    }
  } else if (kind === 'field') {
    const cols = [base, accent, '#c9a84c', '#7d9b45'];
    for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
      x.globalAlpha = 0.85; x.fillStyle = cols[(fx + fy * 2) % 4];
      x.fillRect(fx * 32, fy * 32, 32, 32);
    }
    x.globalAlpha = 0.35; x.strokeStyle = '#3a2c14';
    for (let i = 0; i <= 4; i++) {
      x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 128); x.stroke();
      x.beginPath(); x.moveTo(0, i * 32); x.lineTo(128, i * 32); x.stroke();
    }
  } else if (kind === 'container') {
    x.globalAlpha = 0.55; x.fillStyle = accent;
    for (let cx = 6; cx < 128; cx += 16) x.fillRect(cx, 0, 6, 128);
  } else if (kind === 'sky') {
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, base); g.addColorStop(0.65, accent); g.addColorStop(1, '#eaf6ff');
    x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.globalAlpha = 0.5; x.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) {
      const cx = rnd() * 128; const cy = 40 + rnd() * 70;
      x.beginPath(); x.ellipse(cx, cy, 12 + rnd() * 20, 4 + rnd() * 5, 0, 0, Math.PI * 2); x.fill();
    }
  } else if (kind === 'wood') {
    x.globalAlpha = 0.5; x.strokeStyle = accent; x.lineWidth = 2;
    for (let wy = 8; wy < 128; wy += 16) {
      x.beginPath(); x.moveTo(0, wy); x.lineTo(128, wy); x.stroke();
    }
  }
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Text label sprite. Two lines max: title + smaller sub line.
function labelSprite(text, { sub = '', scale = 1, bg = 'rgba(6,32,48,0.82)', fg = '#eaf6ff', accent = '#2dd4bf' } = {}) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = sub ? 104 : 68;
  const x = c.getContext('2d');
  const r = 26;
  x.fillStyle = bg;
  x.beginPath();
  x.roundRect(4, 4, c.width - 8, c.height - 8, r);
  x.fill();
  x.strokeStyle = accent; x.lineWidth = 4; x.stroke();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 40;
  x.font = `900 ${size}px system-ui, sans-serif`;
  while (x.measureText(text).width > c.width - 44 && size > 17) {
    size -= 2; x.font = `900 ${size}px system-ui, sans-serif`;
  }
  x.fillText(text, c.width / 2, sub ? 34 : c.height / 2 + 1);
  if (sub) {
    let s2 = 27;
    x.font = `600 ${s2}px system-ui, sans-serif`;
    x.fillStyle = '#bfe9dd';
    while (x.measureText(sub).width > c.width - 44 && s2 > 14) {
      s2 -= 2; x.font = `600 ${s2}px system-ui, sans-serif`;
    }
    x.fillText(sub, c.width / 2, 76);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: true });
  const sprite = new THREE.Sprite(mat);
  const w = 15 * scale;
  sprite.scale.set(w, (w * c.height) / c.width, 1);
  return sprite;
}


// Small address plaque sprite: "1200 Granville St" block signs.
function plaqueSprite(text) {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 76;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(24,42,28,0.92)';
  x.beginPath(); x.roundRect(3, 3, c.width - 6, c.height - 6, 16); x.fill();
  x.strokeStyle = '#f5c542'; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#fff7dd'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 40;
  x.font = `900 ${size}px system-ui, sans-serif`;
  while (x.measureText(text).width > c.width - 36 && size > 18) {
    size -= 2; x.font = `900 ${size}px system-ui, sans-serif`;
  }
  x.fillText(text, c.width / 2, c.height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, fog: true,
  }));
  sprite.scale.set(6.4, 6.4 * c.height / c.width, 1);
  return sprite;
}

export default function BritishColumbiaScene({
  inputRef, lookRef, viewRef, modeRef, undergroundRef, onPortal, onHud,
}) {
  const mountRef = useRef(null);
  const portalRef = useRef(onPortal);
  portalRef.current = onPortal;
  const hudRef = useRef(onHud);
  hudRef.current = onHud;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      mount.textContent = 'BRITISH COLUMBIA FEED LOST — WebGL unavailable on this device.';
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: 'British Columbia' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87bfe8);
    scene.fog = new THREE.Fog(0xcfe8f7, 320, 1900);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 5200);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    scene.add(new THREE.HemisphereLight(0xbfe3f7, 0x3d6b3a, 1.2));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
    sun.position.set(420, 620, 260);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xeaf6ff, 0.65)); // ambient floor: nothing fully dark
    const fill = new THREE.DirectionalLight(0x7dd3fc, 0.5);
    fill.position.set(-320, 220, -420);
    scene.add(fill);

    const rng = makeRng(20261222);
    const disposables = [];
    const track = (o) => { disposables.push(o); return o; };

    // Ground height cache (terrain math is the expensive part).
    const groundCache = new Map();
    const groundAt = (x, z) => {
      const key = `${Math.round(x / 3)},${Math.round(z / 3)}`;
      let v = groundCache.get(key);
      if (v === undefined) { v = groundHeightXZ(x, z); groundCache.set(key, v); }
      return v;
    };
    const surfAt = (x, z) => Math.max(0.35, groundAt(x, z));

    // ---- Wraps + materials (every surface, MirroredRepeat) ----
    const wraps = {
      forest: wrapTexture('#2e6b34', '#57a047'),
      rainforest: wrapTexture('#1e5c30', '#3f9e57'),
      rock: wrapTexture('#6b6f72', '#9aa0a3'),
      snow: wrapTexture('#eef4f8', '#ffffff'),
      water: wrapTexture('#1c5d8f', '#7dd3fc', 'water'),
      river: wrapTexture('#22739e', '#a5e3ff', 'water'),
      road: wrapTexture('#33373b', '#f5c542', 'road'),
      rail: wrapTexture('#5a4a38', '#c8ccd0', 'rail'),
      windows: wrapTexture('#7d8a96', '#ffd98a', 'windows'),
      house: wrapTexture('#a89880', '#6b4a2f', 'wood'),
      roof: wrapTexture('#7a4030', '#a85a40'),
      sky: wrapTexture('#3a7bd5', '#9fd0f2', 'sky'),
      cloud: wrapTexture('#ffffff', '#e8f2fa'),
      field: wrapTexture('#8aa84c', '#c9a84c', 'field'),
      container: wrapTexture('#b8542e', '#7a3418', 'container'),
      steel: wrapTexture('#8a9299', '#c8d2da', 'container'),
      concrete: wrapTexture('#a9adb0', '#7d8286'),
      barn: wrapTexture('#9e2f24', '#c8543f', 'wood'),
      sail: wrapTexture('#f2f5f7', '#d5dee6'),
      grass: wrapTexture('#4a8a3c', '#7ab85a'),
      pipe: wrapTexture('#5a7d8a', '#9fc4d4', 'container'),
      tunnelDark: wrapTexture('#14181c', '#2a3138'),
      wood: wrapTexture('#8a6a44', '#5f4726', 'wood'),
      sand: wrapTexture('#d9c48f', '#bfa96e'),
    };
    Object.values(wraps).forEach(track);
    const matCache = new Map();
    const mat = (wrapName, color = 0xffffff, opts = {}) => {
      const key = `${wrapName}|${color}|${opts.transparent ? 1 : 0}|${opts.opacity || 1}|${opts.emissive || 0}|${opts.side || 0}|${opts.depthTest === false ? 0 : 1}`;
      let m = matCache.get(key);
      if (!m) {
        m = new THREE.MeshLambertMaterial({
          map: wraps[wrapName], color, ...opts,
        });
        matCache.set(key, m); track(m);
      }
      return m;
    };

    const world = new THREE.Group();
    scene.add(world);
    const boxGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const cylGeo = track(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
    const coneGeo = track(new THREE.ConeGeometry(0.5, 1, 8));
    const ballGeo = track(new THREE.SphereGeometry(0.5, 12, 9));
    const discGeo = track(new THREE.CircleGeometry(0.5, 24));

    const addMesh = (geo, material, x, y, z, sx = 1, sy = 1, sz = 1, parent = world) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    };
    const box = (material, x, y, z, sx, sy, sz, parent) =>
      addMesh(boxGeo, material, x, y, z, sx, sy, sz, parent);
    const cyl = (material, x, y, z, sx, sy, sz, parent) =>
      addMesh(cylGeo, material, x, y, z, sx, sy, sz, parent);
    const cone = (material, x, y, z, sx, sy, sz, parent) =>
      addMesh(coneGeo, material, x, y, z, sx, sy, sz, parent);
    const ball = (material, x, y, z, sx, sy, sz, parent) =>
      addMesh(ballGeo, material, x, y, z, sx, sy, sz, parent);

    let labelCount = 0;
    const addLabel = (text, x, y, z, opts = {}) => {
      const s = labelSprite(text, opts);
      s.position.set(x, y, z);
      world.add(s);
      labelCount += 1;
      track(s.material.map); track(s.material);
      return s;
    };
    // Signpost: pole + label, standing on the ground.
    const signpost = (text, x, z, { h = 9, sub = '', scale = 0.82, accent } = {}) => {
      const g = surfAt(x, z);
      cyl(mat('wood'), x, g + h / 2, z, 0.42, h, 0.42);
      addLabel(text, x, g + h + 1.6, z, { sub, scale, accent });
      return g;
    };

    // Flat ribbon along a polyline, following the terrain.
    const ribbon = (points, width, material, { yOff = 0.22, step = 16, lateral = 0, fixedY = null } = {}) => {
      const pts = [];
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i]; const b = points[i + 1];
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        const n = Math.max(1, Math.ceil(d / step));
        for (let k = 0; k < n; k++) {
          const t = k / n;
          pts.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
        }
      }
      pts.push(points[points.length - 1]);
      const pos = []; const uv = []; const idx = [];
      let dist = 0;
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)];
        const o = pts[Math.max(i - 1, 0)];
        let dx = q.x - o.x; let dz = q.z - o.z;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        if (i > 0) dist += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
        const cx = p.x - dz * lateral; const cz = p.z + dx * lateral;
        const y = fixedY !== null ? fixedY(p.x, p.z) : surfAt(cx, cz) + yOff;
        const hw = width / 2;
        pos.push(cx - dz * hw, y, cz + dx * hw, cx + dz * hw, y, cz - dx * hw);
        uv.push(0, dist / 7, 1, dist / 7);
        if (i > 0) {
          const a = (i - 1) * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      track(geo);
      const mesh = new THREE.Mesh(geo, material);
      world.add(mesh);
      return mesh;
    };
    // Straight 3D segment (cables, pipes, booms) as a thin cylinder.
    const segment = (a, b, radius, material, parent = world) => {
      const va = new THREE.Vector3(a.x, a.y, a.z);
      const vb = new THREE.Vector3(b.x, b.y, b.z);
      const len = va.distanceTo(vb) || 0.001;
      const m = new THREE.Mesh(cylGeo, material);
      m.scale.set(radius * 2, len, radius * 2);
      m.position.copy(va).add(vb).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0), vb.sub(va).normalize(),
      );
      parent.add(m);
      return m;
    };
    const midPoint = (points) => points[Math.floor(points.length / 2)];

    // ---- Sky wrap dome + sun disc + drifting clouds ----
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(2500, 24, 14)),
      mat('sky', 0xffffff, { side: THREE.BackSide }),
    );
    skyDome.position.set(-110, 0, -20);
    world.add(skyDome);
    const sunDisc = ball(mat('sail', 0xffe9a8, { emissive: 0xffd76a }), 900, 980, -1500, 190, 190, 40);
    sunDisc.material.fog = false;
    const cloudGroup = new THREE.Group();
    world.add(cloudGroup);
    {
      const cloudMesh = new THREE.InstancedMesh(ballGeo, mat('cloud', 0xffffff, { transparent: true, opacity: 0.82 }), 90);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 90; i++) {
        dummy.position.set(-1100 + rng() * 2200, 210 + rng() * 130, -900 + rng() * 1800);
        dummy.scale.set(90 + rng() * 170, 13 + rng() * 16, 40 + rng() * 70);
        dummy.rotation.set(0, rng() * Math.PI, 0);
        dummy.updateMatrix();
        cloudMesh.setMatrixAt(i, dummy.matrix);
      }
      cloudGroup.add(cloudMesh);
    }

    // ---- Terrain: elevation displacement + forest-zone colours ----
    {
      const W = 2150; const H = 1700; const CX = -110; const CZ = -20;
      const geo = new THREE.PlaneGeometry(W, H, 196, 154);
      geo.rotateX(-Math.PI / 2);
      const posAttr = geo.attributes.position;
      const colors = new Float32Array(posAttr.count * 3);
      const col = new THREE.Color();
      const zoneCols = {};
      for (const z of BC_FOREST_ZONES) zoneCols[z.id] = new THREE.Color(z.tint);
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i) + CX;
        const z = posAttr.getZ(i) + CZ;
        const { lat, lon } = unproject(x, z);
        const elev = elevationLatLon(lat, lon);
        posAttr.setY(i, elev < 0 ? elev * ELEV_UNITS_PER_M : Math.max(0.3, elev * ELEV_UNITS_PER_M));
        if (elev < 0) col.set('#8a7a52'); // seabed under the water plane
        else if (elev > 2300) col.set('#eef4f8'); // snow caps
        else if (elev > 1650) col.set('#7d8286'); // bare rock
        else {
          col.copy(zoneCols[forestZoneAt(lat, lon, elev)] || zoneCols.rainforest);
          if (elev > 1350) col.lerp(new THREE.Color('#8a9299'), 0.45);
        }
        colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const uvAttr = geo.attributes.uv;
      for (let i = 0; i < uvAttr.count; i++) uvAttr.setXY(i, uvAttr.getX(i) * 110, uvAttr.getY(i) * 88);
      geo.computeVertexNormals();
      track(geo);
      const terrainMat = new THREE.MeshLambertMaterial({ map: wraps.forest, vertexColors: true });
      track(terrainMat);
      const terrain = new THREE.Mesh(geo, terrainMat);
      terrain.position.set(CX, 0, CZ);
      world.add(terrain);
    }

    // ---- Water plane (Pacific, straits, sounds) + lakes ----
    {
      const waterGeo = track(new THREE.PlaneGeometry(2800, 2200));
      const waterMat = mat('water', 0xbfe3ff, { transparent: true, opacity: 0.88 });
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(-110, 0.12, -20);
      const wuv = waterGeo.attributes.uv;
      for (let i = 0; i < wuv.count; i++) wuv.setXY(i, wuv.getX(i) * 160, wuv.getY(i) * 130);
      world.add(water);
    }
    for (const lake of BC_LAKES) {
      const y = Math.max(0.4, lake.elevM * ELEV_UNITS_PER_M) + 0.16;
      const disc = addMesh(discGeo, mat('river', 0xcfeaff, { transparent: true, opacity: 0.92 }),
        lake.x, y, lake.z, lake.rLon * 75.24 * 2, lake.rLat * 128 * 2, 1);
      disc.rotation.x = -Math.PI / 2;
      disc.rotation.z = lake.rot;
      addLabel(lake.name, lake.x, y + 7, lake.z, { scale: 0.72, accent: '#38bdf8' });
    }

    // ---- Rivers, highways, railways (labelled ribbons) ----
    for (const river of BC_RIVERS) {
      ribbon(river.points, river.width, mat('river', 0xd6f2ff, { side: THREE.DoubleSide }), { yOff: 0.3, step: 14 });
      const m = midPoint(river.points);
      addLabel(river.name, m.x, surfAt(m.x, m.z) + 8, m.z, { scale: 0.78, accent: '#38bdf8' });
    }
    const roadSamples = [];
    for (const road of BC_ROADS) {
      ribbon(road.points, 2.7, mat('road', 0xffffff, { side: THREE.DoubleSide }), { yOff: 0.34, step: 16 });
      const m = midPoint(road.points);
      signpost(road.name, m.x + 5, m.z + 5, { h: 8, scale: 0.8, accent: '#f5c542' });
      for (let i = 0; i < road.points.length - 1; i++) {
        const a = road.points[i]; const b = road.points[i + 1];
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        const n = Math.max(1, Math.floor(d / 15));
        for (let k = 0; k < n; k++) {
          roadSamples.push({ x: a.x + (b.x - a.x) * (k / n), z: a.z + (b.z - a.z) * (k / n) });
        }
      }
    }
    const skytrainPillars = [];
    for (const rail of BC_RAILWAYS) {
      const elevated = rail.kind === 'skytrain';
      ribbon(rail.points, elevated ? 1.9 : 1.7, mat('rail', elevated ? 0xd8ecff : 0xffffff, { side: THREE.DoubleSide }), {
        step: 12,
        yOff: 0.42,
        fixedY: elevated ? (x, z) => surfAt(x, z) + 7 : null,
      });
      if (elevated) {
        for (let i = 0; i < rail.points.length - 1; i++) {
          const a = rail.points[i]; const b = rail.points[i + 1];
          const d = Math.hypot(b.x - a.x, b.z - a.z);
          const n = Math.max(1, Math.floor(d / 11));
          for (let k = 0; k < n; k++) skytrainPillars.push({ x: a.x + (b.x - a.x) * (k / n), z: a.z + (b.z - a.z) * (k / n) });
        }
      }
      const m = midPoint(rail.points);
      addLabel(rail.train || rail.name, m.x, surfAt(m.x, m.z) + (elevated ? 15 : 10), m.z,
        { sub: rail.name, scale: 0.8, accent: '#f59e0b' });
    }
    {
      const pillars = new THREE.InstancedMesh(cylGeo, mat('concrete'), Math.max(1, skytrainPillars.length));
      const dummy = new THREE.Object3D();
      skytrainPillars.forEach((p, i) => {
        const g = surfAt(p.x, p.z);
        dummy.position.set(p.x, g + 3.5, p.z);
        dummy.scale.set(1.1, 7, 1.1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        pillars.setMatrixAt(i, dummy.matrix);
      });
      world.add(pillars);
    }

    // ---- Ferries: dotted routes + moving ships ----
    const ferryBoats = [];
    {
      const dots = [];
      for (const f of BC_FERRIES) {
        const d = Math.hypot(f.to.x - f.from.x, f.to.z - f.from.z);
        const n = Math.max(2, Math.floor(d / 7));
        for (let k = 0; k <= n; k++) {
          dots.push({ x: f.from.x + (f.to.x - f.from.x) * (k / n), z: f.from.z + (f.to.z - f.from.z) * (k / n) });
        }
        const boat = new THREE.Group();
        box(mat('sail'), 0, 1.1, 0, 3.2, 2.2, 11, boat);
        box(mat('windows', 0xd8ecff), 0, 3.1, -0.6, 2.8, 1.9, 8.4, boat);
        box(mat('container', 0x2e7db8), 0, 4.5, 2.6, 2.2, 1.2, 2.6, boat);
        cone(mat('sail'), 0, 1.1, 7.2, 3.2, 2.2, 3.4, boat).rotation.x = Math.PI / 2;
        world.add(boat);
        ferryBoats.push({ boat, route: f, phase: rng(), speed: 0.008 + rng() * 0.006 });
      }
      const dotMesh = new THREE.InstancedMesh(ballGeo, mat('sail', 0xffffff, { emissive: 0x88ccff }), dots.length);
      const dummy = new THREE.Object3D();
      dots.forEach((p, i) => {
        dummy.position.set(p.x, 0.55, p.z);
        dummy.scale.set(1.15, 0.5, 1.15);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        dotMesh.setMatrixAt(i, dummy.matrix);
      });
      world.add(dotMesh);
    }
    // Ferry terminals: dock + terminal building + route sign.
    for (const t of BC_FERRY_TERMINALS) {
      const g = surfAt(t.x, t.z);
      box(mat('concrete'), t.x, g + 0.5, t.z, 9, 1, 6);
      box(mat('windows', 0xd8ecff), t.x, g + 2.6, t.z, 7, 3.2, 4.6);
      box(mat('roof', 0x2e7db8), t.x, g + 4.6, t.z, 7.8, 0.8, 5.4);
      addLabel(t.name, t.x, g + 10.5, t.z, { sub: t.routes, scale: 0.74, accent: '#38bdf8' });
    }
    // Train stations: platform + station house + service sign.
    for (const st of BC_TRAIN_STATIONS) {
      const g = surfAt(st.x, st.z);
      box(mat('concrete'), st.x, g + 0.45, st.z, 8.4, 0.9, 3.4);
      box(mat('house'), st.x, g + 2.4, st.z - 2.6, 6.4, 3, 3);
      cone(mat('roof'), st.x, g + 4.9, st.z - 2.6, 7.6, 2, 4.2).rotation.y = Math.PI / 4;
      addLabel(st.name, st.x, g + 10, st.z, { sub: st.service, scale: 0.72, accent: '#f59e0b' });
    }

    // ---- Power grid: pylons + lines + substations ----
    {
      const pylonPts = [];
      const linePos = [];
      for (const lineDef of BC_POWER_LINES) {
        const pts = [];
        for (let i = 0; i < lineDef.points.length - 1; i++) {
          const a = lineDef.points[i]; const b = lineDef.points[i + 1];
          const d = Math.hypot(b.x - a.x, b.z - a.z);
          const n = Math.max(1, Math.floor(d / 34));
          for (let k = 0; k < n; k++) pts.push({ x: a.x + (b.x - a.x) * (k / n), z: a.z + (b.z - a.z) * (k / n) });
        }
        pts.push(lineDef.points[lineDef.points.length - 1]);
        pts.forEach((p) => pylonPts.push(p));
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i]; const b = pts[i + 1];
          const ya = surfAt(a.x, a.z) + 11; const yb = surfAt(b.x, b.z) + 11;
          linePos.push(a.x - 1.6, ya, a.z, b.x - 1.6, yb, b.z, a.x + 1.6, ya, a.z, b.x + 1.6, yb, b.z, a.x, ya + 1.4, a.z, b.x, yb + 1.4, b.z);
        }
        const m = midPoint(lineDef.points);
        addLabel(lineDef.name, m.x, surfAt(m.x, m.z) + 17, m.z, { scale: 0.72, accent: '#f5c542' });
      }
      const pylons = new THREE.InstancedMesh(coneGeo, mat('steel'), pylonPts.length);
      const arms = new THREE.InstancedMesh(boxGeo, mat('steel'), pylonPts.length);
      const dummy = new THREE.Object3D();
      pylonPts.forEach((p, i) => {
        const g = surfAt(p.x, p.z);
        dummy.position.set(p.x, g + 5.5, p.z);
        dummy.scale.set(3.4, 11, 3.4);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        pylons.setMatrixAt(i, dummy.matrix);
        dummy.position.set(p.x, g + 10.6, p.z);
        dummy.scale.set(6.4, 0.5, 0.5);
        dummy.updateMatrix();
        arms.setMatrixAt(i, dummy.matrix);
      });
      world.add(pylons); world.add(arms);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
      track(lineGeo);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x2a3138 });
      track(lineMat);
      world.add(new THREE.LineSegments(lineGeo, lineMat));
    }
    for (const name of BC_SUBSTATIONS) {
      const p = placeByName(name);
      if (!p) continue;
      const x = p.x + 13; const z = p.z + 11;
      const g = surfAt(x, z);
      box(mat('concrete'), x, g + 0.4, z, 9, 0.8, 7);
      for (let i = -1; i <= 1; i++) cyl(mat('steel', 0x9fc4d4), x + i * 2.8, g + 1.9, z, 2.1, 3, 2.1);
      addLabel(`${name} Substation`, x, g + 8.5, z, { scale: 0.66, accent: '#f5c542' });
    }

    // ---- Streetlights: lit lamps + glow pools near towns ----
    {
      const lampPts = [];
      for (const p of roadSamples) {
        const near = BC_PLACES.some((pl) => Math.hypot(pl.x - p.x, pl.z - p.z) < 58);
        if (near && lampPts.length < 720) lampPts.push(p);
      }
      for (const pl of BC_PLACES) {
        const ring = 6 + pl.tier * 2;
        for (let i = 0; i < ring; i++) {
          const a = (i / ring) * Math.PI * 2;
          lampPts.push({ x: pl.x + Math.cos(a) * (7 + pl.tier * 2.4), z: pl.z + Math.sin(a) * (7 + pl.tier * 2.4) });
        }
      }
      const poles = new THREE.InstancedMesh(cylGeo, mat('steel'), lampPts.length);
      const heads = new THREE.InstancedMesh(ballGeo, mat('sail', 0xffe9a8, { emissive: 0xffc94d }), lampPts.length);
      const glows = new THREE.InstancedMesh(discGeo,
        mat('sail', 0xffdf94, { transparent: true, opacity: 0.34 }), lampPts.length);
      const dummy = new THREE.Object3D();
      lampPts.forEach((p, i) => {
        const g = surfAt(p.x, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x + 2.1, g + 2.6, p.z);
        dummy.scale.set(0.32, 5.2, 0.32);
        dummy.updateMatrix(); poles.setMatrixAt(i, dummy.matrix);
        dummy.position.set(p.x + 2.1, g + 5.4, p.z);
        dummy.scale.set(1.05, 1.05, 1.05);
        dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
        dummy.position.set(p.x + 2.1, g + 0.48, p.z);
        dummy.scale.set(7.5, 7.5, 1);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix(); glows.setMatrixAt(i, dummy.matrix);
      });
      world.add(poles); world.add(heads); world.add(glows);
    }

    // ---- Forests: instanced trees coloured by forest zone ----
    {
      const treePts = [];
      let attempts = 0;
      while (treePts.length < 1700 && attempts < 14000) {
        attempts += 1;
        const x = -1050 + rng() * 1950;
        const z = -820 + rng() * 1620;
        if (!isLandXZ(x, z)) continue;
        const { lat, lon } = unproject(x, z);
        const elev = elevationLatLon(lat, lon);
        if (elev < 15 || elev > 1750) continue;
        if (BC_PLACES.some((pl) => Math.hypot(pl.x - x, pl.z - z) < 13)) continue;
        treePts.push({ x, z, elev, zone: forestZoneAt(lat, lon, elev) });
      }
      const canopies = new THREE.InstancedMesh(coneGeo, mat('rainforest'), treePts.length);
      const trunks = new THREE.InstancedMesh(cylGeo, mat('wood'), treePts.length);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      treePts.forEach((p, i) => {
        const g = Math.max(0.35, p.elev * ELEV_UNITS_PER_M);
        const tall = p.zone === 'rainforest' ? 1.45 : p.zone === 'ponderosa' ? 0.75 : 1;
        const h = (5.5 + rng() * 4) * tall;
        dummy.rotation.set(0, rng() * Math.PI, 0);
        dummy.position.set(p.x, g + h * 0.62, p.z);
        dummy.scale.set(3.4 + rng() * 1.6, h, 3.4 + rng() * 1.6);
        dummy.updateMatrix(); canopies.setMatrixAt(i, dummy.matrix);
        const zone = forestZoneById(p.zone);
        col.set(zone ? zone.tint : '#2e6b34').offsetHSL(0, 0, (rng() - 0.5) * 0.07);
        canopies.setColorAt(i, col);
        dummy.position.set(p.x, g + h * 0.18, p.z);
        dummy.scale.set(0.55, h * 0.4, 0.55);
        dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
      });
      world.add(canopies); world.add(trunks);
    }
    for (const zone of BC_FOREST_ZONES) {
      signpost(zone.name, zone.x, zone.z, { h: 11, sub: zone.trees, scale: 0.9, accent: '#57a047' });
    }

    // ---- Cities: instanced building clusters + signposts ----
    {
      const buildings = [];
      const roofs = [];
      const counts = { 5: 84, 4: 52, 3: 36, 2: 20, 1: 11 };
      for (const place of BC_PLACES) {
        const n = counts[place.tier] || 12;
        const spread = 4 + place.tier * 3.4;
        for (let i = 0; i < n; i++) {
          const a = rng() * Math.PI * 2;
          const r = Math.sqrt(rng()) * spread;
          const x = place.x + Math.cos(a) * r;
          const z = place.z + Math.sin(a) * r * 0.82;
          const centreBoost = 1 - r / (spread + 4);
          const h = place.tier >= 4
            ? 5 + rng() * 13 + centreBoost * (place.tier === 5 ? 19 : 11)
            : 2.6 + rng() * (2 + place.tier * 2.2);
          buildings.push({ x, z, w: 2.2 + rng() * 2.6, d: 2.2 + rng() * 2.6, h, rot: rng() * 0.6 - 0.3 });
          if (place.tier <= 2 && rng() < 0.75) roofs.push({ x, z, w: 3.4, h: h + 1.1, rot: Math.PI / 4 });
        }
      }
      const bMesh = new THREE.InstancedMesh(boxGeo, mat('windows'), buildings.length);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const palette = ['#c8d2da', '#a8b8c4', '#d8c8a8', '#9fb4a8', '#c4a894', '#8fa3b8'];
      buildings.forEach((b, i) => {
        const g = surfAt(b.x, b.z);
        dummy.position.set(b.x, g + b.h / 2, b.z);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.rotation.set(0, b.rot, 0);
        dummy.updateMatrix(); bMesh.setMatrixAt(i, dummy.matrix);
        col.set(palette[Math.floor(rng() * palette.length)]);
        bMesh.setColorAt(i, col);
      });
      world.add(bMesh);
      const rMesh = new THREE.InstancedMesh(coneGeo, mat('roof'), Math.max(1, roofs.length));
      roofs.forEach((r, i) => {
        const g = surfAt(r.x, r.z);
        dummy.position.set(r.x, g + r.h, r.z);
        dummy.scale.set(r.w, 2.2, r.w);
        dummy.rotation.set(0, r.rot, 0);
        dummy.updateMatrix(); rMesh.setMatrixAt(i, dummy.matrix);
      });
      world.add(rMesh);
    }
    for (const place of BC_PLACES) {
      const dx = place.labelDx || 0;
      const dy = place.labelDy || 0;
      signpost(place.name, place.x + dx, place.z + 9 + dy * 0.35, {
        h: 10 + place.tier * 1.6, scale: 0.86 + place.tier * 0.09, accent: '#2dd4bf',
      });
    }


    // ---- City streets + address numbers (BC_STREETS) ----
    // Street ribbons over each cluster, a named sign with its
    // number range, three block signs per street with numbers
    // rising along it ("1200 Granville St"), and instanced gold
    // building number plaques alternating odd/even sides.
    {
      const addPlaqueLabel = (text, x, y, z) => {
        const s = plaqueSprite(text);
        s.position.set(x, y, z);
        world.add(s);
        labelCount += 1;
        track(s.material.map); track(s.material);
        return s;
      };
      BC_STREETS.forEach((street, si) => {
        ribbon(streetPoints(street), street.city === 'Vancouver' ? 1.3 : 1.05,
          mat('road', 0xffffff, { side: THREE.DoubleSide }), { yOff: 0.46, step: 4 });
        const mainT = 0.3 + (si % 3) * 0.2;
        const mp = streetPointAt(street, mainT, si % 2 ? 1 : -1, 2.1);
        signpost(street.label, mp.x, mp.z, {
          h: 5.4, scale: 0.48, accent: '#f5c542',
          sub: `${street.from}–${street.to} · numbers rise ${street.rises}`,
        });
        street.blocks.forEach((block, bi) => {
          const bp = streetPointAt(street, [0.1, 0.5, 0.9][bi], bi % 2 ? 1 : -1, 1.8);
          const g = surfAt(bp.x, bp.z);
          cyl(mat('steel'), bp.x, g + 1.5, bp.z, 0.22, 3, 0.22);
          addPlaqueLabel(`${block} ${street.label}`, bp.x, g + 3.7, bp.z);
        });
      });
      const plaques = new THREE.InstancedMesh(
        boxGeo, mat('sail', 0xf5c542, { emissive: 0x8a6414 }), BC_ADDRESS_PLAQUES.length,
      );
      const dummy = new THREE.Object3D();
      BC_ADDRESS_PLAQUES.forEach((p, i) => {
        const g = surfAt(p.x, p.z);
        dummy.position.set(p.x, g + 2.1, p.z);
        dummy.scale.set(1.8, 1.1, 0.2);
        dummy.rotation.set(0, p.heading, 0);
        dummy.updateMatrix();
        plaques.setMatrixAt(i, dummy.matrix);
      });
      world.add(plaques);
    }

    // ---- Landmark buildings (bespoke silhouettes) ----
    for (const lm of BC_LANDMARKS) {
      const g = surfAt(lm.x, lm.z);
      const grp = new THREE.Group();
      grp.position.set(lm.x, g, lm.z);
      world.add(grp);
      if (lm.kind === 'sails') {
        box(mat('windows', 0xd8ecff), 0, 2.4, 0, 13, 4.8, 6, grp);
        for (let i = 0; i < 5; i++) {
          const sail = cone(mat('sail'), -5.2 + i * 2.6, 8.6, 0, 2.5, 7.6, 0.7, grp);
          sail.rotation.z = 0.16;
        }
      } else if (lm.kind === 'stadium') {
        cyl(mat('windows', 0xd8ecff), 0, 3.4, 0, 15, 6.8, 12, grp);
        ball(mat('sail'), 0, 7.4, 0, 15.4, 4.6, 12.4, grp);
        cyl(mat('steel'), 0, 11.4, 0, 0.5, 4.4, 0.5, grp);
      } else if (lm.kind === 'sphere') {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          cyl(mat('concrete'), Math.cos(a) * 2.6, 2.2, Math.sin(a) * 2.6, 0.7, 4.4, 0.7, grp);
        }
        ball(mat('steel', 0xb8d4e4), 0, 7.6, 0, 7.6, 7.6, 7.6, grp);
      } else if (lm.kind === 'tower') {
        cyl(mat('concrete'), 0, 11, 0, 2.6, 22, 2.6, grp);
        cyl(mat('windows', 0xffe9a8), 0, 23.4, 0, 6.4, 2.8, 6.4, grp);
      } else if (lm.kind === 'parliament') {
        box(mat('house', 0xe4dcc4), 0, 3.2, 0, 15, 6.4, 6, grp);
        cyl(mat('steel', 0x7d9b8a), 0, 8.4, 0, 4.6, 3.6, 4.6, grp);
        cone(mat('steel', 0x5f7d6b), 0, 12.4, 0, 5, 4.6, 5, grp);
        for (const sx of [-6.4, 6.4]) cone(mat('steel', 0x5f7d6b), sx, 8.8, 0, 2.2, 5, 2.2, grp);
      } else if (lm.kind === 'hotel') {
        box(mat('house', 0xe8e0cc), 0, 4.2, 0, 11, 8.4, 6, grp);
        cone(mat('roof', 0x4a6b5a), 0, 10.6, 0, 12, 4, 7, grp).rotation.y = Math.PI / 4;
      } else if (lm.kind === 'sculpture') {
        cyl(mat('concrete'), 0, 1, 0, 4.4, 2, 4.4, grp);
        cone(mat('sail'), 0, 7.4, 0, 3.6, 11, 1.1, grp).rotation.z = 0.2;
      } else if (lm.kind === 'statue') {
        box(mat('wood'), 0, 4.4, 0, 3.4, 8.8, 2.6, grp);
        ball(mat('wood', 0xd8b898), 0, 10.4, 0, 3, 3, 3, grp);
        box(mat('barn'), 0, 12.2, 0, 3.4, 0.8, 3.4, grp);
      } else if (lm.kind === 'bastion') {
        cyl(mat('house', 0xe4dcc4), 0, 3.6, 0, 5.4, 7.2, 5.4, grp);
        cone(mat('roof'), 0, 9.4, 0, 6.4, 4.4, 6.4, grp);
      } else if (lm.kind === 'park') {
        const disc = addMesh(discGeo, mat('grass'), 0, 0.5, 0, 26, 20, 1, grp);
        disc.rotation.x = -Math.PI / 2;
        for (let i = 0; i < 16; i++) {
          const a = rng() * Math.PI * 2; const r = 3 + rng() * 9;
          cone(mat('rainforest'), Math.cos(a) * r, 4.4, Math.sin(a) * r * 0.75, 3.6, 8.8, 3.6, grp);
        }
      }
      addLabel(lm.name, lm.x, g + 17, lm.z, { scale: 0.8, accent: '#fbbf24' });
    }

    // ---- Mountains (peak cones + snow caps) ranges + regions ----
    for (const m of BC_MOUNTAINS) {
      const g = surfAt(m.x, m.z);
      const h = m.elevM * ELEV_UNITS_PER_M;
      cone(mat('rock'), m.x, g + h * 0.32, m.z, 34, h * 0.72, 34);
      cone(mat('snow'), m.x, g + h * 0.62, m.z, 15, h * 0.42, 15);
      addLabel(m.name, m.x, g + h + 9, m.z, {
        sub: `${m.range} · ${m.elevM.toLocaleString()} m`, scale: 0.95, accent: '#e8f2fa',
      });
    }
    for (const r of BC_RANGES) {
      addLabel(r.name, r.x, surfAt(r.x, r.z) + 30, r.z, { scale: 1.25, accent: '#c8d2da' });
    }
    for (const r of BC_REGIONS) {
      const y = r.kind === 'water' ? 9 : surfAt(r.x, r.z) + 20;
      addLabel(r.name, r.x, y, r.z, {
        scale: 1.3, accent: r.kind === 'water' ? '#38bdf8' : '#57a047',
        bg: r.kind === 'water' ? 'rgba(6,42,72,0.72)' : 'rgba(8,42,24,0.72)',
      });
    }

    // ---- Bridges + George Massey tunnel portals ----
    for (const b of BC_BRIDGES) {
      const ga = surfAt(b.from.x, b.from.z); const gb = surfAt(b.to.x, b.to.z);
      const deckY = Math.max(ga, gb, 0.4) + 5.5;
      const mx = (b.from.x + b.to.x) / 2; const mz = (b.from.z + b.to.z) / 2;
      const len = Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z);
      const ang = Math.atan2(b.to.x - b.from.x, b.to.z - b.from.z);
      if (b.kind === 'tunnel') {
        for (const end of [b.from, b.to]) {
          const g = surfAt(end.x, end.z);
          box(mat('concrete'), end.x, g + 3, end.z, 8, 6, 2.4);
          const hole = addMesh(discGeo, mat('tunnelDark'), end.x, g + 2.8, end.z + (end === b.from ? -1.4 : 1.4), 5.4, 5.4, 1);
          hole.rotation.y = end === b.from ? Math.PI : 0;
        }
      } else {
        const deck = box(mat('road'), mx, deckY, mz, 3.6, 0.9, len + 7);
        deck.rotation.y = ang;
        if (b.kind === 'suspension' || b.kind === 'cable-stayed') {
          for (const t of [0.22, 0.78]) {
            const tx = b.from.x + (b.to.x - b.from.x) * t;
            const tz = b.from.z + (b.to.z - b.from.z) * t;
            cyl(mat('steel', 0x3f7d5a), tx, deckY + 6, tz, 1.1, 17, 1.1);
            segment({ x: tx, y: deckY + 14.4, z: tz }, { x: b.from.x, y: deckY + 0.6, z: b.from.z }, 0.14, mat('steel'));
            segment({ x: tx, y: deckY + 14.4, z: tz }, { x: mx, y: deckY + 0.6, z: mz }, 0.14, mat('steel'));
            segment({ x: tx, y: deckY + 14.4, z: tz }, { x: b.to.x, y: deckY + 0.6, z: b.to.z }, 0.14, mat('steel'));
          }
        } else if (b.kind === 'arch') {
          const arch = new THREE.Mesh(track(new THREE.TorusGeometry(Math.max(4, len / 2), 0.55, 8, 20, Math.PI)), mat('steel', 0xd8b84a));
          arch.position.set(mx, deckY, mz);
          arch.rotation.y = ang + Math.PI / 2;
          world.add(arch);
        } else {
          for (const t of [0.15, 0.5, 0.85]) {
            const tx = b.from.x + (b.to.x - b.from.x) * t;
            const tz = b.from.z + (b.to.z - b.from.z) * t;
            box(mat('steel', 0x8a5a3a), tx, deckY + 2.6, tz, 4.4, 5.2, 0.7).rotation.y = ang;
          }
        }
      }
      addLabel(b.name, mx, deckY + 13, mz, { sub: b.note, scale: 0.78, accent: '#7dd3fc' });
    }

    // ---- Dams (wall + powerhouse + reservoir label) ----
    for (const d of BC_DAMS) {
      const g = surfAt(d.x, d.z);
      box(mat('concrete'), d.x, g + 4.4, d.z, 17, 8.8, 3.6);
      box(mat('windows', 0xd8ecff), d.x + 6, g + 2.2, d.z + 4.4, 8, 4.4, 5);
      const pool = addMesh(discGeo, mat('river', 0xcfeaff, { transparent: true, opacity: 0.9 }),
        d.x, g + 8.2, d.z - 13, 30, 17, 1);
      pool.rotation.x = -Math.PI / 2;
      addLabel(d.name, d.x, g + 17, d.z, {
        sub: d.mw > 0 ? `${d.mw.toLocaleString()} MW · ${d.reservoir}` : d.reservoir,
        scale: 0.82, accent: '#f5c542',
      });
    }

    // ---- Ports: quay, cranes, containers, ship ----
    for (const p of BC_PORTS) {
      const g = Math.max(0.5, surfAt(p.x, p.z));
      box(mat('concrete'), p.x, g + 0.6, p.z, 20, 1.2, 11);
      for (let i = 0; i < 3; i++) {
        const cx = p.x - 7 + i * 7;
        for (const s of [-2.6, 2.6]) cyl(mat('steel', 0xd86a2e), cx + s, g + 6, p.z - 2, 0.8, 12, 0.8);
        segment({ x: cx, y: g + 12, z: p.z - 2 }, { x: cx, y: g + 13.4, z: p.z + 8 }, 0.4, mat('steel', 0xd86a2e));
      }
      const contCols = [0xb8542e, 0x2e7db8, 0x3f9e57, 0xc9a84c];
      for (let i = 0; i < 14; i++) {
        box(mat('container', contCols[i % 4]),
          p.x - 8 + rng() * 16, g + 2 + Math.floor(rng() * 3) * 1.9, p.z - 4 + rng() * 5,
          4.6, 1.9, 2.1);
      }
      const ship = new THREE.Group();
      ship.position.set(p.x + 4, 0.4, p.z + 13);
      ship.rotation.y = 0.5 + rng() * 0.6;
      world.add(ship);
      box(mat('container', 0x33424e), 0, 1.8, 0, 5.4, 3.6, 24, ship);
      cone(mat('container', 0x33424e), 0, 1.8, 15.4, 5.4, 3.6, 7, ship).rotation.x = Math.PI / 2;
      box(mat('sail'), 0, 5.6, -8.6, 4.6, 4.2, 4.4, ship);
      for (let i = 0; i < 6; i++) {
        box(mat('container', contCols[i % 4]), (i % 2 ? 1.3 : -1.3), 4.6 + Math.floor(i / 2) * 1.9, 1 + (i % 3) * 3.4, 2.4, 1.9, 3.2, ship);
      }
      addLabel(p.name, p.x, g + 19, p.z, { sub: p.note, scale: 0.82, accent: '#38bdf8' });
    }

    // ---- Parks: green disc + ring + sign ----
    for (const park of BC_PARKS) {
      const g = surfAt(park.x, park.z);
      const disc = addMesh(discGeo, mat('grass', 0xbfe8a8, { transparent: true, opacity: 0.55 }),
        park.x, g + 0.55, park.z, 44, 34, 1);
      disc.rotation.x = -Math.PI / 2;
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(19, 0.4, 6, 36)), mat('grass', 0x2e7d46));
      ring.position.set(park.x, g + 0.7, park.z);
      ring.rotation.x = Math.PI / 2;
      world.add(ring);
      signpost(park.name, park.x, park.z, {
        h: 10, sub: park.kind === 'national' ? 'National park' : 'Provincial park', scale: 0.86, accent: '#57a047',
      });
    }

    // ---- Farms: field patchwork + red barn + silo ----
    for (const farm of BC_FARMS) {
      const g = surfAt(farm.x, farm.z);
      const field = addMesh(track(new THREE.PlaneGeometry(34, 26)), mat('field'), farm.x, g + 0.5, farm.z, 1, 1, 1);
      field.rotation.x = -Math.PI / 2;
      field.rotation.z = rng() * 0.8;
      box(mat('barn'), farm.x + 6, g + 2.6, farm.z + 4, 6.4, 5.2, 5);
      cone(mat('roof'), farm.x + 6, g + 6.8, farm.z + 4, 7.6, 3.2, 6.2).rotation.y = Math.PI / 4;
      cyl(mat('steel', 0xd8dee2), farm.x + 11, g + 4.4, farm.z + 4, 2.6, 8.8, 2.6);
      if (farm.crop === 'orchard') {
        for (let i = 0; i < 12; i++) {
          ball(mat('grass', 0x3f9e57), farm.x - 12 + (i % 4) * 5, g + 2, farm.z - 8 + Math.floor(i / 4) * 5, 3, 3.4, 3);
        }
      }
      addLabel(farm.name, farm.x, g + 13, farm.z, { scale: 0.8, accent: '#c9a84c' });
    }

    // ---- Picnic tables + pentagon benches (researched counts) ----
    // Visual cluster mirrors the researched/estimated count; the
    // sign carries the number and says researched vs estimate.
    // Pentagon benches are sittable: tap one to sit (Atlantis style).
    const benchSpots = [];
    {
      const tablePts = [];
      for (const site of BC_PICNIC_SITES) {
        const count = site.exact ? site.tables : Math.round((site.tablesMin + site.tablesMax) / 2);
        const cols = Math.ceil(Math.sqrt(count));
        for (let i = 0; i < count; i++) {
          tablePts.push({
            x: site.x + (i % cols - cols / 2) * 3.1 + (rng() - 0.5),
            z: site.z + (Math.floor(i / cols) - cols / 2) * 3.1 + (rng() - 0.5),
            rot: rng() * Math.PI,
          });
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          benchSpots.push({
            x: site.x + Math.cos(a) * 6.4, z: site.z + Math.sin(a) * 6.4,
            rot: -a + Math.PI / 2, site: site.name,
          });
        }
        const g = surfAt(site.x, site.z);
        addLabel(site.label, site.x, g + 11, site.z, {
          sub: site.exact ? 'day-use picnic tables' : 'no exact count published — honest range',
          scale: 0.78, accent: site.exact ? '#57a047' : '#c9a84c',
        });
      }
      const tops = new THREE.InstancedMesh(boxGeo, mat('wood'), tablePts.length);
      const seats = new THREE.InstancedMesh(boxGeo, mat('wood', 0xb08a5a), tablePts.length * 2);
      const dummy = new THREE.Object3D();
      tablePts.forEach((p, i) => {
        const g = surfAt(p.x, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.position.set(p.x, g + 1.05, p.z);
        dummy.scale.set(2.4, 0.22, 1.25);
        dummy.updateMatrix(); tops.setMatrixAt(i, dummy.matrix);
        for (let s = 0; s < 2; s++) {
          const off = s === 0 ? -0.95 : 0.95;
          dummy.position.set(p.x + Math.sin(p.rot) * off, g + 0.62, p.z + Math.cos(p.rot) * off);
          dummy.scale.set(2.4, 0.18, 0.42);
          dummy.updateMatrix(); seats.setMatrixAt(i * 2 + s, dummy.matrix);
        }
      });
      tops.name = 'picnic-tables';
      world.add(tops); world.add(seats);
      var picnicTops = tops;
      const benches = new THREE.InstancedMesh(boxGeo, mat('wood', 0xc9a06a), benchSpots.length);
      benchSpots.forEach((b, i) => {
        const g = surfAt(b.x, b.z);
        b.y = g + 0.72;
        dummy.position.set(b.x, b.y, b.z);
        dummy.scale.set(3.1, 0.34, 0.95);
        dummy.rotation.set(0, b.rot, 0);
        dummy.updateMatrix(); benches.setMatrixAt(i, dummy.matrix);
      });
      benches.name = 'pentagon-benches';
      world.add(benches);
      var picnicBenches = benches;
    }

    // ---- Tunnel portals in the mountains + caves ----
    const underground = new THREE.Group();
    underground.visible = false;
    world.add(underground);
    const underMat = (color) => mat('pipe', color, { transparent: true, opacity: 0.85, depthTest: false });
    for (const t of BC_TUNNELS) {
      const g = surfAt(t.x, t.z);
      box(mat('rock'), t.x, g + 3.4, t.z - 2.2, 10.5, 6.8, 4.4);
      const arch = new THREE.Mesh(track(new THREE.TorusGeometry(3.1, 0.55, 8, 18, Math.PI)), mat('concrete'));
      arch.position.set(t.x, g + 0.4, t.z + 0.2);
      world.add(arch);
      const hole = addMesh(discGeo, mat('tunnelDark'), t.x, g + 2.4, t.z + 0.15, 5.6, 5.6, 1);
      hole.rotation.y = 0;
      box(mat(t.kind === 'rail' || t.kind === 'skytrain' ? 'rail' : 'road'),
        t.x, g + 0.32, t.z + 5.5, 3.4, 0.5, 11);
      addLabel(t.name, t.x, g + 12.5, t.z, {
        sub: t.lengthKm > 0 ? `${t.lengthKm} km · ${t.note}` : t.note, scale: 0.76, accent: '#c8d2da',
      });
      // Underground bore: glowing tube running into the mountain.
      const boreLen = 16 + Math.min(46, (t.lengthKm || 1) * 5);
      segment(
        { x: t.x, y: g + 2.2, z: t.z },
        { x: t.x + boreLen * 0.45, y: g - 3.5, z: t.z - boreLen },
        1.5, underMat(t.kind === 'water' || t.kind === 'hydro' ? 0x38bdf8 : 0xf5c542), underground,
      );
    }
    for (const cave of BC_CAVES) {
      const g = surfAt(cave.x, cave.z);
      ball(mat('rock'), cave.x, g + 2.6, cave.z - 1.6, 9.5, 6.4, 6);
      const mouth = addMesh(discGeo, mat('tunnelDark'), cave.x, g + 2.1, cave.z + 1.5, 4.2, 4.6, 1);
      mouth.rotation.y = 0;
      signpost(cave.name, cave.x + 4.5, cave.z + 3.5, { h: 7.5, sub: cave.note, scale: 0.74, accent: '#b08a5a' });
      segment(
        { x: cave.x, y: g + 1.8, z: cave.z },
        { x: cave.x - 7, y: g - 4.5, z: cave.z - 13 },
        1.1, underMat(0xb08a5a), underground,
      );
    }

    // ---- Drinking water + sewer plants, reservoirs, outfalls ----
    const van = placeByName('Vancouver');
    for (const w of BC_WATER_SYSTEMS) {
      const g = surfAt(w.x, w.z);
      if (w.kind === 'reservoir') {
        const disc = addMesh(discGeo, mat('river', 0xcfeaff, { transparent: true, opacity: 0.92 }),
          w.x, g + 1.2, w.z, 17, 12, 1);
        disc.rotation.x = -Math.PI / 2;
        box(mat('concrete'), w.x, g + 2.4, w.z + 6.4, 15, 4.8, 2.6);
      } else if (w.kind === 'outfall') {
        segment({ x: w.x + 7, y: g + 1.2, z: w.z }, { x: w.x - 9, y: 0.5, z: w.z }, 0.85, mat('pipe'));
        ball(mat('container', 0xd86a2e), w.x - 10, 0.8, w.z, 1.7, 1.7, 1.7);
      } else if (w.kind === 'water-tunnel') {
        box(mat('concrete'), w.x, g + 2, w.z, 7, 4, 5);
      } else {
        // Treatment / wastewater plant: round clarifier tanks.
        for (let i = 0; i < 3; i++) {
          cyl(mat('concrete'), w.x - 5 + i * 5, g + 1.3, w.z, 4.4, 2.6, 4.4);
          cyl(mat('river', 0x9fd8c9), w.x - 5 + i * 5, g + 2.75, w.z, 3.9, 0.3, 3.9);
        }
        box(mat('windows', 0xd8ecff), w.x, g + 2.6, w.z + 5.4, 9, 5.2, 4.4);
      }
      addLabel(w.name, w.x, g + 12, w.z, { sub: w.note, scale: 0.74, accent: '#38bdf8' });
      // Underground pipes: reservoirs feed the city, sewers leave it.
      if (w.kind === 'reservoir' || w.kind === 'treatment' || w.kind === 'water-tunnel') {
        segment(
          { x: w.x, y: g - 2.5, z: w.z },
          { x: van.x, y: surfAt(van.x, van.z) - 2.5, z: van.z },
          0.9, underMat(0x38bdf8), underground,
        );
      } else if (w.kind === 'wastewater' || w.kind === 'outfall') {
        segment(
          { x: van.x, y: surfAt(van.x, van.z) - 4.5, z: van.z },
          { x: w.x, y: g - 3.5, z: w.z },
          0.9, underMat(0xa8763e), underground,
        );
      }
    }
    underground.traverse((o) => { o.renderOrder = 6; });

    // ---- Trains moving on every rail line ----
    const trains = [];
    const trainCols = { cn: 0xd83a2e, cpkc: 0x8a1f2e, bcrail: 0x2e7db8, wce: 0x6b4a9e, skytrain: 0x3a7bd5 };
    for (const rail of BC_RAILWAYS) {
      const grp = new THREE.Group();
      world.add(grp);
      const colr = trainCols[rail.kind] || 0x33424e;
      box(mat('container', colr), 0, 1.7, 3.4, 2.5, 3, 6.4, grp);
      box(mat('windows', 0xd8ecff), 0, 3.1, 4.6, 2.3, 1.1, 2.6, grp);
      for (let i = 0; i < 3; i++) {
        box(mat('windows', i === 1 ? 0xf5e6c8 : 0xd8ecff), 0, 1.8, -2.6 - i * 6.2, 2.4, 3.1, 5.6, grp);
      }
      const label = labelSprite(rail.train || rail.name, { scale: 0.66, accent: '#f59e0b' });
      label.position.set(0, 7.6, 0);
      grp.add(label);
      labelCount += 1;
      track(label.material.map); track(label.material);
      const segs = [];
      let total = 0;
      for (let i = 0; i < rail.points.length - 1; i++) {
        const a = rail.points[i]; const b = rail.points[i + 1];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        segs.push({ a, b, len, start: total });
        total += len;
      }
      trains.push({
        grp, segs, total, elevated: rail.kind === 'skytrain',
        phase: rng(), speed: rail.kind === 'skytrain' ? 26 : 15 + rng() * 7,
      });
    }
    const pointAlong = (train, dist) => {
      const d = Math.max(0, Math.min(train.total, dist));
      const seg = train.segs.find((s) => d <= s.start + s.len) || train.segs[train.segs.length - 1];
      const t = seg.len ? (d - seg.start) / seg.len : 0;
      return {
        x: seg.a.x + (seg.b.x - seg.a.x) * t,
        z: seg.a.z + (seg.b.z - seg.a.z) * t,
        dx: seg.b.x - seg.a.x, dz: seg.b.z - seg.a.z,
      };
    };

    // ---- Solid character with backpack ----
    const character = new THREE.Group();
    world.add(character);
    const torso = box(mat('container', 0x2e7db8), 0, 1.65, 0, 1.15, 1.5, 0.72, character);
    ball(mat('house', 0xd8b898), 0, 2.95, 0, 0.92, 0.92, 0.92, character);
    cone(mat('barn', 0x2e7d46), 0, 3.55, 0, 1.05, 0.62, 1.05, character);
    const backpack = box(mat('container', 0xd86a2e), 0, 1.78, -0.62, 0.95, 1.35, 0.5, character);
    box(mat('sail', 0xf5c542), 0, 2.05, -0.9, 0.6, 0.5, 0.14, character);
    const legL = box(mat('container', 0x33424e), -0.3, 0.55, 0, 0.42, 1.1, 0.46, character);
    const legR = box(mat('container', 0x33424e), 0.3, 0.55, 0, 0.42, 1.1, 0.46, character);
    const armL = box(mat('container', 0x2e7db8), -0.78, 1.7, 0, 0.34, 1.25, 0.38, character);
    const armR = box(mat('container', 0x2e7db8), 0.78, 1.7, 0, 0.34, 1.25, 0.38, character);
    void torso; void backpack;

    // ---- Portals out (ring around the Vancouver spawn) ----
    const spawn = { x: van.x, z: van.z + 30 };
    const portalMeshes = [];
    const portalDefs = BC_PORTALS.map((p, i) => {
      const ang = [-1.05, 1.05, Math.PI][i];
      return { ...p, x: spawn.x + Math.sin(ang) * 46, z: spawn.z - Math.cos(ang) * 46 };
    });
    const portalCols = [0xfbbf24, 0x5eead4, 0x7dd3fc];
    portalDefs.forEach((p, i) => {
      const g = surfAt(p.x, p.z);
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(4.6, 0.5, 10, 32)),
        mat('steel', portalCols[i], { emissive: portalCols[i] }));
      ring.position.set(p.x, g + 5.4, p.z);
      world.add(ring);
      const disc = addMesh(discGeo,
        mat('water', portalCols[i], { transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
        p.x, g + 5.4, p.z, 8.6, 8.6, 1);
      disc.userData.portal = p;
      portalMeshes.push(disc);
      addLabel(p.label, p.x, g + 12.6, p.z, { scale: 0.9, accent: '#fbbf24' });
      p.y = g;
    });

    // ---- Player state + grapple host ----
    const player = {
      x: spawn.x, z: spawn.z, y: surfAt(spawn.x, spawn.z), vy: 0,
      yaw: 0, grounded: true, sitting: null, walkPhase: 0,
    };
    let notice = '';
    let grapple = null;
    try {
      grapple = createGrappleHost({
        world: 'british-columbia',
        THREE, scene, camera, domElement: renderer.domElement, ropeParent: world,
        eyeHeight: 2.7,
        getWalker: () => ({ x: player.x, y: player.y, z: player.z }),
        setWalker: (w) => {
          player.x = w.x; player.z = w.z; player.y = w.y;
          player.vy = 0; player.sitting = null;
        },
        groundYAt: (x, z) => surfAt(x, z),
        canUse: () => (modeRef && modeRef.current === 'fly' ? '🪝 Not while flying.' : true),
        onNotice: (msg) => { notice = msg; },
      });
    } catch { grapple = null; }

    // Tap: portal discs + picnic benches/tables (sit).
    const raycaster = new THREE.Raycaster();
    let downAt = null;
    const onPointerDown = (e) => { downAt = { x: e.clientX, y: e.clientY }; };
    const onPointerUp = (e) => {
      if (!downAt) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      downAt = null;
      if (moved > 9) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const portalHit = raycaster.intersectObjects(portalMeshes, false)[0];
      if (portalHit && portalHit.distance < 90) {
        portalRef.current(portalHit.object.userData.portal);
        return;
      }
      const sitTargets = [picnicBenches, picnicTops].filter(Boolean);
      const sitHit = raycaster.intersectObjects(sitTargets, false)[0];
      if (sitHit && sitHit.distance < 70) {
        const p = sitHit.point;
        player.x = p.x; player.z = p.z;
        player.y = surfAt(p.x, p.z) + 0.95;
        player.vy = 0;
        player.sitting = { x: p.x, z: p.z };
        notice = 'Sitting at a picnic bench — move to stand.';
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let lastJump = (inputRef.current && inputRef.current.jump) || 0;
    let portalCooldownUntil = 0;
    let hudAt = 0;
    let raf = 0;
    let last = performance.now();
    const clockStart = last;

    const animate = (now) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - clockStart) / 1000;
      const input = inputRef.current || { x: 0, y: 0 };
      const look = lookRef.current || { yaw: 0, pitch: 0.32 };
      const mode = modeRef && modeRef.current === 'fly' ? 'fly' : 'walk';
      underground.visible = Boolean(undergroundRef && undergroundRef.current);

      // Movement, true to the look direction.
      const mag = Math.hypot(input.x || 0, input.y || 0);
      const grappling = grapple && grapple.ownsWalker && grapple.ownsWalker();
      if (mag > 0.08 && player.sitting) { player.sitting = null; notice = ''; }
      if (!grappling && !player.sitting && mag > 0.04) {
        const speed = mode === 'fly' ? 115 : 31;
        const sin = Math.sin(look.yaw); const cos = Math.cos(look.yaw);
        const moveX = (input.x * cos - input.y * sin);
        const moveZ = (-input.x * sin - input.y * cos);
        const norm = Math.max(1, mag);
        player.x += (moveX / norm) * speed * dt * Math.min(1, mag + 0.25);
        player.z += (moveZ / norm) * speed * dt * Math.min(1, mag + 0.25);
        player.yaw = Math.atan2(moveX, moveZ);
        player.walkPhase += dt * (mode === 'fly' ? 2 : 9);
      }
      const groundY = surfAt(player.x, player.z);
      if (mode === 'fly') {
        const up = (input.up ? 1 : 0) - (input.down ? 1 : 0);
        player.y += up * 58 * dt;
        player.y = Math.max(groundY, Math.min(420, player.y));
        player.vy = 0; player.grounded = player.y <= groundY + 0.01;
      } else if (!player.sitting) {
        if (input.jump !== undefined && input.jump !== lastJump) {
          lastJump = input.jump;
          if (player.grounded) { player.vy = 10.5; player.grounded = false; }
        }
        player.vy -= 23 * dt;
        player.y += player.vy * dt;
        if (player.y <= groundY) { player.y = groundY; player.vy = 0; player.grounded = true; }
        else player.grounded = false;
      }
      if (grapple) grapple.step(dt);

      // Character pose (solid, backpack on, limbs swing).
      character.position.set(player.x, player.y, player.z);
      character.rotation.y = player.yaw;
      const swing = player.sitting ? 0 : Math.sin(player.walkPhase) * (mag > 0.04 ? 0.65 : 0.04);
      legL.rotation.x = player.sitting ? -1.35 : swing;
      legR.rotation.x = player.sitting ? -1.35 : -swing;
      armL.rotation.x = -swing * 0.8;
      armR.rotation.x = swing * 0.8;
      const first = viewRef && viewRef.current === 'first';
      character.visible = !first;

      // Camera: user-look persistent, 1st / 3rd person.
      const pitch = Math.max(-0.15, Math.min(1.15, look.pitch || 0.32));
      const fx = -Math.sin(look.yaw); const fz = -Math.cos(look.yaw);
      if (first) {
        camera.position.set(player.x, player.y + 2.7, player.z);
        camera.lookAt(player.x + fx * 30, player.y + 2.7 - Math.sin(pitch) * 22, player.z + fz * 30);
      } else {
        const dist = 16;
        camera.position.set(
          player.x - fx * Math.cos(pitch) * dist,
          player.y + 3.2 + Math.sin(pitch) * dist,
          player.z - fz * Math.cos(pitch) * dist,
        );
        camera.lookAt(player.x + fx * 9, player.y + 2.4, player.z + fz * 9);
      }

      // Trains + ferries + clouds.
      for (const train of trains) {
        const span = train.total * 2;
        const travelled = (t * train.speed + train.phase * span) % span;
        const dist = travelled < train.total ? travelled : span - travelled;
        const dir = travelled < train.total ? 1 : -1;
        const p = pointAlong(train, dist);
        const y = surfAt(p.x, p.z) + (train.elevated ? 7.4 : 0.75);
        train.grp.position.set(p.x, y, p.z);
        train.grp.rotation.y = Math.atan2(p.dx * dir, p.dz * dir);
      }
      for (const f of ferryBoats) {
        const cycle = (t * f.speed + f.phase) % 2;
        const k = cycle < 1 ? cycle : 2 - cycle;
        const dir = cycle < 1 ? 1 : -1;
        const x = f.route.from.x + (f.route.to.x - f.route.from.x) * k;
        const z = f.route.from.z + (f.route.to.z - f.route.from.z) * k;
        f.boat.position.set(x, 0.35 + Math.sin(t * 1.6 + f.phase * 9) * 0.16, z);
        f.boat.rotation.y = Math.atan2((f.route.to.x - f.route.from.x) * dir, (f.route.to.z - f.route.from.z) * dir);
      }
      cloudGroup.position.x = Math.sin(t * 0.008) * 60;

      // Portal walk-through.
      if (now > portalCooldownUntil) {
        for (const p of portalDefs) {
          if (Math.hypot(player.x - p.x, player.z - p.z) < 4.6 && Math.abs(player.y - p.y) < 7) {
            portalCooldownUntil = now + 4000;
            portalRef.current(p);
            break;
          }
        }
      }

      // HUD (throttled).
      if (now - hudAt > 380) {
        hudAt = now;
        const near = nearestPlace(player.x, player.z);
        let nearestPortal = null; let nearestDist = Infinity;
        for (const p of portalDefs) {
          const d = Math.hypot(player.x - p.x, player.z - p.z);
          if (d < nearestDist) { nearestDist = d; nearestPortal = p.label; }
        }
        hudRef.current({
          x: player.x, z: player.z, y: player.y, lookYaw: look.yaw, mode,
          nearestPlace: near.place.name, nearestKm: Math.round(near.distKm),
          nearestPortal, portalDist: Math.round(nearestDist),
          sitting: Boolean(player.sitting), notice,
          underground: underground.visible,
        });
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    window.__britishColumbia = {
      ready: true,
      counts: {
        places: BC_PLACES.length, labels: labelCount,
        tunnels: BC_TUNNELS.length, stations: BC_TRAIN_STATIONS.length,
        terminals: BC_FERRY_TERMINALS.length, picnicSites: BC_PICNIC_SITES.length,
        streets: BC_STREETS.length, addressPlaques: BC_ADDRESS_PLAQUES.length,
        trains: trains.length, ferries: ferryBoats.length,
      },
      portals: portalDefs.map((p) => ({ label: p.label, route: p.route, x: p.x, z: p.z })),
      player: () => ({ x: player.x, y: player.y, z: player.z }),
      teleport: (x, z) => { player.x = x; player.z = z; player.y = surfAt(x, z); player.sitting = null; },
    };

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      if (grapple && grapple.dispose) grapple.dispose();
      if (window.__britishColumbia) delete window.__britishColumbia;
      guard.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      disposables.forEach((d) => { if (d && d.dispose) d.dispose(); });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // Scene builds once; refs carry live input/look/mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      aria-label="British Columbia exact mirror 3D world"
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#87bfe8' }}
    />
  );
}
