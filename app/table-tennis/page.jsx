// app/table-tennis/page.jsx — Olympus Table Tennis: fast singles vs AI.
//
// First to 11 points, win by 2. Rules in lib/sports/tennis.js (variant 'table').

'use client';

import { useEffect, useRef, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { createRacket, stepRacket, serveRacket, courtDims, formatScore } from '@/lib/sports/tennis.js';
import {
  cachedMaps, woodMaps, tableTopMaps, panelMaps, netTexture, tableBallMaps,
  paddleFaceMaps, jerseyMaps, makeCrowd, makeContactShadow,
  breathScale, breathTilt, phaseFor, rollBall,
} from '@/lib/sports/cgi.js';
import { wireRacketWrap } from '@/lib/sports/racket-wraps.js';

export default function TableTennisPage() {
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const actRef = useRef(false);
  const aimRef = useRef(0);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState({ scoreText: '', message: '', winner: null });
  const hudPrevRef = useRef('');
  const startedRef = useRef(false);

  if (!gameRef.current) gameRef.current = createRacket('table');
  useEffect(() => { startedRef.current = started; }, [started]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const d = courtDims('table');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 50);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.6);
    sun.position.set(3, 8, 3);
    scene.add(sun);
    // CGI hall (lib/sports/cgi.js): wood floor, panelled walls, ceiling
    // light strips, banners, bleachers + seated crowd. Rules untouched.
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.5));
    const wood = woodMaps(20261115); // fresh texture: repeat is per-texture
    const hallPanels = cachedMaps('hallPanels', 20261115, (s) => panelMaps(s, '#1b2a44'));
    const wallMat = new THREE.MeshStandardMaterial({ map: hallPanels.map, bumpMap: hallPanels.bumpMap, bumpScale: 0.4, roughness: 0.9 });
    // wrapLoader defined below with light strips; wall wrap wired there.
    for (const [w, h, x, z, ry] of [
      [20, 6, 0, -10, 0], [20, 6, 0, 10, Math.PI],
      [20, 6, -10, 0, Math.PI / 2], [20, 6, 10, 0, -Math.PI / 2],
    ]) {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
      wall.position.set(x, h / 2, z);
      wall.rotation.y = ry;
      scene.add(wall);
    }
    const stripMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
    const wrapLoader = new THREE.TextureLoader();
    wireRacketWrap(THREE, wrapLoader, stripMat, 'table-light-strip');
    wireRacketWrap(THREE, wrapLoader, wallMat, 'table-hall-wall');
    for (const z of [-3, 0, 3]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(8, 0.08, 0.5), stripMat);
      strip.position.set(0, 5.4, z);
      scene.add(strip);
    }
    const banners = [];
    for (const [color, x, z, ry, phase] of [
      ['#1e40af', -4, -9.9, 0, 0], ['#92400e', 4, -9.9, 0, 1.4],
      ['#166534', -4, 9.9, Math.PI, 2.1], ['#7c2d12', 4, 9.9, Math.PI, 2.9],
    ]) {
      const bannerMat = new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });
      wireRacketWrap(THREE, wrapLoader, bannerMat, 'table-banner'); // tinted per banner colour
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3), bannerMat);
      banner.position.set(x, 3.4, z);
      banner.rotation.y = ry;
      banner.userData.phase = phase;
      banner.userData.baseY = ry;
      scene.add(banner);
      banners.push(banner);
    }
    const bleacherMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
    wireRacketWrap(THREE, wrapLoader, bleacherMat, 'table-bleacher-front');
    const seatMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.8 });
    wireRacketWrap(THREE, wrapLoader, seatMat, 'table-seat-back');
    const crowdSpots = [];
    for (const sx of [-1, 1]) {
      for (const [rowX, rowY, rowH] of [[4.5, 0.5, 0.5], [5.6, 1.3, 1.3]]) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, rowH, 7.5), bleacherMat);
        step.position.set(sx * rowX, rowH / 2, 0);
        scene.add(step);
        for (let z = -3; z <= 3; z += 1.1) crowdSpots.push([sx * rowX, rowY, z]);
      }
    }
    const crowd = makeCrowd(scene, { seed: 20261115, spots: crowdSpots, seated: true, seatMat }); // seated crowd, thighs/shins/seat shells (Merlin, Dec 16)

    // Floor — seeded wood planks
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.5, roughness: 0.8 })
    );
    floor.material.map.repeat.set(4, 4);
    floor.material.bumpMap.repeat.set(4, 4);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Table — matte competition-blue top with grain + sheen, dark edge trim
    const tableTopTex = cachedMaps('tableTop', 20261115, tableTopMaps);
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(d.W, 0.05, d.L),
      new THREE.MeshStandardMaterial({ map: tableTopTex.map, bumpMap: tableTopTex.bumpMap, bumpScale: 0.4, roughness: 0.35 })
    );
    wireRacketWrap(THREE, wrapLoader, tableTop.material, 'table-top-surface');
    tableTop.position.y = 0.76;
    scene.add(tableTop);
    const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const mkLine = (w, dep, x, z) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, dep), lineMat);
      l.position.set(x, 0.79, z);
      scene.add(l);
    };
    mkLine(d.W, 0.02, 0, d.L / 2);
    mkLine(d.W, 0.02, 0, -d.L / 2);
    mkLine(0.02, d.L, -d.W / 2, 0);
    mkLine(0.02, d.L, d.W / 2, 0);
    mkLine(d.W, 0.02, 0, 0);
    // Legs
    const legMat = new THREE.MeshStandardMaterial({ color: '#334155' });
    for (const [lx, lz] of [[-d.W / 2 + 0.1, -d.L / 2 + 0.2], [d.W / 2 - 0.1, -d.L / 2 + 0.2], [-d.W / 2 + 0.1, d.L / 2 - 0.2], [d.W / 2 - 0.1, d.L / 2 - 0.2]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.06), legMat);
      leg.position.set(lx, 0.38, lz);
      scene.add(leg);
    }
    // Net — woven mesh + white tape; ripples in the frame loop.
    const netTex = netTexture();
    netTex.repeat.set(3, 1);
    const netGeo = new THREE.PlaneGeometry(d.W, d.NET_H, 12, 2);
    const net = new THREE.Mesh(
      netGeo,
      new THREE.MeshStandardMaterial({ color: '#111111', map: netTex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    net.position.set(0, 0.76 + d.NET_H / 2, 0);
    net.userData.base = Float32Array.from(netGeo.attributes.position.array);
    scene.add(net);
    const netTape = new THREE.Mesh(
      new THREE.BoxGeometry(d.W, 0.02, 0.02),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 })
    );
    netTape.position.set(0, 0.76 + d.NET_H + 0.005, 0);
    scene.add(netTape);
    wireRacketWrap(THREE, wrapLoader, netTape.material, 'table-net-tape');

    // Players: procedural figures (jersey weave, head, arm) holding their
    // paddle — the paddle is the hand, the figure is the player. Faces the
    // table: you face -z, the AI group is turned PI to face +z.
    const mkPlayer = (color, isYou) => {
      const g = new THREE.Group();
      const jersey = cachedMaps(`jersey-${color}`, 20261115, (s) => jerseyMaps(s, color));
      const jerseyMat = new THREE.MeshStandardMaterial({ map: jersey.map, bumpMap: jersey.bumpMap, bumpScale: 0.3, roughness: 0.7 });
      const skinMat = new THREE.MeshStandardMaterial({ color: '#e8b98a', roughness: 0.6 });
      // Tapered torso + shoulders (proper body, Dec 16 — no capsule blob)
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.62, 12), jerseyMat);
      torso.position.y = 1.08;
      torso.scale.z = 0.72;
      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), jerseyMat);
      shoulders.position.y = 1.38; shoulders.scale.set(1.25, 0.55, 0.75);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skinMat);
      head.position.y = 1.66;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
        new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
      cap.position.y = 1.68;
      // Shorts + legs + shoes
      const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.28, 12),
        new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 }));
      shorts.position.y = 0.72; shorts.scale.z = 0.75;
      const legMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.8 });
      for (const lx of [-0.11, 0.11]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.58, 8), skinMat);
        leg.position.set(lx, 0.32, 0);
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 }));
        shoe.position.set(lx, 0.035, -0.04);
        g.add(leg, shoe);
      }
      // Arms: shoulder pivots with upper + forearm; paddle arm swings.
      const mkArm = (side) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(side * 0.27, 1.38, 0);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 8), jerseyMat);
        upper.position.y = -0.17;
        const elbow = new THREE.Group();
        elbow.position.y = -0.34;
        const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.32, 8), skinMat);
        fore.position.y = -0.16;
        elbow.add(fore);
        shoulder.add(upper, elbow);
        shoulder.userData.elbow = elbow;
        g.add(shoulder);
        return shoulder;
      };
      const armR = mkArm(1);   // paddle arm
      const armL = mkArm(-1);  // balance arm
      armR.rotation.x = -0.9; armR.userData.elbow.rotation.x = -0.5;
      armL.rotation.x = -0.35; armL.rotation.z = 0.35; armL.userData.elbow.rotation.x = -0.7;
      // Paddle in the right hand: wrapped front/back rubber + handle.
      const paddle = new THREE.Group();
      const frontMat = new THREE.MeshStandardMaterial({ color: isYou ? '#dc2626' : '#111827', roughness: 0.55 });
      wireRacketWrap(THREE, wrapLoader, frontMat, isYou ? 'table-paddle-front' : 'table-paddle-back');
      const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.022, 18), frontMat);
      blade.rotation.x = Math.PI / 2;
      const handleMat = new THREE.MeshStandardMaterial({ color: '#8b4513', roughness: 0.7 });
      wireRacketWrap(THREE, wrapLoader, handleMat, 'table-paddle-handle');
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.13, 0.035), handleMat);
      handle.position.y = -0.14;
      paddle.add(blade, handle);
      paddle.position.set(0, -0.34, -0.02);
      paddle.rotation.x = 0.4;
      armR.userData.elbow.add(paddle);
      const shadow = makeContactShadow(0.45);
      shadow.position.y = 0.015;
      g.add(torso, shoulders, head, cap, shorts, shadow);
      g.userData.paddle = paddle;
      g.userData.armR = armR;
      g.userData.armL = armL;
      g.userData.swingT = 0;
      if (!isYou) g.rotation.y = Math.PI;
      scene.add(g);
      return g;
    };
    const youPlayer = mkPlayer('#3b82f6', true);
    const aiPlayer = mkPlayer('#ef4444', false);
    const youPhase = phaseFor('you');
    const aiPhase = phaseFor('ai');

    // Ball — white celluloid with seam; spins in the loop.
    const tableBall = cachedMaps('tableBall', 20261115, tableBallMaps);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 14, 12),
      new THREE.MeshStandardMaterial({ map: tableBall.map, bumpMap: tableBall.bumpMap, bumpScale: 0.2, roughness: 0.35 })
    );
    wireRacketWrap(THREE, wrapLoader, ball.material, 'table-ball-skin');
    scene.add(ball);
    // Ball trail: fading ghosts so a fast ball stays readable.
    const trail = [];
    for (let i = 0; i < 10; i++) {
      const ghost = new THREE.Mesh(
        new THREE.SphereGeometry(0.045 - i * 0.003, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.32 - i * 0.03, depthWrite: false })
      );
      scene.add(ghost);
      trail.push(ghost);
    }
    const trailHist = [];

    const onResize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let cancelled = false;
    const msgRef = { current: '' };

    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const state = gameRef.current;

      if (startedRef.current && state.status === 'rally') {
        stepRacket(state, dt, { mx: joyRef.current.x, mz: -joyRef.current.y, act: actRef.current, aimX: aimRef.current }, Math.random);
        actRef.current = false;
        for (const ev of state.events) {
          if (ev.type === 'point') msgRef.current = ev.winner === 'you' ? 'Point!' : 'Their point.';
          else if (ev.type === 'let') msgRef.current = 'Let — re-serve.';
        }
      } else if (startedRef.current && state.status === 'serve') {
        if (!frame.serveTimer) frame.serveTimer = now;
        if (now - frame.serveTimer > 1000) {
          serveRacket(state);
          frame.serveTimer = 0;
          msgRef.current = '';
        }
      }

      youPlayer.position.set(state.you.x, 0, state.you.z);
      aiPlayer.position.set(state.ai.x, 0, state.ai.z);
      ball.position.set(state.ball.x, state.ball.y, state.ball.z);

      // ---- CGI life: breathing + lean, paddle swing, net ripple, ball spin
      const t = now / 1000;
      crowd.update(t);
      youPlayer.scale.y = breathScale(t, youPhase);
      aiPlayer.scale.y = breathScale(t, aiPhase);
      youPlayer.rotation.z = breathTilt(t, youPhase);
      aiPlayer.rotation.z = breathTilt(t, aiPhase);
      // Swing: arm whips through on swing/hit events, settles to ready.
      for (const ev of state.events) {
        if (ev.type === 'swing' || ev.type === 'hit') {
          const who = ev.hitter === 'you' ? youPlayer : aiPlayer;
          who.userData.swingT = 0.32;
        }
      }
      for (const pl of [youPlayer, aiPlayer]) {
        if (pl.userData.swingT > 0) pl.userData.swingT -= dt;
        const sw = pl.userData.swingT > 0 ? Math.sin((0.32 - pl.userData.swingT) / 0.32 * Math.PI) : 0;
        pl.userData.armR.rotation.x = -0.9 - sw * 1.15;
        pl.userData.armR.userData.elbow.rotation.x = -0.5 + sw * 0.65;
        pl.userData.armL.rotation.x = -0.35 + sw * 0.4;
        pl.rotation.y = (pl === aiPlayer ? Math.PI : 0) + sw * (pl === aiPlayer ? 0.35 : -0.35);
      }
      // Trail history
      trailHist.unshift({ x: state.ball.x, y: state.ball.y, z: state.ball.z });
      if (trailHist.length > 40) trailHist.pop();
      trail.forEach((ghost, i) => {
        const h = trailHist[Math.min(trailHist.length - 1, (i + 1) * 3)];
        if (h) ghost.position.set(h.x, h.y, h.z);
        ghost.visible = state.status === 'rally';
      });
      const netPos = netGeo.attributes.position;
      const netBase = net.userData.base;
      for (let i = 0; i < netPos.count; i++) {
        const bx = netBase[i * 3];
        netPos.array[i * 3 + 2] = Math.sin(bx * 6 + t * 3) * 0.008 * (1 - Math.abs(bx) / (d.W / 2));
      }
      netPos.needsUpdate = true;
      for (const b of banners) b.rotation.y = b.userData.baseY + Math.sin(t * 1.2 + b.userData.phase) * 0.06;
      rollBall(ball, state.ball.vx, state.ball.vz, dt);

      // Table view: whole table + both players always in frame.
      camera.position.set(state.you.x * 0.35, 3.1, 4.6);
      camera.lookAt(0, 0.72, -0.35);

      const nextHud = { scoreText: formatScore(state), message: msgRef.current, winner: state.winner };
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
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const m = obj.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else if (m) m.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={containerRef}
      onPointerDown={(e) => {
        // Tap where you want it: paddle swings, aim follows tap side.
        if (!started || hud.winner) return;
        if (e.target.closest('button') || e.target.closest('a')) return;
        aimRef.current = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
        actRef.current = true;
      }}
      style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#0f172a', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18 }}>🏓 TABLE TENNIS</div>
        <OrbButton fn="leave" href="/" accent={'#94a3b8'} ariaLabel="Leave" style={{ pointerEvents: 'auto', marginRight: 64 }}>
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
      <div style={{ position: 'absolute', top: 44, left: 12, zIndex: 5, pointerEvents: 'none', background: 'rgba(15,23,42,0.85)', color: '#f8fafc', padding: '5px 12px', borderRadius: 999, fontSize: 15, fontWeight: 800 }}>{hud.scoreText || '0–0'}</div>
      {hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 44, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.8)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 600 }}>{hud.message}</div>
        </div>
      )}
      {!started && !hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/images/table-tennis/table-tennis-menu-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.70), rgba(0,0,0,0.55), rgba(0,0,0,0.85))' }} />
          <div style={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
            <div style={{ fontSize: 56 }}>🏓</div>
            <div style={{ color: '#f8fafc', fontSize: 28, fontWeight: 800 }}>TABLE TENNIS</div>
            <div style={{ color: '#cbd5e1', fontSize: 15, maxWidth: 320 }}>Fast singles vs AI. First to 11, win by 2. Tap where you want the ball — paddle swings there.</div>
            <button type="button" onClick={() => setStarted(true)} style={{ marginTop: 8, background: '#f97316', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 40px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>PLAY</button>
          </div>
        </div>
      )}
      {hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/images/table-tennis/table-tennis-menu-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.70), rgba(0,0,0,0.55), rgba(0,0,0,0.85))' }} />
          <div style={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
            <div style={{ color: hud.winner === 'you' ? '#fdba74' : '#f87171', fontSize: 34, fontWeight: 800 }}>{hud.winner === 'you' ? 'YOU WIN!' : 'AI wins.'}</div>
            <div style={{ color: '#cbd5e1', fontSize: 15 }}>{hud.scoreText}</div>
            <button type="button" onClick={() => { gameRef.current = createRacket('table'); setHud({ scoreText: '', message: '', winner: null }); setStarted(true); }} style={{ marginTop: 8, background: '#f97316', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>REMATCH</button>
          </div>
        </div>
      )}
      {started && !hud.winner && (
        <>
          <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
            <ControlsCore world="table-tennis" onMove={(x, y) => { joyRef.current = { x, y }; }} />
          </div>
          <button
            type="button"
            onPointerDown={(e) => { actRef.current = true; aimRef.current = joyRef.current.x; e.currentTarget.style.transform = 'scale(0.92)'; }}
            onPointerUp={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
            style={{ position: 'absolute', right: 20, bottom: 32, zIndex: 6, width: 96, height: 96, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 18, fontWeight: 800, background: '#f97316', color: '#fff', transition: 'transform 90ms ease' }}
          >
            HIT
          </button>
        </>
      )}
    </div>
  );
}
