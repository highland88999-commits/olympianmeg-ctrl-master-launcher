'use client';

// CityWithoutScene — Moscow / London, England if the Renewal Plan
// never happens (Merlin, Dec 22 2026: "Exact mirrors"). One shared
// engine, two mirrored city configs (lib/renewal/city-without.js):
// river bend, ring/radial streets, parks and landmarks in their
// true relative places, waste plants too big, garbage overrunning
// the streets, pollution at street level. Every object/problem
// labelled. Timeline TODAY -> 10,000 years worsens it; wind-blown
// garbage grows in ratio to the landfills. Labelled simulation,
// not a forecast. All materials MirroredRepeatWrapping, zero bare,
// ambient floor lighting, WebGL guard.
//
// CLEAN MODE (clean prop, Merlin Dec 22 2026): the same engine and
// the same mirrored geometry (lib/renewal/city-clean.js derives
// from the Without configs) as a living clean city — blue sky wrap,
// sun, green parks, clean river with boats, traffic moving,
// landmarks lit, street trees and lamps. No waste plants, no
// garbage, no smog, no windstorm, no face-slap, no timeline.
// Default off: the Without cities render exactly as before.

import { useEffect, useRef } from 'react';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { cityPortals, cityState, cityTimeline } from '@/lib/renewal/city-without';
import { cleanPortals, cleanCityState } from '@/lib/renewal/city-clean';

// Every surface carries its own texture wrap — windows on towers,
// lane paint + cracks on roads, debris flecks on water, trash
// fragments on piles, hazard stripes on plants, static on dead
// screens, tile in the transit entrances, print on flying paper,
// corrugation on cardboard. All MirroredRepeatWrapping.
function wrapTexture(base, accent, glyph, kind = 'grime') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  let seed = 11;
  for (const ch of `${base}${accent}${kind}`) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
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
    for (let i = 0; i < 40; i++) {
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
    for (let i = 0; i < 46; i++) {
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
  } else if (kind === 'litwindows') {
    for (let wy = 8; wy < 120; wy += 16) for (let wx = 8; wx < 120; wx += 16) {
      const lit = rnd();
      x.globalAlpha = lit < 0.55 ? 0.95 : 0.7;
      x.fillStyle = lit < 0.55 ? accent : '#2c4a63';
      x.fillRect(wx, wy, 9, 11);
    }
  } else if (kind === 'cleanroad') {
    x.globalAlpha = 0.9; x.fillStyle = accent;
    for (let y = 4; y < 128; y += 32) x.fillRect(60, y, 8, 18);
    x.globalAlpha = 0.55; x.fillStyle = '#e8e8e8';
    x.fillRect(4, 0, 3, 128); x.fillRect(121, 0, 3, 128);
  } else if (kind === 'cleanwater') {
    x.strokeStyle = accent; x.lineWidth = 2;
    for (let y = 8; y < 128; y += 14) {
      x.globalAlpha = 0.4;
      x.beginPath();
      for (let wx = 0; wx <= 128; wx += 8) x.lineTo(wx, y + Math.sin(wx * 0.22 + y) * 2.4);
      x.stroke();
    }
    for (let i = 0; i < 60; i++) {
      x.globalAlpha = 0.35 + rnd() * 0.55; x.fillStyle = '#ffffff';
      x.fillRect(rnd() * 128, rnd() * 128, 2 + rnd() * 5, 1.4);
    }
  } else if (kind === 'grass') {
    for (let i = 0; i < 420; i++) {
      x.globalAlpha = 0.3 + rnd() * 0.55;
      x.fillStyle = ['#2f7d32', '#43a047', '#66bb4a', '#1e5c26'][i % 4];
      x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2, 3 + rnd() * 6);
    }
  } else if (kind === 'leaf') {
    for (let i = 0; i < 240; i++) {
      x.globalAlpha = 0.35 + rnd() * 0.55;
      x.fillStyle = ['#2e7d32', '#43a047', '#7cb342', '#1b5e20'][i % 4];
      x.beginPath(); x.ellipse(rnd() * 128, rnd() * 128, 3 + rnd() * 5, 2 + rnd() * 3, rnd() * 3, 0, Math.PI * 2); x.fill();
    }
  } else if (kind === 'pavement') {
    x.globalAlpha = 0.5; x.strokeStyle = accent; x.lineWidth = 2;
    for (let i = 0; i <= 128; i += 32) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
      x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
    }
    for (let i = 0; i < 90; i++) {
      x.globalAlpha = 0.12 + rnd() * 0.2; x.fillStyle = '#5c6650';
      x.fillRect(rnd() * 128, rnd() * 128, 2 + rnd() * 4, 2 + rnd() * 4);
    }
  } else if (kind === 'screenlit') {
    const bands = ['#0ea5e9', '#f43f5e', '#facc15', '#22c55e', '#8b5cf6'];
    bands.forEach((band, i) => {
      x.globalAlpha = 0.9; x.fillStyle = band;
      x.fillRect(0, i * 26, 128, 20);
    });
    x.globalAlpha = 0.95; x.fillStyle = '#ffffff';
    x.font = '900 34px system-ui, sans-serif'; x.textAlign = 'center';
    x.fillText('LIVE', 64, 74);
  } else if (kind === 'cloud') {
    for (let i = 0; i < 26; i++) {
      x.globalAlpha = 0.25 + rnd() * 0.45; x.fillStyle = '#ffffff';
      x.beginPath(); x.ellipse(rnd() * 128, rnd() * 128, 12 + rnd() * 22, 6 + rnd() * 10, 0, 0, Math.PI * 2); x.fill();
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
  } else {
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

function labelSprite(text, accent, scale = 1, clean = false) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = clean ? 'rgba(6,32,48,0.82)' : 'rgba(16,10,4,0.82)';
  x.beginPath(); x.roundRect(6, 14, 628, 84, 20); x.fill();
  x.strokeStyle = accent; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#ffffff';
  x.font = '900 36px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 320, 58, 600);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  spr.scale.set(17.5 * scale, 3.06 * scale, 1);
  return spr;
}

function smogSkyTexture(city) {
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
  city.zones.forEach((z, i) => {
    x.globalAlpha = 0.13; x.fillStyle = z.accent;
    const bx = (i / city.zones.length) * 1024;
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

function cleanSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#2f7fc4');
  grad.addColorStop(0.45, '#6db3e8');
  grad.addColorStop(0.78, '#bfe3f7');
  grad.addColorStop(0.92, '#e8f6ff');
  grad.addColorStop(1, '#cfe8d8');
  x.fillStyle = grad; x.fillRect(0, 0, 1024, 512);
  let seed = 47;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 42; i++) {
    x.globalAlpha = 0.35 + rnd() * 0.45; x.fillStyle = '#ffffff';
    x.beginPath();
    x.ellipse(rnd() * 1024, 40 + rnd() * 240, 60 + rnd() * 130, 14 + rnd() * 26, 0, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 0.9; x.fillStyle = '#fff3c4';
  x.beginPath(); x.arc(768, 96, 34, 0, Math.PI * 2); x.fill();
  x.globalAlpha = 0.35;
  x.beginPath(); x.arc(768, 96, 58, 0, Math.PI * 2); x.fill();
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function distToSegment(px, pz, a, b) {
  const dx = b[0] - a[0]; const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / len2));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}

export default function CityWithoutScene({ city, clean = false, inputRef, lookRef, viewRef, yearRef, onPortal, onHud }) {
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
      mount.textContent = `${city.title} FEED LOST — WebGL unavailable on this device.`;
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: city.title });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(clean ? 0x87bfe8 : 0x241a10);
    scene.fog = clean ? new THREE.Fog(0xbfe3f7, 190, 980) : new THREE.Fog(0x3d2d1a, 65, 640);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1600);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    scene.add(new THREE.HemisphereLight(clean ? 0xbfe3f7 : 0xcbb89a, clean ? 0x4a7d4a : 0x2a2016, clean ? 1.25 : 1.1));
    const sun = new THREE.DirectionalLight(clean ? 0xfff2d8 : 0xe8c9a0, clean ? 2.4 : 1.7);
    sun.position.set(120, 190, 85);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(clean ? 0xeaf6ff : 0xd8cbb8, clean ? 0.65 : 0.5)); // ambient floor
    const fill = new THREE.DirectionalLight(clean ? 0x7dd3fc : 0xb45309, 0.5);
    fill.position.set(-90, 60, -120);
    scene.add(fill);

    const animators = [];
    const dyn = { towers: [], piles: [], plants: [], cars: [], gulls: [], waters: [], debris: null, screens: [], wind: { count: 270, speed: 0.94, gust: 0, litter: 380 }, traffic: 1 };
    const colliders = [];
    const portalMeshes = [];
    const disposables = [];
    const track = (o) => { disposables.push(o); return o; };
    let seed = city.slug === 'moscow' ? 131 : 173;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

    const skyTex = track(clean ? cleanSkyTexture() : smogSkyTexture(city));
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(980, 40, 24)),
      track(new THREE.MeshStandardMaterial({
        map: skyTex, emissiveMap: skyTex, side: THREE.BackSide, fog: false,
        emissive: new THREE.Color(0xffffff), emissiveIntensity: 1, roughness: 1,
      })));
    scene.add(skyDome);
    const sunDir = new THREE.Vector3(120, 190, 85).normalize();
    const sunTex = track(wrapTexture(clean ? '#fff3c4' : '#e8d3ae', clean ? '#f59e0b' : '#b98a4a', '☀'));
    const sunDisc = new THREE.Mesh(track(new THREE.CircleGeometry(40, 40)),
      track(new THREE.MeshStandardMaterial({
        map: sunTex, emissiveMap: sunTex, fog: false, transparent: true, opacity: clean ? 0.95 : 0.55,
        emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.1, roughness: 1,
      })));
    sunDisc.position.copy(sunDir).multiplyScalar(900);
    sunDisc.lookAt(0, 0, 0);
    scene.add(sunDisc);
    animators.push((t) => { skyDome.rotation.y = t * 0.004; });

    const matTexCache = new Map();
    const mat = (color, opts = {}, kind = 'grime') => {
      const css = typeof color === 'string' ? color : `#${new THREE.Color(color).getHexString()}`;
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
    const cone = (parent, r, h, x, y, z, material, seg = 14) => {
      const m = new THREE.Mesh(track(new THREE.ConeGeometry(r, h, seg)), material);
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
      const s = labelSprite(text, accent, scale, clean);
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
    const segment = (parent, a, b, width, height, y, material) => {
      const dx = b[0] - a[0]; const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      return box(parent, width, height, len, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, material, Math.atan2(dx, dz));
    };
    // Clean-city dressing: street trees, lit lamps, park benches.
    const tree = (parent, x, z, s = 1) => {
      cyl(parent, 0.22 * s, 0.38 * s, 3.4 * s, x, 1.7 * s, z, mat(0x6b4a2a), 8);
      ball(parent, 2.1 * s, x, 4.6 * s, z, mat(0x2e7d32, {}, 'leaf'));
      ball(parent, 1.5 * s, x + 1.2 * s, 3.8 * s, z + 0.6 * s, mat(0x43a047, {}, 'leaf'));
      ball(parent, 1.3 * s, x - 1.2 * s, 4.0 * s, z - 0.5 * s, mat(0x388e3c, {}, 'leaf'));
    };
    const lamp = (parent, x, z) => {
      cyl(parent, 0.09, 0.14, 4.6, x, 2.3, z, mat(0x334155, {}, 'steel'), 8);
      ball(parent, 0.42, x, 4.85, z, mat(0xffe9b0, { emissive: new THREE.Color(0xffd97a), emissiveIntensity: 1.5 }, 'steel'));
    };
    const bench = (parent, x, z, ry = 0) => {
      box(parent, 2.4, 0.18, 0.7, x, 0.55, z, mat(0x8a5a34, {}, 'tile'), ry);
      box(parent, 2.4, 0.7, 0.14, x - Math.sin(ry) * 0.32, 1.0, z - Math.cos(ry) * 0.32, mat(0x8a5a34, {}, 'tile'), ry);
    };

    // ---- mirrored city slab + river bend ----
    const slab = box(scene, 430, 1, 430, 0, -0.5, 0, clean ? glyphMat('#9aa88a', '#6b7d5a', '▦', 'pavement') : glyphMat('#2e2a24', '#8a5a24', '▦', 'road'));
    slab.material.map.repeat.set(24, 24);
    const waterM = clean ? mat(0x1d6f9f, { roughness: 0.18, metalness: 0.35 }, 'cleanwater') : mat(0x17333a, { roughness: 0.25, metalness: 0.4 }, 'water');
    for (let i = 0; i < city.river.length - 1; i++) {
      const w = segment(scene, city.river[i], city.river[i + 1], 38, 0.5, 0.05, waterM);
      dyn.waters.push(w);
    }
    const riverMid = city.river[Math.floor(city.river.length / 2)];
    sign(scene, city.riverName, '#7dd3fc', riverMid[0], 11, riverMid[1], 0.85);
    sign(scene, city.riverName, '#7dd3fc', city.river[1][0], 11, city.river[1][1], 0.7);
    sign(scene, city.riverName, '#7dd3fc', city.river[city.river.length - 2][0], 11, city.river[city.river.length - 2][1], 0.7);

    // ---- mirrored streets, every one labelled ----
    const roadM = clean ? mat(0x33383f, { roughness: 0.55 }, 'cleanroad') : mat(0x1f1f22, { roughness: 0.6 }, 'road');
    city.streets.forEach((st) => {
      segment(scene, st.from, st.to, 9, 0.22, 0.12, roadM);
      sign(scene, st.name, clean ? '#7dd3fc' : '#e8dcc8', (st.from[0] + st.to[0]) / 2, 7, (st.from[1] + st.to[1]) / 2, 0.46);
    });

    // ---- deterministic city blocks, kept out of river/parks/landmarks ----
    const nearRiver = (x, z, d) => city.river.some((p, i) => i > 0 && distToSegment(x, z, city.river[i - 1], p) < d);
    const inPark = (x, z) => city.parks.some((p) => Math.abs(x - p.x) < p.w / 2 + 8 && Math.abs(z - p.z) < p.d / 2 + 8);
    const nearLandmark = (x, z) => city.landmarks.some((l) => Math.hypot(x - l.x, z - l.z) < 24);
    const towerMats = clean
      ? [glyphMat('#c9b896', '#ffe9b0', '▦', 'litwindows'), glyphMat('#a8b8c4', '#fff3c4', '▤', 'litwindows'), glyphMat('#c4a49a', '#ffe9b0', '▦', 'litwindows')]
      : [glyphMat('#3a342e', '#d97706', '▦', 'windows'), glyphMat('#33291e', '#b45309', '▤', 'windows'), glyphMat('#2e2a30', '#a16207', '▦', 'windows')];
    for (let bx = -182; bx <= 182; bx += 28) {
      for (let bz = -182; bz <= 182; bz += 32) {
        const x = bx + (rnd() - 0.5) * 4;
        const z = bz + (rnd() - 0.5) * 4;
        if (nearRiver(x, z, 32) || inPark(x, z) || nearLandmark(x, z)) continue;
        if (Math.hypot(x - city.spawn.x, z - city.spawn.z) < 58) continue;
        if (!clean && Math.hypot(x - city.zones[0].x, z - city.zones[0].z) < 52) continue;
        const centre = Math.max(0, 1 - Math.hypot(x, z) / 230);
        const h = 11 + rnd() * 20 + centre * 26;
        const tower = box(scene, 17, h, 20, x, h / 2, z, towerMats[Math.floor(rnd() * 3)]);
        dyn.towers.push({ mesh: tower, h, lean: (rnd() - 0.5) * 0.05 });
        colliders.push({ x, z, r: 12 });
      }
    }

    // ---- landmarks, mirrored and labelled ----
    const buildLandmark = (l) => {
      const g = new THREE.Group();
      g.position.set(l.x, 0, l.z);
      g.scale.setScalar(l.scale || 1);
      scene.add(g);
      const body = glyphMat(l.colour, l.accent, '▦', 'windows');
      const stone = mat(l.colour, {}, 'steel');
      const accentM = mat(l.accent, { metalness: 0.45, roughness: 0.4 }, 'steel');
      let top = 34;
      if (l.type === 'kremlin') {
        box(g, 46, 9, 3, 0, 4.5, -15, mat('#7f1d1d', {}, clean ? 'tile' : 'hazard'));
        box(g, 46, 9, 3, 0, 4.5, 15, mat('#7f1d1d', {}, clean ? 'tile' : 'hazard'));
        box(g, 3, 9, 33, -23, 4.5, 0, mat('#7f1d1d', {}, clean ? 'tile' : 'hazard'));
        box(g, 3, 9, 33, 23, 4.5, 0, mat('#7f1d1d', {}, clean ? 'tile' : 'hazard'));
        [[-23, -15], [23, -15], [-23, 15], [23, 15], [0, -15]].forEach(([x, z]) => {
          cyl(g, 3, 3.6, 18, x, 9, z, mat('#991b1b'), 12);
          cone(g, 4, 9, x, 22.5, z, mat('#14532d', {}, 'steel'), 12);
        });
        box(g, 18, 14, 12, -6, 7, 0, body);
        cyl(g, 2.4, 3.4, 30, 10, 15, 0, mat('#d6d3d1'), 12);
        cone(g, 3.4, 12, 10, 36, 0, accentM, 12);
        top = 48;
      } else if (l.type === 'onion') {
        box(g, 18, 12, 18, 0, 6, 0, mat('#991b1b', {}, clean ? 'tile' : 'hazard'));
        const domeCols = ['#2563eb', '#16a34a', '#dc2626', '#f59e0b', '#7c3aed'];
        [[0, 0, 24], [-7, -7, 17], [7, -7, 17], [-7, 7, 17], [7, 7, 17]].forEach(([x, z, h], i) => {
          cyl(g, 2.2, 3, h, x, 12 + h / 2, z, mat('#e7e5e4'), 12);
          const dome = ball(g, 3.6, x, 12 + h + 2.6, z, mat(domeCols[i], { metalness: 0.5, roughness: 0.35 }, 'steel'));
          dome.scale.y = 1.45;
          cone(g, 0.5, 5, x, 12 + h + 8.6, z, accentM, 8);
        });
        top = 52;
      } else if (l.type === 'palace' || l.type === 'theatre' || l.type === 'museum') {
        box(g, 38, 13, 15, 0, 6.5, 0, body);
        box(g, 42, 2, 18, 0, 14, 0, stone);
        for (let i = -4; i <= 4; i++) cyl(g, 0.8, 0.8, 11, i * 4.2, 5.5, 9, mat('#e7e5e4'), 10);
        const ped = cone(g, 13, 6, 0, 18, 0, stone, 4);
        ped.rotation.y = Math.PI / 4; ped.scale.z = 0.55;
        if (l.type === 'theatre') { cyl(g, 3, 4, 8, 0, 24, 0, accentM, 12); top = 34; } else top = 28;
      } else if (l.type === 'skyscrapers') {
        [[-14, 0, 62], [0, -6, 84], [14, 2, 54], [6, 12, 42]].forEach(([x, z, h]) => {
          const t = cyl(g, 5.5, 8, h, x, h / 2, z, glyphMat(l.colour, l.accent, '▦', 'steel'), 6);
          t.rotation.y = 0.4;
          dyn.towers.push({ mesh: t, h, lean: 0.01 });
        });
        top = 96;
      } else if (l.type === 'needle') {
        cyl(g, 1.2, 5.5, 88, 0, 44, 0, stone, 14);
        cyl(g, 4.6, 3.4, 9, 0, 62, 0, accentM, 14);
        cyl(g, 0.16, 0.7, 30, 0, 103, 0, stone, 8);
        top = 124;
      } else if (l.type === 'stadium') {
        const bowl = cyl(g, 30, 24, 11, 0, 5.5, 0, glyphMat(l.colour, l.accent, '▦', 'steel'), 36);
        bowl.scale.z = 0.72;
        const pitch = cyl(g, 22, 22, 1.2, 0, 10.6, 0, clean ? mat('#2f7d32', {}, 'grass') : mat('#35402a', {}, 'trash'), 36);
        pitch.scale.z = 0.72;
        top = 22;
      } else if (l.type === 'arch') {
        box(g, 4, 26, 4, -11, 13, 0, stone);
        box(g, 4, 26, 4, 11, 13, 0, stone);
        box(g, 30, 5, 5, 0, 28, 0, stone);
        cone(g, 5, 10, 0, 35, 0, accentM, 10);
        top = 46;
      } else if (l.type === 'cathedral' || l.type === 'dome') {
        box(g, 24, 18, 20, 0, 9, 0, body);
        cyl(g, 7, 8.5, 12, 0, 24, 0, mat('#d6d3d1'), 18);
        const dome = ball(g, 8, 0, 33, 0, accentM);
        dome.scale.y = 1.25;
        cyl(g, 0.4, 1.4, 12, 0, 46, 0, stone, 10);
        [[-13, -8], [13, -8], [-13, 8], [13, 8]].forEach(([x, z]) => {
          cyl(g, 2.4, 3.2, 20, x, 10, z, body, 12);
          const d = ball(g, 3.2, x, 22.5, z, accentM);
          d.scale.y = 1.3;
        });
        top = 58;
      } else if (l.type === 'sister') {
        box(g, 20, 34, 16, 0, 17, 0, body);
        box(g, 13, 18, 12, 0, 43, 0, body);
        cyl(g, 2.6, 4.4, 16, 0, 60, 0, stone, 12);
        cone(g, 3.4, 12, 0, 74, 0, accentM, 12);
        top = 86;
      } else if (l.type === 'screens') {
        [[-13, -8, 0.5], [13, -6, -0.5], [-13, 10, 0.4], [13, 12, -0.4]].forEach(([x, z, ry], i) => {
          const screen = box(g, 13, 17, 1, x, 13, z, clean
            ? track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#0ea5e9', '#facc15', '', 'screenlit')), emissive: new THREE.Color(0x8899aa), emissiveIntensity: 0.35, roughness: 0.4 }))
            : glyphMat('#1c1a20', '#57534e', '✕', 'screen'), ry);
          dyn.screens.push(screen);
          box(g, 13.6, 0.8, 1.4, x, 22, z, mat(0x3a342e), ry);
          sign(g, clean ? `SCREEN ${i + 1} — LIT` : `SCREEN ${i + 1} — DEAD`, clean ? '#7dd3fc' : '#a8a29e', x, 25.5, z, 0.42);
        });
        cyl(g, 0.7, 1.1, 24, 0, 12, 0, stone, 10);
        ball(g, 2.2, 0, 25.5, 0, clean ? mat(0xfbbf24, { emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.9 }, 'steel') : mat('#57534e'));
        top = 38;
      } else if (l.type === 'clocktower') {
        box(g, 42, 16, 14, 4, 8, 0, body);
        for (let i = -3; i <= 4; i++) cone(g, 2.2, 8, i * 5.4 + 4, 20, 0, stone, 8);
        box(g, 8, 52, 8, -20, 26, 0, body);
        const face = cyl(g, 3.4, 3.4, 0.8, -20, 45, 4.4, mat('#e7e5e4', { emissive: new THREE.Color(clean ? 0xffe9b0 : 0x44403c), emissiveIntensity: clean ? 0.85 : 0.4 }), 24);
        face.rotation.x = Math.PI / 2;
        if (clean) {
          const hourHand = new THREE.Group(); hourHand.position.set(-20, 45, 5.0); g.add(hourHand);
          box(hourHand, 0.4, 2.0, 0.18, 0, 0.85, 0, mat(0x1c1917, {}, 'steel'));
          const minuteHand = new THREE.Group(); minuteHand.position.set(-20, 45, 5.15); g.add(minuteHand);
          box(minuteHand, 0.28, 3.0, 0.18, 0, 1.3, 0, mat(0x1c1917, {}, 'steel'));
          animators.push((t) => { minuteHand.rotation.z = -t * 0.5; hourHand.rotation.z = -t * 0.5 / 12 - 2.1; });
        }
        cone(g, 5.6, 16, -20, 60, 0, mat('#365314', {}, 'steel'), 4);
        top = 74;
      } else if (l.type === 'eye') {
        const wheel = new THREE.Group();
        wheel.position.set(0, 27, 0);
        g.add(wheel);
        ring(wheel, 25, 0.55, 0, 0, 0, accentM);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const spoke = box(wheel, 0.45, 49, 0.45, 0, 0, 0, stone);
          spoke.rotation.z = a;
          ball(wheel, 2.1, Math.cos(a) * 25, Math.sin(a) * 25, 0, mat('#334155', {}, 'windows'));
        }
        const legL = box(g, 1.2, 30, 1.2, -8, 13, 0, stone); legL.rotation.z = 0.3;
        const legR = box(g, 1.2, 30, 1.2, 8, 13, 0, stone); legR.rotation.z = -0.3;
        animators.push((t) => { wheel.rotation.z = clean ? t * 0.12 : Math.sin(t * 0.05) * 0.03; }); // clean: turning; without: still, creaking
        top = 60;
      } else if (l.type === 'shard') {
        const shard = cone(g, 11, 92, 0, 46, 0, glyphMat(l.colour, l.accent, '▦', 'steel'), 4);
        shard.rotation.y = Math.PI / 4;
        top = 100;
      } else if (l.type === 'gherkin') {
        const bodyMesh = ball(g, 9, 0, 30, 0, glyphMat(l.colour, l.accent, '▦', 'steel'));
        bodyMesh.scale.set(1, 3.4, 1);
        cyl(g, 7.5, 8.5, 10, 0, 5, 0, stone, 18);
        top = 68;
      } else if (l.type === 'fortress') {
        box(g, 34, 10, 26, 0, 5, 0, stone);
        box(g, 16, 24, 14, 0, 12, 0, body);
        [[-8, -7], [8, -7], [-8, 7], [8, 7]].forEach(([x, z]) => {
          cyl(g, 2.6, 3.2, 30, x, 15, z, stone, 12);
          cone(g, 3.4, 7, x, 33.5, z, mat('#44403c'), 12);
        });
        const moat = cyl(g, 27, 27, 0.7, 0, 0.35, 0, clean ? mat(0x1d6f9f, { roughness: 0.2 }, 'cleanwater') : mat('#35402a', {}, 'trash'), 32);
        moat.scale.z = 0.78;
        top = 44;
      } else if (l.type === 'towerbridge') {
        [[-17, 0], [17, 0]].forEach(([x, z]) => {
          box(g, 9, 38, 9, x, 19, z, body);
          cone(g, 6.4, 13, x, 44.5, z, mat('#1e3a5f', {}, 'steel'), 4);
        });
        box(g, 52, 2.2, 8, 0, 13, 0, stone);
        box(g, 34, 1.6, 5, 0, 31, 0, accentM);
        const bascule = box(g, 15, 1.4, 7, -7, 15.5, 0, clean ? mat('#7a9ab8', {}, 'steel') : mat('#57534e', {}, 'trash'));
        bascule.rotation.z = clean ? 0 : 0.34;
        top = 58;
      } else if (l.type === 'station') {
        box(g, 36, 15, 16, 0, 7.5, 0, body);
        const roof = cyl(g, 10, 10, 34, 0, 15, 0, stone, 18);
        roof.rotation.z = Math.PI / 2; roof.scale.z = 0.55;
        cyl(g, 1.6, 2.4, 30, -20, 15, 0, mat('#7f1d1d'), 12);
        cone(g, 3, 9, -20, 34.5, 0, stone, 12);
        top = 44;
      } else {
        box(g, 16, 38, 16, 0, 19, 0, body);
        top = 46;
      }
      sign(g, l.name, l.accent, 0, top, 0, 0.78);
      colliders.push({ x: l.x, z: l.z, r: 17 * (l.scale || 1) });
      dyn.towers.push({ mesh: g, h: top, lean: 0.008, group: true });
      return g;
    };
    city.landmarks.forEach(buildLandmark);

    // ---- 1 · WASTE PLANTS TOO BIG (without only) ----
    if (!clean) {
    const plants = new THREE.Group();
    plants.position.set(city.zones[0].x, 0, city.zones[0].z);
    scene.add(plants);
    dyn.plants.push(plants);
    [[-52, 34], [-18, 46], [18, 40], [52, 30]].forEach(([x, h], i) => {
      box(plants, 26, h * 0.55, 22, x, h * 0.275, 0, glyphMat('#33241a', '#dc2626', '⚙', 'hazard'));
      cyl(plants, 3, 4.2, h, x - 6, h / 2, -6, mat(0x6b3a1e), 14);
      cyl(plants, 2.4, 3.4, h * 0.8, x + 7, h * 0.4, 4, mat(0x6b3a1e), 14);
      plume(plants, x - 6, h + 1, -6, 0x3a2c20, 1.5);
      plume(plants, x + 7, h * 0.8 + 1, 4, 0x4a3b2c, 1.1);
      colliders.push({ x: city.zones[0].x + x, z: city.zones[0].z, r: 17 });
      sign(plants, `WASTE PLANT ${i + 1} — TOO BIG`, '#fca5a5', x, h + 13, 0, 0.58);
    });
    sign(plants, '1 · WASTE PLANTS TOO BIG', '#dc2626', 0, 66, 0, 1.05);
    sign(plants, 'NOTHING EXTRACTED · NOTHING SMELTED', '#fca5a5', 0, 58, 14, 0.62);

    }

    // ---- garbage overrunning every street (without only) ----
    if (!clean) {
    const pileMats = [glyphMat('#3d3626', '#65a30d', '♻', 'trash'), mat(0x4a4232, {}, 'trash'), mat(0x35402a, {}, 'trash'), mat(0x55483a, {}, 'trash')];
    const addPile = (x, z, r, h) => {
      const pile = cyl(scene, r * 0.3, r, h, x, h / 2, z, pileMats[Math.floor(rnd() * pileMats.length)], 16);
      dyn.piles.push({ mesh: pile, h, downtown: Math.hypot(x, z) < 95 });
      for (let i = 0; i < 3; i++) {
        ball(scene, 0.55 + rnd() * 0.5, x + (rnd() - 0.5) * r * 1.4, h * (0.3 + rnd() * 0.5), z + (rnd() - 0.5) * r * 1.4,
          mat([0xd8d2c4, 0x7ab8c9, 0xc9a86a][i % 3], {}, 'trash'));
      }
      return pile;
    };
    city.streets.forEach((st) => {
      const len = Math.hypot(st.to[0] - st.from[0], st.to[1] - st.from[1]);
      const steps = Math.max(2, Math.floor(len / 26));
      for (let i = 0; i <= steps; i++) {
        if (rnd() < 0.22) continue;
        const t = i / steps;
        addPile(
          st.from[0] + (st.to[0] - st.from[0]) * t + (rnd() - 0.5) * 7,
          st.from[1] + (st.to[1] - st.from[1]) * t + (rnd() - 0.5) * 7,
          3.4 + rnd() * 2.6, 2.2 + rnd() * 2.4);
      }
    });
    for (let i = 0; i < 52; i++) {
      const x = (rnd() - 0.5) * 380; const z = (rnd() - 0.5) * 380;
      if (!nearRiver(x, z, 24)) addPile(x, z, 2.6 + rnd() * 3, 1.8 + rnd() * 2.6);
    }
    sign(scene, '2 · GARBAGE STREETS', '#65a30d', city.zones[1].x, 15, city.zones[1].z, 0.95);
    sign(scene, 'COLLECTION FELL BEHIND', '#a3e635', city.zones[1].x, 11, city.zones[1].z, 0.6);
    sign(scene, 'GARBAGE WALL', '#a3e635', city.zones[1].x + 34, 9, city.zones[1].z + 42, 0.58);
    sign(scene, 'BINS OVERFLOWING', '#a3e635', city.zones[1].x - 24, 8, city.zones[1].z + 66, 0.55);

    } else {
      // Clean streets: trees and lit lamps along every mirrored street.
      city.streets.forEach((st) => {
        const dx = st.to[0] - st.from[0]; const dz = st.to[1] - st.from[1];
        const len = Math.hypot(dx, dz) || 1;
        const px = -dz / len; const pz = dx / len;
        const steps = Math.max(2, Math.floor(len / 30));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const side = i % 2 ? 1 : -1;
          const x = st.from[0] + dx * t + px * side * 7.5;
          const z = st.from[1] + dz * t + pz * side * 7.5;
          if (nearRiver(x, z, 21) || nearLandmark(x, z)) continue;
          if (i % 3 === 2) lamp(scene, x, z); else tree(scene, x, z, 0.9 + rnd() * 0.5);
        }
      });
    }

    // ---- 5 · parks (landfills without; green and open clean) ----
    city.parks.forEach((parkDef, parkIndex) => {
      const park = new THREE.Group();
      park.position.set(parkDef.x, 0, parkDef.z);
      scene.add(park);
      box(park, parkDef.w, 0.4, parkDef.d, 0, 0.2, 0, clean ? mat(0x3f7d2e, {}, 'grass') : mat(0x2e3d1e, {}, 'park'));
      if (clean) {
        box(park, parkDef.w * 0.92, 0.18, 3.2, 0, 0.42, 0, mat(0xd8cfb8, {}, 'pavement'));
        box(park, 3.2, 0.18, parkDef.d * 0.92, 0, 0.42, 0, mat(0xd8cfb8, {}, 'pavement'));
        const basin = cyl(park, 5.5, 6.5, 1.1, 0, 0.55, 0, mat(0xa8b8c4, {}, 'steel'), 24);
        basin.scale.z = 0.8;
        const fountain = cyl(park, 4.6, 4.6, 0.5, 0, 1.15, 0, mat(0x2a9fd8, { roughness: 0.15 }, 'cleanwater'), 24);
        fountain.scale.z = 0.8;
        cyl(park, 0.5, 0.9, 3.4, 0, 2.4, 0, mat(0xa8b8c4, {}, 'steel'), 12);
        plume(park, 0, 4.2, 0, 0xbfe3f7, 0.55);
        for (let i = 0; i < 14; i++) {
          const x = (rnd() - 0.5) * parkDef.w * 0.86;
          const z = (rnd() - 0.5) * parkDef.d * 0.86;
          if (Math.hypot(x, z) < 10 || Math.abs(x) < 3 || Math.abs(z) < 3) continue;
          tree(park, x, z, 0.95 + rnd() * 0.6);
        }
        [[-9, 4.5, 0], [9, 4.5, 0], [-9, -4.5, Math.PI], [9, -4.5, Math.PI]].forEach(([x, z, ry]) => bench(park, x, z, ry));
        [[-parkDef.w / 2 + 3, 0], [parkDef.w / 2 - 3, 0]].forEach(([x, z]) => lamp(park, x, z));
      }
      if (!clean) [[-0.25, -0.3, 14, 10], [0.18, -0.08, 17, 13], [-0.14, 0.24, 13, 8], [0.24, 0.34, 11, 7]].forEach(([fx, fz, r, h]) => {
        const x = fx * parkDef.w; const z = fz * parkDef.d;
        const mound = cyl(park, r * 0.25, r, h, x, h / 2, z, glyphMat('#35402a', '#65a30d', '♻', 'trash'), 20);
        dyn.piles.push({ mesh: mound, h, downtown: false });
        colliders.push({ x: parkDef.x + x, z: parkDef.z + z, r: r * 0.75 });
      });
      if (!clean) for (let i = 0; i < 8; i++) {
        cyl(park, 0.18, 0.4, 6, (rnd() - 0.5) * parkDef.w * 0.85, 3, (rnd() - 0.5) * parkDef.d * 0.85, mat(0x3a2c20), 7);
      }
      sign(park, clean ? parkDef.name : `${parkIndex === 0 ? '5 · ' : ''}${parkDef.name}`, clean ? '#22c55e' : '#65a30d', 0, 24, 0, 0.92);
      sign(park, parkDef.sign, clean ? '#86efac' : '#a3e635', 0, 20, 0, 0.58);
      if (parkIndex === 0) {
        const gulls = [];
        for (let i = 0; i < 6; i++) {
          const bird = box(park, 1.8, 0.18, 0.5, 0, 26, 0, mat(clean ? 0xffffff : 0xd8d2c4));
          gulls.push(bird); dyn.gulls.push(bird);
        }
        animators.push((t) => {
          gulls.forEach((bird, i) => {
            const a = t * (0.35 + i * 0.05) + i * 1.7;
            bird.position.set(Math.cos(a) * (16 + i * 3), 24 + Math.sin(t + i) * 2.4, Math.sin(a) * (16 + i * 3));
            bird.rotation.y = -a; bird.rotation.z = Math.sin(t * 6 + i) * 0.35;
          });
        });
      }
    });

    // ---- 6 · square (dead without; lit and living clean) ----
    if (clean) {
      const sq = city.landmarks.find((l) => l.type === 'screens') || city.landmarks[0];
      sign(scene, `${city.squareName} — LIT AND LIVING`, '#fbbf24', sq.x, 42, sq.z, 0.95);
      sign(scene, 'SCREENS LIT · PEOPLE OUT', '#7dd3fc', sq.x, 38, sq.z, 0.6);
    } else {
      sign(scene, `6 · ${city.zones[5].name}`, '#b45309', city.zones[5].x, 42, city.zones[5].z, 0.95);
      sign(scene, 'CROSSROADS CHOKED STILL', '#fbbf24', city.zones[5].x, 38, city.zones[5].z, 0.6);
    }

    // ---- 4 · transit entrances (flooded without; open clean) ----
    city.transitSpots.forEach(([x, z], i) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      box(g, 8, 3.6, 5.5, 0, 1.8, 0, glyphMat(clean ? '#d8e8f0' : '#24333a', '#0891b2', city.transitName[0], 'tile'));
      if (clean) {
        box(g, 7.2, 0.35, 4.8, 0, 0.55, 0, mat(0x9aa8b4, {}, 'pavement'));
        lamp(g, -5.2, 3.4); lamp(g, 5.2, 3.4);
      } else {
        const water = box(g, 7.2, 0.5, 4.8, 0, 1.15, 0, mat(0x14424a, { roughness: 0.2, metalness: 0.4 }, 'water'));
        dyn.waters.push(water);
      }
      const roundel = ring(g, 1.7, 0.32, 0, 6.4, 0, mat('#dc2626', {}, 'steel'));
      roundel.rotation.y = 0.5;
      sign(g, clean ? `${city.transitName} ${i + 1} — OPEN` : `${city.transitName} ${i + 1} — FLOODED`, '#7dd3fc', 0, 9.5, 0, 0.58);
      colliders.push({ x, z, r: 5.5 });
    });
    if (clean) sign(scene, `${city.transitName} RUNNING`, '#0891b2', city.transitSpots[0][0], 15, city.transitSpots[0][1], 0.95);
    else sign(scene, `4 · FLOODED ${city.transitName}`, '#0891b2', city.zones[3].x, 15, city.zones[3].z, 0.95);

    // ---- 3 · smog (without only) + 8 · traffic ----
    if (!clean) {
    sign(scene, `3 · ${city.zones[2].name}`, '#d97706', city.zones[2].x, 32, city.zones[2].z, 0.95);
    sign(scene, 'AIR NEVER FILTERED', '#fbbf24', city.zones[2].x, 28, city.zones[2].z, 0.6);
    [[0, -12], [12, 12]].forEach(([dx, dz]) => {
      const x = city.zones[2].x + dx; const z = city.zones[2].z + dz;
      cyl(scene, 1.8, 2.4, 30, x, 15, z, mat(0x6b3a1e), 14);
      plume(scene, x, 31, z, 0x4a3b2c, 1.2);
      colliders.push({ x, z, r: 3.4 });
    });
    }
    const cars = [];
    city.trafficStreets.forEach((streetIndex, lane) => {
      const st = city.streets[streetIndex];
      for (let i = 0; i < 4; i++) {
        const car = new THREE.Group();
        const carPaint = ['#dc2626', '#2563eb', '#f59e0b', '#16a34a', '#e7e5e4', '#7c3aed'][(lane * 4 + i) % 6];
        box(car, 2, 1.1, 4.4, 0, 0.85, 0, clean ? glyphMat(carPaint, '#ffffff', '▤', 'steel') : glyphMat('#33241a', '#c2410c', '▤', 'steel'));
        box(car, 1.8, 0.9, 2.2, 0, 1.8, -0.2, clean ? mat(0x2c4a63, {}, 'litwindows') : mat(0x2e2620, {}, 'windows'));
        if (clean) {
          ball(car, 0.22, -0.65, 0.85, 2.25, mat(0xfff3c4, { emissive: new THREE.Color(0xffd97a), emissiveIntensity: 1.6 }, 'steel'));
          ball(car, 0.22, 0.65, 0.85, 2.25, mat(0xfff3c4, { emissive: new THREE.Color(0xffd97a), emissiveIntensity: 1.6 }, 'steel'));
        }
        scene.add(car);
        cars.push({ car, st, offset: (i / 4 + lane * 0.13) % 1, dir: lane % 2 ? 1 : -1, laneOffset: lane % 2 ? 2.2 : -2.2 });
        if (!clean) plume(car, 0.6, 0.7, -2.6, 0x55483a, 0.3);
      }
    });
    dyn.cars = cars;
    animators.push((t) => {
      cars.forEach(({ car, st, offset, dir, laneOffset }, i) => {
        const raw = offset + t * 0.018 * (dyn.traffic ?? 1) * dir;
        const u = ((raw % 1) + 1) % 1;
        const dx = st.to[0] - st.from[0]; const dz = st.to[1] - st.from[1];
        const len = Math.hypot(dx, dz) || 1;
        const px = -dz / len; const pz = dx / len;
        // windstorm gusts shove cars sideways in their lane
        const shove = clean ? 0 : (dyn.wind.gust || 0) * Math.sin(t * 2.2 + i * 1.9) * 0.85;
        car.position.set(
          st.from[0] + dx * u + px * (laneOffset + shove),
          Math.abs(shove) * 0.05,
          st.from[1] + dz * u + pz * (laneOffset + shove));
        car.rotation.y = Math.atan2(dx * dir, dz * dir) + shove * 0.05;
        car.rotation.z = shove * 0.035;
      });
    });
    if (clean) {
      const ts = city.streets[city.trafficStreets[0]];
      sign(scene, 'TRAFFIC FLOWING', '#22c55e', (ts.from[0] + ts.to[0]) / 2, 16, (ts.from[1] + ts.to[1]) / 2, 0.95);
      sign(scene, 'STREETS MOVING · LAMPS LIT', '#86efac', (ts.from[0] + ts.to[0]) / 2, 12, (ts.from[1] + ts.to[1]) / 2, 0.6);
    } else {
      sign(scene, `8 · ${city.zones[7].name}`, '#c2410c', city.zones[7].x, 16, city.zones[7].z, 0.95);
      sign(scene, 'EXHAUST AT STREET LEVEL', '#fb923c', city.zones[7].x, 12, city.zones[7].z, 0.6);
    }

    // ---- 7 · river (garbage patch without; boats clean) ----
    if (!clean) {
    const debrisGroup = new THREE.Group(); scene.add(debrisGroup); dyn.debris = debrisGroup;
    const debris = [];
    for (let i = 0; i < 130; i++) {
      const p = city.river[Math.floor(rnd() * city.river.length)];
      const d = box(debrisGroup, 1 + rnd() * 2.6, 0.35, 0.8 + rnd() * 1.6,
        p[0] + (rnd() - 0.5) * 90, 0.8, p[1] + (rnd() - 0.5) * 30,
        mat([0xd8d2c4, 0x7ab8c9, 0xc9a86a, 0x9ab87a, 0xb87a8a][i % 5], {}, 'trash'));
      d.rotation.y = rnd() * Math.PI;
      debris.push({ d, ph: rnd() * 6 });
    }
    animators.push((t) => {
      debris.forEach(({ d, ph }) => { d.position.y = 0.8 + Math.sin(t * 1.3 + ph) * 0.16; });
    });
    sign(scene, `7 · ${city.zones[6].name}`, '#0e7490', city.zones[6].x, 18, city.zones[6].z, 0.95);
    sign(scene, 'NO ATLANTIS · NO EXTRACTION', '#7dd3fc', city.zones[6].x, 14, city.zones[6].z, 0.6);

    } else {
      const boats = [];
      for (let i = 0; i < 3; i++) {
        const boat = new THREE.Group();
        box(boat, 3.4, 1.1, 11, 0, 0.9, 0, glyphMat(['#b91c1c', '#1d6f9f', '#e8dcc0'][i], '#ffffff', '▤', 'steel'));
        box(boat, 2.6, 1.6, 5.5, 0, 2.2, -0.6, glyphMat('#f5f0e6', '#38bdf8', '▦', 'litwindows'));
        cyl(boat, 0.12, 0.18, 6.5, 0, 5.4, 2.6, mat(0x6b4a2a), 8);
        scene.add(boat);
        boats.push({ boat, offset: i / 3, speed: 0.008 + i * 0.0022, dir: i % 2 ? -1 : 1 });
      }
      animators.push((t) => {
        boats.forEach(({ boat, offset, speed, dir }) => {
          const raw = offset + t * speed * dir;
          const u = ((raw % 1) + 1) % 1;
          const segFloat = u * (city.river.length - 1);
          const seg = Math.min(city.river.length - 2, Math.floor(segFloat));
          const f = segFloat - seg;
          const a = city.river[seg]; const b = city.river[seg + 1];
          boat.position.set(a[0] + (b[0] - a[0]) * f, 0.35 + Math.sin(t * 1.4 + offset * 9) * 0.12, a[1] + (b[1] - a[1]) * f);
          boat.rotation.y = Math.atan2((b[0] - a[0]) * dir, (b[1] - a[1]) * dir);
        });
      });
      sign(scene, 'RIVER CLEAN · BOATS OUT', '#38bdf8', riverMid[0], 18, riverMid[1], 0.85);
    }

    // ---- WINDSTORM: light garbage + cardboard in the gusts (without only) ----
    // Garbage flies in the wind in ratio to the landfills
    // themselves; today already garbage everywhere, centre bad.
    // Paper, cardboard, bags and cans tumble down the streets;
    // gusts shove the cars sideways; now and then a piece slaps
    // the character in the face, sticks a beat, then blows off.
    let faceSlap = { state: 'none' };
    // Windstorm state hoisted: the wind animator below closes over
    // these, so they cannot live inside the if (!clean) block.
    let WIND_MAX = 900;
    let windMeshes = []; let windPieces = [];
    let litterMesh = null; let litterPieces = [];
    let dummy = null; let faceCard = null;
    if (!clean) {
    const windKinds = [
      { kind: 'paper', base: '#e8e2d2', accent: '#b45309', w: 0.85, h: 1.1 },
      { kind: 'cardboard', base: '#a87c4a', accent: '#7a5526', w: 1.7, h: 1.25 },
      { kind: 'bag', base: '#2e2a30', accent: '#65a30d', w: 0.9, h: 1.1 },
      { kind: 'can', base: '#b8bcc4', accent: '#dc2626', w: 0.42, h: 0.62 },
    ];
    windMeshes = windKinds.map(({ kind, base, accent, w, h }) => {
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
    windPieces = [];
    for (let i = 0; i < WIND_MAX; i++) {
      const roll = rnd();
      const home = roll < 0.55
        ? { x: (rnd() - 0.5) * 210, z: (rnd() - 0.5) * 210 }
        : roll < 0.8
          ? { x: city.parks[0].x + (rnd() - 0.5) * 130, z: city.parks[0].z + (rnd() - 0.5) * 130 }
          : { x: (rnd() - 0.5) * 400, z: (rnd() - 0.5) * 400 };
      windPieces.push({
        mesh: i % windKinds.length, slot: Math.floor(i / windKinds.length),
        x: home.x, z: home.z, y: 0.4 + rnd() * 7,
        ph: rnd() * Math.PI * 2, spin: 1.5 + rnd() * 4,
        drift: 0.6 + rnd() * 1.1, lift: 0.5 + rnd() * 2.6,
      });
    }
    litterMesh = new THREE.InstancedMesh(
      track(new THREE.PlaneGeometry(0.8, 0.55)),
      track(new THREE.MeshStandardMaterial({
        map: track(wrapTexture('#4a4232', '#65a30d', '', 'trash')),
        side: THREE.DoubleSide, roughness: 1,
      })), WIND_MAX);
    litterMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    litterMesh.frustumCulled = false;
    scene.add(litterMesh);
    litterPieces = [];
    for (let i = 0; i < WIND_MAX; i++) {
      const centre = rnd() < 0.62;
      litterPieces.push({
        x: centre ? (rnd() - 0.5) * 220 : (rnd() - 0.5) * 400,
        z: centre ? (rnd() - 0.5) * 220 : (rnd() - 0.5) * 400,
        rot: rnd() * Math.PI * 2, s: 0.7 + rnd() * 1.5,
      });
    }
    dummy = new THREE.Object3D();
    faceCard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.5, 1.1)),
      track(new THREE.MeshStandardMaterial({
        map: track(wrapTexture('#a87c4a', '#7a5526', '', 'cardboard')),
        side: THREE.DoubleSide, roughness: 0.9,
      })));
    faceCard.visible = false;
    scene.add(faceCard);
    faceSlap = { state: 'wait', t: 7 + rnd() * 8, from: new THREE.Vector3(), spin: 0 };
    sign(scene, 'WIND-BLOWN GARBAGE ∝ LANDFILLS', '#a3e635', city.spawn.x + 28, 12, city.spawn.z - 22, 0.68);
    sign(scene, 'TODAY: GARBAGE EVERYWHERE', '#fbbf24', city.spawn.x, 14, city.spawn.z - 34, 0.76);
    sign(scene, 'CENTRE ALREADY BAD', '#fbbf24', city.spawn.x - 42, 11, city.spawn.z - 58, 0.62);

    } else {
      // Clean sky life: drifting wrapped clouds, birds over the river.
      const clouds = [];
      for (let i = 0; i < 12; i++) {
        const cloud = new THREE.Group();
        const cx = (rnd() - 0.5) * 560; const cz = (rnd() - 0.5) * 560; const cy = 95 + rnd() * 55;
        for (let j = 0; j < 4; j++) {
          const puff = ball(cloud, 7 + rnd() * 8, (rnd() - 0.5) * 26, (rnd() - 0.5) * 4, (rnd() - 0.5) * 10,
            mat(0xffffff, { transparent: true, opacity: 0.82, roughness: 1 }, 'cloud'));
          puff.scale.y = 0.45;
        }
        cloud.position.set(cx, cy, cz);
        scene.add(cloud);
        clouds.push({ cloud, speed: 1.1 + rnd() * 1.4 });
      }
      const riverBirds = [];
      for (let i = 0; i < 7; i++) {
        const bird = box(scene, 1.9, 0.18, 0.55, 0, 30, 0, mat(0xffffff));
        riverBirds.push(bird);
      }
      animators.push((t, dt) => {
        clouds.forEach(({ cloud, speed }) => {
          cloud.position.x += speed * dt;
          if (cloud.position.x > 330) cloud.position.x = -330;
        });
        riverBirds.forEach((bird, i) => {
          const a = t * (0.22 + i * 0.03) + i * 1.9;
          bird.position.set(riverMid[0] + Math.cos(a) * (34 + i * 6), 30 + Math.sin(t * 0.9 + i) * 3, riverMid[1] + Math.sin(a) * (34 + i * 6));
          bird.rotation.y = -a; bird.rotation.z = Math.sin(t * 6 + i) * 0.35;
        });
      });
      sign(scene, 'BLUE SKY · SUN OUT', '#38bdf8', city.spawn.x + 28, 12, city.spawn.z - 22, 0.68);
      sign(scene, `${city.name.toUpperCase()} — CLEAN AND LIVING`, '#22c55e', city.spawn.x, 14, city.spawn.z - 34, 0.76);
    }

    city.zones.forEach((z) => {
      const l = new THREE.PointLight(new THREE.Color(z.accent), clean ? 900 : 2000, 190, 1.9);
      l.position.set(z.x, 34, z.z); scene.add(l);
      animators.push((t) => { l.intensity = (clean ? 850 : 1880) + Math.sin(t * 1.6 + z.index) * (clean ? 90 : 240); });
    });
    sign(scene, city.title, city.accent, city.spawn.x, 34, city.spawn.z - 18, 1.25);
    sign(scene, clean ? 'HONEST MIRROR · LIVING CITY' : 'HONEST SIMULATION · NOT A FORECAST', clean ? '#bfe3f7' : '#e8dcc8', city.spawn.x, 29, city.spawn.z - 18, 0.72);

    // ---- TIMELINE: TODAY -> 10,000 years, 100-year steps ----
    let appliedYear = null;
    if (!clean) animators.push(() => {
      const year = yearRef && yearRef.current ? yearRef.current : 0;
      if (year === appliedYear) return;
      appliedYear = year;
      const tl = cityTimeline(city, year);
      scene.fog.near = 65 - tl.smog * 40;
      scene.fog.far = 640 - tl.smog * 380;
      scene.fog.color.setHex(0x3d2d1a).lerp(new THREE.Color(0x1c130c), tl.smog);
      skyDome.material.emissiveIntensity = 1 - tl.smog * 0.45;
      sunDisc.material.opacity = 0.55 * tl.sunDim + 0.12;
      sunDisc.material.emissiveIntensity = 1.1 * tl.sunDim;
      sun.intensity = 1.7 * (0.45 + tl.sunDim * 0.55);
      dyn.piles.forEach(({ mesh, h, downtown }) => {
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

    const playerRef = { current: null };
    if (!clean) animators.push((t, dt) => {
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
        if (piece.x > 210) piece.x = -210;
        if (piece.z > 210) piece.z = -210;
        if (piece.z < -210) piece.z = 210;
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
            new THREE.Vector3(player.x, 1.95, player.z), k);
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
    const portalList = clean ? cleanPortals(city) : cityPortals(city);
    portalList.forEach((portal, i) => {
      const angle = (i / portalList.length) * Math.PI * 2 + Math.PI / portalList.length;
      const x = city.spawn.x + Math.sin(angle) * 46;
      const z = city.spawn.z + Math.cos(angle) * 34;
      const colour = portal.kind === 'elevator' ? '#fbbf24'
        : portal.kind === 'city' ? '#7dd3fc' : portal.kind === 'without' ? '#f59e0b' : '#5eead4';
      const arch = ring(scene, 3.4, 0.32, x, 3.8, z,
        mat(colour, { emissive: new THREE.Color(colour), emissiveIntensity: 1.5 }));
      arch.lookAt(city.spawn.x, 3.8, city.spawn.z);
      const disc = new THREE.Mesh(track(new THREE.CircleGeometry(3.05, 36)),
        track(new THREE.MeshStandardMaterial({ map: track(wrapTexture(colour, '#ffffff', '◎')), transparent: true, opacity: 0.34, side: THREE.DoubleSide, emissive: new THREE.Color(colour), emissiveIntensity: 0.8 })));
      disc.position.set(x, 3.8, z); disc.lookAt(city.spawn.x, 3.8, city.spawn.z); scene.add(disc);
      sign(scene, portal.label.toUpperCase(), colour, x, 8.6, z, 0.58);
      portalMeshes.push({ ...portal, x, z, arch, disc });
      animators.push((t) => {
        arch.rotation.z = t * 0.7 + i;
        disc.material.opacity = 0.22 + 0.1 * Math.sin(t * 2.4 + i);
      });
    });

    // ---- character: solid, forward, backpack on the back ----
    const character = new THREE.Group();
    const suit = mat(clean ? 0x1d5c6e : 0x4a4238);
    const torso = cyl(character, 0.34, 0.42, 0.95, 0, 1.18, 0, suit, 14);
    torso.scale.z = 0.72;
    ball(character, 0.3, 0, 1.98, 0, mat(0xd9b48f));
    box(character, 0.58, 0.78, 0.3, 0, 1.24, -0.42,
      track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#33291e', city.accent, 'Ω')), roughness: 0.8 })));
    const legL = cyl(character, 0.14, 0.17, 0.85, -0.2, 0.45, 0, suit, 10);
    const legR = cyl(character, 0.14, 0.17, 0.85, 0.2, 0.45, 0, suit, 10);
    const armL = cyl(character, 0.11, 0.13, 0.8, -0.52, 1.2, 0, suit, 10);
    const armR = cyl(character, 0.11, 0.13, 0.8, 0.52, 1.2, 0, suit, 10);
    scene.add(character);
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world

    const player = { x: city.spawn.x, z: city.spawn.z, yaw: Math.PI, speed: 0 };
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
          process: clean ? cleanCityState(elapsed) : cityState(elapsed),
          x: Math.round(player.x), z: Math.round(player.z), lookYaw: look.yaw,
        });
      }
      droneSwarm.update(dt, { x: player.x, y: 0, z: player.z, yaw: player.yaw });
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    try {
      window[clean ? '__cleanCity' : '__cityWithoutRenewal'] = {
        ...(clean ? { clean: true } : null),
        ready: true,
        city: city.slug,
        portals: portalMeshes.map((p) => ({ label: p.label, route: p.route })),
        zones: city.zones.map((z) => z.name),
        landmarks: city.landmarks.map((l) => l.name),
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

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-label={clean ? `${city.name} clean mirror 3D city` : `${city.name} Without Renewal 3D city`} />;
}
