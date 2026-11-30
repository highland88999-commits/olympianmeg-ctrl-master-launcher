// app/sports-complex/page.jsx — Olympus Sports Complex (Merlin, 2026-10-31).
//
// A WALKING experience (Merlin, 2026-11-29): you walk the plaza on foot
// with the universal walking controls and the RINGS are the portals —
// each ring carries the SAME video as that sport's portal-menu video
// (/videos/portals/<key>.mp4, lib/portal-videos.js), the sport's name
// hovers over its ring, and walking through a ring (or tapping it)
// takes you into the sport. The left-side sport list is gone.
//
// Wrapped in sports graphics: stadium floodlights with light cones,
// a running track ring, championship banners, floating sports balls,
// and a golden trophy centerpiece. Portals to every sport.
//
// CGI (2026-11-28, sweep wave 1): the hub was the last fully flat-colour
// sports scene — flat grass plaza, flat track, flat gold trophy, flat
// tori portals, flat night background. Every hero piece now wears a
// seeded procedural coat from lib/sports/cgi.js (the same kit the sports
// games already use): textured grass plaza, textured track, brushed-gold
// trophy with real handles, woven banners, taped portal rings, panelled
// balls, crowd stands, and a starry night-sky dome. No trophy GLB exists
// in public/models/sports/ (players only), so the trophy stays procedural
// but properly modelled and textured. Visual only — portal positions,
// angles, hitboxes, camera path, controls and rules are unchanged.

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useRouter } from 'next/navigation';
import WalkJoystick from '@/components/world/WalkJoystick';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useRadio } from '@/components/radio/RadioProvider';
import { createWalker, stepWalker, applyLook, walkerCamera } from '@/lib/world/walk-controls';
import { createKeyInput, attachDragLook } from '@/lib/world/walk-input';
import { CONTROLS_HINT_FADE_MS, CONTROLS_HINT_FADE_OUT_MS } from '@/lib/world/controls-core';
import { portalHasVideo } from '@/lib/portal-videos';
import {
  cachedMaps, grassMaps, trackMaps, stoneMaps, metalMaps, goldMaps,
  bannerMaps, portalRingMaps, crowdMaps, soccerBallMaps, volleyballMaps,
  basketballMaps, tennisBallMaps, tableBallMaps,
  nightSkyDome, radialGlowTexture, makeContactShadow,
} from '@/lib/sports/cgi.js';

const SPORTS = [
  { key: 'volleyball', name: 'Volleyball', icon: '🏐', color: '#0284c7', angle: 0 },
  { key: 'hockey', name: 'Hockey', icon: '🏒', color: '#3b82f6', angle: 45 },
  { key: 'soccer', name: 'Soccer', icon: '⚽', color: '#16a34a', angle: 90 },
  { key: 'tennis', name: 'Tennis', icon: '🎾', color: '#ccff00', angle: 135 },
  { key: 'table-tennis', name: 'Table Tennis', icon: '🏓', color: '#f97316', angle: 180 },
  { key: 'run-it-straight', name: 'Run It Straight', icon: '💥', color: '#ef4444', angle: 225 },
  { key: 'dodgeball', name: 'Dodgeball', icon: '🤾', color: '#f59e0b', angle: 270 },
  { key: 'beer-pong', name: 'Beer Pong', icon: '🍺', color: '#fbbf24', angle: 315 },
];

// Walk bounds + eye: the universal walking controls (lib/world).
// Plaza radius 26, track out to 31, stands at 36 — the walker stays
// inside 32 so they never walk through a stand. Eye 1.6 like the
// training ground, so the rings (centre y 2.6) sit nicely in frame.
const WALK_BOUND = 32;
const WALK_EYE = 1.6;
const SPAWN = { x: 0, z: 24, yaw: 0 }; // south edge, facing the trophy
const RING_ENTER_DIST = 2.2; // walk this close to a ring's foot to enter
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

// The sport's name, hovering over its ring: white text on a pill in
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

export default function SportsComplexPage() {
  const containerRef = useRef(null);
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const joyRef = useRef({ fwd: 0, strafe: 0 });
  const radio = useRadio();
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hintShown, setHintShown] = useState(true);
  const [hintFading, setHintFading] = useState(false);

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
    scene.fog = new THREE.Fog('#060d18', 60, 160);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 400);

    // The walker (universal walking controls, lib/world — the same
    // primitives the training ground uses; no per-world control copy).
    const walker = createWalker({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw });
    const joy = joyRef.current;
    const keys = createKeyInput();
    keys.attach();
    const detachLook = attachDragLook(renderer.domElement, {
      onLook: (dx, dy) => applyLook(walker, dx, dy),
    });
    const enteredRef = { current: false };
    const enterSport = (key) => {
      if (enteredRef.current) return;
      enteredRef.current = true;
      routerRef.current.push(`/${key}`);
    };

    // Lit night sky: gradient dome + seeded stars replaces the flat
    // background colour. Moonlight + sky bounce light the textures.
    nightSkyDome(scene);
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const moon = new THREE.DirectionalLight(0xbfdbfe, 0.4);
    moon.position.set(30, 50, 20);
    scene.add(moon);
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1d5c2a, 0.35));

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

    // ---- Crowd stands (seeded crowd speckle, same kit as soccer) ----
    const crowd = cachedMaps('crowd', 0xc0d, crowdMaps);
    crowd.map.repeat.set(6, 1);
    crowd.bumpMap.repeat.set(6, 1);
    const standMat = new THREE.MeshStandardMaterial({ map: crowd.map, bumpMap: crowd.bumpMap, bumpScale: 0.4, roughness: 0.95 });
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(30, 3.5, 4), standMat);
      stand.position.set(Math.cos(a) * 36, 1.75, Math.sin(a) * 36);
      stand.lookAt(0, 1.75, 0);
      scene.add(stand);
      const standBase = new THREE.Mesh(
        new THREE.BoxGeometry(30, 0.6, 4.6),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 })
      );
      standBase.position.set(Math.cos(a) * 36, 0.3, Math.sin(a) * 36);
      standBase.lookAt(0, 0.3, 0);
      scene.add(standBase);
    }

    // ---- Floodlight towers (brushed steel + glow halos) ----
    const steel = cachedMaps('steel', 0x3e1, (seed) => metalMaps(seed, '#334155'));
    const headSteel = cachedMaps('headSteel', 0x3e2, (seed) => metalMaps(seed, '#1e293b'));
    const towerMat = new THREE.MeshStandardMaterial({ map: steel.map, bumpMap: steel.bumpMap, bumpScale: 0.3, roughness: 0.6, metalness: 0.6 });
    const headMat = new THREE.MeshStandardMaterial({ map: headSteel.map, bumpMap: headSteel.bumpMap, bumpScale: 0.3, roughness: 0.5, metalness: 0.5 });
    const coneMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
    const glowTex = radialGlowTexture();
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
      const a = (i / 8) * Math.PI * 2;
      const x = Math.cos(a) * 33;
      const z = Math.sin(a) * 33;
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

    // ---- Golden trophy centerpiece (brushed gold + stone plinth,
    // real handles — no trophy GLB exists, so this is the modelled one) ----
    const stone = cachedMaps('stone', 0x5704e, stoneMaps);
    stone.map.repeat.set(2, 1);
    stone.bumpMap.repeat.set(2, 1);
    const gold = cachedMaps('gold', 0x601d, goldMaps);
    const trophyBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.8, 1.2, 20),
      new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.5, roughness: 0.4, metalness: 0.3 })
    );
    trophyBase.position.y = 0.6;
    scene.add(trophyBase);
    const goldBand = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.09, 8, 24),
      new THREE.MeshStandardMaterial({ map: gold.map, metalness: 0.95, roughness: 0.2 })
    );
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 1.18;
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
    cup.position.y = 1.2;
    scene.add(cup);
    const cupLight = new THREE.PointLight(0xffd700, 1.5, 20);
    cupLight.position.set(0, 5, 0);
    scene.add(cupLight);
    const trophyShadow = makeContactShadow(3.2, 0.35);
    trophyShadow.position.set(0, 0.02, 0);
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

    // ---- Sport portals: VIDEO rings on stone pedestals ----
    // Each ring carries the SAME video as that sport's portal-menu
    // video (/videos/portals/<key>.mp4 — the Concourse reads the same
    // files). The video plays on a disc inside the torus; the sport's
    // name hovers over the ring on a sprite. Videos load one at a
    // time in ring order (the Concourse sequential-load pattern) so
    // eight videos never hit the network at once; until a video is
    // ready — or if it errors — the disc wears a poster fallback and
    // the ring still enters the sport.
    const portals = [];
    const portalDiscs = {};
    const videoState = {}; // key -> { src, ready, errored }
    for (const sport of SPORTS) {
      const a = (sport.angle * Math.PI) / 180;
      const x = Math.cos(a) * 17;
      const z = Math.sin(a) * 17;
      const ringTex = cachedMaps(`portal-${sport.key}`, 0x9047 + sport.angle, (seed) => portalRingMaps(seed, sport.color));
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2, 0.28, 10, 28),
        new THREE.MeshStandardMaterial({
          map: ringTex.map, bumpMap: ringTex.bumpMap, bumpScale: 0.3,
          roughness: 0.35, metalness: 0.1,
          emissive: new THREE.Color(sport.color), emissiveIntensity: 0.35,
        })
      );
      ring.position.set(x, 2.6, z);
      ring.lookAt(0, 2.6, 0);
      scene.add(ring);
      // Video disc inside the ring (faces the plaza, like the ring).
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1.85, 32),
        new THREE.MeshBasicMaterial({ map: fallbackFaceTexture(sport) })
      );
      disc.position.set(x, 2.6, z);
      disc.lookAt(0, 2.6, 0);
      scene.add(disc);
      portalDiscs[sport.key] = disc;
      videoState[sport.key] = { src: `/videos/portals/${sport.key}.mp4`, ready: false, errored: false };
      // Halo behind the ring so each portal glows in its sport colour
      const ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: new THREE.Color(sport.color), transparent: true, opacity: 0.22, depthWrite: false,
      }));
      ringGlow.scale.set(7, 7, 1);
      ringGlow.position.set(x, 2.6, z);
      scene.add(ringGlow);
      // The sport's name, hovering over the ring.
      const label = new THREE.Sprite(new THREE.SpriteMaterial({
        map: nameSpriteTexture(sport), transparent: true, depthWrite: false,
      }));
      label.scale.set(6, 1.125, 1);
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
      portals.push({ ...sport, x, z, mesh: ring, disc });
    }

    // Sequential video load (Concourse pattern): one face at a time,
    // per-video timeout so one slow file never stalls the rest.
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
          video.play().catch(() => {});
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
      for (const p of portals) targets.push(p.mesh, p.disc);
      const hits = raycaster.intersectObjects(targets);
      if (hits.length) {
        const portal = portals.find((p) => p.mesh === hits[0].object || p.disc === hits[0].object);
        if (portal) enterSport(portal.key);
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
    // state, whether a sport was entered, and a teleport so the probe
    // can test ring entry without walking the whole plaza. Never
    // affects normal play.
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1') {
      window.__sportsComplexDebug = {
        walker: () => ({ x: walker.pos.x, z: walker.pos.z, yaw: walker.yaw }),
        videos: () => SPORTS.map((s) => ({ key: s.key, ...videoState[s.key] })),
        entered: () => enteredRef.current,
        teleport: (x, z, yaw) => {
          walker.pos.x = x;
          walker.pos.z = z;
          if (typeof yaw === 'number') walker.yaw = yaw;
        },
      };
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
      const fwd = (keys.state.fwd || 0) + joy.fwd;
      const strafe = (keys.state.strafe || 0) + joy.strafe;
      stepWalker(walker, { fwd, strafe, sprint: !!keys.state.sprint, jump: keys.consumeJump() }, dt, {
        speed: 10,
        groundHeight: () => 0,
        colliders: [{ x: 0, z: 0, r: 3 }, ...portals.map((p) => ({ x: p.x, z: p.z, r: 2 }))],
        bounds: { max: WALK_BOUND },
        snapY: true,
        eye: WALK_EYE,
      });
      const cam = walkerCamera(walker, { eye: WALK_EYE });
      camera.position.set(cam.x, cam.y, cam.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = walker.yaw;
      camera.rotation.x = walker.pitch;
      // Walk through a ring to enter its sport.
      if (!enteredRef.current) {
        for (const p of portals) {
          if (Math.hypot(walker.pos.x - p.x, walker.pos.z - p.z) < RING_ENTER_DIST) {
            enterSport(p.key);
            break;
          }
        }
      }
      portals.forEach((p, i) => {
        const s = 1 + Math.sin(t * 3 + i) * 0.06;
        p.mesh.scale.set(s, s, s);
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
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      queueStopped = true;
      detachLook();
      keys.detach();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      for (const v of videoEls) { v.pause(); v.removeAttribute('src'); v.load(); }
      if (typeof window !== 'undefined' && window.__sportsComplexDebug) delete window.__sportsComplexDebug;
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

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#060d18' }}>
      <style>{`.hub-btn { transition: transform 120ms ease, opacity 120ms ease; } .hub-btn:active { transform: scale(0.94); opacity: 0.8; }`}</style>
      {!ready && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#060d18', pointerEvents: 'none' }}>
          <div style={{ color: '#e2e8f0', fontSize: 14, background: 'rgba(15,23,42,0.85)', padding: '10px 20px', borderRadius: 999, border: '1px solid rgba(59,130,246,0.35)' }}>
            🏟️ Warming up the stadium…
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18 }}>🏟️ SPORTS COMPLEX</div>
        <a href="/" style={{ color: '#94a3b8', fontSize: 13, textDecoration: 'none', pointerEvents: 'auto', paddingRight: 76 }}>✕ Leave</a>
      </div>
      {/* Fullscreen orb — the very top right (circle-orb law). */}
      <OrbButton fn={isFullscreen ? 'fullscreen-exit' : 'fullscreen'} accent={ACCENT}
        ariaLabel={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        onClick={toggleFullscreen}
        style={{ position: 'absolute', right: 14, top: 14, zIndex: 9, pointerEvents: 'auto' }}>
        <OrbLabel>{isFullscreen ? 'EXIT' : 'FULL'}</OrbLabel>
      </OrbButton>
      {/* Hint pill — fades after 5 s (universal controls timing).
          Sits below the header row so it never covers the title. */}
      {hintShown && (
        <div role="status"
          style={{
            position: 'absolute', left: '50%', top: 56, transform: 'translateX(-50%)',
            zIndex: 8, maxWidth: 'calc(100% - 130px)', textAlign: 'center',
            background: 'rgba(0,0,0,0.65)', border: `1px solid ${ACCENT}`,
            borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 0.5,
            color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            opacity: hintFading ? 0 : 1, transition: 'opacity 500ms ease',
            pointerEvents: 'none',
          }}>
          Walk through a glowing ring to enter a sport
        </div>
      )}
      {/* Joystick — fixed bottom-left (universal walking controls). */}
      <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
        <WalkJoystick onMove={(x, y) => { joyRef.current.strafe = x; joyRef.current.fwd = y; }} size={120} />
      </div>
    </div>
  );
}
