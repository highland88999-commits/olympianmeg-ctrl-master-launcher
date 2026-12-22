'use client';

// components/renewal/RenewalScene.jsx — the Renewal 3D system scene.
// One engine, nine worlds: each of the eight Renewal Plan parts as
// its own walkable world/component, plus the combined world where
// all eight districts live together around Atlantis with the
// shipping routes drawn between them. Portals connect neighbours,
// Atlantis, the combined world and the Omega Tower elevator.
// Factory law: Aura Genesis + purifiers are factory-built; Mordor
// smelting is remote — no employees on site (drones, no people).

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import {
  RENEWAL_WORLDS, RENEWAL_FLOWS, worldBySlug, portalsFor, combinedPortals,
  districtPosition, processState,
} from '@/lib/renewal/worlds';
import { RENEWAL_PLAN_NODES } from '@/lib/renewal-plan';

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
  x.fillStyle = 'rgba(2,10,16,0.78)';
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

export default function RenewalScene({ slug = null, inputRef, lookRef, viewRef, onPortal, onHud }) {
  const mountRef = useRef(null);
  const portalRef = useRef(onPortal);
  portalRef.current = onPortal;
  const hudRef = useRef(onHud);
  hudRef.current = onHud;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const combined = !slug;
    const focus = combined ? null : worldBySlug(slug);
    if (!combined && !focus) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      mount.textContent = 'RENEWAL FEED LOST — WebGL unavailable on this device.';
      return undefined;
    }
    const guard = guardCanvasContext(renderer.domElement, { label: combined ? 'RENEWAL' : focus.short.toUpperCase() });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(combined ? 0x050a12 : focus.sky);
    scene.fog = new THREE.Fog(combined ? 0x050a12 : focus.fog, 90, combined ? 620 : 340);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1400);
    scene.add(new THREE.HemisphereLight(0xdff4ff, 0x1a2430, 1.15));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(80, 140, 60);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));

    const animators = [];
    const colliders = []; // {x,z,r} solid structures, slide-along
    const portalMeshes = [];
    const tapMeshes = []; // video carousel panels (tap-only, never walk-through)
    const carouselVideos = [];
    const disposables = [];
    const track = (o) => { disposables.push(o); return o; };

    // WRAP LAW: every material carries a MirroredRepeatWrapping
    // texture — zero bare flat materials anywhere in the system.
    const matTexCache = new Map();
    const mat = (color, opts = {}) => {
      const css = `#${new THREE.Color(color).getHexString()}`;
      if (!matTexCache.has(css)) matTexCache.set(css, track(wrapTexture(css, '#ffffff', 'Ω')));
      const { color: _drop, ...rest } = opts;
      return track(new THREE.MeshStandardMaterial({ map: matTexCache.get(css), roughness: 0.72, metalness: 0.18, ...rest }));
    };
    const wrapped = (world, glyph) => track(new THREE.MeshStandardMaterial({
      map: track(wrapTexture('#16222e', world.accent, glyph)), roughness: 0.6, metalness: 0.25,
    }));
    const box = (parent, w, h, d, x, y, z, material, ry = 0) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), material);
      m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
    };
    const cyl = (parent, r0, r1, h, x, y, z, material, seg = 20) => {
      const m = new THREE.Mesh(track(new THREE.CylinderGeometry(r0, r1, h, seg)), material);
      m.position.set(x, y, z); parent.add(m); return m;
    };
    const ball = (parent, r, x, y, z, material) => {
      const m = new THREE.Mesh(track(new THREE.SphereGeometry(r, 20, 14)), material);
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

    // ---- ground + paths (texture-wrapped, mirrored) ----
    const groundWorld = focus || RENEWAL_WORLDS[6];
    const ground = new THREE.Mesh(
      track(new THREE.CircleGeometry(combined ? 430 : 240, 64)),
      track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#0d1a24', groundWorld.accent, 'Ω')), roughness: 0.9 })),
    );
    ground.material.map.repeat.set(26, 26);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    if (combined) {
      const sea = new THREE.Mesh(track(new THREE.RingGeometry(235, 430, 64)), mat(0x07304a, { roughness: 0.25, metalness: 0.4 }));
      sea.rotation.x = -Math.PI / 2; sea.position.y = 0.04; scene.add(sea);
    }

    // ---- district builders: one component per part ----
    function factoryLine(g, world, label) {
      const wall = wrapped(world, '⚙');
      box(g, 34, 9, 16, 0, 4.5, -14, wall);
      box(g, 36, 1.2, 18, 0, 9.6, -14, mat(0x22384a));
      colliders.push({ x: g.position.x, z: g.position.z - 14, r: 17 });
      sign(g, label, world.accent, 0, 13, -14, 0.9);
      const belt = box(g, 30, 0.5, 3, 0, 1.1, -2, mat(0x111820));
      const crates = [];
      for (let i = 0; i < 7; i++) crates.push(box(g, 2.2, 2.2, 2.2, -14 + i * 4.6, 2.5, -2, wrapped(world, String(world.index))));
      animators.push((t) => {
        crates.forEach((c, i) => { c.position.x = -15 + ((t * 2.4 + i * 4.6) % 30); });
        belt.material.emissive = new THREE.Color(world.accent);
        belt.material.emissiveIntensity = 0.08 + 0.05 * Math.sin(t * 3);
      });
      // shipping dock + route posts
      box(g, 16, 0.6, 7, 10, 0.3, 7, mat(0x2a3d4f));
      sign(g, 'SHIPPING →', world.accent, 10, 4.4, 7, 0.62);
    }

    function buildDistrict(world) {
      const g = new THREE.Group();
      const accent = mat(new THREE.Color(world.accent).getHex(), { emissive: new THREE.Color(world.accent), emissiveIntensity: 0.35 });
      const body = wrapped(world, String(world.index));
      const dark = mat(0x1b2a38);
      // district plinth + name
      const plinth = cyl(g, 30, 32, 1, 0, 0.5, 0, mat(world.ground), 40);
      plinth.material.map = track(wrapTexture('#101d28', world.accent, String(world.index)));
      sign(g, `${world.index} · ${world.short.toUpperCase()}`, world.accent, 0, 24, -20, 1.05);

      if (world.index === 1) {
        factoryLine(g, world, 'PURIFIER FACTORY');
        for (let i = 0; i < 5; i++) {
          const x = -20 + i * 10;
          cyl(g, 1.6, 2.4, 15, x, 8.5, 14, body, 14);
          const fan = ring(g, 2.1, 0.22, x, 16.4, 14, accent);
          fan.rotation.x = Math.PI / 2;
          animators.push((t) => { fan.rotation.z = t * 2.4 + i; });
          colliders.push({ x: g.position.x + x, z: g.position.z + 14, r: 2.6 });
        }
        sign(g, 'CLEAN AIR OUT ↑', world.accent, 0, 20, 14, 0.7);
      } else if (world.index === 2) {
        const globe = ball(g, 10, 0, 13, -6, mat(0x0e2c47, { roughness: 0.3, metalness: 0.35 }));
        const wire = new THREE.Mesh(track(new THREE.SphereGeometry(10.25, 24, 16)),
          track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#0e2c47', world.accent, '2')), wireframe: true, transparent: true, opacity: 0.55, emissive: new THREE.Color(world.accent), emissiveIntensity: 0.35 })));
        wire.position.copy(globe.position); g.add(wire);
        cyl(g, 2, 3.4, 4, 0, 2, -6, dark);
        const nodes = [];
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2;
          nodes.push(ball(g, 0.55, Math.cos(a) * 10.4, 13 + Math.sin(i * 2.7) * 6.5, -6 + Math.sin(a) * 10.4, accent));
        }
        animators.push((t) => {
          globe.rotation.y = t * 0.08; wire.rotation.y = -t * 0.05;
          nodes.forEach((n, i) => { n.scale.setScalar(1 + 0.35 * Math.sin(t * 3 + i)); });
        });
        box(g, 26, 7, 10, 0, 3.5, 13, body);
        sign(g, 'REGISTRY · SERVICE DUE', world.accent, 0, 10, 13, 0.78);
        colliders.push({ x: g.position.x, z: g.position.z - 6, r: 8 });
      } else if (world.index === 3) {
        factoryLine(g, world, 'AETHERIS FACTORY');
        box(g, 10, 26, 10, -20, 13, 10, body);
        sign(g, 'LEDGER', world.accent, -20, 29, 10, 0.72);
        for (let i = 0; i < 4; i++) {
          const truck = new THREE.Group();
          box(truck, 6, 2.6, 2.6, 0, 1.8, 0, wrapped(world, '$'));
          box(truck, 2, 2.1, 2.4, 4, 1.55, 0, dark);
          truck.position.set(8, 0, 12 + i * 4.4);
          g.add(truck);
          animators.push((t) => { truck.position.x = 8 + Math.sin(t * 0.35 + i * 1.7) * 9; });
        }
        sign(g, 'SHIPPING YARD', world.accent, 10, 7, 18, 0.7);
        colliders.push({ x: g.position.x - 20, z: g.position.z + 10, r: 7 });
      } else if (world.index === 4) {
        factoryLine(g, world, 'AURA GENESIS FACTORY');
        const trackRing = ring(g, 17, 0.35, 0, 0.25, 12, accent);
        trackRing.rotation.x = Math.PI / 2;
        const car = new THREE.Group();
        const shell = ball(car, 2.5, 0, 1.15, 0, mat(0xd8d2ff, { roughness: 0.22, metalness: 0.55 }));
        shell.scale.set(1.75, 0.5, 0.85);
        box(car, 3.6, 0.28, 2.2, -0.2, 1.95, 0, mat(0x1d2a6e, { roughness: 0.15, metalness: 0.7 }));
        const turbineL = cyl(car, 0.62, 0.62, 0.5, 1.4, 0.95, 1.35, accent, 14);
        const turbineR = cyl(car, 0.62, 0.62, 0.5, 1.4, 0.95, -1.35, accent, 14);
        turbineL.rotation.z = turbineR.rotation.z = Math.PI / 2;
        g.add(car);
        animators.push((t) => {
          const a = t * 0.42;
          car.position.set(Math.cos(a) * 17, 0.25 + Math.sin(t * 2.2) * 0.12, 12 + Math.sin(a) * 17);
          car.rotation.y = -a;
          turbineL.rotation.x = turbineR.rotation.x = t * 9;
        });
        sign(g, 'TEST LOOP · PROTOTYPE', world.accent, 0, 6.5, 12, 0.72);
      } else if (world.index === 5) {
        const water = cyl(g, 24, 24, 0.35, 8, 0.25, 10, mat(0x0a4a63, { roughness: 0.2, metalness: 0.35 }), 40);
        water.scale.z = 0.62;
        for (let i = 0; i < 3; i++) {
          const barge = new THREE.Group();
          box(barge, 11, 1.4, 4.4, 0, 0.9, 0, dark);
          box(barge, 7, 2.2, 3.6, -0.6, 2.6, 0, wrapped(world, '♻'));
          barge.position.set(2 + i * 7, 0.4, 6 + i * 5);
          g.add(barge);
          animators.push((t) => { barge.position.y = 0.4 + Math.sin(t * 1.4 + i * 2) * 0.22; barge.rotation.z = Math.sin(t + i) * 0.025; });
        }
        for (let i = 0; i < 4; i++) {
          box(g, 12, 2.2 + i * 1.5, 7, -17, 1.1 + i * 0.75, -12 + i * 7, wrapped(world, '♻'));
          const arm = box(g, 0.5, 9, 0.5, -10, 5.5, -12 + i * 7, accent);
          animators.push((t) => { arm.rotation.z = Math.sin(t * 0.8 + i) * 0.4; });
        }
        sign(g, 'SORT + RECOVER FIRST', world.accent, -13, 12, 0, 0.74);
        sign(g, 'BALES → MORDOR', world.accent, 12, 7.5, 17, 0.68);
      } else if (world.index === 6) {
        const caldera = cyl(g, 13, 17, 12, 0, 6, -8, wrapped(world, '6'), 28);
        const lava = cyl(g, 11.5, 11.5, 0.7, 0, 12.3, -8,
          mat(0xff5a00, { emissive: new THREE.Color(0xff4400), emissiveIntensity: 2.4 }), 28);
        animators.push((t) => { lava.material.emissiveIntensity = 2.1 + Math.sin(t * 2.6) * 0.55; caldera.rotation.y = Math.sin(t * 0.12) * 0.03; });
        colliders.push({ x: g.position.x, z: g.position.z - 8, r: 16 });
        sign(g, 'REMOTE SMELTING', world.accent, 0, 18.5, 4, 0.92);
        sign(g, 'NO EMPLOYEES ON SITE', '#ffb020', 0, 14.8, 8, 0.82);
        // remote drones only — no people on the smelting floor
        for (let i = 0; i < 6; i++) {
          const drone = new THREE.Group();
          ball(drone, 0.65, 0, 0, 0, dark);
          const eye = ball(drone, 0.24, 0.55, 0, 0, accent);
          eye.scale.x = 0.6;
          g.add(drone);
          animators.push((t) => {
            const a = t * (0.35 + i * 0.05) + i * 1.05;
            drone.position.set(Math.cos(a) * (19 + i * 1.6), 9 + Math.sin(t * 1.7 + i) * 2.2, -8 + Math.sin(a) * (19 + i * 1.6));
            drone.rotation.y = -a;
          });
        }
        for (let i = 0; i < 5; i++) box(g, 5, 2.6, 3.4, -16 + i * 8, 1.3, 15, wrapped(world, 'K'));
        sign(g, 'KARBONITE → ATLANTIS', world.accent, 0, 6.4, 15, 0.72);
        // ---- legacy Mordor landmarks, now walkable in 3D ----
        // The Maw deep-water port: gantry cranes west.
        for (let i = 0; i < 3; i++) {
          const cx = -26;
          const cz = -18 + i * 11;
          box(g, 0.7, 13, 0.7, cx - 3, 6.5, cz, dark);
          box(g, 0.7, 13, 0.7, cx + 3, 6.5, cz, dark);
          box(g, 11, 0.8, 0.8, cx, 13.2, cz, accent);
          const hook = box(g, 1.6, 1.2, 1.6, cx + 3.6, 9.5, cz, wrapped(world, 'K'));
          animators.push((t) => { hook.position.y = 9.5 + Math.sin(t * 0.9 + i * 2.1) * 1.8; });
        }
        sign(g, 'THE MAW · DEEP-WATER PORT', world.accent, -26, 16.4, -7, 0.7);
        // Intake silos north-west.
        for (let i = 0; i < 4; i++) {
          cyl(g, 2.3, 2.3, 10, -19 + i * 5.4, 5, -24, body, 16);
          const cap = ball(g, 2.3, -19 + i * 5.4, 10, -24, dark);
          cap.scale.y = 0.45;
        }
        sign(g, 'INTAKE SILOS', world.accent, -11, 13.4, -24, 0.66);
        // Eye of Artemis remote-operations spire east.
        cyl(g, 0.35, 2.6, 24, 25, 12, -14, dark, 12);
        const eyeBall = ball(g, 1.5, 25, 24.8, -14,
          mat(0x9fd4ff, { emissive: new THREE.Color(0x9fd4ff), emissiveIntensity: 1.6 }));
        animators.push((t) => { eyeBall.material.emissiveIntensity = 1.3 + Math.sin(t * 2.2) * 0.5; });
        sign(g, 'EYE OF ARTEMIS · REMOTE OPS', '#9fd4ff', 25, 28.4, -14, 0.68);
        colliders.push({ x: g.position.x + 25, z: g.position.z - 14, r: 3.4 });
        // Cooling drydocks south-east: water basins + megablocks.
        const basin = cyl(g, 11, 11, 0.5, 17, 0.35, 16,
          mat(0x0a4a63, { roughness: 0.2, metalness: 0.35 }), 32);
        basin.scale.z = 0.7;
        for (let i = 0; i < 4; i++) {
          box(g, 4.6, 2.2, 3.2, 11 + (i % 2) * 9, 1.4, 12.5 + Math.floor(i / 2) * 7, wrapped(world, 'K'));
        }
        sign(g, 'COOLING DRYDOCKS', world.accent, 17, 5.6, 16, 0.66);
        // ---- AIR PURIFIERS ON TOP: filtration canopy ----
        // Exhaust never leaves raw: stacks feed a canopy ring over
        // the caldera, purifier towers on top of it filter four
        // stages and push clean air out above the works.
        const canopyY = 25;
        const canopy = cyl(g, 21, 23, 1.1, 0, canopyY, -8,
          track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#12303a', '#5eead4', '≋')), roughness: 0.45, metalness: 0.3, transparent: true, opacity: 0.9 })), 40);
        const canopyRing = ring(g, 21.5, 0.45, 0, canopyY + 0.7, -8,
          mat(0x5eead4, { emissive: new THREE.Color(0x5eead4), emissiveIntensity: 1.1 }));
        canopyRing.rotation.x = Math.PI / 2;
        // support struts + exhaust ducts from caldera rim to canopy
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const duct = cyl(g, 0.85, 1.15, canopyY - 11, Math.cos(a) * 15.5, (canopyY + 11) / 2, -8 + Math.sin(a) * 15.5, dark, 12);
          duct.rotation.z = Math.cos(a) * 0.24;
          duct.rotation.x = -Math.sin(a) * 0.24;
        }
        // purifier towers standing ON TOP of the canopy
        const cleanMat = mat(0xbdf3ff, { transparent: true, opacity: 0.4, emissive: new THREE.Color(0x5eead4), emissiveIntensity: 0.9, roughness: 0.2 });
        const plumes = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          const px = Math.cos(a) * 16.5;
          const pz = -8 + Math.sin(a) * 16.5;
          cyl(g, 1.5, 2.2, 8.5, px, canopyY + 4.8, pz, wrapped(RENEWAL_WORLDS[0], '1'), 14);
          const fan = ring(g, 1.95, 0.2, px, canopyY + 9.4, pz,
            mat(0x5eead4, { emissive: new THREE.Color(0x5eead4), emissiveIntensity: 1.2 }));
          fan.rotation.x = Math.PI / 2;
          const plume = cyl(g, 1.1, 2.0, 7, px, canopyY + 13.4, pz, cleanMat, 14);
          plumes.push(plume);
          animators.push((t) => {
            fan.rotation.z = t * 2.6 + i;
            plume.scale.set(1 + Math.sin(t * 2 + i) * 0.16, 1 + Math.sin(t * 1.6 + i * 1.3) * 0.14, 1 + Math.cos(t * 2 + i) * 0.16);
          });
        }
        // centre purifier, tallest, over the caldera mouth
        cyl(g, 2.2, 3.2, 12, 0, canopyY + 6.6, -8, wrapped(RENEWAL_WORLDS[0], '1'), 18);
        const centreFan = ring(g, 2.8, 0.26, 0, canopyY + 13.1, -8,
          mat(0x5eead4, { emissive: new THREE.Color(0x5eead4), emissiveIntensity: 1.3 }));
        centreFan.rotation.x = Math.PI / 2;
        animators.push((t) => { centreFan.rotation.z = t * 3.1; canopyRing.material.emissiveIntensity = 0.95 + Math.sin(t * 2.4) * 0.3; });
        sign(g, 'AIR PURIFIERS ON TOP', '#5eead4', 0, canopyY + 17.5, -8, 0.95);
        sign(g, 'FILTRATION CANOPY · CLEAN AIR OUT ↑', '#5eead4', 0, canopyY + 14.6, 12, 0.78);
        sign(g, 'EXHAUST CAPTURED · NEVER RAW', '#ffb020', 0, 20.5, 10, 0.72);
      } else if (world.index === 7) {
        const island = cyl(g, 25, 13, 7, 0, 2.5, 0, wrapped(world, 'Ω'), 40);
        island.position.y = 2.5;
        const dome = new THREE.Mesh(track(new THREE.SphereGeometry(24, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2)),
          track(new THREE.MeshPhysicalMaterial({ map: track(wrapTexture('#7fdcff', '#ffffff', 'Ω')), transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide })));
        dome.position.y = 5.6; g.add(dome);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          box(g, 3.4, 4 + (i % 4) * 1.6, 3.4, Math.cos(a) * 15, 8 + (i % 4) * 0.8, Math.sin(a) * 15, body, -a);
          const pod = ball(g, 1.15, Math.cos(a) * 22.5, 7.2, Math.sin(a) * 22.5, accent);
          pod.scale.y = 1.25;
        }
        cyl(g, 1.1, 2.2, 17, 0, 14, 0, accent, 14);
        sign(g, 'AEGIS SEALED · DRY INSIDE', world.accent, 0, 27, 0, 0.78);
        animators.push((t) => { dome.material.opacity = 0.18 + 0.06 * Math.sin(t * 1.6); });
        colliders.push({ x: g.position.x, z: g.position.z, r: 12 });
      } else {
        for (let i = 0; i < 22; i++) {
          const a = i * 2.39996;
          const r = 10 + (i % 6) * 4.2;
          const rock = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.1 + (i % 4) * 0.55, 0)), wrapped(world, '8'));
          rock.position.set(Math.cos(a) * r, 7 + (i % 5) * 2.6, Math.sin(a) * r - 4);
          g.add(rock);
          animators.push((t) => { rock.rotation.x = t * 0.24 + i; rock.rotation.y = t * 0.31 + i * 2; rock.position.y += Math.sin(t + i) * 0.0035; });
        }
        const craft = new THREE.Group();
        cyl(craft, 1.1, 1.7, 7, 0, 0, 0, body, 16).rotation.z = Math.PI / 2;
        const drill = cyl(craft, 0.12, 0.9, 3.4, 5.2, 0, 0, accent, 12);
        drill.rotation.z = Math.PI / 2;
        g.add(craft);
        animators.push((t) => {
          const a = t * 0.3;
          craft.position.set(Math.cos(a) * 19, 13 + Math.sin(t * 1.3) * 1.6, -4 + Math.sin(a) * 19);
          craft.rotation.y = -a;
          drill.rotation.x = t * 7;
        });
        box(g, 18, 5, 9, 0, 2.5, 16, body);
        sign(g, 'RETURN FREIGHT → ATLANTIS', world.accent, 0, 8.6, 16, 0.7);
        sign(g, 'REMOTE MINING', world.accent, 0, 21, -4, 0.74);
      }
      return g;
    }

    const districtCentres = new Map();
    if (combined) {
      for (const world of RENEWAL_WORLDS) {
        const pos = districtPosition(world.index);
        districtCentres.set(world.index, pos);
        const before = colliders.length;
        const district = buildDistrict(world);
        district.position.set(pos.x, 0, pos.z);
        district.scale.setScalar(world.index === 7 ? 0.82 : 0.62);
        scene.add(district);
        // colliders were recorded unscaled around origin: fix to district
        for (let i = before; i < colliders.length; i++) {
          colliders[i].x = pos.x + colliders[i].x * district.scale.x;
          colliders[i].z = pos.z + colliders[i].z * district.scale.x;
          colliders[i].r *= district.scale.x;
        }
        // walkable causeway to Atlantis centre
        if (world.index !== 7) {
          const len = Math.hypot(pos.x, pos.z);
          const path = box(scene, 5, 0.18, len, pos.x / 2, 0.12, pos.z / 2,
            track(new THREE.MeshStandardMaterial({ map: track(wrapTexture('#14232f', world.accent, '→')), roughness: 0.85 })));
          path.rotation.y = Math.atan2(pos.x, pos.z);
        }
      }
      // shipping routes: arcs + moving freight between districts
      for (const flow of RENEWAL_FLOWS) {
        const a = districtCentres.get(flow.from);
        const b = districtCentres.get(flow.to);
        const from = RENEWAL_WORLDS[flow.from - 1];
        const mid = new THREE.Vector3((a.x + b.x) / 2, 34, (a.z + b.z) / 2);
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(a.x, 12, a.z), mid, new THREE.Vector3(b.x, 12, b.z));
        const routeTube = new THREE.Mesh(
          track(new THREE.TubeGeometry(curve, 42, 0.22, 6, false)),
          mat(new THREE.Color(from.accent).getHex(), { transparent: true, opacity: 0.6, emissive: new THREE.Color(from.accent), emissiveIntensity: 0.7 }));
        scene.add(routeTube);
        const freight = ball(scene, 1.05, a.x, 12, a.z,
          mat(new THREE.Color(from.accent).getHex(), { emissive: new THREE.Color(from.accent), emissiveIntensity: 1.4 }));
        const offset = (flow.from * 7 + flow.to * 3) % 10 / 10;
        animators.push((t) => {
          const p = curve.getPoint((t * 0.055 + offset) % 1);
          freight.position.copy(p);
        });
      }
      // ---- video carousel: spiral rings of video panels around
      // Atlantis (portal/video tunnel mechanics). One panel per part
      // playing its Renewal node demo video; tap a panel to enter
      // that part. Phone-safe: muted/loop/playsInline, only the two
      // panels nearest the player actually play, the rest hold a
      // frame; wrap poster shows until the video can play.
      const carousel = new THREE.Group();
      scene.add(carousel);
      const helixPoints = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        helixPoints.push(new THREE.Vector3(Math.cos(a) * 40, 15 + (i / 96) * 18, Math.sin(a) * 40));
      }
      const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
      const rail = new THREE.Mesh(track(new THREE.TubeGeometry(helixCurve, 96, 0.16, 6, false)),
        mat(0x5eead4, { emissive: new THREE.Color(0x5eead4), emissiveIntensity: 0.8 }));
      carousel.add(rail);
      const rail2 = rail.clone();
      rail2.rotation.y = Math.PI;
      carousel.add(rail2);
      const panels = RENEWAL_WORLDS.map((world, i) => {
        const node = RENEWAL_PLAN_NODES.find((n) => n.index === world.index);
        const angle = (i / RENEWAL_WORLDS.length) * Math.PI * 2;
        const y = 16.5 + i * 2.1; // spiral ascent, one turn over eight panels
        const x = Math.cos(angle) * 40;
        const z = Math.sin(angle) * 40;
        const frame = box(carousel, 11.4, 6.9, 0.35, x, y, z, wrapped(world, String(world.index)));
        frame.lookAt(x * 2, y, z * 2);
        const panelMat = track(new THREE.MeshStandardMaterial({
          map: track(wrapTexture('#0d1a24', world.accent, String(world.index))),
          roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide,
          emissive: new THREE.Color(world.accent), emissiveIntensity: 0.25,
        }));
        const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(10.6, 6.1)), panelMat);
        panel.position.set(x * 1.012, y, z * 1.012);
        panel.lookAt(x * 2, y, z * 2);
        carousel.add(panel);
        sign(carousel, `${world.index} · ${world.short.toUpperCase()}`, world.accent, x, y - 4.6, z, 0.55);
        tapMeshes.push({ mesh: panel, label: `${world.index} · ${world.short}`, route: `/renewal/${world.slug}` });
        tapMeshes.push({ mesh: frame, label: `${world.index} · ${world.short}`, route: `/renewal/${world.slug}` });
        let video = null;
        if (node && node.video) {
          video = document.createElement('video');
          video.src = node.video;
          video.crossOrigin = 'anonymous';
          video.muted = true; video.loop = true; video.playsInline = true;
          video.preload = 'metadata';
          carouselVideos.push(video);
          video.addEventListener('canplay', () => {
            const vtex = new THREE.VideoTexture(video);
            vtex.wrapS = vtex.wrapT = THREE.MirroredRepeatWrapping;
            vtex.colorSpace = THREE.SRGBColorSpace;
            track(vtex);
            panelMat.map = vtex;
            panelMat.emissiveIntensity = 0.55;
            panelMat.needsUpdate = true;
          }, { once: true });
        }
        return { world, video, x, z };
      });
      let carouselClock = 0;
      animators.push((t, dt) => {
        carousel.rotation.y = t * 0.045; // slow spiral-ring turn
        carouselClock += dt;
        if (carouselClock < 0.6) return;
        carouselClock = 0;
        // phone-safe: only the two nearest panels play
        const sorted = [...panels].sort((a, b) =>
          Math.hypot(player.x - a.x, player.z - a.z) - Math.hypot(player.x - b.x, player.z - b.z));
        sorted.forEach((entry, rank) => {
          if (!entry.video) return;
          if (rank < 2) { if (entry.video.paused) entry.video.play().catch(() => {}); }
          else if (!entry.video.paused) entry.video.pause();
        });
      });
      sign(scene, 'RENEWAL — ALL EIGHT PARTS', '#5eead4', 0, 42, 0, 1.35);
      sign(scene, 'SHIPPING ROUTES LIVE · SIMULATION', '#fbbf24', 0, 36.5, 0, 0.8);
    } else {
      districtCentres.set(focus.index, { x: 0, z: 0 });
      scene.add(buildDistrict(focus));
      // process stations along a walkable line
      focus.process.forEach((step, i) => {
        const x = -28 + i * 14;
        cyl(scene, 2.6, 3.1, 0.7, x, 0.35, 34, wrapped(focus, String(i + 1)), 24);
        sign(scene, `${i + 1}. ${step.toUpperCase()}`, focus.accent, x, 5.2, 34, 0.58);
      });
      if (focus.factory) sign(scene, 'FACTORY-BUILT', focus.accent, -24, 9, -26, 0.72);
      if (focus.remote) sign(scene, 'REMOTE OPERATION ONLY', '#ffb020', 24, 9, -26, 0.72);
      focus.shipping.forEach((route, i) => sign(scene, route.toUpperCase(), focus.accent, 0, 8.5 - i * 3.4, 44, 0.56));
    }

    // ---- portals ----
    const portalList = combined ? combinedPortals() : portalsFor(focus);
    portalList.forEach((portal, i) => {
      const spread = portalList.length;
      const angle = combined
        ? (i / spread) * Math.PI * 2 + Math.PI / spread
        : Math.PI * (-0.75 + (i / Math.max(1, spread - 1)) * 1.5);
      const radius = combined ? 52 : 58;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius * (combined ? 1 : -1);
      const colour = portal.kind === 'elevator' ? '#fbbf24' : portal.kind === 'atlantis' ? '#00d4ff' : (focus ? focus.accent : '#5eead4');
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

    // ---- character: forward, backpack on the back ----
    const character = new THREE.Group();
    const suit = mat(0x24384c); // solid body — semi-transparent dropped (Merlin, Dec 22)
    const torso = cyl(character, 0.34, 0.42, 0.95, 0, 1.18, 0, suit, 14);
    torso.scale.z = 0.72;
    ball(character, 0.3, 0, 1.98, 0, mat(0xd9b48f));
    box(character, 0.58, 0.78, 0.3, 0, 1.24, -0.42, wrapped(focus || RENEWAL_WORLDS[6], 'Ω')); // backpack behind
    const legL = cyl(character, 0.14, 0.17, 0.85, -0.2, 0.45, 0, suit, 10);
    const legR = cyl(character, 0.14, 0.17, 0.85, 0.2, 0.45, 0, suit, 10);
    const armL = cyl(character, 0.11, 0.13, 0.8, -0.52, 1.2, 0, suit, 10);
    const armR = cyl(character, 0.11, 0.13, 0.8, 0.52, 1.2, 0, suit, 10);
    scene.add(character);

    const player = { x: 0, z: combined ? 78 : 58, yaw: Math.PI, speed: 0 };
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

    // tap a portal arch to travel (drag-look stays with the page)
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
      const hits = raycaster.intersectObjects(
        [...portalMeshes.flatMap((p) => [p.arch, p.disc]), ...tapMeshes.map((t) => t.mesh)], false);
      if (hits.length && portalRef.current) {
        const hit = portalMeshes.find((p) => p.arch === hits[0].object || p.disc === hits[0].object)
          || tapMeshes.find((t) => t.mesh === hits[0].object);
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
      // joystick true to view: forward = away from camera
      const moveX = input.x * cos - input.y * sin;
      const moveZ = -input.x * sin - input.y * cos;
      const mag = Math.hypot(moveX, moveZ);
      const speed = 15; // double-speed law over a 7.5 m/s base walk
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

      // walk-through portals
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
        const simWorld = focus || RENEWAL_WORLDS[Math.floor(elapsed / 24) % 8];
        hudRef.current({
          nearestPortal: nearest && nearest.d < 26 ? nearest.label : null,
          nearestDist: nearest ? Math.round(nearest.d) : null,
          process: processState(simWorld, elapsed),
          processWorld: simWorld.short,
          x: Math.round(player.x), z: Math.round(player.z),
        });
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    try {
      window.__renewal = {
        ready: true, combined, slug,
        portals: portalMeshes.map((p) => ({ label: p.label, route: p.route })),
        carousel: tapMeshes.filter((t, i) => i % 2 === 0).map((t) => ({ label: t.label, route: t.route })),
        get player() { return { ...player }; },
        teleport(x, z) { player.x = x; player.z = z; portalCooldown = 0; },
      };
    } catch { /* probe hook is best-effort */ }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      carouselVideos.forEach((v) => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch { /* already gone */ } });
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
  }, [slug]);

  return <div ref={mountRef} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-label="Renewal 3D world" />;
}
