// app/tennis/page.jsx — Olympus Tennis: singles vs AI.
//
// ITF scoring: 15/30/40, games, sets (best of 3), tie-break.
// Rules in lib/sports/tennis.js.

'use client';

import { useEffect, useRef, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { createRacket, stepRacket, serveRacket, courtDims, formatScore } from '@/lib/sports/tennis.js';
import { loadSportPlayer } from '@/lib/sports/player-models.js';
import {
  cachedMaps, hardcourtMaps, surroundMaps, netTexture, tennisBallMaps,
  skyDome, makeClouds, makeFloodlights, makeCrowd, makeContactShadow,
  breathScale, breathTilt, phaseFor, rollBall, squashY,
} from '@/lib/sports/cgi.js';
import { wireRacketWrap } from '@/lib/sports/racket-wraps.js';

export default function TennisPage() {
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const actRef = useRef(false);
  const aimRef = useRef(0);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState({ scoreText: '', message: '', winner: null });
  const hudPrevRef = useRef('');
  const startedRef = useRef(false);

  if (!gameRef.current) gameRef.current = createRacket('tennis');
  useEffect(() => { startedRef.current = started; }, [started]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const d = courtDims('tennis');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1a4d1a');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 200);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 0.7);
    sun.position.set(10, 25, 10);
    scene.add(sun);
    // CGI environment (lib/sports/cgi.js): gradient sky, drifting clouds,
    // floodlights, bleachers + seated crowd. Rules / camera untouched.
    scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x2d6a2d, 0.5));
    skyDome(scene);
    const clouds = makeClouds(scene, 20261114, { count: 8, spread: 90, yMin: 30, yMax: 48 });
    makeFloodlights(scene, [
      [-d.W / 2 - 6, -d.L / 2 - 6], [d.W / 2 + 6, -d.L / 2 - 6],
      [-d.W / 2 - 6, d.L / 2 + 6], [d.W / 2 + 6, d.L / 2 + 6],
    ]);
    const bleacherMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
    const wrapLoader = new THREE.TextureLoader();
    wireRacketWrap(THREE, wrapLoader, bleacherMat, 'tennis-bleacher-front');
    const seatMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.8 });
    wireRacketWrap(THREE, wrapLoader, seatMat, 'tennis-seat-back');
    const crowdSpots = [];
    for (const sz of [-1, 1]) {
      for (const [rowZ, rowY, rowH] of [[d.L / 2 + 5.5, 0.6, 0.6], [d.L / 2 + 7, 1.4, 1.4]]) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(d.W + 10, rowH, 1.6), bleacherMat);
        step.position.set(0, rowH / 2, sz * rowZ);
        scene.add(step);
        for (let x = -d.W / 2 - 3; x <= d.W / 2 + 3; x += 1.1) {
          crowdSpots.push([x, rowY, sz * rowZ]);
        }
      }
    }
    // Side stands too — crowd on ALL sides, seated (Merlin, Dec 16).
    for (const sx of [-1, 1]) {
      for (const [rowX, rowY, rowH] of [[d.W / 2 + 5.5, 0.6, 0.6], [d.W / 2 + 7, 1.4, 1.4]]) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, rowH, d.L + 6), bleacherMat);
        step.position.set(sx * rowX, rowH / 2, 0);
        scene.add(step);
        for (let z = -d.L / 2 - 2; z <= d.L / 2 + 2; z += 1.1) {
          crowdSpots.push([sx * rowX, rowY, z]);
        }
      }
    }
    const crowd = makeCrowd(scene, { seed: 20261114, spots: crowdSpots, seated: true, seatMat }); // seated crowd, thighs/shins/seat shells (Merlin, Dec 16)

    // Court (seeded hardcourt + mow-striped surround, colour/bump pairs)
    const hardcourt = cachedMaps('hardcourt', 20261114, hardcourtMaps);
    const surround = cachedMaps('surround', 20261114, surroundMaps);
    const outer = new THREE.Mesh(
      new THREE.PlaneGeometry(d.W + 8, d.L + 8),
      new THREE.MeshStandardMaterial({ map: surround.map, bumpMap: surround.bumpMap, bumpScale: 0.6, roughness: 0.9 })
    );
    outer.rotation.x = -Math.PI / 2;
    scene.add(outer);
    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(d.W, d.L),
      new THREE.MeshStandardMaterial({ map: hardcourt.map, bumpMap: hardcourt.bumpMap, bumpScale: 0.5, roughness: 0.85 })
    );
    wireRacketWrap(THREE, wrapLoader, court.material, 'tennis-court-surface');
    wireRacketWrap(THREE, wrapLoader, outer.material, 'tennis-surround');
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0.01;
    scene.add(court);
    // Lines
    const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const mkLine = (w, dep, x, z) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, dep), lineMat);
      l.position.set(x, 0.02, z);
      scene.add(l);
    };
    mkLine(d.W, 0.1, 0, d.L / 2);
    mkLine(d.W, 0.1, 0, -d.L / 2);
    mkLine(0.1, d.L, -d.W / 2, 0);
    mkLine(0.1, d.L, d.W / 2, 0); // fixed 2026-11-02: was (0.1, d.W/2, d.W/2) — a 5.5m white slab instead of a full-length sideline
    // Service boxes + centre service line + singles sidelines (Dec 16:
    // they were missing — only a line under the net was drawn).
    const SINGLES_W = 8.23;
    mkLine(d.W, 0.1, 0, 6.4);   // service line, your side
    mkLine(d.W, 0.1, 0, -6.4);  // service line, AI side
    mkLine(0.1, 12.8, 0, 0);    // centre service line between them
    mkLine(0.1, d.L, -SINGLES_W / 2, 0);
    mkLine(0.1, d.L, SINGLES_W / 2, 0);
    mkLine(0.1, 0.35, 0, d.L / 2 - 0.17);  // centre marks
    mkLine(0.1, 0.35, 0, -d.L / 2 + 0.17);
    // Net — woven mesh (see-through) + white tape; ripples in the frame loop.
    const netTex = netTexture();
    netTex.repeat.set(10, 1);
    const netGeo = new THREE.PlaneGeometry(d.W, d.NET_H, 24, 4);
    const net = new THREE.Mesh(
      netGeo,
      new THREE.MeshStandardMaterial({ color: '#111111', map: netTex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    net.position.set(0, d.NET_H / 2, 0);
    net.userData.base = Float32Array.from(netGeo.attributes.position.array);
    scene.add(net);
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(d.W, 0.06, 0.04),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 })
    );
    tape.position.set(0, d.NET_H + 0.01, 0);
    scene.add(tape);
    wireRacketWrap(THREE, wrapLoader, tape.material, 'tennis-net-tape');
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, d.NET_H + 0.2, 8), new THREE.MeshStandardMaterial({ color: '#888' }));
      post.position.set(sx * d.W / 2, (d.NET_H + 0.2) / 2, 0);
      scene.add(post);
    }

    // Players (TRIPO RIGGED, Merlin 2026-11-03 — racket stays procedural)
    const mkPlayer = (color) => {
      const g = new THREE.Group();
      // Racket (procedural prop, kept): strung face + handle.
      // Shoulder-pivot arm carrying the racket (Dec 16: arms run,
      // swing and serve instead of hanging). Model/fallback body
      // rides underneath; the arm is always visible and animated.
      const arm = new THREE.Group();
      arm.position.set(0.34, 1.42, 0);
      const upperMat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
      wireRacketWrap(THREE, wrapLoader, upperMat, 'tennis-player-kit');
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.42, 8), upperMat);
      upper.position.y = -0.21;
      const elbow = new THREE.Group();
      elbow.position.y = -0.42;
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.4, 8),
        new THREE.MeshStandardMaterial({ color: '#e8b98a', roughness: 0.6 }));
      fore.position.y = -0.2;
      elbow.add(fore);
      arm.add(upper, elbow);
      arm.rotation.x = -0.55;
      elbow.rotation.x = -0.45;
      g.add(arm);
      g.userData.arm = arm;
      g.userData.elbow = elbow;
      g.userData.swingT = 0;
      g.userData.prevX = 0; g.userData.prevZ = 0; g.userData.runPhase = 0;
      const frameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.4 });
      wireRacketWrap(THREE, wrapLoader, frameMat, 'tennis-racket-frame');
      const racket = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 6, 16), frameMat);
      racket.position.set(0, -0.78, 0);
      const strings = new THREE.Mesh(
        new THREE.CircleGeometry(0.26, 16),
        new THREE.MeshBasicMaterial({ map: netTexture(), transparent: true, opacity: 0.85, side: THREE.DoubleSide, color: '#f8fafc' })
      );
      strings.position.set(0, -0.78, 0);
      const gripMat = new THREE.MeshStandardMaterial({ color: '#3f2d20', roughness: 0.7 });
      wireRacketWrap(THREE, wrapLoader, gripMat, 'tennis-racket-grip');
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.35, 0.05), gripMat);
      handle.position.set(0, -0.42, 0);
      elbow.add(racket, strings, handle);
      const shadow = makeContactShadow(0.7);
      g.add(shadow);
      shadow.position.y = 0.015;
      scene.add(g);
      loadSportPlayer('tennis').then((model) => {
        model.userData.setTeamColor(color);
        g.add(model);
      }).catch(() => {
        const kitMat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
        wireRacketWrap(THREE, wrapLoader, kitMat, 'tennis-player-kit');
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.2, 0.78, 12), kitMat);
        body.position.y = 1.12; body.scale.z = 0.72;
        const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), kitMat);
        shoulders.position.y = 1.48; shoulders.scale.set(1.3, 0.55, 0.75);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), new THREE.MeshStandardMaterial({ color: '#e8b98a', roughness: 0.6 }));
        head.position.y = 1.82;
        const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.34, 12), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 }));
        shorts.position.y = 0.66; shorts.scale.z = 0.75;
        g.add(body, shoulders, head, shorts);
        for (const lx of [-0.14, 0.14]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.55, 8), new THREE.MeshStandardMaterial({ color: '#e8b98a', roughness: 0.6 }));
          leg.position.set(lx, 0.28, 0);
          const shoeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
          wireRacketWrap(THREE, wrapLoader, shoeMat, 'tennis-shoes');
          const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.3), shoeMat);
          shoe.position.set(lx, 0.045, -0.05);
          g.add(leg, shoe);
        }
      });
      return g;
    };
    // Umpire chair + scoreboard at the net post (wrapped).
    const chairMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.8 });
    wireRacketWrap(THREE, wrapLoader, chairMat, 'tennis-umpire-chair');
    const chair = new THREE.Group();
    for (const [cx, cz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), chairMat);
      post.position.set(cx, 1.3, cz);
      chair.add(post);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), chairMat);
    seat.position.y = 2.6;
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.1), chairMat);
    chairBack.position.set(0, 3.1, 0.42);
    chair.add(seat, chairBack);
    chair.position.set(d.W / 2 + 1.6, 0, 0);
    scene.add(chair);
    const boardMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 });
    wireRacketWrap(THREE, wrapLoader, boardMat, 'tennis-scoreboard');
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.7, 0.18), boardMat);
    board.position.set(0, 3.4, -d.L / 2 - 4.2);
    scene.add(board);

    const youMesh = mkPlayer('#3b82f6');
    const aiMesh = mkPlayer('#ef4444');
    const youRing = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.8, 20), new THREE.MeshBasicMaterial({ color: '#fbbf24', side: THREE.DoubleSide }));
    youRing.rotation.x = -Math.PI / 2;
    youRing.position.y = 0.02;
    scene.add(youRing);

    // Ball — seeded felt with white seam; spins and squashes in the loop.
    const tennisBall = cachedMaps('tennisBall', 20261114, tennisBallMaps);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 12),
      new THREE.MeshStandardMaterial({ map: tennisBall.map, bumpMap: tennisBall.bumpMap, bumpScale: 0.4, roughness: 0.9 })
    );
    scene.add(ball);
    const ballShadow = makeContactShadow(0.3, 0.3);
    scene.add(ballShadow);
    const youPhase = phaseFor('you');
    const aiPhase = phaseFor('ai');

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
          else if (ev.type === 'let') msgRef.current = 'Let — replay the serve.';
          else if (ev.type === 'fault') msgRef.current = ev.double ? 'Double fault.' : 'Fault — second serve.';
          else if (ev.type === 'game') msgRef.current = ev.winner === 'you' ? 'Game!' : 'Game to AI.';
          else if (ev.type === 'set') msgRef.current = ev.winner === 'you' ? 'Set!' : 'Set to AI.';
        }
      } else if (startedRef.current && state.status === 'serve') {
        if (!frame.serveTimer) frame.serveTimer = now;
        if (now - frame.serveTimer > 1200) {
          serveRacket(state);
          frame.serveTimer = 0;
          msgRef.current = '';
        }
      }

      youMesh.position.set(state.you.x, 0, state.you.z);
      aiMesh.position.set(state.ai.x, 0, state.ai.z);
      youRing.position.x = state.you.x;
      youRing.position.z = state.you.z;
      ball.position.set(state.ball.x, state.ball.y, state.ball.z);

      // ---- CGI life: breathing + lean, net ripple, ball spin/squash/shadow
      const t = now / 1000;
      clouds.update(t, dt);
      crowd.update(t);
      youMesh.scale.y = breathScale(t, youPhase);
      aiMesh.scale.y = breathScale(t, aiPhase);
      youMesh.rotation.z = breathTilt(t, youPhase) + Math.max(-0.12, Math.min(0.12, (state.ball.x - state.you.x) * 0.02));
      aiMesh.rotation.z = breathTilt(t, aiPhase) + Math.max(-0.12, Math.min(0.12, (state.ball.x - state.ai.x) * 0.02));
      // Arms: run pump from actual movement, swing whip on hit,
      // serve arm up while serving (Dec 16).
      for (const ev of state.events) {
        if (ev.type === 'swing' || ev.type === 'hit') {
          (ev.hitter === 'you' ? youMesh : aiMesh).userData.swingT = 0.38;
        }
      }
      for (const [mesh, pl, who] of [[youMesh, state.you, 'you'], [aiMesh, state.ai, 'ai']]) {
        const moved = Math.hypot(pl.x - mesh.userData.prevX, pl.z - mesh.userData.prevZ);
        mesh.userData.prevX = pl.x; mesh.userData.prevZ = pl.z;
        mesh.userData.runPhase += moved * 2.4;
        const running = moved > 0.004;
        if (mesh.userData.swingT > 0) mesh.userData.swingT -= dt;
        const sw = mesh.userData.swingT > 0 ? Math.sin((0.38 - mesh.userData.swingT) / 0.38 * Math.PI) : 0;
        const serving = state.status === 'serve' && state.serving === who;
        const pump = running ? Math.sin(mesh.userData.runPhase) * 0.55 : 0;
        mesh.userData.arm.rotation.x = serving ? -2.7 : (-0.55 + pump - sw * 1.5);
        mesh.userData.elbow.rotation.x = serving ? -0.25 : (-0.45 + sw * 0.7);
        mesh.position.y = running ? Math.abs(Math.sin(mesh.userData.runPhase)) * 0.07 : 0;
      }
      const netPos = netGeo.attributes.position;
      const netBase = net.userData.base;
      for (let i = 0; i < netPos.count; i++) {
        const bx = netBase[i * 3];
        netPos.array[i * 3 + 2] = Math.sin(bx * 1.5 + t * 3) * 0.02 * (1 - Math.abs(bx) / (d.W / 2));
      }
      netPos.needsUpdate = true;
      rollBall(ball, state.ball.vx, state.ball.vz, dt);
      const sq = squashY(state.ball.y);
      ball.scale.set(1 + (1 - sq) * 0.6, sq, 1 + (1 - sq) * 0.6);
      ballShadow.position.set(state.ball.x, 0.015, state.ball.z);
      const shScale = Math.max(0.4, 1 - state.ball.y * 0.12);
      ballShadow.scale.setScalar(shScale);
      ballShadow.material.opacity = 0.3 * shScale;

      // Keep the player in frame (Dec 16: ran offscreen under HIT):
      // camera follows x strongly and sits far enough back that the
      // baseline + controls never swallow the player.
      camera.position.set(state.you.x * 0.72, 13.5, Math.max(state.you.z, 9) + 13);
      camera.lookAt(state.you.x * 0.45, 0.5, -2.5);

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
        if (!started || hud.winner) return;
        if (e.target.closest('button') || e.target.closest('a')) return;
        aimRef.current = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
        actRef.current = true;
      }}
      style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#1a4d1a', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18 }}>🎾 TENNIS</div>
        <OrbButton fn="leave" href="/" accent={'#94a3b8'} ariaLabel="Leave" style={{ pointerEvents: 'auto', marginRight: 64 }}>
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
      <div style={{ position: 'absolute', top: 44, left: 12, zIndex: 5, pointerEvents: 'none', background: 'rgba(15,23,42,0.85)', color: '#f8fafc', padding: '5px 12px', borderRadius: 999, fontSize: 14, fontWeight: 800 }}>{hud.scoreText || '0–0 · 0–0 · 0–0'}</div>
      {hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 44, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.8)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 600 }}>{hud.message}</div>
        </div>
      )}
      {!started && !hud.winner && (
        // Menu art wrap (Merlin, 2026-11-01): generated storm-sky court
        // backdrop + readability scrim; the intro card and every control
        // below are untouched.
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/images/tennis/tennis-menu-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(5,8,18,0.72), rgba(5,8,18,0.55) 50%, rgba(5,8,18,0.88))' }} />
          <div style={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 56 }}>🎾</div>
          <div style={{ color: '#f8fafc', fontSize: 28, fontWeight: 800 }}>TENNIS</div>
          <div style={{ color: '#cbd5e1', fontSize: 15, maxWidth: 320 }}>Singles vs AI. Real ITF scoring: 15-30-40, games, sets, tie-break. Move with the joystick, tap HIT to swing.</div>
          <button type="button" onClick={() => setStarted(true)} style={{ marginTop: 8, background: '#ccff00', color: '#1a4d1a', border: 'none', borderRadius: 999, padding: '14px 40px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>PLAY</button>
          </div>
        </div>
      )}
      {hud.winner && (
        // Win art wrap (Merlin, 2026-11-01): generated sunbreak court
        // backdrop + readability scrim; the result card below is untouched.
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/images/tennis/tennis-win-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(8,8,10,0.72), rgba(8,8,10,0.6) 50%, rgba(8,8,10,0.9))' }} />
          <div style={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ color: hud.winner === 'you' ? '#ccff00' : '#f87171', fontSize: 34, fontWeight: 800 }}>{hud.winner === 'you' ? 'YOU WIN!' : 'AI wins.'}</div>
          <div style={{ color: '#cbd5e1', fontSize: 15 }}>{hud.scoreText}</div>
          <button type="button" onClick={() => { gameRef.current = createRacket('tennis'); setHud({ scoreText: '', message: '', winner: null }); setStarted(true); }} style={{ marginTop: 8, background: '#ccff00', color: '#1a4d1a', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>REMATCH</button>
          </div>
        </div>
      )}
      {started && !hud.winner && (
        <>
          <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
            <ControlsCore world="tennis" onMove={(x, y) => { joyRef.current = { x, y }; }} />
          </div>
          <button
            type="button"
            onPointerDown={(e) => { actRef.current = true; aimRef.current = joyRef.current.x; e.currentTarget.style.transform = 'scale(0.92)'; }}
            onPointerUp={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
            style={{ position: 'absolute', right: 20, bottom: 32, zIndex: 6, width: 104, height: 104, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 19, fontWeight: 800, background: '#ccff00', color: '#1a4d1a', transition: 'transform 90ms ease' }}
          >
            HIT
          </button>
        </>
      )}
    </div>
  );
}
