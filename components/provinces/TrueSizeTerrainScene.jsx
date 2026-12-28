'use client';

// TrueSizeTerrainScene — Layer 1 landmass + terrain and Layer 2
// water surfaces at TRUE SIZE
// (1 unit = 1 metre) with scale-to-fit zoom (Merlin, Dec 22 2026:
// "You can scale down to fit, think zoom... in a 3d space, we can
// do better than any other maps program in earth right now") and
// the Olympus Map Node interaction pattern finished on open data:
// search -> target-lock -> zoom-flight -> standing there, camera
// lock / free pan / RE-CENTER, route line + true distance. No
// Google runtime, no telemetry, no copied keys (plan Section 0).
//
// Floating origin: player renders at 0,0; terrain chunk streams
// around the view centre, widening/coarsening with altitude so
// the whole province fits, then pinch continuously to one street.
// Layer 0 register places plot as dots (gold = REM original,
// cyan = official patch) with priority labels by zoom band.
// Layer 3 placement: every register place signposted (name + REM
// type) with a population-tier footprint disc at its validated
// position (official-polygon checked, outliers corrected).
// Layer 4 roads + streetlights: real NRN centrelines (StatsCan,
// OGL-Canada) as true-width asphalt ribbons + centreline symbol at
// province zoom, route/street labels by band, modelled LED
// streetlights to BC municipal spacing near towns (never rural).
// Layers 6+ plug in as extraLayers (markers/lines/labels/movers
// at true metres, floating origin, priority labels by band):
// 6 crossings, 7 utilities, 8 built, 9 nature, airports, 10 life.
// Layer 5 rail + stations + trains: real NRWN track/stations
// (OGL-Canada) as ballast ribbons with ties/rails wrap, station
// platforms + labels by type, modelled consists (VIA, Rocky
// Mountaineer, West Coast Express, SkyTrain, CN/CPKC/SRY freight)
// moving on real paths at true speeds — not live positions.
// Texture wraps EVERY layer (Dec 23 2026): inventory in
// lib/british-columbia/wraps.js — catalog art where it fits,
// procedural pattern elsewhere, all mirrored every edge; symbol
// lines dashed per layer. No bare flat colours.
// Layer 2 water: sea at 0 m, lakes/reservoirs at researched
// surface elevations, river ribbons source->mouth (representative
// true-metre widths + centreline symbol at province zoom, named
// honestly), waterfalls at researched heights, animated wrapped
// water texture with sun glint. Later layers build on this.

import { useEffect, useRef } from 'react';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import {
  metresToLatLon, latLonToMetres, trueDistanceM, TERRAIN,
  ZOOM, bandForAltM, chunkForAltM, viewWidthM,
} from '@/lib/provinces/true-size';

// ---- Texture wraps for every layer (Merlin, Dec 23 2026) ----
// Inventory: lib/british-columbia/wraps.js (BC_WRAP_SURFACES).
// Every surface wears its wrap mirrored in every edge; catalog art
// swaps in async where the inventory names it, procedural pattern
// underneath so nothing is ever bare. Symbol lines wear dashed
// wrap patterns (dash/gap per layer).
// Extra-layer line/mover points arrive as [lat, lon] pairs from
// the factory, but bespoke adapters / future data may carry
// { lat, lon } objects — destructuring those threw "object is
// not iterable" and killed the whole world (Dec 28 2026,
// /olancho: 981 factory regions carried the object shape).
// Read either shape; never crash on a point.
function latLonPair(p) {
  return Array.isArray(p) ? p : [p && p.lat, p && p.lon];
}

function seededRnd(seedText) {
  let seed = 41;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
}

function paintWrap(surface) {
  const { kind, base, accent } = surface;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const rnd = seededRnd(surface.id + base + accent);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  const speckle = (n, alpha, size, dark = '#101408') => {
    for (let i = 0; i < n; i++) {
      x.globalAlpha = alpha * (0.4 + rnd());
      x.fillStyle = rnd() < 0.55 ? accent : dark;
      x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * size, 1 + rnd() * size);
    }
    x.globalAlpha = 1;
  };
  const lines = (step, vertical, alpha, width = 2) => {
    x.globalAlpha = alpha; x.strokeStyle = accent; x.lineWidth = width;
    for (let i = 0; i <= 256; i += step) {
      x.beginPath();
      if (vertical) { x.moveTo(i, 0); x.lineTo(i, 256); } else { x.moveTo(0, i); x.lineTo(256, i); }
      x.stroke();
    }
    x.globalAlpha = 1;
  };
  if (kind === 'terrain') {
    speckle(900, 0.22, 3);
    x.globalAlpha = 0.16; x.strokeStyle = accent; x.lineWidth = 2;
    for (let r = 18; r < 190; r += 26) { // contour rings
      x.beginPath(); x.arc(128, 128, r, 0, Math.PI * 2); x.stroke();
    }
    x.globalAlpha = 1;
  } else if (kind === 'sky') {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, base); g.addColorStop(1, accent);
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { // cloud puffs
      x.globalAlpha = 0.1 + rnd() * 0.2; x.fillStyle = '#ffffff';
      x.beginPath();
      x.ellipse(rnd() * 256, rnd() * 256, 22 + rnd() * 42, 7 + rnd() * 12, 0, 0, Math.PI * 2);
      x.fill();
    }
    x.globalAlpha = 1;
  } else if (kind === 'glow' || kind === 'glow-pool' || kind === 'beam') {
    const g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, base); g.addColorStop(1, accent);
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    if (kind === 'beam') lines(32, true, 0.35, 3);
  } else if (kind === 'waves' || kind === 'falls' || kind === 'mist') {
    const g = x.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, base); g.addColorStop(0.5, accent); g.addColorStop(1, base);
    x.globalAlpha = kind === 'mist' ? 0.5 : 0.55;
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.globalAlpha = 1;
    for (let i = 0; i < 90; i++) {
      x.globalAlpha = 0.08 + rnd() * 0.22;
      x.strokeStyle = rnd() < 0.6 ? '#ffffff' : accent;
      x.lineWidth = 1 + rnd() * 2.4;
      const y0 = rnd() * 256; const amp = 2 + rnd() * 5; const len = 34 + rnd() * 90;
      const x0 = rnd() * 256;
      x.beginPath();
      for (let t = 0; t <= 1.001; t += 0.12) {
        if (kind === 'falls') x.lineTo(y0 + Math.sin(t * Math.PI * 2) * amp, x0 + len * t);
        else x.lineTo(x0 + len * t, y0 + Math.sin(t * Math.PI * 2) * amp);
      }
      x.stroke();
    }
    x.globalAlpha = 1;
  } else if (kind === 'asphalt' || kind === 'runway') {
    speckle(1600, 0.16, 2.5, '#22262b');
    x.globalAlpha = 0.95; x.fillStyle = '#e8e4d8';
    x.fillRect(0, 6, 256, 5); x.fillRect(0, 245, 256, 5); // edge lines
    x.fillStyle = kind === 'runway' ? '#ffffff' : '#f5c542';
    x.fillRect(18, 122, 92, kind === 'runway' ? 12 : 8); // centre dash
    if (kind === 'runway') { // threshold bars
      x.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) x.fillRect(8, 34 + i * 34, 44, 14);
    }
    x.globalAlpha = 1;
  } else if (kind === 'rail') {
    speckle(2200, 0.22, 3, '#38312a');
    x.fillStyle = '#4a3421';
    for (let tx = 0; tx < 256; tx += 32) x.fillRect(tx, 28, 14, 200); // ties
    x.fillStyle = accent;
    x.fillRect(0, 82, 256, 7); x.fillRect(0, 167, 256, 7); // rails
    x.fillStyle = '#8b98a3';
    x.fillRect(0, 89, 256, 3); x.fillRect(0, 174, 256, 3);
  } else if (kind === 'windows') {
    speckle(300, 0.1, 3, '#8a94a0');
    for (let r = 0; r < 8; r++) for (let col = 0; col < 6; col++) {
      x.globalAlpha = 0.55 + rnd() * 0.4;
      x.fillStyle = rnd() < 0.3 ? '#ffe9a8' : accent; // some lit
      x.fillRect(12 + col * 42, 12 + r * 31, 26, 18);
    }
    x.globalAlpha = 1;
  } else if (kind === 'canopy') {
    for (let i = 0; i < 240; i++) {
      x.globalAlpha = 0.3 + rnd() * 0.45;
      x.fillStyle = rnd() < 0.5 ? accent : '#173d22';
      x.beginPath();
      x.ellipse(rnd() * 256, rnd() * 256, 9 + rnd() * 14, 6 + rnd() * 9, rnd() * Math.PI, 0, Math.PI * 2);
      x.fill();
    }
    x.globalAlpha = 1;
  } else if (kind === 'crop-rows') {
    lines(18, false, 0.55, 7);
    speckle(500, 0.18, 2.5, '#4a5c1c');
  } else if (kind === 'truss' || kind === 'copper-grid') {
    lines(64, true, 0.7, 5); lines(64, false, 0.7, 5);
    x.globalAlpha = 0.65; x.strokeStyle = accent; x.lineWidth = 4;
    for (let i = -256; i < 256; i += 64) { // diagonals
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke();
      x.beginPath(); x.moveTo(i + 256, 0); x.lineTo(i, 256); x.stroke();
    }
    x.globalAlpha = 1; speckle(240, 0.12, 2.5, '#334155');
  } else if (kind === 'containers') {
    const cols = ['#b45309', '#1d7fb8', '#2f7d4f', '#b91c1c', accent];
    for (let r = 0; r < 4; r++) {
      x.globalAlpha = 0.85; x.fillStyle = cols[r % cols.length];
      x.fillRect(0, r * 64, 256, 60);
    }
    x.globalAlpha = 1; lines(16, true, 0.4, 2); // corrugation
  } else if (kind === 'glass') {
    const g = x.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, accent); g.addColorStop(0.5, base); g.addColorStop(1, accent);
    x.globalAlpha = 0.75; x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.globalAlpha = 1;
    lines(42, true, 0.55, 3); lines(42, false, 0.55, 3); // mullions
  } else if (kind === 'hull' || kind === 'fuselage' || kind === 'livery') {
    x.fillStyle = accent; x.fillRect(0, 168, 256, 26); // waterline / cheatline
    x.fillRect(0, 52, 256, 8);
    for (let i = 0; i < 10; i++) { // portholes / windows
      x.globalAlpha = 0.9; x.fillStyle = '#123f63';
      x.beginPath(); x.arc(20 + i * 24, 96, 7, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1; speckle(200, 0.08, 2, '#94a3b8');
  } else if (kind === 'dam-concrete' || kind === 'concrete' || kind === 'stone') {
    speckle(1100, 0.14, 3, '#6b7280');
    lines(64, false, 0.45, 3); lines(85, true, 0.35, 2); // pour joints / courses
    if (kind === 'dam-concrete') { x.fillStyle = accent; x.fillRect(0, 0, 256, 14); }
  } else if (kind === 'tanks') {
    for (let i = 0; i < 3; i++) {
      x.globalAlpha = 0.8; x.fillStyle = accent;
      x.beginPath(); x.arc(48 + i * 80, 128, 34, 0, Math.PI * 2); x.fill();
      x.globalAlpha = 0.9; x.fillStyle = base;
      x.beginPath(); x.arc(48 + i * 80, 128, 24, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1; lines(64, false, 0.3, 3);
  } else if (kind === 'rock') {
    speckle(1500, 0.25, 4, '#1c1917');
    x.globalAlpha = 0.4; x.strokeStyle = accent; x.lineWidth = 3;
    for (let i = 0; i < 14; i++) { // strata / cracks
      const y0 = rnd() * 256;
      x.beginPath(); x.moveTo(0, y0);
      x.bezierCurveTo(85, y0 + (rnd() * 30 - 15), 170, y0 + (rnd() * 30 - 15), 256, y0);
      x.stroke();
    }
    x.globalAlpha = 1;
  } else if (kind === 'wood' || kind === 'planks') {
    lines(64, false, 0.6, 4);
    x.globalAlpha = 0.35; x.strokeStyle = accent; x.lineWidth = 2;
    for (let i = 0; i < 30; i++) {
      const y0 = rnd() * 256;
      x.beginPath(); x.moveTo(0, y0);
      x.bezierCurveTo(85, y0 + 4, 170, y0 - 4, 256, y0 + 2); x.stroke();
    }
    x.globalAlpha = 1;
  } else if (kind === 'rings' || kind === 'dot') {
    x.clearRect(0, 0, 256, 256);
    for (let r = 118; r > 12; r -= 26) {
      x.globalAlpha = 0.85; x.strokeStyle = r % 52 < 26 ? base : accent; x.lineWidth = 11;
      x.beginPath(); x.arc(128, 128, r, 0, Math.PI * 2); x.stroke();
    }
    x.globalAlpha = 1; x.fillStyle = base;
    x.beginPath(); x.arc(128, 128, 15, 0, Math.PI * 2); x.fill();
  } else if (kind === 'weave' || kind === 'canvas-pack' || kind === 'fur' || kind === 'skin') {
    if (kind === 'fur') {
      x.globalAlpha = 0.5; x.strokeStyle = accent; x.lineWidth = 2;
      for (let i = 0; i < 420; i++) {
        const x0 = rnd() * 256; const y0 = rnd() * 256;
        x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + 4, y0 + 12 + rnd() * 10); x.stroke();
      }
      x.globalAlpha = 1;
    } else {
      lines(8, true, 0.3, 2); lines(8, false, 0.3, 2);
      speckle(260, 0.1, 2, '#00000022');
    }
    if (kind === 'canvas-pack') { x.fillStyle = accent; x.fillRect(0, 96, 256, 22); x.fillRect(108, 0, 22, 256); }
  } else if (kind === 'galvanized' || kind === 'led-head' || kind === 'painted-post') {
    speckle(700, 0.16, 2.5, '#475569');
    lines(85, false, 0.4, 4);
    if (kind === 'led-head') {
      x.fillStyle = '#ffffff'; x.globalAlpha = 0.95;
      for (let r = 0; r < 3; r++) for (let col = 0; col < 6; col++) {
        x.beginPath(); x.arc(26 + col * 42, 52 + r * 76, 13, 0, Math.PI * 2); x.fill();
      }
      x.globalAlpha = 1;
    }
    if (kind === 'painted-post') { x.fillStyle = accent; x.fillRect(0, 108, 256, 40); }
  } else if (kind === 'label-plate') {
    x.strokeStyle = accent; x.lineWidth = 10;
    x.strokeRect(10, 10, 236, 236);
    speckle(160, 0.12, 2, '#000000');
  } else {
    speckle(700, 0.2, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (surface.repeat && surface.repeat !== 1) tex.repeat.set(surface.repeat, surface.repeat);
  return tex;
}

// Label plates wear the register-label wrap colours (inventory-set).
let LABEL_PLATE = { base: 'rgba(6,32,48,0.85)', accent: '#f5c542' };
function labelSprite(text, sub = '') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = sub ? 104 : 68;
  const x = c.getContext('2d');
  x.fillStyle = LABEL_PLATE.base;
  x.beginPath(); x.roundRect(4, 4, c.width - 8, c.height - 8, 26); x.fill();
  x.strokeStyle = LABEL_PLATE.accent; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#eaf6ff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 40;
  x.font = `900 ${size}px system-ui, sans-serif`;
  while (x.measureText(text).width > c.width - 44 && size > 17) {
    size -= 2; x.font = `900 ${size}px system-ui, sans-serif`;
  }
  x.fillText(text, c.width / 2, sub ? 34 : c.height / 2 + 1);
  if (sub) {
    x.font = '600 26px system-ui, sans-serif'; x.fillStyle = '#ffe9a8';
    x.fillText(sub, c.width / 2, 76);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, fog: true,
  }));
  sprite.scale.set(220, 220 * c.height / c.width, 1);
  sprite.userData.aspect = c.height / c.width;
  return sprite;
}

export default function TrueSizeTerrainScene({
  data: D, inputRef, lookRef, viewRef, modeRef, speedRef, onHud,
  zoomRef, targetRef, flyRef,
}) {
  const mountRef = useRef(null);
  const hudRef = useRef(onHud);
  hudRef.current = onHud;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      mount.textContent = `${D.name.toUpperCase()} FEED LOST — WebGL unavailable on this device.`;
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: D.name });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const spawn = D.placeByName(D.spawnPlace);
    const origin = { lat: spawn.lat, lon: spawn.lon };
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87bfe8);
    scene.fog = new THREE.Fog(0xcfe8f7, 4000, 26000);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 60000);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    scene.add(new THREE.HemisphereLight(0xbfe3f7, 0x3d6b3a, 1.2));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
    sun.position.set(6000, 9000, 4000);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xeaf6ff, 0.65));
    const fill = new THREE.DirectionalLight(0x7dd3fc, 0.5);
    fill.position.set(-5000, 3000, -6000);
    scene.add(fill);

    // Wrap registry: one mirrored texture per inventory surface,
    // catalog art swapped in async where named (procedural beneath).
    const wrapInventory = Object.fromEntries((D.wraps || []).map((w) => [w.id, w]));
    if (wrapInventory['register-label']) {
      LABEL_PLATE = { base: 'rgba(6,32,48,0.85)', accent: wrapInventory['register-label'].accent };
    }
    const wrapTexCache = {};
    const wrapTex = (id) => {
      if (!wrapTexCache[id]) {
        const surface = wrapInventory[id]
          || { id, kind: 'terrain', base: '#4a7d3c', accent: '#7ab85a' };
        wrapTexCache[id] = paintWrap(surface);
      }
      return wrapTexCache[id];
    };
    const catalogMats = {};
    const wrapMat = (id, opts = {}, MatClass = THREE.MeshLambertMaterial) => {
      const mat = new MatClass({ map: wrapTex(id), ...opts });
      const surface = wrapInventory[id];
      if (surface && surface.catalog) {
        (catalogMats[id] = catalogMats[id] || []).push(mat);
        new THREE.TextureLoader().load(surface.catalog, (tex) => {
          tex.wrapS = THREE.MirroredRepeatWrapping;
          tex.wrapT = THREE.MirroredRepeatWrapping;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.repeat.copy(wrapTex(id).repeat);
          for (const m of catalogMats[id]) { m.map = tex; m.needsUpdate = true; }
        });
      }
      return mat;
    };
    // Symbol lines wear their layer's dashed wrap pattern.
    const dashMat = (id, color, opacity = 0.85) => {
      const surface = wrapInventory[id];
      const [dashSize, gapSize] = (surface && surface.dash) || [8000, 4000];
      return new THREE.LineDashedMaterial({
        color, transparent: true, opacity, dashSize, gapSize,
      });
    };

    const groundTex = wrapTex('terrain-ground');
    const zoneCols = {};
    for (const z of D.forestZones) zoneCols[z.id] = new THREE.Color(z.tint);
    const waterCol = new THREE.Color('#123f63'); // seabed under Layer 2 surface
    const apronCol = new THREE.Color('#9a9a8a');
    const snowCol = new THREE.Color('#eef4f8');
    const rockCol = new THREE.Color('#7d8286');
    const gridCol = new THREE.Color('#f5c542');

    // Player + view state, true metres east/south of spawn origin.
    const player = { x: 0, z: 0, y: 0, vy: 0, yaw: 0, grounded: true, walkPhase: 0 };
    const zoom = zoomRef && zoomRef.current
      ? zoomRef.current
      : { altM: 900, locked: true, panX: 0, panZ: 0, touched: false };
    if (D.introDescent && !zoom.touched) zoom.altM = D.fitAltM || 1450000;
    let altM = zoom.altM;
    let travelledM = 0;
    let fly = null;
    let flyNonce = flyRef && flyRef.current ? flyRef.current.nonce : 0;
    const intro = D.introDescent && !zoom.touched
      ? { t0: performance.now(), dur: 9000, fromAlt: zoom.altM, toAlt: 900 }
      : null;
    const elevAtM = (x, z) => {
      const { lat, lon } = metresToLatLon(x, z, origin);
      return D.elevationLatLon(lat, lon);
    };
    player.y = Math.max(0, elevAtM(0, 0));
    const viewCentre = () => (zoom.locked
      ? { x: player.x, z: player.z }
      : { x: zoom.panX, z: zoom.panZ });

    // ---- Streaming true-size terrain chunk (banded by altitude) ----
    let terrain = null;
    let chunkCentre = { x: Infinity, z: Infinity };
    let chunkSizeM = 0;
    let chunkGridM = 0;
    const buildTerrain = () => {
      const centre = viewCentre();
      const chunk = chunkForAltM(altM);
      const band = bandForAltM(altM);
      const snap = Math.max(1000, chunk.sizeM / 16);
      const cx = Math.round(centre.x / snap) * snap;
      const cz = Math.round(centre.z / snap) * snap;
      chunkCentre = { x: cx, z: cz };
      chunkSizeM = chunk.sizeM;
      chunkGridM = band.gridM;
      const geo = new THREE.PlaneGeometry(chunk.sizeM, chunk.sizeM, chunk.segments, chunk.segments);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const col = new THREE.Color();
      const gridHalf = Math.max(band.gridM * 0.06, chunk.spacingM * 0.55);
      for (let i = 0; i < pos.count; i++) {
        const wx = cx + pos.getX(i);
        const wz = cz + pos.getZ(i);
        const { lat, lon } = metresToLatLon(wx, wz, origin);
        const elev = D.elevationLatLon(lat, lon);
        pos.setY(i, elev);
        const inProv = D.isProvinceLand(lat, lon);
        const isWater = D.isWaterLatLon(lat, lon) || elev < 0;
        if (isWater) col.copy(waterCol);
        else if (elev > 2300) col.copy(snowCol);
        else if (elev > 1650) col.copy(rockCol);
        else if (!inProv) col.copy(apronCol);
        else col.copy(zoneCols[D.forestZoneAt(lat, lon, elev)] || zoneCols[D.forestZones[0].id]);
        // True-size grid: gold lines every band grid spacing
        // (1 km at ground, 100 km at province fit).
        const gx = Math.abs(((wx % band.gridM) + band.gridM) % band.gridM);
        const gz = Math.abs(((wz % band.gridM) + band.gridM) % band.gridM);
        if (Math.min(gx, band.gridM - gx) < gridHalf
          || Math.min(gz, band.gridM - gz) < gridHalf) col.lerp(gridCol, 0.45);
        colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshLambertMaterial({ map: groundTex, vertexColors: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cx - player.x, 0, cz - player.z); // floating origin
      if (terrain) {
        scene.remove(terrain);
        terrain.geometry.dispose(); terrain.material.dispose();
      }
      terrain = mesh;
      scene.add(terrain);
    };
    buildTerrain();

    // ---- Layer 2 water surfaces (true metres, floating origin) ----
    const waterGroup = new THREE.Group();
    scene.add(waterGroup);
    const waterLabels = [];
    const riverLines = [];
    let seaTex = null;
    let fallsTex = null;
    if (D.water) {
      seaTex = wrapTex('sea');
      seaTex.repeat.set(0.0016, 0.0016); // one wrap tile per ~625 m
      const seaMat = wrapMat('sea', {
        color: 0x9fd4f2, transparent: true, opacity: 0.9,
        shininess: 220, specular: 0xdff4ff,
      }, THREE.MeshPhongMaterial);
      for (const poly of D.water.seaPolygons) {
        const shape = new THREE.Shape();
        poly.forEach(([lat, lon], i) => {
          const m = latLonToMetres(lat, lon, origin);
          if (i === 0) shape.moveTo(m.x, -m.z); else shape.lineTo(m.x, -m.z);
        });
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, seaMat);
        mesh.position.y = 0.35;
        mesh.renderOrder = 2;
        waterGroup.add(mesh);
      }
      const lakeTexBase = wrapTex('lake');
      for (const lake of D.water.lakes) {
        const centre = latLonToMetres(lake.lat, lake.lon, origin);
        const rLatM = lake.rLat * 111190;
        const rLonM = lake.rLon * 111320 * Math.cos((lake.lat * Math.PI) / 180);
        const geo = new THREE.CircleGeometry(1, 56);
        geo.rotateX(-Math.PI / 2);
        const lakeTex = lakeTexBase.clone();
        lakeTex.needsUpdate = true;
        lakeTex.repeat.set(Math.max(2, rLonM / 600), Math.max(2, rLatM / 600));
        const mesh = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
          map: lakeTex, color: 0xa8dcf5, transparent: true, opacity: 0.92,
          shininess: 240, specular: 0xe8f7ff,
        }));
        mesh.scale.set(rLonM, 1, rLatM);
        mesh.rotation.y = lake.rot || 0;
        mesh.position.set(centre.x, lake.elevM + 0.45, centre.z);
        mesh.renderOrder = 3;
        waterGroup.add(mesh);
        const sub = lake.kind === 'reservoir'
          ? `reservoir · ${lake.elevM} m` : `${lake.elevM} m`;
        const sprite = labelSprite(lake.name, sub);
        sprite.position.set(centre.x, lake.elevM, centre.z);
        sprite.userData.water = { x: centre.x, z: centre.z, y: lake.elevM, priority: lake.priority || 60 };
        waterGroup.add(sprite); waterLabels.push(sprite);
      }
      const riverTex = wrapTex('river');
      const riverMat = new THREE.MeshPhongMaterial({
        map: riverTex, color: 0x9fd8f7, transparent: true, opacity: 0.94,
        shininess: 260, specular: 0xffffff, side: THREE.DoubleSide,
      });
      for (const river of D.water.rivers) {
        // Subdivide the researched polyline; surface follows terrain
        // relief, never flowing uphill downstream.
        const pts = [];
        for (let i = 0; i < river.points.length - 1; i++) {
          const a = river.points[i]; const b = river.points[i + 1];
          const am = latLonToMetres(a.lat, a.lon, origin);
          const bm = latLonToMetres(b.lat, b.lon, origin);
          const steps = Math.max(1, Math.min(40, Math.ceil(Math.hypot(bm.x - am.x, bm.z - am.z) / 9000)));
          for (let k = 0; k < steps; k++) {
            const t = k / steps;
            pts.push({ lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t });
          }
        }
        pts.push(river.points[river.points.length - 1]);
        const centres = pts.map((pt, i) => {
          const m = latLonToMetres(pt.lat, pt.lon, origin);
          const rawY = Math.max(1.2, D.elevationLatLon(pt.lat, pt.lon) + 0.5);
          return { ...m, lat: pt.lat, lon: pt.lon, rawY, t: i / Math.max(1, pts.length - 1) };
        });
        let prevY = Infinity;
        for (const c of centres) { c.y = Math.min(c.rawY, prevY + 4); prevY = c.y; }
        const positions = new Float32Array(centres.length * 2 * 3);
        const uvs = new Float32Array(centres.length * 2 * 2);
        const indices = [];
        let alongM = 0;
        centres.forEach((c, i) => {
          const prev = centres[Math.max(0, i - 1)];
          const next = centres[Math.min(centres.length - 1, i + 1)];
          let dx = next.x - prev.x; let dz = next.z - prev.z;
          const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
          if (i > 0) alongM += Math.hypot(c.x - centres[i - 1].x, c.z - centres[i - 1].z);
          const halfW = (river.widthM / 2) * (0.35 + 0.65 * c.t);
          positions.set([c.x - dz * halfW, c.y, c.z + dx * halfW], i * 6);
          positions.set([c.x + dz * halfW, c.y, c.z - dx * halfW], i * 6 + 3);
          uvs.set([alongM / 600, 0], i * 4);
          uvs.set([alongM / 600, 1], i * 4 + 2);
          if (i > 0) {
            const a0 = (i - 1) * 2;
            indices.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2);
          }
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, riverMat);
        mesh.renderOrder = 4;
        waterGroup.add(mesh);
        // Centreline symbol: true-width rivers are sub-pixel at
        // province fit, so maps draw a line — named in INFO.
        const lineGeo = new THREE.BufferGeometry().setFromPoints(
          centres.map((c) => new THREE.Vector3(c.x, c.y + 25, c.z)));
        const line = new THREE.Line(lineGeo, dashMat('river-centreline', 0x7dd3fc, 0.85));
        line.computeLineDistances();
        line.renderOrder = 5;
        waterGroup.add(line); riverLines.push(line);
        const mid = centres[Math.floor(centres.length / 2)];
        const sprite = labelSprite(river.name,
          river.lengthKm ? `${river.lengthKm.toLocaleString()} km` : '');
        sprite.position.set(mid.x, mid.y, mid.z);
        sprite.userData.water = { x: mid.x, z: mid.z, y: mid.y, priority: river.priority || 60 };
        waterGroup.add(sprite); waterLabels.push(sprite);
      }
      fallsTex = wrapTex('waterfall');
      fallsTex.repeat.set(1, 3);
      const fallsMat = new THREE.MeshPhongMaterial({
        map: fallsTex, color: 0xeaf7ff, transparent: true, opacity: 0.92,
        shininess: 180, specular: 0xffffff, side: THREE.DoubleSide,
        emissive: 0x1c4a66,
      });
      const mistMat = new THREE.MeshLambertMaterial({
        map: wrapTex('falls-mist'), color: 0xeaf7ff, transparent: true, opacity: 0.34,
        side: THREE.DoubleSide, depthWrite: false,
      });
      for (const falls of D.water.waterfalls) {
        const m = latLonToMetres(falls.lat, falls.lon, origin);
        const baseY = Math.max(2, D.elevationLatLon(falls.lat, falls.lon));
        const widthM = Math.max(20, falls.heightM * 0.09);
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(widthM, falls.heightM), fallsMat);
        mesh.position.set(m.x, baseY + falls.heightM / 2, m.z);
        mesh.renderOrder = 6;
        waterGroup.add(mesh);
        const mistGeo = new THREE.CircleGeometry(widthM * 1.5, 28);
        mistGeo.rotateX(-Math.PI / 2);
        const mist = new THREE.Mesh(mistGeo, mistMat);
        mist.position.set(m.x, baseY + 3, m.z);
        mist.renderOrder = 6;
        waterGroup.add(mist);
        const sprite = labelSprite(falls.name, `${falls.heightM} m falls`);
        sprite.position.set(m.x, baseY + falls.heightM, m.z);
        sprite.userData.water = { x: m.x, z: m.z, y: baseY + falls.heightM, priority: falls.priority || 70 };
        waterGroup.add(sprite); waterLabels.push(sprite);
      }
      for (const sea of D.water.seaAnchors) {
        const m = latLonToMetres(sea.lat, sea.lon, origin);
        const sprite = labelSprite(sea.name);
        sprite.position.set(m.x, 0, m.z);
        sprite.userData.water = { x: m.x, z: m.z, y: 0, priority: sea.priority || 70 };
        waterGroup.add(sprite); waterLabels.push(sprite);
      }
    }

    // Sky dome + sun disc (render space, scale with altitude).
    const skyTex = wrapTex('sky-dome');
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(28000, 24, 14),
      new THREE.MeshLambertMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    scene.add(sky);
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(900, 16, 12),
      new THREE.MeshLambertMaterial({ map: wrapTex('sun-disc'), emissive: 0xffd76a, fog: false }),
    );
    scene.add(sunDisc);

    // Spawn sign + true-size scale posts (10 m / 100 m / 1 km).
    const sign = labelSprite(`${D.spawnPlace} · TRUE SIZE`, D.layerTitle || '1 unit = 1 metre');
    scene.add(sign);
    const postMat = new THREE.MeshLambertMaterial({ map: wrapTex('scale-post'), emissive: 0x8a6414 });
    const posts = [];
    for (const [dist, h] of [[10, 3], [100, 12], [1000, 60]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, h, 8), postMat);
      post.userData = { dist, h };
      scene.add(post); posts.push(post);
      const lab = labelSprite(dist >= 1000 ? '1 km' : `${dist} m`);
      lab.scale.set(60, 60 * lab.userData.aspect, 1);
      lab.userData = { dist, h, aspect: lab.userData.aspect };
      scene.add(lab); posts.push(lab);
    }

    // ---- Layer 0 register plotted: dots + priority labels ----
    const register = D.register || [];
    const regPts = register.map((e) => {
      const m = latLonToMetres(e.lat, e.lon, origin);
      return { entry: e, x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)) };
    });
    let regDots = null;
    if (regPts.length) {
      const positions = new Float32Array(regPts.length * 3);
      const colors = new Float32Array(regPts.length * 3);
      const gold = new THREE.Color('#f5c542');
      const cyan = new THREE.Color('#22d3ee');
      regPts.forEach((p, i) => {
        const c = p.entry.remOriginal ? gold : cyan;
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      regDots = new THREE.Points(geo, new THREE.PointsMaterial({
        size: 9, sizeAttenuation: false, vertexColors: true, depthTest: true,
        map: wrapTex('register-dot'), transparent: true, alphaTest: 0.08,
      }));
      regDots.frustumCulled = false;
      scene.add(regDots);
    }
    const regLabels = regPts.slice(0, 72).map((p) => {
      const sprite = labelSprite(p.entry.name, p.entry.type);
      sprite.userData.point = p;
      scene.add(sprite);
      return sprite;
    });
    // Layer 3 footprint discs (population-tier symbol, wrapped,
    // gold REM / cyan patch) + signpost poles at city/ground bands.
    const discGeo = new THREE.CircleGeometry(1, 40);
    const discMat = new THREE.MeshLambertMaterial({
      map: wrapTex('footprint-disc'), transparent: true, opacity: 0.5,
      emissive: 0x332200, depthWrite: false, side: THREE.DoubleSide,
    });
    const regDiscs = new THREE.InstancedMesh(discGeo, discMat, regPts.length);
    regDiscs.frustumCulled = false;
    const poleGeo = new THREE.CylinderGeometry(0.18, 0.18, 7, 8);
    const poleMat = new THREE.MeshLambertMaterial({ map: wrapTex('signpost-pole'), emissive: 0x2a1c04 });
    const regPoles = new THREE.InstancedMesh(poleGeo, poleMat, regPts.length);
    regPoles.frustumCulled = false;
    scene.add(regDiscs); scene.add(regPoles);
    const dummy = new THREE.Object3D();
    const discCol = new THREE.Color();
    regPts.forEach((p, i) => {
      discCol.set(p.entry.remOriginal ? '#f5c542' : '#22d3ee');
      regDiscs.setColorAt(i, discCol);
    });
    if (regDiscs.instanceColor) regDiscs.instanceColor.needsUpdate = true;

    // ---- Layer 4 roads + streetlights (true metres, floating origin) ----
    const roadsGroup = new THREE.Group();
    scene.add(roadsGroup);
    const roadLabels = [];
    const streetMeshes = [];
    let roadCentreline = null;
    let lightPoles = null; let lightHeads = null; let lightGlow = null;
    let lightPts = [];
    let lightCentre = { x: Infinity, z: Infinity };
    const MAX_LIGHTS = 900;
    if (D.roads) {
      const asphaltTex = wrapTex('road-asphalt');
      const classTint = {
        freeway: 0xffffff, expressway: 0xf2f2f2, arterial: 0xe2e2e2,
        collector: 0xd4d4d4, local: 0xc6c6c6,
      };
      const classLift = { freeway: 1.5, expressway: 1.2, arterial: 1, collector: 0.9, local: 0.8 };
      const byClass = {};
      const centrePts = [];
      const addRibbon = (entry, kind) => {
        const stepM = kind === 'highway' ? 500 : 70;
        for (const path of entry.paths) {
          const pts = [];
          for (let i = 0; i < path.length - 1; i++) {
            const a = path[i]; const b = path[i + 1];
            const am = latLonToMetres(a[0], a[1], origin);
            const bm = latLonToMetres(b[0], b[1], origin);
            const steps = Math.max(1, Math.ceil(Math.hypot(bm.x - am.x, bm.z - am.z) / stepM));
            for (let k = 0; k < steps; k++) {
              const t = k / steps;
              pts.push({ lat: a[0] + (b[0] - a[0]) * t, lon: a[1] + (b[1] - a[1]) * t });
            }
          }
          const lastPt = path[path.length - 1];
          pts.push({ lat: lastPt[0], lon: lastPt[1] });
          const centres = pts.map((pt) => {
            const m = latLonToMetres(pt.lat, pt.lon, origin);
            return { ...m, y: Math.max(0.7, elevAtM(m.x, m.z)) + (classLift[entry.cls] || 0.9) };
          });
          if (kind === 'highway') {
            for (let i = 0; i < centres.length - 1; i++) {
              centrePts.push(centres[i].x, centres[i].y + 30, centres[i].z,
                centres[i + 1].x, centres[i + 1].y + 30, centres[i + 1].z);
            }
          }
          const bucket = byClass[`${kind}-${entry.cls}`]
            || (byClass[`${kind}-${entry.cls}`] = { kind, cls: entry.cls, pos: [], uv: [], idx: [] });
          const base = bucket.pos.length / 3;
          let alongM = 0;
          centres.forEach((c, i) => {
            const prev = centres[Math.max(0, i - 1)];
            const next = centres[Math.min(centres.length - 1, i + 1)];
            let dx = next.x - prev.x; let dz = next.z - prev.z;
            const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
            if (i > 0) alongM += Math.hypot(c.x - centres[i - 1].x, c.z - centres[i - 1].z);
            const halfW = entry.widthM / 2;
            bucket.pos.push(c.x - dz * halfW, c.y, c.z + dx * halfW,
              c.x + dz * halfW, c.y, c.z - dx * halfW);
            bucket.uv.push(alongM / 14, 0, alongM / 14, 1);
            if (i > 0) {
              const a0 = base + (i - 1) * 2;
              bucket.idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2);
            }
          });
        }
      };
      for (const h of D.roads.highways) addRibbon(h, 'highway');
      for (const st of D.roads.streets) addRibbon(st, 'street');
      for (const bucket of Object.values(byClass)) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bucket.pos), 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bucket.uv), 2));
        geo.setIndex(bucket.idx);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
          map: asphaltTex, color: classTint[bucket.cls] || 0xffffff,
          polygonOffset: true, polygonOffsetFactor: -2,
        }));
        mesh.renderOrder = 5;
        mesh.frustumCulled = false;
        roadsGroup.add(mesh);
        if (bucket.kind === 'street') streetMeshes.push(mesh);
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position',
        new THREE.BufferAttribute(new Float32Array(centrePts), 3));
      roadCentreline = new THREE.LineSegments(lineGeo, dashMat('road-centreline', 0xffe9a8, 0.8));
      roadCentreline.computeLineDistances();
      roadCentreline.frustumCulled = false;
      roadCentreline.renderOrder = 6;
      roadsGroup.add(roadCentreline);
      for (const anchor of D.roads.routeAnchors()) {
        const m = latLonToMetres(anchor.lat, anchor.lon, origin);
        const sprite = labelSprite(`HWY ${anchor.route}`,
          anchor.name && anchor.name !== `Hwy ${anchor.route}` ? anchor.name : '');
        sprite.userData.road = {
          x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)),
          priority: anchor.priority, kind: 'highway',
        };
        roadsGroup.add(sprite); roadLabels.push(sprite);
      }
      for (const st of D.roads.streets) {
        const anchor = D.roads.streetAnchor(st);
        const m = latLonToMetres(anchor.lat, anchor.lon, origin);
        const sprite = labelSprite(st.name,
          st.range ? `${st.range[0].toLocaleString()}–${st.range[1].toLocaleString()} · ${st.city}` : st.city);
        sprite.userData.road = {
          x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)),
          priority: st.range ? 70 : 40, kind: 'street',
        };
        roadsGroup.add(sprite); roadLabels.push(sprite);
      }
      // Modelled streetlights: instanced pole + LED head + glow pool,
      // nearest MAX_LIGHTS rebuilt as the view centre moves.
      lightPts = D.roads.streetlights(register).map((l) => {
        const m = latLonToMetres(l.lat, l.lon, origin);
        return { ...l, x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)) };
      });
      const poleGeoL = new THREE.CylinderGeometry(0.09, 0.13, 1, 6);
      lightPoles = new THREE.InstancedMesh(poleGeoL, new THREE.MeshLambertMaterial({
        map: wrapTex('streetlight-pole'), emissive: 0x22282e,
      }), MAX_LIGHTS);
      lightHeads = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.7, 0.18, 0.42),
        new THREE.MeshLambertMaterial({
          map: wrapTex('streetlight-head'), emissive: 0xffd76a,
        }), MAX_LIGHTS);
      const glowGeo = new THREE.CircleGeometry(9, 20);
      glowGeo.rotateX(-Math.PI / 2);
      lightGlow = new THREE.InstancedMesh(glowGeo, new THREE.MeshBasicMaterial({
        map: wrapTex('streetlight-glow'), transparent: true, opacity: 0.3,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }), MAX_LIGHTS);
      for (const inst of [lightPoles, lightHeads, lightGlow]) {
        inst.frustumCulled = false;
        inst.count = 0;
        roadsGroup.add(inst);
      }
    }
    const updateLights = (centre) => {
      if (!lightPoles) return;
      const near = [];
      for (const l of lightPts) {
        const d2 = (l.x - centre.x) ** 2 + (l.z - centre.z) ** 2;
        if (d2 < 2800 * 2800) near.push({ l, d2 });
      }
      near.sort((a, b) => a.d2 - b.d2);
      const show = near.slice(0, MAX_LIGHTS);
      show.forEach(({ l }, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(l.x, l.y + l.heightM / 2, l.z);
        dummy.scale.set(1, l.heightM, 1); dummy.updateMatrix();
        lightPoles.setMatrixAt(i, dummy.matrix);
        const hx = Math.cos(l.headingRad) * 0.8;
        const hz = -Math.sin(l.headingRad) * 0.8;
        dummy.rotation.set(0, l.headingRad, 0);
        dummy.position.set(l.x + hx, l.y + l.heightM, l.z + hz);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        lightHeads.setMatrixAt(i, dummy.matrix);
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(l.x + hx * 2, l.y + 0.4, l.z + hz * 2);
        dummy.updateMatrix();
        lightGlow.setMatrixAt(i, dummy.matrix);
      });
      for (const inst of [lightPoles, lightHeads, lightGlow]) {
        inst.count = show.length;
        inst.instanceMatrix.needsUpdate = true;
      }
      lightCentre = { x: centre.x, z: centre.z };
    };

    // ---- Layer 5 rail + stations + trains (true metres) ----
    const railGroup = new THREE.Group();
    scene.add(railGroup);
    const railLabels = [];
    const railDetailMeshes = [];
    let railCentreline = null;
    let stationPlatforms = null;
    const trainRuns = [];
    let trainCars = null;
    let trainCarTotal = 0;
    if (D.rail) {
      const railTex = wrapTex('rail-ballast');
      const widthByClass = { Main: 5, Connecting: 4.5, Siding: 4, Spur: 3.6, Yard: 3.6, Wye: 3.6 };
      const liftByClass = { Main: 1.7, Connecting: 1.6, Siding: 1.5, Spur: 1.4, Yard: 1.35, Wye: 1.4 };
      const tintByOperator = {
        'Canadian National': 0xffffff, 'Canadian Pacific': 0xf3d9d9,
        'British Columbia Rapid Transit Company Ltd': 0xdbeafe,
        'Protrans BC': 0xcffafe,
        'Southern Railway of Vancouver Island': 0xe7e5e4,
      };
      const buckets = {};
      const centrePts = [];
      const ferryPts = [];
      for (const line of D.rail.lines) {
        const stepM = line.cls === 'Main' ? 600 : 160;
        for (const path of line.paths) {
          const pts = [];
          for (let i = 0; i < path.length - 1; i++) {
            const a = path[i]; const b = path[i + 1];
            const am = latLonToMetres(a[0], a[1], origin);
            const bm = latLonToMetres(b[0], b[1], origin);
            const steps = Math.max(1, Math.ceil(Math.hypot(bm.x - am.x, bm.z - am.z) / stepM));
            for (let k = 0; k < steps; k++) {
              const t = k / steps;
              pts.push({ lat: a[0] + (b[0] - a[0]) * t, lon: a[1] + (b[1] - a[1]) * t });
            }
          }
          const lastPt = path[path.length - 1];
          pts.push({ lat: lastPt[0], lon: lastPt[1] });
          const centres = pts.map((pt) => {
            const m = latLonToMetres(pt.lat, pt.lon, origin);
            return { ...m, y: Math.max(0.9, elevAtM(m.x, m.z)) + (liftByClass[line.cls] || 1.5) };
          });
          if (line.cls === 'Ferry Route') {
            for (let i = 0; i < centres.length - 1; i++) {
              ferryPts.push(centres[i].x, 4, centres[i].z, centres[i + 1].x, 4, centres[i + 1].z);
            }
            continue;
          }
          if (line.cls === 'Main') {
            for (let i = 0; i < centres.length - 1; i++) {
              centrePts.push(centres[i].x, centres[i].y + 42, centres[i].z,
                centres[i + 1].x, centres[i + 1].y + 42, centres[i + 1].z);
            }
          }
          const key = `${line.operator}|${line.cls}`;
          const bucket = buckets[key] || (buckets[key] = {
            operator: line.operator, cls: line.cls, pos: [], uv: [], idx: [],
          });
          const base = bucket.pos.length / 3;
          let alongM = 0;
          centres.forEach((c, i) => {
            const prev = centres[Math.max(0, i - 1)];
            const next = centres[Math.min(centres.length - 1, i + 1)];
            let dx = next.x - prev.x; let dz = next.z - prev.z;
            const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
            if (i > 0) alongM += Math.hypot(c.x - centres[i - 1].x, c.z - centres[i - 1].z);
            const halfW = (widthByClass[line.cls] || 4) / 2;
            bucket.pos.push(c.x - dz * halfW, c.y, c.z + dx * halfW,
              c.x + dz * halfW, c.y, c.z - dx * halfW);
            bucket.uv.push(alongM / 9, 0, alongM / 9, 1);
            if (i > 0) {
              const a0 = base + (i - 1) * 2;
              bucket.idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2);
            }
          });
        }
      }
      for (const bucket of Object.values(buckets)) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bucket.pos), 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bucket.uv), 2));
        geo.setIndex(bucket.idx);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
          map: railTex, color: tintByOperator[bucket.operator] || 0xe8e2d8,
          polygonOffset: true, polygonOffsetFactor: -3,
        }));
        mesh.renderOrder = 7;
        mesh.frustumCulled = false;
        railGroup.add(mesh);
        if (bucket.cls !== 'Main') railDetailMeshes.push(mesh);
      }
      const mkLines = (pts, color, opacity, wrapId) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
        const lines = new THREE.LineSegments(geo, dashMat(wrapId, color, opacity));
        lines.computeLineDistances();
        lines.frustumCulled = false;
        lines.renderOrder = 8;
        railGroup.add(lines);
        return lines;
      };
      railCentreline = mkLines(centrePts, 0x93c5fd, 0.85, 'rail-centreline');
      mkLines(ferryPts, 0x67e8f9, 0.55, 'rail-ferry-link'); // rail-ferry continuity links
      for (const anchor of D.rail.anchors()) {
        const m = latLonToMetres(anchor.lat, anchor.lon, origin);
        const sprite = labelSprite(anchor.label, `${Math.round(anchor.km)} km chain`);
        sprite.userData.rail = {
          x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)),
          priority: anchor.priority, kind: 'subdivision',
        };
        railGroup.add(sprite); railLabels.push(sprite);
      }
      // Station platforms (all 584) + labels for passenger/mixed/
      // intermodal; freight labels only near ground via HUD nearest.
      const platGeo = new THREE.BoxGeometry(46, 1.1, 4.5);
      stationPlatforms = new THREE.InstancedMesh(platGeo, new THREE.MeshLambertMaterial({
        map: wrapTex('station-platform'), emissive: 0x2a2418,
      }), D.rail.stations.length);
      stationPlatforms.frustumCulled = false;
      D.rail.stations.forEach((st, i) => {
        const m = latLonToMetres(st.lat, st.lon, origin);
        const y = Math.max(0, elevAtM(m.x, m.z));
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(m.x, y + 2.1, m.z);
        const scale = st.type === 'Passenger Station' ? 1.6 : st.type === 'Mixed' ? 1.25 : 0.8;
        dummy.scale.set(scale, 1, scale); dummy.updateMatrix();
        stationPlatforms.setMatrixAt(i, dummy.matrix);
        const priority = D.rail.stationPriority(st);
        if (priority >= 72) {
          const sprite = labelSprite(`${st.name} Station`,
            `${st.type}${st.users.length ? ` · ${st.users.join(', ')}` : ''}`);
          sprite.userData.rail = { x: m.x, z: m.z, y, priority, kind: 'station' };
          railGroup.add(sprite); railLabels.push(sprite);
        }
      });
      stationPlatforms.instanceMatrix.needsUpdate = true;
      railGroup.add(stationPlatforms);
      // Modelled consists on real paths at true speeds.
      for (const run of D.rail.trainRuns()) {
        const pts = run.path.map(([lat, lon]) => {
          const m = latLonToMetres(lat, lon, origin);
          return { ...m, y: Math.max(0.9, elevAtM(m.x, m.z)) + 3.4 };
        });
        const cum = [0];
        for (let i = 1; i < pts.length; i++) {
          cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
        }
        const label = labelSprite(run.service.name,
          `${run.service.speedKmh} km/h · modelled, not live`);
        railGroup.add(label);
        trainRuns.push({
          ...run, pts, cum, totalM: cum[cum.length - 1],
          phase: (trainRuns.length * 0.173) % 1, label,
          carStart: trainCarTotal,
        });
        trainCarTotal += run.service.cars + 1; // locomotive + cars
      }
      trainCars = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshLambertMaterial({ map: wrapTex('train-car'), emissive: 0x1c1c1c }),
        Math.max(1, trainCarTotal),
      );
      trainCars.frustumCulled = false;
      const carCol = new THREE.Color();
      for (const run of trainRuns) {
        for (let i = 0; i <= run.service.cars; i++) {
          carCol.set(i === 0 ? '#111827' : run.service.color);
          if (run.service.kind === 'freight' && i > 0) {
            carCol.offsetHSL(((i * 37) % 10) / 90, 0, ((i * 13) % 5) / 60 - 0.03);
          }
          trainCars.setColorAt(run.carStart + i, carCol);
        }
      }
      if (trainCars.instanceColor) trainCars.instanceColor.needsUpdate = true;
      railGroup.add(trainCars);
    }
    const trainPointAt = (run, distM) => {
      const d = Math.max(0, Math.min(run.totalM, distM));
      let lo = 0; let hi = run.cum.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (run.cum[mid] < d) lo = mid + 1; else hi = mid;
      }
      const i = Math.max(1, lo);
      const seg = Math.max(1, run.cum[i] - run.cum[i - 1]);
      const t = (d - run.cum[i - 1]) / seg;
      const a = run.pts[i - 1]; const b = run.pts[i];
      return {
        x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
        z: a.z + (b.z - a.z) * t,
        heading: Math.atan2(b.x - a.x, b.z - a.z),
      };
    };


    // ---- Layers 6+ extraLayers: markers/lines/labels/movers ----
    const extraGroups = [];
    const extraLabels = [];
    const extraMovers = [];
    // Population traffic + pedestrians: thousands of modelled
    // vehicles/people, one InstancedMesh per kind (never a mesh
    // per car). Routes carry instance counts scaled to town
    // population (lib/provinces/population-traffic.js).
    const trafficRoutes = [];
    for (const layer of D.extraLayers || []) {
      const group = new THREE.Group();
      scene.add(group);
      extraGroups.push(group);
      const markers = (layer.markers || []).slice(0, 6500);
      const markersByWrap = {};
      for (const mk of markers) {
        (markersByWrap[mk.wrap || 'terrain-ground'] = markersByWrap[mk.wrap || 'terrain-ground'] || []).push(mk);
      }
      for (const [wrapId, wrapMarkers] of Object.entries(markersByWrap)) {
        const mesh = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1, 1, 1),
          wrapMat(wrapId, { emissive: 0x141414 }),
          wrapMarkers.length,
        );
        mesh.frustumCulled = false;
        const col = new THREE.Color();
        wrapMarkers.forEach((mk, i) => {
          const m = latLonToMetres(mk.lat, mk.lon, origin);
          const h = mk.h || 12;
          const y = Math.max(-400, elevAtM(m.x, m.z)) + (mk.lift || 0) + h / 2;
          dummy.position.set(m.x, y, m.z);
          dummy.rotation.set(0, mk.heading || 0, 0);
          dummy.scale.set(mk.w || 30, h, mk.d || mk.w || 30);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          mesh.setColorAt(i, col.set(mk.color || layer.color || '#f5c542'));
        });
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        group.add(mesh);
      }
      for (const ln of layer.lines || []) {
        const pts = (ln.points || []).map((pt) => { const [la, lo] = latLonPair(pt);
          const m = latLonToMetres(la, lo, origin);
          return [m.x, Math.max(-400, elevAtM(m.x, m.z)) + (ln.lift || 8), m.z];
        });
        if (pts.length < 2) continue;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
        const seg = new THREE.Line(geo, dashMat(
          ln.wrap || 'route-line', ln.color || layer.color || '#f5c542', ln.opacity ?? 0.85,
        ));
        seg.computeLineDistances();
        seg.frustumCulled = false;
        seg.userData.maxAlt = ln.maxAlt || Infinity;
        group.add(seg);
        extraLabels.push({ seg });
      }
      for (const lb of (layer.labels || []).slice(0, 260)) {
        const m = latLonToMetres(lb.lat, lb.lon, origin);
        const sprite = labelSprite(lb.text, lb.sub || '');
        sprite.userData.extra = {
          x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)) + (lb.lift || 30),
          priority: lb.priority ?? 50,
        };
        group.add(sprite);
        extraLabels.push({ sprite });
      }
      for (const mv of layer.movers || []) {
        if (mv.kind === 'traffic' || mv.kind === 'pedestrian') {
          const pts = (mv.points || []).map((pt) => { const [la, lo] = latLonPair(pt);
            const m = latLonToMetres(la, lo, origin);
            return { x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)) + (mv.lift || 1) };
          });
          if (pts.length < 2) continue;
          const cum = [0];
          for (let i = 1; i < pts.length; i++) {
            cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
          }
          trafficRoutes.push({
            kind: mv.kind, pts, cum, totalM: cum[cum.length - 1],
            count: Math.max(1, mv.instances || 1),
            speedMps: ((mv.speedKmh || 40) * 1000) / 3600,
            maxAlt: mv.maxAlt || 60000,
            w: mv.w || 2, d: mv.d || 5, h: mv.h || 1.6,
            seed: trafficRoutes.length * 0.6180339887,
          });
          continue;
        }
        const pts = (mv.points || []).map((pt) => { const [la, lo] = latLonPair(pt);
          const m = latLonToMetres(la, lo, origin);
          return { x: m.x, z: m.z, y: Math.max(0, elevAtM(m.x, m.z)) + (mv.lift || 6) };
        });
        if (pts.length < 2) continue;
        const cum = [0];
        for (let i = 1; i < pts.length; i++) {
          cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
        }
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(mv.w || 20, mv.h || 8, mv.d || 60),
          wrapMat(mv.wrap || 'vessel-hull', { color: mv.color || '#ffffff', emissive: 0x222222 }),
        );
        mesh.frustumCulled = false;
        group.add(mesh);
        const label = mv.label ? labelSprite(mv.label, mv.sub || '') : null;
        if (label) group.add(label);
        extraMovers.push({
          mesh, label, pts, cum, totalM: cum[cum.length - 1],
          speedMps: ((mv.speedKmh || 40) * 1000) / 3600,
          phase: (extraMovers.length * 0.211) % 1,
          maxAlt: mv.maxAlt || 400000,
        });
      }
    }

    const trafficGroup = new THREE.Group();
    scene.add(trafficGroup);
    extraGroups.push(trafficGroup);
    const trafficMeshes = {};
    for (const kind of ['traffic', 'pedestrian']) {
      const routes = trafficRoutes.filter((r) => r.kind === kind);
      const total = routes.reduce((n, r) => n + r.count, 0);
      if (!total) continue;
      const mesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        wrapMat(kind === 'traffic' ? 'vehicle-body' : 'people-cloth',
          { emissive: 0x1a1a1a }),
        total,
      );
      mesh.frustumCulled = false;
      const palette = kind === 'traffic'
        ? ['#f5c542', '#e8e4d8', '#b91c1c', '#2e7db8', '#334155', '#7a8a99', '#2f7d4f']
        : ['#e8b88a', '#2e7db8', '#b45309', '#7a4a8a', '#2f7d4f', '#c9c2b4'];
      const col = new THREE.Color();
      let slot = 0;
      for (const r of routes) {
        r.slotStart = slot;
        for (let i = 0; i < r.count; i++) {
          mesh.setColorAt(slot, col.set(palette[(slot * 7 + i) % palette.length]));
          slot++;
        }
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      trafficGroup.add(mesh);
      trafficMeshes[kind] = mesh;
    }

    // Player marker (visible when character is too small to see).
    const playerMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1, 32),
      new THREE.MeshLambertMaterial({
        map: wrapTex('player-marker'), emissive: 0x8a6414,
        side: THREE.DoubleSide, transparent: true, opacity: 0.9,
      }),
    );
    playerMarker.rotation.x = -Math.PI / 2;
    scene.add(playerMarker);

    // Target-lock marker + route line (Map Node pattern).
    const targetBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 1, 10, 1, true),
      new THREE.MeshLambertMaterial({
        map: wrapTex('target-beam'), emissive: 0xa87a18,
        transparent: true, opacity: 0.55, side: THREE.DoubleSide,
      }),
    );
    targetBeam.visible = false;
    scene.add(targetBeam);
    const routeGeo = new THREE.BufferGeometry();
    routeGeo.setAttribute('position',
      new THREE.BufferAttribute(new Float32Array(33 * 3), 3));
    const routeLine = new THREE.Line(routeGeo, dashMat('route-line', 0xf5c542, 0.9));
    routeLine.frustumCulled = false;
    routeLine.visible = false;
    scene.add(routeLine);

    // Character: true human size, 1.8 m, solid, backpack on.
    const charMat = new THREE.MeshLambertMaterial({ map: wrapTex('character-cloth') });
    const skinMat = new THREE.MeshLambertMaterial({ map: wrapTex('character-skin') });
    const packMat = new THREE.MeshLambertMaterial({ map: wrapTex('character-pack'), emissive: 0x2a1408 });
    const character = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.26), charMat);
    torso.position.y = 1.12; character.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 9), skinMat);
    head.position.y = 1.66; character.add(head);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 0.2), packMat);
    pack.position.set(0, 1.14, -0.24); character.add(pack);
    const limb = (mat, x, y, len, w) => {
      const g = new THREE.Group(); g.position.set(x, y, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, w), mat);
      m.position.y = -len / 2; g.add(m); character.add(g); return g;
    };
    const legL = limb(charMat, -0.13, 0.82, 0.82, 0.16);
    const legR = limb(charMat, 0.13, 0.82, 0.82, 0.16);
    const armL = limb(skinMat, -0.31, 1.42, 0.62, 0.12);
    const armR = limb(skinMat, 0.31, 1.42, 0.62, 0.12);
    scene.add(character);
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world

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
    let hudAt = 0;
    let raf = 0;
    let last = performance.now();
    const animate = (now) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const input = inputRef.current || { x: 0, y: 0 };
      const look = lookRef.current || { yaw: 0, pitch: 0.32 };
      const mode = modeRef && modeRef.current === 'fly' ? 'fly' : 'walk';
      const speedMult = (speedRef && speedRef.current) || 1;
      const mag = Math.hypot(input.x || 0, input.y || 0);

      // Intro descent: province fit -> spawn (Map Node world->you).
      if (intro && !zoom.touched && !fly) {
        const t = Math.min(1, (now - intro.t0) / intro.dur);
        const ease = 1 - (1 - t) ** 3;
        zoom.altM = intro.fromAlt * ((intro.toAlt / intro.fromAlt) ** ease);
        if (t >= 1) zoom.altM = intro.toAlt;
      }
      // Zoom-flight to a searched municipality (REM + Map Node).
      if (flyRef && flyRef.current && flyRef.current.nonce !== flyNonce) {
        flyNonce = flyRef.current.nonce;
        const dest = latLonToMetres(flyRef.current.lat, flyRef.current.lon, origin);
        const dist = Math.hypot(dest.x - player.x, dest.z - player.z);
        fly = {
          t0: now, dur: Math.max(3500, Math.min(11000, 2500 + dist / 90)),
          fromX: player.x, fromZ: player.z, toX: dest.x, toZ: dest.z,
          dist, name: flyRef.current.name,
        };
        zoom.locked = true;
        zoom.touched = true;
      }
      if (fly) {
        if (mag > 0.85) fly = null; // hard joystick push cancels
        else {
          const t = Math.min(1, (now - fly.t0) / fly.dur);
          const ease = t * t * (3 - 2 * t);
          player.x = fly.fromX + (fly.toX - fly.fromX) * ease;
          player.z = fly.fromZ + (fly.toZ - fly.fromZ) * ease;
          const arc = Math.sin(Math.PI * t) * Math.min(620000, fly.dist * 0.55);
          zoom.altM = Math.max(900, arc);
          player.y = Math.max(0, elevAtM(player.x, player.z));
          if (t >= 1) { zoom.altM = 900; fly = null; }
        }
      }
      zoom.altM = Math.max(ZOOM.minAltM, Math.min(ZOOM.maxAltM, zoom.altM || 900));
      altM += (zoom.altM - altM) * Math.min(1, dt * 5);
      if (Math.abs(zoom.altM - altM) / zoom.altM < 0.01) altM = zoom.altM;
      const band = bandForAltM(altM);
      const mapMode = altM > 220;

      if (mag > 0.04 && !fly) {
        const sin = Math.sin(look.yaw); const cos = Math.cos(look.yaw);
        const moveX = input.x * cos - input.y * sin;
        const moveZ = -input.x * sin - input.y * cos;
        const norm = Math.max(1, mag);
        if (mapMode && mode !== 'fly') {
          // Joystick pans the map (unlocks camera, Map Node law).
          if (zoom.locked) { zoom.locked = false; zoom.panX = player.x; zoom.panZ = player.z; }
          const panSpeed = altM * 0.55;
          zoom.panX += (moveX / norm) * panSpeed * dt * Math.min(1, mag + 0.25);
          zoom.panZ += (moveZ / norm) * panSpeed * dt * Math.min(1, mag + 0.25);
          zoom.touched = true;
        } else {
          // True speeds: jog 6 m/s; fly 60 m/s x speed orb.
          const speed = (mode === 'fly' ? 60 : 6) * speedMult;
          const dx = (moveX / norm) * speed * dt * Math.min(1, mag + 0.25);
          const dz = (moveZ / norm) * speed * dt * Math.min(1, mag + 0.25);
          player.x += dx; player.z += dz;
          travelledM += Math.hypot(dx, dz);
          player.yaw = Math.atan2(moveX, moveZ);
          player.walkPhase += dt * (mode === 'fly' ? 2 : 9);
        }
      }
      const groundY = Math.max(0, elevAtM(player.x, player.z));
      if (mode === 'fly' && !fly) {
        const up = (input.up ? 1 : 0) - (input.down ? 1 : 0);
        player.y += up * 40 * speedMult * dt;
        player.y = Math.max(groundY, Math.min(9000, player.y));
        player.vy = 0; player.grounded = player.y <= groundY + 0.01;
      } else if (!fly) {
        if (input.jump !== undefined && input.jump !== lastJump) {
          lastJump = input.jump;
          if (player.grounded) { player.vy = 4.2; player.grounded = false; }
        }
        player.vy -= 9.81 * dt; // true gravity
        player.y += player.vy * dt;
        if (player.y <= groundY) { player.y = groundY; player.vy = 0; player.grounded = true; }
        else player.grounded = false;
      }

      const centre = viewCentre();
      const chunk = chunkForAltM(altM);
      if (Math.hypot(centre.x - chunkCentre.x, centre.z - chunkCentre.z) > chunk.sizeM / 4
        || chunk.sizeM / chunkSizeM > 1.7 || chunkSizeM / chunk.sizeM > 1.7
        || band.gridM !== chunkGridM) buildTerrain();
      else if (terrain) terrain.position.set(chunkCentre.x - player.x, 0, chunkCentre.z - player.z);

      // Layer 2 water rides the floating origin; wrap light animates.
      waterGroup.position.set(-player.x, 0, -player.z);
      if (seaTex) { seaTex.offset.x = (now * 0.000004) % 1; seaTex.offset.y = (now * 0.0000025) % 1; }
      if (fallsTex) fallsTex.offset.y = (-now * 0.00035) % 1;
      for (const line of riverLines) line.visible = altM > 42000;
      const waterLabelW = Math.max(42, Math.min(240000, altM * 0.15));
      const waterViewM = viewWidthM(altM);
      for (const sprite of waterLabels) {
        const w = sprite.userData.water;
        const distC = Math.hypot(w.x - centre.x, w.z - centre.z);
        sprite.visible = altM > 300
          && w.priority >= (altM > 700000 ? 88 : altM > 180000 ? 78 : altM > 45000 ? 68 : 0)
          && distC < waterViewM * 0.9;
        if (sprite.visible) {
          sprite.scale.set(waterLabelW, waterLabelW * sprite.userData.aspect, 1);
          sprite.position.set(w.x, w.y + waterLabelW * 0.2, w.z);
        }
      }

      // Layer 4 roads ride the floating origin; centreline symbol at
      // province zoom where true width is sub-pixel (named in INFO),
      // street ribbons/labels/lights by band.
      roadsGroup.position.set(-player.x, 0, -player.z);
      if (roadCentreline) roadCentreline.visible = altM > 30000;
      for (const mesh of streetMeshes) mesh.visible = altM < 70000;
      const roadLabelW = Math.max(36, Math.min(200000, altM * 0.13));
      for (const sprite of roadLabels) {
        const r = sprite.userData.road;
        const distC = Math.hypot(r.x - centre.x, r.z - centre.z);
        sprite.visible = r.kind === 'highway'
          ? altM > 6000 && r.priority >= (altM > 700000 ? 88 : altM > 180000 ? 78 : 0)
            && distC < waterViewM * 0.9
          : altM < 16000 && altM > 260 && distC < waterViewM * 0.75;
        if (sprite.visible) {
          const w = r.kind === 'street' ? Math.min(roadLabelW, 420) : roadLabelW;
          sprite.scale.set(w, w * sprite.userData.aspect, 1);
          sprite.position.set(r.x, r.y + w * 0.24, r.z);
        }
      }
      const lightsOn = altM < 10000;
      if (lightPoles) {
        lightPoles.visible = lightsOn; lightHeads.visible = lightsOn;
        lightGlow.visible = lightsOn;
        if (lightsOn && Math.hypot(centre.x - lightCentre.x, centre.z - lightCentre.z) > 500) {
          updateLights(centre);
        }
      }

      // Layer 5 rail rides the floating origin; centreline symbol
      // at province zoom, yard/spur detail near ground, trains at
      // true speeds on real paths (modelled, not live).
      railGroup.position.set(-player.x, 0, -player.z);
      for (const g of extraGroups) g.position.set(-player.x, 0, -player.z);
      const extraLabelW = Math.max(36, Math.min(190000, altM * 0.12));
      for (const item of extraLabels) {
        if (item.seg) { item.seg.visible = altM < item.seg.userData.maxAlt; continue; }
        const r = item.sprite.userData.extra;
        const distC = Math.hypot(r.x - centre.x, r.z - centre.z);
        item.sprite.visible = altM > 260
          && r.priority >= (altM > 700000 ? 92 : altM > 180000 ? 82 : altM > 45000 ? 68 : 0)
          && distC < waterViewM * 0.9;
        if (item.sprite.visible) {
          const w = Math.min(extraLabelW, altM < 16000 ? 520 : extraLabelW);
          item.sprite.scale.set(w, w * item.sprite.userData.aspect, 1);
          item.sprite.position.set(r.x, r.y + w * 0.26, r.z);
        }
      }
      for (const mv of extraMovers) {
        const on = altM < mv.maxAlt;
        mv.mesh.visible = on;
        if (mv.label) mv.label.visible = on && altM < 90000;
        if (!on) continue;
        const cycleM = Math.max(1, mv.totalM * 2);
        const wrapped = ((now / 1000) * mv.speedMps + mv.phase * cycleM) % cycleM;
        const dist = wrapped <= mv.totalM ? wrapped : cycleM - wrapped;
        const dir = wrapped <= mv.totalM ? 1 : -1;
        let lo = 0; let hi = mv.cum.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (mv.cum[mid] < dist) lo = mid + 1; else hi = mid;
        }
        const i = Math.max(1, lo);
        const segLen = Math.max(1, mv.cum[i] - mv.cum[i - 1]);
        const t = (dist - mv.cum[i - 1]) / segLen;
        const a = mv.pts[i - 1]; const b = mv.pts[i];
        const px = a.x + (b.x - a.x) * t;
        const pz = a.z + (b.z - a.z) * t;
        const py = a.y + (b.y - a.y) * t;
        mv.mesh.position.set(px, py, pz);
        mv.mesh.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z) + (dir < 0 ? Math.PI : 0), 0);
        if (mv.label && mv.label.visible) {
          const w = Math.min(extraLabelW, 620);
          mv.label.scale.set(w, w * mv.label.userData.aspect, 1);
          mv.label.position.set(px, py + w * 0.3, pz);
        }
      }

      for (const kind of ['traffic', 'pedestrian']) {
        const mesh = trafficMeshes[kind];
        if (!mesh) continue;
        let anyOn = false;
        for (const r of trafficRoutes) {
          if (r.kind !== kind) continue;
          const on = altM < r.maxAlt;
          if (on) anyOn = true;
          const cycleM = Math.max(1, r.totalM * 2);
          for (let i = 0; i < r.count; i++) {
            const slot = r.slotStart + i;
            if (!on) {
              dummy.position.set(0, -100000, 0);
              dummy.scale.set(0.001, 0.001, 0.001);
              dummy.rotation.set(0, 0, 0);
              dummy.updateMatrix();
              mesh.setMatrixAt(slot, dummy.matrix);
              continue;
            }
            const phase = (r.seed + i / r.count) % 1;
            const wrapped = ((now / 1000) * r.speedMps + phase * cycleM) % cycleM;
            const dist = wrapped <= r.totalM ? wrapped : cycleM - wrapped;
            const dir = wrapped <= r.totalM ? 1 : -1;
            let lo = 0; let hi = r.cum.length - 1;
            while (lo < hi) {
              const mid = (lo + hi) >> 1;
              if (r.cum[mid] < dist) lo = mid + 1; else hi = mid;
            }
            const j = Math.max(1, lo);
            const segLen = Math.max(1, r.cum[j] - r.cum[j - 1]);
            const t = (dist - r.cum[j - 1]) / segLen;
            const a = r.pts[j - 1]; const b = r.pts[j];
            dummy.position.set(
              a.x + (b.x - a.x) * t,
              a.y + (b.y - a.y) * t + r.h / 2,
              a.z + (b.z - a.z) * t);
            dummy.rotation.set(0,
              Math.atan2(b.x - a.x, b.z - a.z) + (dir < 0 ? Math.PI : 0), 0);
            dummy.scale.set(r.w, r.h, r.d);
            dummy.updateMatrix();
            mesh.setMatrixAt(slot, dummy.matrix);
          }
        }
        mesh.visible = anyOn;
        if (anyOn) mesh.instanceMatrix.needsUpdate = true;
      }

      if (railCentreline) railCentreline.visible = altM > 30000;
      for (const mesh of railDetailMeshes) mesh.visible = altM < 90000;
      if (stationPlatforms) stationPlatforms.visible = altM < 160000;
      const railLabelW = Math.max(36, Math.min(190000, altM * 0.12));
      for (const sprite of railLabels) {
        const r = sprite.userData.rail;
        const distC = Math.hypot(r.x - centre.x, r.z - centre.z);
        sprite.visible = r.kind === 'subdivision'
          ? altM > 6000 && r.priority >= (altM > 700000 ? 88 : altM > 180000 ? 78 : 0)
            && distC < waterViewM * 0.9
          : altM < 42000 && altM > 220 && distC < waterViewM * 0.8;
        if (sprite.visible) {
          const w = r.kind === 'station' ? Math.min(railLabelW, 520) : railLabelW;
          sprite.scale.set(w, w * sprite.userData.aspect, 1);
          sprite.position.set(r.x, r.y + w * 0.26, r.z);
        }
      }
      if (trainCars) {
        const trainsOn = altM < 180000;
        trainCars.visible = trainsOn;
        if (trainsOn) {
          for (const run of trainRuns) {
            const speedMps = (run.service.speedKmh * 1000) / 3600;
            const cycleM = Math.max(1, run.totalM * 2);
            const travelled = (now / 1000) * speedMps + run.phase * cycleM;
            const wrapped = travelled % cycleM;
            const headDist = wrapped <= run.totalM ? wrapped : cycleM - wrapped;
            const dir = wrapped <= run.totalM ? 1 : -1;
            for (let i = 0; i <= run.service.cars; i++) {
              const backM = i * (run.service.carM + 1.2);
              const pt = trainPointAt(run, headDist - dir * backM);
              dummy.rotation.set(0, pt.heading + (dir < 0 ? Math.PI : 0), 0);
              dummy.position.set(pt.x, pt.y + 1.9, pt.z);
              dummy.scale.set(3.1, i === 0 ? 4.3 : 3.9,
                i === 0 ? 21 : run.service.carM);
              dummy.updateMatrix();
              trainCars.setMatrixAt(run.carStart + i, dummy.matrix);
              if (i === 0) {
                run.label.visible = altM < 90000 && altM > 500;
                if (run.label.visible) {
                  const w = Math.min(railLabelW, 760);
                  run.label.scale.set(w, w * run.label.userData.aspect, 1);
                  run.label.position.set(pt.x, pt.y + w * 0.3, pt.z);
                }
              }
            }
          }
          trainCars.instanceMatrix.needsUpdate = true;
        } else {
          for (const run of trainRuns) run.label.visible = false;
        }
      }

      // Altitude-scaled sky/fog/camera planes.
      const skyScale = Math.max(1, altM / 16000);
      sky.scale.setScalar(skyScale);
      sky.position.set(centre.x - player.x, 0, centre.z - player.z);
      sunDisc.scale.setScalar(skyScale);
      sunDisc.position.set(
        centre.x - player.x + 12000 * skyScale,
        14000 * skyScale,
        centre.z - player.z - 20000 * skyScale,
      );
      scene.fog.near = Math.max(4000, altM * 1.6);
      scene.fog.far = Math.max(26000, altM * 5);
      camera.near = Math.max(0.1, altM / 20000);
      camera.far = Math.max(60000, altM * 7);
      camera.updateProjectionMatrix();

      character.position.set(0, player.y, 0);
      character.rotation.y = player.yaw;
      const swing = Math.sin(player.walkPhase) * (mag > 0.04 && !mapMode ? 0.65 : 0.04);
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.8; armR.rotation.x = swing * 0.8;
      const first = viewRef && viewRef.current === 'first' && !mapMode;
      character.visible = !first && altM < 6000;
      playerMarker.visible = altM >= 4000;
      const markerR = Math.max(30, altM * 0.02);
      playerMarker.scale.set(markerR, markerR, 1);
      playerMarker.position.set(0, player.y + Math.max(4, altM * 0.004), 0);

      const nearGround = altM < 30000;
      sign.visible = nearGround;
      sign.position.set(-player.x, Math.max(0, elevAtM(0, 0)) + 160, -player.z);
      for (const post of posts) {
        post.visible = nearGround;
        const d = post.userData.dist;
        post.position.set(d - player.x,
          Math.max(0, elevAtM(d, 0)) + post.userData.h / 2 + (post.isSprite ? post.userData.h : 0),
          -player.z);
      }

      // Register dots + labels at true plotted positions.
      if (regDots) {
        const pos = regDots.geometry.attributes.position;
        regPts.forEach((p, i) => {
          pos.setXYZ(i, p.x - player.x, p.y + Math.max(6, altM * 0.006), p.z - player.z);
        });
        pos.needsUpdate = true;
        regDots.material.size = altM > 90000 ? 6 : 8;
      }
      // Layer 3 discs read region->ground; poles only near ground.
      regDiscs.visible = altM < 260000;
      regPoles.visible = altM < 9000;
      if (regDiscs.visible || regPoles.visible) {
        regPts.forEach((p, i) => {
          const r = (p.entry.placement ? p.entry.placement.footprintRadiusM : 550);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.position.set(p.x - player.x, p.y + 3, p.z - player.z);
          dummy.scale.set(r, r, 1); dummy.updateMatrix();
          regDiscs.setMatrixAt(i, dummy.matrix);
          dummy.rotation.set(0, 0, 0);
          dummy.position.set(p.x - player.x, p.y + 3.5, p.z - player.z);
          dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          regPoles.setMatrixAt(i, dummy.matrix);
        });
        regDiscs.instanceMatrix.needsUpdate = true;
        regPoles.instanceMatrix.needsUpdate = true;
      }
      const labelW = Math.max(46, Math.min(280000, altM * 0.17));
      const viewM = viewWidthM(altM);
      for (const sprite of regLabels) {
        const p = sprite.userData.point;
        const distC = Math.hypot(p.x - centre.x, p.z - centre.z);
        sprite.visible = altM > 300
          && p.entry.labelPriority >= band.minPriority
          && distC < viewM * 0.85;
        if (sprite.visible) {
          sprite.scale.set(labelW, labelW * sprite.userData.aspect, 1);
          sprite.position.set(p.x - player.x, p.y + labelW * 0.22, p.z - player.z);
        }
      }

      // Target-lock beam + route line.
      const target = targetRef && targetRef.current ? targetRef.current : null;
      if (target) {
        const tm = latLonToMetres(target.lat, target.lon, origin);
        const ty = Math.max(0, elevAtM(tm.x, tm.z));
        const beamH = Math.max(120, altM * 0.5);
        targetBeam.visible = true;
        targetBeam.scale.set(Math.max(1, altM * 0.004), beamH, Math.max(1, altM * 0.004));
        targetBeam.position.set(tm.x - player.x, ty + beamH / 2, tm.z - player.z);
        const rp = routeGeo.attributes.position;
        for (let i = 0; i <= 32; i++) {
          const t = i / 32;
          const rx = player.x + (tm.x - player.x) * t;
          const rz = player.z + (tm.z - player.z) * t;
          const lift = Math.sin(Math.PI * t) * Math.max(60, Math.hypot(tm.x - player.x, tm.z - player.z) * 0.06);
          rp.setXYZ(i, rx - player.x, Math.max(0, elevAtM(rx, rz)) + 30 + lift, rz - player.z);
        }
        rp.needsUpdate = true;
        routeLine.computeLineDistances();
        routeLine.visible = true;
      } else {
        targetBeam.visible = false;
        routeLine.visible = false;
      }

      const pitch = Math.max(-0.15, Math.min(1.15, look.pitch || 0.32));
      const fx = -Math.sin(look.yaw); const fz = -Math.cos(look.yaw);
      if (first) {
        camera.position.set(0, player.y + 1.7, 0);
        camera.lookAt(fx * 100, player.y + 1.7 - Math.sin(pitch) * 60, fz * 100);
      } else if (mapMode) {
        const tilt = Math.max(0.12, Math.min(0.85, pitch));
        camera.position.set(
          centre.x - player.x - fx * altM * tilt,
          Math.max(0, elevAtM(centre.x, centre.z)) + altM,
          centre.z - player.z - fz * altM * tilt,
        );
        camera.lookAt(centre.x - player.x,
          Math.max(0, elevAtM(centre.x, centre.z)), centre.z - player.z);
      } else {
        const camDist = Math.max(7, Math.min(190, altM * 0.85));
        camera.position.set(
          -fx * Math.cos(pitch) * camDist,
          player.y + 2.2 + Math.sin(pitch) * camDist * 0.7,
          -fz * Math.cos(pitch) * camDist,
        );
        camera.lookAt(fx * camDist * 0.4, player.y + 1.6, fz * camDist * 0.4);
      }

      if (now - hudAt > 300) {
        hudAt = now;
        const here = metresToLatLon(centre.x, centre.z, origin);
        const playerHere = metresToLatLon(player.x, player.z, origin);
        let nearest = null;
        for (const p of regPts) {
          const d = trueDistanceM(playerHere, p.entry);
          if (!nearest || d < nearest.d) nearest = { p, d };
        }
        if (!nearest) {
          for (const p of D.places) {
            const d = trueDistanceM(playerHere, p);
            if (!nearest || d < nearest.d) nearest = { p: { entry: p }, d };
          }
        }
        hudRef.current({
          lat: here.lat, lon: here.lon,
          elevM: Math.round(Math.max(0, elevAtM(centre.x, centre.z))),
          mode, speedMult, travelledKm: travelledM / 1000,
          nearestPlace: nearest.p.entry.name, nearestKm: nearest.d / 1000,
          inProvince: D.isProvinceLand(here.lat, here.lon),
          lookYaw: look.yaw,
          altM: Math.round(altM), band: band.name,
          viewKm: viewWidthM(altM) / 1000,
          locked: zoom.locked,
          flying: fly ? fly.name : null,
          targetKm: target ? trueDistanceM(playerHere, target) / 1000 : null,
          water: D.water ? D.water.waterAt(here.lat, here.lon) : null,
          road: D.roads ? D.roads.nearestRoad(here.lat, here.lon) : null,
          rail: D.rail ? D.rail.nearestStation(here.lat, here.lon) : null,
        });
      }
      droneSwarm.update(dt, character);
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    window.__province = {
      ready: true, layer: D.rail ? 5 : D.roads ? 4 : D.placementSummary ? 3 : D.water ? 2 : 1, trueSize: true,
      counts: { places: D.places.length, register: register.length, water: D.water ? D.water.summary : null, placement: D.placementSummary || null, roads: D.roads ? D.roads.summary : null, streetlights: lightPts.length, rail: D.rail ? D.rail.summary : null, trains: trainRuns.length },
      player: () => ({ x: player.x, y: player.y, z: player.z }),
      zoom: () => ({ altM, band: bandForAltM(altM).name, locked: zoom.locked }),
      teleport: (x, z) => {
        player.x = x; player.z = z;
        player.y = Math.max(0, elevAtM(x, z)); buildTerrain();
      },
    };
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (window.__province) delete window.__province;
      guard.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      aria-label={`${D.name} true-size landmass, terrain, water, validated municipality placement, roads, streetlights, rail, stations and trains, layer 5, scale-to-fit zoom`}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#87bfe8' }}
    />
  );
}
