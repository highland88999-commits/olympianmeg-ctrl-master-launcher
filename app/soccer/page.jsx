// app/soccer/page.jsx — Olympus Soccer: 7v7, Olympus Cup rules.
//
// You (striker) + 6 AI vs 7 AI. Two 10-minute halves, FIFA Laws of the Game.
// Rules in lib/sports/soccer.js. Soccer Round 2 (2026-11-29): the same
// treatment hockey just got — bodies + kits readable at phone distance,
// closer camera, scoreboard with a LIVE ball-cam + goal animation, kit
// selection from the hoodie shop, PvP over OASIS rooms + Supabase
// Realtime, goal horn + crowd wave. Kits come from the hoodie shop
// (lib/sports/soccer-kits.js); PvP rides ./pvp-sync.js, the Flying
// Dutchman pattern.

'use client';

import { useEffect, useRef, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { useRadio } from '@/components/radio/RadioProvider';
import { createSoccer, stepSoccer, kickoff, attackGoalZ, PITCH_W, PITCH_L, GOAL_W, FORMAT_SHORT, BALL_RADIUS } from '@/lib/sports/soccer.js';
import { screenToWorldInput, ballCameraAnchor, chargePower, bannerExpired } from '@/lib/sports/soccer-input.js';
import { soccerWrap } from '@/lib/sports/soccer-wraps.js';
import { loadSportPlayer } from '@/lib/sports/player-models.js';
import { makeProceduralSoccerPlayer, applyProceduralSoccerPose } from '@/lib/sports/soccer-player-look.js';
import { computeRunPose, goaliePoseSoccer, advanceRunPhase } from '@/lib/sports/soccer-animation.js';
import { cachePlayerBones, applyPlayerPose, makeJerseyShell } from '@/lib/sports/hockey-player-look.js';
import {
  drawSoccerScoreboard, drawSoccerGoalCinematic,
  SCOREBOARD_CENTER_Y, SCOREBOARD_TOP_Y, SCOREBOARD_BOTTOM_Y,
  SCOREBOARD_TRIM_Y, SCOREBOARD_CABLE_Y, scoreboardOpacity,
} from '@/lib/sports/soccer-scoreboard.js';
import { createSoccerAudio } from './audio.js';
import {
  SOCCER_KITS, kitDesignById, resolveKitColors, canPickKit, defaultKitPicks,
} from '@/lib/sports/soccer-kits.js';
import {
  SoccerSync, createSoccerRoom, joinSoccerRoom, getSoccerPlayerId,
  setSoccerRoomStatus, watchSoccerRoom, ROOM_STATUS,
  serializeSnapshot, applySnapshot, mergeInputs, isValidRoomCode, isStale,
  takeover, promoteGuestToHost, GUEST_SILENCE_MS, HOST_SILENCE_MS,
} from './pvp-sync.js';
import { cachedMaps, grassMaps, crowdMaps, netTexture, soccerBallMaps, jerseyMaps, makeCrowd, hashString, breathScale, breathTilt, phaseFor } from '@/lib/sports/cgi.js';

const TEAM_COLORS = { blue: '#3b82f6', red: '#ef4444' };
// Keepers wear a different colour from both outfield kits (standard soccer).
const GOALIE_KIT_COLOR = '#facc15';
// Kits read at phone distance: the fabric weave + this much self-glow.
const JERSEY_EMISSIVE = 0.3;
// The goal cinematic runs this long on the scoreboard.
const GOAL_CINEMATIC_MS = 3600;

// Subtle press feedback for menu/action buttons: brief shrink on pointer
// down, released on up/cancel/leave. No layout change.
const pressable = {
  onPointerDown: (e) => { e.currentTarget.style.transform = 'scale(0.95)'; },
  onPointerUp: (e) => { e.currentTarget.style.transform = ''; },
  onPointerCancel: (e) => { e.currentTarget.style.transform = ''; },
  onPointerLeave: (e) => { e.currentTarget.style.transform = ''; },
};
const PRESS_TRANSITION = 'transform 0.08s ease';

export default function SoccerPage() {
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  // SHOOT hold-to-charge (Merlin, Dec 16): press starts the meter,
  // release fires with the charged power + joystick aim.
  const actRef = useRef(null); // { power } pending shot, consumed by engine step
  const shootHoldRef = useRef(null); // performance.now() at press
  const [shootPower, setShootPower] = useState(null); // 0..1 while holding, for the meter
  const [brokenKits, setBrokenKits] = useState(() => new Set()); // hoodie images that 403 (Veins)
  useEffect(() => {
    if (shootPower == null) return undefined;
    const id = setInterval(() => {
      if (shootHoldRef.current != null) setShootPower(chargePower(performance.now() - shootHoldRef.current));
    }, 50);
    return () => clearInterval(id);
  }, [shootPower != null]); // eslint-disable-line react-hooks/exhaustive-deps
  // PASS / CROSS / SLIDE (Soccer Round): same one-tap refs as SHOOT —
  // set on pointer-down, consumed by the next engine step, then cleared.
  const passRef = useRef(false);
  const crossRef = useRef(false);
  const slideRef = useRef(false);
  // Sound effects (procedural WebAudio, own context — created on gesture).
  const audioRef = useRef(null);
  if (!audioRef.current) audioRef.current = createSoccerAudio();
  // Stoppage music: the radio player lives in the root layout. Mirrored into
  // a ref each render so the frame loop (plain function) can drive it.
  const radio = useRadio();
  const radioRef = useRef({ playAt: null, togglePlay: null, playing: false, queueLength: 0, currentIndex: 0 });
  const stoppageMusicRef = useRef({ startedByUs: false });
  const resumeWatchUntilRef = useRef(0);
  const prevStatusRef = useRef('kickoff');
  useEffect(() => {
    radioRef.current = {
      playAt: radio.playAt,
      togglePlay: radio.togglePlay,
      playing: radio.playing,
      queueLength: radio.queue.length,
      currentIndex: radio.index,
    };
  }, [radio.playAt, radio.togglePlay, radio.playing, radio.queue.length, radio.index]);
  // Soccer Round 2 (NO OVERLAP): the radio dock's transport bar sits over
  // the SHOOT orb at 320 px. Minimize the radio while on the soccer page
  // and restore its prior state when leaving. The embed stays mounted in
  // its 1 px slot, so music keeps playing and stoppage music is unaffected.
  // The orbs stay where they are.
  useEffect(() => {
    const wasMinimized = radio.minimized;
    if (radio.setMinimized) radio.setMinimized(true);
    return () => { if (radio.setMinimized) radio.setMinimized(wasMinimized); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState({ blue: 0, red: 0, half: 1, clock: '10:00', message: '', winner: null });
  // Soccer Round 2 (NO OVERLAP): the Concourse orb's default anchor
  // (bottom 96, right side) sits on the SHOOT orb. Tell it to lift clear
  // while the game controls are up — the same house-bus pattern as the
  // hockey orbs (components/Concourse.jsx listens for
  // 'olympus:soccer-orbs', { visible }). The orb stays reachable; it just
  // rides above the orb column while a game runs. (This effect must sit
  // AFTER the started/hud declarations — its deps array reads them.)
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('olympus:soccer-orbs', { detail: { visible: started && !hud.winner } }));
  }, [started, hud.winner]);
  useEffect(() => () => {
    window.dispatchEvent(new CustomEvent('olympus:soccer-orbs', { detail: { visible: false } }));
  }, []);
  // Kits (Soccer Round 2): the two teams' hoodie-shop designs.
  // Same design can never be picked by both (enforced in the picker).
  const [kits, setKits] = useState(defaultKitPicks());
  const kitsRef = useRef(kits);
  useEffect(() => { kitsRef.current = kits; }, [kits]);
  // Mode: AI game (default) or player-vs-player over a room code.
  const [mode, setMode] = useState('ai');
  // PvP lobby state: idle → creating/joining → lobby → playing.
  const [pvp, setPvp] = useState({ stage: 'idle', code: '', joinCode: '', error: '', banner: '', friendIn: false, myKitPicked: false });
  const pvpRef = useRef({ role: null, sync: null, room: null, playerId: null, guestInput: null, guestInputAt: 0, lastStateAt: 0, lastStateSend: 0, lastInputSend: 0, guestGone: false, promoted: false });
  // The local human's striker: 'blue-f1' (Blue) solo/host, 'red-f1' (Red) guest.
  const localPlayerIdRef = useRef('blue-f1');
  // Goal cinematic + crowd wave state for the frame loop.
  const goalAnimRef = useRef(null);
  const waveStartRef = useRef(0); // { start, team, scorer, number, blue, red }
  const lastSbDrawRef = useRef(0);
  const lastShooterRef = useRef(null);
  // Smoothed camera anchor (the camera follows the play, never judders).
  const camAnchorRef = useRef({ x: 0, z: 0 });
  // applyKits lives in the scene effect (it needs the meshes); the
  // picker calls it through this ref when the kits change.
  const applyKitsRef = useRef(null);
  // reactToEvents lives in the scene effect too (it needs the audio +
  // crowd); the PvP guest calls it through this ref on snapshots.
  const reactToEventsRef = useRef(null);
  useEffect(() => { if (applyKitsRef.current) applyKitsRef.current(); }, [kits]);
  const hudPrevRef = useRef('');
  const startedRef = useRef(false);

  if (!gameRef.current) gameRef.current = createSoccer();
  useEffect(() => { startedRef.current = started; }, [started]);

  // ---- PvP: room-code play over OASIS rooms + Realtime. ----
  // Start a game with the picked kits. `role` is null (AI), 'host'
  // (Blue striker) or 'guest' (Red striker). The roster ids never change,
  // so the meshes built at mount keep working across games.
  const startGame = (role) => {
    const fresh = createSoccer();
    if (role) {
      const redF1 = fresh.players.find((p) => p.id === 'red-f1');
      if (redF1) redF1.isHuman = true;
    }
    gameRef.current = fresh;
    localPlayerIdRef.current = role === 'guest' ? 'red-f1' : 'blue-f1';
    goalAnimRef.current = null;
    waveStartRef.current = 0;
    lastShooterRef.current = null;
    camAnchorRef.current = { x: 0, z: 0 };
    prevStatusRef.current = 'kickoff';
    hudPrevRef.current = '';
    setHud({ blue: 0, red: 0, half: 1, clock: '10:00', message: '', winner: null });
    setStarted(true);
  };

  const connectPvp = async (code, role, room) => {
    const playerId = await getSoccerPlayerId();
    const sync = new SoccerSync(code, playerId);
    pvpRef.current = {
      role, sync, room, playerId, code,
      guestInput: null, guestInputAt: 0, lastStateAt: Date.now(),
      lastStateSend: 0, lastInputSend: 0, guestGone: false, promoted: false,
      roomFinished: false,
    };
    return sync.connect({
      onState: (snap) => {
        const s = gameRef.current;
        applySnapshot(s, snap);
        pvpRef.current.lastStateAt = snap.at || Date.now();
        if (reactToEventsRef.current) reactToEventsRef.current(snap.events || [], s, Date.now());
      },
      onInput: (input) => {
        pvpRef.current.guestInput = input;
        pvpRef.current.guestInputAt = input.at || Date.now();
      },
      onPick: (pick) => {
        // The friend picked their team's kit — show it in the picker.
        if (pick.team && pick.designId) {
          setKits((prev) => ({ ...prev, [pick.team]: pick.designId }));
        }
      },
      onStart: (start) => {
        if (start.blueKit) setKits({ blue: start.blueKit, red: start.redKit });
        startGame('guest');
        setPvp((prev) => ({ ...prev, stage: 'playing' }));
      },
      onBye: () => {
        // The friend left: AI takes over their striker; the game goes on.
        const banner = takeover(gameRef.current, role === 'host' ? 'red-f1' : 'blue-f1');
        setPvp((prev) => ({ ...prev, banner }));
        pvpRef.current.guestGone = true;
        pvpRef.current.guestInput = null;
      },
    });
  };

  const createPvpRoom = async () => {
    setPvp((prev) => ({ ...prev, stage: 'creating', error: '' }));
    try {
      const playerId = await getSoccerPlayerId();
      const room = await createSoccerRoom(playerId);
      if (!room || !room.room_code) throw new Error('Could not create a room.');
      const res = await connectPvp(room.room_code, 'host', room);
      if (!res.available) {
        setPvp((prev) => ({ ...prev, stage: 'error', error: `Friend play is not available right now (${res.error || 'Realtime could not connect'}). The AI game still works.` }));
        return;
      }
      setPvp((prev) => ({ ...prev, stage: 'lobby', code: room.room_code, friendIn: false }));
      watchSoccerRoom(room.room_code, (r) => {
        if (r && Array.isArray(r.player_ids) && r.player_ids.length >= 2) {
          setPvp((prev) => ({ ...prev, friendIn: true }));
        }
      });
    } catch (e) {
      setPvp((prev) => ({ ...prev, stage: 'error', error: `Could not create a room (${String((e && e.message) || e)}). The AI game still works.` }));
    }
  };

  const joinPvpRoom = async () => {
    const code = pvp.joinCode.trim().toUpperCase();
    if (!isValidRoomCode(code)) {
      setPvp((prev) => ({ ...prev, error: 'That code does not look right — 6 letters/numbers, no 0, I or O.' }));
      return;
    }
    setPvp((prev) => ({ ...prev, stage: 'joining', error: '' }));
    try {
      const playerId = await getSoccerPlayerId();
      const { room, error } = await joinSoccerRoom(code, playerId);
      if (error || !room) {
        setPvp((prev) => ({ ...prev, stage: 'error', error: `Could not join that room (${error || 'unknown'}). Check the code with your friend.` }));
        return;
      }
      const res = await connectPvp(code, 'guest', room);
      if (!res.available) {
        setPvp((prev) => ({ ...prev, stage: 'error', error: `Friend play is not available right now (${res.error || 'Realtime could not connect'}). The AI game still works.` }));
        return;
      }
      setPvp((prev) => ({ ...prev, stage: 'lobby', code, friendIn: true }));
    } catch (e) {
      setPvp((prev) => ({ ...prev, stage: 'error', error: `Could not join that room (${String((e && e.message) || e)}).` }));
    }
  };

  const startPvpGame = async () => {
    // Enforce: the two teams never wear the same design.
    let { blue, red } = kitsRef.current;
    if (blue === red) {
      const firstFree = SOCCER_KITS.find((k) => k.productId !== blue);
      if (firstFree) { red = firstFree.productId; setKits({ blue, red }); }
    }
    const p = pvpRef.current;
    if (p.sync) p.sync.sendStart({ blueKit: blue, redKit: red });
    try { await setSoccerRoomStatus(pvp.code, ROOM_STATUS.PLAYING); } catch { /* best-effort */ }
    startGame('host');
    setPvp((prev) => ({ ...prev, stage: 'playing' }));
  };

  // Pick a kit for a team: the same design can never be worn by both
  // teams. In PvP the pick is broadcast to the friend.
  const pickKitFor = (team, designId) => {
    const other = team === 'blue' ? kitsRef.current.red : kitsRef.current.blue;
    if (!canPickKit(designId, other)) return;
    setKits((prev) => ({ ...prev, [team]: designId }));
    const p = pvpRef.current;
    if (p.role && p.sync) p.sync.sendPick({ team, designId });
  };

  // Say goodbye to the room when leaving the page.
  useEffect(() => () => {
    const p = pvpRef.current;
    if (p.sync) { try { p.sync.sendBye(); } catch { /* ignore */ } p.sync.disconnect(); }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a1f0a');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 400);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 0.7);
    sun.position.set(20, 40, 20);
    scene.add(sun);

    // Pitch — CGI grass: mow stripes + blade grain baked into a seeded
    // colour/bump pair (lib/sports/cgi.js); the old 8 flat stripe planes
    // are gone, the stripes live in the texture now.
    const grass = cachedMaps('grass', 0x5a0cc4, grassMaps);
    grass.map.repeat.set(6, 10);
    grass.bumpMap.repeat.set(6, 10);
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(PITCH_W, PITCH_L),
      new THREE.MeshStandardMaterial({ map: grass.map, bumpMap: grass.bumpMap, bumpScale: 0.6, roughness: 0.9 })
    );
    pitch.rotation.x = -Math.PI / 2;
    scene.add(pitch);
    // Lines
    const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const mkLine = (w, d, x, z) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), lineMat);
      l.position.set(x, 0.01, z);
      scene.add(l);
    };
    mkLine(PITCH_W, 0.2, 0, PITCH_L / 2);
    mkLine(PITCH_W, 0.2, 0, -PITCH_L / 2);
    mkLine(0.2, PITCH_L, -PITCH_W / 2, 0);
    mkLine(0.2, PITCH_L, PITCH_W / 2, 0);
    mkLine(PITCH_W, 0.2, 0, 0);
    const circle = new THREE.Mesh(new THREE.RingGeometry(6, 6.3, 40), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }));
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = 0.01;
    scene.add(circle);
    // Goals — posts + crossbar as before, plus woven netting (back, top,
    // both sides) from the seeded net texture.
    const goalMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    const netTex = netTexture();
    netTex.repeat.set(4, 2);
    const soccerNetMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    for (const gz of [PITCH_L / 2, -PITCH_L / 2]) {
      const dir = gz > 0 ? 1 : -1;
      for (const gx of [-GOAL_W / 2, GOAL_W / 2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.5, 8), goalMat);
        post.position.set(gx, 1.25, gz);
        scene.add(post);
      }
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, GOAL_W, 8), goalMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(0, 2.5, gz);
      scene.add(cross);
      const netBack = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_W, 2.5), soccerNetMat);
      netBack.position.set(0, 1.25, gz + dir * 1.2);
      scene.add(netBack);
      const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_W, 1.2), soccerNetMat);
      netTop.rotation.x = Math.PI / 2 - 0.45 * dir;
      netTop.position.set(0, 2.1, gz + dir * 0.6);
      scene.add(netTop);
      for (const sx of [-1, 1]) {
        const netSide = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.5), soccerNetMat);
        netSide.rotation.y = Math.PI / 2;
        netSide.position.set(sx * GOAL_W / 2, 1.25, gz + dir * 0.6);
        scene.add(netSide);
      }
    }

    // Environment — crowd stands on all four sides (seeded crowd speckle)
    // and floodlight poles with emissive heads. No extra lights (perf).
    const crowdMapsPair = cachedMaps('crowd', 0xc0d, crowdMaps);
    crowdMapsPair.map.repeat.set(6, 1);
    const standMat = new THREE.MeshStandardMaterial({ map: crowdMapsPair.map, bumpMap: crowdMapsPair.bumpMap, bumpScale: 0.4, roughness: 0.95 });
    const standSide = (w, d, x, z) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(w, 5, d), standMat);
      s.position.set(x, 2.5, z);
      scene.add(s);
    };
    standSide(8, PITCH_L + 12, -(PITCH_W / 2 + 6), 0);
    standSide(8, PITCH_L + 12, PITCH_W / 2 + 6, 0);
    standSide(PITCH_W + 12, 8, 0, -(PITCH_L / 2 + 6));
    standSide(PITCH_W + 12, 8, 0, PITCH_L / 2 + 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.6 });
    const lampMat = new THREE.MeshStandardMaterial({ color: '#fefce8', emissive: '#fef9c3', emissiveIntensity: 1.6 });
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 18, 8), poleMat);
      pole.position.set(px * (PITCH_W / 2 + 3), 9, pz * (PITCH_L / 2 + 3));
      scene.add(pole);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 0.4), lampMat);
      lamp.position.set(px * (PITCH_W / 2 + 3), 18.2, pz * (PITCH_L / 2 + 3));
      lamp.lookAt(0, 0, 0);
      scene.add(lamp);
    }

    // Crowd (Soccer Round 2): real figures on the stand tops, not just
    // the speckle — the same makeCrowd pattern as hockey. ~150 figures,
    // two rows per side, stand tops at y 5.
    // Seated crowd (Merlin, Dec 16): stepped rows on the stands,
    // figures seated facing the pitch — not capsules standing on top.
    const crowdSpots = [];
    for (const sx of [-1, 1]) {
      for (const [rx, ry] of [[PITCH_W / 2 + 3.6, 5.15], [PITCH_W / 2 + 6.2, 5.95], [PITCH_W / 2 + 8.8, 6.75]]) {
        for (let z = -(PITCH_L / 2 + 2); z <= PITCH_L / 2 + 2; z += 3) crowdSpots.push([sx * rx, ry, z]);
      }
    }
    for (const sz of [-1, 1]) {
      for (const [rz, ry] of [[PITCH_L / 2 + 3.6, 5.15], [PITCH_L / 2 + 6.2, 5.95], [PITCH_L / 2 + 8.8, 6.75]]) {
        for (let x = -20; x <= 20; x += 3) crowdSpots.push([x, ry, sz * rz]);
      }
    }
    const crowd = makeCrowd(scene, { seed: 0xc0d, spots: crowdSpots, seated: true });

    // Hanging scoreboard at the FAR end (NO OVERLAP): it is always in
    // the background, beyond the far net, never over the play. It hangs
    // low (centre y 3.4, top edge y 5.4) and fades out while its
    // projected top would cover the DOM header (scoreboardOpacity) —
    // the y 7→5.0 lower alone still overlapped the header at kickoff
    // and clipped at the top edge, because the board rises toward the
    // top edge as the camera moves away. Canvas face (score + LIVE
    // ball-cam, redrawn live), readable from both ends, gold trim,
    // cables up out of frame.
    const sbCanvas = document.createElement('canvas');
    sbCanvas.width = 1024;
    sbCanvas.height = 512;
    const sbCtx = sbCanvas.getContext('2d');
    const sbTex = new THREE.CanvasTexture(sbCanvas);
    sbTex.colorSpace = THREE.SRGBColorSpace;
    // Transparent so the header fade (scoreboardOpacity) can dim the whole
    // board — face, sides and trim — while its projected top would cover
    // the DOM header.
    const sbFaceMat = new THREE.MeshStandardMaterial({
      map: sbTex, emissive: '#ffffff', emissiveMap: sbTex, emissiveIntensity: 0.55, roughness: 0.6, transparent: true,
    });
    const sbSideMat = new THREE.MeshStandardMaterial({ color: '#0a1020', roughness: 0.6, transparent: true });
    const boardBox = new THREE.Mesh(
      new THREE.BoxGeometry(8, 4, 1.2),
      [sbSideMat, sbSideMat, sbSideMat, sbSideMat, sbFaceMat, sbFaceMat]
    );
    boardBox.position.set(0, SCOREBOARD_CENTER_Y, -(PITCH_L / 2 + 3));
    scene.add(boardBox);
    const sbTrimMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#fbbf24', emissiveIntensity: 1.2, transparent: true });
    const boardTrim = new THREE.Mesh(
      new THREE.BoxGeometry(8.1, 0.14, 1.3),
      sbTrimMat
    );
    boardTrim.position.set(0, SCOREBOARD_TRIM_Y, -(PITCH_L / 2 + 3));
    scene.add(boardTrim);
    const cableMat = new THREE.MeshBasicMaterial({ color: '#334155' });
    for (const cx of [-2.5, 2.5]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 6), cableMat);
      cable.position.set(cx, SCOREBOARD_CABLE_Y, -(PITCH_L / 2 + 3));
      scene.add(cable);
    }
    // Reused vector + the current fade opacity (read by __soccerDebug).
    const boardTopV = new THREE.Vector3();
    let boardOpacity = 1;
    // Redraw the scoreboard face. While a goal cinematic is running the
    // whole face is the cinematic; otherwise it is the score + the LIVE
    // ball-cam feed. `state` is the engine state (for the feed); `now`
    // is the frame timestamp.
    const drawScoreboard = (h, state, now) => {
      const anim = goalAnimRef.current;
      if (anim && now - anim.start < GOAL_CINEMATIC_MS) {
        drawSoccerGoalCinematic(sbCtx, sbCanvas.width, sbCanvas.height, {
          team: anim.team, scorer: anim.scorer, number: anim.number,
          blue: anim.blue, red: anim.red, t: (now - anim.start) / GOAL_CINEMATIC_MS,
        });
        sbFaceMat.emissiveIntensity = 1.2;
      } else {
        if (anim) { goalAnimRef.current = null; sbFaceMat.emissiveIntensity = 0.55; }
        drawSoccerScoreboard(sbCtx, sbCanvas.width, sbCanvas.height, {
          blue: h.blue, red: h.red, half: `H${h.half}`, clock: h.clock || '',
          feed: state ? {
            players: state.players.map((p) => ({ x: p.x, z: p.z, team: p.team, role: p.role })),
            ball: { x: state.ball.x, z: state.ball.z },
          } : null,
        });
      }
      sbTex.needsUpdate = true;
    };
    drawScoreboard({ blue: 0, red: 0, half: 1, clock: '10:00' }, gameRef.current, 0);

    // Players: TRIPO RIGGED PLAYERS (Merlin, 2026-11-03) — Batch 9 GLB
    // models replace the procedural capsule players. Loaded async;
    // placeholder groups hold positions until the GLBs arrive. Jerseys
    // tint per team via setTeamColor.
    const playerMeshes = {};
    // Kits: the team colours come from the picked hoodie designs, the
    // kit fabric is the seeded weave, and every player wears the
    // design's crest on their chest. applyKits() re-points everything
    // when the picker changes the designs; it is also called when a GLB
    // or a crest image lands. Keepers wear yellow, not their team's kit.
    const crestTexCache = new Map(); // productId -> THREE.Texture
    function teamColorFor(team) {
      const colors = resolveKitColors(
        kitDesignById(kitsRef.current.blue),
        kitDesignById(kitsRef.current.red),
      );
      return colors[team];
    }
    function kitFabricFor(team, color) {
      const design = kitDesignById(kitsRef.current[team]);
      const c = color || teamColorFor(team);
      const seed = hashString(`${design ? design.productId : team}:${c}`);
      return cachedMaps('soccer-kit', seed, () => jerseyMaps(seed, c)).map;
    }
    function monogramTexture(design, color) {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const x = c.getContext('2d');
      x.fillStyle = color;
      x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#f8fafc';
      x.font = '800 44px sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const initials = (design ? design.name : '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      x.fillText(initials, 64, 66);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    function crestTextureFor(team) {
      const design = kitDesignById(kitsRef.current[team]);
      if (!design) return null;
      if (crestTexCache.has(design.productId)) return crestTexCache.get(design.productId);
      // Start with the monogram (always available), swap in the real
      // design image when it loads.
      const mono = monogramTexture(design, teamColorFor(team));
      crestTexCache.set(design.productId, mono);
      new THREE.TextureLoader().load(design.image, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        crestTexCache.set(design.productId, tex);
        applyKits();
      }, undefined, () => {
        // Missing graphic (Veins in the Mountains 403s): keep the
        // monogram/topographic fallback, never a broken texture.
        crestTexCache.set(design.productId, mono);
      });
      return mono;
    }
    function applyKitToGroup(p, g) {
      const color = p.role === 'gk' ? GOALIE_KIT_COLOR : teamColorFor(p.team);
      const model = g.userData.model;
      if (model) {
        const jerseyMat = model.userData.jerseyMat;
        if (jerseyMat) {
          // Procedural player: only the jersey material glows (the head
          // and dark shorts stay as they are).
          jerseyMat.color.set(color);
          jerseyMat.emissive.set(color);
          jerseyMat.emissiveIntensity = JERSEY_EMISSIVE;
          // Hoodie wrap (hockey-style): the design image wraps the
          // procedural torso; fabric weave until it lands / if missing.
          const designTex = p.role === 'gk' ? null : crestTextureFor(p.team);
          const fabric = designTex || kitFabricFor(p.team, color);
          if (fabric) { jerseyMat.map = fabric; jerseyMat.needsUpdate = true; }
        } else {
          // GLB: a single material IS the kit — tint + glow it all.
          if (model.userData.setTeamColor) model.userData.setTeamColor(color);
          model.traverse((o) => {
            if (o.isMesh && o.material && o.material.emissive) {
              o.material.emissive.set(color);
              o.material.emissiveIntensity = JERSEY_EMISSIVE;
            }
          });
        }
      }
      const crest = g.userData.crest;
      if (crest) {
        const tex = crestTextureFor(p.team);
        if (tex) { crest.material.map = tex; crest.material.needsUpdate = true; }
      }
      // Jersey shell (GLB path): the picked Hoodie design + number, in
      // the team's colour. Keepers wear yellow with no design.
      const shell = g.userData.shell;
      if (shell) {
        shell.setColor(color);
        shell.setDesign(p.role === 'gk' ? null : kitDesignById(kitsRef.current[p.team]));
      }
    }
    function applyKits() {
      for (const p of gameRef.current.players) {
        const g = playerMeshes[p.id];
        if (g) applyKitToGroup(p, g);
      }
    }
    applyKitsRef.current = applyKits;
    for (const p of gameRef.current.players) {
      const g = new THREE.Group();
      const isGoalie = p.role === 'gk';
      scene.add(g);
      playerMeshes[p.id] = g;
      loadSportPlayer('soccer', isGoalie).then((model) => {
        g.userData.model = model;
        g.add(model);
        // Bones for the run/kick/goalie poses (same cache as hockey).
        g.userData.bones = cachePlayerBones(model, 1.8);
        // Jersey shell: the picked Hoodie design + number, readable at
        // phone distance — the GLB's baked texture swallows a plain tint,
        // which is why the bodies read as dark figures with a dot.
        const shell = makeJerseyShell({
          teamColor: p.role === 'gk' ? GOALIE_KIT_COLOR : teamColorFor(p.team),
          number: p.number, isGoalie, bodyShape: 'rounded',
        });
        shell.setDesign(p.role === 'gk' ? null : kitDesignById(kitsRef.current[p.team]));
        g.add(shell.group);
        g.userData.shell = shell;
        applyKitToGroup(p, g);
      }).catch(() => {
        // Fallback: full procedural player (kit, head, legs, number)
        // if the GLB fails to load. It wears the chest crest (the GLB
        // path wears the jersey shell instead).
        const proc = makeProceduralSoccerPlayer(
          p.role === 'gk' ? GOALIE_KIT_COLOR : teamColorFor(p.team), isGoalie,
          { fabric: kitFabricFor(p.team, p.role === 'gk' ? GOALIE_KIT_COLOR : teamColorFor(p.team)), emissiveIntensity: JERSEY_EMISSIVE, number: p.number },
        );
        g.userData.model = proc;
        g.add(proc);
        const crest = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.55),
          new THREE.MeshBasicMaterial({ map: crestTextureFor(p.team), transparent: true }),
        );
        crest.position.set(0, 1.05, 0.32);
        g.add(crest);
        g.userData.crest = crest;
        applyKitToGroup(p, g);
      });
    }
    const youRing = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.8, 20), new THREE.MeshBasicMaterial({ color: '#fbbf24', side: THREE.DoubleSide }));
    youRing.rotation.x = -Math.PI / 2;
    youRing.position.y = 0.02;
    scene.add(youRing);

    // Ball — panelled leather (seeded pentagon patches + grain) that
    // rolls with its travel instead of spinning on a fixed axis.
    const soccerBall = cachedMaps('soccerBall', 0xba11, soccerBallMaps);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS, 24, 18),
      new THREE.MeshStandardMaterial({ map: soccerBall.map, bumpMap: soccerBall.bumpMap, bumpScale: 0.3, roughness: 0.35 })
    );
    scene.add(ball);
    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(BALL_RADIUS * 1.25, 20),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.28, depthWrite: false })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.02;
    scene.add(ballShadow);
    // Wraps (Dec 16 bundle): art drops in at public/textures/soccer/;
    // until it lands (or if it 404s) the procedural maps stay.
    const loadWrap = (id, apply) => {
      const w = soccerWrap(id);
      if (!w) return;
      new THREE.TextureLoader().load(w.path, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        apply(tex);
      }, undefined, () => { /* fallback stays */ });
    };
    loadWrap('pitch-grass', (tex) => { tex.repeat.set(6, 10); pitch.material.map = tex; pitch.material.needsUpdate = true; });
    loadWrap('ball-panels', (tex) => { ball.material.map = tex; ball.material.needsUpdate = true; });
    loadWrap('crowd-stand', (tex) => { tex.repeat.set(6, 1); standMat.map = tex; standMat.needsUpdate = true; });
    const prevBall = { x: 0, z: 0 };
    const rollAxis = new THREE.Vector3();
    const prevPlayerPos = {};
    const runPhase = {}; // stride phase per player (advanced with speed)
    const prevYaw = {}; // smoothed facing yaw per player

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
    const msgAtRef = { current: 0 };
    const setMsg = (m) => { msgRef.current = m; msgAtRef.current = performance.now(); };
    const audio = audioRef.current;

    // React to engine events: messages, SFX, the goal cinematic + wave.
    // The PvP guest calls the same function on host snapshots.
    const reactToEvents = (events, st, now) => {
      for (const ev of events) {
        if (ev.type === 'goal') setMsg(ev.team === 'blue' ? 'GOAL!' : 'They scored.');
        if (ev.type === 'half') setMsg('Second half — ends changed');
        if (ev.type === 'foul') setMsg('Foul! Free kick.');
        if (ev.type === 'offside') setMsg('Offside!');
        if (ev.type === 'penalty') setMsg('Penalty!');
        if (ev.type === 'corner') setMsg('Corner');
        if (ev.type === 'throwin') setMsg('Throw-in');
        if (ev.type === 'goalkick') setMsg('Goal kick');
        if (ev.type === 'freekick') setMsg('Free kick');
        if (ev.type === 'kickoff') setMsg('');
        if (ev.type === 'card') setMsg(ev.color === 'red' ? 'Red card — sent off!' : 'Yellow card');
        if (ev.type === 'abandoned') setMsg('Match abandoned — too few players.');
        if (ev.type === 'win') setMsg(st.winner === 'blue' ? 'YOU WIN!' : st.winner === 'tie' ? 'DRAW' : 'They win.');
        // Sound effects + animations, keyed off the same events.
        if (ev.type === 'shot') {
          lastShooterRef.current = ev.playerId;
          audio.kick();
        }
        if (ev.type === 'pass' || ev.type === 'cross') audio.kick();
        if (ev.type === 'save') { setMsg('Saved!'); audio.saveThump(); }
        if (ev.type === 'goal') {
          audio.goalHorn();
          // Goal cinematic + crowd wave.
          const shooter = st.players.find((p) => p.id === lastShooterRef.current);
          goalAnimRef.current = {
            start: now, team: ev.team,
            scorer: shooter ? `${ev.team === 'blue' ? 'BLUE' : 'RED'} #${shooter.number || ''}`.trim() : (ev.team === 'blue' ? 'BLUE' : 'RED'),
            number: shooter ? shooter.number : null,
            goalZ: attackGoalZ(st, ev.team),
            blue: ev.score ? ev.score.blue : st.score.blue,
            red: ev.score ? ev.score.red : st.score.red,
          };
          crowd.startWave(now / 1000);
          waveStartRef.current = now;
        }
        if (ev.type === 'foul' || ev.type === 'penalty' || ev.type === 'offside'
          || ev.type === 'half' || ev.type === 'card') audio.whistle();
        if (ev.type === 'win') {
          if (st.winner === 'blue') audio.win();
          else if (st.winner === 'red') audio.lose();
        }
      }
    };
    reactToEventsRef.current = reactToEvents;

    const frame = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const state = gameRef.current;
      const you = state.players.find((p) => p.id === localPlayerIdRef.current)
        || state.players.find((p) => p.isHuman);

      // REMATCH swaps in a fresh game object — drop any leftover message
      // from the previous match (the initial kickoff pushes no 'kickoff'
      // event, so the handler below never clears it).
      if (frame.lastGame !== state) {
        frame.lastGame = state;
        setMsg('');
      }

      const pvpState = pvpRef.current;
      const isPvp = !!pvpState.role;
      const isHost = pvpState.role === 'host' || !isPvp;
      // True directions (Merlin, Dec 16): convert joystick screen
      // space by the camera's view sign, so right/up are true in
      // both halves and for the PvP guest. Aim rides the joystick.
      const viewS = you ? (Math.sign(attackGoalZ(state, you.team)) || -1) : -1;
      const world = screenToWorldInput(joyRef.current, viewS);
      const pendingShot = actRef.current;
      const localInput = {
        mx: world.mx, mz: world.mz, aim: world.aim,
        act: !!pendingShot, power: pendingShot ? pendingShot.power : undefined,
        pass: passRef.current, cross: crossRef.current, slide: slideRef.current,
      };

      if (startedRef.current && state.status === 'play' && you) {
        if (isPvp && !isHost) {
          // Guest: the host is authoritative — we render from snapshots
          // and send our input ~10 Hz. We never step locally.
          if (pvpState.sync && now - pvpState.lastInputSend > 100) {
            pvpState.lastInputSend = now;
            pvpState.sync.sendInput({ ...localInput, at: Date.now() });
            actRef.current = null;
          }
          // Host gone silent for 4 s: promote ourselves to host from
          // the last snapshot; the host's striker becomes AI.
          if (!pvpState.promoted && isStale(pvpState.lastStateAt, Date.now(), HOST_SILENCE_MS)) {
            const banner = promoteGuestToHost(state);
            setPvp((prev) => ({ ...prev, banner }));
            pvpState.promoted = true;
            pvpState.role = 'host';
            pvpState.guestInput = null;
          }
        } else {
          // AI game, or PvP host: step the engine.
          if (isPvp) {
            // Guest gone silent for 4 s: AI takes over their striker.
            if (!pvpState.guestGone && pvpState.guestInputAt
              && isStale(pvpState.guestInputAt, Date.now(), GUEST_SILENCE_MS)) {
              const banner = takeover(state, 'red-f1');
              setPvp((prev) => ({ ...prev, banner }));
              pvpState.guestGone = true;
              pvpState.guestInput = null;
            }
            const inputs = mergeInputs(localInput, pvpState.guestInput);
            stepSoccer(state, dt, null, Math.random, inputs);
            if (pvpState.sync && now - pvpState.lastStateSend > 100) {
              pvpState.lastStateSend = now;
              pvpState.sync.sendState(serializeSnapshot(state, state.events));
            }
          } else {
            stepSoccer(state, dt, localInput, Math.random);
          }
          actRef.current = null;
          passRef.current = false;
          crossRef.current = false;
          slideRef.current = false;
        }
        if (isHost || !isPvp) reactToEvents(state.events, state, now);
      } else if (startedRef.current && state.status === 'kickoff') {
        if (!frame.koTimer) frame.koTimer = now;
        if (now - frame.koTimer > 1500) {
          // The guest never drives kickoff — the host's snapshots move it.
          if (isHost || !isPvp) kickoff(state);
          frame.koTimer = 0;
          setMsg('');
        }
      }

      for (const p of state.players) {
        const m = playerMeshes[p.id];
        if (m) {
          m.position.set(p.x, 0, p.z);
          // Velocity from the last step (the engine moves players; the
          // page only sees positions).
          const prev = prevPlayerPos[p.id];
          const velX = prev && dt > 0 ? (p.x - prev.x) / dt : 0;
          const velZ = prev && dt > 0 ? (p.z - prev.z) / dt : 0;
          const speed = Math.hypot(velX, velZ);
          prevPlayerPos[p.id] = { x: p.x, z: p.z };
          const t = now / 1000;
          const phase = phaseFor(p.id);
          // Facing: runners face where they run (smooth turn, no snap);
          // standing players face the play (the goal they attack).
          const targetYaw = speed > 0.8
            ? Math.atan2(velX, velZ)
            : Math.atan2(0 - p.x, attackGoalZ(state, p.team) - p.z);
          const pYaw = prevYaw[p.id] === undefined ? targetYaw : prevYaw[p.id];
          let dyaw = targetYaw - pYaw;
          while (dyaw > Math.PI) dyaw -= 2 * Math.PI;
          while (dyaw < -Math.PI) dyaw += 2 * Math.PI;
          const yaw = pYaw + dyaw * Math.min(1, 10 * dt);
          prevYaw[p.id] = yaw;
          m.rotation.y = yaw;
          // Run / kick / goalie pose. The stride phase advances with
          // speed; the goalie tracks the ball across the mouth and dives
          // toward it (dive side in the keeper's local frame: the
          // model's left is +x).
          runPhase[p.id] = advanceRunPhase(runPhase[p.id] || 0, speed, dt);
          const celebrate = !!goalAnimRef.current && p.id === lastShooterRef.current;
          let pose = null;
          if (p.role === 'gk') {
            const relX = state.ball.x - p.x;
            const relZ = state.ball.z - p.z;
            const localX = relX * Math.cos(yaw) + relZ * (-Math.sin(yaw));
            const ballX = Math.max(-1, Math.min(1, localX / 4));
            pose = goaliePoseSoccer({
              phase: runPhase[p.id], speed, ballX,
              saveU: p.saveU || 0, diveX: ballX, time: t,
            });
          } else {
            pose = computeRunPose({
              phase: runPhase[p.id], speed, kickU: p.kickU || 0,
              celebrate, sliding: (p.slideT || 0) > 0, time: t,
            });
          }
          if (m.userData.bones) {
            applyPlayerPose(m.userData.bones, pose);
          } else if (m.userData.model && m.userData.model.userData.limbs) {
            // Procedural fallback: same pose, limb pivots + whole-body bob.
            m.position.y = applyProceduralSoccerPose(m.userData.model, pose);
          }
          // Idle life: standing players breathe (scale + sway); moving
          // players stand tall. Phase is seeded per player id.
          if (speed < 0.8) {
            m.scale.y = breathScale(t, phase);
            m.rotation.z = breathTilt(t, phase);
          } else {
            m.scale.y = 1;
            m.rotation.z = 0;
          }
        }
      }
      if (you) {
        youRing.position.x = you.x;
        youRing.position.z = you.z;
      }
      // The engine places the ball (dribble touches ahead of the carrier),
      // so render it where the engine says — no page-side offset.
      ball.position.set(state.ball.x, BALL_RADIUS, state.ball.z);
      // Roll the ball along its travel direction; shadow tracks it.
      const bdx = ball.position.x - prevBall.x;
      const bdz = ball.position.z - prevBall.z;
      const bdist = Math.hypot(bdx, bdz);
      if (bdist > 0.001) {
        rollAxis.set(bdz, 0, -bdx).normalize();
        ball.rotateOnWorldAxis(rollAxis, bdist / BALL_RADIUS);
      }
      prevBall.x = ball.position.x;
      prevBall.z = ball.position.z;
      ballShadow.position.x = ball.position.x;
      ballShadow.position.z = ball.position.z;

      // Camera: closer and lower than before so bodies + kits read at
      // phone distance; it follows the play (the human, or the ball
      // while a goal cinematic holds the camera on the goal end).
      // Smoothed so it never judders. The camera sits on the human's
      // own-goal side and looks toward the goal they attack — so a shot
      // always flies up-screen, in both halves (the ends swap at
      // half-time; the camera swaps with them). Before this the camera
      // never moved, so second-half shots flew at/behind it and read as
      // going the wrong way.
      if (you) {
        // Camera follows the BALL (Merlin, Dec 16), biased toward
        // the human so he stays in frame.
        const anchor = ballCameraAnchor(state.ball, you, PITCH_W, PITCH_L);
        let tx = anchor.x;
        let tz = anchor.z;
        let viewS = Math.sign(attackGoalZ(state, you.team)) || -1;
        // Goal cinematic: hold the camera on the goal end for the full
        // 3.6 s so the scoreboard + animation stay in frame instead of
        // sliding away with the kickoff reset.
        if (goalAnimRef.current) {
          tx = 0;
          tz = goalAnimRef.current.goalZ * 0.7;
          viewS = Math.sign(goalAnimRef.current.goalZ) || -1;
        }
        const k = Math.min(1, 4 * dt);
        camAnchorRef.current.x += (tx - camAnchorRef.current.x) * k;
        camAnchorRef.current.z += (tz - camAnchorRef.current.z) * k;
        const ax = camAnchorRef.current.x;
        const az = camAnchorRef.current.z;
        camera.position.set(ax, 17, az - 14 * viewS);
        camera.lookAt(ax, 0, az + 6 * viewS);
      }

      // The crowd idles every frame (bob + lean, and the wave when it runs).
      crowd.update(now / 1000);

      // Banner expiry (the stuck 'Free kick' fix): messages clear
      // themselves; only the result banner stays.
      if (bannerExpired(msgAtRef.current, now, msgRef.current)) msgRef.current = '';
      const mins = Math.floor(Math.max(0, state.clock) / 60);
      const secs = Math.floor(Math.max(0, state.clock) % 60).toString().padStart(2, '0');
      const nextHud = { blue: state.score.blue, red: state.score.red, half: state.half, clock: `${mins}:${secs}`, message: msgRef.current, winner: state.winner };
      const key = JSON.stringify(nextHud);
      const hudChanged = key !== hudPrevRef.current;
      if (hudChanged) {
        hudPrevRef.current = key;
        setHud(nextHud);
      }
      // The scoreboard redraws when the HUD changes, every 200 ms for the
      // LIVE ball-cam feed, and every frame while a goal cinematic runs.
      const cinematicActive = goalAnimRef.current && now - goalAnimRef.current.start < GOAL_CINEMATIC_MS;
      if (hudChanged || cinematicActive || now - lastSbDrawRef.current > 200) {
        lastSbDrawRef.current = now;
        drawScoreboard(nextHud, state, now);
      }
      // Header fade (Soccer Round fix): the board fades out while its
      // projected top edge would cover the DOM header, and back in as
      // the camera moves on. boardOpacity is exposed on __soccerDebug.
      boardTopV.set(0, SCOREBOARD_TOP_Y, -(PITCH_L / 2 + 3)).project(camera);
      boardOpacity = scoreboardOpacity(((1 - boardTopV.y) / 2) * container.clientHeight);
      sbFaceMat.opacity = boardOpacity;
      sbSideMat.opacity = boardOpacity;
      sbTrimMat.opacity = boardOpacity;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    // Probe support (headless + phone checks): only when ?debug=1 is in
    // the URL. Never affects normal play. window.__soccerAudio exposes
    // the SFX trace (the goal-horn proof); window.__soccerDebug drives a
    // REAL shot through the engine and projects world → screen.
    window.__soccerAudio = audio;
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1') {
      const project = (x, y, z) => {
        const v = new THREE.Vector3(x, y, z).project(camera);
        return {
          x: ((v.x + 1) / 2) * container.clientWidth,
          y: ((1 - v.y) / 2) * container.clientHeight,
          behind: v.z > 1,
        };
      };
      window.__soccerDebug = {
        state: () => gameRef.current,
        // Force a goal through the real engine path: a shot from in
        // range, keeper out of the way, so the goal event + horn +
        // cinematic + wave all fire for real.
        scoreGoal: (team = 'blue') => {
          const s = gameRef.current;
          if (!s || s.status !== 'play') return false;
          const dir = team === 'blue' ? -1 : 1;
          const shooterId = team === 'blue' ? 'blue-f1' : 'red-f1';
          const shooter = s.players.find((p) => p.id === shooterId);
          if (shooter) { shooter.x = 0; shooter.z = dir * 24; }
          // Park the whole defence upfield: the keeper AI tracks ball.x
          // back to the goal mouth in ~0.5 s, so the old 6 m shot at
          // 12 m/s got saved for real (probe: keeper cleared it at
          // ~1.0 s). Shoot from 2 m at 20 m/s with nobody near the path.
          for (const q of s.players) {
            if (q.team !== team) { q.x = q.team === 'blue' ? -12 : 12; q.z = -dir * 20; }
          }
          s.ball.holder = null;
          s.ball.x = 0;
          s.ball.z = dir * 32;
          s.ball.vx = 0;
          s.ball.vz = dir * 20;
          s.lastShot = { team, z: dir * 24 };
          return true;
        },
        // Debug-only: teleport the ball (holder cleared so it stays put briefly).
        moveBall: (x, z) => {
          const s = gameRef.current;
          s.ball.holder = null;
          s.ball.x = x;
          s.ball.z = z;
          s.ball.vx = 0;
          s.ball.vz = 0;
        },
        camAnchor: () => ({ x: camAnchorRef.current.x, z: camAnchorRef.current.z }),
        goalAnim: () => (goalAnimRef.current ? { team: goalAnimRef.current.team, scorer: goalAnimRef.current.scorer } : null),
        waveAge: () => (waveStartRef.current ? (performance.now() - waveStartRef.current) / 1000 : null),
        project,
        boardRect: () => {
          const a = project(-4, SCOREBOARD_BOTTOM_Y, -(PITCH_L / 2 + 3));
          const b = project(4, SCOREBOARD_TOP_Y, -(PITCH_L / 2 + 3));
          return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
        },
        boardOpacity: () => boardOpacity,
        // Probe handles for the new actions (set the input ref; the next
        // engine step consumes it, like a real tap).
        doPass: () => { passRef.current = true; return true; },
        doCross: () => { crossRef.current = true; return true; },
        doSlide: () => { slideRef.current = true; return true; },
        // Probe handles for the pose: a player's bone rotations (GLB path)
        // or limb-pivot rotations (fallback), facing yaw, jersey shell.
        poseOf: (id) => {
          const m = playerMeshes[id];
          if (!m) return null;
          if (m.userData.bones) {
            const out = {};
            for (const [n, b] of Object.entries(m.userData.bones.bones)) {
              out[n] = [+b.rotation.x.toFixed(3), +b.rotation.y.toFixed(3), +b.rotation.z.toFixed(3)];
            }
            return { kind: 'glb', bones: out };
          }
          const limbs = m.userData.model && m.userData.model.userData.limbs;
          if (limbs) {
            const out = {};
            for (const [n, pivot] of Object.entries(limbs)) {
              out[n] = [+pivot.rotation.x.toFixed(3), +pivot.rotation.y.toFixed(3), +pivot.rotation.z.toFixed(3)];
            }
            return { kind: 'procedural', limbs: out };
          }
          return null;
        },
        facingOf: (id) => {
          const m = playerMeshes[id];
          return m ? m.rotation.y : null;
        },
        hasShell: (id) => {
          const m = playerMeshes[id];
          return m ? !!m.userData.shell : false;
        },
      };
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  const renderKitPicker = (editableTeam) => (
    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', width: '100%', maxWidth: 360 }}>
      {(['blue', 'red']).map((team) => {
        const editable = editableTeam === 'both' || editableTeam === team;
        const picked = kits[team];
        const otherPicked = kits[team === 'blue' ? 'red' : 'blue'];
        return (
          <div key={team} style={{ flex: 1 }}>
            <div style={{ color: team === 'blue' ? '#60a5fa' : '#f87171', fontWeight: 800, fontSize: 13, marginBottom: 8 }}>
              {team === 'blue' ? '🔵 BLUE' : '🔴 RED'}{editable ? '' : ' · friend picks'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 72px)', gap: 10, justifyContent: 'center' }}>
              {SOCCER_KITS.map((k) => {
                const taken = k.productId === otherPicked;
                const selected = k.productId === picked;
                const disabled = !editable || taken;
                return (
                  <div key={k.productId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => pickKitFor(team, k.productId)}
                      title={taken ? `${k.name} — worn by the other team` : k.name}
                      style={{
                        width: 72, height: 72, borderRadius: '50%', padding: 0,
                        cursor: disabled ? 'default' : 'pointer',
                        border: selected ? '3px solid #fbbf24' : '2px solid rgba(255,255,255,0.35)',
                        background: '#0f172a', overflow: 'hidden', opacity: taken ? 0.3 : 1,
                      }}
                    >
                      {brokenKits.has(k.productId) ? (
                        <span aria-label={k.name} style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(circle at 50% 38%, #164e63, #0b2536 70%)', color: '#7dd8ff', fontWeight: 800, fontSize: 20 }}>
                          {k.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                        </span>
                      ) : (
                        <img src={k.image} alt={k.name} onError={() => setBrokenKits((prev) => new Set(prev).add(k.productId))} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      )}
                    </button>
                    <div style={{ color: selected ? '#fbbf24' : '#cbd5e1', fontSize: 9, lineHeight: 1.2, textAlign: 'center', maxWidth: 72, overflow: 'hidden' }}>
                      {k.name.replace(' Hoodie', '')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div ref={containerRef} onContextMenu={(e) => e.preventDefault()} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#0a1f0a', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', pointerEvents: 'none' }}>
        <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 16 }}>⚽ SOCCER <span style={{ fontWeight: 600 }}>{hud.blue}-{hud.red}</span> <span style={{ fontSize: 13, color: '#94a3b8' }}>H{hud.half} {hud.clock}</span> <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>{FORMAT_SHORT}</span></div>
        <OrbButton fn="leave" href="/" accent={'#94a3b8'} ariaLabel="Leave" style={{ pointerEvents: 'auto' }}>
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
      {hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 44, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.8)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 700 }}>{hud.message}</div>
        </div>
      )}
      {pvp.banner && started && (
        <div style={{ position: 'absolute', top: 116, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.9)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>{pvp.banner}</div>
        </div>
      )}
      {!started && !hud.winner && (
        // Menu art wrap (Merlin, 2026-11-01): generated floodlit-stadium
        // backdrop + readability scrim; the intro card and every control
        // below are untouched. Scrolls on a phone: the kit picker is tall.
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch', touchAction: 'pan-y', background: '#04140a', paddingBottom: 190, paddingRight: 92 }}>
          {/* Fixed backdrop: the menu scrolls OVER a still stadium,
              never revealing the pitch behind it (Merlin, Dec 16). */}
          <div aria-hidden="true" style={{ position: 'fixed', inset: 0, backgroundImage: 'url(/images/soccer/soccer-menu-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'fixed', inset: 0, background: 'linear-gradient(to bottom, rgba(5,15,5,0.72), rgba(5,15,5,0.55) 50%, rgba(5,15,5,0.88))' }} />
          <div style={{ position: 'relative', zIndex: 1, minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 56 }}>⚽</div>
          <div style={{ color: '#f8fafc', fontSize: 28, fontWeight: 800 }}>SOCCER</div>
          <div style={{ color: '#cbd5e1', fontSize: 15, maxWidth: 320 }}>7-a-side, two 10-minute halves per Olympus Cup rules. You're the striker — dribble with the joystick, hold SHOOT to charge, release to strike. Aim with the joystick.</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={() => setMode('ai')} style={{ background: mode === 'ai' ? '#16a34a' : '#1e293b', color: '#fff', border: mode === 'ai' ? '2px solid #fbbf24' : '2px solid #475569', borderRadius: 999, padding: '10px 18px', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>🤖 AI GAME</button>
            <button type="button" onClick={() => setMode('pvp')} style={{ background: mode === 'pvp' ? '#16a34a' : '#1e293b', color: '#fff', border: mode === 'pvp' ? '2px solid #fbbf24' : '2px solid #475569', borderRadius: 999, padding: '10px 18px', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>👥 PLAY A FRIEND</button>
          </div>
          {mode === 'ai' && (
            <>
              {renderKitPicker('both')}
              <button type="button" onClick={() => { audioRef.current.unlock(); startGame(null); }} style={{ marginTop: 4, background: '#16a34a', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 40px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>KICK OFF</button>
            </>
          )}
          {mode === 'pvp' && (pvp.stage === 'idle' || pvp.stage === 'error') && (
            <>
              {pvp.error && (
                <div style={{ background: 'rgba(127,29,29,0.9)', color: '#fff', padding: '8px 14px', borderRadius: 12, fontSize: 13, fontWeight: 600, maxWidth: 340 }}>{pvp.error}</div>
              )}
              <button type="button" onClick={createPvpRoom} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 28px', fontSize: 16, fontWeight: 800, cursor: 'pointer' }}>CREATE ROOM</button>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  value={pvp.joinCode}
                  onChange={(e) => setPvp((prev) => ({ ...prev, joinCode: e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6) }))}
                  placeholder="ROOM CODE"
                  maxLength={6}
                  style={{ width: 130, padding: '12px 14px', borderRadius: 12, border: '2px solid #475569', background: '#0f172a', color: '#fff', fontSize: 16, fontWeight: 800, letterSpacing: 2, textAlign: 'center', textTransform: 'uppercase' }}
                />
                <button type="button" onClick={joinPvpRoom} disabled={pvp.joinCode.trim().length !== 6} style={{ background: pvp.joinCode.trim().length === 6 ? '#3b82f6' : '#475569', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 24px', fontSize: 16, fontWeight: 800, cursor: pvp.joinCode.trim().length === 6 ? 'pointer' : 'default' }}>JOIN</button>
              </div>
              <div style={{ color: '#94a3b8', fontSize: 13, maxWidth: 320 }}>One friend, one code. The host is Blue's striker, the guest is Red's striker. If either of you leaves, AI takes over and the game goes on.</div>
            </>
          )}
          {mode === 'pvp' && (pvp.stage === 'creating' || pvp.stage === 'joining') && (
            <div style={{ color: '#cbd5e1', fontSize: 15, fontWeight: 600 }}>Connecting…</div>
          )}
          {mode === 'pvp' && pvp.stage === 'lobby' && (
            <>
              <div style={{ color: '#f8fafc', fontSize: 15, fontWeight: 700 }}>Room code: <span style={{ color: '#fbbf24', letterSpacing: 3, fontSize: 20 }}>{pvp.code}</span></div>
              <div style={{ color: pvp.friendIn ? '#4ade80' : '#fbbf24', fontSize: 14, fontWeight: 700 }}>
                {pvp.friendIn ? 'Your friend is in — pick your kits and start.' : 'Waiting for your friend to join…'}
              </div>
              {renderKitPicker(pvpRef.current.role === 'host' ? 'blue' : 'red')}
              {pvpRef.current.role === 'host' && (
                <button type="button" disabled={!pvp.friendIn} onClick={startPvpGame} style={{ background: pvp.friendIn ? '#16a34a' : '#475569', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 36px', fontSize: 18, fontWeight: 800, cursor: pvp.friendIn ? 'pointer' : 'default' }}>START GAME</button>
              )}
              {pvpRef.current.role === 'guest' && (
                <div style={{ color: '#cbd5e1', fontSize: 14, fontWeight: 600 }}>The host starts the game.</div>
              )}
            </>
          )}
          </div>
        </div>
      )}
      {hud.winner && (
        // Win art wrap (Merlin, 2026-11-01): generated celebration
        // backdrop + readability scrim; the result card below is untouched.
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/images/soccer/soccer-win-bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(10,10,10,0.72), rgba(10,10,10,0.6) 50%, rgba(10,10,10,0.9))' }} />
          <div style={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div style={{ color: '#f8fafc', fontSize: 34, fontWeight: 800 }}>{hud.winner === 'blue' ? 'YOU WIN!' : hud.winner === 'tie' ? 'DRAW' : 'They win.'}</div>
          <div style={{ color: '#cbd5e1', fontSize: 18, fontWeight: 700 }}>{hud.blue} – {hud.red}</div>
          <button type="button" {...pressable} onClick={() => { audioRef.current.unlock(); startGame(pvpRef.current.role || null); }} style={{ marginTop: 8, background: '#16a34a', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer', transition: PRESS_TRANSITION }}>REMATCH</button>
          </div>
        </div>
      )}
      {started && !hud.winner && (
        <>
          <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
            <ControlsCore world="soccer" onMove={(x, y) => { joyRef.current = { x, y }; }} />
          </div>
          {/* Hold SHOOT: power meter ring fills around the orb,
              release strikes with that power (aim = joystick). */}
          <div style={{ position: 'absolute', right: 14, bottom: 26, zIndex: 6, width: 116, height: 116 }}>
            <svg width="116" height="116" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)', pointerEvents: 'none' }} aria-hidden="true">
              <circle cx="58" cy="58" r="54" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="6" />
              <circle cx="58" cy="58" r="54" fill="none" stroke={shootPower != null && shootPower > 0.85 ? '#ef4444' : '#fbbf24'} strokeWidth="6" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 54} strokeDashoffset={2 * Math.PI * 54 * (1 - (shootPower || 0))} />
            </svg>
            <button
              type="button" aria-label="Hold to charge a shot, release to shoot"
              onPointerDown={(e) => { shootHoldRef.current = performance.now(); setShootPower(chargePower(0)); e.currentTarget.style.transform = 'scale(0.94)'; }}
              onPointerUp={(e) => {
                if (shootHoldRef.current != null) actRef.current = { power: chargePower(performance.now() - shootHoldRef.current) };
                shootHoldRef.current = null; setShootPower(null); e.currentTarget.style.transform = '';
              }}
              onPointerCancel={(e) => { shootHoldRef.current = null; setShootPower(null); e.currentTarget.style.transform = ''; }}
              onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
              style={{ position: 'absolute', left: 6, top: 6, width: 104, height: 104, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 18, fontWeight: 800, background: '#16a34a', backgroundImage: `url(${soccerWrap('shoot-orb').path})`, backgroundSize: 'cover', color: '#fff', transition: PRESS_TRANSITION, touchAction: 'none', fontVariantNumeric: 'tabular-nums' }}
            >
              {shootPower != null ? `${Math.round(shootPower * 100)}%` : 'SHOOT'}
            </button>
          </div>
          {/* PASS / CROSS / SLIDE (Soccer Round): plain circle orbs in a
          right column above SHOOT — SHOOT bottom 32 (104 tall, top edge
          bottom 136), PASS bottom 146, CROSS bottom 220, SLIDE bottom
          294 (64 tall each, 10 px gaps; column top edge bottom 358).
          Short text labels like SHOOT; the Concourse radio-orb lift is
          282 so the radio clears the whole column. */}
          <button
            type="button" aria-label="Pass to a teammate"
            onPointerDown={(e) => { passRef.current = true; e.currentTarget.style.transform = 'scale(0.94)'; }}
            onPointerUp={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerCancel={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
            style={{ position: 'absolute', right: 20, bottom: 146, zIndex: 6, width: 64, height: 64, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 13, fontWeight: 800, background: '#2563eb', backgroundImage: `url(${soccerWrap('pass-orb').path})`, backgroundSize: 'cover', color: '#fff', transition: PRESS_TRANSITION, touchAction: 'manipulation' }}
          >
            PASS
          </button>
          <button
            type="button" aria-label="Cross into the box"
            onPointerDown={(e) => { crossRef.current = true; e.currentTarget.style.transform = 'scale(0.94)'; }}
            onPointerUp={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerCancel={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
            style={{ position: 'absolute', right: 20, bottom: 220, zIndex: 6, width: 64, height: 64, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 12, fontWeight: 800, background: '#7c3aed', backgroundImage: `url(${soccerWrap('cross-orb').path})`, backgroundSize: 'cover', color: '#fff', transition: PRESS_TRANSITION, touchAction: 'manipulation' }}
          >
            CROSS
          </button>
          <button
            type="button" aria-label="Slide tackle"
            onPointerDown={(e) => { slideRef.current = true; e.currentTarget.style.transform = 'scale(0.94)'; }}
            onPointerUp={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerCancel={(e) => { e.currentTarget.style.transform = ''; }}
            onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}
            style={{ position: 'absolute', right: 20, bottom: 294, zIndex: 6, width: 64, height: 64, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 13, fontWeight: 800, background: '#0d9488', backgroundImage: `url(${soccerWrap('slide-orb').path})`, backgroundSize: 'cover', color: '#fff', transition: PRESS_TRANSITION, touchAction: 'manipulation' }}
          >
            SLIDE
          </button>
        </>
      )}
    </div>
  );
}
