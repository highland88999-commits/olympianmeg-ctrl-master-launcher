// app/volleyball/page.jsx — Olympus Volleyball: 2v2 beach volleyball.
//
// You + AI teammate vs 2 AI. Rally scoring, best of 3 sets
// (21/21/15, win by 2). Rules in lib/sports/volleyball.js (pure, node-tested).

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { createVolleyball, stepVolleyball, serveBall, stepServe, beginServe, SERVE_WINDOW, SET_PAUSE, COURT_W, COURT_L, NET_H } from '@/lib/sports/volleyball.js';
import { loadSportPlayer } from '@/lib/sports/player-models.js';
import { cachedMaps, sandMaps, netTexture, volleyballMaps, phaseFor } from '@/lib/sports/cgi.js';
import { cachePlayerBones, applyPlayerPose } from '@/lib/sports/hockey-player-look.js';
import { computeVolleyPose, VOLLEY_ACTION_DURATIONS } from '@/lib/sports/volleyball-animation.js';
import { volleyballWrap, wireVolleyballWrap } from '@/lib/sports/volleyball-wraps.js';
import {
  makeVolleyRoomCode, normalizeVolleyRoomCode, volleyInviteUrl,
  parseVolleyRoom, createVolleyLobby, joinVolleyLobby,
  toggleVolleyReady, volleyLobbySummary,
} from '@/lib/sports/volleyball-pvp.js';
import { fetchFriends } from '@/lib/friends';
import { supabase } from '@/lib/supabase';

const TEAM_COLORS = { blue: '#3b82f6', red: '#ef4444' };

// Subtle press feedback for menu/action buttons: brief shrink on pointer
// down, released on up/cancel/leave. No layout change.
const pressable = {
  onPointerDown: (e) => { e.currentTarget.style.transform = 'scale(0.95)'; },
  onPointerUp: (e) => { e.currentTarget.style.transform = ''; },
  onPointerCancel: (e) => { e.currentTarget.style.transform = ''; },
  onPointerLeave: (e) => { e.currentTarget.style.transform = ''; },
};
const PRESS_TRANSITION = 'transform 0.08s ease';

export default function VolleyballPage() {
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const actRef = useRef(false);
  const spikeRef = useRef(false);
  const [lobby, setLobby] = useState(null);
  const [lobbyRole, setLobbyRole] = useState('host'); // my seat: host created, guest joined
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [friends, setFriends] = useState([]);
  const [lobbyNote, setLobbyNote] = useState('');
  const [infoShown, setInfoShown] = useState(true);
  const infoTimerRef = useRef(null);
  const [started, setStarted] = useState(false);
  const lobbyChannelRef = useRef(null);
  const lobbyClientIdRef = useRef(null);
  if (!lobbyClientIdRef.current) {
    lobbyClientIdRef.current = `v-${Math.random().toString(36).slice(2, 10)}`;
  }
  const [hud, setHud] = useState({ blue: 0, red: 0, setsBlue: 0, setsRed: 0, set: 1, message: '', prompt: '', winner: null, spikeReady: false, volleys: 0 });
  const hudPrevRef = useRef('');
  const startedRef = useRef(false);

  if (!gameRef.current) gameRef.current = createVolleyball();

  useEffect(() => { startedRef.current = started; }, [started]);

  const armInfoFade = () => {
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    infoTimerRef.current = setTimeout(() => setInfoShown(false), 7000);
  };
  useEffect(() => {
    armInfoFade();
    const room = parseVolleyRoom(window.location.search);
    if (room) {
      setLobbyRole('guest');
      setLobby(joinVolleyLobby(createVolleyLobby(room, 'Host'), 'You'));
      setLobbyOpen(true);
      setLobbyNote(`Joined room ${room} from invite link.`);
    }
    return () => clearTimeout(infoTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lobby realtime: Supabase broadcast channel volley-<code> carries
  // presence (who is in the room) and ready-state sync between the
  // two phones. The rally itself still plays vs AI with the friend
  // slot reserved — only the lobby syncs live, nothing faked.
  const myLobbyRole = lobbyRole;
  useEffect(() => {
    if (!lobby || !lobby.code) return undefined;
    const code = lobby.code;
    const role = myLobbyRole;
    let channel = null;
    const applyRemote = (remoteRole, name, ready) => {
      if (remoteRole !== 'host' && remoteRole !== 'guest') return;
      setLobby((cur) => {
        if (!cur || cur.code !== code) return cur;
        if (remoteRole === 'guest') {
          const guest = { name: name || (cur.guest && cur.guest.name) || 'Friend', ready: !!ready };
          if (cur.guest && cur.guest.name === guest.name && cur.guest.ready === guest.ready) return cur;
          return { ...cur, guest };
        }
        if (cur.host.ready === !!ready) return cur;
        return { ...cur, host: { ...cur.host, ready: !!ready } };
      });
    };
    try {
      channel = supabase.channel(`volley-${code}`, {
        config: {
          broadcast: { self: false },
          presence: { key: lobbyClientIdRef.current },
        },
      });
      channel.on('broadcast', { event: 'ready' }, ({ payload }) => {
        if (payload && payload.clientId !== lobbyClientIdRef.current) {
          applyRemote(payload.role, payload.name, payload.ready);
        }
      });
      channel.on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        for (const entries of Object.values(state)) {
          for (const entry of entries || []) {
            if (entry && entry.clientId !== lobbyClientIdRef.current) {
              applyRemote(entry.role, entry.name, entry.ready);
            }
          }
        }
      });
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          lobbyChannelRef.current = channel;
          channel.track({
            clientId: lobbyClientIdRef.current,
            role,
            name: role === 'guest' ? 'Friend' : 'Host',
            ready: false,
          });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setLobbyNote('Lobby live sync unavailable right now — the invite link still works.');
        }
      });
    } catch {
      setLobbyNote('Lobby live sync unavailable right now — the invite link still works.');
    }
    return () => {
      if (lobbyChannelRef.current === channel) lobbyChannelRef.current = null;
      if (channel) { try { supabase.removeChannel(channel); } catch { /* already gone */ } }
    };
    // Re-subscribe only when the room or my seat in it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lobby && lobby.code, myLobbyRole]);

  // My ready toggle goes out on the channel (broadcast + presence).
  const myReady = lobby
    ? (myLobbyRole === 'guest' ? !!(lobby.guest && lobby.guest.ready) : !!lobby.host.ready)
    : false;
  useEffect(() => {
    const channel = lobbyChannelRef.current;
    if (!channel || !lobby) return;
    const payload = {
      clientId: lobbyClientIdRef.current,
      role: myLobbyRole,
      name: myLobbyRole === 'guest' ? 'Friend' : lobby.host.name,
      ready: myReady,
    };
    try {
      channel.send({ type: 'broadcast', event: 'ready', payload });
      channel.track(payload);
    } catch { /* channel closing — presence sync will settle it */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myReady, myLobbyRole]);

  const openLobby = async () => {
    setLobbyOpen(true);
    if (!lobby) { setLobbyRole('host'); setLobby(createVolleyLobby(makeVolleyRoomCode(), 'You')); }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session && session.access_token;
      if (!token) { setLobbyNote('Sign in to see friends here — the invite link still works.'); return; }
      const data = await fetchFriends(token);
      setFriends(data.friends || []);
    } catch { setLobbyNote('Friends list unavailable right now — the invite link still works.'); }
  };
  const shareInvite = async (code) => {
    const url = volleyInviteUrl(code, window.location.origin);
    try {
      if (navigator.share) { await navigator.share({ title: 'Volleyball', text: `Join my volleyball room ${code}`, url }); setLobbyNote('Invite shared!'); }
      else if (navigator.clipboard) { await navigator.clipboard.writeText(url); setLobbyNote('Invite link copied.'); }
      else setLobbyNote(url);
    } catch { /* dismissed */ }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f2a65a'); // sunset, unified with landing art
    scene.fog = new THREE.Fog(0xe88a5a, 40, 130);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 200);

    scene.add(new THREE.AmbientLight(0xffd9b0, 0.75));
    const sun = new THREE.DirectionalLight(0xffb36b, 1.15);
    sun.position.set(-14, 9, -18); // low sunset sun over the ocean
    // Sunset sky dome: gradient canvas now, wrap art when it lands.
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 64; skyCanvas.height = 256;
    const skyCtx = skyCanvas.getContext('2d');
    const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
    skyGrad.addColorStop(0, '#3a4a8a');
    skyGrad.addColorStop(0.45, '#c95a7a');
    skyGrad.addColorStop(0.72, '#f2a65a');
    skyGrad.addColorStop(1, '#ffd98f');
    skyCtx.fillStyle = skyGrad;
    skyCtx.fillRect(0, 0, 64, 256);
    const skyMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyCanvas), side: THREE.BackSide, fog: false });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), skyMat);
    scene.add(skyDome);
    const wrapLoader = new THREE.TextureLoader();
    wireVolleyballWrap(THREE, wrapLoader, skyMat, 'volley-sky-sunset');
    scene.add(sun);

    // Sand court — CGI grain + wind ripples in a seeded colour/bump pair.
    const sandPair = cachedMaps('sand', 0x5a4d, sandMaps);
    sandPair.map.repeat.set(4, 4);
    sandPair.bumpMap.repeat.set(4, 4);
    const sand = new THREE.Mesh(
      new THREE.PlaneGeometry(COURT_W + 8, COURT_L + 8),
      new THREE.MeshStandardMaterial({ map: sandPair.map, bumpMap: sandPair.bumpMap, bumpScale: 0.5, roughness: 1 })
    );
    sand.rotation.x = -Math.PI / 2;
    scene.add(sand);
    wireVolleyballWrap(THREE, wrapLoader, sand.material, 'volley-sand');
    // Court lines
    const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    wireVolleyballWrap(THREE, wrapLoader, lineMat, 'volley-court-line');
    const mkLine = (w, d, x, z) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), lineMat);
      line.position.set(x, 0.01, z);
      scene.add(line);
    };
    mkLine(COURT_W, 0.15, 0, COURT_L / 2);
    mkLine(COURT_W, 0.15, 0, -COURT_L / 2);
    mkLine(0.15, COURT_L, -COURT_W / 2, 0);
    mkLine(0.15, COURT_L, COURT_W / 2, 0);

    // Net — woven grid from the seeded net texture, white tape on top.
    const netPost = new THREE.CylinderGeometry(0.08, 0.08, NET_H + 0.5, 8);
    const postMat = new THREE.MeshStandardMaterial({ color: '#666666' });
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(netPost, postMat);
      post.position.set(sx * (COURT_W / 2 + 0.3), (NET_H + 0.5) / 2, 0);
      scene.add(post);
    }
    const volleyNetTex = netTexture();
    volleyNetTex.repeat.set(6, 2);
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(COURT_W + 0.6, NET_H),
      new THREE.MeshBasicMaterial({ map: volleyNetTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    );
    net.position.set(0, NET_H / 2, 0);
    scene.add(net);
    const netTape = new THREE.Mesh(
      new THREE.BoxGeometry(COURT_W + 0.6, 0.09, 0.06),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 })
    );
    netTape.position.set(0, NET_H, 0);
    scene.add(netTape);
    wireVolleyballWrap(THREE, wrapLoader, netTape.material, 'volley-net-tape');

    // Environment — ocean beyond the far baseline, beach umbrellas at the
    // corners. The camera looks toward -z from behind you, so the sea
    // sits in the background of play.
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 40),
      new THREE.MeshStandardMaterial({ color: '#2a7a9a', roughness: 0.2, metalness: 0.2, emissive: '#7a3a1a', emissiveIntensity: 0.35 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, -0.05, -(COURT_L / 2 + 24));
    scene.add(ocean);
    wireVolleyballWrap(THREE, wrapLoader, ocean.material, 'volley-ocean');
    const umbrellaColors = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
    const umbrellaPoleMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.7 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), umbrellaPoleMat);
      pole.position.set(sx * (COURT_W / 2 + 5), 1.2, sz * (COURT_L / 2 + 4));
      scene.add(pole);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.9, 0.7, 10),
        new THREE.MeshStandardMaterial({ color: umbrellaColors[i % umbrellaColors.length], roughness: 0.8, side: THREE.DoubleSide })
      );
      canopy.position.set(sx * (COURT_W / 2 + 5), 2.6, sz * (COURT_L / 2 + 4));
      scene.add(canopy);
    });

    // Players (shared materials per team — built once, not once per player)
    const bodyMats = {
      blue: new THREE.MeshStandardMaterial({ color: TEAM_COLORS.blue, roughness: 0.6 }),
      red: new THREE.MeshStandardMaterial({ color: TEAM_COLORS.red, roughness: 0.6 }),
    };
    const headMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.5 });
    const playerMeshes = {};
    // TRIPO RIGGED PLAYERS (Merlin, 2026-11-03): Batch 9 GLB models.
    for (const p of gameRef.current.players) {
      const g = new THREE.Group();
      g.userData.isHuman = p.isHuman;
      scene.add(g);
      playerMeshes[p.id] = g;
      loadSportPlayer('volleyball').then((model) => {
        model.userData.setTeamColor(TEAM_COLORS[p.team]);
        g.add(model);
        g.userData.bones = cachePlayerBones(model);
        g.userData.phase = phaseFor(p.id);
        g.userData.action = null;
        g.userData.actionAt = 0;
        wireVolleyballWrap(THREE, wrapLoader,
          (model.userData.teamMaterials || [])[0],
          p.team === 'blue' ? 'volley-jersey-blue' : 'volley-jersey-red');
      }).catch(() => {
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.35, 0.7, 4, 10),
          bodyMats[p.team]
        );
        body.position.y = 0.9;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.25, 12, 10),
          headMat
        );
        head.position.y = 1.65;
        g.add(body, head);
        // Fallback arms hang down-forward — never a T-pose.
        for (const sx of [-1, 1]) {
          const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 4, 8), bodyMats[p.team]);
          arm.position.set(sx * 0.45, 1.05, 0.12);
          arm.rotation.z = sx * 0.5;
          arm.rotation.x = -0.5;
          g.add(arm);
        }
      });
    }
    // Highlight ring for you
    const youRing = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.8, 20),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', side: THREE.DoubleSide })
    );
    youRing.rotation.x = -Math.PI / 2;
    youRing.position.y = 0.02;
    scene.add(youRing);

    // Ball — panelled (blue / yellow / white) with grain; spins with its
    // flight and casts a shadow that shrinks as it climbs.
    const volleyBall = cachedMaps('volleyball', 0xb011, volleyballMaps);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 18),
      new THREE.MeshStandardMaterial({ map: volleyBall.map, bumpMap: volleyBall.bumpMap, bumpScale: 0.3, roughness: 0.4 })
    );
    scene.add(ball);
    const volleyShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 20),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false })
    );
    volleyShadow.rotation.x = -Math.PI / 2;
    volleyShadow.position.y = 0.02;
    scene.add(volleyShadow);
    const prevVolleyBall = { x: 0, y: 0, z: 0 };
    const volleyRollAxis = new THREE.Vector3();
    const prevVolleyPos = {};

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
      const you = state.players.find((p) => p.isHuman);

      // REMATCH swaps in a fresh game object — drop any leftover message
      // from the previous match.
      if (frame.lastGame !== state) {
        frame.lastGame = state;
        msgRef.current = '';
      }

      if (startedRef.current && state.status === 'rally' && you) {
        stepVolleyball(state, dt, { mx: joyRef.current.x, mz: -joyRef.current.y, act: actRef.current, spike: spikeRef.current }, Math.random);
        actRef.current = false;
        spikeRef.current = false;
        for (const ev of state.events) {
          // Banner shows briefly, then clears — never stuck all rally.
          if (ev.type === 'point') { msgRef.current = ev.team === 'blue' ? 'Point!' : 'Their point.'; msgRef.at = now; }
          if (ev.type === 'fault') { msgRef.current = ev.team === 'blue' ? 'Too many touches!' : 'Their fault — point!'; msgRef.at = now; }
          if (ev.type === 'set') { msgRef.current = `Set ${ev.set}: ${ev.winner === 'blue' ? 'yours!' : 'theirs.'}`; msgRef.at = now; }
          if (ev.type === 'spike') { msgRef.current = ev.team === 'blue' ? 'SPIKE!' : 'Their spike!'; msgRef.at = now; }
          if (ev.type === 'win') msgRef.current = '';
          if ((ev.type === 'hit' || ev.type === 'spike') && playerMeshes[ev.playerId]) {
            playerMeshes[ev.playerId].userData.action = ev.type === 'spike' ? 'spike' : (ev.kind || 'bump');
            playerMeshes[ev.playerId].userData.actionAt = now;
          }
        }
      } else if (startedRef.current && state.status === 'serve') {
        // Serve window: the human server taps HIT to serve; AI serves after a
        // beat; anyone still holding the ball at 8s gets an auto-serve.
        const server = state.players.find((p) => p.id === state.lastServer[state.serving]);
        const humanServing = !!(server && server.isHuman);
        const expired = stepServe(state, dt, { mx: joyRef.current.x, mz: -joyRef.current.y, act: actRef.current });
        let doServe = expired;
        if (!doServe && actRef.current && humanServing) doServe = true;
        if (!doServe && !humanServing && state.serveTimer >= 1.2) doServe = true;
        actRef.current = false;
        if (doServe) {
          serveBall(state);
          const srv = state.players.find((pl) => pl.id === state.lastServer[state.serving]);
          if (srv && playerMeshes[srv.id]) {
            playerMeshes[srv.id].userData.action = 'serve';
            playerMeshes[srv.id].userData.actionAt = now;
          }
        }
      } else if (startedRef.current && state.status === 'setbreak') {
        // Brief breather between sets, then the set winner serves first
        if (!frame.setTimer) frame.setTimer = now;
        if (now - frame.setTimer > SET_PAUSE * 1000) {
          beginServe(state, state.serving);
          frame.setTimer = 0;
        }
      }

      // Sync meshes
      for (const p of state.players) {
        const m = playerMeshes[p.id];
        if (m) {
          m.position.set(p.x, 0, p.z);
          m.rotation.y = p.team === 'blue' ? Math.PI : 0;
          // Real motion, no T-pose: ready stance, run cycle, bump/set/
          // spike/serve actions from engine events, jump on spike.
          const prev = prevVolleyPos[p.id];
          const speed = prev && dt > 0 ? Math.hypot(p.x - prev.x, p.z - prev.z) / dt : 0;
          prevVolleyPos[p.id] = { x: p.x, z: p.z };
          m.userData.runPhase = (m.userData.runPhase || 0) + speed * dt * 2.4;
          let action = m.userData.action || null;
          let actionU = 0;
          if (action) {
            const dur = (VOLLEY_ACTION_DURATIONS[action] || 0.45) * 1000;
            actionU = (now - (m.userData.actionAt || now)) / dur;
            if (actionU >= 1) { action = null; m.userData.action = null; actionU = 0; }
          }
          if (m.userData.bones) {
            applyPlayerPose(m.userData.bones, computeVolleyPose({
              speed, phase: m.userData.runPhase, time: now / 1000, action, actionU,
            }));
          }
          // Jump arc for spike/serve contacts.
          m.position.y = (action === 'spike' || action === 'serve')
            ? Math.sin(Math.PI * Math.min(1, actionU)) * 0.55
            : 0;
        }
      }
      if (you) {
        youRing.position.x = you.x;
        youRing.position.z = you.z;
      }
      ball.position.set(state.ball.x, state.ball.y, state.ball.z);
      // Spin with flight; shadow shrinks/fades as the ball climbs.
      const vdx = ball.position.x - prevVolleyBall.x;
      const vdy = ball.position.y - prevVolleyBall.y;
      const vdz = ball.position.z - prevVolleyBall.z;
      const vdist = Math.hypot(vdx, vdy, vdz);
      if (vdist > 0.001) {
        volleyRollAxis.set(vdz, 0, -vdx).normalize();
        if (volleyRollAxis.lengthSq() > 0.5) ball.rotateOnWorldAxis(volleyRollAxis, vdist / 0.32);
        else ball.rotation.x += vdist / 0.32;
      }
      prevVolleyBall.x = ball.position.x;
      prevVolleyBall.y = ball.position.y;
      prevVolleyBall.z = ball.position.z;
      volleyShadow.position.x = ball.position.x;
      volleyShadow.position.z = ball.position.z;
      const vShScale = Math.max(0.4, 1 - ball.position.y * 0.12);
      volleyShadow.scale.set(vShScale, vShScale, vShScale);
      volleyShadow.material.opacity = 0.3 * vShScale;

      // Camera follows you
      if (you) {
        camera.position.set(you.x * 0.5, 10, you.z + 10);
        camera.lookAt(0, 1, 0);
      }

      if (msgRef.current && msgRef.at && now - msgRef.at > 2200) msgRef.current = '';

      // Serve / set prompts
      let prompt = '';
      if (state.status === 'serve') {
        const srv = state.players.find((p) => p.id === state.lastServer[state.serving]);
        if (srv && srv.isHuman) {
          const left = Math.max(0, Math.ceil(SERVE_WINDOW - state.serveTimer));
          prompt = `Your serve — tap HIT (${left}s)`;
        } else {
          prompt = state.serving === 'blue' ? 'Teammate serving…' : 'Opponent serving…';
        }
      } else if (state.status === 'setbreak') {
        prompt = `Set ${state.set} — get ready!`;
      }

      const nextHud = { blue: state.score.blue, red: state.score.red, setsBlue: state.sets.blue, setsRed: state.sets.red, set: state.set, message: msgRef.current, prompt, winner: state.winner, spikeReady: !!state.spikeReady, volleys: state.volleys || 0 };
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
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#f2a65a', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '10px 84px 10px 12px', pointerEvents: 'none' }}>
        <div
          style={{
            fontWeight: 800, fontSize: 17, whiteSpace: 'nowrap', overflow: 'hidden',
            fontVariantNumeric: 'tabular-nums', letterSpacing: 0,
            background: `url(${volleyballWrap('volley-hud-pill').path}) center/cover, rgba(16,28,46,0.78)`,
            color: '#fff', borderRadius: 999, padding: '7px 14px',
          }}
        >
          VOLLEYBALL {hud.blue} - {hud.red}
          <span style={{ fontSize: 12, fontWeight: 600, color: '#fcd9a8' }}> · Set {hud.set} · Sets {hud.setsBlue}-{hud.setsRed}{hud.volleys > 0 ? ` · Volley ${hud.volleys}` : ''}</span>
        </div>
        <a href="/" aria-label="Leave" style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(16,28,46,0.78)', color: '#fff', fontSize: 16, textDecoration: 'none', pointerEvents: 'auto' }}>✕</a>
      </div>
      <button
        type="button"
        aria-label="Info"
        onClick={() => { setInfoShown(true); armInfoFade(); }}
        style={{ position: 'absolute', right: 14, top: 64, zIndex: 6, width: 48, height: 48, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.7)', background: `url(${volleyballWrap('volley-hud-pill').path}) center/cover, rgba(16,28,46,0.85)`, color: '#fff', fontWeight: 900, fontStyle: 'italic', cursor: 'pointer' }}
      >
        i
      </button>
      {infoShown && started && !hud.winner && (
        <button
          type="button"
          onClick={() => setInfoShown(false)}
          aria-label="How to play. Tap to dismiss."
          style={{ position: 'absolute', top: 58, left: '50%', transform: 'translateX(-50%)', zIndex: 5, maxWidth: 'min(86vw,340px)', border: '1px solid rgba(255,255,255,0.4)', borderRadius: 999, padding: '7px 16px', background: 'rgba(16,28,46,0.82)', color: '#fff', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }}
        >
          Bump, set, attack — after 3 volleys the SPIKE orb appears
        </button>
      )}
      {hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 44, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.8)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 600 }}>{hud.message}</div>
        </div>
      )}
      {hud.prompt && !hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 44, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(2,132,199,0.85)', color: '#fff', padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 600 }}>{hud.prompt}</div>
        </div>
      )}
      {!started && !hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          {/* Volleyball art wrap (Merlin, 2026-11-01): generated backdrop +
              readability scrim; the card and every control below are
              untouched except text colors, which were dark-on-light for the
              old flat overlay and are now light-on-art for readability. */}
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: 'url(/images/volleyball/volleyball-menu-bg.webp)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(15,23,42,0.65), rgba(15,23,42,0.45), rgba(15,23,42,0.8))' }} />
          <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 56 }}>🏐</div>
          <div style={{
            fontSize: 30, fontWeight: 900, letterSpacing: '0.06em',
            backgroundImage: `url(${volleyballWrap('volley-letter-wrap').path}), linear-gradient(180deg,#fff3c4,#f2a65a 60%,#c95a7a)`,
            backgroundSize: 'cover, 100% 100%', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            filter: 'drop-shadow(0 3px 10px rgba(60,20,40,0.7))',
          }}>BEACH VOLLEYBALL</div>
          <div style={{ color: '#e2e8f0', fontSize: 15, maxWidth: 320 }}>You + AI vs 2 AI. Best of 3 sets — 21/21/15, win by 2. Move with the joystick, tap HIT when the ball is close, and tap HIT to serve within 8 seconds.</div>
          <button type="button" {...pressable} onClick={() => setStarted(true)} style={{ marginTop: 8, background: '#0284c7', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 40px', fontSize: 18, fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}>PLAY vs AI</button>
          <button type="button" {...pressable} onClick={openLobby} style={{ background: 'rgba(16,28,46,0.85)', color: '#fcd9a8', border: '2px solid rgba(252,217,168,0.8)', borderRadius: 999, padding: '12px 32px', fontSize: 16, fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}>FRIEND MATCH</button>
          {lobbyOpen && lobby && (
            <div style={{
              width: 'min(92vw,360px)', borderRadius: 20, border: '1px solid rgba(255,255,255,0.4)',
              background: `url(${volleyballWrap('volley-lobby-panel').path}) center/cover, rgba(16,36,58,0.94)`,
              color: '#fff', padding: '14px 16px', textAlign: 'left', fontSize: 14,
            }}>
              <div style={{ fontWeight: 900, letterSpacing: '0.12em', color: '#fcd9a8' }}>ROOM {lobby.code}</div>
              <div style={{ marginTop: 6, lineHeight: 1.45 }}>{volleyLobbySummary(lobby)}</div>
              {friends.length > 0 && (
                <div style={{ marginTop: 8, display: 'grid', gap: 4 }}>
                  {friends.slice(0, 5).map((f) => (
                    <div key={f.user_id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: f.online ? '#4ade80' : '#64748b', flex: '0 0 auto' }} />
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.display_name || f.username || 'Friend'}</span>
                      <span style={{ fontSize: 12, color: '#cbd5e1' }}>{f.online ? (f.realm || 'online') : 'offline'}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" {...pressable} onClick={() => shareInvite(lobby.code)} style={{ background: '#f2a65a', color: '#2a1503', border: 'none', borderRadius: 999, padding: '9px 18px', fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}>Invite friend</button>
                <button type="button" {...pressable} onClick={() => setLobby(toggleVolleyReady(lobby, lobbyRole))} style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 999, padding: '9px 18px', fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}>Ready</button>
                <button type="button" {...pressable} onClick={() => setStarted(true)} style={{ background: '#0284c7', color: '#fff', border: 'none', borderRadius: 999, padding: '9px 18px', fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}>Start match</button>
              </div>
              <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="Join code"
                  aria-label="Join room code"
                  style={{ flex: 1, minWidth: 0, borderRadius: 999, border: '1px solid rgba(255,255,255,0.45)', background: 'rgba(0,0,0,0.35)', color: '#fff', padding: '8px 14px', fontWeight: 700, letterSpacing: '0.2em' }}
                />
                <button
                  type="button"
                  {...pressable}
                  onClick={() => {
                    const code = normalizeVolleyRoomCode(joinCode);
                    if (!code) { setLobbyNote('That code does not look right — 6 letters/numbers.'); return; }
                    setLobbyRole('guest');
                    setLobby(joinVolleyLobby(createVolleyLobby(code, 'Host'), 'You'));
                    setLobbyNote(`Joined room ${code}.`);
                  }}
                  style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 999, padding: '8px 16px', fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}
                >
                  Join
                </button>
              </div>
              {lobbyNote && <div style={{ marginTop: 8, color: '#fcd9a8', fontSize: 13 }}>{lobbyNote}</div>}
            </div>
          )}
          </div>
        </div>
      )}
      {hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          {/* Volleyball win art wrap (Merlin, 2026-11-01): generated backdrop +
              readability scrim; the card and every control below are
              untouched. */}
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundSize: 'cover', backgroundPosition: 'center 30%', backgroundImage: 'url(/images/volleyball/volleyball-win-bg.webp)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(15,23,42,0.6), rgba(15,23,42,0.55), rgba(15,23,42,0.85))' }} />
          <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ color: hud.winner === 'blue' ? '#60a5fa' : '#f87171', fontSize: 34, fontWeight: 800 }}>{hud.winner === 'blue' ? 'YOU WIN!' : 'They win.'}</div>
          <button type="button" {...pressable} onClick={() => { gameRef.current = createVolleyball(); setHud({ blue: 0, red: 0, setsBlue: 0, setsRed: 0, set: 1, message: '', prompt: '', winner: null }); setStarted(true); }} style={{ marginTop: 8, background: '#0284c7', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}>REMATCH</button>
          </div>
        </div>
      )}
      {started && !hud.winner && (
        <>
          <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
            <ControlsCore world="volleyball" onMove={(x, y) => { joyRef.current = { x, y }; }} />
          </div>
          <button
            type="button"
            onPointerDown={(e) => { actRef.current = true; e.currentTarget.style.transform = 'scale(0.94)'; }}
            onPointerUp={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerCancel={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
            style={{ position: 'absolute', right: 20, bottom: 32, zIndex: 6, width: 104, height: 104, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 19, fontWeight: 800, background: `url(${volleyballWrap('volley-orb-hit').path}) center/cover, #0284c7`, color: '#fff', textShadow: '0 1px 6px rgba(0,0,0,0.8)', transition: PRESS_TRANSITION, touchAction: 'manipulation' }}
          >
            HIT
          </button>
          {hud.spikeReady && (
            <button
              type="button"
              aria-label="Spike"
              onPointerDown={(e) => { actRef.current = true; spikeRef.current = true; e.currentTarget.style.transform = 'scale(0.92)'; }}
              onPointerUp={(e) => { e.currentTarget.style.transform = ''; }}
              onPointerCancel={(e) => { e.currentTarget.style.transform = ''; }}
              onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
              style={{ position: 'absolute', right: 36, bottom: 152, zIndex: 7, width: 92, height: 92, borderRadius: '50%', border: '3px solid #ffd76a', cursor: 'pointer', fontSize: 17, fontWeight: 900, letterSpacing: '0.06em', background: `url(${volleyballWrap('volley-orb-spike').path}) center/cover, #dc2626`, color: '#fff', textShadow: '0 1px 6px rgba(0,0,0,0.85)', boxShadow: '0 0 28px rgba(255,120,40,0.85)', transition: PRESS_TRANSITION, touchAction: 'manipulation' }}
            >
              SPIKE
            </button>
          )}
        </>
      )}
    </div>
  );
}
