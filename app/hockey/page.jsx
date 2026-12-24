// app/hockey/page.jsx — Olympus Hockey: true fundamentals (Merlin, 2026-10-31).
//
// 6v6 (5 skaters + goalie per team: LW/C/RW/LD/RD/G — Hockey Round 2,
// 2026-11-29). Blue lines, offside, creases, goalies, sticks, pass /
// check / steal, wrist / slap / backhand shots, penalties, overtime,
// shootout. Rules in lib/sports/hockey.js. Jerseys come from the hoodie
// shop (lib/sports/hockey-jerseys.js); PvP rides OASIS rooms + Supabase
// Realtime (./pvp-sync.js, the Flying Dutchman pattern).

'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import { useRadio } from '@/components/radio/RadioProvider';
import {
  createHockey, stepHockey, faceoff,
  RINK_W, RINK_L, GOAL_W, BLUE_LINE_Z, GOAL_LINE_Z, CREASE_R, CORNER_R,
  SHOT_TYPES, SHOT_TIMING, slapPower, pickPassTarget, passLeadPoint,
} from '@/lib/sports/hockey.js';
import { loadSportPlayer } from '@/lib/sports/player-models.js';
import { HOCKEY_CAMERA_FOLLOW, HOCKEY_CAMERA_CINEMATIC, hockeyCameraPoseKeepOut } from '@/lib/sports/hockey-camera.js';
import { attachHelmetToModel, attachSkatesToModel, makeProceduralHockeyPlayer, cachePlayerBones, applyPlayerPose, makeJerseyShell, makeAttachmentAnchors, updateAttachmentAnchors } from '@/lib/sports/hockey-player-look.js';
import { computeSkatePose, goaliePose, advanceSkatePhase, SHOT_DURATIONS } from '@/lib/sports/hockey-animation.js';
import { drawHockeyScoreboard, drawHockeyGoalCinematic } from '@/lib/sports/hockey-scoreboard.js';
import { createHockeyAudio } from './audio.js';
import {
  HOCKEY_JERSEYS, jerseyDesignById, resolveJerseyColors, canPickJersey, defaultJerseyPicks, teamColorName,
} from '@/lib/sports/hockey-jerseys.js';
import {
  HockeySync, createHockeyRoom, joinHockeyRoom, getHockeyPlayerId,
  setHockeyRoomStatus, watchHockeyRoom, ROOM_STATUS,
  serializeSnapshot, applySnapshot, mergeInputs, isValidRoomCode, isStale,
  takeover, promoteGuestToHost, GUEST_SILENCE_MS, HOST_SILENCE_MS,
} from './pvp-sync.js';
import { cachedMaps, iceMaps, netTexture, jerseyMaps, hashString, breathScale, breathTilt, phaseFor, crowdWaveLift } from '@/lib/sports/cgi.js';
import { listEmbodiments } from '@/lib/characters/embodiment.js';
import { createEmbodimentScene } from '@/lib/characters/character-glb.js';
import {
  HOCKEY_ARENA_WRAPS, HOCKEY_CROWD_LIVE_GLB_CAP,
  hockeyCrowdSpots, hockeyCrowdAssignments, hockeyArenaWrapMaterial,
} from '@/lib/sports/hockey-arena.js';
import { bodyYaw, headSwivel, hockeyCameraAnchor, offFrameIndicator } from '@/lib/sports/hockey-round7.js';

// Jerseys read at phone distance: the fabric weave + this much self-glow.
const JERSEY_EMISSIVE = 0.3;
// The goal cinematic (order 6) runs this long on the jumbotron.
const GOAL_CINEMATIC_MS = 3600;

// Penalty clocks are real 2:00 — display what the engine counts.
function fmtClock(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function makeStick() {
  const g = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.6 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), shaftMat);
  shaft.position.y = 0.65;
  shaft.rotation.z = 0.25;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.45), shaftMat);
  blade.position.set(0.16, 0.04, 0.2);
  g.add(shaft, blade);
  g.position.set(0.45, 0, 0.15);
  return g;
}

export default function HockeyPage() {
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const passRef = useRef(false);
  const checkRef = useRef(false);
  // Sound effects (procedural WebAudio, own context — created on gesture).
  const audioRef = useRef(null);
  if (!audioRef.current) audioRef.current = createHockeyAudio();
  // Stoppage music: the radio player lives in the root layout. Mirrored into
  // a ref each render so the frame loop (plain function) can drive it.
  const radio = useRadio();
  const radioRef = useRef({ playAt: null, togglePlay: null, playing: false, queueLength: 0, currentIndex: 0 });
  const stoppageMusicRef = useRef({ startedByUs: false });
  const resumeWatchUntilRef = useRef(0);
  const prevStatusRef = useRef('faceoff');
  useEffect(() => {
    radioRef.current = {
      playAt: radio.playAt,
      togglePlay: radio.togglePlay,
      playing: radio.playing,
      queueLength: radio.queue.length,
      currentIndex: radio.index,
    };
  }, [radio.playAt, radio.togglePlay, radio.playing, radio.queue.length, radio.index]);
  // Hockey Round 2, order 1 (NO OVERLAP): the radio dock's transport bar
  // sits over the SHOOT orb at 320 px. Minimize the radio while on the
  // hockey page and restore its prior state when leaving. The embed stays
  // mounted in its 1 px slot, so music keeps playing and stoppage music
  // is unaffected. The orbs stay where they are.
  useEffect(() => {
    const wasMinimized = radio.minimized;
    if (radio.setMinimized) radio.setMinimized(true);
    return () => { if (radio.setMinimized) radio.setMinimized(wasMinimized); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Hockey Round 2, order 1 (NO OVERLAP): the Concourse orb's default
  // SHOOT fires on RELEASE (Merlin 2026-11-02): hold duration picks the shot.
  //   tap < 0.30s      → wrist shot (quick, accurate)
  //   0.30 – 0.60s     → backhand (half-second hold)
  //   > 0.60s          → slap shot, power scales with hold (power meter)
  const shootHoldRef = useRef({ active: false, start: 0 });
  const pendingShotRef = useRef(null); // { type, power } — consumed by the frame loop
  const meterRef = useRef(-1);
  const [shootMeter, setShootMeter] = useState(-1); // -1 = hidden, 0..1 = charge
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState({ blue: 0, red: 0, period: 1, clock: '3:00', message: '', winner: null, shootout: null });
  // Hockey Round 2, order 1 (NO OVERLAP): the Concourse orb's default
  // anchor (bottom 96, right side) sits on the SHOOT orb. Tell it to lift
  // clear while the game controls are up — the same house-bus pattern as
  // the baseball orbs (components/Concourse.jsx listens for
  // 'olympus:hockey-orbs', { visible }). The orb stays reachable; it just
  // rides above the orb column while a game runs. (This effect must sit
  // AFTER the started/hud declarations — its deps array reads them.)
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('olympus:hockey-orbs', { detail: { visible: started && !hud.winner } }));
  }, [started, hud.winner]);
  useEffect(() => () => {
    window.dispatchEvent(new CustomEvent('olympus:hockey-orbs', { detail: { visible: false } }));
  }, []);
  // Jerseys (Hockey Round 2, order 7): the two teams' hoodie-shop designs.
  // Same design can never be picked by both (enforced in the picker).
  const [jerseys, setJerseys] = useState(defaultJerseyPicks());
  const jerseysRef = useRef(jerseys);
  useEffect(() => { jerseysRef.current = jerseys; }, [jerseys]);
  // Mode: AI game (default) or player-vs-player over a room code.
  const [mode, setMode] = useState('ai');
  // PvP lobby state: idle → creating/joining → lobby → playing.
  const [showLeave, setShowLeave] = useState(false);
  const [pvp, setPvp] = useState({ stage: 'idle', code: '', joinCode: '', error: '', banner: '', friendIn: false, myJerseyPicked: false });
  const pvpRef = useRef({ role: null, sync: null, room: null, playerId: null, guestInput: null, guestInputAt: 0, lastStateAt: 0, lastStateSend: 0, lastInputSend: 0, guestGone: false, promoted: false });
  // The local human's skater: 'you' (Blue C) solo/host, 'red-c' (Red C) guest.
  const localPlayerIdRef = useRef('you');
  // Goal cinematic (order 6) + crowd wave (order 10) state for the frame loop.
  const goalAnimRef = useRef(null);
  const waveStartRef = useRef(0); // { start, team, scorer, number, blue, red }
  const lastSbDrawRef = useRef(0);
  // Smoothed camera anchor (order 4: penalty-box cam follows the puck).
  const camAnchorRef = useRef({ x: 0, z: 0 });
  // Camera rig lerp state (round 3): starts on the follow rig; the goal
  // cinematic pulls back to the wide rig for 3.6 s, then returns.
  const camRigRef = useRef({ ...HOCKEY_CAMERA_FOLLOW });
  // Round 5 (order 4): smoothed net keep-out offset — the lateral shift
  // lerps with the same rate as the anchor so the camera never jumps.
  const keepOutXRef = useRef(0);
  // applyJerseys lives in the scene effect (it needs the meshes); the
  // picker calls it through this ref when the jerseys change.
  const applyJerseysRef = useRef(null);
  // reactToEvents lives in the scene effect too (it needs the audio +
  // crowd); the PvP guest calls it through this ref on snapshots.
  const reactToEventsRef = useRef(null);
  useEffect(() => { if (applyJerseysRef.current) applyJerseysRef.current(); }, [jerseys]);
  const hudPrevRef = useRef('');
  const startedRef = useRef(false);
  // Round 7: red off-frame indicator for the human (DOM, driven directly
  // from the frame loop — no React re-render per frame).
  const youIndicatorRef = useRef(null);

  if (!gameRef.current) gameRef.current = createHockey();
  useEffect(() => { startedRef.current = started; }, [started]);

  // SHOOT release: hold duration → shot type + power (Merlin 2026-11-02)
  const releaseShoot = () => {
    const h = shootHoldRef.current;
    if (!h.active) return;
    h.active = false;
    const dur = (performance.now() - h.start) / 1000;
    let type;
    let power;
    if (dur < SHOT_TIMING.wristMax) {
      type = 'wrist';
      power = SHOT_TYPES.wrist.power;
    } else if (dur <= SHOT_TIMING.backhandMax) {
      type = 'backhand';
      power = SHOT_TYPES.backhand.power;
    } else {
      type = 'slap';
      power = slapPower(dur);
    }
    pendingShotRef.current = { type, power };
    meterRef.current = -1;
    setShootMeter(-1);
  };

  // ---- PvP (order 8): room-code play over OASIS rooms + Realtime. ----
  // Start a game with the picked jerseys. `role` is null (AI), 'host'
  // (Blue C) or 'guest' (Red C). The roster ids never change, so the
  // meshes built at mount keep working across games.
  const startGame = (role) => {
    const fresh = createHockey();
    if (role) {
      const redC = fresh.players.find((p) => p.id === 'red-c');
      if (redC) redC.isHuman = true;
    }
    gameRef.current = fresh;
    localPlayerIdRef.current = role === 'guest' ? 'red-c' : 'you';
    goalAnimRef.current = null;
    camAnchorRef.current = { x: 0, z: 0 };
    prevStatusRef.current = 'faceoff';
    hudPrevRef.current = '';
    setHud({ blue: 0, red: 0, period: 'P1', clock: '3:00', message: '', winner: null, shootout: null, youPenalty: 0 });
    faceoff(fresh, 0);
    prevStatusRef.current = 'play';
    setStarted(true);
  };

  const connectPvp = async (code, role, room) => {
    const playerId = await getHockeyPlayerId();
    const sync = new HockeySync(code, playerId);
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
        // The friend picked their team's jersey — show it in the picker.
        if (pick.team && pick.designId) {
          setJerseys((prev) => ({ ...prev, [pick.team]: pick.designId }));
        }
      },
      onStart: (start) => {
        if (start.blueJersey) setJerseys({ blue: start.blueJersey, red: start.redJersey });
        startGame('guest');
        setPvp((prev) => ({ ...prev, stage: 'playing' }));
      },
      onBye: () => {
        // The friend left: AI takes over their skater; the game goes on.
        const banner = takeover(gameRef.current, role === 'host' ? 'red-c' : 'you');
        setPvp((prev) => ({ ...prev, banner }));
        pvpRef.current.guestGone = true;
        pvpRef.current.guestInput = null;
      },
    });
  };

  const createPvpRoom = async () => {
    setPvp((prev) => ({ ...prev, stage: 'creating', error: '' }));
    try {
      const playerId = await getHockeyPlayerId();
      const room = await createHockeyRoom(playerId);
      if (!room || !room.room_code) throw new Error('Could not create a room.');
      const res = await connectPvp(room.room_code, 'host', room);
      if (!res.available) {
        setPvp((prev) => ({ ...prev, stage: 'error', error: `Friend play is not available right now (${res.error || 'Realtime could not connect'}). The AI game still works.` }));
        return;
      }
      setPvp((prev) => ({ ...prev, stage: 'lobby', code: room.room_code, friendIn: false }));
      watchHockeyRoom(room.room_code, (r) => {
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
      const playerId = await getHockeyPlayerId();
      const { room, error } = await joinHockeyRoom(code, playerId);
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
    let { blue, red } = jerseysRef.current;
    if (blue === red) {
      const firstFree = HOCKEY_JERSEYS.find((j) => j.productId !== blue);
      if (firstFree) { red = firstFree.productId; setJerseys({ blue, red }); }
    }
    const p = pvpRef.current;
    if (p.sync) p.sync.sendStart({ blueJersey: blue, redJersey: red });
    try { await setHockeyRoomStatus(pvp.code, ROOM_STATUS.PLAYING); } catch { /* best-effort */ }
    startGame('host');
    setPvp((prev) => ({ ...prev, stage: 'playing' }));
  };

  // Pick a jersey for a team (order 7): the same design can never be worn
  // by both teams. In PvP the pick is broadcast to the friend.
  const pickJerseyFor = (team, designId) => {
    const other = team === 'blue' ? jerseysRef.current.red : jerseysRef.current.blue;
    if (!canPickJersey(designId, other)) return;
    setJerseys((prev) => ({ ...prev, [team]: designId }));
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
    scene.background = new THREE.Color('#0a1628');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(HOCKEY_CAMERA_FOLLOW.fov, container.clientWidth / container.clientHeight, 0.1, 300);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.6);
    sun.position.set(0, 30, 0);
    scene.add(sun);

    // Ice — rounded-rect sheet matching the boards (CORNER_R): seeded
    // skate marks + scuff in the colour/bump pair, glossy finish kept.
    // ShapeGeometry UVs are raw shape coords — remapped to 0..1 so the
    // texture repeats exactly as it did on the old rectangle.
    const iceMapsPair = cachedMaps('ice', 0x1ce5, iceMaps);
    iceMapsPair.map.repeat.set(3, 6);
    iceMapsPair.bumpMap.repeat.set(3, 6);
    const iceShape = new THREE.Shape();
    const iceHw = RINK_W / 2;
    const iceHl = RINK_L / 2;
    iceShape.moveTo(-iceHw + CORNER_R, -iceHl);
    iceShape.lineTo(iceHw - CORNER_R, -iceHl);
    iceShape.absarc(iceHw - CORNER_R, -iceHl + CORNER_R, CORNER_R, -Math.PI / 2, 0, false);
    iceShape.lineTo(iceHw, iceHl - CORNER_R);
    iceShape.absarc(iceHw - CORNER_R, iceHl - CORNER_R, CORNER_R, 0, Math.PI / 2, false);
    iceShape.lineTo(-iceHw + CORNER_R, iceHl);
    iceShape.absarc(-iceHw + CORNER_R, iceHl - CORNER_R, CORNER_R, Math.PI / 2, Math.PI, false);
    iceShape.lineTo(-iceHw, -iceHl + CORNER_R);
    iceShape.absarc(-iceHw + CORNER_R, -iceHl + CORNER_R, CORNER_R, Math.PI, Math.PI * 1.5, false);
    const iceGeo = new THREE.ShapeGeometry(iceShape, 24);
    iceGeo.rotateX(-Math.PI / 2);
    {
      const uv = iceGeo.attributes.uv;
      const pos = iceGeo.attributes.position;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (pos.getX(i) + iceHw) / RINK_W, (pos.getZ(i) + iceHl) / RINK_L);
      }
    }
    const ice = new THREE.Mesh(
      iceGeo,
      new THREE.MeshStandardMaterial({ map: iceMapsPair.map, bumpMap: iceMapsPair.bumpMap, bumpScale: 0.25, roughness: 0.15, metalness: 0.1 })
    );
    scene.add(ice);

    // Lines: red center, BLUE offside lines, red goal lines.
    // The goal lines sit past the corner arc's start, so they are shortened
    // to the rink's half-width at the goal line (derived from CORNER_R).
    const redLineMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const blueLineMat = new THREE.MeshBasicMaterial({ color: '#2563eb' });
    const mkLine = (z, mat, w = 0.35, len = RINK_W) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, w), mat);
      l.position.set(0, 0.01, z);
      scene.add(l);
    };
    mkLine(0, redLineMat); // center
    mkLine(BLUE_LINE_Z, blueLineMat, 0.5); // blue lines (offside)
    mkLine(-BLUE_LINE_Z, blueLineMat, 0.5);
    const goalLineHalf = (RINK_W / 2 - CORNER_R)
      + Math.sqrt(CORNER_R ** 2 - (GOAL_LINE_Z - (RINK_L / 2 - CORNER_R)) ** 2);
    mkLine(GOAL_LINE_Z, redLineMat, 0.2, goalLineHalf * 2); // goal lines
    mkLine(-GOAL_LINE_Z, redLineMat, 0.2, goalLineHalf * 2);

    // Center circle + faceoff dots
    const circle = new THREE.Mesh(
      new THREE.RingGeometry(4, 4.3, 32),
      new THREE.MeshBasicMaterial({ color: '#3b82f6', side: THREE.DoubleSide })
    );
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = 0.01;
    scene.add(circle);
    const dotGeo = new THREE.CircleGeometry(0.3, 12);
    const dotMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    for (const [dx, dz] of [[-8, 14], [8, 14], [-8, -14], [8, -14], [0, 0]]) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(dx, 0.01, dz);
      scene.add(dot);
    }

    // Goal creases (light blue semicircles)
    const creaseMat = new THREE.MeshBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.45, side: THREE.DoubleSide });
    for (const gz of [GOAL_LINE_Z, -GOAL_LINE_Z]) {
      const crease = new THREE.Mesh(new THREE.CircleGeometry(CREASE_R, 20, 0, Math.PI), creaseMat);
      crease.rotation.x = -Math.PI / 2;
      crease.rotation.z = gz > 0 ? Math.PI : 0;
      crease.position.set(0, 0.015, gz);
      scene.add(crease);
    }

    // Boards — white boards, yellow kickplate at the base, glass above.
    // Rounded like a real rink: straight runs + quarter-circle corners
    // (CORNER_R), matching the engine's rounded-rect clamp exactly.
    const boardMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
    const kickMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.14, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide });
    const cornerBoardMat = boardMat.clone();
    cornerBoardMat.side = THREE.DoubleSide;
    const cornerKickMat = kickMat.clone();
    cornerKickMat.side = THREE.DoubleSide;
    const mkBoard = (w, d, x, z) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), boardMat);
      b.position.set(x, 0.6, z);
      scene.add(b);
      const k = new THREE.Mesh(new THREE.BoxGeometry(w === 0.4 ? 0.42 : w, 0.18, d === 0.4 ? 0.42 : d), kickMat);
      k.position.set(x, 0.09, z);
      scene.add(k);
      const g = new THREE.Mesh(new THREE.PlaneGeometry(w === 0.4 ? d : w, 1.1), glassMat);
      if (w === 0.4) g.rotation.y = Math.PI / 2;
      g.position.set(x, 1.75, z);
      scene.add(g);
    };
    const sideRun = RINK_L - 2 * CORNER_R; // straight side run between the arcs
    const endRun = RINK_W - 2 * CORNER_R; // straight end run between the arcs
    mkBoard(0.4, sideRun + 1, -RINK_W / 2 - 0.2, 0);
    mkBoard(0.4, sideRun + 1, RINK_W / 2 + 0.2, 0);
    mkBoard(endRun + 1, 0.4, 0, RINK_L / 2 + 0.2);
    mkBoard(endRun + 1, 0.4, 0, -RINK_L / 2 - 0.2);
    // Corner arcs: quarter cylinders. The arc θ∈[0,π/2] runs from the end
    // wall (θ=0) to the side wall (θ=π/2) around its corner center; each
    // mesh is rotated to land on its corner.
    const cornerCx = RINK_W / 2 - CORNER_R;
    const cornerCz = RINK_L / 2 - CORNER_R;
    const cornerBoardGeo = new THREE.CylinderGeometry(CORNER_R, CORNER_R, 1.2, 24, 1, true, 0, Math.PI / 2);
    const cornerKickGeo = new THREE.CylinderGeometry(CORNER_R + 0.02, CORNER_R + 0.02, 0.18, 24, 1, true, 0, Math.PI / 2);
    const cornerGlassGeo = new THREE.CylinderGeometry(CORNER_R, CORNER_R, 1.1, 24, 1, true, 0, Math.PI / 2);
    for (const c of [
      { x: cornerCx, z: cornerCz, rotY: 0 },
      { x: -cornerCx, z: cornerCz, rotY: -Math.PI / 2 },
      { x: -cornerCx, z: -cornerCz, rotY: Math.PI },
      { x: cornerCx, z: -cornerCz, rotY: Math.PI / 2 },
    ]) {
      const b = new THREE.Mesh(cornerBoardGeo, cornerBoardMat);
      b.position.set(c.x, 0.6, c.z);
      b.rotation.y = c.rotY;
      scene.add(b);
      const k = new THREE.Mesh(cornerKickGeo, cornerKickMat);
      k.position.set(c.x, 0.09, c.z);
      k.rotation.y = c.rotY;
      scene.add(k);
      const gl = new THREE.Mesh(cornerGlassGeo, glassMat);
      gl.position.set(c.x, 1.75, c.z);
      gl.rotation.y = c.rotY;
      scene.add(gl);
    }

    // Nets IN the crease, on the goal line — woven netting on back, top
    // AND sides now, from the seeded net texture.
    const goalMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
    const hockeyNetTex = netTexture();
    hockeyNetTex.repeat.set(2, 1);
    const netMat = new THREE.MeshBasicMaterial({ map: hockeyNetTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    for (const gz of [GOAL_LINE_Z, -GOAL_LINE_Z]) {
      const dir = gz > 0 ? 1 : -1;
      for (const gx of [-GOAL_W / 2, GOAL_W / 2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 8), goalMat);
        post.position.set(gx, 0.8, gz);
        scene.add(post);
      }
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, GOAL_W, 8), goalMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(0, 1.6, gz);
      scene.add(cross);
      // Netting behind
      const netBack = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_W, 1.6), netMat);
      netBack.position.set(0, 0.8, gz + dir * 1.1);
      scene.add(netBack);
      const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_W, 1.2), netMat);
      netTop.rotation.x = Math.PI / 2 - 0.5 * dir;
      netTop.position.set(0, 1.3, gz + dir * 0.55);
      scene.add(netTop);
      for (const sx of [-1, 1]) {
        const netSide = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), netMat);
        netSide.rotation.y = Math.PI / 2;
        netSide.position.set(sx * GOAL_W / 2, 0.8, gz + dir * 0.55);
        scene.add(netSide);
      }
    }

    // Environment — tiered wrapped stands around the rink, filled with
    // OUR characters (Merlin, Dec 23 2026). The generic seated figures
    // and the crowd-speckle stand texture are gone: every seat belongs
    // to a roster character (listEmbodiments). A phone-safe set of
    // live seated GLBs is spread around the arena; the remaining seats
    // wear the same roster characters' preview cards. Stands, tiers,
    // fascia, aisles, rails and seat shells all wear mirrored wraps.
    const standBaseMat = hockeyArenaWrapMaterial(HOCKEY_ARENA_WRAPS.standBase, { roughness: 0.92 }, 10, 1);
    const standSeatMat = hockeyArenaWrapMaterial(HOCKEY_ARENA_WRAPS.standSeats, { roughness: 0.88 }, 14, 1);
    const standFasciaMat = hockeyArenaWrapMaterial(HOCKEY_ARENA_WRAPS.standFascia, { roughness: 0.8 }, 8, 1);
    const standRailMat = hockeyArenaWrapMaterial(HOCKEY_ARENA_WRAPS.standRail, { roughness: 0.45, metalness: 0.55 }, 10, 1);
    const standAisleMat = hockeyArenaWrapMaterial(HOCKEY_ARENA_WRAPS.standAisle, { roughness: 0.7, metalness: 0.3 }, 1, 5);
    const hockeyStand = (length, x, z, rotY) => {
      const stand = new THREE.Group();
      stand.position.set(x, 0, z);
      stand.rotation.y = rotY;
      const addBox = (w, h, d, mat, px, py, pz) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(px, py, pz);
        stand.add(mesh);
        return mesh;
      };
      // Base + front fascia + back wall: the stand's wrapped body.
      addBox(length, 3.2, 7, standBaseMat, 0, 1.6, 0);
      addBox(length, 0.85, 0.18, standFasciaMat, 0, 3.0, -3.58);
      addBox(length, 1.6, 0.35, standBaseMat, 0, 5.25, 3.38);
      addBox(length, 0.22, 0.5, standFasciaMat, 0, 6.12, 3.38);
      // Three stepped seating tiers, each a wrapped bench + riser.
      for (let row = 0; row < 3; row++) {
        const top = 3.55 + row * 0.6;
        const cz = -2.2 + row * 2;
        addBox(length, 0.55, 2.05, standSeatMat, 0, top - 0.28, cz);
        addBox(length, 0.62, 0.16, standFasciaMat, 0, top - 0.31, cz - 1.05);
      }
      // Aisle strips climbing the tiers.
      for (const ax of [-length / 3, 0, length / 3]) {
        for (let row = 0; row < 3; row++) {
          addBox(0.62, 0.09, 1.95, standAisleMat, ax, 3.6 + row * 0.6, -2.2 + row * 2);
        }
      }
      // Front rail: wrapped top bar + posts, clear of the glass.
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, length, 8), standRailMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, 4.08, -3.45);
      stand.add(rail);
      for (let px = -length / 2 + 2; px < length / 2; px += 6) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 6), standRailMat);
        post.position.set(px, 3.72, -3.45);
        stand.add(post);
      }
      scene.add(stand);
    };
    hockeyStand(RINK_L + 10, -(RINK_W / 2 + 5), 0, -Math.PI / 2);
    hockeyStand(RINK_L + 10, RINK_W / 2 + 5, 0, Math.PI / 2);
    hockeyStand(RINK_W + 10, 0, -(RINK_L / 2 + 5), Math.PI);
    hockeyStand(RINK_W + 10, 0, RINK_L / 2 + 5, 0);

    // The crowd itself: roster characters in every seat. Live seated
    // GLBs attach first so they claim the embodiment scene's slots;
    // preview cards stand in for the rest (and cover each live seat
    // until its GLB lands, so no seat is ever empty or generic).
    const crowdSpots = hockeyCrowdSpots();
    const crowdRoster = listEmbodiments().filter((e) => e.available && e.glbUrl && e.preview);
    const crowdAssignments = hockeyCrowdAssignments(crowdSpots.length, crowdRoster);
    const crowdScene = createEmbodimentScene({ maxLiveGlb: HOCKEY_CROWD_LIVE_GLB_CAP });
    crowdScene.prefetch(crowdAssignments.filter((a) => a.liveGlb).map((a) => a.character.id));
    const crowdGroup = new THREE.Group();
    crowdGroup.name = 'hockey-roster-crowd';
    scene.add(crowdGroup);
    // Wrapped seat shells behind every character (one instanced draw
    // for cushions, one for backs).
    {
      const cushion = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.66, 0.13, 0.52),
        hockeyArenaWrapMaterial(HOCKEY_ARENA_WRAPS.standSeats, { roughness: 0.88 }),
        crowdSpots.length,
      );
      const back = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.66, 0.62, 0.13),
        hockeyArenaWrapMaterial(HOCKEY_ARENA_WRAPS.standSeats, { roughness: 0.88 }),
        crowdSpots.length,
      );
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const eul = new THREE.Euler();
      const one = new THREE.Vector3(1, 1, 1);
      crowdSpots.forEach((spot, i) => {
        const yaw = Math.atan2(-spot.x, -spot.z);
        const outX = Math.sin(yaw + Math.PI);
        const outZ = Math.cos(yaw + Math.PI);
        eul.set(0, yaw, 0);
        q.setFromEuler(eul);
        m4.compose(new THREE.Vector3(spot.x + outX * 0.08, spot.y - 0.04, spot.z + outZ * 0.08), q, one);
        cushion.setMatrixAt(i, m4);
        m4.compose(new THREE.Vector3(spot.x + outX * 0.34, spot.y + 0.3, spot.z + outZ * 0.34), q, one);
        back.setMatrixAt(i, m4);
      });
      cushion.instanceMatrix.needsUpdate = true;
      back.instanceMatrix.needsUpdate = true;
      crowdGroup.add(cushion, back);
    }
    const crowdCardMats = new Map();
    const crowdCard = (character, height) => {
      if (!crowdCardMats.has(character.id)) {
        const tex = new THREE.TextureLoader().load(character.preview);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        crowdCardMats.set(character.id, new THREE.SpriteMaterial({
          map: tex, transparent: true, alphaTest: 0.08,
        }));
      }
      const sprite = new THREE.Sprite(crowdCardMats.get(character.id));
      sprite.center.set(0.5, 0);
      sprite.scale.set(height * 0.82, height, 1);
      sprite.name = `crowd-character-${character.id}`;
      return sprite;
    };
    const crowdParts = [];
    const seatCrowdCharacter = (assignment) => {
      const spot = crowdSpots[assignment.index];
      const character = assignment.character;
      const fan = new THREE.Group();
      fan.name = `crowd-seat-${assignment.index}-${character.id}`;
      fan.position.set(spot.x, spot.y, spot.z);
      fan.rotation.y = Math.atan2(-spot.x, -spot.z); // face the ice
      const cardHeight = character.statureM ? 0.78 : character.lengthM ? 1.05 : 1.3;
      const card = crowdCard(character, cardHeight);
      fan.add(card);
      let handle = null;
      if (assignment.liveGlb) {
        // Seated stature in the stands; length-class creatures are
        // fitted to a seat-sized length, never their full wild size.
        const procY = character.lengthM
          ? (1.7 * 2) / character.lengthM
          : character.statureM ? 2 : 1.55;
        handle = crowdScene.attach({
          characterId: character.id,
          procSize: { x: 1.1, y: procY, z: 1.1 },
          slotKey: `hockey-crowd-${assignment.index}`,
        });
        if (handle && handle.kind === 'glb') fan.add(handle.group);
        else handle = null;
      }
      crowdGroup.add(fan);
      crowdParts.push({
        fan, handle, card,
        phase: (assignment.index % 59) * 0.37,
        baseY: spot.y,
        angle: Math.atan2(spot.z, spot.x),
      });
    };
    for (const assignment of crowdAssignments) if (assignment.liveGlb) seatCrowdCharacter(assignment);
    for (const assignment of crowdAssignments) if (!assignment.liveGlb) seatCrowdCharacter(assignment);
    let crowdWaveStart = null;
    const crowd = {
      update(t, dt = 1 / 60) {
        for (const c of crowdParts) {
          c.fan.position.y = c.baseY
            + Math.abs(Math.sin(t * 2 + c.phase)) * 0.035
            + crowdWaveLift(c.angle, t, crowdWaveStart);
          if (c.handle) {
            c.handle.update('seated', dt, t);
            c.card.visible = !c.handle.isReady();
          }
        }
      },
      startWave(t) { crowdWaveStart = t; },
      dispose() {
        for (const c of crowdParts) if (c.handle) c.handle.dispose();
        for (const mat of crowdCardMats.values()) {
          if (mat.map) mat.map.dispose();
          mat.dispose();
        }
        crowdCardMats.clear();
      },
    };
    // Hanging scoreboard at the FAR end (order 1 — NO OVERLAP): the old
    // board hung over centre ice and swung across the screen, covering
    // the upper play area. At the far end (z = -33) it is always in the
    // background, beyond the far net, never over the play. Round 5: it
    // hangs at centre y 5 (top y 7, bottom y 3) — the old centre y 7 had
    // its top cut off at the frame edge and its right side hidden behind
    // the radio orb. Canvas face (score + LIVE puck-cam, redrawn live),
    // readable from both ends, gold trim, cables up out of frame.
    const sbCanvas = document.createElement('canvas');
    sbCanvas.width = 1024;
    sbCanvas.height = 512;
    const sbCtx = sbCanvas.getContext('2d');
    const sbTex = new THREE.CanvasTexture(sbCanvas);
    sbTex.colorSpace = THREE.SRGBColorSpace;
    const sbFaceMat = new THREE.MeshStandardMaterial({
      map: sbTex, emissive: '#ffffff', emissiveMap: sbTex, emissiveIntensity: 0.55, roughness: 0.6,
    });
    // Every scoreboard component wears a mirrored catalog wrap: side
    // panels, housing, bezels, trim, corner caps, speaker grilles,
    // mount arms, cables and anchors. The canvas face is the only
    // emissive screen; nothing on the board is bare flat colour.
    const sbSideMat = hockeyArenaWrapMaterial(
      HOCKEY_ARENA_WRAPS.scoreboardPanel, { roughness: 0.55, metalness: 0.45 }, 2, 1,
    );
    const sbHousingMat = hockeyArenaWrapMaterial(
      HOCKEY_ARENA_WRAPS.scoreboardHousing, { roughness: 0.5, metalness: 0.5 }, 4, 1,
    );
    const sbTrimMat = hockeyArenaWrapMaterial(
      HOCKEY_ARENA_WRAPS.scoreboardTrim,
      { roughness: 0.35, metalness: 0.65, emissive: '#fbbf24', emissiveIntensity: 0.45 },
      6, 1,
    );
    if (sbTrimMat.map) sbTrimMat.emissiveMap = sbTrimMat.map;
    const sbSpeakerMat = hockeyArenaWrapMaterial(
      HOCKEY_ARENA_WRAPS.scoreboardSpeaker, { roughness: 0.65, metalness: 0.35 }, 1, 2,
    );
    const sbMountMat = hockeyArenaWrapMaterial(
      HOCKEY_ARENA_WRAPS.scoreboardMount, { roughness: 0.5, metalness: 0.55 }, 2, 1,
    );
    const cableMat = hockeyArenaWrapMaterial(
      HOCKEY_ARENA_WRAPS.scoreboardCable, { roughness: 0.45, metalness: 0.6 }, 1, 6,
    );
    const boardZ = -(RINK_L / 2 + 3);
    const boardBox = new THREE.Mesh(
      new THREE.BoxGeometry(7, 3.2, 1.2),
      [sbSideMat, sbSideMat, sbHousingMat, sbHousingMat, sbFaceMat, sbFaceMat]
    );
    boardBox.position.set(0, 4.1, boardZ);
    scene.add(boardBox);
    // Wrapped bezels framing both faces + gold corner caps.
    for (const faceSide of [-1, 1]) {
      const bezelZ = boardZ + faceSide * 0.64;
      for (const railY of [2.42, 5.78]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(7.24, 0.2, 0.12), sbTrimMat);
        rail.position.set(0, railY, bezelZ);
        scene.add(rail);
      }
      for (const railX of [-3.58, 3.58]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.44, 0.12), sbTrimMat);
        rail.position.set(railX, 4.1, bezelZ);
        scene.add(rail);
      }
      for (const capX of [-3.58, 3.58]) {
        for (const capY of [2.42, 5.78]) {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.18), sbTrimMat);
          cap.position.set(capX, capY, bezelZ);
          scene.add(cap);
        }
      }
    }
    const boardTrim = new THREE.Mesh(
      new THREE.BoxGeometry(7.1, 0.14, 1.3),
      sbTrimMat
    );
    boardTrim.position.set(0, 5.75, boardZ);
    scene.add(boardTrim);
    // Speaker grilles on both wrapped side panels.
    for (const sx of [-1, 1]) {
      const speaker = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.9), sbSpeakerMat);
      speaker.position.set(sx * 3.57, 4.1, boardZ);
      scene.add(speaker);
    }
    // Mount arms, wrapped cables and gold anchors up out of frame.
    for (const cx of [-2.5, 2.5]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.5), sbMountMat);
      arm.position.set(cx, 5.95, boardZ);
      scene.add(arm);
      const anchor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 10), sbTrimMat);
      anchor.position.set(cx, 6.12, boardZ);
      scene.add(anchor);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 8), cableMat);
      cable.position.set(cx, 9.5, boardZ);
      scene.add(cable);
    }
    // Redraw the jumbotron face. While a goal cinematic is running the
    // whole face is the cinematic; otherwise it is the score + the LIVE
    // puck-cam feed (orders 5+6). `state` is the engine state (for the
    // feed); `now` is the frame timestamp.
    const drawScoreboard = (h, state, now) => {
      const anim = goalAnimRef.current;
      // Round 5 (order 2): the board label is the design's ACTUAL colour,
      // not a fixed RED — the board and the ice agree.
      const blueColor = teamColorFor('blue');
      const redColor = teamColorFor('red');
      if (anim && now - anim.start < GOAL_CINEMATIC_MS) {
        drawHockeyGoalCinematic(sbCtx, sbCanvas.width, sbCanvas.height, {
          team: anim.team, scorer: anim.scorer, number: anim.number,
          blue: anim.blue, red: anim.red, t: (now - anim.start) / GOAL_CINEMATIC_MS,
          blueColor, redColor,
        });
        sbFaceMat.emissiveIntensity = 1.2;
      } else {
        if (anim) { goalAnimRef.current = null; sbFaceMat.emissiveIntensity = 0.55; }
        drawHockeyScoreboard(sbCtx, sbCanvas.width, sbCanvas.height, {
          blue: h.blue, red: h.red, period: h.period, clock: h.clock || '',
          blueColor, redColor,
          blueName: teamColorName(blueColor, 'BLUE'), redName: teamColorName(redColor, 'RED'),
          feed: state ? {
            players: state.players.map((p) => ({ x: p.x, z: p.z, team: p.team, role: p.role, benched: p.benched })),
            puck: { x: state.puck.x, z: state.puck.z },
          } : null,
        });
      }
      sbTex.needsUpdate = true;
    };
    drawScoreboard({ blue: 0, red: 0, period: 'P1', clock: '3:00' }, gameRef.current, 0);

    // Players with sticks and skates; goalies bigger with leg pads.
    // TRIPO RIGGED PLAYERS (Merlin, 2026-11-03): Batch 9 GLB models replace
    // the procedural capsule players. Sticks stay procedural (separate prop).
    // The GLB is a single skinned mesh with no skates, so skates are
    // attached at runtime to the foot bones (exact for both GLBs).
    const playerMeshes = {};
    const stickAnims = {}; // playerId -> { type, start } (strike in progress)
    const falls = {}; // playerId -> { start } (checked player going down)
    // Round 5 (order 1): per-player animation state — stride phase, last
    // facing yaw (turn rate), last speed (hockey stops), stop expiry, and
    // the goalies' butterfly (saveU, 0..1, set on a save, decays).
    const skatePhase = {};
    const prevYaw = {};
    const prevSpeed = {};
    const stopUntil = {};
    const goalieSaveU = {};
    const headSwivelState = {}; // playerId -> smoothed head swivel (rad)
    const bodyYawState = {}; // playerId -> smoothed body yaw (rad)
    // Jerseys (orders 2 + 7): the team colours come from the picked
    // hoodie designs, the jersey fabric is the seeded weave, and every
    // player wears a real jersey shell (round 5) — torso + sleeves +
    // roster number + the picked Hoodie design as chest art. applyJerseys()
    // re-points everything when the picker changes the designs; it is
    // also called when a GLB lands.
    function teamColorFor(team) {
      const colors = resolveJerseyColors(
        jerseyDesignById(jerseysRef.current.blue),
        jerseyDesignById(jerseysRef.current.red),
      );
      return colors[team];
    }
    function jerseyFabricFor(team) {
      const design = jerseyDesignById(jerseysRef.current[team]);
      const color = teamColorFor(team);
      const seed = hashString(`${design ? design.productId : team}:${color}`);
      return cachedMaps('hockey-jersey', seed, () => jerseyMaps(seed, color)).map;
    }
    function applyJerseyToGroup(p, g) {
      const color = teamColorFor(p.team);
      const model = g.userData.model;
      if (model) {
        const jerseyMat = model.userData.jerseyMat;
        if (jerseyMat) {
          // Procedural player: only the jersey material glows (the white
          // helmet and dark pants stay as they are).
          jerseyMat.color.set(color);
          jerseyMat.emissive.set(color);
          jerseyMat.emissiveIntensity = JERSEY_EMISSIVE;
          const fabric = jerseyFabricFor(p.team);
          if (fabric) { jerseyMat.map = fabric; jerseyMat.needsUpdate = true; }
        } else {
          // GLB: tint + glow the jersey AND the pants (round 4: the mesh
          // carries [jersey, pants] after the split — the loader owns the
          // material array, so the old traverse would silently skip it).
          if (model.userData.setTeamColor) model.userData.setTeamColor(color);
          if (model.userData.setTeamEmissive) model.userData.setTeamEmissive(color, JERSEY_EMISSIVE);
          // Black pants, always (Merlin): pants material is index 1.
          const pants = model.userData.teamMaterials && model.userData.teamMaterials[1];
          if (pants) { pants.color.set('#0a0a0a'); if (pants.emissive) { pants.emissive.set('#000000'); pants.emissiveIntensity = 0; } }
        }
      }
      const shell = g.userData.shell;
      if (shell) {
        // Round 5: the real jersey shell — colour + roster number + the
        // picked Hoodie design as chest art. The old "HH"/"MA" disc is gone.
        shell.setColor(color);
        shell.setNumber(p.number || 0);
        shell.setDesign(jerseyDesignById(jerseysRef.current[p.team]));
      }
    }
    function applyJerseys() {
      for (const p of gameRef.current.players) {
        const g = playerMeshes[p.id];
        if (g) applyJerseyToGroup(p, g);
      }
    }
    applyJerseysRef.current = applyJerseys;
    for (const p of gameRef.current.players) {
      const g = new THREE.Group();
      const isGoalie = p.role === 'G';
      // Hockey stick (procedural prop, kept)
      const stick = makeStick();
      if (isGoalie) stick.scale.set(1.15, 1.15, 1.15);
      g.add(stick);
      g.userData.stick = stick;
      g.userData.isGoalie = isGoalie;
      // Real jersey shell (round 5): a CGI garment — torso + sleeves +
      // roster number + the picked Hoodie design as chest art — worn over
      // the body. The old "HH"/"MA" crest disc is gone.
      // Round 6: the design goes in WITH the shell — round 5 created it
      // design-less and only set it after the GLB promise settled, and on
      // Merlin's phone the shell rendered "?" plates. No shell is ever
      // created without its design again.
      const shell = makeJerseyShell({ teamColor: teamColorFor(p.team), number: p.number || 0, isGoalie, bodyShape: 'rounded', design: jerseyDesignById(jerseysRef.current[p.team]) }); // proper body, hoodie wraps chest/sides/sleeves, no box torso (Merlin, Dec 16)
      g.add(shell.group);
      g.userData.shell = shell;
      scene.add(g);
      playerMeshes[p.id] = g;
      loadSportPlayer('hockey', isGoalie).then((model) => {
        g.userData.model = model;
        g.add(model);
        g.userData.skates = attachSkatesToModel(model, g);
        // Round 4 (Merlin): black CGI helmet on every GLB player, goalie too.
        // The procedural fallback keeps its own white helmet.
        g.userData.helmet = attachHelmetToModel(model, g);
        // Round 5: cache the bones for the procedural skating animation,
        // and build the helmet/skate re-anchors — once the limbs move,
        // the helmet and skates (positioned once at load) would detach.
        g.userData.bones = cachePlayerBones(model, 1.8);
        g.userData.attach = makeAttachmentAnchors(model, g, g.userData.skates, g.userData.helmet);
        applyJerseyToGroup(p, g);
      }).catch(() => {
        // Fallback: full procedural player (jersey, helmet, legs, skates)
        // if the GLB fails to load.
        const proc = makeProceduralHockeyPlayer(teamColorFor(p.team), isGoalie, {
          fabric: jerseyFabricFor(p.team), emissiveIntensity: JERSEY_EMISSIVE,
        });
        g.userData.model = proc;
        g.add(proc);
        applyJerseyToGroup(p, g);
      });
    }
    // Round 5 (order 9): bigger, brighter, drawn through the clump so the
    // "you" ring stays visible at phone distance (verdict #2 couldn't see
    // it under the pile).
    const youRing = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.95, 24),
      new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false })
    );
    youRing.rotation.x = -Math.PI / 2;
    youRing.position.y = 0.02;
    youRing.renderOrder = 999;
    scene.add(youRing);

    // Puck — spins as it slides, with a soft shadow tracking it.
    // Round 5 (order 10): bigger (r 0.36) with a bright amber rim ring, a
    // soft glow disc under it, and fading ghost discs when it flies loose
    // and fast — the small black disc was nearly invisible on grey ice.
    const puck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.6 })
    );
    scene.add(puck);
    const puckRim = new THREE.Mesh(
      new THREE.RingGeometry(0.20, 0.24, 24),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false })
    );
    puckRim.rotation.x = -Math.PI / 2;
    puckRim.position.y = 0.12;
    puckRim.renderOrder = 998;
    scene.add(puckRim);
    const puckGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 20),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.18, depthWrite: false })
    );
    puckGlow.rotation.x = -Math.PI / 2;
    puckGlow.position.y = 0.015;
    scene.add(puckGlow);
    const puckGhosts = [];
    for (let gi = 0; gi < 5; gi++) {
      const ghost = new THREE.Mesh(
        new THREE.CircleGeometry(0.19, 16),
        new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0, depthWrite: false })
      );
      ghost.rotation.x = -Math.PI / 2;
      ghost.position.y = 0.015;
      scene.add(ghost);
      puckGhosts.push(ghost);
    }
    const puckTrail = []; // ring buffer of recent puck positions (oldest first)
    const puckShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 16),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false })
    );
    puckShadow.rotation.x = -Math.PI / 2;
    puckShadow.position.y = 0.02;
    scene.add(puckShadow);
    const prevPuck = { x: 0, z: 0 };
    const prevHockeyPos = {};

    // Guidance lines (Merlin 2026-11-02): dotted, in the rink plane.
    // Shot line (amber) while holding SHOOT — color shifts with the timing
    // window (green=wrist, yellow=backhand, orange/red=slap charging).
    // Pass line (green) while carrying — shows the current pass target.
    function makeGuideLine(color, opacity) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(), new THREE.Vector3(),
      ]);
      const mat = new THREE.LineDashedMaterial({
        color, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.frustumCulled = false;
      scene.add(line);
      return line;
    }
    const shotGuide = makeGuideLine(0xfbbf24, 0.75);
    const passGuide = makeGuideLine(0x22c55e, 0.4);
    function setGuide(line, x1, z1, x2, z2) {
      const pos = line.geometry.attributes.position;
      pos.setXYZ(0, x1, 0.12, z1);
      pos.setXYZ(1, x2, 0.12, z2);
      pos.needsUpdate = true;
      line.computeLineDistances();
      line.visible = true;
    }

    const onResize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let cancelled = false;
    // Round 5 (order 7): single-slot toast — one message at a time, with
    // an expiry, so toasts never stack on the jumbotron or contradict each
    // other (GOAL! + a stale 'Saved!'). Latest wins; a save never
    // overwrites a live goal toast. Durations: goal 3.6 s (the cinematic),
    // everything else 2.5 s, 'Saved!' 1.2 s.
    const toastRef = { current: { text: '', until: 0 } };
    const setToast = (text, ms, now) => { toastRef.current = { text, until: now + ms }; };
    const audio = audioRef.current;
    const lastBoardsAt = { current: 0 };
    const lastScrapeAt = { current: 0 };

    // Event reactions (messages, SFX, goal cinematic, crowd wave). Used by
    // the local step AND by the PvP guest (on the host's snapshot events).
    const lastShooterRef = { current: null };
    const reactToEvents = (events, st, now) => {
      for (const ev of events) {
        if (ev.type === 'goal') setToast(ev.team === 'blue' ? 'GOAL!' : 'They scored.', GOAL_CINEMATIC_MS, now);
        if (ev.type === 'period') setToast(ev.period === 'ot' ? 'OVERTIME — sudden death' : `Period ${ev.period}`, 2500, now);
        if (ev.type === 'penalty') setToast(`${ev.team === 'blue' ? 'Blue' : 'Red'} penalty: ${ev.reason} (${fmtClock(ev.seconds || 120)})`, 2500, now);
        if (ev.type === 'offside') setToast('Offside!', 2500, now);
        if (ev.type === 'delayedOffside') setToast('Delayed offside — tag up!', 2500, now);
        if (ev.type === 'delayedPenalty') setToast(`Delayed penalty on ${ev.team === 'blue' ? 'Blue' : 'Red'}…`, 2500, now);
        if (ev.type === 'penaltyWiped') setToast('Goal wipes out the delayed penalty.', 2500, now);
        if (ev.type === 'penaltyEnded') setToast('Shorthanded goal — penalty over.', 2500, now);
        if (ev.type === 'icing') setToast('Icing! Faceoff deep in the zone.', 2500, now);
        if (ev.type === 'icingWaved') setToast('Icing waved off — play on.', 2500, now);
        if (ev.type === 'penaltyShot') setToast('PENALTY SHOT!', 2500, now);
        if (ev.type === 'penaltyShotMiss') setToast('Stopped! No goal.', 2500, now);
        if (ev.type === 'creaseViolation') setToast('No goal — crease violation!', 2500, now);
        if (ev.type === 'check') setToast(ev.checker === 'you' ? 'Big hit!' : 'You got leveled.', 2500, now);
        if (ev.type === 'save') {
          // A save never overwrites a live goal toast (no GOAL! + 'Saved!').
          const cur = toastRef.current;
          const goalLive = (cur.text === 'GOAL!' || cur.text === 'They scored.') && now < cur.until;
          if (!goalLive) setToast('Saved!', 1200, now);
          // The goalie butterflies on the save.
          if (ev.goalie) goalieSaveU[ev.goalie] = 1;
        }
        if (ev.type === 'shootout') setToast('SHOOTOUT', 2500, now);
        if (ev.type === 'shootoutResult') setToast(ev.scored ? (ev.team === 'blue' ? 'Scores!' : 'They score.') : 'Stopped!', 2500, now);
        // Sound effects + animations, keyed off the same events.
        if (ev.type === 'shot') {
          lastShooterRef.current = ev.playerId;
          stickAnims[ev.playerId] = { type: ev.shotType || 'wrist', start: now };
          audio.stickHit();
        }
        if (ev.type === 'pass') audio.stickHit();
        if (ev.type === 'check') {
          falls[ev.target] = { start: now };
          audio.checkThud();
        }
        if (ev.type === 'save') audio.saveThump();
        if (ev.type === 'boards' && now - lastBoardsAt.current > 150) {
          lastBoardsAt.current = now;
          audio.boardsThud();
        }
        if (ev.type === 'goal') {
          audio.goalHorn();
          // Goal cinematic (order 6) + crowd wave (order 10).
          const shooter = st.players.find((p) => p.id === lastShooterRef.current);
          goalAnimRef.current = {
            start: now, team: ev.team,
            scorer: shooter ? `${ev.team === 'blue' ? 'BLUE' : 'RED'} #${shooter.number || ''}`.trim() : (ev.team === 'blue' ? 'BLUE' : 'RED'),
            number: shooter ? shooter.number : null,
            blue: ev.score ? ev.score.blue : st.score.blue,
            red: ev.score ? ev.score.red : st.score.red,
          };
          crowd.startWave(now / 1000);
          waveStartRef.current = now;
        }
        if (ev.type === 'penalty' || ev.type === 'period' || ev.type === 'icing'
          || ev.type === 'offside' || ev.type === 'creaseViolation') audio.whistle();
        if (ev.type === 'shootoutResult') {
          if (ev.scored) {
            audio.goalHorn();
            const shooter = st.players.find((p) => p.id === (st.shootout && st.shootout.shooterId));
            goalAnimRef.current = {
              start: now, team: ev.team,
              scorer: shooter ? `${ev.team === 'blue' ? 'BLUE' : 'RED'} #${shooter.number || ''}`.trim() : (ev.team === 'blue' ? 'BLUE' : 'RED'),
              number: shooter ? shooter.number : null,
              blue: st.shootout ? st.shootout.blueMade : st.score.blue,
              red: st.shootout ? st.shootout.redMade : st.score.red,
            };
            crowd.startWave(now / 1000);
            waveStartRef.current = now;
          } else audio.saveThump();
        }
        if (ev.type === 'win') {
          if (ev.winner === 'blue') audio.win();
          else audio.lose();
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
      // The local human: 'you' (Blue C) solo/host, 'red-c' (Red C) guest.
      const you = state.players.find((p) => p.id === localPlayerIdRef.current) || state.players.find((p) => p.isHuman);
      const carrying = you && state.puck.holder === you.id;

      // SHOOT charge meter + guidance (while held)
      const hold = shootHoldRef.current;
      if (hold.active) {
        const dur = (now - hold.start) / 1000;
        const m = Math.min(1, dur / SHOT_TIMING.slapFull);
        if (Math.abs(m - meterRef.current) > 0.04) {
          meterRef.current = m;
          setShootMeter(m);
        }
        // Shot guidance line: puck → net mouth, colored by timing window
        if (carrying) {
          const targetZ = -GOAL_LINE_Z; // you attack the far net
          const windowColor = dur < SHOT_TIMING.wristMax ? 0x22c55e
            : dur <= SHOT_TIMING.backhandMax ? 0xfbbf24 : 0xfb7185;
          shotGuide.material.color.setHex(windowColor);
          setGuide(shotGuide, state.puck.x, state.puck.z, 0, targetZ);
        } else {
          shotGuide.visible = false;
        }
      } else {
        if (meterRef.current !== -1) { meterRef.current = -1; setShootMeter(-1); }
        shotGuide.visible = false;
      }

      // Pass guidance: faint green line to the current pass target while carrying
      if (carrying && state.status === 'play') {
        const mate = pickPassTarget(state, you, joyRef.current.x, -joyRef.current.y);
        if (mate) {
          const lead = passLeadPoint(mate);
          setGuide(passGuide, state.puck.x, state.puck.z, lead.x, lead.z);
        } else {
          passGuide.visible = false;
        }
      } else {
        passGuide.visible = false;
      }

      const pvp = pvpRef.current;
      const isPvpHost = pvp.role === 'host';
      const isPvpGuest = pvp.role === 'guest';
      if (startedRef.current && (state.status === 'play' || state.status === 'shootout' || state.status === 'penaltyshot') && you) {
        const pending = pendingShotRef.current;
        pendingShotRef.current = null;
        const myInput = {
          mx: joyRef.current.x,
          mz: -joyRef.current.y,
          act: false,
          shoot: !!pending,
          shotType: pending ? pending.type : 'wrist',
          shotPower: pending ? pending.power : 0,
          pass: passRef.current,
          check: checkRef.current,
          aimDx: joyRef.current.x,
          aimDz: -joyRef.current.y,
        };
        passRef.current = false;
        checkRef.current = false;
        if (isPvpGuest && !pvp.promoted) {
          // The host steps the game; we send our input ~10 Hz and render
          // from the snapshots (onState applies them + reacts to events).
          if (now - pvp.lastInputSend > 100) {
            pvp.lastInputSend = now;
            if (pvp.sync) pvp.sync.sendInput(myInput);
          }
          // Host gone quiet for 4 s? Promote to host from the last snapshot.
          if (pvp.lastStateAt && isStale(pvp.lastStateAt, now, HOST_SILENCE_MS)) {
            const banner = promoteGuestToHost(state);
            setPvp((prev) => ({ ...prev, banner }));
            pvp.promoted = true;
            pvp.role = 'host';
            state.events.length = 0; // don't re-fire the last snapshot's events
          }
        } else {
          // Solo, or the host (or a promoted guest): step locally.
          const inputs = (isPvpHost || pvp.promoted) ? mergeInputs(myInput, pvp.guestInput) : null;
          stepHockey(state, dt, inputs ? null : myInput, Math.random, inputs);
          if (isPvpHost || pvp.promoted) {
            // Host-authoritative snapshots ~10 Hz.
            if (now - pvp.lastStateSend > 100) {
              pvp.lastStateSend = now;
              if (pvp.sync) pvp.sync.sendState(serializeSnapshot(state, state.events));
            }
            // Guest gone quiet for 4 s? AI takes over their skater.
            if (!pvp.guestGone && pvp.guestInputAt && isStale(pvp.guestInputAt, now, GUEST_SILENCE_MS)) {
              const banner = takeover(state, 'red-c');
              setPvp((prev) => ({ ...prev, banner }));
              pvp.guestGone = true;
              pvp.guestInput = null;
            }
          }
          reactToEvents(state.events, state, now);
        }
      } else if (startedRef.current && state.status === 'faceoff') {
        if (!frame.foTimer) frame.foTimer = now;
        // Round 5 (order 6): the rink must not empty during the goal moment
        // — the faceoff reset waits until the 3.6 s goal cinematic has
        // finished, so the players stay visible on the ice for the whole
        // GOAL! moment instead of vanishing for the last ~2 s.
        const cinematicOver = !goalAnimRef.current || now - goalAnimRef.current.start >= GOAL_CINEMATIC_MS;
        if (now - frame.foTimer > 1500 && cinematicOver) {
          faceoff(state, state.nextFaceoffZ || 0);
          state.nextFaceoffZ = 0;
          frame.foTimer = 0;
          toastRef.current = { text: '', until: 0 };
        }
      }

      // Stoppage music (Merlin 2026-11-29): when the clock stops — goal,
      // penalty, period end, any stoppage (status faceoff/done) — play a
      // random song from the radio player; pause it when the clock starts
      // again. Shootout / penalty-shot phases are live play, not stoppages.
      const stoppedNow = state.status === 'faceoff' || state.status === 'done';
      const stoppedBefore = prevStatusRef.current === 'faceoff' || prevStatusRef.current === 'done';
      if (startedRef.current && stoppedNow && !stoppedBefore) {
        const r = radioRef.current;
        if (r.playAt && r.queueLength > 0 && !r.playing) {
          let idx = Math.floor(Math.random() * r.queueLength);
          if (r.queueLength > 1 && idx === r.currentIndex) idx = (idx + 1) % r.queueLength;
          r.playAt(idx);
          stoppageMusicRef.current = { startedByUs: true };
        } else {
          stoppageMusicRef.current = { startedByUs: false };
        }
      } else if (startedRef.current && !stoppedNow && stoppedBefore) {
        const r = radioRef.current;
        if (stoppageMusicRef.current.startedByUs && r.togglePlay && r.playing) {
          r.togglePlay();
          stoppageMusicRef.current = { startedByUs: false };
        } else if (stoppageMusicRef.current.startedByUs) {
          // Not playing yet (embed still loading) — watch for it for 3 s.
          resumeWatchUntilRef.current = now + 3000;
        }
      }
      if (resumeWatchUntilRef.current && state.status === 'play') {
        if (now < resumeWatchUntilRef.current) {
          const r = radioRef.current;
          if (stoppageMusicRef.current.startedByUs && r.playing && r.togglePlay) {
            r.togglePlay();
            stoppageMusicRef.current = { startedByUs: false };
            resumeWatchUntilRef.current = 0;
          }
        } else {
          resumeWatchUntilRef.current = 0;
          stoppageMusicRef.current = { startedByUs: false };
        }
      }
      prevStatusRef.current = state.status;

      // PvP: when the game ends, close the room once.
      if (state.status === 'done' && isPvpHost && !pvp.roomFinished && pvp.code) {
        pvp.roomFinished = true;
        setHockeyRoomStatus(pvp.code, ROOM_STATUS.FINISHED).catch(() => {});
      }

      // Sync meshes
      for (const p of state.players) {
        const m = playerMeshes[p.id];
        if (!m) continue;
        if (p.penalty > 0) {
          // Penalty box: off to the side
          m.position.set(p.team === 'blue' ? -RINK_W / 2 - 2 : RINK_W / 2 + 2, 0, 0);
          m.visible = true;
        } else {
          m.position.set(p.x, 0, p.z);
          m.visible = true;
        }
        // Round 7: bodies yaw to their VELOCITY heading (smooth), goalie
        // tracks the puck, idle skaters face the puck ready. The old code
        // faced "the play" (a fixed target point), so players glided
        // sideways/backwards across the ice.
        const prev = prevHockeyPos[p.id];
        const velX0 = prev && dt > 0 ? (p.x - prev.x) / dt : (p.vx || 0);
        const velZ0 = prev && dt > 0 ? (p.z - prev.z) / dt : (p.vz || 0);
        const speed = Math.hypot(velX0, velZ0);
        if (bodyYawState[p.id] === undefined) bodyYawState[p.id] = m.rotation.y || 0;
        bodyYawState[p.id] = p.penalty > 0
          ? bodyYaw({ current: bodyYawState[p.id], x: m.position.x, z: m.position.z, puck: state.puck, dt })
          : bodyYaw({ current: bodyYawState[p.id], vx: velX0, vz: velZ0, x: p.x, z: p.z, puck: state.puck, isGoalie: p.role === 'G', dt });
        m.rotation.y = bodyYawState[p.id];
        // Round 7: head swivel toward the puck (movement when carrying),
        // clamped ±60°. Applied to the GLB neck/head bones after the pose
        // below, and to the fallback head group here.
        headSwivelState[p.id] = headSwivel({
          current: headSwivelState[p.id] || 0, bodyYaw: m.rotation.y,
          x: p.x, z: p.z, puck: state.puck, vx: velX0, vz: velZ0,
          carrying: state.puck.holder === p.id, dt,
        });
        const fallbackHead = m.userData.model && m.userData.model.userData && m.userData.model.userData.head;
        if (fallbackHead) fallbackHead.rotation.y = headSwivelState[p.id];
        // Idle life: standing skaters breathe; moving ones stand tall.
        // A checked player falls instead: down fast, flat, then back up.
        prevHockeyPos[p.id] = { x: p.x, z: p.z };
        const ht = now / 1000;
        const hphase = phaseFor(p.id);
        const fall = falls[p.id];
        const fallElapsed = fall ? (now - fall.start) / 1000 : Infinity;
        if (fall && fallElapsed < 0.9) {
          let rx;
          if (fallElapsed < 0.25) rx = -1.35 * easeOutCubic(fallElapsed / 0.25);
          else if (fallElapsed < 0.6) rx = -1.35;
          else rx = -1.35 * (1 - easeInOutCubic((fallElapsed - 0.6) / 0.3));
          m.rotation.x = rx;
          m.scale.y = 1;
        } else {
          if (fall) delete falls[p.id];
          if (speed < 0.8) {
            m.scale.y = breathScale(ht, hphase);
            m.rotation.x = breathTilt(ht, hphase);
          } else {
            m.scale.y = 1;
            m.rotation.x = 0;
          }
        }
        // Round 5 (order 1): procedural skating animation (GLB path only —
        // the bones are cached when the GLB loads; the procedural fallback
        // keeps breathing). Legs stride with speed, arms swing, the stick
        // arm follows the shot, the body leans into turns, defencemen skate
        // backwards facing the play, the goalie tracks the puck and
        // butterflies on a save. The helmet + skates re-anchor after the
        // pose, or they would detach once the limbs move.
        if (m.userData.bones) {
          const isGoalie = p.role === 'G';
          // Turn rate from the facing yaw change (clamped — a faceoff snap
          // is not a crossover).
          const yaw = m.rotation.y;
          const prevY = prevYaw[p.id];
          const turnRate = prevY === undefined || dt <= 0 ? 0 : Math.max(-2, Math.min(2, (yaw - prevY) / dt));
          prevYaw[p.id] = yaw;
          // Backwards: defencemen moving against their facing (dot < -0.5).
          const fwdX = Math.sin(yaw);
          const fwdZ = Math.cos(yaw);
          const velX = prev && dt > 0 ? (p.x - prev.x) / dt : 0;
          const velZ = prev && dt > 0 ? (p.z - prev.z) / dt : 0;
          const backwards = (p.role === 'LD' || p.role === 'RD') && speed > 0.5
            && (velX * fwdX + velZ * fwdZ) / speed < -0.5;
          // Hockey stop: a sharp deceleration while fast, decaying ~0.4 s.
          const lastSpeed = prevSpeed[p.id] || 0;
          if (lastSpeed > 5 && lastSpeed - speed > 4) stopUntil[p.id] = now + 400;
          prevSpeed[p.id] = speed;
          const stopping = stopUntil[p.id] && now < stopUntil[p.id] ? (stopUntil[p.id] - now) / 400 : 0;
          const stopDir = Math.sign(velX * fwdZ - velZ * fwdX) || 1;
          // Shot: the strike in progress (kind + u), or the human's
          // wind-up while holding SHOOT.
          let shot = null;
          const sa = stickAnims[p.id];
          if (sa) {
            const dur = SHOT_DURATIONS[sa.type] || 0.3;
            shot = { kind: sa.type, u: ((now - sa.start) / 1000) / dur };
          } else if (p.id === 'you' && hold.active && carrying) {
            const dur = (now - hold.start) / 1000;
            const kind = dur < SHOT_TIMING.wristMax ? 'wrist' : dur <= SHOT_TIMING.backhandMax ? 'backhand' : 'slap';
            shot = { kind, u: Math.min(0.4, dur / (SHOT_DURATIONS[kind] || 0.3)) };
          }
          const celebrate = !!goalAnimRef.current && p.id === lastShooterRef.current;
          const signedSpeed = backwards ? -speed : speed;
          skatePhase[p.id] = advanceSkatePhase(skatePhase[p.id] || 0, signedSpeed, dt);
          if (isGoalie) {
            // The goalie tracks the puck across the mouth (-1..1) and
            // butterflies on a save (saveU decays; a shot heading at his
            // net ramps it up).
            const goalZ = p.team === 'blue' ? GOAL_LINE_Z : -GOAL_LINE_Z;
            const puckX = Math.max(-1, Math.min(1, state.puck.x / 2));
            let saveU = goalieSaveU[p.id] || 0;
            const loose = !state.puck.holder;
            const shotAtMe = loose && Math.abs(state.puck.vz || 0) > 6
              && Math.sign(state.puck.vz || 0) === Math.sign(goalZ - state.puck.z)
              && Math.abs(state.puck.z - goalZ) < 15;
            saveU = shotAtMe ? Math.min(1, saveU + dt * 3) : Math.max(0, saveU - dt * 2);
            goalieSaveU[p.id] = saveU;
            applyPlayerPose(m.userData.bones, goaliePose({
              phase: skatePhase[p.id], speed, puckX, saveU, time: ht,
            }));
          } else {
            applyPlayerPose(m.userData.bones, computeSkatePose({
              phase: skatePhase[p.id], speed, turnRate, role: p.role,
              backwards, stopping, stopDir, shot, celebrate, time: ht,
            }));
          }
          // Round 7: swivel the head bones, THEN re-anchor the helmet so
          // it turns with the head.
          const sw = headSwivelState[p.id] || 0;
          if (m.userData.bones.bones.Neck) m.userData.bones.bones.Neck.rotation.y += sw * 0.4;
          if (m.userData.bones.bones.Head) m.userData.bones.bones.Head.rotation.y += sw * 0.6;
          updateAttachmentAnchors(m, m.userData.attach);
        }
        // Stick motion: wind-up while the human holds SHOOT, strike on the
        // shot event. Wrist = quick snap, backhand = sweep across, slap =
        // big wind-up then a full swing. The stick rides the group, so it
        // follows a fall too.
        const stick = m.userData.stick;
        if (stick) {
          let sx = 0;
          let sz = 0;
          const sa = stickAnims[p.id];
          if (p.id === 'you' && hold.active && carrying) {
            const dur = (now - hold.start) / 1000;
            if (dur < SHOT_TIMING.wristMax) sx = -0.25;
            else if (dur <= SHOT_TIMING.backhandMax) { sx = -0.15; sz = 0.55; }
            else sx = -0.85;
          } else if (sa) {
            const el = (now - sa.start) / 1000;
            const dur = sa.type === 'slap' ? 0.55 : sa.type === 'backhand' ? 0.4 : 0.3;
            if (el < dur) {
              const pr = easeOutCubic(el / dur);
              if (sa.type === 'wrist') sx = -0.25 + 0.8 * pr;
              else if (sa.type === 'backhand') { sx = -0.15 + 0.5 * pr; sz = 0.55 - 1.0 * pr; }
              else sx = -0.85 + 1.6 * pr;
            } else if (el < dur + 0.25) {
              const q = (el - dur) / 0.25;
              const endX = sa.type === 'wrist' ? 0.55 : sa.type === 'backhand' ? 0.35 : 0.75;
              const endZ = sa.type === 'backhand' ? -0.45 : 0;
              sx = endX * (1 - q);
              sz = endZ * (1 - q);
            } else {
              delete stickAnims[p.id];
            }
          }
          stick.rotation.x = sx;
          stick.rotation.z = sz;
        }
        // Skate scrape when the human bursts into motion (throttled).
        if (p.id === 'you' && speed > 4 && now - lastScrapeAt.current > 800) {
          lastScrapeAt.current = now;
          audio.skateScrape();
        }
      }
      if (you && you.penalty <= 0) {
        youRing.position.x = you.x;
        youRing.position.z = you.z;
        // Round 5 (order 9): a gentle pulse so the ring reads even in a pile.
        const pulse = 1 + 0.06 * Math.sin(now / 240);
        youRing.scale.set(pulse, pulse, 1);
        youRing.visible = true;
      } else {
        youRing.visible = false;
      }
      puck.position.set(state.puck.x, 0.1, state.puck.z);
      if (state.puck.holder) {
        const holder = playerMeshes[state.puck.holder];
        if (holder) puck.position.set(holder.position.x + 0.5, 0.1, holder.position.z + 0.5);
      }
      // Puck spin + shadow track its slide.
      const pkDist = Math.hypot(puck.position.x - prevPuck.x, puck.position.z - prevPuck.z);
      if (pkDist > 0.001) puck.rotation.y += pkDist * 2;
      prevPuck.x = puck.position.x;
      prevPuck.z = puck.position.z;
      puckShadow.position.x = puck.position.x;
      puckShadow.position.z = puck.position.z;
      // Round 5 (order 10): the rim + glow ride the puck; the ghost trail
      // fades behind a fast loose puck (not while it is carried).
      puckRim.position.set(puck.position.x, 0.12, puck.position.z);
      puckGlow.position.set(puck.position.x, 0.015, puck.position.z);
      const puckSpeed = dt > 0 ? pkDist / dt : 0;
      puckTrail.push({ x: puck.position.x, z: puck.position.z });
      if (puckTrail.length > 5) puckTrail.shift();
      const showTrail = !state.puck.holder && puckSpeed > 6;
      puckGhosts.forEach((ghost, gi) => {
        if (!showTrail || gi >= puckTrail.length - 1) { ghost.material.opacity = 0; return; }
        const pt = puckTrail[gi];
        ghost.position.set(pt.x, 0.015, pt.z);
        ghost.material.opacity = 0.25 * (gi + 1) / puckTrail.length;
      });

      // Camera (orders 2 + 4, round 3): a real sports-game follow cam —
      // tight on the anchor so the players read as bodies at phone
      // distance. The anchor is the human DIRECTLY (no 0.7 pull toward
      // centre ice): the old 0.7 factor made the player shrink to ~11%
      // of the frame at the far end, exactly where goals happen. While
      // anyone is in the penalty box the camera follows the puck instead.
      // Height/back/ahead/fov lerp between the follow rig and the wide
      // cinematic rig, so the goal cut is a smooth pull-back, not a jump.
      if (you) {
        // Round 7: the camera anchors on the PUCK during gameplay (the
        // old code followed the human; the puck was often off-frame).
        // hockeyCameraAnchor biases toward the human when close so he
        // stays framed; far apart the puck wins and the red edge
        // indicator points back to him. The rig widens a touch with the
        // separation. Goal cinematic + net keep-out untouched below.
        const camAnchor = hockeyCameraAnchor(state.puck, you.penalty > 0 ? null : you);
        let tx = camAnchor.x;
        let tz = camAnchor.z;
        const widen = Math.min(3.5, Math.max(0, camAnchor.spread - 6) * 0.22);
        let rig = widen > 0
          ? { ...HOCKEY_CAMERA_FOLLOW, height: HOCKEY_CAMERA_FOLLOW.height + widen * 0.7, back: HOCKEY_CAMERA_FOLLOW.back + widen }
          : HOCKEY_CAMERA_FOLLOW;
        // Goal cinematic (order 6): hold the camera on the goal end for
        // the full 3.6 s so the jumbotron + animation stay in frame
        // instead of sliding away with the faceoff reset. Blue scores at
        // the far goal (z -30), red at the near goal (z +30). The wide
        // rig keeps the board in frame (round-2 probe proof).
        if (goalAnimRef.current) { tx = 0; tz = (goalAnimRef.current.team === 'blue' ? -24 : 24) * 0.7; rig = HOCKEY_CAMERA_CINEMATIC; }
        const k = Math.min(1, 4 * dt);
        camAnchorRef.current.x += (tx - camAnchorRef.current.x) * k;
        camAnchorRef.current.z += (tz - camAnchorRef.current.z) * k;
        const ax = camAnchorRef.current.x;
        const az = camAnchorRef.current.z;
        camRigRef.current.height += (rig.height - camRigRef.current.height) * k;
        camRigRef.current.back += (rig.back - camRigRef.current.back) * k;
        camRigRef.current.ahead += (rig.ahead - camRigRef.current.ahead) * k;
        camRigRef.current.fov += (rig.fov - camRigRef.current.fov) * k;
        const rh = camRigRef.current;
        // Round 5 (order 4): net keep-out — near a goal line the camera
        // shifts sideways (smoothed through a ref) so the net doesn't fill
        // the frame over the player. The lookAt stays on the anchor.
        const keepOut = hockeyCameraPoseKeepOut(ax, az, rh);
        keepOutXRef.current += (keepOut.keepOutX - keepOutXRef.current) * k;
        camera.position.set(ax + keepOutXRef.current, rh.height, az + rh.back);
        camera.lookAt(ax, 0, az - rh.ahead);
        if (Math.abs(camera.fov - rh.fov) > 0.01) { camera.fov = rh.fov; camera.updateProjectionMatrix(); }
      }

      // Round 7: red off-frame indicator — when the human leaves the
      // frame (camera is on the puck now), a red edge marker points to
      // where he is on the ice, with his distance from the puck.
      if (youIndicatorRef.current) {
        const el = youIndicatorRef.current;
        let ind = null;
        if (you && you.penalty <= 0 && startedRef.current && !goalAnimRef.current) {
          const v = new THREE.Vector3(you.x, 1, you.z).project(camera);
          const pt = {
            x: ((v.x + 1) / 2) * container.clientWidth,
            y: ((1 - v.y) / 2) * container.clientHeight,
            behind: v.z > 1,
          };
          ind = offFrameIndicator(pt, container.clientWidth, container.clientHeight,
            Math.hypot(you.x - state.puck.x, you.z - state.puck.z));
        }
        if (ind) {
          el.style.display = 'flex';
          el.style.left = `${ind.x}px`;
          el.style.top = `${ind.y}px`;
          el.firstChild.style.transform = `rotate(${ind.angle}deg)`;
          el.lastChild.textContent = `${ind.dist}m`;
          el.dataset.angle = String(ind.angle);
          el.dataset.dist = String(ind.dist);
        } else {
          el.style.display = 'none';
        }
      }

      // The crowd idles every frame (bob + lean, and the wave when it runs).
      crowd.update(now / 1000, dt);

      const mins = Math.floor(Math.max(0, state.clock) / 60);
      const secs = Math.floor(Math.max(0, state.clock) % 60).toString().padStart(2, '0');
      const periodLabel = state.period === 'ot' ? 'OT' : state.period === 'shootout' ? 'SO' : `P${state.period}`;
      const nextHud = {
        blue: state.score.blue, red: state.score.red, period: periodLabel,
        clock: state.period === 'shootout' ? '' : `${mins}:${secs}`,
        message: now < toastRef.current.until ? toastRef.current.text : '', winner: state.winner,
        shootout: state.period === 'shootout' ? state.shootout : null,
        youPenalty: you ? Math.ceil(you.penalty) : 0,
      };
      const key = JSON.stringify(nextHud);
      const hudChanged = key !== hudPrevRef.current;
      if (hudChanged) {
        hudPrevRef.current = key;
        setHud(nextHud);
      }
      // The jumbotron redraws when the HUD changes, every 200 ms for the
      // LIVE puck-cam feed, and every frame while a goal cinematic runs.
      const cinematicActive = goalAnimRef.current && now - goalAnimRef.current.start < GOAL_CINEMATIC_MS;
      if (hudChanged || cinematicActive || now - lastSbDrawRef.current > 200) {
        lastSbDrawRef.current = now;
        drawScoreboard(nextHud, state, now);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    // Probe support (headless + phone checks): only when ?debug=1 is in
    // the URL. Never affects normal play. window.__hockeyAudio exposes
    // the SFX trace (the goal-horn proof); window.__hockeyDebug drives a
    // REAL shot through the engine and projects world → screen.
    window.__hockeyAudio = audio;
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1') {
      const project = (x, y, z) => {
        const v = new THREE.Vector3(x, y, z).project(camera);
        return {
          x: ((v.x + 1) / 2) * container.clientWidth,
          y: ((1 - v.y) / 2) * container.clientHeight,
          behind: v.z > 1,
        };
      };
      window.__hockeyDebug = {
        state: () => gameRef.current,
        // Force a goal through the real engine path: a shot from onside,
        // goalie out of the way, so the goal event + horn + cinematic +
        // wave all fire for real.
        scoreGoal: (team = 'blue') => {
          const s = gameRef.current;
          if (!s || s.status !== 'play') return false;
          const shooterId = team === 'blue' ? 'you' : 'red-c';
          const shooter = s.players.find((p) => p.id === shooterId);
          if (shooter) { shooter.x = 0; shooter.z = team === 'blue' ? -20 : 20; }
          const goalie = s.players.find((p) => p.role === 'G' && p.team !== team);
          if (goalie) goalie.x = 3;
          s.puck.holder = null;
          s.puck.x = 0;
          s.puck.z = team === 'blue' ? -24 : 24;
          s.puck.vx = 0;
          s.puck.vz = team === 'blue' ? -12 : 12;
          s.lastShot = { team, z: team === 'blue' ? -20 : 20 };
          return true;
        },
        // Debug-only: force a 120 s penalty on a team's first active skater.
        penalty: (team) => {
          const s = gameRef.current;
          const p = s.players.find((q) => q.team === team && q.role !== 'G' && q.penalty <= 0);
          if (!p) return false;
          p.penalty = 120;
          p.misconduct = false;
          return true;
        },
        // Debug-only: teleport the puck (holder cleared so it stays put briefly).
        movePuck: (x, z) => {
          const s = gameRef.current;
          s.puck.holder = null;
          s.puck.x = x;
          s.puck.z = z;
          s.puck.vx = 0;
          s.puck.vz = 0;
        },
        // Debug-only (round 5): teleport a player (holder cleared so the
        // puck stays put) — the probe puts 'you' on the goal line for the
        // net keep-out check.
        movePlayer: (id, x, z) => {
          const s = gameRef.current;
          const p = s.players.find((q) => q.id === id);
          if (!p) return false;
          if (s.puck.holder === id) s.puck.holder = null;
          p.x = x;
          p.z = z;
          return true;
        },
        camAnchor: () => ({ x: camAnchorRef.current.x, z: camAnchorRef.current.z }),
        goalAnim: () => (goalAnimRef.current ? { team: goalAnimRef.current.team, scorer: goalAnimRef.current.scorer } : null),
        waveAge: () => (waveStartRef.current ? (performance.now() - waveStartRef.current) / 1000 : null),
        // Debug-only (round 3): per-player render facts for the probe —
        // which renderer each player uses (GLB vs procedural fallback),
        // whether the body is grounded (feet world y), the jersey colour,
        // and the projected on-screen size (head/feet screen Y, % of
        // viewport height). Model-only bbox: the stick/shell/skates live
        // in the group, so the group bbox would hide a floating body.
        // Never affects normal play.
        playerInfo: () => {
          const s = gameRef.current;
          const out = [];
          for (const p of s.players) {
            const g = playerMeshes[p.id];
            if (!g) { out.push({ id: p.id, team: p.team, role: p.role, model: 'missing' }); continue; }
            const model = g.userData.model;
            const kind = !model ? 'loading' : (model.userData && model.userData.setTeamColor ? 'glb' : 'procedural');
            if (!model) { out.push({ id: p.id, team: p.team, role: p.role, model: kind }); continue; }
            const box = new THREE.Box3().setFromObject(model);
            const c = box.getCenter(new THREE.Vector3());
            const feet = project(c.x, box.min.y, c.z);
            const head = project(c.x, box.max.y, c.z);
            // Round-3 diagnosis (live scale chain): the probe measured the
            // GLB players at 0.97 m tall in the live page while the same
            // loader gives 1.76 m in node — report every link in the chain
            // so the missing 1.8x can be found, not guessed.
            let meshDiag = null;
            model.traverse((o) => {
              if (o.isSkinnedMesh && !meshDiag) {
                meshDiag = {
                  bb: o.boundingBox ? [+o.boundingBox.min.y.toFixed(3), +o.boundingBox.max.y.toFixed(3), +o.boundingBox.min.z.toFixed(3), +o.boundingBox.max.z.toFixed(3)] : null,
                  mw: [o.matrixWorld.elements[0], o.matrixWorld.elements[5], o.matrixWorld.elements[10]].map((v) => +v.toFixed(2)),
                };
              }
            });
            // Round 4: helmet + pants facts for the probe — the helmet
            // rides the head bone (black, both teams), the pants carry the
            // team colour on their own material.
            let helmetInfo = null;
            if (g.userData.helmet) {
              const hp = new THREE.Vector3();
              g.userData.helmet.getWorldPosition(hp);
              const hMat = g.userData.helmet.children[0] && g.userData.helmet.children[0].material;
              helmetInfo = {
                present: true,
                y: +hp.y.toFixed(3),
                color: hMat && hMat.color ? `#${hMat.color.getHexString()}` : null,
              };
            }
            let pantsInfo = null;
            if (model.userData && model.userData.teamMaterials) {
              const tm = model.userData.teamMaterials;
              pantsInfo = {
                materials: tm.length,
                pantsColor: tm[1] && tm[1].color ? `#${tm[1].color.getHexString()}` : null,
                pantsEmissive: tm[1] && tm[1].emissive ? `#${tm[1].emissive.getHexString()}` : null,
                jerseyColor: tm[0] && tm[0].color ? `#${tm[0].color.getHexString()}` : null,
              };
            }
            // Round 5: bone rotations for the animation probe — the stride
            // is in the bones, so the probe reads the thigh/shin swing
            // directly (a frozen T-pose would read constant). Null on the
            // procedural fallback (no bones). And the jersey shell facts
            // (present? number? colour?) — the crest disc is gone.
            let bonePose = null;
            if (model.userData && model.userData.setTeamColor) {
              const grab = (suffix) => {
                let found = null;
                model.traverse((o) => { if (!found && o.isBone && typeof o.name === 'string' && o.name.endsWith(suffix)) found = o; });
                return found ? [+found.rotation.x.toFixed(3), +found.rotation.y.toFixed(3), +found.rotation.z.toFixed(3)] : null;
              };
              bonePose = {
                leftUpLeg: grab('LeftUpLeg'), rightUpLeg: grab('RightUpLeg'),
                leftLeg: grab('LeftLeg'), rightLeg: grab('RightLeg'),
              };
            }
            const shellInfo = g.userData.shell ? {
              present: true,
              number: g.userData.shell.number,
              color: g.userData.shell.teamColor,
              // Round 6: the design the shell is actually wearing (null = the
              // "?" monogram Merlin's phone showed). The round-5 probe never
              // read this — that is the hole his phone fell through.
              design: g.userData.shell.design ? g.userData.shell.design.name : null,
              artLoaded: !!g.userData.shell.artLoaded,
              hood: !!g.userData.shell.hood,
            } : { present: false };
            out.push({
              id: p.id, team: p.team, role: p.role, model: kind,
              jersey: teamColorFor(p.team),
              helmet: helmetInfo,
              pants: pantsInfo,
              shell: shellInfo,
              crest: !!g.userData.crest,
              bonePose,
              yaw: +g.rotation.y.toFixed(3),
              headSwivel: +(headSwivelState[p.id] || 0).toFixed(3),
              feetY: +box.min.y.toFixed(3), headY: +box.max.y.toFixed(3),
              heightPx: Math.round(Math.abs(feet.y - head.y)),
              heightPct: +((Math.abs(feet.y - head.y) / container.clientHeight) * 100).toFixed(1),
              feetBehind: feet.behind, headBehind: head.behind,
              wrapperScaleY: +g.scale.y.toFixed(3),
              modelScale: model.scale.toArray().map((v) => +v.toFixed(2)),
              modelPosY: +model.position.y.toFixed(3),
              meshDiag,
            });
          }
          return {
            players: out,
            cam: { x: +camera.position.x.toFixed(2), y: +camera.position.y.toFixed(2), z: +camera.position.z.toFixed(2) },
            vh: container.clientHeight, vw: container.clientWidth,
            // Round 6: the designs the picker resolved for each team (null =
            // the lookup missed — the design the shell was handed).
            designs: {
              blue: (jerseyDesignById(jerseysRef.current.blue) || {}).name || null,
              red: (jerseyDesignById(jerseysRef.current.red) || {}).name || null,
            },
          };
        },
        project,
        // Screen rect of the jumbotron's front face (for the overlap probe).
        boardRect: () => {
          const pts = [];
          for (const cx of [-4, 4]) {
            for (const cy of [3, 7]) { // round 5: board centre y 5 (top 7, bottom 3)
              pts.push(project(cx, cy, -(RINK_L / 2 + 3) + 0.6));
            }
          }
          const xs = pts.map((p) => p.x);
          const ys = pts.map((p) => p.y);
          return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
        },
      };
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      crowd.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      delete window.__hockeyAudio;
      delete window.__hockeyDebug;
    };
  }, []);

  // Jersey picker (order 7): two columns, one per team; each design is a
  // 72 px circle orb with the hoodie design's image inside and its name
  // below. The other team's pick is greyed out and cannot be chosen.
  // `editableTeam` is 'both' (AI game) or the player's own team (PvP lobby).
  const renderJerseyPicker = (editableTeam) => (
    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', width: '100%', maxWidth: 360 }}>
      {(['blue', 'red']).map((team) => {
        const editable = editableTeam === 'both' || editableTeam === team;
        const picked = jerseys[team];
        const otherPicked = jerseys[team === 'blue' ? 'red' : 'blue'];
        return (
          <div key={team} style={{ flex: 1 }}>
            <div style={{ color: team === 'blue' ? '#60a5fa' : '#f87171', fontWeight: 800, fontSize: 13, marginBottom: 8 }}>
              {team === 'blue' ? '🔵 BLUE' : '🔴 RED'}{editable ? '' : ' · friend picks'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 58px)', gap: 10, justifyContent: 'center' }}>
              {HOCKEY_JERSEYS.map((j) => {
                const taken = j.productId === otherPicked;
                const selected = j.productId === picked;
                const disabled = !editable || taken;
                return (
                  <div key={j.productId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => pickJerseyFor(team, j.productId)}
                      title={taken ? `${j.name} — worn by the other team` : j.name}
                      style={{
                        width: 58, height: 58, borderRadius: '50%', padding: 0,
                        cursor: disabled ? 'default' : 'pointer',
                        border: selected ? '3px solid #fbbf24' : '2px solid rgba(255,255,255,0.35)',
                        background: '#0f172a', overflow: 'hidden', opacity: taken ? 0.3 : 1,
                      }}
                    >
                      <span style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#fbbf24', fontWeight: 800, fontSize: 15, position: 'relative' }}>
                        {j.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                        <img src={j.localImage || j.image} alt={j.name} onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      </span>
                    </button>
                    <div style={{ color: selected ? '#fbbf24' : '#cbd5e1', fontSize: 9, lineHeight: 1.2, textAlign: 'center', maxWidth: 58, overflow: 'hidden' }}>
                      {j.name.replace(' Hoodie', '')}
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

  const periodColor = hud.period === 'OT' ? '#fbbf24' : hud.period === 'SO' ? '#f472b6' : '#f8fafc';

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '100dvh', overflow: 'hidden', background: '#0a1628' }}>
      <div style={{ position: 'absolute', top: 8, left: 8, right: 8, zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, pointerEvents: 'none' }}>
        <div style={{ background: 'rgba(15,23,42,.88)', borderRadius: 999, padding: '7px 12px', color: '#f8fafc', fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap' }}>
          🏒 {hud.blue}-{hud.red} <span style={{ fontSize: 12, color: periodColor }}>{hud.period} {hud.clock}</span>
        </div>
        <button type="button" aria-label="Leave" onClick={() => setShowLeave(true)} style={{ pointerEvents: 'auto', width: 40, height: 40, borderRadius: '50%', background: 'rgba(15,23,42,.88)', color: '#f8fafc', border: '2px solid #475569', fontSize: 15, cursor: 'pointer', flexShrink: 0 }}>✕</button>
      </div>
      {showLeave && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(2,6,23,.72)', padding: 20 }}>
          <div style={{ background: '#0f172a', border: '2px solid #334155', borderRadius: 20, padding: 20, textAlign: 'center', maxWidth: 320, width: '100%' }}>
            <div style={{ color: '#f8fafc', fontWeight: 800, fontSize: 18, marginBottom: 6 }}>Leave the game?</div>
            <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 16 }}>Your game ends here. Nothing is saved mid-period.</div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button type="button" onClick={() => setShowLeave(false)} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 22px', fontWeight: 800, cursor: 'pointer' }}>KEEP PLAYING</button>
              <a href="/" style={{ background: '#dc2626', color: '#fff', borderRadius: 999, padding: '12px 22px', fontWeight: 800, textDecoration: 'none' }}>LEAVE</a>
            </div>
          </div>
        </div>
      )}
      {/* Round 5 (order 7): the toast sits at the BOTTOM, above the orbs —
          the old top:44 pill covered the header and overlapped the
          jumbotron, and a stale 'Saved!' sat there for whole games. */}
      {hud.message && !hud.winner && (
        <div style={{ position: 'absolute', top: 56, left: 12, right: 12, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.85)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 700, maxWidth: 'calc(100vw - 24px)', textAlign: 'center', whiteSpace: 'normal' }}>{hud.message}</div>
        </div>
      )}
      {hud.youPenalty > 0 && (
        <div style={{ position: 'absolute', top: 100, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(127,29,29,0.9)', color: '#fff', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>
            ⏱️ Penalty box: {fmtClock(hud.youPenalty)}
          </div>
        </div>
      )}
      {hud.shootout && !hud.winner && (
        <div style={{ position: 'absolute', top: 100, left: 12, zIndex: 5, background: 'rgba(15,23,42,0.85)', color: '#f8fafc', padding: '8px 12px', borderRadius: 12, fontSize: 13, fontWeight: 600 }}>
          SO: 🔵 {hud.shootout.blueMade} — 🔴 {hud.shootout.redMade}
        </div>
      )}
      {pvp.banner && started && (
        <div style={{ position: 'absolute', top: 144, left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(15,23,42,0.9)', color: '#fbbf24', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>{pvp.banner}</div>
        </div>
      )}
      {/* Pre-game menu card — art wrap (Merlin, 2026-11-01): generated
          ice-rink backdrop + readability scrim; the card contents below
          are untouched inside the relative wrapper. Scrolls on a phone:
          the jersey picker is tall. */}
      {!started && !hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 12, textAlign: 'center', overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: 'url(/images/hockey/hockey-menu-bg.webp)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.72), rgba(0,0,0,0.55), rgba(0,0,0,0.88))' }} />
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', width: '100%', maxWidth: 380, maxHeight: '100%', overflowY: 'auto', WebkitOverflowScrolling: 'touch', background: 'rgba(2,6,23,.55)', borderRadius: 20, padding: '14px 92px 190px 10px' }}>
          <div style={{ fontSize: 56 }}>🏒</div>
          <div style={{ color: '#f8fafc', fontSize: 28, fontWeight: 800 }}>ICE HOCKEY</div>
          <div style={{ color: '#cbd5e1', fontSize: 14, maxWidth: 340, lineHeight: 1.6 }}>
            6v6 with goalies. Real NHL rules: icing, delayed offside, 2:00 penalties, OT 3v3, shootout.<br />
            <b>SHOOT</b> tap = wrist · 0.5s hold = backhand · longer hold = slap (power meter)<br />
            <b>PASS</b> feeds the best-placed teammate · <b>CHECK</b> levels the carrier — hitting anyone else is interference
          </div>
          {/* Mode: AI game (default) or player-vs-player over a room code. */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setMode('ai')} style={{ background: mode === 'ai' ? 'linear-gradient(rgba(37,99,235,.82),rgba(37,99,235,.82)), url(/images/hockey/hockey-menu-bg.webp) center/cover' : 'linear-gradient(rgba(15,23,42,.85),rgba(15,23,42,.85)), url(/images/hockey/hockey-menu-bg.webp) center/cover', color: '#fff', border: mode === 'ai' ? '2px solid #fbbf24' : '2px solid #475569', borderRadius: 999, padding: '10px 18px', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>🤖 AI GAME</button>
            <button type="button" onClick={() => setMode('pvp')} style={{ background: mode === 'pvp' ? 'linear-gradient(rgba(37,99,235,.82),rgba(37,99,235,.82)), url(/images/hockey/hockey-menu-bg.webp) center/cover' : 'linear-gradient(rgba(15,23,42,.85),rgba(15,23,42,.85)), url(/images/hockey/hockey-menu-bg.webp) center/cover', color: '#fff', border: mode === 'pvp' ? '2px solid #fbbf24' : '2px solid #475569', borderRadius: 999, padding: '10px 18px', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>👥 PLAY A FRIEND</button>
          </div>
          {mode === 'ai' && (
            <>
              {renderJerseyPicker('both')}
              <button type="button" onClick={() => { audioRef.current.unlock(); startGame(null); }} style={{ marginTop: 4, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 40px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>DROP THE PUCK</button>
            </>
          )}
          {mode === 'pvp' && (pvp.stage === 'idle' || pvp.stage === 'error') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', width: '100%' }}>
              {pvp.error && <div style={{ color: '#fca5a5', fontSize: 13, maxWidth: 320 }}>{pvp.error}</div>}
              <button type="button" onClick={createPvpRoom} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 28px', fontSize: 16, fontWeight: 800, cursor: 'pointer' }}>CREATE ROOM</button>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  value={pvp.joinCode}
                  onChange={(e) => setPvp((prev) => ({ ...prev, joinCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) }))}
                  placeholder="ROOM CODE"
                  maxLength={6}
                  style={{ width: 130, padding: '10px 12px', borderRadius: 12, border: '2px solid #475569', background: '#0f172a', color: '#f8fafc', fontSize: 16, fontWeight: 800, letterSpacing: 2, textAlign: 'center', textTransform: 'uppercase' }}
                />
                <button type="button" onClick={joinPvpRoom} style={{ background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 22px', fontSize: 16, fontWeight: 800, cursor: 'pointer' }}>JOIN</button>
              </div>
              <div style={{ color: '#94a3b8', fontSize: 12, maxWidth: 320 }}>Your friend creates a room and shares the 6-letter code — or you create one and share it with them.</div>
            </div>
          )}
          {mode === 'pvp' && (pvp.stage === 'creating' || pvp.stage === 'joining') && (
            <div style={{ color: '#f8fafc', fontSize: 15, fontWeight: 700 }}>Setting up the room…</div>
          )}
          {mode === 'pvp' && pvp.stage === 'lobby' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', width: '100%' }}>
              <div style={{ color: '#f8fafc', fontSize: 15, fontWeight: 700 }}>
                Room <span style={{ color: '#fbbf24', letterSpacing: 3 }}>{pvp.code}</span>
                {pvpRef.current.role === 'host' ? ' — share this code with your friend' : ' — you joined as Red'}
              </div>
              <div style={{ color: pvp.friendIn ? '#4ade80' : '#fbbf24', fontSize: 13, fontWeight: 700 }}>
                {pvp.friendIn ? '✓ Your friend is in — pick your jersey and start!' : 'Waiting for your friend to join…'}
              </div>
              {renderJerseyPicker(pvpRef.current.role === 'host' ? 'blue' : 'red')}
              {pvpRef.current.role === 'host' ? (
                <button type="button" disabled={!pvp.friendIn} onClick={startPvpGame} style={{ background: pvp.friendIn ? '#16a34a' : '#475569', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 36px', fontSize: 18, fontWeight: 800, cursor: pvp.friendIn ? 'pointer' : 'default' }}>START GAME</button>
              ) : (
                <div style={{ color: '#cbd5e1', fontSize: 14, fontWeight: 700 }}>Waiting for the host to start the game…</div>
              )}
            </div>
          )}
          </div>
        </div>
      )}
      {hud.winner && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, textAlign: 'center' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: 'url(/images/hockey/hockey-menu-bg.webp)' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.72), rgba(0,0,0,0.55), rgba(0,0,0,0.88))' }} />
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center' }}>
          <div style={{ color: '#f8fafc', fontSize: 34, fontWeight: 800 }}>{hud.winner === 'blue' ? 'YOU WIN!' : 'They win.'}</div>
          <button type="button" onClick={() => {
            audioRef.current.unlock();
            if (mode === 'pvp') {
              // The room is done — back to the lobby to start a new one.
              if (pvpRef.current.sync) { try { pvpRef.current.sync.sendBye(); } catch { /* ignore */ } pvpRef.current.sync.disconnect(); }
              pvpRef.current = { role: null, sync: null, room: null, playerId: null, code: '', guestInput: null, guestInputAt: 0, lastStateAt: 0, lastStateSend: 0, lastInputSend: 0, guestGone: false, promoted: false, roomFinished: false };
              setPvp({ stage: 'idle', code: '', joinCode: '', error: '', banner: '', friendIn: false, myJerseyPicked: false });
              setStarted(false);
              return;
            }
            gameRef.current = createHockey(); prevStatusRef.current = 'faceoff'; stoppageMusicRef.current = { startedByUs: false }; resumeWatchUntilRef.current = 0; setHud({ blue: 0, red: 0, period: 'P1', clock: '3:00', message: '', winner: null, shootout: null, youPenalty: 0 }); setStarted(true);
          }} style={{ marginTop: 8, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 999, padding: '14px 34px', fontSize: 18, fontWeight: 800, cursor: 'pointer' }}>REMATCH</button>
          </div>
        </div>
      )}
      {started && !hud.winner && (
        <div ref={youIndicatorRef} data-testid="you-indicator" style={{ position: 'absolute', left: 0, top: 0, zIndex: 7, display: 'none', flexDirection: 'column', alignItems: 'center', gap: 1, transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#dc2626', border: '2px solid #fff', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 900, lineHeight: 1 }}>▲</div>
          <div style={{ background: 'rgba(127,29,29,0.92)', color: '#fff', borderRadius: 999, padding: '1px 7px', fontSize: 11, fontWeight: 800 }}>0m</div>
        </div>
      )}
      {started && !hud.winner && (
        <>
          <div style={{ position: 'absolute', left: 16, bottom: 24, zIndex: 6 }}>
            <ControlsCore world="hockey" onMove={(x, y) => { joyRef.current = { x, y }; }} />
          </div>
          <div style={{ position: 'absolute', right: 16, bottom: 24, zIndex: 6, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onPointerDown={() => { audioRef.current.unlock(); passRef.current = true; }}
                style={{ width: 58, height: 58, borderRadius: '50%', border: '2px solid #fff', cursor: 'pointer', fontSize: 13, fontWeight: 800, background: '#16a34a', color: '#fff' }}
              >
                PASS
              </button>
              <button
                type="button"
                onPointerDown={() => { audioRef.current.unlock(); checkRef.current = true; }}
                style={{ width: 58, height: 58, borderRadius: '50%', border: '2px solid #fff', cursor: 'pointer', fontSize: 13, fontWeight: 800, background: '#dc2626', color: '#fff' }}
              >
                CHECK
              </button>
            </div>
            <button
              type="button"
              onPointerDown={() => { audioRef.current.unlock(); shootHoldRef.current = { active: true, start: performance.now() }; }}
              onPointerUp={releaseShoot}
              onPointerLeave={releaseShoot}
              onPointerCancel={releaseShoot}
              style={{ width: 104, height: 104, borderRadius: '50%', border: '3px solid #fff', cursor: 'pointer', fontSize: 17, fontWeight: 800, background: '#3b82f6', color: '#fff', touchAction: 'none', userSelect: 'none' }}
            >
              SHOOT
            </button>
            {/* Power meter: fills while SHOOT is held */}
            {shootMeter >= 0 && (
              <div style={{ width: 104, height: 10, borderRadius: 999, background: 'rgba(15,23,42,0.8)', border: '1px solid #475569', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${Math.round(shootMeter * 100)}%`,
                  borderRadius: 999,
                  background: shootMeter < 0.25 ? '#22c55e' : shootMeter < 0.5 ? '#fbbf24' : '#fb7185',
                  transition: 'width 60ms linear',
                }} />
              </div>
            )}
            <div style={{ color: '#94a3b8', fontSize: 10 }}>tap=wrist · 0.5s=backhand · hold=slap</div>
          </div>
        </>
      )}
    </div>
  );
}
