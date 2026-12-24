'use client';

// New York Without Renewal scene (Merlin, Dec 22 2026): Manhattan
// mirrored — avenues/streets grid, Hudson + East River, Central
// Park, Times Square, Empire State + Chrysler silhouettes, harbor
// with the Statue — but the waste plants grew too big, garbage
// overruns the streets, pollution sits at street level. Every
// object/problem labelled with signs. Timeline 100->10,000 years
// worsens it. Labelled simulation, not a forecast. All materials
// MirroredRepeatWrapping, zero bare, ambient floor lighting.

import { useEffect, useRef } from 'react';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { NYC_ZONES, nycPortals, nycState, nycTimeline } from '@/lib/renewal/new-york-without';

// Every surface in the city carries its own texture wrap —
// windows on towers, lane paint + cracks on roads, debris flecks
// on water, trash fragments on piles, hazard stripes on plants,
// static on dead screens, tile in the subway, print on flying
// paper, corrugation on cardboard. All MirroredRepeatWrapping.
function wrapTexture(base, accent, glyph, kind = 'grime') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  let seed = 7;
  for (const ch of `${base}${accent}${kind}`) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  // grime speckle + streaks under every pattern
  for (let i = 0; i < 260; i++) {
    x.globalAlpha = 0.05 + rnd() * 0.16;
    x.fillStyle = rnd() < 0.5 ? accent : '#120d08';
    x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  for (let i = 0; i < 14; i++) {
    x.globalAlpha = 0.05 + rnd() * 0.1; x.strokeStyle = '#120d08'; x.lineWidth = 1 + rnd() * 2;
    const sx = rnd() * 128;
    x.beginPath(); x.moveTo(sx, rnd() * 40); x.lineTo(sx + (rnd() - 0.5) * 8, 128); x.stroke();
  }
  x.globalAlpha = 1;
  if (kind === 'windows') {
    for (let wy = 8; wy < 120; wy += 16) for (let wx = 8; wx < 120; wx += 16) {
      const lit = rnd();
      x.globalAlpha = lit < 0.16 ? 0.85 : 0.55;
      x.fillStyle = lit < 0.16 ? accent : '#14100c';
      x.fillRect(wx, wy, 9, 11);
    }
  } else if (kind === 'road') {
    x.globalAlpha = 0.75; x.fillStyle = accent;
    for (let y = 4; y < 128; y += 32) x.fillRect(60, y, 8, 18);
    x.globalAlpha = 0.5; x.strokeStyle = '#0c0c0e'; x.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      x.beginPath(); let cx = rnd() * 128; let cy = rnd() * 128; x.moveTo(cx, cy);
      for (let j = 0; j < 4; j++) { cx += (rnd() - 0.5) * 30; cy += rnd() * 22; x.lineTo(cx, cy); }
      x.stroke();
    }
    for (let i = 0; i < 40; i++) { // litter ground into the asphalt
      x.globalAlpha = 0.5 + rnd() * 0.5;
      x.fillStyle = ['#d8d2c4', '#7ab8c9', '#c9a86a', '#9ab87a'][i % 4];
      x.fillRect(rnd() * 128, rnd() * 128, 2 + rnd() * 5, 1 + rnd() * 3);
    }
  } else if (kind === 'water') {
    x.strokeStyle = accent; x.lineWidth = 2;
    for (let y = 8; y < 128; y += 14) {
      x.globalAlpha = 0.28;
      x.beginPath();
      for (let wx = 0; wx <= 128; wx += 8) x.lineTo(wx, y + Math.sin(wx * 0.22 + y) * 2.4);
      x.stroke();
    }
    for (let i = 0; i < 46; i++) { // floating debris flecks
      x.globalAlpha = 0.55 + rnd() * 0.45;
      x.fillStyle = ['#d8d2c4', '#c9a86a', '#9ab87a', '#b87a8a'][i % 4];
      x.fillRect(rnd() * 128, rnd() * 128, 2 + rnd() * 6, 1 + rnd() * 3);
    }
  } else if (kind === 'trash') {
    for (let i = 0; i < 130; i++) {
      x.globalAlpha = 0.5 + rnd() * 0.5;
      x.fillStyle = ['#d8d2c4', '#7ab8c9', '#c9a86a', '#65a30d', '#b87a8a', '#8a5a24'][i % 6];
      x.save(); x.translate(rnd() * 128, rnd() * 128); x.rotate(rnd() * Math.PI);
      x.fillRect(-4, -2, 3 + rnd() * 8, 2 + rnd() * 4); x.restore();
    }
  } else if (kind === 'hazard') {
    x.globalAlpha = 0.8; x.fillStyle = accent;
    for (let i = -128; i < 256; i += 36) {
      x.beginPath(); x.moveTo(i, 128); x.lineTo(i + 18, 128); x.lineTo(i + 128 + 18, 0); x.lineTo(i + 128, 0); x.fill();
    }
    x.globalAlpha = 0.9; x.fillStyle = '#1c130c';
    [[10, 10], [118, 10], [10, 118], [118, 118]].forEach(([rx, ry]) => {
      x.beginPath(); x.arc(rx, ry, 4, 0, Math.PI * 2); x.fill();
    });
  } else if (kind === 'steel') {
    x.globalAlpha = 0.45; x.strokeStyle = accent; x.lineWidth = 3;
    for (let i = 0; i <= 128; i += 32) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
      x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
    }
    x.globalAlpha = 0.85; x.fillStyle = accent;
    for (let ry = 16; ry < 128; ry += 32) for (let rx = 16; rx < 128; rx += 32) {
      x.beginPath(); x.arc(rx, ry, 2.6, 0, Math.PI * 2); x.fill();
    }
  } else if (kind === 'screen') {
    for (let i = 0; i < 420; i++) {
      x.globalAlpha = 0.12 + rnd() * 0.4;
      x.fillStyle = rnd() < 0.5 ? '#e8dcc8' : '#0c0c0e';
      x.fillRect(rnd() * 128, rnd() * 128, 3, 2);
    }
    x.globalAlpha = 0.35; x.fillStyle = '#0c0c0e';
    for (let y = 0; y < 128; y += 6) x.fillRect(0, y, 128, 2);
  } else if (kind === 'tile') {
    x.globalAlpha = 0.6; x.strokeStyle = accent; x.lineWidth = 2;
    for (let y = 0; y <= 128; y += 21) { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke(); }
    for (let row = 0; row < 7; row++) for (let tx = (row % 2) * 16; tx < 128; tx += 32) {
      x.beginPath(); x.moveTo(tx, row * 21); x.lineTo(tx, row * 21 + 21); x.stroke();
    }
  } else if (kind === 'park') {
    for (let i = 0; i < 300; i++) {
      x.globalAlpha = 0.25 + rnd() * 0.5;
      x.fillStyle = ['#4d5a2a', '#6b5a24', '#3d3626', '#8a7a3a'][i % 4];
      x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2, 3 + rnd() * 6);
    }
  } else if (kind === 'paper') {
    x.globalAlpha = 0.85; x.fillStyle = accent;
    x.fillRect(10, 10, 108, 16);
    x.globalAlpha = 0.55; x.fillStyle = '#3a342e';
    for (let y = 38; y < 118; y += 9) x.fillRect(12, y, 70 + rnd() * 34, 3.4);
  } else if (kind === 'cardboard') {
    x.globalAlpha = 0.4; x.strokeStyle = accent; x.lineWidth = 2;
    for (let i = 0; i <= 128; i += 9) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); }
    x.globalAlpha = 0.75; x.strokeStyle = '#5a3d1e'; x.lineWidth = 5;
    x.strokeRect(8, 8, 112, 112);
    x.globalAlpha = 0.6; x.fillStyle = '#5a3d1e';
    x.font = '900 22px system-ui, sans-serif'; x.textAlign = 'center';
    x.fillText('FRAGILE', 64, 70);
  } else if (kind === 'bag') {
    x.globalAlpha = 0.35; x.strokeStyle = accent; x.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      x.beginPath(); x.moveTo(64, 16);
      x.quadraticCurveTo(20 + rnd() * 88, 60, rnd() * 128, 128); x.stroke();
    }
    x.globalAlpha = 0.8; x.fillStyle = accent;
    x.beginPath(); x.arc(64, 16, 8, 0, Math.PI * 2); x.fill();
  } else if (kind === 'can') {
    x.globalAlpha = 0.85; x.fillStyle = accent; x.fillRect(0, 34, 128, 60);
    x.globalAlpha = 0.9; x.fillStyle = '#e8dcc8'; x.fillRect(0, 56, 128, 16);
    x.globalAlpha = 0.5; x.fillStyle = '#8a93a8';
    x.fillRect(0, 0, 128, 12); x.fillRect(0, 116, 128, 12);
  } else { // grime grid + glyph
    x.strokeStyle = accent; x.globalAlpha = 0.35; x.lineWidth = 3;
    for (let i = 0; i <= 128; i += 32) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
      x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
    }
  }
  x.globalAlpha = 0.8; x.fillStyle = accent;
  x.font = '900 30px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (glyph && kind === 'grime') x.fillText(glyph, 64, 66);
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function labelSprite(text, accent, scale = 1) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(16,10,4,0.82)';
  x.beginPath(); x.roundRect(6, 14, 500, 84, 20); x.fill();
  x.strokeStyle = accent; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#ffffff';
  x.font = '900 38px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 58, 480);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  spr.scale.set(14 * scale, 3.06 * scale, 1);
  return spr;
}

function smogSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#191309');
  grad.addColorStop(0.45, '#3d2d1a');
  grad.addColorStop(0.78, '#96621f');
  grad.addColorStop(0.92, '#241a10');
  grad.addColorStop(1, '#120d08');
  x.fillStyle = grad; x.fillRect(0, 0, 1024, 512);
  NYC_ZONES.forEach((z, i) => {
    x.globalAlpha = 0.13; x.fillStyle = z.accent;
    const bx = (i / NYC_ZONES.length) * 1024;
    x.beginPath(); x.ellipse(bx + 64, 130 + (i % 3) * 55, 190, 46, -0.3, 0, Math.PI * 2); x.fill();
    x.globalAlpha = 0.4; x.fillStyle = '#e8dcc8';
    x.font = '900 44px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(z.index), bx + 64, 130 + (i % 3) * 55);
  });
  x.globalAlpha = 0.8; x.fillStyle = '#d97706'; x.fillRect(0, 398, 1024, 3);
  x.globalAlpha = 0.28; x.fillRect(0, 386, 1024, 12);
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function NewYorkWithoutScene({ inputRef, lookRef, viewRef, yearRef, onPortal, onHud }) {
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
      mount.textContent = 'NEW YORK WITHOUT RENEWAL FEED LOST — WebGL unavailable on this device.';
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: 'NEW YORK WITHOUT RENEWAL' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x241a10);
    scene.fog = new THREE.Fog(0x3d2d1a, 65, 640);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1600);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    scene.add(new THREE.HemisphereLight(0xcbb89a, 0x2a2016, 1.1));
    const sun = new THREE.DirectionalLight(0xe8c9a0, 1.7);
    sun.position.set(120, 190, 85);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xd8cbb8, 0.5)); // ambient floor
    const fill = new THREE.DirectionalLight(0xb45309, 0.5);
    fill.position.set(-90, 60, -120);
    scene.add(fill);

    const animators = [];
    const dyn = { towers: [], piles: [], plants: [], cars: [], gulls: [], waters: [], debris: null, screens: [], wind: { count: 270, speed: 0.94, gust: 0, litter: 380 } };
    const colliders = [];
    const portalMeshes = [];
    const disposables = [];
    const track = (o) => { disposables.push(o); return o; };

    const skyTex = track(smogSkyTexture());
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(980, 40, 24)),
      track(new THREE.MeshStandardMaterial({
        map: skyTex, emissiveMap: skyTex, side: THREE.BackSide, fog: false,
        emissive: new THREE.Color(0xffffff), emissiveIntensity: 1, roughness: 1,
      })));
    scene.add(skyDome);
    const sunDir = new THREE.Vector3(120, 190, 85).normalize();
    const sunTex = track(wrapTexture('#e8d3ae', '#b98a4a', '☀'));
    const sunDisc = new THREE.Mesh(track(new THREE.CircleGeometry(40, 40)),
      track(new THREE.MeshStandardMaterial({
        map: sunTex, emissiveMap: sunTex, fog: false, transparent: true, opacity: 0.55,
        emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.1, roughness: 1,
      })));
    sunDisc.position.copy(sunDir).multiplyScalar(900);
    sunDisc.lookAt(0, 0, 0);
    scene.add(sunDisc);
    animators.push((t) => { skyDome.rotation.y = t * 0.004; });

    const matTexCache = new Map();
    const mat = (color, opts = {}, kind = 'grime') => {
      const css = `#${new THREE.Color(color).getHexString()}`;
      const key = `${css}:${kind}`;
      if (!matTexCache.has(key)) matTexCache.set(key, track(wrapTexture(css, '#e8dcc8', 'Ω', kind)));
      const { color: _drop, ...rest } = opts;
      return track(new THREE.MeshStandardMaterial({ map: matTexCache.get(key), roughness: 0.85, metalness: 0.1, ...rest }));
    };
    const glyphMat = (base, accent, glyph, kind = 'grime') => track(new THREE.MeshStandardMaterial({
      map: track(wrapTexture(base, accent, glyph, kind)), roughness: 0.8, metalness: 0.12,
    }));
    const box = (parent, w, h, d, x, y, z, material, ry = 0) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), material);
      m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
    };
    const cyl = (parent, r0, r1, h, x, y, z, material, seg = 18) => {
      const m = new THREE.Mesh(track(new THREE.CylinderGeometry(r0, r1, h, seg)), material);
      m.position.set(x, y, z); parent.add(m); return m;
    };
    const ball = (parent, r, x, y, z, material) => {
      const m = new THREE.Mesh(track(new THREE.SphereGeometry(r, 18, 12)), material);
      m.position.set(x, y, z); parent.add(m); return m;
    };
    const ring = (parent, r, tube, x, y, z, material) => {
      const m = new THREE.Mesh(track(new THREE.TorusGeometry(r, tube, 10, 48)), material);
      m.position.set(x, y, z); parent.add(m); return m;
    };
    const sign = (parent, text, accent, x, y, z, scale = 1) => {
      const s = labelSprite(text, accent, scale);
      s.position.set(x, y, z); parent.add(s);
      track(s.material.map); track(s.material);
      return s;
    };
    const plume = (parent, x, y, z, colour, scale = 1) => {
      const puffs = [];
      for (let i = 0; i < 7; i++) {
        const p = ball(parent, (1.6 + i * 0.55) * scale, x, y + i * 2.6 * scale, z,
          mat(colour, { transparent: true, opacity: 0.34 - i * 0.035, roughness: 1 }));
        puffs.push(p);
      }
      animators.push((t) => {
        puffs.forEach((p, i) => {
          const rise = ((t * 0.55 + i * 0.9) % 6.3);
          p.position.y = y + rise * 2.6 * scale;
          p.position.x = x + Math.sin(t * 0.6 + i) * 1.4 + rise * 1.1;
          p.material.opacity = Math.max(0.05, 0.36 - rise * 0.05);
        });
      });
    };

    // ---- mirrored Manhattan: island slab, Hudson west, East River east ----
    const island = box(scene, 210, 1, 360, 0, -0.5, 0, glyphMat('#2e2a24', '#8a5a24', '▦', 'road'));
    island.material.map.repeat.set(18, 30);
    const hudson = box(scene, 90, 0.5, 420, -155, 0.05, 0, mat(0x17333a, { roughness: 0.25, metalness: 0.4 }, 'water'));
    const eastRiver = box(scene, 70, 0.5, 420, 145, 0.05, 0, mat(0x17333a, { roughness: 0.25, metalness: 0.4 }, 'water'));
    const harbor = box(scene, 420, 0.5, 110, 0, 0.05, 235, mat(0x14424a, { roughness: 0.22, metalness: 0.4 }, 'water'));
    dyn.waters.push(hudson, eastRiver, harbor);
    sign(scene, 'HUDSON RIVER — LEACHATE', '#7dd3fc', -155, 10, -60, 0.8);
    sign(scene, 'EAST RIVER — DEBRIS', '#7dd3fc', 145, 10, -40, 0.8);
    sign(scene, 'HARBOR — GARBAGE PATCH', '#7dd3fc', -40, 12, 235, 0.9);

    // avenues (north-south) + streets (east-west), garbage-choked
    const roadM = mat(0x1f1f22, { roughness: 0.6 }, 'road');
    const avenueX = [-84, -56, -28, 0, 28, 56, 84];
    const avenueNames = ['WEST SIDE HWY', '9TH AVE', '8TH AVE', 'BROADWAY', '5TH AVE', 'LEXINGTON', '3RD AVE'];
    avenueX.forEach((x, i) => {
      box(scene, 9, 0.22, 350, x, 0.12, 0, roadM);
      sign(scene, avenueNames[i], '#e8dcc8', x, 7, 168, 0.5);
    });
    for (let z = -160; z <= 160; z += 32) box(scene, 200, 0.2, 7, 0, 0.11, z, roadM);
    sign(scene, '42ND ST', '#e8dcc8', -96, 7, 48, 0.5);
    sign(scene, '14TH ST', '#e8dcc8', -96, 7, 112, 0.5);
    sign(scene, '125TH ST', '#e8dcc8', -96, 7, -128, 0.5);

    // deterministic city blocks between avenues
    let seed = 97;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const towerMats = [glyphMat('#3a342e', '#d97706', '▦', 'windows'), glyphMat('#33291e', '#b45309', '▤', 'windows'), glyphMat('#2e2a30', '#a16207', '▦', 'windows')];
    for (let bx = -70; bx <= 70; bx += 28) {
      for (let bz = -144; bz <= 144; bz += 32) {
        if (Math.abs(bx) < 20 && bz > -60 && bz < 40) continue; // Central Park landfill
        if (bx === 56 && bz === 48) continue; // Times Square
        const h = 14 + rnd() * 34;
        const tower = box(scene, 17, h, 20, bx + (rnd() - 0.5) * 3, h / 2, bz + (rnd() - 0.5) * 3,
          towerMats[Math.floor(rnd() * 3)]);
        dyn.towers.push({ mesh: tower, h, lean: (rnd() - 0.5) * 0.05 });
        colliders.push({ x: tower.position.x, z: tower.position.z, r: 12 });
      }
    }

    // landmarks, labelled — Empire State, Chrysler, Statue of Liberty
    const empire = new THREE.Group(); empire.position.set(28, 0, 64); scene.add(empire);
    box(empire, 16, 52, 16, 0, 26, 0, glyphMat('#4a4038', '#f59e0b', '▦', 'windows'));
    box(empire, 11, 22, 11, 0, 63, 0, glyphMat('#4a4038', '#f59e0b', '▦', 'windows'));
    cyl(empire, 0.4, 2.2, 18, 0, 83, 0, mat(0x6b5a44), 10);
    sign(empire, 'EMPIRE STATE — DARK', '#f59e0b', 0, 96, 0, 0.9);
    colliders.push({ x: 28, z: 64, r: 13 });
    dyn.towers.push({ mesh: empire, h: 92, lean: 0.012, group: true });
    const chrysler = new THREE.Group(); chrysler.position.set(56, 0, 32); scene.add(chrysler);
    box(chrysler, 13, 44, 13, 0, 22, 0, glyphMat('#3d3a42', '#c0c8d8', '▦', 'steel'));
    cyl(chrysler, 1, 6.5, 16, 0, 52, 0, mat(0x8a93a8, { metalness: 0.6, roughness: 0.35 }, 'steel'), 14);
    cyl(chrysler, 0.15, 0.8, 14, 0, 67, 0, mat(0x8a93a8, { metalness: 0.6, roughness: 0.35 }, 'steel'), 8);
    sign(chrysler, 'CHRYSLER — RUSTING', '#c0c8d8', 0, 78, 0, 0.85);
    colliders.push({ x: 56, z: 32, r: 11 });
    const statue = new THREE.Group(); statue.position.set(-70, 0, 245); scene.add(statue);
    box(statue, 12, 8, 12, 0, 4, 0, mat(0x4a4238));
    cyl(statue, 2.2, 4.2, 22, 0, 19, 0, mat(0x3f6b5e, { roughness: 0.5 }, 'steel'), 14);
    ball(statue, 2.6, 0, 32.5, 0, mat(0x3f6b5e));
    const arm = cyl(statue, 0.7, 0.9, 13, 5.5, 36, 0, mat(0x3f6b5e), 8);
    arm.rotation.z = -0.6;
    ball(statue, 1.5, 9.4, 42, 0, mat(0x55483a, { roughness: 1 })); // torch long out
    sign(statue, 'STATUE OF LIBERTY — TORCH OUT', '#7dd3fc', 0, 50, 0, 0.9);
    // Brooklyn Bridge silhouette east
    const bridge = new THREE.Group(); bridge.position.set(140, 0, 150); scene.add(bridge);
    box(bridge, 90, 1.4, 8, 0, 12, 0, mat(0x4a4038), 0.5);
    box(bridge, 3, 26, 3, -22, 13, 11, mat(0x5a4a38));
    box(bridge, 3, 26, 3, 22, 13, -11, mat(0x5a4a38));
    sign(bridge, 'BROOKLYN BRIDGE — CHOKED', '#e8dcc8', 0, 32, 0, 0.8);

    // ---- 1 · WASTE PLANTS TOO BIG (north skyline) ----
    const plants = new THREE.Group(); plants.position.set(0, 0, -150); scene.add(plants);
    dyn.plants.push(plants);
    [[-52, 34], [-18, 46], [18, 40], [52, 30]].forEach(([x, h], i) => {
      box(plants, 26, h * 0.55, 22, x, h * 0.275, 0, glyphMat('#33241a', '#dc2626', '⚙', 'hazard'));
      cyl(plants, 3, 4.2, h, x - 6, h / 2, -6, mat(0x6b3a1e), 14);
      cyl(plants, 2.4, 3.4, h * 0.8, x + 7, h * 0.4, 4, mat(0x6b3a1e), 14);
      plume(plants, x - 6, h + 1, -6, 0x3a2c20, 1.5);
      plume(plants, x + 7, h * 0.8 + 1, 4, 0x4a3b2c, 1.1);
      colliders.push({ x, z: -150, r: 17 });
      sign(plants, `WASTE PLANT ${i + 1} — TOO BIG`, '#fca5a5', x, h + 13, 0, 0.62);
    });
    sign(plants, '1 · WASTE PLANTS TOO BIG', '#dc2626', 0, 66, 0, 1.15);
    sign(plants, 'NOTHING EXTRACTED · NOTHING SMELTED', '#fca5a5', 0, 58, 14, 0.66);

    // ---- garbage overrunning every street (piles scale with timeline) ----
    const pileMats = [glyphMat('#3d3626', '#65a30d', '♻', 'trash'), mat(0x4a4232, {}, 'trash'), mat(0x35402a, {}, 'trash'), mat(0x55483a, {}, 'trash')];
    const addPile = (x, z, r, h) => {
      const pile = cyl(scene, r * 0.3, r, h, x, h / 2, z, pileMats[Math.floor(rnd() * pileMats.length)], 16);
      dyn.piles.push({ mesh: pile, h, downtown: z >= 16 });
      for (let i = 0; i < 3; i++) {
        ball(scene, 0.55 + rnd() * 0.5, x + (rnd() - 0.5) * r * 1.4, h * (0.3 + rnd() * 0.5), z + (rnd() - 0.5) * r * 1.4,
          mat([0xd8d2c4, 0x7ab8c9, 0xc9a86a][i % 3], {}, 'trash'));
      }
      return pile;
    };
    avenueX.forEach((x) => {
      for (let z = -150; z <= 155; z += 26) {
        if (rnd() < 0.25) continue;
        addPile(x + (rnd() - 0.5) * 5, z + (rnd() - 0.5) * 8, 3.4 + rnd() * 2.6, 2.2 + rnd() * 2.4);
      }
    });
    for (let i = 0; i < 46; i++) addPile((rnd() - 0.5) * 190, (rnd() - 0.5) * 330, 2.6 + rnd() * 3, 1.8 + rnd() * 2.6);
    sign(scene, '2 · GARBAGE STREETS', '#65a30d', -56, 15, -40, 1);
    sign(scene, 'COLLECTION FELL BEHIND', '#a3e635', -56, 11, -40, 0.62);
    sign(scene, 'GARBAGE WALL', '#a3e635', 0, 9, 96, 0.62);
    sign(scene, 'BINS OVERFLOWING', '#a3e635', -28, 8, 128, 0.58);

    // ---- 5 · Central Park landfill ----
    const park = new THREE.Group(); park.position.set(0, 0, -10); scene.add(park);
    box(park, 44, 0.4, 96, 0, 0.2, 0, mat(0x2e3d1e, {}, 'park'));
    [[-10, -30, 15, 11], [8, -6, 18, 14], [-6, 20, 14, 9], [10, 38, 12, 8]].forEach(([x, z, r, h]) => {
      const mound = cyl(park, r * 0.25, r, h, x, h / 2, z, glyphMat('#35402a', '#65a30d', '♻', 'trash'), 20);
      dyn.piles.push({ mesh: mound, h, downtown: false });
      colliders.push({ x, z: z - 10, r: r * 0.75 });
    });
    for (let i = 0; i < 8; i++) { // dead trees
      const tx = (rnd() - 0.5) * 36; const tz = (rnd() - 0.5) * 84;
      cyl(park, 0.18, 0.4, 6, tx, 3, tz, mat(0x3a2c20), 7);
    }
    sign(park, '5 · CENTRAL PARK LANDFILL', '#65a30d', 0, 24, 0, 1);
    sign(park, 'THE GREEN IS BURIED', '#a3e635', 0, 20, 0, 0.62);
    const gulls = [];
    for (let i = 0; i < 6; i++) {
      const bird = box(park, 1.8, 0.18, 0.5, 0, 26, 0, mat(0xd8d2c4));
      gulls.push(bird); dyn.gulls.push(bird);
    }
    animators.push((t) => {
      gulls.forEach((bird, i) => {
        const a = t * (0.35 + i * 0.05) + i * 1.7;
        bird.position.set(Math.cos(a) * (16 + i * 3), 24 + Math.sin(t + i) * 2.4, Math.sin(a) * (16 + i * 3));
        bird.rotation.y = -a; bird.rotation.z = Math.sin(t * 6 + i) * 0.35;
      });
    });

    // ---- 6 · Times Square dead ----
    const times = new THREE.Group(); times.position.set(42, 0, 48); scene.add(times);
    [[-12, -8, 0.5], [12, -6, -0.5], [-12, 10, 0.4], [12, 12, -0.4]].forEach(([x, z, ry], i) => {
      const screen = box(times, 13, 17, 1, x, 13, z, glyphMat('#1c1a20', '#57534e', '✕', 'screen'), ry);
      dyn.screens.push(screen);
      box(times, 13.6, 0.8, 1.4, x, 22, z, mat(0x3a342e), ry);
      sign(times, `SCREEN ${i + 1} — DEAD`, '#a8a29e', x, 25.5, z, 0.5);
    });
    sign(times, '6 · TIMES SQUARE DEAD', '#b45309', 0, 32, 0, 1);
    sign(times, 'CROSSROADS CHOKED STILL', '#fbbf24', 0, 28, 0, 0.62);

    // ---- 4 · flooded subway entrances ----
    [[-28, 80], [28, 112], [-56, 16]].forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      box(g, 7, 3.4, 5, 0, 1.7, 0, glyphMat('#24333a', '#0891b2', 'M', 'tile'));
      const water = box(g, 6.4, 0.5, 4.4, 0, 1.1, 0, mat(0x14424a, { roughness: 0.2, metalness: 0.4 }, 'water'));
      dyn.waters.push(water);
      sign(g, `SUBWAY ${i + 1} — FLOODED`, '#7dd3fc', 0, 7.5, 0, 0.62);
      colliders.push({ x, z, r: 5 });
    });
    sign(scene, '4 · FLOODED SUBWAY', '#0891b2', -28, 13, 80, 1);

    // ---- 3 · smog + 8 · combustion avenues ----
    sign(scene, '3 · SMOG OVER MANHATTAN', '#d97706', 70, 30, -40, 1);
    sign(scene, 'AIR NEVER FILTERED', '#fbbf24', 70, 26, -40, 0.62);
    [[70, -52], [82, -28]].forEach(([x, z]) => {
      cyl(scene, 1.8, 2.4, 30, x, 15, z, mat(0x6b3a1e), 14);
      plume(scene, x, 31, z, 0x4a3b2c, 1.2);
      colliders.push({ x, z, r: 3.4 });
    });
    const cars = [];
    avenueX.slice(1, 6).forEach((x, lane) => {
      for (let i = 0; i < 4; i++) {
        const car = new THREE.Group();
        box(car, 2, 1.1, 4.4, 0, 0.85, 0, glyphMat('#33241a', '#c2410c', '▤', 'steel'));
        box(car, 1.8, 0.9, 2.2, 0, 1.8, -0.2, mat(0x2e2620, {}, 'windows'));
        car.position.set(x + (lane % 2 ? 2 : -2), 0, -140 + i * 72 + lane * 9);
        scene.add(car); cars.push({ car, x: car.position.x, z0: car.position.z, dir: lane % 2 ? 1 : -1 });
        plume(car, 0.6, 0.7, -2.6, 0x55483a, 0.3);
      }
    });
    dyn.cars = cars;
    animators.push((t) => {
      cars.forEach(({ car, x, z0, dir }, i) => {
        const travel = ((t * 6 * (dyn.traffic ?? 1) * dir + z0 + 180) % 360 + 360) % 360 - 180;
        // windstorm gusts shove cars sideways in their lane
        const shove = (dyn.wind.gust || 0) * Math.sin(t * 2.2 + i * 1.9) * 0.85;
        car.position.set(x + shove, Math.abs(shove) * 0.05, travel);
        car.rotation.y = (dir > 0 ? 0 : Math.PI) + shove * 0.05;
        car.rotation.z = shove * 0.035;
      });
    });
    sign(scene, '8 · COMBUSTION AVENUES', '#c2410c', 84, 16, 120, 1);
    sign(scene, 'EXHAUST AT STREET LEVEL', '#fb923c', 84, 12, 120, 0.62);

    // ---- 7 · harbor garbage patch debris ----
    const debrisGroup = new THREE.Group(); scene.add(debrisGroup); dyn.debris = debrisGroup;
    const debris = [];
    for (let i = 0; i < 110; i++) {
      const d = box(debrisGroup, 1 + rnd() * 2.6, 0.35, 0.8 + rnd() * 1.6,
        -150 + rnd() * 300, 0.8, 195 + rnd() * 80,
        mat([0xd8d2c4, 0x7ab8c9, 0xc9a86a, 0x9ab87a, 0xb87a8a][i % 5], {}, 'trash'));
      d.rotation.y = rnd() * Math.PI;
      debris.push({ d, ph: rnd() * 6 });
    }
    animators.push((t) => {
      debris.forEach(({ d, ph }) => { d.position.y = 0.8 + Math.sin(t * 1.3 + ph) * 0.16; });
    });
    sign(scene, '7 · HARBOR GARBAGE PATCH', '#0e7490', -115, 18, 215, 1);
    sign(scene, 'NO ATLANTIS · NO EXTRACTION', '#7dd3fc', -115, 14, 215, 0.62);

    // ---- WINDSTORM: light garbage + cardboard in the gusts ----
    // Merlin: garbage flies in the wind in ratio to the landfills
    // themselves; today already garbage everywhere, downtown bad.
    // Paper, cardboard, bags and cans tumble down the avenues;
    // gusts shove the cars sideways; now and then a piece slaps
    // the character in the face, sticks a beat, then blows off.
    const WIND_MAX = 900;
    const windKinds = [
      { kind: 'paper', base: '#e8e2d2', accent: '#b45309', w: 0.85, h: 1.1 },
      { kind: 'cardboard', base: '#a87c4a', accent: '#7a5526', w: 1.7, h: 1.25 },
      { kind: 'bag', base: '#2e2a30', accent: '#65a30d', w: 0.9, h: 1.1 },
      { kind: 'can', base: '#b8bcc4', accent: '#dc2626', w: 0.42, h: 0.62 },
    ];
    const windMeshes = windKinds.map(({ kind, base, accent, w, h }) => {
      const geo = track(new THREE.PlaneGeometry(w, h));
      const material = track(new THREE.MeshStandardMaterial({
        map: track(wrapTexture(base, accent, '', kind)),
        side: THREE.DoubleSide, roughness: 0.9, metalness: 0.05,
      }));
      const mesh = new THREE.InstancedMesh(geo, material, Math.ceil(WIND_MAX / windKinds.length));
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    });
    const windPieces = [];
    for (let i = 0; i < WIND_MAX; i++) {
      const roll = rnd();
      // 55% downtown core (already bad today), 25% landfill/park/plants, 20% citywide
      const home = roll < 0.55
        ? { x: (rnd() - 0.5) * 180, z: 16 + rnd() * 150 }
        : roll < 0.8
          ? { x: (rnd() - 0.5) * 120, z: -170 + rnd() * 150 }
          : { x: (rnd() - 0.5) * 210, z: -170 + rnd() * 380 };
      windPieces.push({
        mesh: i % windKinds.length, slot: Math.floor(i / windKinds.length),
        x: home.x, z: home.z, y: 0.4 + rnd() * 7,
        ph: rnd() * Math.PI * 2, spin: 1.5 + rnd() * 4,
        drift: 0.6 + rnd() * 1.1, lift: 0.5 + rnd() * 2.6,
      });
    }
    // ground litter underfoot, densest downtown, count ∝ landfill
    const litterMesh = new THREE.InstancedMesh(
      track(new THREE.PlaneGeometry(0.8, 0.55)),
      track(new THREE.MeshStandardMaterial({
        map: track(wrapTexture('#4a4232', '#65a30d', '', 'trash')),
        side: THREE.DoubleSide, roughness: 1,
      })), WIND_MAX);
    litterMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    litterMesh.frustumCulled = false;
    scene.add(litterMesh);
    const litterPieces = [];
    for (let i = 0; i < WIND_MAX; i++) {
      const downtown = rnd() < 0.62;
      litterPieces.push({
        x: (rnd() - 0.5) * 196,
        z: downtown ? 10 + rnd() * 160 : -170 + rnd() * 340,
        rot: rnd() * Math.PI * 2, s: 0.7 + rnd() * 1.5,
      });
    }
    const dummy = new THREE.Object3D();
    // face-slap piece: one cardboard sheet with its own flight path
    const faceCard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.5, 1.1)),
      track(new THREE.MeshStandardMaterial({
        map: track(wrapTexture('#a87c4a', '#7a5526', '', 'cardboard')),
        side: THREE.DoubleSide, roughness: 0.9,
      })));
    faceCard.visible = false;
    scene.add(faceCard);
    const faceSlap = { state: 'wait', t: 7 + rnd() * 8, from: new THREE.Vector3(), spin: 0 };
    sign(scene, 'WIND-BLOWN GARBAGE ∝ LANDFILLS', '#a3e635', 28, 12, 128, 0.72);
    sign(scene, 'TODAY: GARBAGE EVERYWHERE', '#fbbf24', 0, 13, 150, 0.8);
    sign(scene, 'DOWNTOWN ALREADY BAD', '#fbbf24', 42, 10, 84, 0.66);

    // zone glow pools + master signs
    NYC_ZONES.forEach((z) => {
      const l = new THREE.PointLight(new THREE.Color(z.accent), 2000, 190, 1.9);
      l.position.set(z.x, 34, z.z); scene.add(l);
      animators.push((t) => { l.intensity = 1880 + Math.sin(t * 1.6 + z.index) * 240; });
    });
    sign(scene, 'NEW YORK WITHOUT RENEWAL', '#f59e0b', 0, 52, 150, 1.4);
    sign(scene, 'HONEST SIMULATION · NOT A FORECAST', '#e8dcc8', 0, 46, 150, 0.8);

    // ---- TIMELINE: 100 -> 10,000 years, 100-year steps ----
    let appliedYear = null;
    animators.push(() => {
      const year = yearRef && yearRef.current ? yearRef.current : 100;
      if (year === appliedYear) return;
      appliedYear = year;
      const tl = nycTimeline(year);
      scene.fog.near = 65 - tl.smog * 40;
      scene.fog.far = 640 - tl.smog * 380;
      scene.fog.color.setHex(0x3d2d1a).lerp(new THREE.Color(0x1c130c), tl.smog);
      skyDome.material.emissiveIntensity = 1 - tl.smog * 0.45;
      sunDisc.material.opacity = 0.55 * tl.sunDim + 0.12;
      sunDisc.material.emissiveIntensity = 1.1 * tl.sunDim;
      sun.intensity = 1.7 * (0.45 + tl.sunDim * 0.55);
      dyn.piles.forEach(({ mesh, h, downtown }) => {
        // downtown piles stand taller from day one — already bad today
        const g = downtown ? Math.max(tl.garbage, tl.downtown * 0.55) : tl.garbage;
        mesh.scale.set(0.55 + g * 0.45, g, 0.55 + g * 0.45);
        mesh.position.y = (h * g) / 2;
      });
      dyn.wind.count = Math.min(WIND_MAX, tl.windGarbage);
      dyn.wind.speed = tl.windSpeed;
      dyn.wind.litter = Math.min(WIND_MAX, tl.groundLitter);
      dyn.plants.forEach((g) => { g.scale.set(0.8 + tl.plants * 0.2, tl.plants, 1); });
      dyn.towers.forEach(({ mesh, h, lean, group }) => {
        mesh.rotation.z = lean * tl.crumble * 5;
        if (!group) {
          mesh.position.y = (h / 2) * (1 - tl.crumble * 0.36);
          mesh.scale.y = 1 - tl.crumble * 0.36;
        }
      });
      dyn.waters.forEach((w) => { w.position.y = 0.05 + tl.flood; });
      if (dyn.debris) dyn.debris.scale.set(0.75 + tl.garbage * 0.18, 1, 0.75 + tl.garbage * 0.18);
      dyn.traffic = tl.traffic;
      dyn.gulls.forEach((b) => { b.visible = tl.gulls; });
    });

    // wind animation runs off dyn.wind (count/speed set by timeline)
    const playerRef = { current: null };
    animators.push((t, dt) => {
      // gusts: calm spells, then the windstorm hits
      const gustWave = Math.max(0, Math.sin(t * 0.31) + Math.sin(t * 0.83 + 1.7) - 0.55);
      dyn.wind.gust = Math.min(1.6, gustWave) * dyn.wind.speed;
      const windX = 3.2 * dyn.wind.speed * (0.55 + dyn.wind.gust);
      const windZ = 1.1 * dyn.wind.speed * (0.55 + dyn.wind.gust);
      const active = Math.floor(dyn.wind.count);
      const perMesh = windMeshes.map(() => 0);
      for (let i = 0; i < WIND_MAX; i++) {
        const piece = windPieces[i];
        if (i >= active) continue;
        piece.x += (windX * piece.drift + Math.sin(t * 2.1 + piece.ph) * 2.4) * dt;
        piece.z += (windZ * piece.drift + Math.cos(t * 1.7 + piece.ph) * 2.0) * dt;
        if (piece.x > 125) piece.x = -125;
        if (piece.z > 290) piece.z = -185;
        if (piece.z < -195) piece.z = 280;
        const bob = Math.abs(Math.sin(t * (1.4 + dyn.wind.gust) + piece.ph)) * piece.lift * (0.5 + dyn.wind.gust * 0.8);
        dummy.position.set(piece.x, 0.35 + bob, piece.z);
        dummy.rotation.set(t * piece.spin + piece.ph, t * piece.spin * 0.7, piece.ph + t * 1.3);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        windMeshes[piece.mesh].setMatrixAt(piece.slot, dummy.matrix);
        perMesh[piece.mesh] = Math.max(perMesh[piece.mesh], piece.slot + 1);
      }
      windMeshes.forEach((mesh, i) => {
        mesh.count = perMesh[i];
        mesh.instanceMatrix.needsUpdate = true;
      });
      const litterActive = Math.floor(dyn.wind.litter);
      for (let i = 0; i < litterActive; i++) {
        const piece = litterPieces[i];
        dummy.position.set(piece.x, 0.16, piece.z);
        dummy.rotation.set(-Math.PI / 2, 0, piece.rot);
        dummy.scale.setScalar(piece.s);
        dummy.updateMatrix();
        litterMesh.setMatrixAt(i, dummy.matrix);
      }
      litterMesh.count = litterActive;
      litterMesh.instanceMatrix.needsUpdate = true;
      // sometimes a cardboard sheet slaps the character in the face
      const player = playerRef.current;
      if (player) {
        faceSlap.t -= dt * (0.5 + dyn.wind.gust);
        if (faceSlap.state === 'wait' && faceSlap.t <= 0) {
          faceSlap.state = 'fly'; faceSlap.t = 0;
          faceSlap.from.set(player.x - 14 - rnd() * 8, 2.6 + rnd() * 1.6, player.z - 6 + rnd() * 12);
          faceCard.visible = true;
        } else if (faceSlap.state === 'fly') {
          faceSlap.t += dt * 2.4;
          const k = Math.min(1, faceSlap.t);
          faceCard.position.lerpVectors(faceSlap.from,
            new THREE.Vector3(player.x, 1.95, player.z), k * k);
          faceCard.rotation.set(t * 7, t * 5.3, t * 3.1);
          if (k >= 1) { faceSlap.state = 'stuck'; faceSlap.t = 0; }
        } else if (faceSlap.state === 'stuck') {
          faceSlap.t += dt;
          faceCard.position.set(player.x, 1.95, player.z);
          faceCard.rotation.set(0.12, player.yaw, 0.08);
          if (faceSlap.t > 1.1) { faceSlap.state = 'blowoff'; faceSlap.t = 0; }
        } else if (faceSlap.state === 'blowoff') {
          faceSlap.t += dt;
          faceCard.position.x += windX * 2.2 * dt;
          faceCard.position.y += dt * 2.6;
          faceCard.position.z += windZ * 2.2 * dt;
          faceCard.rotation.set(t * 9, t * 6, t * 4);
          if (faceSlap.t > 1.6) {
            faceSlap.state = 'wait'; faceSlap.t = 9 + rnd() * 14;
            faceCard.visible = false;
          }
        }
      }
    });

    // ---- portals out ----
    const portalList = nycPortals();
    portalList.forEach((portal, i) => {
      const angle = (i / portalList.length) * Math.PI * 2 + Math.PI / portalList.length;
      const x = Math.sin(angle) * 46;
      const z = 150 + Math.cos(angle) * 34;
      const colour = portal.kind === 'elevator' ? '#fbbf24'
        : portal.kind === 'city' ? '#7dd3fc' : portal.kind === 'without' ? '#f59e0b' : '#5eead4';
      const arch = ring(scene, 3.4, 0.32, x, 3.8, z,
        mat(new THREE.Color(colour).getHex(), { emissive: new THREE.Color(colour), emissiveIntensity: 1.5 }));
      arch.lookAt(0, 3.8, 150);
      const disc = new THREE.Mesh(track(new THREE.CircleGeometry(3.05, 36)),
        track(new THREE.MeshStandardMaterial({ map: track(wrapTexture(colour, '#ffffff', '◎')), transparent: true, opacity: 0.34, side: THREE.DoubleSide, emissive: new THREE.Color(colour), emissiveIntensity: 0.8 })));
      disc.position.set(x, 3.8, z); disc.lookAt(0, 3.8, 150); scene.add(disc);
      sign(scene, portal.label.toUpperCase(), colour, x, 8.6, z, 0.62);
      portalMeshes.push({ ...portal, x, z, arch, disc });
      animators.push((t) => {
        arch.rotation.z = t * 0.7 + i;
        disc.material.opacity = 0.22 + 0.1 * Math.sin(t * 2.4 + i);
      });
    });

    // ---- character: solid, forward, backpack on the back ----
    const character = new THREE.Group();
    const suit = mat(0x4a4238);
    const torso = cyl(character, 0.34, 0.42, 0.95, 0, 1.18, 0, suit, 14);
    torso.scale.z = 0.72;
    ball(character, 0.3, 0, 1.98, 0, mat(0xd9b48f));
    box(character, 0.58, 0.78, 0.3, 0, 1.24, -0.42,
      track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#33291e', '#f59e0b', 'Ω')), roughness: 0.8 })));
    const legL = cyl(character, 0.14, 0.17, 0.85, -0.2, 0.45, 0, suit, 10);
    const legR = cyl(character, 0.14, 0.17, 0.85, 0.2, 0.45, 0, suit, 10);
    const armL = cyl(character, 0.11, 0.13, 0.8, -0.52, 1.2, 0, suit, 10);
    const armR = cyl(character, 0.11, 0.13, 0.8, 0.52, 1.2, 0, suit, 10);
    scene.add(character);
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world

    const player = { x: 0, z: 150, yaw: Math.PI, speed: 0 };
    playerRef.current = player;
    let portalCooldown = 2.5;
    let hudClock = 0;
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const resize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const raycaster = new THREE.Raycaster();
    let downAt = null;
    const onDown = (e) => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    const onUp = (e) => {
      if (!downAt) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      const dt = performance.now() - downAt.t;
      downAt = null;
      if (moved > 14 || dt > 450) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(portalMeshes.flatMap((p) => [p.arch, p.disc]), false);
      if (hits.length && portalRef.current) {
        const hit = portalMeshes.find((p) => p.arch === hits[0].object || p.disc === hits[0].object);
        if (hit) portalRef.current(hit);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const animate = (now) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (guard.isLost && guard.isLost()) return;
      elapsed += dt;
      portalCooldown = Math.max(0, portalCooldown - dt);

      const input = (inputRef && inputRef.current) || { x: 0, y: 0 };
      const look = (lookRef && lookRef.current) || { yaw: 0, pitch: 0.32 };
      const sin = Math.sin(look.yaw);
      const cos = Math.cos(look.yaw);
      const moveX = input.x * cos - input.y * sin;
      const moveZ = -input.x * sin - input.y * cos;
      const mag = Math.hypot(moveX, moveZ);
      const speed = 17;
      if (mag > 0.04) {
        player.x += (moveX / Math.max(1, mag)) * speed * Math.min(1, mag) * dt;
        player.z += (moveZ / Math.max(1, mag)) * speed * Math.min(1, mag) * dt;
        player.yaw = Math.atan2(moveX, moveZ);
        player.speed = speed * Math.min(1, mag);
      } else player.speed = 0;
      for (const c of colliders) {
        const dx = player.x - c.x;
        const dz = player.z - c.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < c.r) {
          player.x = c.x + (dx / d) * c.r;
          player.z = c.z + (dz / d) * c.r;
        }
      }

      const swing = player.speed > 0 ? Math.sin(elapsed * 9) * 0.55 : 0;
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.8; armR.rotation.x = swing * 0.8;
      character.position.set(player.x, Math.abs(Math.sin(elapsed * 9)) * (player.speed > 0 ? 0.07 : 0), player.z);
      character.rotation.y = player.yaw;

      const first = viewRef && viewRef.current === 'first';
      character.visible = !first;
      const pitch = Math.max(-0.15, Math.min(1.15, look.pitch));
      if (first) {
        camera.position.set(player.x - sin * 0.2, 1.72, player.z - cos * 0.2);
        camera.lookAt(player.x - sin * 12, 1.72 - Math.tan(pitch) * 6, player.z - cos * 12);
      } else {
        const dist = 10.5;
        camera.position.set(
          player.x + sin * Math.cos(pitch) * dist,
          2.65 + Math.sin(pitch) * dist,
          player.z + cos * Math.cos(pitch) * dist);
        camera.lookAt(player.x - sin * 5, 1.7, player.z - cos * 5);
      }

      for (const fn of animators) fn(elapsed, dt);

      let nearest = null;
      for (const p of portalMeshes) {
        const d = Math.hypot(player.x - p.x, player.z - p.z);
        if (!nearest || d < nearest.d) nearest = { ...p, d };
        if (portalCooldown === 0 && d < 2.7 && portalRef.current) {
          portalCooldown = 4;
          portalRef.current(p);
          break;
        }
      }
      hudClock += dt;
      if (hudClock > 0.4 && hudRef.current) {
        hudClock = 0;
        hudRef.current({
          nearestPortal: nearest && nearest.d < 26 ? nearest.label : null,
          nearestDist: nearest ? Math.round(nearest.d) : null,
          process: nycState(elapsed),
          x: Math.round(player.x), z: Math.round(player.z), lookYaw: look.yaw,
        });
      }
      droneSwarm.update(dt, { x: player.x, y: 0, z: player.z, yaw: player.yaw });
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    try {
      window.__nycWithoutRenewal = {
        ready: true,
        portals: portalMeshes.map((p) => ({ label: p.label, route: p.route })),
        zones: NYC_ZONES.map((z) => z.name),
        get wind() { return { ...dyn.wind }; },
        get faceSlap() { return faceSlap.state; },
        get player() { return { ...player }; },
        teleport(x, z) { player.x = x; player.z = z; portalCooldown = 0; },
      };
    } catch { /* probe hook is best-effort */ }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-label="New York Without Renewal 3D city" />;
}
