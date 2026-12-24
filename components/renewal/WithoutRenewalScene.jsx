'use client';

// components/renewal/WithoutRenewalScene.jsx — the world if the
// Renewal Plan never happens (Merlin, Dec 22 2026). Eight failure
// zones mirror the eight parts; the centre is the garbage patch
// where Atlantis would have stood. Smog sky wrap, dim sun behind
// haze, polluted lighting (ambient floor kept — nothing fully
// dark), every material texture-wrapped mirrored, portals out to
// the Renewal system, Atlantis, the Plan and the elevator.
// Honest simulation: a labelled what-if, not a forecast.

import { useEffect, useRef } from 'react';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { WITHOUT_ZONES, withoutZonePosition, withoutPortals, withoutState, withoutTimeline } from '@/lib/renewal/without-renewal';

function wrapTexture(base, accent, glyph) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = accent; x.globalAlpha = 0.35; x.lineWidth = 3;
  for (let i = 0; i <= 128; i += 32) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke();
  }
  x.globalAlpha = 0.8; x.fillStyle = accent;
  x.font = '900 34px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(glyph, 64, 66);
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
  x.font = '900 40px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 58, 480);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  spr.scale.set(14 * scale, 3.06 * scale, 1);
  return spr;
}

// SKY WRAP — smog dome: grey-brown zenith, dirty amber horizon
// glow, almost no stars through the haze, zone numbers ghosted in
// the murk. MirroredRepeatWrapping, slow rotation animates light.
function smogSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1a140d');
  grad.addColorStop(0.45, '#3a2c1c');
  grad.addColorStop(0.78, '#8a5a24');
  grad.addColorStop(0.92, '#241a10');
  grad.addColorStop(1, '#120d08');
  x.fillStyle = grad; x.fillRect(0, 0, 1024, 512);
  WITHOUT_ZONES.forEach((z, i) => {
    x.globalAlpha = 0.13; x.fillStyle = z.accent;
    const bx = (i / WITHOUT_ZONES.length) * 1024;
    x.beginPath();
    x.ellipse(bx + 64, 130 + (i % 3) * 55, 190, 46, -0.3, 0, Math.PI * 2);
    x.fill();
    x.globalAlpha = 0.4; x.fillStyle = '#e8dcc8';
    x.font = '900 44px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(z.index), bx + 64, 130 + (i % 3) * 55);
  });
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 90; i++) { // few stars make it through the smog
    x.globalAlpha = 0.08 + rnd() * 0.3;
    x.fillStyle = '#e8dcc8';
    x.beginPath(); x.arc(rnd() * 1024, Math.pow(rnd(), 1.8) * 300, 1.1, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 0.8; x.fillStyle = '#d97706';
  x.fillRect(0, 398, 1024, 3);
  x.globalAlpha = 0.28; x.fillRect(0, 386, 1024, 12);
  x.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function WithoutRenewalScene({ inputRef, lookRef, viewRef, yearRef, onPortal, onHud }) {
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
      mount.textContent = 'WITHOUT RENEWAL FEED LOST — WebGL unavailable on this device.';
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: 'WITHOUT RENEWAL' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x241a10);
    scene.fog = new THREE.Fog(0x3a2c1c, 70, 620); // haze eats the distance
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1600);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    // LIGHTING LAW held even here: ambient floor, nothing fully
    // dark — but the sun is dimmed behind smog and the tint is dirty.
    scene.add(new THREE.HemisphereLight(0xcbb89a, 0x2a2016, 1.1));
    const sun = new THREE.DirectionalLight(0xe8c9a0, 1.7);
    sun.position.set(120, 190, 85);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xd8cbb8, 0.5)); // ambient floor
    const fill = new THREE.DirectionalLight(0xb45309, 0.5);
    fill.position.set(-90, 60, -120);
    scene.add(fill);

    const animators = [];
    const dyn = { towers: [], mounds: [], fires: [], cars: [], gulls: [], debris: null, water: null, sea: null, ghost: null };
    const colliders = [];
    const portalMeshes = [];
    const disposables = [];
    const track = (o) => { disposables.push(o); return o; };

    // ---- smog sky wrap dome + dim sun behind haze ----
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
    const haloTex = track(wrapTexture('#8a5a24', '#e8dcc8', '◎'));
    const sunHalo = new THREE.Mesh(track(new THREE.RingGeometry(44, 82, 40)),
      track(new THREE.MeshStandardMaterial({
        map: haloTex, emissiveMap: haloTex, fog: false,
        transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false,
        emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.8, roughness: 1,
      })));
    sunHalo.position.copy(sunDisc.position);
    sunHalo.lookAt(0, 0, 0);
    scene.add(sunHalo);
    animators.push((t) => {
      skyDome.rotation.y = t * 0.004;
      sunHalo.material.opacity = 0.24 + Math.sin(t * 1.1) * 0.07;
    });

    // WRAP LAW: every material MirroredRepeatWrapping, zero bare.
    const matTexCache = new Map();
    const mat = (color, opts = {}) => {
      const css = `#${new THREE.Color(color).getHexString()}`;
      if (!matTexCache.has(css)) matTexCache.set(css, track(wrapTexture(css, '#e8dcc8', 'Ω')));
      const { color: _drop, ...rest } = opts;
      return track(new THREE.MeshStandardMaterial({ map: matTexCache.get(css), roughness: 0.85, metalness: 0.1, ...rest }));
    };
    const wrapped = (zone, glyph) => track(new THREE.MeshStandardMaterial({
      map: track(wrapTexture('#241a10', zone.accent, glyph)), roughness: 0.8, metalness: 0.12,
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
    // smoke plume: stacked translucent wrapped spheres rising + drifting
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

    // ---- cracked dry ground + dirty sea ring ----
    const ground = new THREE.Mesh(
      track(new THREE.CircleGeometry(430, 64)),
      track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#2a2016', '#8a5a24', 'Ω')), roughness: 0.95 })),
    );
    ground.material.map.repeat.set(26, 26);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const sea = new THREE.Mesh(track(new THREE.RingGeometry(120, 430, 64)),
      mat(0x1e2e26, { roughness: 0.35, metalness: 0.3 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = 0.04; scene.add(sea); dyn.sea = sea;

    // ---- failure-zone builders, one per part that never happens ----
    function buildZone(zone) {
      const g = new THREE.Group();
      const accentM = mat(new THREE.Color(zone.accent).getHex(),
        { emissive: new THREE.Color(zone.accent), emissiveIntensity: 0.55 });
      const darkM = mat(0x2e2620);
      const rustM = mat(0x6b3a1e);
      sign(g, `${zone.index} · ${zone.name}`, zone.accent, 0, 17, 0, 1.05);
      sign(g, `NO ${zone.part.toUpperCase()}`, zone.accent, 0, 13.4, 0, 0.62);
      // dirty glow pool over the zone, one brightness
      const l = new THREE.PointLight(new THREE.Color(zone.accent), 2200, 180, 1.9);
      l.position.set(0, 30, 0); g.add(l);
      animators.push((t) => { l.intensity = 2050 + Math.sin(t * 1.6 + zone.index) * 260; });

      if (zone.index === 1) { // SMOG CITY: towers + raw stacks
        [[-16, -12, 26], [0, -20, 34], [16, -12, 22], [-10, 4, 18], [12, 6, 20]].forEach(([x, z, h], ti) => {
          const tower = box(g, 11, h, 11, x, h / 2, z, wrapped(zone, '▦'));
          dyn.towers.push({ mesh: tower, h, lean: (ti % 2 ? 1 : -1) * (0.02 + ti * 0.012) });
          colliders.push({ x, z, r: 8.5 });
        });
        [[-24, -22], [24, -24], [0, -34]].forEach(([x, z]) => {
          cyl(g, 1.6, 2.2, 30, x, 15, z, rustM, 14);
          plume(g, x, 31, z, 0x4a3b2c, 1.15);
          colliders.push({ x, z, r: 3 });
        });
        sign(g, 'AIR NEVER FILTERED · SIMULATION', zone.accent, 0, 9, 16, 0.66);
      }
      if (zone.index === 2) { // NO REGISTRY: dead board
        box(g, 30, 16, 2, 0, 10, -14, wrapped(zone, '✕'));
        colliders.push({ x: 0, z: -14, r: 15 });
        for (let i = 0; i < 24; i++) {
          const node = ball(g, 0.55, -13 + (i % 8) * 3.7, 5.5 + Math.floor(i / 8) * 4.2, -12.8, darkM);
          node.material = mat(0x1c1c1c, { roughness: 1 });
        }
        box(g, 34, 1.4, 4, 0, 1.2, -8, rustM);
        sign(g, 'NO UNITS · NO ALERTS · NO SERVICE', zone.accent, 0, 9, 14, 0.66);
      }
      if (zone.index === 3) { // FACTORY NEVER BUILT: empty lot
        box(g, 40, 0.5, 26, 0, 0.25, -6, mat(0x3a322a));
        box(g, 14, 6, 10, -10, 3, -12, wrapped(zone, '⚙'));
        box(g, 15, 0.8, 11, -10, 6.4, -12, rustM);
        colliders.push({ x: -10, z: -12, r: 9 });
        for (let i = 0; i < 6; i++) box(g, 0.5, 5, 0.5, -16 + i * 6.4, 2.5, 4, rustM);
        box(g, 36, 0.4, 0.4, 0, 5, 4, rustM);
        sign(g, 'NO FACTORY · NO SHIPPING · NO FUNDING', zone.accent, 0, 9, 16, 0.66);
      }
      if (zone.index === 4) { // COMBUSTION HIGHWAY: idling cars
        const road = ring(g, 24, 3.4, 0, 0.35, 0, mat(0x1f1f22, { roughness: 0.6 }));
        road.rotation.x = Math.PI / 2; road.scale.z = 0.12;
        const cars = [];
        for (let i = 0; i < 9; i++) {
          const car = new THREE.Group();
          box(car, 4.4, 1.1, 2, 0, 0.85, 0, wrapped(zone, '▤'));
          box(car, 2.2, 0.9, 1.8, -0.2, 1.8, 0, darkM);
          g.add(car); cars.push(car); dyn.cars.push(car);
          plume(car, -2.6, 0.7, 0.6, 0x55483a, 0.32);
        }
        animators.push((t) => {
          cars.forEach((car, i) => {
            const a = t * 0.14 * (dyn.traffic ?? 1) + (i / cars.length) * Math.PI * 2;
            car.position.set(Math.cos(a) * 24, 0, Math.sin(a) * 24);
            car.rotation.y = -a;
          });
        });
        sign(g, 'COMBUSTION FOREVER · NO AURA GENESIS', zone.accent, 0, 9, 0, 0.66);
      }
      if (zone.index === 5) { // LANDFILL MOUNTAINS
        [[-14, -10, 17, 13], [6, -18, 21, 17], [18, 2, 13, 10], [-6, 8, 11, 8]].forEach(([x, z, r, h]) => {
          const mound = cyl(g, r * 0.25, r, h, x, h / 2, z, wrapped(zone, '♻'), 22);
          mound.rotation.y = x;
          dyn.mounds.push({ mesh: mound, h });
          colliders.push({ x, z, r: r * 0.8 });
          for (let i = 0; i < 7; i++) {
            ball(g, 0.7 + (i % 3) * 0.35, x + Math.sin(i * 2.4) * r * 0.55,
              h * (0.35 + (i % 4) * 0.16), z + Math.cos(i * 2.4) * r * 0.55,
              mat([0x8a7a5a, 0x5a6b4a, 0x7a5a6b][i % 3]));
          }
        });
        const pond = cyl(g, 9, 9, 0.5, 14, 0.25, 16, mat(0x2e3d1e, { roughness: 0.25, metalness: 0.35 }), 26);
        pond.scale.z = 0.7;
        const gulls = [];
        for (let i = 0; i < 6; i++) {
          const bird = box(g, 1.8, 0.18, 0.5, 0, 24, 0, mat(0xd8d2c4));
          gulls.push(bird); dyn.gulls.push(bird);
        }
        animators.push((t) => {
          gulls.forEach((bird, i) => {
            const a = t * (0.35 + i * 0.05) + i * 1.7;
            bird.position.set(Math.cos(a) * (16 + i * 3), 22 + Math.sin(t + i) * 2.4, Math.sin(a) * (16 + i * 3));
            bird.rotation.y = -a; bird.rotation.z = Math.sin(t * 6 + i) * 0.35;
          });
        });
        sign(g, 'WASTE BURIED, NEVER EXTRACTED', zone.accent, 0, 9, 22, 0.66);
      }
      if (zone.index === 6) { // RAW BURNING: open pits, no canopy
        [[-16, -8], [0, -18], [16, -8], [-8, 8], [10, 10]].forEach(([x, z], i) => {
          cyl(g, 6.5, 7.5, 2.2, x, 1.1, z, darkM, 20);
          const fire = cyl(g, 2.6, 4.4, 4.6, x, 3.6, z,
            mat(0xff7a1a, { emissive: new THREE.Color(0xff6a00), emissiveIntensity: 1.9, transparent: true, opacity: 0.85 }), 14);
          dyn.fires.push(fire);
          animators.push((t) => {
            fire.scale.y = (dyn.fireScale ?? 1) * (1 + Math.sin(t * 7 + i * 2) * 0.22);
            fire.rotation.y = t * 1.4 + i;
          });
          plume(g, x, 7, z, 0x241d18, 1.3);
          colliders.push({ x, z, r: 8 });
        });
        sign(g, 'BURNED RAW · EXHAUST NEVER CAPTURED', zone.accent, 0, 10, 22, 0.66);
        sign(g, 'NO KARBONITE · NO CANOPY', zone.accent, 0, 6.6, 22, 0.58);
      }
      if (zone.index === 7) { // GARBAGE PATCH — NO ATLANTIS (centre)
        const water = cyl(g, 58, 58, 0.6, 0, 0.3, 0, mat(0x14424a, { roughness: 0.22, metalness: 0.4 }), 48);
        water.scale.z = 0.92; dyn.water = water;
        let seed = 31;
        const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        const debris = [];
        const debrisGroup = new THREE.Group(); g.add(debrisGroup); dyn.debris = debrisGroup;
        for (let i = 0; i < 90; i++) {
          const a = rnd() * Math.PI * 2;
          const r = 8 + rnd() * 46;
          const d = box(g, 0.9 + rnd() * 2.2, 0.35, 0.7 + rnd() * 1.4,
            Math.cos(a) * r, 0.75, Math.sin(a) * r * 0.92,
            mat([0xd8d2c4, 0x7ab8c9, 0xc9a86a, 0x9ab87a, 0xb87a8a][i % 5]));
          debrisGroup.add(d); g.remove(d);
          d.rotation.y = rnd() * Math.PI;
          debris.push({ d, y: 0.75, ph: rnd() * 6 });
        }
        animators.push((t) => {
          debris.forEach(({ d, y, ph }) => { d.position.y = y + Math.sin(t * 1.3 + ph) * 0.16; });
        });
        // broken dock to nowhere — the island that never stood here
        for (let i = 0; i < 7; i++) box(g, 3.2, 0.5, 5, 30 + i * 4.4, 1.6 - i * 0.22, 26, rustM, i * 0.06);
        box(g, 0.6, 5, 0.6, 30, 2.5, 23.6, rustM);
        box(g, 0.6, 3.4, 0.6, 56, 1.7, 28.4, rustM);
        const ghost = ring(g, 34, 0.5, 0, 1.1, 0,
          mat(0x0891b2, { transparent: true, opacity: 0.4, emissive: new THREE.Color(0x0891b2), emissiveIntensity: 0.7 }));
        ghost.rotation.x = Math.PI / 2; dyn.ghost = ghost;
        sign(g, 'ATLANTIS NEVER BUILT', '#7dd3fc', 0, 15, 0, 1.1);
        sign(g, 'THE PATCH STAYS · SIMULATION', zone.accent, 0, 11.4, 0, 0.66);
      }
      if (zone.index === 8) { // RUSTED LAUNCH PAD
        box(g, 22, 2, 22, 0, 1, -6, mat(0x3a342e));
        colliders.push({ x: 0, z: -6, r: 13 });
        [[-6, -12], [6, -12], [-6, 0], [6, 0]].forEach(([x, z]) => box(g, 1, 34, 1, x, 17, z, rustM));
        for (let i = 0; i < 5; i++) box(g, 13, 0.7, 0.7, 0, 5 + i * 7, -12, rustM);
        box(g, 13, 0.7, 0.7, 0, 34, -6, rustM);
        const fallen = cyl(g, 2, 2.6, 20, 14, 2.2, 8, wrapped(zone, '✕'), 16);
        fallen.rotation.z = Math.PI / 2.15; fallen.rotation.y = 0.5;
        sign(g, 'NEVER LAUNCHED · RESOURCES STAY FINITE', zone.accent, 0, 9, 18, 0.66);
      }
      return g;
    }

    for (const zone of WITHOUT_ZONES) {
      const pos = withoutZonePosition(zone.index);
      const before = colliders.length;
      const built = buildZone(zone);
      built.position.set(pos.x, 0, pos.z);
      const scale = zone.index === 7 ? 0.95 : 0.72;
      built.scale.setScalar(scale);
      scene.add(built);
      for (let i = before; i < colliders.length; i++) {
        colliders[i].x = pos.x + colliders[i].x * scale;
        colliders[i].z = pos.z + colliders[i].z * scale;
        colliders[i].r *= scale;
      }
      if (zone.index !== 7) { // cracked causeway to the patch
        const len = Math.hypot(pos.x, pos.z);
        const path = box(scene, 5, 0.18, len, pos.x / 2, 0.12, pos.z / 2,
          track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#33291e', zone.accent, '→')), roughness: 0.92 })));
        path.rotation.y = Math.atan2(pos.x, pos.z);
      }
    }
    sign(scene, 'WITHOUT RENEWAL — IF IT NEVER HAPPENS', '#f59e0b', 0, 44, 0, 1.4);
    sign(scene, 'HONEST SIMULATION · NOT A FORECAST', '#e8dcc8', 0, 38.5, 0, 0.8);

    // ---- TIMELINE: 100 -> 10,000 years, 100-year steps ----
    // Every step changes the world (labelled simulation curves):
    // smog thickens, sun dims, landfill grows, patch spreads, sea
    // rises over causeways, towers crumble, fires spread, traffic
    // dies, gulls leave. Ambient floor never drops: nothing fully dark.
    let appliedYear = null;
    animators.push(() => {
      const year = yearRef && yearRef.current ? yearRef.current : 100;
      if (year === appliedYear) return;
      appliedYear = year;
      const tl = withoutTimeline(year);
      scene.fog.near = 70 - tl.smog * 42;
      scene.fog.far = 620 - tl.smog * 360;
      scene.fog.color.setHex(0x3a2c1c).lerp(new THREE.Color(0x1c130c), tl.smog);
      skyDome.material.emissiveIntensity = 1 - tl.smog * 0.45;
      sunDisc.material.opacity = 0.55 * tl.sunDim + 0.12;
      sunDisc.material.emissiveIntensity = 1.1 * tl.sunDim;
      sun.intensity = 1.7 * (0.45 + tl.sunDim * 0.55);
      dyn.towers.forEach(({ mesh, h, lean }) => {
        mesh.rotation.z = lean * tl.crumble * 6;
        mesh.position.y = (h / 2) * (1 - tl.crumble * 0.34);
        mesh.scale.y = 1 - tl.crumble * 0.34;
      });
      dyn.mounds.forEach(({ mesh, h }) => {
        mesh.scale.set(0.72 + tl.waste * 0.28, tl.waste, 0.72 + tl.waste * 0.28);
        mesh.position.y = (h * tl.waste) / 2;
      });
      if (dyn.debris) dyn.debris.scale.set(tl.patch, 1, tl.patch);
      if (dyn.water) { dyn.water.position.y = 0.3 + tl.seaRise; dyn.water.scale.x = dyn.water.scale.z = 0.92 + tl.patch * 0.08; }
      if (dyn.sea) dyn.sea.position.y = 0.04 + tl.seaRise * 0.8;
      dyn.fireScale = tl.fire;
      dyn.fires.forEach((f) => { f.scale.x = f.scale.z = 0.8 + tl.fire * 0.35; });
      dyn.traffic = tl.traffic;
      dyn.gulls.forEach((b) => { b.visible = tl.gulls; });
      if (dyn.ghost) dyn.ghost.material.opacity = Math.max(0.05, 0.4 - tl.t * 0.35);
    });

    // ---- portals out: into the chain that corrects this ----
    const portalList = withoutPortals();
    portalList.forEach((portal, i) => {
      const angle = (i / portalList.length) * Math.PI * 2 + Math.PI / portalList.length;
      const radius = 64;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const colour = portal.kind === 'elevator' ? '#fbbf24'
        : portal.kind === 'atlantis' ? '#00d4ff' : '#5eead4';
      const arch = ring(scene, 3.4, 0.32, x, 3.8, z,
        mat(new THREE.Color(colour).getHex(), { emissive: new THREE.Color(colour), emissiveIntensity: 1.5 }));
      arch.lookAt(0, 3.8, 0);
      const disc = new THREE.Mesh(track(new THREE.CircleGeometry(3.05, 36)),
        track(new THREE.MeshStandardMaterial({ map: track(wrapTexture(colour, '#ffffff', '◎')), transparent: true, opacity: 0.34, side: THREE.DoubleSide, emissive: new THREE.Color(colour), emissiveIntensity: 0.8 })));
      disc.position.set(x, 3.8, z); disc.lookAt(0, 3.8, 0); scene.add(disc);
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
      track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#33291e', '#f59e0b', 'Ω')), roughness: 0.8 }))); // backpack behind
    const legL = cyl(character, 0.14, 0.17, 0.85, -0.2, 0.45, 0, suit, 10);
    const legR = cyl(character, 0.14, 0.17, 0.85, 0.2, 0.45, 0, suit, 10);
    const armL = cyl(character, 0.11, 0.13, 0.8, -0.52, 1.2, 0, suit, 10);
    const armR = cyl(character, 0.11, 0.13, 0.8, 0.52, 1.2, 0, suit, 10);
    scene.add(character);
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world

    const player = { x: 0, z: 86, yaw: Math.PI, speed: 0 };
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
      const speed = 15;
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
          process: withoutState(elapsed),
          x: Math.round(player.x), z: Math.round(player.z), lookYaw: look.yaw,
        });
      }
      droneSwarm.update(dt, { x: player.x, y: 0, z: player.z, yaw: player.yaw });
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    try {
      window.__withoutRenewal = {
        ready: true,
        portals: portalMeshes.map((p) => ({ label: p.label, route: p.route })),
        zones: WITHOUT_ZONES.map((z) => z.name),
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

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-label="Without Renewal 3D world" />;
}
