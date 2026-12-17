'use client';
// Coney Island amusement park (Merlin, Dec 16 2026): every core
// ride in ONE walkable 3D park on the boardwalk — Luna Park gate,
// Cyclone-style wooden coaster, Wonder Wheel, carousel (bright
// boardwalk around it, NOT the old black void), water slide, hall
// of mirrors, bumper cars, drop tower, swing ride. Walk to a ride,
// RIDE orb mounts the camera, EXIT orb steps off. Entry is FREE
// while we build; the $2 gate comes later, only when worth it
// (lib/coney-island/park.js ENTRY, charging:false). Circle orbs
// only, INFO 7 s fade, fullscreen top-right, no overlaps, no
// barriers — fence and rails are scenery with open gates, and the
// boardwalk, beach and ocean beyond are walkable too.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import WalkJoystick from '@/components/world/WalkJoystick';
import { ENTRY, GATE, RIDES, SPAWN, nearestRide, rideById } from '@/lib/coney-island/park';
import { wrapById } from '@/lib/coney-island/wraps';
import { COASTER_LAPS_PER_RIDE, coasterLapState, coasterSpeedKmh } from '@/lib/coney-island/coaster';
import { WATER_SLIDES, FLUME, slideById, slidePathPoints, slideSeconds, slideSpeedKmh } from '@/lib/coney-island/water-slides';
import { CHARACTERS } from '@/lib/characters/roster';
import { supabase } from '@/lib/supabase';
import { LANDING_CHARACTER_KEY } from '@/lib/fintrac-explanation';

const ACCENT = '#e63946';

// Procedural canvas fallback for a registry wrap (catalogue-first:
// planned art in lib/coney-island/wraps.js replaces this when the
// graphics package returns and is verified against its map).
function wrapTexture(id, rx = 1, ry = 1) {
  const w = wrapById(id);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = w ? w.base : '#cccccc';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = w ? w.accent : '#888888';
  g.strokeStyle = w ? w.accent : '#888888';
  const pattern = w ? w.pattern : 'plain';
  if (pattern === 'planks') {
    for (let y = 0; y < 256; y += 32) { g.globalAlpha = 0.55; g.fillRect(0, y, 256, 3); }
    for (let i = 0; i < 40; i++) { g.globalAlpha = 0.18; g.fillRect(Math.random() * 256, Math.random() * 256, 30, 2); }
  } else if (pattern === 'stripes') {
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 256);
  } else if (pattern === 'dots') {
    for (let y = 16; y < 256; y += 42) for (let x = 16; x < 256; x += 42) {
      g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    }
  } else if (pattern === 'waves') {
    g.lineWidth = 5; g.globalAlpha = 0.7;
    for (let y = 12; y < 256; y += 28) {
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 22 + y) * 5);
      g.stroke();
    }
  } else if (pattern === 'lattice') {
    g.lineWidth = 7; g.globalAlpha = 0.65;
    for (let i = -256; i < 512; i += 42) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke();
      g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke();
    }
  } else if (pattern === 'panels') {
    g.lineWidth = 4; g.globalAlpha = 0.8;
    for (let i = 0; i <= 256; i += 64) {
      g.strokeRect(i, 0, 64, 256); g.strokeRect(0, i, 256, 64);
    }
    g.globalAlpha = 0.25; g.fillRect(8, 8, 48, 240);
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function signTexture(title, sub, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, 496, 144);
  g.fillStyle = fg; g.textAlign = 'center';
  g.font = '800 52px system-ui, sans-serif';
  g.fillText(title, 256, sub ? 72 : 98);
  if (sub) { g.font = '600 30px system-ui, sans-serif'; g.fillText(sub, 256, 122); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts });
function box(parent, w, h, d, material, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}
function cyl(parent, rTop, rBot, h, material, x, y, z, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
  m.position.set(x, y, z); parent.add(m); return m;
}
function sign(parent, title, sub, w, x, y, z, bg = '#fdf6e0', fg = '#1a3a5c', ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.3125),
    new THREE.MeshBasicMaterial({ map: signTexture(title, sub, bg, fg), side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}
// Circular badge from a character preview PNG (RGB-on-black,
// feathered circular clip — Quidditch/Christmas treatment) so the
// chosen hub character sits on the slide mat.
function makeCharacterTexture(img) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.save();
  g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.clip();
  g.drawImage(img, 0, 0, 256, 256);
  g.restore();
  g.strokeStyle = '#ffd94d'; g.lineWidth = 7;
  g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// Seated slider: torso leaned back, legs stretched forward on the
// mat, arms braced at the sides — a body sitting IN the flume,
// never a standing capsule. Badge sprite = chosen character.
function makeSeatedSlider(shirt, badgeTex) {
  const group = new THREE.Group();
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 1.7), mat('#ffd94d', { roughness: 0.5 }));
  matMesh.position.y = 0.06; group.add(matMesh);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.5, 4, 10), mat(shirt, { roughness: 0.6 }));
  torso.position.set(0, 0.62, -0.32); torso.rotation.x = -0.38; group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat('#e8b48c', { roughness: 0.65 }));
  head.position.set(0, 1.18, -0.52); group.add(head);
  for (const sx of [-0.17, 0.17]) { // legs stretched forward
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.85, 4, 8), mat('#1a3a5c'));
    leg.rotation.x = Math.PI / 2 - 0.12; leg.position.set(sx, 0.24, 0.28); group.add(leg);
  }
  for (const sx of [-0.42, 0.42]) { // arms braced on the flume walls
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.55, 4, 8), mat(shirt));
    arm.rotation.z = sx > 0 ? 0.85 : -0.85; arm.rotation.x = 0.35;
    arm.position.set(sx, 0.55, -0.2); group.add(arm);
  }
  if (badgeTex) {
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex, transparent: true }));
    badge.scale.set(0.85, 0.85, 1); badge.position.set(0, 1.75, -0.52); group.add(badge);
    group.userData.badge = badge;
  }
  return group;
}
function rideSign(parent, ride) {
  // Entrance board on the south (midway) side of each ride.
  const z = ride.z + ride.radius * 0.82;
  cyl(parent, 0.09, 0.09, 3, mat('#1a3a5c'), ride.x - 2.2, 1.5, z, 8);
  cyl(parent, 0.09, 0.09, 3, mat('#1a3a5c'), ride.x + 2.2, 1.5, z, 8);
  sign(parent, ride.name.toUpperCase(), 'walk up + RIDE', 5.6, ride.x, 3.4, z);
}
function makeHorse(color) {
  const group = new THREE.Group();
  const bodyMat = mat(color, { roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.9, 4, 10), bodyMat);
  body.rotation.z = Math.PI / 2; body.position.y = 1.15; group.add(body);
  const neck = cyl(group, 0.16, 0.27, 0.72, bodyMat, 0.66, 1.55, 0, 8);
  neck.rotation.z = -0.5;
  box(group, 0.52, 0.3, 0.26, bodyMat, 0.98, 1.9, 0);
  box(group, 0.52, 0.16, 0.1, mat('#2a1a12'), 0.72, 1.82, 0).rotation.z = -0.5; // mane
  box(group, 0.52, 0.13, 0.52, mat('#c0392b'), 0, 1.5, 0); // saddle
  const legMat = mat('#3a2a1a');
  for (const [lx, lz] of [[-0.36, 0.18], [-0.36, -0.18], [0.36, 0.18], [0.36, -0.18]])
    cyl(group, 0.08, 0.06, 0.95, legMat, lx, 0.48, lz, 6);
  return group;
}

export default function ConeyIslandPage() {
  const mountRef = useRef(null);
  const inputRef = useRef({ x: 0, y: 0 });
  const rideRef = useRef(null); // ride id while mounted
  const hudRef = useRef({ nearId: null, coaster: null, slide: null });
  const slideRef = useRef('olympus-gold'); // chosen water slide
  const badgeTexRef = useRef(null);
  const [coasterHud, setCoasterHud] = useState(null);
  const [slideHud, setSlideHud] = useState(null);
  const [slideId, setSlideId] = useState('olympus-gold');
  const [characterPreview, setCharacterPreview] = useState(null);
  const pickSlide = (id) => { slideRef.current = id; setSlideId(id); };
  // Chosen hub character (Christmas/Quidditch chain): device mirror
  // first, then account prefs. Badge only — figure sits regardless.
  useEffect(() => {
    (async () => {
      try {
        const lsId = window.localStorage.getItem('olympus.profileCharacterId');
        const lsChar = CHARACTERS.find((c) => c.id === lsId);
        if (lsChar) { setCharacterPreview(lsChar.preview); return; }
      } catch { /* fall through */ }
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session && session.access_token;
        if (!token) return;
        const res = await fetch('/api/ui-state', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
        if (!res.ok) return;
        const body = await res.json().catch(() => null);
        const prefs = (body && body.preferences) || {};
        const character = CHARACTERS.find((c) => c.id === prefs[LANDING_CHARACTER_KEY]) || null;
        if (character) setCharacterPreview(character.preview);
      } catch { /* badge stays hidden */ }
    })();
  }, []);
  useEffect(() => {
    if (!characterPreview) return;
    const img = new Image();
    img.onload = () => { badgeTexRef.current = makeCharacterTexture(img); };
    img.src = characterPreview;
  }, [characterPreview]);
  const [infoOpen, setInfoOpen] = useState(true);
  const [nearId, setNearId] = useState(null);
  const [ridingId, setRidingId] = useState(null);
  const fadeRef = useRef(null);
  const armFade = useCallback(() => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => setInfoOpen(false), 7000);
  }, []);
  useEffect(() => { document.title = 'Coney Island — Olympus'; armFade(); }, [armFade]);
  useEffect(() => {
    const id = setInterval(() => {
      const n = hudRef.current.nearId;
      setNearId((prev) => (prev === n ? prev : n));
      const c = hudRef.current.coaster;
      setCoasterHud((prev) => (JSON.stringify(prev) === JSON.stringify(c) ? prev : c));
      const s = hudRef.current.slide;
      setSlideHud((prev) => (JSON.stringify(prev) === JSON.stringify(s) ? prev : s));
      if (c && c.finished && rideRef.current === 'cyclone') {
        rideRef.current = null; setRidingId(null); // 3 laps done: brakes, step off
      }
    }, 250);
    return () => clearInterval(id);
  }, []);
  const mountRide = () => {
    if (!nearId) return;
    if (nearId === 'cyclone' && hudRef.current.resetCoaster) hudRef.current.resetCoaster();
    rideRef.current = nearId; setRidingId(nearId); setInfoOpen(false);
  };
  const dismount = () => { rideRef.current = null; setRidingId(null); };
  const nearRide = nearId ? rideById(nearId) : null;
  const ridingRide = ridingId ? rideById(ridingId) : null;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#87c9ee'); // bright day, never a void
    scene.fog = new THREE.Fog('#bfe0f2', 180, 520);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.1, 900);
    scene.add(new THREE.HemisphereLight(0xcfe8ff, 0xe8d29a, 0.95));
    const sun = new THREE.DirectionalLight(0xfff2d8, 1.6);
    sun.position.set(80, 120, 60); scene.add(sun);

    const world = new THREE.Group(); scene.add(world);
    const anims = {}; // ride id -> { update(t,dt), cam(t) -> {pos, look} }
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // ---- Ground: midway, boardwalk, beach, ocean -----------------
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(560, 420),
      new THREE.MeshStandardMaterial({ map: wrapTexture('midway-ground', 60, 45), roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -40); world.add(ground);
    const boardwalk = new THREE.Mesh(new THREE.PlaneGeometry(300, 22),
      new THREE.MeshStandardMaterial({ map: wrapTexture('boardwalk-planks', 40, 3), roughness: 0.9 }));
    boardwalk.rotation.x = -Math.PI / 2; boardwalk.position.set(0, 0.04, 65); world.add(boardwalk);
    const beach = new THREE.Mesh(new THREE.PlaneGeometry(420, 34),
      new THREE.MeshStandardMaterial({ map: wrapTexture('beach-sand', 40, 4), roughness: 1 }));
    beach.rotation.x = -Math.PI / 2; beach.position.set(0, 0.02, 92); world.add(beach);
    const oceanTex = wrapTexture('ocean', 30, 18);
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(700, 320),
      new THREE.MeshStandardMaterial({ map: oceanTex, roughness: 0.35 }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.set(0, -0.15, 268); world.add(ocean);
    // Distant skyline hint west (Brooklyn) so the horizon is dressed.
    for (let i = 0; i < 14; i++)
      box(world, 16, 18 + (i % 5) * 9, 14, mat(i % 2 ? '#9db4c4' : '#b8c8d4'),
        -190 - (i % 3) * 26, 9 + (i % 5) * 4.5, -60 + i * 16);

    // ---- Luna Park gate arch + entry sign + NYC portal ring ------
    const gate = new THREE.Group(); gate.position.set(GATE.x, 0, GATE.z); world.add(gate);
    const gateMat = new THREE.MeshStandardMaterial({ map: wrapTexture('gate-arch', 2, 2), roughness: 0.7 });
    for (const sx of [-9, 9]) {
      box(gate, 4.5, 15, 4.5, gateMat, sx, 7.5, 0);
      const dome = new THREE.Mesh(new THREE.ConeGeometry(3.6, 4.5, 10), mat('#c0392b'));
      dome.position.set(sx, 17.2, 0); gate.add(dome);
      const moon = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.32, 8, 20, Math.PI * 1.45),
        mat('#ffd94d', { emissive: '#8a6a00' }));
      moon.position.set(sx, 20.6, 0); moon.rotation.z = 0.8; gate.add(moon);
    }
    box(gate, 22.5, 3.2, 3.4, gateMat, 0, 14.2, 0);
    sign(gate, 'LUNA PARK', 'CONEY ISLAND', 15, 0, 14.2, 1.78, '#c0392b', '#ffd94d');
    sign(gate, 'CONEY ISLAND', ENTRY.sign, 12, 0, 10.6, 1.78);
    // Portal ring back to the NYC mirror, beside the gate.
    const portal = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.28, 10, 36),
      mat('#35c4e8', { emissive: '#0a6a8a' }));
    portal.position.set(15.5, 3.4, GATE.z); world.add(portal);
    sign(world, 'NEW YORK CITY', 'portal at the gate', 6.4, 15.5, 7.6, GATE.z, '#1a3a5c', '#bfeaf5');

    // ---- Park fence (scenery, open gates — no barriers) ----------
    const fenceMat = new THREE.MeshStandardMaterial({
      map: wrapTexture('park-fence', 24, 1), transparent: true, opacity: 0.92,
      side: THREE.DoubleSide, roughness: 0.6 });
    const fenceRun = (x, z, len, ry) => {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.2), fenceMat);
      f.position.set(x, 1.1, z); f.rotation.y = ry; world.add(f);
    };
    fenceRun(-52, GATE.z, 78, 0); fenceRun(56, GATE.z, 70, 0); // gap at gate + portal
    fenceRun(-95, -8, 120, Math.PI / 2); fenceRun(95, -8, 120, Math.PI / 2);
    fenceRun(0, -68, 190, 0);

    // ---- Food stands + string lights along the boardwalk ---------
    const standMat = new THREE.MeshStandardMaterial({ map: wrapTexture('food-stands', 1, 1), roughness: 0.8 });
    const standNames = ['HOT DOGS', 'LEMONADE', 'COTTON CANDY', 'POPCORN', 'ICE CREAM', 'PRETZELS'];
    standNames.forEach((name, i) => {
      const x = -62 + i * 25;
      if (Math.abs(x) < 14) return;
      const s = new THREE.Group(); s.position.set(x, 0, 58); world.add(s);
      box(s, 7, 3.6, 4, standMat, 0, 1.8, 0);
      const awning = box(s, 7.8, 0.25, 3, mat(i % 2 ? '#c0392b' : '#2e7fb8'), 0, 4.1, 2.2);
      awning.rotation.x = 0.35;
      sign(s, name, '', 6.4, 0, 3.1, 2.06);
    });
    const bulbGeo = new THREE.SphereGeometry(0.16, 8, 6);
    const bulbMats = [0xffd94d, 0xff6b81, 0x35c4e8, 0x7bed9f].map(
      (c) => new THREE.MeshBasicMaterial({ color: c }));
    const stringLights = (x1, z1, x2, z2, h = 6.5) => {
      cyl(world, 0.09, 0.09, h, mat('#1a3a5c'), x1, h / 2, z1, 6);
      cyl(world, 0.09, 0.09, h, mat('#1a3a5c'), x2, h / 2, z2, 6);
      for (let i = 1; i < 14; i++) {
        const t = i / 14;
        const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
        bulb.position.set(x1 + (x2 - x1) * t, h - Math.sin(t * Math.PI) * 1.1, z1 + (z2 - z1) * t);
        world.add(bulb);
      }
    };
    stringLights(-70, 44, -35, 44); stringLights(-35, 44, 0, 44);
    stringLights(0, 44, 35, 44); stringLights(35, 44, 70, 44);
    stringLights(-20, 2, 14, 2); stringLights(-48, -14, -14, -14);

    // ---- Carousel (bright boardwalk world around it) --------------
    {
      const ride = rideById('carousel');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      const spin = new THREE.Group(); g.add(spin);
      cyl(spin, 8.6, 9.1, 0.55, mat('#8a5a34'), 0, 0.28, 0, 28);
      const drum = cyl(spin, 2.1, 2.1, 5.6,
        new THREE.MeshStandardMaterial({ map: wrapTexture('carousel-mirrors', 6, 1),
          roughness: 0.15, metalness: 0.65 }), 0, 3.4, 0, 18);
      drum.material.side = THREE.DoubleSide;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(10.4, 3.6, 24, 1, true),
        new THREE.MeshStandardMaterial({ map: wrapTexture('carousel-canopy', 12, 1),
          side: THREE.DoubleSide, roughness: 0.7 }));
      canopy.position.y = 8.6; spin.add(canopy);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8),
        mat('#ffd94d', { emissive: '#8a6a00', metalness: 0.7, roughness: 0.3 }));
      finial.position.y = 10.8; spin.add(finial);
      const horses = [];
      const horseColors = [0xfdf6e0, 0x8b4513, 0x3a3a4a, 0xd2a679, 0x9b59b6, 0x27ae60, 0xff69b4, 0x4682b4, 0xf39c12, 0xecf0f1];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        cyl(spin, 0.07, 0.07, 6.2, mat('#c9a227', { metalness: 0.8, roughness: 0.3 }),
          Math.cos(a) * 6.2, 3.6, Math.sin(a) * 6.2, 8);
        const horse = makeHorse(horseColors[i]);
        horse.position.set(Math.cos(a) * 6.2, 0.9, Math.sin(a) * 6.2);
        horse.rotation.y = -a;
        spin.add(horse);
        horses.push({ horse, phase: a });
        const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
        bulb.position.set(Math.cos(a) * 10.2, 6.95, Math.sin(a) * 10.2); spin.add(bulb);
      }
      let angle = 0;
      anims.carousel = {
        update(t, dt, riding) {
          angle += dt * (riding ? 0.85 : 0.32);
          spin.rotation.y = angle;
          for (const h of horses) h.horse.position.y = 0.9 + Math.sin(t * 3.2 + h.phase * 3) * 0.42;
        },
        cam() {
          const a = angle + 0.5;
          return {
            pos: V(ride.x + Math.cos(a) * 6.2, 3.1 + Math.sin(performance.now() * 0.0032) * 0.35,
              ride.z + Math.sin(a) * 6.2),
            look: V(ride.x + Math.cos(a) * 34, 2.2, ride.z + Math.sin(a) * 34),
          };
        },
      };
    }

    // ---- Cyclone-style wooden coaster ----------------------------
    {
      const ride = rideById('cyclone');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      const pts = [[-30, 3, 2], [-33, 13, -7], [-21, 25, -14], [-2, 7, -17], [16, 19, -13],
        [31, 6, -5], [30, 15, 7], [13, 5, 14], [-7, 14, 13], [-25, 5, 9]]
        .map((p) => V(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.55);
      const woodMat = new THREE.MeshStandardMaterial({ map: wrapTexture('cyclone-wood', 2, 2), roughness: 0.9 });
      // Lattice supports under the track.
      for (let i = 0; i < 56; i++) {
        const p = curve.getPoint(i / 56);
        if (p.y > 3.4) {
          box(g, 0.55, p.y, 0.55, woodMat, p.x - 1.1, p.y / 2, p.z);
          box(g, 0.55, p.y, 0.55, woodMat, p.x + 1.1, p.y / 2, p.z);
          box(g, 2.8, 0.4, 0.4, woodMat, p.x, p.y * 0.55, p.z);
        }
      }
      // Ties + twin rails offset from the centreline.
      const railMat = mat('#5d4226', { roughness: 0.5 });
      for (const side of [-0.75, 0.75]) {
        const railPts = [];
        for (let i = 0; i < 48; i++) {
          const t = i / 48;
          const p = curve.getPoint(t);
          const tan = curve.getTangent(t);
          const sideV = V(-tan.z, 0, tan.x).normalize().multiplyScalar(side);
          railPts.push(p.clone().add(sideV).add(V(0, 0.22, 0)));
        }
        const rail = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts, true), 140, 0.11, 6), railMat);
        g.add(rail);
      }
      for (let i = 0; i < 90; i++) {
        const t = i / 90;
        const p = curve.getPoint(t);
        const tan = curve.getTangent(t);
        const tie = box(g, 2.1, 0.16, 0.5, woodMat, p.x, p.y, p.z);
        tie.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2;
      }
      sign(g, 'CYCLONE', '', 9, -30, 7.5, 6, '#c0392b', '#ffd94d');
      const trainMat = new THREE.MeshStandardMaterial({ map: wrapTexture('cyclone-train', 1, 1), roughness: 0.5 });
      const cars = [];
      for (let i = 0; i < 4; i++) {
        const car = new THREE.Group();
        box(car, 1.9, 0.55, 2.6, trainMat, 0, 0.42, 0); // body tub
        box(car, 1.7, 0.28, 0.9, mat('#fdf6e0'), 0, 0.78, 0.72); // nose deck
        box(car, 1.6, 0.75, 0.28, mat('#1a3a5c'), 0, 1.0, -1.02); // seat back
        box(car, 1.5, 0.18, 0.7, mat('#274b73'), 0, 0.72, -0.55); // seat cushion
        const lapBar = cyl(car, 0.07, 0.07, 1.5, mat('#c9a227', { metalness: 0.8, roughness: 0.3 }), 0, 1.02, 0.05, 8);
        lapBar.rotation.z = Math.PI / 2; // lap bar across the seat
        for (const wx of [-0.72, 0.72]) for (const wz of [-0.85, 0.85]) {
          const wheel = cyl(car, 0.3, 0.3, 0.16, mat('#22262e', { metalness: 0.6 }), wx, 0.08, wz, 12);
          wheel.rotation.z = Math.PI / 2;
        }
        g.add(car); cars.push(car);
      }
      // Station platform + brake run beside the low straight.
      box(g, 16, 0.7, 4.5, mat('#8a6a48'), -26, 1.6, 8.5);
      box(g, 16, 0.25, 5.2, mat('#c0392b'), -26, 5.4, 8.5);
      for (const px of [-33, -26, -19]) cyl(g, 0.22, 0.22, 5.4, mat('#1a3a5c'), px, 2.7, 10.4, 8);
      sign(g, 'CYCLONE STATION', '3 laps per ride', 10, -26, 4.2, 10.75, '#fdf6e0', '#c0392b');
      let trainT = 0.12;
      let lapsTravelled = 0;
      let lastTrainT = trainT;
      hudRef.current.resetCoaster = () => { lapsTravelled = 0; lastTrainT = trainT; hudRef.current.coaster = { lap: 1, speedKmh: 0, finished: false }; };
      const placeCar = (car, t) => {
        const p = curve.getPoint(((t % 1) + 1) % 1);
        const ahead = curve.getPoint((((t + 0.012) % 1) + 1) % 1);
        car.position.set(p.x, p.y + 0.25, p.z);
        car.lookAt(g.position.x + ahead.x, ahead.y + 0.25, g.position.z + ahead.z);
        return p;
      };
      anims.cyclone = {
        update(t, dt, riding) {
          const p = curve.getPoint(trainT);
          const speed = Math.max(0.016, 0.075 - p.y * 0.0021); // gravity: fast low, slow on climbs
          trainT = (trainT + speed * dt) % 1;
          if (riding) {
            let delta = trainT - lastTrainT;
            if (delta < 0) delta += 1;
            lapsTravelled += delta;
            const st = coasterLapState(lapsTravelled);
            hudRef.current.coaster = { lap: st.lap, speedKmh: coasterSpeedKmh(speed), finished: st.finished };
          }
          lastTrainT = trainT;
          cars.forEach((car, i) => placeCar(car, trainT - i * 0.014));
        },
        cam() {
          // Seat view: sit in the second car, front car + lap bar in
          // frame below, bright park all around — no cone, no block,
          // no dark void.
          const seat = curve.getPoint(((trainT - 0.014) % 1 + 1) % 1);
          const ahead = curve.getPoint((trainT + 0.04) % 1);
          return {
            pos: V(ride.x + seat.x, seat.y + 1.75, ride.z + seat.z),
            look: V(ride.x + ahead.x, ahead.y + 1.05, ride.z + ahead.z),
          };
        },
      };
    }

    // ---- Wonder Wheel --------------------------------------------
    {
      const ride = rideById('wonder-wheel');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      const R = 16; const CY = 19;
      const steel = new THREE.MeshStandardMaterial({ map: wrapTexture('wonder-wheel', 3, 1),
        roughness: 0.45, metalness: 0.35 });
      for (const sx of [-6, 6]) {
        const leg = cyl(g, 0.45, 0.6, 21, steel, sx * 0.55, 9.5, 0, 8);
        leg.rotation.z = sx > 0 ? 0.3 : -0.3;
      }
      const wheel = new THREE.Group(); wheel.position.y = CY; g.add(wheel);
      for (const zo of [-1.5, 1.5]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.32, 8, 44), steel);
        rim.position.z = zo; wheel.add(rim);
        const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.62, 0.2, 8, 36), steel);
        inner.position.z = zo; wheel.add(inner);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const spoke = cyl(wheel, 0.14, 0.14, R, steel, Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0, 6);
        spoke.rotation.z = a - Math.PI / 2;
      }
      cyl(wheel, 1.1, 1.1, 4.4, mat('#c0392b'), 0, 0, 0, 12).rotation.x = Math.PI / 2;
      const gondolaMat = new THREE.MeshStandardMaterial({ map: wrapTexture('gondolas', 1, 1), roughness: 0.55 });
      const gondolas = [];
      for (let i = 0; i < 12; i++) {
        const gondola = new THREE.Group();
        box(gondola, 2.6, 2.2, 2.6, gondolaMat, 0, -1.7, 0);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1, 4), mat('#c0392b'));
        roof.position.y = -0.15; roof.rotation.y = Math.PI / 4; gondola.add(roof);
        g.add(gondola);
        gondolas.push({ gondola, phase: (i / 12) * Math.PI * 2 });
      }
      let angle = 0;
      const gondolaPos = (phase, t) => {
        const a = angle + phase;
        return V(ride.x + Math.cos(a) * R, CY + Math.sin(a) * R - 1.7 + Math.sin(t * 1.4 + phase * 4) * 0.3, ride.z);
      };
      anims['wonder-wheel'] = {
        update(t, dt, riding) {
          angle += dt * (riding ? 0.16 : 0.09);
          wheel.rotation.z = angle;
          for (const gd of gondolas) {
            const a = angle + gd.phase;
            gd.gondola.position.set(Math.cos(a) * R, CY + Math.sin(a) * R, 0);
            gd.gondola.rotation.z = Math.sin(t * 1.4 + gd.phase * 4) * 0.09; // eccentric swing
          }
        },
        cam(t) {
          const p = gondolaPos(0, t);
          return { pos: V(p.x, p.y + 1.1, p.z), look: V(p.x * 0.4, 6, ride.z + 90) }; // out over boardwalk + ocean
        },
      };
    }

    // ---- Water-slide plaza: SIX world slides, open U-flumes -----
    // Merlin Dec 16 eve: more slides, different lengths, world-
    // inspired environments, actual water, U-shaped OPEN flume —
    // never a fully enclosed tube. One shared tower, six themed
    // flumes spiralling it, flowing water ribbon in every channel,
    // glow rails (god-planet treatment), spray + splash pools,
    // seated character on the mat, camera behind/above seeing the
    // flume and the environment. Picker orbs choose the slide.
    {
      const ride = rideById('water-slide');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      sign(g, 'WATER SLIDES', '6 slides · pick one + RIDE', 9, 0, 6.4, 16.5, '#0e3a5c', '#7fe8ff');
      // Shared tower: themed segment bands, stairs, top platform.
      cyl(g, 1.6, 2.3, 25, mat('#e8e4da'), 0, 12.5, 0, 14);
      WATER_SLIDES.forEach((s, i) => {
        cyl(g, 2.05, 2.05, 1.1, mat(s.flume, { emissive: s.accent, emissiveIntensity: 0.35 }),
          0, 3 + i * 3.9, 0, 14);
      });
      cyl(g, 5.2, 5.2, 0.7, mat('#0e3a5c'), 0, 25.2, 0, 20);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10),
        mat('#7fe8ff', { emissive: '#1a9ac4', emissiveIntensity: 1.4 }));
      beacon.position.y = 26.6; g.add(beacon);
      for (let i = 0; i < 26; i++) { // stair treads spiralling the tower
        const a = i * 0.52;
        box(g, 1.7, 0.18, 0.8, mat('#8a6a48'), Math.cos(a) * 2.9, 0.6 + i * 0.94, Math.sin(a) * 2.9, -a);
      }
      // Open U-channel ribbon along a curve: cross-section is a U
      // (raised walls, dipped middle), top always open to the sky.
      const uChannel = (curve, material, halfW, wallH, lift) => {
        const N = 110;
        const cross = [[-1, 1], [-0.55, 0.14], [0, 0], [0.55, 0.14], [1, 1]];
        const pos = []; const uv = []; const idx = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          const p = curve.getPoint(t);
          const tan = curve.getTangent(t);
          const side = V(-tan.z, 0, tan.x).normalize();
          for (const [cx, cy] of cross) {
            pos.push(p.x + side.x * cx * halfW, p.y + cy * wallH + lift, p.z + side.z * cx * halfW);
            uv.push(t * 24, (cx + 1) / 2);
          }
          if (i < N) for (let k = 0; k < cross.length - 1; k++) {
            const a = i * cross.length + k; const b = a + cross.length;
            idx.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx); geo.computeVertexNormals();
        return new THREE.Mesh(geo, material);
      };
      const waterTex = wrapTexture('slide-water-flow', 1, 1);
      const slides = WATER_SLIDES.map((s, si) => {
        const phase = (si / WATER_SLIDES.length) * Math.PI * 2;
        const pts = slidePathPoints(s).map((p) => {
          const c = Math.cos(phase); const sn = Math.sin(phase);
          return V(p.x * c - p.z * sn, p.y, p.x * sn + p.z * c);
        });
        const curve = new THREE.CatmullRomCurve3(pts);
        // Flume: wrapped U-channel, glossy wet fibreglass.
        const flumeMesh = uChannel(curve, new THREE.MeshStandardMaterial({
          map: wrapTexture(s.wrap, 1, 1), color: s.flume, roughness: 0.28,
          metalness: 0.08, side: THREE.DoubleSide,
          emissive: s.accent, emissiveIntensity: 0.22 }), FLUME.halfWidth, FLUME.wallHeight, 0);
        g.add(flumeMesh);
        // Actual water: flowing ribbon inside the channel, animated.
        const water = uChannel(curve, new THREE.MeshStandardMaterial({
          map: waterTex, color: s.water, transparent: true, opacity: 0.82,
          roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide,
          emissive: s.glow, emissiveIntensity: 0.28 }),
          FLUME.halfWidth * 0.72, FLUME.wallHeight * 0.3, FLUME.waterDepth);
        g.add(water);
        // Glow rails along both U walls (god-planet glow treatment).
        for (const sx of [-1, 1]) {
          const railPts = [];
          for (let i = 0; i <= 60; i++) {
            const t = i / 60;
            const p = curve.getPoint(t); const tan = curve.getTangent(t);
            const side = V(-tan.z, 0, tan.x).normalize();
            railPts.push(V(p.x + side.x * sx * FLUME.halfWidth,
              p.y + FLUME.wallHeight + 0.05, p.z + side.z * sx * FLUME.halfWidth));
          }
          const rail = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 90, 0.07, 6),
            mat(s.glow, { emissive: s.glow, emissiveIntensity: 1.15, roughness: 0.3 }));
          g.add(rail);
        }
        // Supports + start platform + environment dressing + pool.
        for (let i = 4; i < 40; i += 5) {
          const p = curve.getPoint(i / 44);
          if (p.y > 2.4) cyl(g, 0.16, 0.22, p.y, mat('#5d6a78', { metalness: 0.5 }), p.x, p.y / 2, p.z, 7);
        }
        const start = curve.getPoint(0);
        cyl(g, 1.9, 1.9, 0.35, mat(s.accent), start.x, start.y - 0.25, start.z, 14);
        sign(g, s.name.toUpperCase(), `${s.lengthM} m · ${s.heightM} m tall`, 5.4,
          start.x * 1.35, start.y + 1.6, start.z * 1.35, '#0e3a5c', s.glow,
          Math.atan2(start.x, start.z));
        const end = curve.getPoint(1);
        const pool = cyl(g, 4.4, 4.7, 0.95, new THREE.MeshStandardMaterial({
          map: wrapTexture('splash-pool', 3, 3), color: s.water, roughness: 0.15,
          emissive: s.glow, emissiveIntensity: 0.18 }), end.x, 0.48, end.z, 22);
        pool.position.y = 0.48;
        const foam = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.32, 8, 26),
          new THREE.MeshStandardMaterial({ map: wrapTexture('slide-splash-spray', 6, 1),
            transparent: true, opacity: 0.9, roughness: 0.4 }));
        foam.rotation.x = Math.PI / 2; foam.position.set(end.x, 1.0, end.z); g.add(foam);
        // Environment backdrop panel behind the pool + themed props.
        const envMat = new THREE.MeshStandardMaterial({ map: wrapTexture(s.envWrap, 2, 1),
          roughness: 0.85, emissive: s.accent, emissiveIntensity: 0.14 });
        const back = box(g, 11, 6.5, 0.6, envMat, end.x * 1.32, 3.25, end.z * 1.32);
        back.rotation.y = Math.atan2(end.x, end.z);
        for (let k = 0; k < 5; k++) { // spires / palms / crystals by theme colour
          const a = phase + k * 0.5 - 1;
          const px = end.x + Math.cos(a) * 6.4; const pz = end.z + Math.sin(a) * 6.4;
          if (s.id === 'jungle-falls') {
            cyl(g, 0.16, 0.26, 4.6, mat('#6e4a2a'), px, 2.3, pz, 7);
            const crown = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.2, 8), mat('#1fae6b'));
            crown.position.set(px, 5.4, pz); g.add(crown);
          } else {
            const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.4 + k * 0.7, 6),
              mat(s.accent, { emissive: s.glow, emissiveIntensity: 0.3, roughness: 0.5 }));
            spire.position.set(px, 1.7 + k * 0.35, pz); g.add(spire);
          }
        }
        // Spray: points arcing at the pool entry, animated in update.
        const sprayGeo = new THREE.BufferGeometry();
        const sprayPos = new Float32Array(90 * 3);
        sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
        const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({
          color: s.water, size: 0.22, transparent: true, opacity: 0.85 }));
        spray.position.set(end.x, 0.9, end.z); g.add(spray);
        // Ambient seated rider looping this slide.
        const rider = makeSeatedSlider(s.flume, null);
        g.add(rider);
        return { s, curve, rider, spray, sprayPos, phase, progress: (si * 0.17) % 1 };
      });
      // The player's seated character (badge = chosen hub character).
      const playerSlider = makeSeatedSlider('#e63946', null);
      playerSlider.visible = false; g.add(playerSlider);
      let playerProgress = 0;
      let wasRiding = false;
      const placeOnCurve = (obj, curve, t) => {
        const p = curve.getPoint(Math.min(t, 1));
        const ahead = curve.getPoint(Math.min(t + 0.02, 1));
        obj.position.set(p.x, p.y + FLUME.waterDepth + 0.05, p.z);
        obj.lookAt(ride.x + ahead.x, ahead.y + FLUME.waterDepth, ride.z + ahead.z);
        return p;
      };
      anims['water-slide'] = {
        update(t, dt, riding) {
          waterTex.offset.x = -(t * 0.9) % 1; // water rushes downhill
          beacon.material.emissiveIntensity = 1.1 + Math.sin(t * 3) * 0.5;
          for (const sl of slides) {
            const drop = sl.s.heightM - sl.curve.getPoint(Math.min(sl.progress, 1)).y;
            const v = Math.max(2.2, slideSpeedKmh(drop, sl.s) / 3.6);
            sl.progress = (sl.progress + (v * dt) / sl.s.lengthM) % 1.18; // splash pause
            placeOnCurve(sl.rider, sl.curve, Math.min(sl.progress, 1));
            sl.rider.visible = !(riding && slideRef.current === sl.s.id);
            // Spray burst while a rider is in the splash zone.
            const splash = sl.progress > 0.94;
            for (let i = 0; i < 90; i++) {
              const a = (i / 90) * Math.PI * 2;
              const h = splash ? Math.abs(Math.sin(t * 7 + i)) * 2.4 : Math.abs(Math.sin(t * 2 + i)) * 0.5;
              sl.sprayPos[i * 3] = Math.cos(a) * (1 + (i % 5) * 0.5);
              sl.sprayPos[i * 3 + 1] = h;
              sl.sprayPos[i * 3 + 2] = Math.sin(a) * (1 + (i % 5) * 0.5);
            }
            sl.spray.geometry.attributes.position.needsUpdate = true;
          }
          if (riding) {
            const sl = slides.find((x) => x.s.id === slideRef.current) || slides[0];
            if (!wasRiding) playerProgress = 0; // fresh run from the top
            const drop = sl.s.heightM - sl.curve.getPoint(Math.min(playerProgress, 1)).y;
            const kmh = slideSpeedKmh(drop, sl.s);
            const v = Math.max(2.4, kmh / 3.6);
            playerProgress = Math.min(1.12, playerProgress + (v * dt) / sl.s.lengthM);
            if (playerProgress >= 1.12) playerProgress = 0; // splash, climb again
            playerSlider.visible = true;
            if (badgeTexRef.current && !playerSlider.userData.badge) {
              const badge = new THREE.Sprite(new THREE.SpriteMaterial({
                map: badgeTexRef.current, transparent: true }));
              badge.scale.set(0.85, 0.85, 1); badge.position.set(0, 1.75, -0.52);
              playerSlider.add(badge); playerSlider.userData.badge = badge;
            }
            placeOnCurve(playerSlider, sl.curve, Math.min(playerProgress, 1));
            hudRef.current.slide = { name: sl.s.name, kmh, lengthM: sl.s.lengthM,
              splash: playerProgress >= 1 };
          } else {
            playerSlider.visible = false;
            hudRef.current.slide = null;
          }
          wasRiding = riding;
        },
        cam() {
          // Behind + above the seated character: character, open
          // flume, water and the themed environment all in frame.
          const sl = slides.find((x) => x.s.id === slideRef.current) || slides[0];
          const tt = Math.min(playerProgress, 1);
          const p = sl.curve.getPoint(tt);
          const behind = sl.curve.getPoint(Math.max(0, tt - 0.035));
          const ahead = sl.curve.getPoint(Math.min(tt + 0.09, 1));
          return {
            pos: V(ride.x + behind.x * 1.06, behind.y + 2.6, ride.z + behind.z * 1.06),
            look: V(ride.x + ahead.x, ahead.y + 0.7, ride.z + ahead.z),
          };
        },
      };
    }

    // ---- Hall of Mirrors -----------------------------------------
    {
      const ride = rideById('hall-of-mirrors');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      const facadeMat = new THREE.MeshStandardMaterial({ map: wrapTexture('hall-mirrors-facade', 2, 1), roughness: 0.65 });
      box(g, 9, 10, 1, facadeMat, -8.5, 5, 9); // facade left of the door
      box(g, 9, 10, 1, facadeMat, 8.5, 5, 9);
      box(g, 8, 3.4, 1, facadeMat, 0, 8.3, 9); // lintel over the door
      box(g, 26, 1, 19, mat('#4a235a'), 0, 10.4, 0); // roof
      box(g, 1, 10, 19, facadeMat, -13, 5, 0);
      box(g, 1, 10, 19, facadeMat, 13, 5, 0);
      box(g, 26, 10, 1, facadeMat, 0, 5, -9.5);
      sign(g, 'HALL OF MIRRORS', 'funhouse', 13, 0, 8.3, 9.56, '#4a235a', '#ffd94d');
      const mirrorMat = new THREE.MeshStandardMaterial({ map: wrapTexture('mirror-panels', 1, 1),
        roughness: 0.08, metalness: 0.85, side: THREE.DoubleSide });
      for (let i = 0; i < 7; i++) {
        const z = 6 - i * 2.4;
        const left = box(g, 0.18, 6.5, 2.6, mirrorMat, -3.4 + (i % 2) * 0.7, 3.25, z);
        left.rotation.y = (i % 2 ? 0.32 : -0.32);
        const right = box(g, 0.18, 6.5, 2.6, mirrorMat, 3.4 - (i % 2) * 0.7, 3.25, z);
        right.rotation.y = (i % 2 ? -0.32 : 0.32);
      }
      let glide = 0;
      anims['hall-of-mirrors'] = {
        update(t, dt, riding) { glide = (glide + dt / (riding ? 16 : 26)) % 2; },
        cam() {
          const tt = glide < 1 ? glide : 2 - glide; // in and back out the corridor
          const z = 12 - tt * 19;
          const x = Math.sin(tt * Math.PI * 5) * 1.5;
          const dir = glide < 1 ? -1 : 1;
          return { pos: V(ride.x + x, 2.6, ride.z + z), look: V(ride.x - x, 2.4, ride.z + z + dir * 9) };
        },
      };
    }

    // ---- Bumper cars ---------------------------------------------
    {
      const ride = rideById('bumper-cars');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      cyl(g, 13, 13, 0.35,
        new THREE.MeshStandardMaterial({ map: wrapTexture('bumper-arena', 6, 6), roughness: 0.4 }), 0, 0.18, 0, 28);
      const rail = new THREE.Mesh(new THREE.TorusGeometry(13, 0.32, 8, 40), mat('#ffd94d'));
      rail.rotation.x = Math.PI / 2; rail.position.y = 0.9; g.add(rail);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        cyl(g, 0.22, 0.22, 6.4, mat('#1a3a5c'), Math.cos(a) * 13, 3.2, Math.sin(a) * 13, 8);
      }
      cyl(g, 13.6, 14.2, 0.5, mat('#c0392b'), 0, 6.7, 0, 28);
      for (let i = 0; i < 7; i++) // sparking ceiling grid
        box(g, 24, 0.08, 0.12, mat('#ffd94d', { emissive: '#8a6a00' }), 0, 6.35, -9 + i * 3);
      const carMat = new THREE.MeshStandardMaterial({ map: wrapTexture('bumper-cars', 1, 1), roughness: 0.35 });
      const cars = [];
      for (let i = 0; i < 8; i++) {
        const car = new THREE.Group();
        const bodyM = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 1.1, 4, 10),
          i === 0 ? carMat : mat([0xe67e22, 0x2e7fb8, 0x27ae60, 0xe63946, 0x9b59b6, 0xf1c40f, 0x16a085, 0xecf0f1][i], { roughness: 0.35 }));
        bodyM.rotation.z = Math.PI / 2; bodyM.scale.y = 1; bodyM.position.y = 0.65; car.add(bodyM);
        box(car, 1.1, 0.8, 1, mat('#1a3a5c'), -0.3, 1.25, 0);
        const pole = cyl(car, 0.05, 0.05, 4.6, mat('#888888', { metalness: 0.7 }), -0.9, 3.4, 0, 6);
        pole.rotation.z = 0.35;
        g.add(car);
        cars.push({ car, phase: i * 0.9, r: 4 + (i % 3) * 3 });
      }
      const carPos = (c, t) => V(
        Math.cos(t * 0.55 + c.phase) * c.r,
        0,
        Math.sin(t * 0.83 + c.phase * 1.7) * c.r * 0.8);
      anims['bumper-cars'] = {
        update(t) {
          for (const c of cars) {
            const p = carPos(c, t);
            const ahead = carPos(c, t + 0.12);
            c.car.position.set(p.x, 0.35, p.z);
            c.car.lookAt(ride.x + ahead.x, 0.35, ride.z + ahead.z);
          }
        },
        cam(t) {
          const p = carPos(cars[0], t);
          const ahead = carPos(cars[0], t + 0.35);
          return {
            pos: V(ride.x + p.x, 1.9, ride.z + p.z),
            look: V(ride.x + ahead.x, 1.3, ride.z + ahead.z),
          };
        },
      };
    }

    // ---- Drop tower ----------------------------------------------
    {
      const ride = rideById('drop-tower');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      cyl(g, 1.6, 2.2, 36,
        new THREE.MeshStandardMaterial({ map: wrapTexture('drop-tower', 3, 8), roughness: 0.5 }), 0, 18, 0, 14);
      cyl(g, 3.4, 3.4, 1.2, mat('#c0392b'), 0, 36.6, 0, 14);
      sign(g, 'DROP', '', 5, 0, 33, 2.3, '#1a3a5c', '#ffd94d');
      const carriage = new THREE.Group(); g.add(carriage);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.55, 8, 20), mat('#e63946'));
      ring.rotation.x = Math.PI / 2; carriage.add(ring);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        box(carriage, 1.1, 1.5, 0.9, mat('#ffd94d'), Math.cos(a) * 3.1, -0.5, Math.sin(a) * 3.1, -a);
      }
      let cycle = 0;
      const carriageY = () => {
        const c = cycle % 1;
        if (c < 0.55) return 3 + (c / 0.55) * 29; // slow climb
        if (c < 0.68) return 32; // held at the top
        if (c < 0.78) { const d = (c - 0.68) / 0.1; return 32 - d * d * 27; } // the drop
        return 5 - (c - 0.78) * 9; // settle
      };
      anims['drop-tower'] = {
        update(t, dt, riding) {
          cycle = (cycle + dt / (riding ? 11 : 17)) % 1;
          carriage.position.y = carriageY();
          carriage.rotation.y = t * 0.12;
        },
        cam() {
          const y = carriageY();
          return { pos: V(ride.x, y + 1.2, ride.z + 3.1), look: V(ride.x - 14, Math.max(2, y - 9), ride.z + 80) };
        },
      };
    }

    // ---- Swing ride ----------------------------------------------
    {
      const ride = rideById('swing-ride');
      const g = new THREE.Group(); g.position.set(ride.x, 0, ride.z); world.add(g);
      rideSign(world, ride);
      cyl(g, 0.8, 1.3, 15, mat('#27ae60'), 0, 7.5, 0, 12);
      const top = new THREE.Group(); top.position.y = 15; g.add(top);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(7.6, 2.6, 20, 1, true),
        new THREE.MeshStandardMaterial({ map: wrapTexture('swing-ride', 10, 1),
          side: THREE.DoubleSide, roughness: 0.7 }));
      canopy.position.y = 1.6; top.add(canopy);
      const chairs = [];
      for (let i = 0; i < 10; i++) {
        const chair = new THREE.Group();
        box(chair, 0.95, 0.16, 0.85, mat(i % 2 ? '#e63946' : '#ffd94d'), 0, 0, 0);
        box(chair, 0.95, 0.9, 0.14, mat('#1a3a5c'), -0.42, 0.5, 0);
        g.add(chair);
        const chain = cyl(g, 0.035, 0.035, 1, mat('#666666', { metalness: 0.7 }), 0, 0, 0, 5);
        chairs.push({ chair, chain, phase: (i / 10) * Math.PI * 2 });
      }
      let angle = 0;
      const chairPos = (phase, t, riding) => {
        const lift = 0.55 + 0.45 * Math.sin(t * 0.22); // spins up and eases down
        const r = 4.6 + lift * 6.4;
        const a = angle + phase;
        return V(Math.cos(a) * r, 15 - 6.4 + lift * 3.4, Math.sin(a) * r);
      };
      anims['swing-ride'] = {
        update(t, dt, riding) {
          angle += dt * (riding ? 1.15 : 0.7);
          top.rotation.y = angle;
          for (const c of chairs) {
            const p = chairPos(c.phase, t, riding);
            c.chair.position.copy(p);
            c.chair.rotation.y = -(angle + c.phase);
            const anchor = V(Math.cos(angle + c.phase) * 6.8, 15.2, Math.sin(angle + c.phase) * 6.8);
            const mid = anchor.clone().add(p).multiplyScalar(0.5);
            c.chain.position.copy(mid);
            c.chain.scale.y = anchor.distanceTo(p);
            c.chain.lookAt(ride.x + p.x, p.y, ride.z + p.z);
            c.chain.rotateX(Math.PI / 2);
          }
        },
        cam(t) {
          const p = chairPos(0, t, true);
          const ahead = chairPos(0.55, t, true);
          return {
            pos: V(ride.x + p.x, p.y + 1.5, ride.z + p.z),
            look: V(ride.x + ahead.x * 1.7, p.y + 0.6, ride.z + ahead.z * 1.7),
          };
        },
      };
    }

    // ---- Player: walk anywhere, drag to look, WASD + joystick ----
    const player = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0.02 };
    // Legacy ride routes redirect here with ?ride=<id>: arrive
    // standing at that ride, facing it, RIDE orb ready.
    const wanted = new URLSearchParams(window.location.search).get('ride');
    const wantedRide = wanted ? rideById(wanted) : null;
    if (wantedRide) {
      player.x = wantedRide.x;
      player.z = wantedRide.z + wantedRide.radius + 4;
    }
    const keys = {};
    const onKey = (down) => (e) => { keys[e.key.toLowerCase()] = down; };
    const keyDown = onKey(true); const keyUp = onKey(false);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    let lookDrag = null;
    const el = renderer.domElement;
    el.style.touchAction = 'none';
    const onPointerDown = (e) => { lookDrag = { x: e.clientX, y: e.clientY }; };
    const onPointerMove = (e) => {
      if (!lookDrag || rideRef.current) return;
      player.yaw -= (e.clientX - lookDrag.x) * 0.005;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - (e.clientY - lookDrag.y) * 0.004));
      lookDrag = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = () => { lookDrag = null; };
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    const onResize = () => {
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let cancelled = false;
    const camPos = V(SPAWN.x, 1.7, SPAWN.z);
    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      const t = now / 1000;
      last = now;
      const ridingIdNow = rideRef.current;
      for (const ride of RIDES) {
        const anim = anims[ride.id];
        if (anim) anim.update(t, dt, ridingIdNow === ride.id);
      }
      oceanTex.offset.y = (t * 0.012) % 1;
      portal.rotation.z = t * 0.7;
      if (ridingIdNow && anims[ridingIdNow]) {
        const view = anims[ridingIdNow].cam(t);
        camPos.lerp(view.pos, Math.min(1, dt * 7));
        camera.position.copy(camPos);
        camera.lookAt(view.look);
        hudRef.current.nearId = ridingIdNow;
      } else {
        let mx = inputRef.current.x;
        let mz = inputRef.current.y;
        if (keys.w || keys.arrowup) mz += 1;
        if (keys.s || keys.arrowdown) mz -= 1;
        if (keys.a || keys.arrowleft) mx -= 1;
        if (keys.d || keys.arrowright) mx += 1;
        const len = Math.hypot(mx, mz);
        if (len > 0.05) {
          const speed = 10 * Math.min(1, len);
          const fx = -Math.sin(player.yaw); const fz = -Math.cos(player.yaw);
          const rx = Math.cos(player.yaw); const rz = -Math.sin(player.yaw);
          player.x += (fx * mz + rx * mx) / Math.max(1, len) * speed * dt;
          player.z += (fz * mz + rz * mx) / Math.max(1, len) * speed * dt;
        }
        camPos.set(player.x, 1.7, player.z);
        camera.position.copy(camPos);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = player.yaw;
        camera.rotation.x = player.pitch;
        camera.rotation.z = 0;
        const near = nearestRide(player.x, player.z);
        hudRef.current.nearId = near ? near.id : null;
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
  }, []);

  return (
    <main style={{ position: 'fixed', inset: 0, background: '#87c9ee', overflow: 'hidden',
      fontFamily: 'system-ui, sans-serif', color: '#12283f', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }} onContextMenu={(e) => e.preventDefault()}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="Coney Island 3D park" />
      <header style={{ position: 'absolute', top: 'calc(env(safe-area-inset-top,0px) + 14px)', left: 16,
        maxWidth: 'calc(100vw - 170px)', pointerEvents: 'none', zIndex: 5,
        textShadow: '0 1px 8px rgba(255,255,255,0.75)' }}>
        <div style={{ fontSize: 11, letterSpacing: 4, color: ACCENT, fontWeight: 800 }}>OLYMPUS // CONEY ISLAND, NYC</div>
        <h1 style={{ margin: '4px 0 2px', fontSize: 'clamp(1.4rem,6vw,2.3rem)', letterSpacing: 3, fontWeight: 800 }}>
          CONEY ISLAND
        </h1>
        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{ENTRY.sign}</div>
      </header>
      <OrbButton fn="fullscreen" accent={ACCENT} ariaLabel="Fullscreen"
        onClick={() => { const el = document.documentElement;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }}
        style={{ position: 'absolute', right: 10, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 6 }}>
        <OrbLabel>FULL</OrbLabel>
      </OrbButton>
      <OrbButton fn="info" accent={ACCENT} active={infoOpen} ariaLabel="Toggle info"
        onClick={() => { setInfoOpen((v) => !v); if (!infoOpen) armFade(); }}
        style={{ position: 'absolute', right: 76, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 6 }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>
      {infoOpen && (
        <section aria-label="Coney Island information" style={{
          position: 'absolute', left: 12, top: 'calc(env(safe-area-inset-top,0px) + 104px)',
          width: 'min(330px, calc(100vw - 24px))', maxHeight: 'min(400px, calc(100dvh - 480px))',
          overflowY: 'auto', zIndex: 5, borderRadius: 16, border: `1px solid ${ACCENT}`,
          padding: '14px 16px', background: 'rgba(253,246,224,0.94)', fontSize: 13.5, lineHeight: 1.55 }}>
          <p style={{ margin: '0 0 8px' }}>
            One park, every ride: walk the boardwalk in through the Luna Park gate and
            ride the {RIDES.map((r) => r.name).join(', ')}. Walk up to a ride and the
            RIDE orb appears; EXIT steps you off.
          </p>
          <p style={{ margin: '0 0 8px' }}>
            {ENTRY.sign}. The $2 gate only comes once the park is built and worth it —
            no payment wall today.
          </p>
          <p style={{ margin: 0 }}>
            Joystick or WASD walks, drag looks. The beach and ocean past the boardwalk
            are open too — no walls anywhere. The glowing ring by the gate (NYC orb)
            portals back to New York City, where the Wonder Wheel gate in Brooklyn
            brings you here.
          </p>
        </section>
      )}
      {(ridingRide || nearRide) && (
        <div aria-live="polite" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          bottom: `calc(env(safe-area-inset-bottom,0px) + ${!ridingId && nearId === 'water-slide' ? 292 : 236}px)`,
          zIndex: 5, pointerEvents: 'none',
          background: 'rgba(253,246,224,0.94)', border: `1px solid ${ACCENT}`, borderRadius: 999,
          padding: '7px 16px', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums',
          maxWidth: 'calc(100vw - 190px)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {ridingRide ? `Riding: ${ridingRide.name}`
            : nearId === 'water-slide'
              ? `${slideById(slideId).name} · ${slideById(slideId).lengthM} m · ~${slideSeconds(slideById(slideId))} s`
              : nearRide.name}
        </div>
      )}
      {ridingId === 'water-slide' && slideHud && (
        <div aria-live="polite" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          top: 'calc(env(safe-area-inset-top,0px) + 86px)', zIndex: 5, pointerEvents: 'none',
          background: 'rgba(14,58,92,0.9)', border: '1px solid #7fe8ff', borderRadius: 999,
          padding: '7px 18px', fontSize: 15, fontWeight: 800, color: '#fff', whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums', letterSpacing: 1 }}>
          {slideHud.splash ? 'SPLASH!' : `${slideHud.name} · ${slideHud.kmh} km/h`}
        </div>
      )}
      {!ridingId && nearId === 'water-slide' && (
        <div aria-label="Choose a water slide" style={{ position: 'absolute', left: '50%',
          transform: 'translateX(-50%)', bottom: 'calc(env(safe-area-inset-bottom,0px) + 236px)',
          zIndex: 6, display: 'flex', gap: 6 }}>
          {WATER_SLIDES.map((s) => (
            <OrbButton key={s.id} size={46} accent={s.glow} active={slideId === s.id}
              ariaLabel={`${s.name}, ${s.lengthM} metres, ${s.heightM} metres tall, about ${slideSeconds(s)} seconds`}
              onClick={() => pickSlide(s.id)}>
              <OrbLabel>{s.short}</OrbLabel>
            </OrbButton>
          ))}
        </div>
      )}
      {ridingId === 'cyclone' && coasterHud && (
        <div aria-live="polite" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          top: 'calc(env(safe-area-inset-top,0px) + 86px)', zIndex: 5, pointerEvents: 'none',
          background: 'rgba(18,40,63,0.88)', border: '1px solid #ffd94d', borderRadius: 999,
          padding: '7px 18px', fontSize: 15, fontWeight: 800, color: '#fff', whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums', letterSpacing: 1 }}>
          LAP {coasterHud.lap}/{COASTER_LAPS_PER_RIDE} · {coasterHud.speedKmh} km/h
        </div>
      )}
      {!ridingId && (
        <div style={{ position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 6 }}>
          <WalkJoystick size={118} onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }} />
        </div>
      )}
      {(ridingId || nearId) && (
        <OrbButton accent={ACCENT} active={!!ridingId}
          ariaLabel={ridingId ? `Exit ${ridingRide.name}` : `Ride ${nearRide.name}`}
          onClick={ridingId ? dismount : mountRide}
          style={{ position: 'absolute', left: 16,
            bottom: 'calc(env(safe-area-inset-bottom,0px) + 304px)', zIndex: 6 }}>
          <OrbLabel>{ridingId ? 'EXIT' : 'RIDE'}</OrbLabel>
        </OrbButton>
      )}
      <div style={{ position: 'absolute', right: 10, bottom: 'calc(env(safe-area-inset-bottom,0px) + 236px)',
        display: 'flex', flexDirection: 'column', gap: 10, zIndex: 6 }}>
        <OrbButton accent={ACCENT} href="/new-york-city" ariaLabel="Portal back to New York City">
          <OrbLabel>NYC</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} href="/" ariaLabel="Leave Coney Island, return to hub">
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
    </main>
  );
}
