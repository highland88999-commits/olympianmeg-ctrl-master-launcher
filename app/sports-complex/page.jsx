// app/sports-complex/page.jsx — Omega Olympia's (Merlin, 2026-11-29).
//
// The sports complex, renamed and reborn: OMEGA OLYMPIA'S. The Olympics
// circles are omega symbols in gold, silver, deep blood red, ocean blue
// and magenta — each one a billboarded Ω that rotates to follow the
// user's screen, as do the names over the portals. The whole island
// floats in eternal lava; a stone path leads from the spawn up to the
// podium and the portals. It is steamy and hot. Fall in the lava and
// you respawn at the edge of the stone path.
//
// A WALKING experience: you walk the island on foot with the universal
// walking controls and the portals are the sports — each one carries
// the SAME video as that sport's portal-menu video
// (/videos/portals/<key>.mp4, lib/portal-videos.js). The videos rest
// in pause and only play when you walk up to them; walking through a
// portal (or tapping it) plays its video to the end fullscreen and
// brings you to that sport using the usual transportation system
// (PortalSuckOverlay → PortalEnterOverlay vortex ride → the sport).
// The left-side sport list is gone.
//
// Wrapped in sports graphics: stadium floodlights with light cones,
// a running track ring, championship banners, floating sports balls,
// and a golden trophy on a stepped stone podium. Portals to every
// sport that has a game: the 8 originals + basketball, air-hockey,
// luge and quidditch.
//
// CGI (2026-11-28, sweep wave 1): every hero piece wears a seeded
// procedural coat from lib/sports/cgi.js (the same kit the sports
// games already use): textured grass plaza, textured track, brushed-gold
// trophy with real handles, woven banners, taped portal rings, panelled
// balls, crowd stands, and a starry night-sky dome — plus the lava
// (lavaMaps: dark crust, glowing cracks) and the stone path and podium
// (stoneMaps). No trophy GLB exists in public/models/sports/ (players
// only), so the trophy stays procedural but properly modelled and
// textured. Visual only — portal positions, angles, hitboxes, camera
// path, controls and rules are unchanged.

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useRouter } from 'next/navigation';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useRadio } from '@/components/radio/RadioProvider';
import PortalSuckOverlay from '@/components/concourse/PortalSuckOverlay';
import PortalEnterOverlay from '@/components/portal/PortalEnterOverlay';
import { createWalker, stepWalker, applyLook, walkerCamera } from '@/lib/world/walk-controls';
import { createKeyInput, attachDragLook } from '@/lib/world/walk-input';
import { CONTROLS_HINT_FADE_MS, CONTROLS_HINT_FADE_OUT_MS } from '@/lib/world/controls-core';
import { portalHasVideo } from '@/lib/portal-videos';
import {
  OMEGA_SPAWN,
  OMEGA_ISLAND_R,
  OMEGA_PATH_HALF_W,
  OMEGA_PATH_Z0,
  OMEGA_PATH_Z1,
  OMEGA_VIDEO_PLAY_DIST,
  OMEGA_VIDEO_PAUSE_DIST,
  OMEGA_RING_ENTER_DIST,
  OMEGA_REARM_DIST,
  omegaColorForIndex,
  omegaPillScale,
  omegaLabelOpacity,
  omegaBannerPos,
  OMEGA_APRON_BRIGHTEN,
  OMEGA_STAND_FILL_COLOR, OMEGA_STAND_FILL_INTENSITY,
  OMEGA_STAND_FILL_POS, OMEGA_STAND_FILL_TARGET,
  isOnSafeGround,
  podiumHeight,
  OMEGA_GATE_HALF_W, OMEGA_STAND_R,
  omegaStandSegments, omegaStandColliders,
  OMEGA_LABEL_W, OMEGA_LABEL_H, OMEGA_GLYPH_SIZE,
  omegaLabelDistanceOpacity,
} from '@/lib/sports/omega';
import { wireComplexWrap } from '@/lib/sports/complex-wraps';
import { createLavaAudio } from './audio';
import {
  cachedMaps, grassMaps, trackMaps, stoneMaps, metalMaps, goldMaps,
  bannerMaps, portalRingMaps, lavaMaps, crowdMaps, brightCrowdMaps,
  soccerBallMaps, tennisBallMaps, basketballMaps, tableBallMaps,
  nightSkyDome, radialGlowTexture, makeContactShadow,
} from '@/lib/sports/cgi.js';

const SPORTS = [
  { key: 'volleyball', name: 'Volleyball', icon: '🏐', color: '#0284c7', angle: 0 },
  { key: 'hockey', name: 'Hockey', icon: '🏒', color: '#3b82f6', angle: 30 },
  { key: 'soccer', name: 'Soccer', icon: '⚽', color: '#16a34a', angle: 60 },
  { key: 'tennis', name: 'Tennis', icon: '🎾', color: '#ccff00', angle: 90 },
  { key: 'table-tennis', name: 'Table Tennis', icon: '🏓', color: '#f97316', angle: 120 },
  { key: 'run-it-straight', name: 'Run It Straight', icon: '💥', color: '#ef4444', angle: 150 },
  { key: 'dodgeball', name: 'Dodgeball', icon: '🤾', color: '#f59e0b', angle: 180 },
  { key: 'beer-pong', name: 'Beer Pong', icon: '🍺', color: '#fbbf24', angle: 210 },
  { key: 'basketball', name: 'Basketball', icon: '🏀', color: '#ff7f00', angle: 240 },
  { key: 'air-hockey', name: 'Air Hockey', icon: '💿', color: '#06b6d4', angle: 270 },
  { key: 'luge', name: 'Luge', icon: '🛷', color: '#e2e8f0', angle: 300 },
  { key: 'quidditch', name: 'Quidditch', icon: '🧹', color: '#a21caf', angle: 330 },
];

// Walk bounds + eye: the universal walking controls (lib/world).
// Plaza radius 26, track out to 31, stands at 36 — the walker stays
// inside the island (r 40) or on the stone path out to the spawn
// clearing; the lava check (isOnSafeGround) sends anyone who steps
// off safe ground back to the edge of the path. Eye 1.6 like the
// training ground, so the portals (centre y 2.6) sit nicely in frame.
const WALK_BOUND = 66;
const WALK_EYE = 1.6;
const SPAWN = OMEGA_SPAWN; // south end of the stone path, facing the podium
const RING_ENTER_DIST = OMEGA_RING_ENTER_DIST; // walk this close to a portal's foot to enter
const VIDEO_LOAD_TIMEOUT_MS = 8000;
const ACCENT = '#fbbf24'; // trophy gold

// Fallback face for a video disc while its portal video loads (or when
// the video errors): the sport's icon + name on a dark poster. Drawn
// once per sport on a canvas — no assets.
function fallbackFaceTexture(sport) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#0f172a';
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = sport.color;
  x.lineWidth = 10;
  x.strokeRect(8, 8, 496, 496);
  x.fillStyle = '#f8fafc';
  x.textAlign = 'center';
  x.font = '160px sans-serif';
  x.fillText(sport.icon, 256, 250);
  x.font = '700 44px sans-serif';
  x.fillText(sport.name, 256, 340);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The sport's name, hovering over its portal: white text on a pill in
// the sport's colour. A sprite always faces the camera.
function nameSpriteTexture(sport) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = sport.color;
  x.beginPath();
  x.roundRect(6, 6, 500, 84, 42);
  x.fill();
  x.fillStyle = '#0f172a';
  x.font = '800 52px sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(sport.name, 256, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The omega symbol for a portal: a bold Ω in the portal's omega
// colour, glowing, on a transparent canvas. Drawn as a sprite, it
// rotates to follow the user's screen — the symbol is the portal's
// mark now (the Olympics circles are gone).
// Omega glyph drawn as a STROKED PATH (arc bowl + two legs) — never a text
// fill or a text stroke. Measured Nov 30 in headless Chrome: a bold-serif
// a bold-serif stroked text glyph at 190px with lineWidth 18 is 27% opaque — MORE than the
// 13.5% filled glyph — and the counter centre reads alpha 135, so up close
// the glyph reads as a solid red wall swallowing the video disc. The path
// version keeps a wide-open counter (r ~68px) so the video shows through.
function omegaSpriteTexture(omegaColor) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 256);
  x.strokeStyle = omegaColor;
  x.lineWidth = 16;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.shadowColor = omegaColor;
  x.shadowBlur = 14;
  x.beginPath();
  // Bowl: near-circle open at the bottom — 135 deg round the top to 45 deg
  // (canvas angles increase clockwise from east, so 0.75PI -> 2.25PI).
  x.arc(128, 122, 76, Math.PI * 0.75, Math.PI * 2.25, false);
  // Legs: from the arc ends straight down.
  const lx = 128 + 76 * Math.cos(Math.PI * 0.75);
  const rx = 128 + 76 * Math.cos(Math.PI * 0.25);
  const ly = 122 + 76 * Math.sin(Math.PI * 0.75);
  x.moveTo(lx, ly);
  x.lineTo(lx, 216);
  x.moveTo(rx, ly);
  x.lineTo(rx, 216);
  x.stroke();
  x.shadowBlur = 0;
  x.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function SportsComplexPage() {
  const containerRef = useRef(null);
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const joyRef = useRef({ fwd: 0, strafe: 0 });
  const radio = useRadio();
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(true) // fullscreen default (Dec 21 2026), no FULL/minimize button;
  const [hintShown, setHintShown] = useState(true);
  const [hintFading, setHintFading] = useState(false);
  // The usual transportation system: suck-in overlay (video to its
  // end) then the vortex ride, then the sport. Refs mirror the state
  // so the frame loop (inside the mount effect) can see them.
  const [sucking, setSucking] = useState(null);
  const suckingRef = useRef(null);
  const [entering, setEntering] = useState(null);
  const enteringRef = useRef(null);
  const enteredRef = useRef(false);
  const suppressedRef = useRef(null); // { key } after an Esc cancel, until the walker steps away
  const [lavaToast, setLavaToast] = useState(null);
  const [infoShown, setInfoShown] = useState(false);
  const infoTimerRef = useRef(null);
  const showInfo = () => {
    setInfoShown(true);
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    infoTimerRef.current = setTimeout(() => setInfoShown(false), 7000);
  };
  const toastTimerRef = useRef(null);
  const lavaRespawnsRef = useRef(0);
  const walkerRef = useRef(null);
  const portalGraceUntilRef = useRef(0);

  // The suck-in video finished: travel engages — the vortex ride, then
  // the sport. Reduced motion skips the ride and navigates at once
  // (the Concourse pattern).
  const handleSuckDone = () => {
    if (!suckingRef.current) return;
    const program = suckingRef.current.program;
    setSucking(null);
    suckingRef.current = null;
    const reduced = typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
    if (reduced) {
      routerRef.current.push(`/${program.key}`);
      return;
    }
    setEntering(program);
    enteringRef.current = program;
  };

  // Esc cancels the suck-in before travel engages: the walker stays
  // put, and that ring stays shut until they step away from it.
  const handleSuckCancel = () => {
    const program = suckingRef.current ? suckingRef.current.program : null;
    setSucking(null);
    suckingRef.current = null;
    enteredRef.current = false;
    suppressedRef.current = program ? { key: program.key } : null;
  };

  // Radio dock: minimized while walking the complex (hockey pattern —
  // the music keeps playing; restored on unmount). The joystick lives
  // at the bottom of the screen and the dock would sit over it.
  useEffect(() => {
    const wasMinimized = radio.minimized;
    if (radio.setMinimized) radio.setMinimized(true);
    return () => { if (radio.setMinimized) radio.setMinimized(wasMinimized); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hint pill: on screen for 5 s, fading over the last 500 ms
  // (universal controls hint timing, lib/world/controls-core.js).
  useEffect(() => {
    const t1 = setTimeout(() => setHintFading(true), CONTROLS_HINT_FADE_MS - CONTROLS_HINT_FADE_OUT_MS);
    const t2 = setTimeout(() => setHintShown(false), CONTROLS_HINT_FADE_MS);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // Fullscreen state tracking.
  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    // Warm dark fog — the lava's heat hangs in the air.
    scene.fog = new THREE.Fog('#1a0b06', 90, 260);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 600);
    const wrapLoaderEarly = new THREE.TextureLoader();
    // Camera true (Dec 16): drag-look owns the canvas; no page scroll,
    // no text selection, no callout stealing the swipe.
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.userSelect = 'none';
    renderer.domElement.style.webkitUserSelect = 'none';
    renderer.domElement.style.webkitTouchCallout = 'none';

    // The walker (universal walking controls, lib/world — the same
    // primitives the training ground uses; no per-world control copy).
    // Spawn: the south end of the stone path, facing the podium.
    const walker = createWalker({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw });
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world
    walkerRef.current = walker;
    const joy = joyRef.current;
    const keys = createKeyInput();
    keys.attach();
    const detachLook = attachDragLook(renderer.domElement, {
      onLook: (dx, dy) => applyLook(walker, dx, dy),
    });

    // Lava ambience: unlocked on the first gesture (AudioContext needs
    // one), then the low bed + glugs + cracks run on their own.
    const lavaAudio = createLavaAudio();
    let audioUnlocked = false;
    const unlockAudio = () => {
      if (audioUnlocked) return;
      audioUnlocked = true;
      lavaAudio.unlock();
      lavaAudio.start();
    };
    container.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    // Start the journey through a portal: the suck-in overlay plays
    // the portal video fullscreen to its end, then the vortex ride
    // carries the walker to the sport (handleSuckDone → entering).
    // Once-guarded, like the old direct push.
    const startSuck = (portal) => {
      if (enteredRef.current || suckingRef.current || enteringRef.current) return;
      enteredRef.current = true;
      const v = new THREE.Vector3(portal.x, 2.6, portal.z).project(camera);
      const rect = {
        left: (v.x * 0.5 + 0.5) * container.clientWidth - 80,
        top: (-v.y * 0.5 + 0.5) * container.clientHeight - 80,
        width: 160,
        height: 160,
      };
      const program = { key: portal.key, title: portal.name, route: `/${portal.key}` };
      // Poster: the disc video's current frame, so the overlay opens on
      // the picture instead of black while its fresh <video> buffers.
      let poster = null;
      try {
        const dv = videoElsByKey[portal.key];
        if (dv && dv.readyState >= 2 && dv.videoWidth > 0) {
          const c = document.createElement('canvas');
          c.width = dv.videoWidth;
          c.height = dv.videoHeight;
          c.getContext('2d').drawImage(dv, 0, 0);
          poster = c.toDataURL('image/jpeg', 0.8);
        }
      } catch (e) { /* no poster — the overlay falls back to plain video */ }
      suckingRef.current = { program, rect, poster };
      setSucking({ program, rect, poster });
    };

    // Lit night sky: gradient dome + seeded stars replaces the flat
    // background colour. Moonlight + sky bounce light the textures.
    nightSkyDome(scene);
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const moon = new THREE.DirectionalLight(0xbfdbfe, 0.4);
    moon.position.set(30, 50, 20);
    scene.add(moon);
    // Warm south fill (the lava glow) so the stands' faces the walker
    // sees actually catch light — the moon sits high south-east and the
    // lava point lights are negligible at 23 m (1/r^2), so the stands'
    // outer faces were lit by ambient + hemi alone. See omega.js.
    const standFill = new THREE.DirectionalLight(OMEGA_STAND_FILL_COLOR, OMEGA_STAND_FILL_INTENSITY);
    standFill.position.set(...OMEGA_STAND_FILL_POS);
    standFill.target.position.set(...OMEGA_STAND_FILL_TARGET);
    scene.add(standFill);
    scene.add(standFill.target);
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1d5c2a, 0.35));

    // ---- Eternal lava (Merlin, Nov 29, 2026) ----
    // A huge lava plane under everything, dark crust with glowing
    // cracks (lavaMaps), its emissive pulsing slowly like the flow
    // breathing. The island and the path sit above it.
    const lavaTex = cachedMaps('lava', 0x1a7a, lavaMaps);
    lavaTex.map.repeat.set(24, 24);
    lavaTex.bumpMap.repeat.set(24, 24);
    const lavaMat = new THREE.MeshStandardMaterial({
      map: lavaTex.map, bumpMap: lavaTex.bumpMap, bumpScale: 0.5,
      emissiveMap: lavaTex.map, emissive: new THREE.Color('#ff5a00'),
      emissiveIntensity: 0.85, roughness: 0.9,
    });
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), lavaMat);
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = -0.6;
    scene.add(lava);
    // Lava bubbles: glowing discs on the lava ring around the island,
    // pulsing on their own phases.
    const bubbles = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      const r = 43 + (i % 3) * 6;
      const bubble = new THREE.Mesh(
        new THREE.CircleGeometry(0.5 + (i % 4) * 0.25, 12),
        new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.6, depthWrite: false })
      );
      bubble.rotation.x = -Math.PI / 2;
      bubble.position.set(Math.cos(a) * r, -0.55, Math.sin(a) * r);
      bubble.userData = { phase: i * 1.3, base: 0.5 + (i % 4) * 0.25 };
      scene.add(bubble);
      bubbles.push(bubble);
    }
    // Two warm lights over the lava near the path, so the crossing
    // reads hot (the trophy keeps its own gold light).
    for (const sx of [-1, 1]) {
      const lavaLight = new THREE.PointLight(0xff6a00, 1.4, 45);
      lavaLight.position.set(sx * 18, 4, 50);
      scene.add(lavaLight);
    }

    // ---- Island apron + cliff (the complex is an island now) ----
    // Dark volcanic rock from the track out to r 40, so the stands,
    // banners and towers stand on something; a stone lip at the edge
    // and a cliff skirt down to the lava.
    const stone = cachedMaps('stone', 0x5704e, stoneMaps);
    stone.map.repeat.set(8, 8);
    stone.bumpMap.repeat.set(8, 8);
    const apron = new THREE.Mesh(
      new THREE.CircleGeometry(OMEGA_ISLAND_R, 48),
      new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.4, roughness: 0.95, color: new THREE.Color(OMEGA_APRON_BRIGHTEN, OMEGA_APRON_BRIGHTEN, OMEGA_APRON_BRIGHTEN) })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.01;
    scene.add(apron);
    const lip = new THREE.Mesh(
      new THREE.RingGeometry(39.2, 40.6, 48),
      new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.4, roughness: 0.9, color: new THREE.Color(OMEGA_APRON_BRIGHTEN, OMEGA_APRON_BRIGHTEN, OMEGA_APRON_BRIGHTEN) })
    );
    lip.rotation.x = -Math.PI / 2;
    lip.position.y = 0.02;
    scene.add(lip);
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(OMEGA_ISLAND_R, OMEGA_ISLAND_R, 0.7, 48, 1, true),
      new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.4, roughness: 0.95, side: THREE.DoubleSide, color: new THREE.Color(OMEGA_APRON_BRIGHTEN, OMEGA_APRON_BRIGHTEN, OMEGA_APRON_BRIGHTEN) })
    );
    skirt.position.y = -0.3;
    scene.add(skirt);

    // ---- Stone path (Merlin: "stone oath" = stone path) ----
    // Crosses the lava from the spawn clearing (z 64) to the island's
    // south edge (z 38), then on to the podium. Edge stones + lava-light
    // strips along both sides, so the crossing reads at night.
    const pathMat = new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.5, roughness: 0.9 });
    wireComplexWrap(THREE, wrapLoaderEarly, pathMat, 'complex-stone-path');
    const path = new THREE.Mesh(
      new THREE.BoxGeometry(OMEGA_PATH_HALF_W * 2, 0.6, OMEGA_PATH_Z1 - OMEGA_PATH_Z0 + 2),
      pathMat
    );
    path.position.set(0, -0.3, (OMEGA_PATH_Z0 + OMEGA_PATH_Z1) / 2);
    scene.add(path);
    for (const sx of [-1, 1]) {
      for (let z = OMEGA_PATH_Z0 + 1; z <= OMEGA_PATH_Z1 - 1; z += 3) {
        const edgeStone = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.5, 0.9),
          new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.4, roughness: 0.9 })
        );
        edgeStone.position.set(sx * (OMEGA_PATH_HALF_W - 0.1), 0.25, z);
        scene.add(edgeStone);
      }
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.06, OMEGA_PATH_Z1 - OMEGA_PATH_Z0 + 1),
        new THREE.MeshBasicMaterial({ color: '#ff6a00' })
      );
      strip.position.set(sx * (OMEGA_PATH_HALF_W - 0.4), 0.03, (OMEGA_PATH_Z0 + OMEGA_PATH_Z1) / 2);
      scene.add(strip);
    }

    // ---- Stadium grass plaza (CGI grass: mow stripes + blade grain
    // baked into the texture — the old 8 flat stripe rings are gone,
    // the stripes live in the map now) ----
    const grass = cachedMaps('grass', 0x5a0cc4, grassMaps);
    grass.map.repeat.set(8, 8);
    grass.bumpMap.repeat.set(8, 8);
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(26, 48),
      new THREE.MeshStandardMaterial({ map: grass.map, bumpMap: grass.bumpMap, bumpScale: 0.6, roughness: 0.95 })
    );
    plaza.rotation.x = -Math.PI / 2;
    scene.add(plaza);

    // ---- Running track ring (textured terracotta, lane wear) ----
    const trackTex = cachedMaps('track', 0x7a4a1, trackMaps);
    trackTex.map.repeat.set(12, 1);
    trackTex.bumpMap.repeat.set(12, 1);
    const track = new THREE.Mesh(
      new THREE.RingGeometry(26, 31, 48),
      new THREE.MeshStandardMaterial({ map: trackTex.map, bumpMap: trackTex.bumpMap, bumpScale: 0.5, roughness: 0.9 })
    );
    track.rotation.x = -Math.PI / 2;
    track.position.y = 0.005;
    scene.add(track);
    // Lane lines
    for (const r of [27.2, 28.4, 29.6]) {
      const lane = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.06, r + 0.06, 48),
        new THREE.MeshBasicMaterial({ color: '#f8fafc' })
      );
      lane.rotation.x = -Math.PI / 2;
      lane.position.y = 0.01;
      scene.add(lane);
    }

    // ---- Crowd stands (bright speckle + south fill, Soccer Round fix) ----
    // The shared crowdMaps is near-black by design; the complex's stands
    // wear the brighter speckle (brightCrowdMaps) and the warm south fill
    // light — no colour multiplier (a 3.5x multiplier measured only ~2.5x
    // in the render and left the stands dark navy).
    const glowTex = radialGlowTexture();
    const crowd = cachedMaps('brightcrowd', 0xc0d, brightCrowdMaps);
    crowd.map.repeat.set(6, 1);
    crowd.bumpMap.repeat.set(6, 1);
    const standMat = new THREE.MeshStandardMaterial({ map: crowd.map, bumpMap: crowd.bumpMap, bumpScale: 0.4, roughness: 0.95 });
    // Stands split around the south gate (Dec 16): the south stand
    // used to sit dead across the stone-path entrance and the walker
    // passed through a solid crowd wall. Segments come from
    // omegaStandSegments(); colliders ride them in the frame loop.
    const wrapLoader = wrapLoaderEarly;
    for (const seg of omegaStandSegments()) {
      const sx = seg.x; const sz = seg.z;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(seg.len, 3.5, 4), standMat);
      stand.position.set(sx, 1.75, sz);
      stand.lookAt(0, 1.75, 0);
      scene.add(stand);
      const baseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
      wireComplexWrap(THREE, wrapLoader, baseMat, 'complex-stand-front');
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(seg.len, 0.6, 4.6), baseMat);
      standBase.position.set(sx, 0.3, sz);
      standBase.lookAt(0, 0.3, 0);
      scene.add(standBase);
    }
    // Gate arch over the path entrance: two stone pillars + lintel +
    // gold Omega, so the way in reads from the spawn. Opening is
    // OMEGA_GATE_HALF_W either side of the path centre line.
    const gateMat = new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.4, roughness: 0.85 });
    wireComplexWrap(THREE, wrapLoader, gateMat, 'complex-gate-stone');
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7, 1.4), gateMat);
      pillar.position.set(side * (OMEGA_GATE_HALF_W + 0.7), 3.5, OMEGA_STAND_R);
      scene.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 1.9), gateMat);
      cap.position.set(side * (OMEGA_GATE_HALF_W + 0.7), 7.2, OMEGA_STAND_R);
      scene.add(cap);
    }
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry((OMEGA_GATE_HALF_W + 1.4) * 2, 1.1, 1.5), gateMat);
    lintel.position.set(0, 7.9, OMEGA_STAND_R);
    scene.add(lintel);
    const gateOmega = new THREE.Sprite(new THREE.SpriteMaterial({
      map: omegaSpriteTexture('#ffd700'), transparent: true, depthWrite: false,
    }));
    gateOmega.scale.set(3.2, 3.2, 1);
    gateOmega.position.set(0, 9.6, OMEGA_STAND_R);
    scene.add(gateOmega);
    const gateGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xffd700, transparent: true, opacity: 0.3, depthWrite: false,
    }));
    gateGlow.scale.set(8, 8, 1);
    gateGlow.position.set(0, 8.4, OMEGA_STAND_R);
    scene.add(gateGlow);

    // ---- Floodlight towers (brushed steel + glow halos) ----
    const steel = cachedMaps('steel', 0x3e1, (seed) => metalMaps(seed, '#334155'));
    const headSteel = cachedMaps('headSteel', 0x3e2, (seed) => metalMaps(seed, '#1e293b'));
    const towerMat = new THREE.MeshStandardMaterial({ map: steel.map, bumpMap: steel.bumpMap, bumpScale: 0.3, roughness: 0.6, metalness: 0.6 });
    const headMat = new THREE.MeshStandardMaterial({ map: headSteel.map, bumpMap: headSteel.bumpMap, bumpScale: 0.3, roughness: 0.5, metalness: 0.5 });
    const coneMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const x = Math.cos(a) * 38;
      const z = Math.sin(a) * 38;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 22, 8), towerMat);
      tower.position.set(x, 11, z);
      scene.add(tower);
      const head = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 0.6), headMat);
      head.position.set(x, 22.5, z);
      head.lookAt(0, 0, 0);
      scene.add(head);
      // Light bank bulbs
      for (let b = 0; b < 6; b++) {
        const bulb = new THREE.Mesh(
          new THREE.CircleGeometry(0.28, 8),
          new THREE.MeshBasicMaterial({ color: '#fefce8' })
        );
        bulb.position.set(x + (b % 3 - 1) * 1.1, 22.5 + (Math.floor(b / 3) - 0.5) * 0.9, z);
        bulb.lookAt(0, 0, 0);
        scene.add(bulb);
      }
      // Halo glow at the head so the floodlights read lit, not just pale
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xfff7cc, transparent: true, opacity: 0.45, depthWrite: false,
      }));
      halo.scale.set(9, 9, 1);
      halo.position.set(x, 22.5, z);
      scene.add(halo);
      // Light cone
      const cone = new THREE.Mesh(new THREE.ConeGeometry(13, 24, 16, 1, true), coneMat);
      cone.position.set(x * 0.55, 11, z * 0.55);
      cone.lookAt(0, 0, 0);
      cone.rotateX(Math.PI / 2);
      scene.add(cone);
      const spot = new THREE.SpotLight(0xfff7cc, 1.2, 90, 0.5, 0.4);
      spot.position.set(x, 22.5, z);
      spot.target.position.set(0, 0, 0);
      scene.add(spot, spot.target);
    }

    // ---- Championship banners (woven fabric + gold chevron) ----
    const bannerColors = ['#1e40af', '#166534', '#92400e', '#7c2d12'];
    for (let i = 0; i < 8; i++) {
      // Half-step offset (omegaBannerPos): no banner on the walking line.
      const { x, z } = omegaBannerPos(i);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7, 6), towerMat);
      pole.position.set(x, 3.5, z);
      scene.add(pole);
      const bannerTex = cachedMaps(`banner-${i}`, 0xb444 + i, (seed) => bannerMaps(seed, bannerColors[i % 4]));
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(1.8, 3),
        new THREE.MeshStandardMaterial({ map: bannerTex.map, bumpMap: bannerTex.bumpMap, bumpScale: 0.3, roughness: 0.85, side: THREE.DoubleSide })
      );
      banner.position.set(x, 5, z);
      banner.lookAt(0, 5, 0);
      scene.add(banner);
      banner.userData.phase = i * 0.8;
      banner.userData.baseX = x;
      banner.userData.baseZ = z;
      (function keep(b) {
        b.userData.tick = (t) => {
          b.rotation.y = Math.sin(t * 1.4 + b.userData.phase) * 0.18;
        };
      })(banner);
      scene.userData['banner' + i] = banner;
    }

    // ---- Stepped stone podium + golden trophy centerpiece ----
    // The path leads UP to the podium: three stone tiers (r 5.5 / 4.0 /
    // 2.6 at 0.3 / 0.6 / 0.9) with the brushed-gold trophy on top.
    // The walker climbs the tiers via groundHeight (podiumHeight).
    const podiumStone = cachedMaps('podiumStone', 0x5704f, stoneMaps);
    podiumStone.map.repeat.set(2, 1);
    podiumStone.bumpMap.repeat.set(2, 1);
    const podiumSteps = [
      { r: 5.5, h: 0.3 },
      { r: 4.0, h: 0.6 },
      { r: 2.6, h: 0.9 },
    ];
    for (const s of podiumSteps) {
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(s.r, s.r, s.h, 24),
        new THREE.MeshStandardMaterial({ map: podiumStone.map, bumpMap: podiumStone.bumpMap, bumpScale: 0.5, roughness: 0.4, metalness: 0.3 })
      );
      tier.position.y = s.h / 2;
      scene.add(tier);
    }
    const gold = cachedMaps('gold', 0x601d, goldMaps);
    const trophyBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.8, 1.2, 20),
      new THREE.MeshStandardMaterial({ map: podiumStone.map, bumpMap: podiumStone.bumpMap, bumpScale: 0.5, roughness: 0.4, metalness: 0.3 })
    );
    trophyBase.position.y = 0.9 + 0.6;
    scene.add(trophyBase);
    const goldBand = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.09, 8, 24),
      new THREE.MeshStandardMaterial({ map: gold.map, metalness: 0.95, roughness: 0.2 })
    );
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 0.9 + 1.18;
    scene.add(goldBand);
    const goldMat = new THREE.MeshStandardMaterial({ map: gold.map, bumpMap: gold.bumpMap, bumpScale: 0.3, metalness: 0.95, roughness: 0.18 });
    const cup = new THREE.Group();
    const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.55, 2.2, 16), goldMat);
    cupBody.position.y = 1.6;
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 20), goldMat);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = 2.7;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.35, 1.2, 10),
      new THREE.MeshStandardMaterial({ map: gold.map, metalness: 0.9, roughness: 0.3 })
    );
    stem.position.y = 0.4;
    // Handles: half-tori opening toward the cup, one per side
    const handleGeo = new THREE.TorusGeometry(0.45, 0.08, 8, 16, Math.PI);
    const handleR = new THREE.Mesh(handleGeo, goldMat);
    handleR.position.set(1.08, 1.6, 0);
    handleR.rotation.z = -Math.PI / 2;
    const handleL = new THREE.Mesh(handleGeo, goldMat);
    handleL.position.set(-1.08, 1.6, 0);
    handleL.rotation.z = Math.PI / 2;
    cup.add(cupBody, cupRim, stem, handleR, handleL);
    cup.position.y = 0.9 + 1.2;
    scene.add(cup);
    const cupLight = new THREE.PointLight(0xffd700, 1.5, 20);
    cupLight.position.set(0, 0.9 + 5, 0);
    scene.add(cupLight);
    const trophyShadow = makeContactShadow(3.2, 0.35);
    trophyShadow.position.set(0, 0.92, 0);
    scene.add(trophyShadow);

    // ---- Floating sports balls (each wears its real panelled skin) ----
    const balls = [];
    const ballDefs = [
      { r: 0.5, maps: soccerBallMaps, seed: 0xba11, y: 6 },   // soccer
      { r: 0.35, maps: tennisBallMaps, seed: 0x7e44a, y: 7.5 }, // tennis
      { r: 0.4, maps: basketballMaps, seed: 0xba5e, y: 5 },    // basketball
      { r: 0.3, maps: tableBallMaps, seed: 0x7a1e, y: 8.5 },  // baseball-ish white
    ];
    ballDefs.forEach((bd, i) => {
      const ballTex = cachedMaps(`hub-ball-${i}`, bd.seed, bd.maps);
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(bd.r, 14, 12),
        new THREE.MeshStandardMaterial({ map: ballTex.map, bumpMap: ballTex.bumpMap, bumpScale: 0.4, roughness: 0.45 })
      );
      const a = (i / ballDefs.length) * Math.PI * 2;
      ball.position.set(Math.cos(a) * 8, bd.y, Math.sin(a) * 8);
      ball.userData = { baseY: bd.y, phase: i * 1.7, orbitR: 8, speed: 0.25 + i * 0.06 };
      scene.add(ball);
      balls.push(ball);
    });

    // ---- Steam (Merlin: "make it steamy and hot") ----
    // Warm puffs rising off the lava ring and along the path edges —
    // slow rise, fade in and out, loop forever. Steam is silent in
    // reality, so it carries no sound of its own.
    const steamSprites = [];
    for (let i = 0; i < 44; i++) {
      const onPath = i >= 30;
      let x; let z;
      if (onPath) {
        const side = i % 2 === 0 ? -1 : 1;
        x = side * (4.2 + (i % 3) * 0.9);
        z = 40 + ((i * 7) % 22);
      } else {
        const a = (i / 30) * Math.PI * 2 + 0.2;
        const r = 42 + (i % 4) * 4;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
      }
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xe7e5e4, transparent: true, opacity: 0, depthWrite: false,
      }));
      puff.position.set(x, 0, z);
      puff.userData = {
        rise: 5 + (i % 5),
        phase: (i * 0.37) % 1,
        maxY: 6 + (i % 4) * 1.5,
        baseScale: 2.5 + (i % 3),
      };
      scene.add(puff);
      steamSprites.push(puff);
    }

    // ---- Sport portals: OMEGA marks on stone pedestals ----
    // Each portal carries the SAME video as that sport's portal-menu
    // video (/videos/portals/<key>.mp4 — the Concourse reads the same
    // files). The portal's mark is a billboarded Ω in one of the five
    // omega colours (gold, silver, deep blood red, ocean blue,
    // magenta), floating in front of the video disc on a thin rim in
    // the same colour; the sport's name hovers over it on a sprite.
    // Videos rest PAUSED and only play when you walk up to them
    // (within 10 m); walking away past 12 m pauses them again.
    // Walking through a portal (or tapping it) plays its video to
    // the end fullscreen, then the usual transportation system
    // carries you to the sport. Videos load one at a time in ring
    // order (the Concourse sequential-load pattern) so twelve videos
    // never hit the network at once; until a video is ready — or if
    // it errors — the disc wears a poster fallback and the portal
    // still enters the sport.
    const portals = [];
    // Reused vector for the name-pill header fade (per-frame projection).
    const labelTopV = new THREE.Vector3();
    const portalDiscs = {};
    const videoState = {}; // key -> { src, ready, errored, playing }
    const videoElsByKey = {};
    for (let si = 0; si < SPORTS.length; si++) {
      const sport = SPORTS[si];
      const omegaColor = omegaColorForIndex(si);
      const a = (sport.angle * Math.PI) / 180;
      const x = Math.cos(a) * 17;
      const z = Math.sin(a) * 17;
      // Thin omega-colour rim (the portal's frame) + video disc.
      const rimTex = cachedMaps(`portal-${sport.key}`, 0x9047 + sport.angle, (seed) => portalRingMaps(seed, omegaColor));
      const rim = new THREE.Mesh(
        new THREE.RingGeometry(1.85, 2.06, 32),
        new THREE.MeshStandardMaterial({
          map: rimTex.map, bumpMap: rimTex.bumpMap, bumpScale: 0.3,
          roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide,
          emissive: new THREE.Color(omegaColor), emissiveIntensity: 0.5,
        })
      );
      rim.position.set(x, 2.6, z);
      rim.lookAt(0, 2.6, 0);
      scene.add(rim);
      // Video disc inside the rim (faces the plaza, like the rim).
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1.85, 32),
        new THREE.MeshBasicMaterial({ map: fallbackFaceTexture(sport) })
      );
      disc.position.set(x, 2.6, z);
      disc.lookAt(0, 2.6, 0);
      scene.add(disc);
      portalDiscs[sport.key] = disc;
      videoState[sport.key] = { src: `/videos/portals/${sport.key}.mp4`, ready: false, errored: false, playing: false };
      // The omega symbol: a billboarded Ω in front of the disc, so it
      // rotates to follow the user's screen.
      const omega = new THREE.Sprite(new THREE.SpriteMaterial({
        map: omegaSpriteTexture(omegaColor), transparent: true, depthWrite: false,
      }));
      omega.scale.set(OMEGA_GLYPH_SIZE, OMEGA_GLYPH_SIZE, 1);
      const toward = Math.hypot(x, z) || 1;
      omega.position.set(x - (x / toward) * 0.9, 2.6, z - (z / toward) * 0.9);
      scene.add(omega);
      // Halo behind the portal so each one glows in its omega colour
      const ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: new THREE.Color(omegaColor), transparent: true, opacity: 0.22, depthWrite: false,
      }));
      ringGlow.scale.set(7, 7, 1);
      ringGlow.position.set(x, 2.6, z);
      scene.add(ringGlow);
      // The sport's name, hovering over the portal.
      const label = new THREE.Sprite(new THREE.SpriteMaterial({
        map: nameSpriteTexture(sport), transparent: true, depthWrite: false,
      }));
      label.scale.set(OMEGA_LABEL_W, OMEGA_LABEL_H, 1);
      label.position.set(x, 5.4, z);
      scene.add(label);
      // Stone pedestal with white chalk ring
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.9, 0.5, 16),
        new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.4, roughness: 0.9 })
      );
      ped.position.set(x, 0.25, z);
      scene.add(ped);
      const chalk = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.85, 24), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
      chalk.rotation.x = -Math.PI / 2;
      chalk.position.set(x, 0.51, z);
      scene.add(chalk);
      portals.push({ ...sport, x, z, mesh: rim, disc, omega, omegaColor, label });
    }

    // Sequential video load (Concourse pattern): one face at a time,
    // per-video timeout so one slow file never stalls the rest.
    // A video is NOT played on load — it rests paused until the
    // walker comes within 10 m of its portal.
    let queueStopped = false;
    let queueIdx = 0;
    const videoEls = [];
    const loadNextVideo = () => {
      if (queueStopped || queueIdx >= SPORTS.length) return;
      const sport = SPORTS[queueIdx++];
      if (!portalHasVideo(sport.key)) { loadNextVideo(); return; }
      const video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      videoEls.push(video);
      videoElsByKey[sport.key] = video;
      let settled = false;
      const settle = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (ok) {
          videoState[sport.key].ready = true;
          const tex = new THREE.VideoTexture(video);
          tex.colorSpace = THREE.SRGBColorSpace;
          const disc = portalDiscs[sport.key];
          if (disc) {
            disc.material.map = tex;
            disc.material.needsUpdate = true;
            disc.userData.videoTex = tex;
            disc.userData.video = video;
          }
          // Rest paused: the first frame is the poster's face until
          // the walker comes close (proximity play in the frame loop).
        } else {
          videoState[sport.key].errored = true;
        }
        loadNextVideo();
      };
      const timer = setTimeout(() => settle(false), VIDEO_LOAD_TIMEOUT_MS);
      video.addEventListener('canplay', () => settle(true), { once: true });
      video.addEventListener('error', () => settle(false), { once: true });
      video.src = `/videos/portals/${sport.key}.mp4`; // src alone starts the load (the Concourse pattern has no load() call; an explicit load() aborts the in-flight src-triggered request -> ERR_ABORTED)
    };
    loadNextVideo();

    // ---- Click / tap to enter (a look-drag is not a tap: the click
    // is ignored when the pointer moved more than 10 px) ----
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let downPos = null;
    const onPointerDown = (e) => { downPos = { x: e.clientX, y: e.clientY }; };
    const onClick = (e) => {
      if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 10) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const targets = [];
      for (const p of portals) targets.push(p.mesh, p.disc, p.omega);
      const hits = raycaster.intersectObjects(targets);
      if (hits.length) {
        const portal = portals.find((p) => p.mesh === hits[0].object || p.disc === hits[0].object || p.omega === hits[0].object);
        if (portal) {
          suppressedRef.current = null; // an explicit tap re-arms the ring
          startSuck(portal);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let cancelled = false;

    // Debug handle (?debug=1 only): walker position, per-ring video
    // state, whether a sport was entered, lava respawns, and a
    // teleport so the probe can test ring entry without walking the
    // whole island. Never affects normal play.
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1') {
      window.__sportsComplexDebug = {
        walker: () => ({ x: walker.pos.x, z: walker.pos.z, yaw: walker.yaw }),
        videos: () => SPORTS.map((s) => ({ key: s.key, ...videoState[s.key], currentTime: videoElsByKey[s.key] ? videoElsByKey[s.key].currentTime : null })),
        entered: () => enteredRef.current,
        sucking: () => (suckingRef.current ? suckingRef.current.program.key : null),
        entering: () => (enteringRef.current ? enteringRef.current.key : null),
        lavaRespawns: () => lavaRespawnsRef.current,
        onSafeGround: (x, z) => isOnSafeGround(x, z),
        omegaColors: () => SPORTS.map((s, i) => ({ key: s.key, omega: omegaColorForIndex(i) })),
        // Per-portal label fade state (probe): opacity + projected top px.
        labelState: () => portals.map((p) => {
          const topV = new THREE.Vector3(p.x, 5.4 + (p.label ? p.label.scale.y / 2 : 0), p.z).project(camera);
          return { key: p.key, opacity: p.label ? +p.label.material.opacity.toFixed(3) : null, topPx: Math.round(((1 - topV.y) / 2) * container.clientHeight) };
        }),
        teleport: (x, z, yaw) => {
          walker.pos.x = x;
          walker.pos.z = z;
          if (typeof yaw === 'number') walker.yaw = yaw;
        },
      };
      window.__sportsComplexAudio = lavaAudio;
    }

    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!readyRef.current) {
        readyRef.current = true;
        setReady(true);
      }
      const t = now * 0.001;
      // Walk (universal controls): joystick + WASD + drag-look.
      // Frozen while the suck-in or the vortex ride is up.
      if (!suckingRef.current && !enteringRef.current) {
        const fwd = (keys.state.fwd || 0) + joy.fwd;
        const strafe = (keys.state.strafe || 0) + joy.strafe;
        stepWalker(walker, { fwd, strafe, sprint: !!keys.state.sprint, jump: keys.consumeJump() }, dt, {
          speed: 10,
          groundHeight: (x, z) => podiumHeight(x, z),
          colliders: [
            { x: 0, z: 0, r: 2.9 },
            ...portals.map((p) => ({ x: p.x, z: p.z, r: 2 })),
            ...omegaStandColliders(),
            { x: -(OMEGA_GATE_HALF_W + 0.7), z: OMEGA_STAND_R, r: 1.1 },
            { x: OMEGA_GATE_HALF_W + 0.7, z: OMEGA_STAND_R, r: 1.1 },
          ],
          bounds: { max: WALK_BOUND },
          snapY: true,
          eye: WALK_EYE,
        });
      }
      const cam = walkerCamera(walker, { eye: WALK_EYE, groundHeight: (x, z) => podiumHeight(x, z) });
      camera.position.set(cam.x, cam.y, cam.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = walker.yaw;
      camera.rotation.x = walker.pitch;
      // Falling in the lava sends you back to the edge of the stone
      // path — the spawn. (Safe ground = the island disc or the path.)
      if (!isOnSafeGround(walker.pos.x, walker.pos.z)) {
        walker.pos.x = SPAWN.x;
        walker.pos.z = SPAWN.z;
        walker.jumpY = 0;
        walker.jumpV = 0;
        walker.grounded = true;
        lavaRespawnsRef.current += 1;
        lavaAudio.splash();
        setLavaToast('Lava! You respawn at the stone path — nothing lost. Walk back in through the gate.');
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setLavaToast(null), 4000);
      }
      // Proximity videos: play when the walker comes close, pause
      // when they walk away (hysteresis, so it never flutters).
      // Name pill + Omega glyph: billboarded, so up close they swallow
      // the header (seen on Merlin's phone: the Tennis pill covered
      // "Ω OMEGA OLYMPIA'S"). Scale both down as the walker closes in.
      for (const p of portals) {
        const d = Math.hypot(walker.pos.x - p.x, walker.pos.z - p.z);
        const pillS = omegaPillScale(d);
        if (p.label) p.label.scale.set(OMEGA_LABEL_W * pillS, OMEGA_LABEL_H * pillS, 1);
        if (p.omega) p.omega.scale.set(OMEGA_GLYPH_SIZE * pillS, OMEGA_GLYPH_SIZE * pillS, 1);
        // Name-pill header fade: the scale cap alone cannot keep the
        // label off the DOM header at ~8 m, so the label fades out
        // while its projected top would cover the header (the Ω glyph
        // never reaches the header, so it never fades).
        if (p.label) {
          labelTopV.set(p.x, 5.4 + (OMEGA_LABEL_H * pillS) / 2, p.z).project(camera);
          p.label.material.opacity = omegaLabelOpacity(((1 - labelTopV.y) / 2) * container.clientHeight)
            * omegaLabelDistanceOpacity(d);
        }
        const st = videoState[p.key];
        const v = videoElsByKey[p.key];
        if (!st || !st.ready || st.errored || !v) continue;
        if (d < OMEGA_VIDEO_PLAY_DIST && v.paused) {
          v.play().catch(() => {});
          st.playing = true;
        } else if (d > OMEGA_VIDEO_PAUSE_DIST && !v.paused) {
          v.pause();
          st.playing = false;
        }
      }
      // Walk through a portal to enter its sport.
      if (!enteredRef.current && !suckingRef.current && !enteringRef.current && Date.now() > portalGraceUntilRef.current) {
        for (const p of portals) {
          const d = Math.hypot(walker.pos.x - p.x, walker.pos.z - p.z);
          if (suppressedRef.current && suppressedRef.current.key === p.key) {
            if (d > OMEGA_REARM_DIST) suppressedRef.current = null;
            continue;
          }
          if (d < RING_ENTER_DIST) {
            startSuck(p);
            break;
          }
        }
      }
      portals.forEach((p, i) => {
        const s = 1 + Math.sin(t * 3 + i) * 0.06;
        p.mesh.scale.set(s, s, s);
      });
      // Lava breathing: slow scroll + pulsing glow.
      lavaTex.map.offset.x = t * 0.005;
      lavaTex.map.offset.y = t * 0.003;
      lavaMat.emissiveIntensity = 0.85 + Math.sin(t * 0.7) * 0.2;
      bubbles.forEach((b) => {
        const ph = t * 1.3 + b.userData.phase;
        const s = 1 + Math.sin(ph) * 0.4;
        b.scale.set(s, s, 1);
        b.material.opacity = 0.4 + Math.sin(ph) * 0.3;
      });
      // Steam: rise, fade in and out, loop.
      steamSprites.forEach((puff) => {
        const u = puff.userData;
        const age = ((t / u.rise) + u.phase) % 1;
        puff.position.y = age * u.maxY;
        puff.material.opacity = 0.28 * Math.sin(age * Math.PI);
        const sc = u.baseScale * (1 + age * 1.2);
        puff.scale.set(sc, sc, 1);
      });
      cup.rotation.y = t * 0.8;
      balls.forEach((b) => {
        const u = b.userData;
        const a = t * u.speed + u.phase;
        b.position.x = Math.cos(a) * u.orbitR;
        b.position.z = Math.sin(a) * u.orbitR;
        b.position.y = u.baseY + Math.sin(t * 2 + u.phase) * 0.5;
        b.rotation.x = t * 2;
      });
      for (let i = 0; i < 8; i++) {
        const banner = scene.userData['banner' + i];
        if (banner && banner.userData.tick) banner.userData.tick(t);
      }
      droneSwarm.update(dt, walker);
renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      queueStopped = true;
      detachLook();
      keys.detach();
      container.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      lavaAudio.dispose();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      for (const v of videoEls) { v.pause(); v.removeAttribute('src'); v.load(); }
      if (typeof window !== 'undefined' && window.__sportsComplexDebug) delete window.__sportsComplexDebug;
      if (typeof window !== 'undefined' && window.__sportsComplexAudio) delete window.__sportsComplexAudio;
      // Free scene resources (geometry, materials, textures) — renderer.dispose()
      // alone does not release them, and this page mounts fresh on each visit.
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);


  // Spawn persistence + return-to-base: resume where you left on
  // the island; BASE is the stone-path spawn. A restore near a
  // portal ring gets a grace window so it never sucks you in
  // before you have seen where you landed.
  useWorldPersistence({
    key: 'sports-complex', route: '/sports-complex', label: 'Sports Complex path',
    base: { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0 },
    canReturn: () => !!walkerRef.current && !suckingRef.current && !enteringRef.current,
    getPose: () => {
      const w = walkerRef.current;
      return w
        ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0 };
    },
    setPose: (pose) => {
      const w = walkerRef.current;
      if (!w) return;
      w.pos.x = pose.x; w.pos.z = pose.z; w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
      w.jumpY = 0; w.jumpV = 0; w.grounded = true;
      portalGraceUntilRef.current = Date.now() + 3000;
    },
  });

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#160a05', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', touchAction: 'none' }}>
      <style>{`.hub-btn { transition: transform 120ms ease, opacity 120ms ease; } .hub-btn:active { transform: scale(0.94); opacity: 0.8; }`}</style>
      {!ready && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#160a05', pointerEvents: 'none' }}>
          <div style={{ color: '#e2e8f0', fontSize: 14, background: 'rgba(15,23,42,0.85)', padding: '10px 20px', borderRadius: 999, border: '1px solid rgba(251,191,36,0.35)' }}>
            🔥 Lighting the lava…
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ fontWeight: 800, fontSize: 18, background: 'linear-gradient(180deg,#fde68a,#f59e0b 55%,#b45309)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{"Ω OMEGA OLYMPIA'S"}</div>
        <OrbButton fn="leave" href="/" accent={ACCENT} ariaLabel="Leave" style={{ pointerEvents: 'auto', marginRight: 64 }}>
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
      {/* Fullscreen orb — the very top right (circle-orb law). */}
      
      {/* Hint pill — fades after 5 s (universal controls timing).
          Sits below the header row so it never covers the title. */}
      {hintShown && (
        <div role="status"
          style={{
            position: 'absolute', left: '50%', top: 56, transform: 'translateX(-50%)',
            zIndex: 8, maxWidth: 'calc(100% - 130px)', textAlign: 'center',
            background: 'rgba(0,0,0,0.65)', border: `1px solid ${ACCENT}`,
            borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5,
            color: '#fff', whiteSpace: 'normal', lineHeight: 1.35,
            opacity: hintFading ? 0 : 1, transition: 'opacity 500ms ease',
            pointerEvents: 'none',
          }}>
          Walk the stone path — through a glowing Ω to enter a sport
        </div>
      )}
      {/* Lava toast — shown when the lava claims the walker. */}
      {lavaToast && (
        <div role="status"
          style={{
            position: 'absolute', left: '50%', top: 96, transform: 'translateX(-50%)',
            zIndex: 8, maxWidth: 'calc(100% - 130px)', textAlign: 'center',
            background: 'rgba(69,10,10,0.85)', border: '1px solid #ef4444',
            borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5,
            color: '#fff', whiteSpace: 'normal', lineHeight: 1.35,
            pointerEvents: 'none',
          }}>
          {lavaToast}
        </div>
      )}
      {/* INFO orb — all page information behind it, 7 s (Dec 16). */}
      <OrbButton fn="info" accent={ACCENT} ariaLabel="About this place"
        onClick={showInfo}
        style={{ position: 'absolute', right: 14, top: 148, zIndex: 9, pointerEvents: 'auto' }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>
      {infoShown && (
        <div role="status" style={{
          position: 'absolute', left: '50%', top: 96, transform: 'translateX(-50%)',
          zIndex: 8, width: 'min(340px, calc(100% - 150px))', textAlign: 'center',
          background: 'rgba(0,0,0,0.72)', border: `1px solid ${ACCENT}`,
          borderRadius: 16, padding: '10px 14px', fontSize: 13, lineHeight: 1.45,
          color: '#fff', pointerEvents: 'none',
        }}>
          Walk the stone path, through the gate arch, into Omega Olympia's.
          Each glowing Ω is a sport — walk through it or tap it to enter.
          Fall in the lava and you respawn at the stone path, nothing lost.
          Drag to look, joystick to walk.
        </div>
      )}
      {/* Joystick — fixed bottom-left (universal walking controls). */}
      <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
        <ControlsCore world="sports-complex" accent={ACCENT} onMove={(x, y) => { joyRef.current.strafe = x; joyRef.current.fwd = y; }} />
      </div>
      {/* The usual transportation system: suck into the portal video,
          then the vortex ride, then the sport. No skip button. */}
      {sucking && (
        <PortalSuckOverlay
          program={sucking.program}
          fromRect={sucking.rect}
          poster={sucking.poster}
          onDone={handleSuckDone}
          onCancel={handleSuckCancel}
        />
      )}
      {entering && (
        <PortalEnterOverlay
          program={entering}
          onDone={() => { routerRef.current.push(`/${entering.key}`); }}
        />
      )}
    </div>
  );
}
