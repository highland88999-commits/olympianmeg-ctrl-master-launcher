// app/dodgeball/page.jsx — Dodgeball: full 3D arena, official WDBF rules.
//
// 6v6 WDBF official (Rule 4.2) or 3v3 arcade, foam format (6 balls).
// 18 m x 9 m court, opening rush, timed sets across 2 halves, shot clock.
//
// The scene is one self-contained component: the canvas, HUD, joystick,
// and THROW button all live inside this container, so nothing here
// overlaps anything outside it. Game rules live in lib/dodgeball/rules.js
// (pure, node-tested); this file only renders state and feeds inputs.
'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { fx, unlockFx } from '@/lib/fx';
import { loadSportPlayer } from '@/lib/sports/player-models.js';
import {
  cachedMaps, woodMaps, panelMaps, jerseyMaps,
  mulberry32, phaseFor, rollBall,
} from '@/lib/sports/cgi.js';
import { cachePlayerBones, applyPlayerPose } from '@/lib/sports/hockey-player-look.js';
import { computeDodgePose, ACTION_DURATIONS } from '@/lib/dodgeball/animation.js';
import {
  createMatch, step, autoAim, incomingBallFor,
  COURT_HALF_W, COURT_HALF_D, BLOCK_DIST, ATTACK_LINE_DIST,
  FORMAT, DEFAULT_MODE, TEAM_SIZES,
} from '@/lib/dodgeball/rules.js';
import {
  createLobby, tickLobby, buildRoster,
} from '@/lib/dodgeball/matchmaking.js';

const TEAM_COLORS = { blue: '#3b82f6', red: '#ef4444' };

function makeCourtTexture() {
  // 18 m x 9 m (WDBF 1.1): canvas is portrait, top = world -Z (red half).
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const W = 512;
  const H = 1024;
  const zToY = (z) => ((z + COURT_HALF_D) / (COURT_HALF_D * 2)) * H;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
  ctx.fillRect(0, 0, W, H / 2);
  ctx.fillStyle = 'rgba(59, 130, 246, 0.12)';
  ctx.fillRect(0, H / 2, W, H / 2);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  // Center line (red): touch it and you're out (WDBF 26.3).
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(16, zToY(0));
  ctx.lineTo(W - 16, zToY(0));
  ctx.stroke();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W / 2, zToY(0), 60, 0, Math.PI * 2);
  ctx.stroke();
  // Attack lines (white): rush balls go live behind these (WDBF 13.4).
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(16, zToY(s * ATTACK_LINE_DIST));
    ctx.lineTo(W - 16, zToY(s * ATTACK_LINE_DIST));
    ctx.stroke();
  }
  // CGI wear (seeded): speckle + scuff arcs from play, baked into the court.
  const rng = mulberry32(20261116);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.arc(rng() * W, rng() * H, 1 + rng() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = rng() * W;
    const y = rng() * H;
    ctx.beginPath();
    ctx.arc(x, y, 12 + rng() * 30, rng() * Math.PI * 2, rng() * Math.PI + rng() * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlayerMesh(team, isHuman, id = 'player') {
  const group = new THREE.Group();
  const jersey = cachedMaps('jersey-white', 20261116, (s) => jerseyMaps(s, '#ffffff'));
  const bodyMat = new THREE.MeshStandardMaterial({ map: jersey.map, bumpMap: jersey.bumpMap, bumpScale: 0.3, color: TEAM_COLORS[team], roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d9a066', roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.8 });
  // Articulated fallback: shoulder/hip pivots, arms DOWN in ready stance.
  const fallback = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.55, 4, 12), bodyMat);
  torso.position.y = 1.08; fallback.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), skinMat);
  head.position.y = 1.72; fallback.add(head);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), bodyMat);
  band.position.y = 1.82; band.rotation.x = Math.PI / 2; fallback.add(band);
  const joints = {};
  for (const [side, sx] of [['Left', 1], ['Right', -1]]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.4, 1.42, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.42, 8), bodyMat);
    upper.position.y = -0.21; sh.add(upper);
    const el = new THREE.Group(); el.position.y = -0.42;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.38, 8), skinMat);
    fore.position.y = -0.19; el.add(fore); sh.add(el);
    sh.rotation.z = sx * 0.18; el.rotation.x = -0.55;
    fallback.add(sh); joints[`${side}Arm`] = sh; joints[`${side}ForeArm`] = el;
    const hip = new THREE.Group(); hip.position.set(sx * 0.17, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.44, 8), legMat);
    thigh.position.y = -0.22; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.44;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.42, 8), skinMat);
    shin.position.y = -0.21; knee.add(shin); hip.add(knee);
    fallback.add(hip); joints[`${side}UpLeg`] = hip; joints[`${side}Leg`] = knee;
  }
  group.add(fallback);
  group.userData = { bodyMat, isHuman, phase: phaseFor(id), prevX: 0, prevZ: 0, stepPhase: 0, joints, fallback, boneCache: null, model: null };
  loadSportPlayer('dodgeball').then((model) => {
    model.userData.setTeamColor(TEAM_COLORS[team]);
    group.remove(fallback);
    group.add(model);
    group.userData.model = model;
    group.userData.boneCache = cachePlayerBones(model);
  }).catch(() => { /* keep articulated fallback */ });
  return group;
}

// Pose fallback joints from the same pure pose the GLB bones get.
// Pose convention: arm fwd swing = z negative; fallback pivot x = fwd.
function poseFallback(joints, pose) {
  const b = pose.bones;
  const setArm = (side) => {
    const sh = joints[`${side}Arm`]; const el = joints[`${side}ForeArm`];
    if (!sh || !el) return;
    const [ax, , az] = b[`${side}Arm`];
    sh.rotation.x = az; // forward/back swing
    sh.rotation.z = (side === 'Left' ? 1 : -1) * Math.max(0.12, ax + 0.95);
    el.rotation.x = -0.2 - b[`${side}ForeArm`][2] * 0.8;
  };
  setArm('Left'); setArm('Right');
  for (const side of ['Left', 'Right']) {
    const hip = joints[`${side}UpLeg`]; const knee = joints[`${side}Leg`];
    if (!hip || !knee) continue;
    hip.rotation.x = b[`${side}UpLeg`][2];
    knee.rotation.x = -b[`${side}Leg`][2] * 0.8;
  }
}

const fmtClock = (s) => {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

export default function DodgeballPage() {
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef(new Set());
  const actRef = useRef(false);
  const padEdgeRef = useRef(false);
  const startedRef = useRef(false);
  const modeRef = useRef(DEFAULT_MODE);
  const messageRef = useRef('');
  const [started, setStarted] = useState(false);
  const [inLobby, setInLobby] = useState(false);
  const [lobby, setLobby] = useState(null);
  const [mode, setMode] = useState(DEFAULT_MODE);
  const [camMode, setCamMode] = useState('third'); // 'third' | 'first'
  const [showDesign, setShowDesign] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [design, setDesign] = useState({ blue: '#3b82f6', red: '#ef4444', ball: '#dc2626', court: '#1e293b' });
  const designRef = useRef(design);
  useEffect(() => { designRef.current = design; try { localStorage.setItem('dodgeball-design', JSON.stringify(design)); } catch (e) {} }, [design]);
  useEffect(() => { try { const d = JSON.parse(localStorage.getItem('dodgeball-design') || 'null'); if (d) setDesign((p) => ({ ...p, ...d })); } catch (e) {} }, []);
  const camModeRef = useRef('third');
  const [hud, setHud] = useState({
    blue: 6, red: 6, carrying: false, catchPrompt: false, blockPrompt: false,
    message: '', winner: null, clock: '', points: '0–0', setLabel: '',
    mode: DEFAULT_MODE, teamSize: 6, rush: 0,
  });
  const hudPrevRef = useRef('');

  if (!gameRef.current) gameRef.current = createMatch();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1120');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 200);
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(6, 14, 6);
    scene.add(sun);
    // CGI arena (lib/sports/cgi.js): wood apron, padded walls, ceiling
    // light strips, bleachers + seated crowd. Rules / camera untouched.
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.45));
    const apronTex = woodMaps(20261116); // fresh texture: repeat is per-texture
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(COURT_HALF_W * 2 + 14, COURT_HALF_D * 2 + 14),
      new THREE.MeshStandardMaterial({ map: apronTex.map, bumpMap: apronTex.bumpMap, bumpScale: 0.5, roughness: 0.8 })
    );
    apronTex.map.repeat.set(3, 3);
    apronTex.bumpMap.repeat.set(3, 3);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.01;
    scene.add(apron);
    const stripMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
    for (const z of [-3, 0, 3]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(14, 0.08, 0.6), stripMat);
      strip.position.set(0, 6, z);
      scene.add(strip);
    }
    const bleacherMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
    const crowdSpots = [];
    for (const sz of [-1, 1]) {
      for (const [rowZ, rowY, rowH] of [[COURT_HALF_D + 3.2, 0.5, 0.5], [COURT_HALF_D + 4.6, 1.3, 1.3]]) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(15, rowH, 1.6), bleacherMat);
        step.position.set(0, rowH / 2, sz * rowZ);
        scene.add(step);
        for (let x = -7; x <= 7; x += 1.2) crowdSpots.push([x, rowY, sz * rowZ]);
      }
    }
    // Seated crowd: torso + head + thighs, varied colours, gentle bob.
    const crowdGroup = new THREE.Group(); scene.add(crowdGroup);
    const crowdParts = [];
    {
      const rng = mulberry32(20261116);
      const palette = ['#ef4444','#3b82f6','#f59e0b','#22c55e','#a855f7','#f8fafc','#14b8a6'];
      const skins = ['#d9a066','#b07a4a','#e8b98a','#8a5a33'];
      for (const [x, y, z] of crowdSpots) {
        const fan = new THREE.Group();
        const shirt = new THREE.MeshStandardMaterial({ color: palette[Math.floor(rng()*palette.length)], roughness: .85 });
        const torso = new THREE.Mesh(new THREE.BoxGeometry(.42,.55,.26), shirt); torso.position.y=.45; fan.add(torso);
        const headM = new THREE.Mesh(new THREE.SphereGeometry(.16,10,8), new THREE.MeshStandardMaterial({color:skins[Math.floor(rng()*skins.length)],roughness:.7}));
        headM.position.y=.92; fan.add(headM);
        for (const sx of [-1,1]) {
          const thigh = new THREE.Mesh(new THREE.BoxGeometry(.15,.15,.45), new THREE.MeshStandardMaterial({color:'#334155',roughness:.9}));
          thigh.position.set(sx*.12,.12,.28); fan.add(thigh);
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(.05,.045,.42,6), shirt);
          arm.position.set(sx*.28,.45,.05); arm.rotation.z=sx*.25; fan.add(arm);
        }
        fan.position.set(x,y,z); fan.rotation.y = z>0?Math.PI:0;
        crowdGroup.add(fan); crowdParts.push({fan,phase:rng()*6.28,baseY:y});
      }
    }
    const crowd = { update(t){ for(const c of crowdParts) c.fan.position.y=c.baseY+Math.abs(Math.sin(t*2.2+c.phase))*.05; } };

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(COURT_HALF_W * 2, COURT_HALF_D * 2),
      new THREE.MeshStandardMaterial({ map: makeCourtTexture(), roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const wallPanels = cachedMaps('dodgePanels', 20261116, (s) => panelMaps(s, '#334155'));
    const wallMat = new THREE.MeshStandardMaterial({ map: wallPanels.map, bumpMap: wallPanels.bumpMap, bumpScale: 0.4, roughness: 0.8 });
    const trimMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
    const mkWall = (w, d, x, z) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), wallMat);
      wall.position.set(x, 0.55, z);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.14, roughness: 0.1 }));
      glass.position.set(x, 2.2, z); scene.add(glass); // arena is enclosed: nobody walks out
      scene.add(wall);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w === 0.4 ? 0.5 : w, 0.08, d === 0.4 ? 0.5 : d), trimMat);
      trim.position.set(x, 1.14, z);
      scene.add(trim);
    };
    mkWall(0.4, COURT_HALF_D * 2 + 0.8, -COURT_HALF_W - 0.2, 0);
    mkWall(0.4, COURT_HALF_D * 2 + 0.8, COURT_HALF_W + 0.2, 0);
    mkWall(COURT_HALF_W * 2 + 0.8, 0.4, 0, -COURT_HALF_D - 0.2);
    mkWall(COURT_HALF_W * 2 + 0.8, 0.4, 0, COURT_HALF_D + 0.2);
    const postGeo = new THREE.CylinderGeometry(0.25, 0.25, 1.6, 12);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, trimMat);
        post.position.set(sx * (COURT_HALF_W + 0.2), 0.8, sz * (COURT_HALF_D + 0.2));
        scene.add(post);
      }
    }
    const centerStrip = new THREE.Mesh(
      new THREE.BoxGeometry(COURT_HALF_W * 2, 0.06, 0.3),
      new THREE.MeshBasicMaterial({ color: '#ef4444' }),
    );
    centerStrip.position.set(0, 0.03, 0);
    scene.add(centerStrip);

    const playerMeshes = {};
    for (const p of gameRef.current.players) {
      const mesh = makePlayerMesh(p.team, p.isHuman, p.id);
      scene.add(mesh);
      playerMeshes[p.id] = mesh;
    }
    const youRing = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.9, 24),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', side: THREE.DoubleSide }),
    );
    youRing.rotation.x = -Math.PI / 2;
    youRing.position.y = 0.02;
    scene.add(youRing);

    // Balls — seeded foam panels; they spin from velocity in the loop.
    // Matte foam balls (design colour), one seam ring — not beach balls.
    const ballMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.95 });
    const seamMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
    const ballMeshes = gameRef.current.balls.map(() => {
      const mesh = new THREE.Group();
      mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), ballMat));
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 32), seamMat);
      mesh.add(seam);
      scene.add(mesh);
      return mesh;
    });

    const onKeyDown = (e) => {
      if (e.repeat) return;
      keysRef.current.add(e.key.toLowerCase());
      if (e.key === ' ' || e.key === 'Enter') actRef.current = true;
    };
    const onKeyUp = (e) => keysRef.current.delete(e.key.toLowerCase());
    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let cancelled = false;

    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const state = gameRef.current;
      const you = state.players.find((p) => p.isHuman);

      // ---- inputs: joystick, keyboard, gamepad (left stick + CONFIRM) ----
      let mx = joyRef.current.x;
      let mz = -joyRef.current.y;
      const keys = keysRef.current;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('w') || keys.has('arrowup')) mz -= 1;
      if (keys.has('s') || keys.has('arrowdown')) mz += 1;
      let padAct = false;
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = pads && pads[0];
        if (pad) {
          const dead = 0.15;
          const ax = Math.abs(pad.axes[0]) > dead ? pad.axes[0] : 0;
          const az = Math.abs(pad.axes[1]) > dead ? pad.axes[1] : 0;
          if (ax !== 0 || az !== 0) {
            mx = ax;
            mz = az;
          }
          const confirm = pad.buttons && pad.buttons[0] && pad.buttons[0].pressed;
          if (confirm && !padEdgeRef.current) padAct = true;
          padEdgeRef.current = !!confirm;
        }
      } catch (err) {
        // Gamepad polling must never break the match.
      }
      const doAct = actRef.current || padAct;
      actRef.current = false;

      if (startedRef.current && (state.status === 'playing' || state.status === 'rush' || state.status === 'setbreak') && you) {
        const aim = autoAim(state, you);
        step(state, dt, { mx, mz, act: doAct, aimX: aim.x, aimZ: aim.z }, Math.random);
        for (const ev of state.events) {
          if (ev.type === 'threw' && ev.throwerId === 'you') fx.tap();
          if (ev.type === 'picked' && ev.playerId === 'you') fx.tap();
          if (ev.type === 'whistle') messageRef.current = 'Whistle! Rush the center balls!';
          if (ev.type === 'set-start') messageRef.current = `Set ${ev.set} — on the line, wait for the whistle…`;
          if (ev.type === 'false-start' && ev.victimId === 'you') {
            fx.menuClose();
            messageRef.current = 'False start — you’re out!';
          }
          if (ev.type === 'center-line' && ev.victimId === 'you') {
            fx.menuClose();
            messageRef.current = 'You touched the center line — out!';
          }
          if (ev.type === 'blocked') {
            fx.checkpoint();
            messageRef.current = ev.blockerId === 'you' ? 'Blocked!' : 'Your throw was blocked!';
          }
          if (ev.type === 'returned') {
            fx.checkpoint();
            messageRef.current = ev.team === 'blue' ? 'Teammate back in!' : 'Red brings one back!';
          }
          if (ev.type === 'not-activated' && ev.playerId === 'you') {
            messageRef.current = 'Carry it behind the attack line first!';
          }
          if (ev.type === 'invalid-attempt' && ev.throwerId === 'you') {
            messageRef.current = 'Not a valid attempt — too far from anyone.';
          }
          if (ev.type === 'shot-clock-violation') {
            fx.checkpoint();
            messageRef.current = ev.team === 'blue'
              ? 'Shot clock! Your team turns it over.'
              : 'Shot clock! Red turns it over.';
          }
          if (ev.type === 'set-end') {
            fx.checkpoint();
            messageRef.current = ev.result === 'draw'
              ? `Set ${ev.set} drawn — ${ev.points.blue}–${ev.points.red}.`
              : `Set ${ev.set}: ${ev.result === 'blue' ? 'your team takes it' : 'red takes it'} — ${ev.points.blue}–${ev.points.red}.`;
          }
          if (ev.type === 'half-end') {
            messageRef.current = `Half ${ev.half} done — ${ev.points.blue}–${ev.points.red}.`;
          }
          if (ev.type === 'caught') {
            fx.checkpoint();
            messageRef.current = ev.catcherId === 'you'
              ? 'Caught! Thrower out.'
              : 'Your throw was caught — you’re out!';
          }
          if (ev.type === 'out') {
            fx.checkpoint();
            if (ev.victimId === 'you') messageRef.current = 'You’re out — your team fights on.';
            else if (ev.victimTeam === 'red') messageRef.current = 'Hit! Opponent out.';
          }
          if (ev.type === 'win') {
            if (ev.winner === 'blue') fx.gameWin();
            else if (ev.winner === 'red') fx.menuClose();
            else fx.checkpoint();
          }
        }
      }

      // ---- sync meshes from state ----
      const benchIdx = { blue: 0, red: 0 };
      const liveIds = new Set();
      for (const p of state.players) {
        liveIds.add(p.id);
        let mesh = playerMeshes[p.id];
        if (!mesh) {
          mesh = makePlayerMesh(p.team, p.isHuman, p.id);
          scene.add(mesh);
          playerMeshes[p.id] = mesh;
        }
        const ud = mesh.userData;
        const mdx = p.x - ud.prevX; const mdz = p.z - ud.prevZ;
        ud.prevX = p.x; ud.prevZ = p.z;
        const pSpeed = Math.min(9, Math.hypot(mdx, mdz) / Math.max(dt, 0.001));
        ud.stepPhase += dt * (pSpeed > 0.4 ? 3 + pSpeed * 1.5 : 0);
        const teamCol = p.team === 'blue' ? designRef.current.blue : designRef.current.red;
        if (p.alive) {
          mesh.position.set(p.x, 0, p.z);
          mesh.rotation.y = p.facing;
          mesh.visible = true;
        } else {
          // Bench INSIDE the arena sideline, facing the court.
          const idx = benchIdx[p.team]; benchIdx[p.team] += 1;
          mesh.position.set(p.team === 'blue' ? -COURT_HALF_W + 0.55 : COURT_HALF_W - 0.55, 0, -6.5 + idx * 2.6);
          mesh.rotation.y = p.team === 'blue' ? Math.PI / 2 : -Math.PI / 2;
          mesh.visible = true;
        }
        if (ud.model) ud.model.userData.setTeamColor(p.alive ? teamCol : '#6b7280');
        else ud.bodyMat.color.set(p.alive ? teamCol : '#6b7280');
        const action = p.action && ACTION_DURATIONS[p.action] ? p.action : null;
        const pose = computeDodgePose({
          speed: p.alive ? pSpeed : 0, phase: ud.stepPhase + ud.phase, time: now / 1000,
          action, actionU: action ? p.actionT / ACTION_DURATIONS[action] : 0,
          carrying: p.hasBall !== null, benched: !p.alive, dodgeDir: p.dodgeDir,
        });
        if (ud.boneCache) applyPlayerPose(ud.boneCache, pose);
        else if (ud.joints) poseFallback(ud.joints, pose);
        mesh.position.y = p.alive && pSpeed > 0.4 ? Math.abs(Math.sin(ud.stepPhase)) * 0.05 : 0;
      }
      for (const id of Object.keys(playerMeshes)) {
        if (!liveIds.has(id)) playerMeshes[id].visible = false;
      }
      for (let i = 0; i < state.balls.length; i++) {
        const b = state.balls[i];
        if (ballMeshes[i]) {
          ballMeshes[i].position.set(b.x, b.mode === 'carried' ? 1.05 : b.mode === 'flying' ? 1.15 : 0.24, b.z);
          ballMat.color.set(designRef.current.ball);
          rollBall(ballMeshes[i], b.vx, b.vz, dt);
        }
      }
      crowd.update(now / 1000);
      if (you) {
        youRing.position.x = you.x;
        youRing.position.z = you.z;
        youRing.visible = you.alive;
        const youMesh = playerMeshes[you.id];
        // Smooth camera: desired pose lerped every frame, 1st/3rd and
        // bench-spectate transitions glide instead of jumping.
        let wantPos; let wantLook;
        if (camModeRef.current === 'first' && you.alive) {
          const dirX = Math.sin(you.facing); const dirZ = Math.cos(you.facing);
          wantPos = new THREE.Vector3(you.x, 1.7, you.z);
          wantLook = new THREE.Vector3(you.x + dirX * 10, 1.15, you.z + dirZ * 10);
          if (youMesh) youMesh.visible = false;
        } else if (!you.alive) {
          // Spectate from the bench toward the live action.
          const focus = state.players.find((p) => p.alive && p.team === 'blue') || you;
          wantPos = new THREE.Vector3(you.x * 0.4, 7.5, 11.5);
          wantLook = new THREE.Vector3(focus.x * 0.6, 0.6, focus.z * 0.6);
          if (youMesh) youMesh.visible = true;
        } else {
          wantPos = new THREE.Vector3(you.x * 0.55, 9.5, you.z + 8.5);
          wantLook = new THREE.Vector3(you.x * 0.55, 0.5, you.z - 3.5);
          if (youMesh) youMesh.visible = true;
        }
        if (!camera.userData.look) { camera.position.copy(wantPos); camera.userData.look = wantLook.clone(); }
        const k = 1 - Math.exp(-dt * 5);
        camera.position.lerp(wantPos, k);
        camera.userData.look.lerp(wantLook, k);
        camera.lookAt(camera.userData.look);
      }

      // ---- HUD, only when something changed ----
      let catchPrompt = false;
      let blockPrompt = false;
      if (you && you.alive && state.status === 'playing') {
        if (you.hasBall !== null) blockPrompt = !!incomingBallFor(state, you, BLOCK_DIST);
        else catchPrompt = !!incomingBallFor(state, you);
      }
      const teamSize = TEAM_SIZES[state.mode] || 6;
      const nextHud = {
        blue: state.players.filter((p) => p.team === 'blue' && p.alive).length,
        red: state.players.filter((p) => p.team === 'red' && p.alive).length,
        carrying: !!(you && you.hasBall !== null),
        catchPrompt,
        blockPrompt,
        message: messageRef.current,
        winner: state.winner,
        clock: state.status === 'over' ? 'FT' : fmtClock(state.halfTimeLeft),
        points: `${state.points.blue}–${state.points.red}`,
        setLabel: `H${state.half} · Set ${state.set}`,
        mode: state.mode,
        teamSize,
        rush: state.status === 'rush' ? Math.ceil(state.rushTimer) : 0,
        breakSecs: state.status === 'setbreak' ? Math.ceil(state.breakTimer) : 0,
        status: state.status,
        actLabel: !you || !you.alive ? 'BENCH' : blockPrompt ? 'BLOCK!' : catchPrompt ? 'CATCH!' : you.hasBall !== null ? (state.balls[you.hasBall] && !state.balls[you.hasBall].activated ? 'RUN BACK!' : 'THROW') : 'DODGE',
      };
      const key = JSON.stringify(nextHud);
      if (key !== hudPrevRef.current) {
        hudPrevRef.current = key;
        setHud(nextHud);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the frame loop's started flag in sync with React state.
  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  // Keep the camera mode ref in sync for the frame loop.
  useEffect(() => {
    camModeRef.current = camMode;
  }, [camMode]);

  // Lobby countdown: 60s, then AI fills the gaps and the match starts.
  useEffect(() => {
    if (!inLobby || !lobby || started) return undefined;
    const id = setInterval(() => {
      setLobby((prev) => {
        if (!prev) return prev;
        const next = { ...prev, players: [...prev.players] };
        if (tickLobby(next, 1)) {
          // Time's up — build the roster and start.
          const roster = buildRoster(next);
          gameRef.current = createMatch(roster, { mode: next.mode || DEFAULT_MODE, format: FORMAT });
          messageRef.current = '';
          setStarted(true);
          setInLobby(false);
          return { ...next, status: 'done' };
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [inLobby, started]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickMode = (m) => {
    modeRef.current = m;
    setMode(m);
    try {
      fx.tap();
    } catch (err) {
      // Sound is garnish; a sound failure never blocks the match.
    }
  };

  const openLobby = () => {
    try {
      unlockFx();
      fx.tap();
    } catch (err) {
      // Sound is garnish; a sound failure never blocks the match.
    }
    setLobby(createLobby('you', 'You', modeRef.current));
    setInLobby(true);
  };

  const startNow = () => {
    if (!lobby) return;
    const roster = buildRoster(lobby);
    gameRef.current = createMatch(roster, { mode: lobby.mode || DEFAULT_MODE, format: FORMAT });
    messageRef.current = '';
    setStarted(true);
    setInLobby(false);
  };

  const startMatch = () => {
    // Legacy direct start (kept for rematch): AI fills all non-human slots.
    try {
      unlockFx();
      fx.tap();
    } catch (err) {
      // Sound is garnish; a sound failure never blocks the match.
    }
    gameRef.current = createMatch(null, { mode: modeRef.current, format: FORMAT });
    messageRef.current = '';
    setStarted(true);
  };

  const dots = (n, max) => '●'.repeat(n) + '○'.repeat(Math.max(0, max - n));
  const modeBtn = (m) => ({
    background: mode === m ? '#f59e0b' : 'rgba(15, 23, 42, 0.8)',
    color: mode === m ? '#111827' : '#f8fafc',
    border: mode === m ? 'none' : '1px solid #475569',
    borderRadius: 999,
    padding: '10px 18px',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
  });
  const lobbySlots = (lobby && (TEAM_SIZES[lobby.mode] || 6)) || 6;
  // Hoist: roster used to be rebuilt for every slot row (12x per render).
  const lobbyRoster = lobby ? buildRoster(lobby) : [];
  const lobbyBlue = lobbyRoster.filter((c) => c.team === 'blue');
  const lobbyRed = lobbyRoster.filter((c) => c.team === 'red');
  const you = gameRef.current.players.find((p) => p.isHuman);
  const out = !!(you && !you.alive && hud.winner === null);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#0b1120' }}>
      {/* Top HUD: three compact pills, never overlapping at 390px */}
      <div style={{ position: 'absolute', top: 8, left: 8, right: 8, zIndex: 5, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6, pointerEvents: 'none' }}>
        <div style={{ background: 'rgba(15,23,42,.85)', borderRadius: 999, padding: '6px 10px', color: '#f8fafc', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>
          <span style={{ color: '#60a5fa' }}>YOU {hud.blue}</span>
          <span style={{ color: '#94a3b8' }}> · </span>
          <span style={{ color: '#f87171' }}>{hud.red} FOES</span>
        </div>
        <div style={{ background: 'rgba(15,23,42,.85)', borderRadius: 999, padding: '6px 10px', color: '#fbbf24', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
          {hud.clock} · {hud.setLabel} · {hud.points}
        </div>
        <a href="/" aria-label="Leave" style={{ pointerEvents: 'auto', width: 36, height: 36, borderRadius: '50%', background: 'rgba(15,23,42,.85)', color: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontSize: 15, flexShrink: 0 }}>✕</a>
      </div>
      {hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 52, left: 12, right: 76, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', color: '#fbbf24', padding: '6px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600, textAlign: 'center' }}>{hud.message}</div>
        </div>
      )}
      {out && (
        <div style={{ position: 'absolute', top: 92, left: 12, right: 76, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.85)', color: '#f8fafc', padding: '6px 12px', borderRadius: 999, fontSize: 12, textAlign: 'center' }}>
            On the bench — a teammate catch brings you back
          </div>
        </div>
      )}
      {started && hud.breakSecs > 0 && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 7, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', gap: 4 }}>
          <div style={{ color: '#f8fafc', fontSize: 22, fontWeight: 800, textShadow: '0 2px 16px rgba(0,0,0,.8)' }}>{hud.setLabel}</div>
          <div style={{ color: '#fbbf24', fontSize: 16, fontWeight: 700 }}>Next set in {hud.breakSecs}…</div>
        </div>
      )}

      {/* Opening-rush countdown */}
      {started && !hud.winner && hud.rush > 0 && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ color: '#fbbf24', fontSize: 84, fontWeight: 800, textShadow: '0 2px 24px rgba(0,0,0,0.8)' }}>
            {hud.rush}
          </div>
        </div>
      )}

      {/* Start overlay -> mode select -> matchmaking lobby */}
      {!started && !inLobby && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: 'url(/images/dodgeball/dodgeball-menu-bg.webp)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.72), rgba(0,0,0,0.55), rgba(0,0,0,0.88))' }} />
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center' }}>
          <div style={{ color: '#f8fafc', fontSize: 34, fontWeight: 800 }}>DODGEBALL</div>
          <div style={{ color: '#cbd5e1', fontSize: 15, maxWidth: 340, lineHeight: 1.5 }}>
            Official WDBF rules: 2 × 15-minute halves of timed sets. Back-line
            start, whistle, rush the center balls — carry them behind the
            attack line to go live. Block with a held ball, catch to bring a
            teammate back.
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => pickMode('6v6')} style={modeBtn('6v6')}>
              6v6 · WDBF Official
            </button>
            <button type="button" onClick={() => pickMode('3v3')} style={modeBtn('3v3')}>
              3v3 · Arcade
            </button>
          </div>
          <button
            type="button"
            onClick={openLobby}
            style={{ marginTop: 8, background: '#f59e0b', color: '#111827', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}
          >
            FIND MATCH
          </button>
          <div style={{ color: '#94a3b8', fontSize: 12 }}>Joystick or WASD to move · THROW button, Space, or controller X/A</div>
          </div>
        </div>
      )}

      {/* Matchmaking lobby — art wrap (Merlin, 2026-11-01): generated
          arena backdrop + readability scrim; the roster and controls
          below are untouched inside the relative wrapper. */}
      {!started && inLobby && lobby && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 20, textAlign: 'center' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: 'url(/images/dodgeball/dodgeball-menu-bg.webp)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.72), rgba(0,0,0,0.55), rgba(0,0,0,0.88))' }} />
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, textAlign: 'center' }}>
          <div style={{ color: '#f8fafc', fontSize: 28, fontWeight: 800 }}>FINDING MATCH</div>
          <div style={{ color: '#94a3b8', fontSize: 13 }}>
            {lobby.mode === '6v6' ? '6v6 · WDBF Official' : '3v3 · Arcade'}
          </div>
          <div style={{ color: '#fbbf24', fontSize: 42, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
            {Math.ceil(lobby.secondsLeft)}s
          </div>
          <div style={{ color: '#94a3b8', fontSize: 13, maxWidth: 320 }}>
            Players join first — AI fills the gaps when the timer hits zero.
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <div>
              <div style={{ color: '#60a5fa', fontWeight: 700, fontSize: 14, marginBottom: 6 }}>BLUE</div>
              {Array.from({ length: lobbySlots }).map((_, i) => {
                const slot = lobbyBlue[i];
                const isHuman = slot && slot.isHuman;
                return (
                  <div key={i} style={{ color: isHuman ? '#f8fafc' : '#475569', fontSize: 13, padding: '4px 0' }}>
                    {slot ? (isHuman ? `● ${slot.name}` : `○ ${slot.agentName || 'AI agent'}`) : '○ Waiting...'}
                  </div>
                );
              })}
            </div>
            <div>
              <div style={{ color: '#f87171', fontWeight: 700, fontSize: 14, marginBottom: 6 }}>RED</div>
              {Array.from({ length: lobbySlots }).map((_, i) => {
                const slot = lobbyRed[i];
                const isHuman = slot && slot.isHuman;
                return (
                  <div key={i} style={{ color: isHuman ? '#f8fafc' : '#475569', fontSize: 13, padding: '4px 0' }}>
                    {slot ? (isHuman ? `● ${slot.name}` : `○ ${slot.agentName || 'AI agent'}`) : '○ Waiting...'}
                  </div>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={startNow}
            style={{ marginTop: 4, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 28px', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}
          >
            START NOW WITH AI
          </button>
          </div>
        </div>
      )}

      {/* End overlay */}
      {started && hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: 'url(/images/dodgeball/dodgeball-menu-bg.webp)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.72), rgba(0,0,0,0.55), rgba(0,0,0,0.88))' }} />
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center' }}>
          <div style={{ color: hud.winner === 'blue' ? '#60a5fa' : hud.winner === 'draw' ? '#fbbf24' : '#f87171', fontSize: 34, fontWeight: 800 }}>
            {hud.winner === 'blue' ? 'YOU WIN!' : hud.winner === 'draw' ? 'Draw.' : 'Red team wins.'}
          </div>
          <div style={{ color: '#cbd5e1', fontSize: 15 }}>
            Final: {hud.points} — {hud.winner === 'blue' ? 'nice throwing.' : hud.winner === 'draw' ? 'nobody takes it.' : 'they took the match. Run it back.'}
          </div>
          <button
            type="button"
            onClick={startMatch}
            style={{ marginTop: 8, background: '#f59e0b', color: '#111827', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}
          >
            REMATCH
          </button>
          </div>
        </div>
      )}

      {started && !hud.winner && (
        <div style={{ position: 'absolute', top: 52, right: 10, zIndex: 6, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            ['DESIGN', () => setShowDesign((v) => !v)],
            ['INFO', () => { setShowInfo(true); setTimeout(() => setShowInfo(false), 7000); }],
            [camMode === 'third' ? '1ST' : '3RD', () => setCamMode((m) => (m === 'third' ? 'first' : 'third'))],
          ].map(([label, fn]) => (
            <button key={label} type="button" onClick={fn} style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(15,23,42,.88)', color: '#f8fafc', border: '2px solid #f59e0b', fontSize: label === 'DESIGN' ? 10 : 12, fontWeight: 800, cursor: 'pointer' }}>{label}</button>
          ))}
        </div>
      )}
      {showInfo && (
        <div style={{ position: 'absolute', top: 120, left: 16, right: 80, zIndex: 8, background: 'rgba(15,23,42,.94)', color: '#e2e8f0', borderRadius: 16, padding: 14, fontSize: 13, lineHeight: 1.55 }}>
          Joystick moves you — true directions. THROW when carrying, CATCH or BLOCK an incoming ball, DODGE when empty-handed.
          Rush balls go live behind the attack line. A catch outs the thrower and returns a teammate. Center line is out. Arena is enclosed.
        </div>
      )}
      {showDesign && (
        <div style={{ position: 'absolute', top: 120, left: 16, right: 80, zIndex: 8, background: 'rgba(15,23,42,.96)', color: '#f8fafc', borderRadius: 16, padding: 14, fontSize: 13 }}>
          <div style={{ fontWeight: 800, marginBottom: 8 }}>DESIGN</div>
          {[['blue', 'Your kit', ['#3b82f6', '#22c55e', '#a855f7', '#f8fafc']], ['red', 'Foe kit', ['#ef4444', '#f59e0b', '#ec4899', '#111827']], ['ball', 'Foam ball', ['#dc2626', '#f59e0b', '#22c55e', '#3b82f6']]].map(([key, label, cols]) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ width: 72 }}>{label}</span>
              {cols.map((c) => (
                <button key={c} type="button" aria-label={`${label} ${c}`} onClick={() => setDesign((d) => ({ ...d, [key]: c }))}
                  style={{ width: 34, height: 34, borderRadius: '50%', background: c, border: design[key] === c ? '3px solid #fbbf24' : '2px solid #475569', cursor: 'pointer' }} />
              ))}
            </div>
          ))}
          <button type="button" onClick={() => setShowDesign(false)} style={{ marginTop: 4, background: '#f59e0b', color: '#111827', border: 'none', borderRadius: 999, padding: '8px 20px', fontWeight: 800, cursor: 'pointer' }}>DONE</button>
        </div>
      )}

      {/* Controls: joystick bottom-left, THROW bottom-right */}
      {started && !hud.winner && (
        <>
          <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
            <ControlsCore world="dodgeball" onMove={(x, y) => { joyRef.current = { x, y }; }} />
          </div>
          <button
            type="button"
            onPointerDown={() => { actRef.current = true; }}
            style={{
              position: 'absolute', right: 20, bottom: 32, zIndex: 6, width: 104, height: 104, borderRadius: '50%',
              border: '3px solid #f8fafc', cursor: 'pointer', fontSize: 19, fontWeight: 800,
              background: hud.blockPrompt ? '#38bdf8' : hud.catchPrompt ? '#ef4444' : hud.carrying ? '#f59e0b' : '#22c55e',
              color: hud.blockPrompt || hud.catchPrompt ? '#fff' : '#111827',
              transform: hud.blockPrompt || hud.catchPrompt ? 'scale(1.08)' : 'none',
            }}
          >
            {hud.actLabel || 'THROW'}
          </button>
        </>
      )}
    </div>
  );
}
