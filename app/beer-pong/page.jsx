// app/beer-pong/page.jsx — Olympus Beer Pong with Call Cam + Call Friend.
//
// 9-cup beer pong vs AI (Merlin, 2026-11-02): both sides rack 9 red Solo cups
// in a 1-2-3-3 triangle with the single-cup apexes POINTING AT EACH OTHER.
// Cups are solid (red outside, white inside, white rim, closed bottom) with
// the tops left open so the ball drops through.
// Call Cam: optional face-to-face video while you play (getUserMedia).
// Call Friend: summon an in-house friend to an Order 67 call from the header.

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { supabase } from '@/lib/supabase';
import { fetchFriends } from '@/lib/friends';

const CUPS_PER_SIDE = 9;
// Cup mouth sits at table-top (0.975) + cup height (0.35)
const CUP_TOP_Y = 1.325;
const TABLE_TOP_Y = 0.975;

function cupPositions(side) {
  // 9-cup rack: rows of 1-2-3-3. The single-cup apex POINTS AT THE OPPONENT
  // (Merlin, 2026-11-02): your apex at z=4.0 faces the AI side, the AI apex
  // at z=-4.0 faces your side — the two points aim at each other.
  const rows = [1, 2, 3, 3];
  const zBase = side === 'you' ? 4.0 : -4.0;
  const dir = side === 'you' ? 1 : -1;
  const positions = [];
  for (let r = 0; r < rows.length; r++) {
    const inRow = rows[r];
    for (let i = 0; i < inRow; i++) {
      positions.push({
        x: (i - (inRow - 1) / 2) * 0.55,
        z: zBase + dir * r * 0.5,
        alive: true,
      });
    }
  }
  return positions;
}

// Tight triangle of n cups, apex pointing at the opponent.
// Used for WSOBP re-racks (at 6/3/1 survivors) and 3-cup overtime.
function formationPositions(side, n) {
  const positions = [];
  const zBase = side === 'you' ? 4.0 : -4.0;
  const dir = side === 'you' ? 1 : -1;
  let row = 0;
  let placed = 0;
  let r = 1;
  while (placed < n) {
    const inRow = Math.min(r, n - placed);
    for (let i = 0; i < inRow; i++) {
      positions.push({
        x: (i - (inRow - 1) / 2) * 0.55,
        z: zBase + dir * row * 0.5,
      });
      placed++;
    }
    row++;
    r++;
  }
  return positions;
}

// Solid red Solo cup: red outer shell, white inner shell, white closed
// bottom, white rim. The top is left OPEN so the ball drops through.
// Geometries/materials are shared across all cups (built once, reused).
let soloCupAssets = null;
function getSoloCupAssets() {
  if (soloCupAssets) return soloCupAssets;
  const outerGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.35, 16, 1, true);
  const outerMat = new THREE.MeshStandardMaterial({ color: '#d92626', roughness: 0.35, metalness: 0.05 });
  const innerGeo = new THREE.CylinderGeometry(0.205, 0.148, 0.34, 16, 1, true);
  const innerMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5, side: THREE.BackSide });
  const bottomGeo = new THREE.CircleGeometry(0.148, 16);
  const bottomMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  const rimGeo = new THREE.TorusGeometry(0.22, 0.025, 8, 16);
  const rimMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  soloCupAssets = { outerGeo, outerMat, innerGeo, innerMat, bottomGeo, bottomMat, rimGeo, rimMat };
  return soloCupAssets;
}

function createSoloCup() {
  const a = getSoloCupAssets();
  const g = new THREE.Group();
  const outer = new THREE.Mesh(a.outerGeo, a.outerMat);
  outer.position.y = 0.175;
  const inner = new THREE.Mesh(a.innerGeo, a.innerMat);
  inner.position.y = 0.175;
  const bottom = new THREE.Mesh(a.bottomGeo, a.bottomMat);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.008;
  const rim = new THREE.Mesh(a.rimGeo, a.rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.35;
  g.add(outer, inner, bottom, rim);
  return g;
}

function makeRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export default function BeerPongPage() {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [callOn, setCallOn] = useState(false);
  const [hud, setHud] = useState({ you: CUPS_PER_SIDE, ai: CUPS_PER_SIDE, message: 'Opening toss — swipe up!', winner: null, turn: 'you', phase: 'toss', rebuttal: false });
  const [friendUI, setFriendUI] = useState({ open: false, loading: false, friends: [], error: '', sentTo: null, roomCode: '' });
  const gameRef = useRef(null);
  // Syncs React `started` into the Three.js effect without a render or DOM poll
  const startedRef = useRef(false);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  if (!gameRef.current) {
    gameRef.current = {
      youCups: cupPositions('you'),
      aiCups: cupPositions('ai'),
      ball: { x: 0, y: 1, z: 6, vx: 0, vy: 0, vz: 0, flying: false },
      turn: 'you',
      winner: null,
      mode: 'toss', // 'toss' | 'game' | 'rebuttal'
      toss: { you: null, ai: null }, // opening toss results (make = true)
      rebuttalWinner: null, // who cleared the last cup and awaits the rebuttal outcome
      busy: false, // true during re-rack/overtime notices so no throws sneak in
    };
  }

  // Call Cam (self view)
  const toggleCall = async () => {
    if (callOn) {
      const stream = videoRef.current?.srcObject;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
      setCallOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setCallOn(true);
    } catch (err) {
      const name = err && err.name;
      setHud((h) => ({ ...h, message:
        name === 'NotAllowedError' ? 'Camera blocked — allow camera in your browser settings, then tap Call Cam again.'
        : name === 'NotFoundError' ? 'No camera found on this device.'
        : name === 'NotReadableError' ? 'Camera is busy in another app — close it and try again.'
        : 'Camera unavailable right now — the game still works without it.' }));
    }
  };

  // Call Friend: pick an in-house friend, send them an Order 67 invite
  const openFriendPicker = async () => {
    setFriendUI({ open: true, loading: true, friends: [], error: '', sentTo: null, roomCode: '' });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || '';
      if (!token) {
        setFriendUI((f) => ({ ...f, loading: false, error: 'Sign in to call your friends.' }));
        return;
      }
      const data = await fetchFriends(token);
      setFriendUI((f) => ({ ...f, loading: false, friends: data.friends || [] }));
    } catch (err) {
      setFriendUI((f) => ({ ...f, loading: false, error: err?.message || 'Could not load friends.' }));
    }
  };

  const inviteFriend = async (friend) => {
    const friendId = friend.user_id;
    const friendName = friend.display_name || friend.username || 'your friend';
    setFriendUI((f) => ({ ...f, loading: true, error: '' }));
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || '';
      const roomCode = makeRoomCode();
      const res = await fetch('/api/friends/invite', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ friend_id: friendId, room_code: roomCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Invite failed (${res.status}).`);
      setFriendUI((f) => ({ ...f, loading: false, sentTo: friendName, roomCode }));
    } catch (err) {
      setFriendUI((f) => ({ ...f, loading: false, error: err?.message || 'Invite failed.' }));
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    // Transparent canvas — the Olympus beer art shows through as the room
    // backdrop (menu-dressing standard: art behind, gameplay untouched).
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 100);

    // Lighting: ambient + warm key + two arena spotlights over the table
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const sun = new THREE.DirectionalLight(0xffe0b3, 0.85);
    sun.position.set(0, 15, 5);
    scene.add(sun);
    const spotA = new THREE.SpotLight(0xffffff, 350, 60, Math.PI / 5, 0.5, 1.6);
    spotA.position.set(-7, 14, 5);
    spotA.target.position.set(0, 1, 0);
    scene.add(spotA, spotA.target);
    const spotB = new THREE.SpotLight(0xffd9a0, 260, 60, Math.PI / 5, 0.5, 1.6);
    spotB.position.set(7, 14, -5);
    spotB.target.position.set(0, 1, 0);
    scene.add(spotB, spotB.target);

    // Arena floor — dark, semi-transparent so the backdrop art glows through
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(26, 40),
      new THREE.MeshStandardMaterial({ color: '#1c0f38', roughness: 0.9, transparent: true, opacity: 0.78 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    scene.add(floor);

    // Table
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.15, 14),
      new THREE.MeshStandardMaterial({ color: '#5b3a1a', roughness: 0.6 })
    );
    table.position.y = 0.9;
    scene.add(table);
    // White center line + edge trim (real-table polish)
    const lineMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
    const centerLine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 14), lineMat);
    centerLine.position.set(0, TABLE_TOP_Y + 0.006, 0);
    scene.add(centerLine);
    for (const ex of [-1.47, 1.47]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 14), lineMat);
      edge.position.set(ex, TABLE_TOP_Y + 0.006, 0);
      scene.add(edge);
    }
    for (const [lx, lz] of [[-1.3, -6.5], [1.3, -6.5], [-1.3, 6.5], [1.3, 6.5]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), new THREE.MeshStandardMaterial({ color: '#3a2a1a' }));
      leg.position.set(lx, 0.45, lz);
      scene.add(leg);
    }

    // Cups — solid red Solo cups, tops open.
    // (Fix 2026-11-02: the old loop shadowed the position data with the mesh
    // variable, so group positions were set from undefined mesh.x/mesh.z and
    // every cup landed at NaN — invisible. Positions now come from the data.)
    const cupMeshes = { you: [], ai: [] };
    for (const side of ['you', 'ai']) {
      const cupData = gameRef.current[side === 'you' ? 'youCups' : 'aiCups'];
      for (const pos of cupData) {
        const cupGroup = createSoloCup();
        cupGroup.position.set(pos.x, TABLE_TOP_Y, pos.z);
        scene.add(cupGroup);
        cupMeshes[side].push(cupGroup);
      }
    }

    // Ball
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })
    );
    scene.add(ball);

    // Swipe to toss
    let swipeStart = null;
    const onPointerDown = (e) => { swipeStart = { x: e.clientX, y: e.clientY, t: Date.now() }; };
    const onPointerUp = (e) => {
      if (!swipeStart || !startedRef.current) return;
      const g = gameRef.current;
      if (g.turn !== 'you' || g.ball.flying || g.winner || g.busy) return;
      const dy = swipeStart.y - e.clientY; // upward swipe = positive
      const dx = e.clientX - swipeStart.x;
      const dt = Math.max(50, Date.now() - swipeStart.t);
      if (dy > 30) {
        const power = Math.min(1.5, dy / 200 + 0.5);
        g.ball.flying = true;
        g.ball.x = 0; g.ball.y = 1.3; g.ball.z = 6;
        g.ball.vx = (dx / dt) * 2;
        g.ball.vy = 4.5 * power;
        g.ball.vz = -(6 + power * 6);
        setHud((h) => ({ ...h, message: '' }));
      }
      swipeStart = null;
    };
    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);
    // Mobile: vertical swipes must reach the toss handler, not scroll/zoom the page
    dom.style.touchAction = 'none';

    const onResize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let cancelled = false;

    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const g = gameRef.current;

      if (g.ball.flying) {
        const b = g.ball;
        b.vy -= 9.8 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;

        // Check cup hits (AI side cups when you throw)
        const targetCups = g.turn === 'you' ? g.aiCups : g.youCups;
        const meshes = g.turn === 'you' ? cupMeshes.ai : cupMeshes.you;
        for (let i = 0; i < targetCups.length; i++) {
          const cup = targetCups[i];
          if (!cup.alive) continue;
          const dx = b.x - cup.x;
          const dz = b.z - cup.z;
          // Ball drops into the open cup mouth
          if (Math.hypot(dx, dz) < 0.24 && b.y < CUP_TOP_Y && b.y > 0.9 && b.vy < 0) {
            b.flying = false;
            if (g.mode === 'toss') {
              // Opening toss: a make counts, but the cup stays racked
              if (g.toss) handleTossResult(g.turn, true);
            } else {
              cup.alive = false;
              meshes[i].visible = false;
              onCupSunk(g.turn);
            }
            break;
          }
        }
        // Missed everything — ball lands
        if (b.flying && (b.y < 0.95 || Math.abs(b.z) > 8)) {
          b.flying = false;
          onThrowMissed(g.turn);
        }
      }
      ball.position.set(g.ball.x, g.ball.y, g.ball.z);
      ball.visible = g.ball.flying || g.turn === 'you';

      camera.position.set(0, 4.5, 10);
      camera.lookAt(0, 1, -2);

      renderer.render(scene, camera);
    };

    const aiThrow = () => {
      const g = gameRef.current;
      if (g.winner || g.turn !== 'ai' || g.busy) return;
      // AI aims at a random live cup
      const live = g.youCups.filter((c) => c.alive);
      if (!live.length) return;
      const target = live[Math.floor(Math.random() * live.length)];
      g.ball.flying = true;
      g.ball.x = 0; g.ball.y = 1.3; g.ball.z = -6;
      // 55% accuracy
      const hit = Math.random() < 0.55;
      const tx = hit ? target.x : target.x + (Math.random() - 0.5) * 1.5;
      const tz = hit ? target.z : target.z + (Math.random() - 0.5) * 1.5;
      const airTime = 0.8;
      g.ball.vx = (tx - g.ball.x) / airTime;
      g.ball.vz = (tz - g.ball.z) / airTime;
      g.ball.vy = 4.2;
    };

    // ---- WSOBP singles rules: opening toss, rebuttal, overtime, re-racks ----
    const RERACK_AT = [6, 3, 1];

    function rerackSide(side) {
      // Reform survivors into a tight triangle, apex toward the opponent
      // (WSOBP re-rack at 6/3/1)
      const g = gameRef.current;
      const cups = side === 'you' ? g.youCups : g.aiCups;
      const meshes = side === 'you' ? cupMeshes.you : cupMeshes.ai;
      const aliveIdx = [];
      for (let i = 0; i < cups.length; i++) if (cups[i].alive) aliveIdx.push(i);
      const pos = formationPositions(side, aliveIdx.length);
      for (let p = 0; p < aliveIdx.length; p++) {
        const i = aliveIdx[p];
        cups[i].x = pos[p].x;
        cups[i].z = pos[p].z;
        meshes[i].position.set(pos[p].x, TABLE_TOP_Y, pos[p].z);
      }
    }

    function afterSinkMaybeRerack(targetSide, remaining, next) {
      const g = gameRef.current;
      if (RERACK_AT.includes(remaining)) {
        g.busy = true;
        rerackSide(targetSide);
        setHud((h) => ({ ...h, message: '🔺 RE-RACK! Tight triangle.' }));
        setTimeout(() => { g.busy = false; next(); }, 1300);
      } else {
        next();
      }
    }

    function onCupSunk(shooter) {
      const g = gameRef.current;
      const targetSide = shooter === 'you' ? 'ai' : 'you';
      const targetCups = targetSide === 'you' ? g.youCups : g.aiCups;
      const remaining = targetCups.filter((c) => c.alive).length;
      const counts = shooter === 'you' ? { ai: remaining } : { you: remaining };

      if (g.mode === 'rebuttal') {
        // WSOBP singles rebuttal: the loser keeps shooting until they miss
        if (remaining === 0) {
          g.busy = true;
          setHud((h) => ({ ...h, ...counts, message: 'REBUTTAL COMPLETE — OVERTIME!' }));
          setTimeout(() => startOvertime(shooter), 1400);
          return;
        }
        setHud((h) => ({ ...h, ...counts }));
        afterSinkMaybeRerack(targetSide, remaining, () => {
          g.turn = shooter;
          setHud((h) => ({
            ...h,
            turn: shooter,
            message: shooter === 'you'
              ? `REDEMPTION! ${remaining} to go — shoot again!`
              : `AI rebuttal… ${remaining} to clear.`,
          }));
          if (shooter === 'ai') setTimeout(aiThrow, 1200);
        });
        return;
      }

      // Normal play
      setHud((h) => ({
        ...h,
        ...counts,
        message: shooter === 'you' ? (remaining === 0 ? '' : 'NICE SHOT!') : 'They sank one.',
      }));
      if (remaining === 0) {
        beginRebuttal(shooter);
        return;
      }
      afterSinkMaybeRerack(targetSide, remaining, () => {
        const next = shooter === 'you' ? 'ai' : 'you';
        g.turn = next;
        setHud((h) => ({
          ...h,
          turn: next,
          message: next === 'you' ? 'Your turn — swipe up to toss!' : h.message,
        }));
        if (next === 'ai') setTimeout(aiThrow, 1200);
      });
    }

    function onThrowMissed(shooter) {
      const g = gameRef.current;
      if (g.mode === 'toss') {
        if (g.toss) handleTossResult(shooter, false);
        return;
      }
      if (g.mode === 'rebuttal') {
        // Rebuttal failed — the player who cleared the last cup wins
        g.winner = g.rebuttalWinner;
        g.mode = 'game';
        g.rebuttalWinner = null;
        setHud((h) => ({ ...h, winner: g.winner, rebuttal: false, message: '' }));
        return;
      }
      const next = shooter === 'you' ? 'ai' : 'you';
      g.turn = next;
      setHud((h) => ({ ...h, turn: next, message: next === 'ai' ? 'Miss. Their turn.' : 'They missed. Your turn!' }));
      if (next === 'ai') setTimeout(aiThrow, 1200);
    }

    function beginRebuttal(clearedBy) {
      // WSOBP: always an opportunity for redemption — no lockouts
      const g = gameRef.current;
      const rebuttalShooter = clearedBy === 'you' ? 'ai' : 'you';
      const victimCups = clearedBy === 'you' ? g.youCups : g.aiCups;
      const toClear = victimCups.filter((c) => c.alive).length;
      g.mode = 'rebuttal';
      g.rebuttalWinner = clearedBy;
      g.turn = rebuttalShooter;
      setHud((h) => ({
        ...h,
        rebuttal: true,
        turn: rebuttalShooter,
        message: rebuttalShooter === 'ai'
          ? `LAST CUP DOWN! AI gets rebuttal — ${toClear} to clear.`
          : `LAST CUP DOWN! REDEMPTION — clear their ${toClear} to force overtime!`,
      }));
      if (rebuttalShooter === 'ai') setTimeout(aiThrow, 1500);
    }

    function startOvertime(firstShooter) {
      // WSOBP: successful rebuttal → 3 cups per side in a tight triangle
      const g = gameRef.current;
      g.busy = false;
      for (const side of ['you', 'ai']) {
        const cups = side === 'you' ? g.youCups : g.aiCups;
        const meshes = side === 'you' ? cupMeshes.you : cupMeshes.ai;
        const pos = formationPositions(side, 3);
        for (let i = 0; i < cups.length; i++) {
          const alive = i < pos.length;
          cups[i].alive = alive;
          meshes[i].visible = alive;
          if (alive) {
            cups[i].x = pos[i].x;
            cups[i].z = pos[i].z;
            meshes[i].position.set(pos[i].x, TABLE_TOP_Y, pos[i].z);
          }
        }
      }
      g.mode = 'game';
      g.rebuttalWinner = null;
      g.turn = firstShooter;
      setHud((h) => ({
        ...h,
        you: 3,
        ai: 3,
        rebuttal: false,
        turn: firstShooter,
        message: firstShooter === 'you' ? 'OVERTIME! 3 cups each — your ball!' : 'OVERTIME! 3 cups each — AI shoots first.',
      }));
      if (firstShooter === 'ai') setTimeout(aiThrow, 1200);
    }

    function handleTossResult(shooter, made) {
      // Opening toss (WSOBP): one ball each; winner shoots first
      const g = gameRef.current;
      g.toss[shooter] = made;
      if (shooter === 'you') {
        g.turn = 'ai';
        setHud((h) => ({ ...h, turn: 'ai', message: made ? 'You made your toss! AI tosses…' : 'Your toss missed. AI tosses…' }));
        setTimeout(aiThrow, 1000);
        return;
      }
      const youMade = g.toss.you;
      const aiMade = g.toss.ai;
      if (youMade && !aiMade) {
        startRealGame('you', 'You won the toss — you shoot first!');
      } else if (aiMade && !youMade) {
        startRealGame('ai', 'AI won the toss — they shoot first.');
      } else {
        // Tie (both made or both missed): toss again
        g.toss = { you: null, ai: null };
        g.turn = 'you';
        setHud((h) => ({ ...h, turn: 'you', message: 'Toss tied! Swipe up to toss again.' }));
      }
    }

    function startRealGame(first, message) {
      const g = gameRef.current;
      g.mode = 'game';
      g.toss = null;
      g.turn = first;
      setHud((h) => ({ ...h, phase: 'play', turn: first, message }));
      if (first === 'ai') setTimeout(aiThrow, 1000);
    }

    // Skippable toss (called from the SKIP TOSS button)
    gameRef.current.skipToss = () => {
      const g = gameRef.current;
      if (!g || g.mode !== 'toss' || g.winner) return;
      g.busy = false;
      g.ball.flying = false;
      g.ball.x = 0; g.ball.y = 1; g.ball.z = 6;
      const first = Math.random() < 0.5 ? 'you' : 'ai';
      startRealGame(first, first === 'you' ? 'Toss skipped — you shoot first!' : 'Toss skipped — AI shoots first.');
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', backgroundColor: '#1a0f2e', backgroundImage: 'url(/images/beer-pong/beer-pong-menu-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      {/* Press feedback for every tappable control (taste-neutral, no art change) */}
      <style>{`
        .bp-btn { -webkit-tap-highlight-color: transparent; touch-action: manipulation; user-select: none; transition: transform .09s ease, filter .09s ease; }
        .bp-btn:active { transform: scale(.93); filter: brightness(1.2); }
        .bp-btn:disabled { opacity: .5; }
      `}</style>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 16 }}>🍺 BEER PONG <span style={{ fontSize: 13 }}>{hud.you}v{hud.ai}</span></div>
        <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
          <button type="button" className="bp-btn" onClick={openFriendPicker} style={{ background: 'rgba(15,23,42,0.8)', color: '#fff', border: '1px solid #475569', borderRadius: 999, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            📞 Call Friend
          </button>
          <button type="button" className="bp-btn" onClick={toggleCall} style={{ background: callOn ? '#16a34a' : 'rgba(15,23,42,0.8)', color: '#fff', border: '1px solid #475569', borderRadius: 999, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            {callOn ? '📹 Call On' : '📹 Call Cam'}
          </button>
          <a href="/" className="bp-btn" style={{ color: '#94a3b8', fontSize: 13, textDecoration: 'none', alignSelf: 'center' }}>✕</a>
        </div>
      </div>

      {/* Call Cam video — one element only, shown/hidden with callOn.
          (Fix 2026-11-02: a second duplicate <video> shared this ref, so the
          stream landed on the hidden element and the PiP showed nothing.) */}
      <video ref={videoRef} playsInline muted style={{ display: callOn ? 'block' : 'none', position: 'absolute', top: 104, right: 12, width: 110, height: 150, objectFit: 'cover', borderRadius: 12, border: '2px solid #16a34a', zIndex: 6, background: '#000' }} />

      {/* Call Friend picker */}
      {friendUI.open && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(8,4,18,0.78)', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 340, background: '#17102e', border: '1px solid #4c3a7a', borderRadius: 16, padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 16 }}>📞 Call a friend</div>
              <button type="button" className="bp-btn" onClick={() => setFriendUI((f) => ({ ...f, open: false }))} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 18, cursor: 'pointer' }}>✕</button>
            </div>
            {friendUI.loading && <div style={{ color: '#cbd5e1', fontSize: 14, padding: '12px 0' }}>Loading…</div>}
            {friendUI.error && !friendUI.loading && (
              <div style={{ color: '#f87171', fontSize: 14, padding: '12px 0' }}>{friendUI.error}</div>
            )}
            {!friendUI.loading && !friendUI.error && !friendUI.sentTo && friendUI.friends.length === 0 && (
              <div style={{ color: '#cbd5e1', fontSize: 14, padding: '12px 0' }}>No friends yet — add some from your profile, then call them into the game.</div>
            )}
            {!friendUI.loading && !friendUI.sentTo && friendUI.friends.map((fr) => (
              <button
                key={fr.user_id}
                type="button"
                className="bp-btn"
                disabled={friendUI.loading}
                onClick={() => inviteFriend(fr)}
                style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid #3b2d63', borderRadius: 12, padding: '10px 12px', marginBottom: 8, cursor: 'pointer', color: '#f8fafc', fontSize: 14, fontWeight: 600, textAlign: 'left' }}
              >
                <span style={{ fontSize: 20 }}>👤</span>
                <span>{fr.online ? '🟢 ' : '⚪ '}{fr.display_name || fr.username || 'Friend'}{fr.online && fr.realm ? ` · in ${fr.realm}` : ''}</span>
              </button>
            ))}
            {!friendUI.loading && friendUI.sentTo && (
              <div style={{ textAlign: 'center', padding: '8px 0' }}>
                <div style={{ color: '#4ade80', fontWeight: 800, fontSize: 15, marginBottom: 6 }}>Invite sent to {friendUI.sentTo}!</div>
                <div style={{ color: '#cbd5e1', fontSize: 13, marginBottom: 4 }}>Room code</div>
                <div style={{ color: '#fbbf24', fontWeight: 800, fontSize: 24, letterSpacing: 4, marginBottom: 12 }}>{friendUI.roomCode}</div>
                <button
                  type="button"
                  className="bp-btn"
                  onClick={() => window.open(`/order-67?code=${encodeURIComponent(friendUI.roomCode)}`, '_blank', 'noopener')}
                  style={{ background: '#f59e0b', color: '#1a0f2e', border: 'none', borderRadius: 999, padding: '12px 28px', fontSize: 15, fontWeight: 800, cursor: 'pointer' }}
                >
                  Open Order 67 call
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 64, left: 12, right: 12, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.8)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 600 }}>{hud.message}</div>
        </div>
      )}

      {hud.rebuttal && !hud.winner && (
        <div style={{ position: 'absolute', top: 104, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(220,38,38,0.9)', color: '#fff', padding: '4px 14px', borderRadius: 999, fontSize: 12, fontWeight: 800 }}>🔥 REBUTTAL</div>
        </div>
      )}

      {started && hud.phase === 'toss' && !hud.winner && (
        <div style={{ position: 'absolute', bottom: 28, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center' }}>
          <button type="button" className="bp-btn" onClick={() => gameRef.current.skipToss && gameRef.current.skipToss()} style={{ background: 'rgba(15,23,42,0.8)', color: '#cbd5e1', border: '1px solid #475569', borderRadius: 999, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>SKIP TOSS</button>
        </div>
      )}

      {!started && !hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          {/* Beer art wrap (Merlin, 2026-11-01): generated backdrop +
              readability scrim; the card and every control below are
              untouched. */}
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/images/beer-pong/beer-pong-menu-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(12,6,22,0.72) 0%, rgba(12,6,22,0.55) 50%, rgba(12,6,22,0.85) 100%)' }} />
          <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 56 }}>🍺</div>
          <div style={{ color: '#f8fafc', fontSize: 28, fontWeight: 800 }}>BEER PONG</div>
          <div style={{ color: '#cbd5e1', fontSize: 15, maxWidth: 320 }}>9 cups each vs AI — official WSOBP singles rules: opening toss, rebuttals, re-racks & overtime. Triangles point at each other. Swipe UP on the table to toss.</div>
          <button type="button" className="bp-btn" onClick={() => setStarted(true)} style={{ marginTop: 8, background: '#f59e0b', color: '#1a0f2e', border: 'none', borderRadius: 999, padding: '14px 40px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>RACK 'EM</button>
          </div>
        </div>
      )}
      {hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          {/* Beer art wrap (Merlin, 2026-11-01): same backdrop + scrim on
              the winner screen; the card and every control below are
              untouched. */}
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/images/beer-pong/beer-pong-menu-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(12,6,22,0.72) 0%, rgba(12,6,22,0.55) 50%, rgba(12,6,22,0.85) 100%)' }} />
          <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ color: hud.winner === 'you' ? '#fbbf24' : '#f87171', fontSize: 34, fontWeight: 800 }}>{hud.winner === 'you' ? 'YOU WIN!' : 'AI wins.'}</div>
          <button type="button" className="bp-btn" onClick={() => window.location.reload()} style={{ marginTop: 8, background: '#f59e0b', color: '#1a0f2e', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>REMATCH</button>
          </div>
        </div>
      )}
    </div>
  );
}
