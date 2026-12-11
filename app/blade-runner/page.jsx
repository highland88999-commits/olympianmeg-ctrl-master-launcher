// app/blade-runner/page.jsx — BLADE RUNNER world (Merlin, Dec 6, 2026).
//
// Three cities in 2049 temperatures — Teal City (Los Angeles), Gold
// City (Tyrell Reach), Orange City (Las Vegas dust) — rain, neon,
// Tyrell pyramids, spinners, searchlights, wet reflective ground.
// A continuous train loop runs around each city perimeter: board at a
// station and ride to view the cities. The spinner is flyable through
// the cities and across them (the long-range ships are the SHIPS
// part's, not this world's).
//
// First-person walk + train ride + spinner flight + the summonable
// ORB SPACESHIP (Merlin, Dec 6 ~10:48 — "Need an orb to call in here
// like from mars 2"): a plain circle ORB orb calls the see-through
// orb in at the walker's feet; fly it with the left stick, look with
// a drag (the look stays where left — lib/look-hold.js), RISE / SINK /
// LAND orbs; landing steps the walker back out onto the street.
// WebGL via @react-three/fiber (the Annwn / Mars 2 stack), scene loads
// client-side only. Plain-English HUD, mobile-first: touch stick on
// the left, drag-to-look on the right, no desktop-only controls.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import OrbButton from '@/components/world/OrbButton';
import BladeRunnerCompass from '@/components/blade-runner/BladeRunnerCompass';
import { BLADE_RUNNER_WORLD_NAME, CITIES, SPAWN, nearestStation } from '@/lib/blade-runner/world';
import { cityAt, cityEntryPoint } from '@/lib/blade-runner/city-entry';
import {
  loadLocalPlayerState,
  loadLocalVehicleStates,
  newestPlayerState,
  newestVehicleStates,
  saveLocalPlayerState,
  saveLocalVehicleStates,
} from '@/lib/blade-runner/player-state';
import { fetchMyPlayerState, saveMyPlayerState } from '@/lib/blade-runner/player-state-client';
import { texturePath } from '@/lib/textures/catalog';
import { isOrbTouch } from '@/lib/blade-runner/look';
import { SPINNER_TOP_SPEED_MPS, spinnerSpawn } from '@/lib/blade-runner/spinner';
import { buildingBeacons } from '@/lib/blade-runner/interiors';
import MemoryVaultPanel from '@/components/blade-runner/MemoryVaultPanel';
import { VAULT_BUILDING_ID, fetchMyVaultCopies, fetchVaultNotifications, fetchVaultOrbs } from '@/lib/blade-runner/memory-vault';
import { ORB_TOP_SPEED_MPS, orbSpawn, summonOrbState } from '@/lib/blade-runner/orb';
// SOUL HEAT (Merlin, Dec 6 ~08:43 — 'top left for soul heat'):
// the soul population control display, mounted top left on this HUD.
import { FiveStars } from '@/components/soul-control/FiveStars';
import { AscendedSouls } from '@/components/soul-control/AscendedSouls';
import { loadSoulControlState, starsFor, furyFor } from '@/lib/soul-control/population';

// R3F scene loads client-side only (WebGL).
// loading MUST be () => null: this component renders INSIDE the <Canvas>,
// so a DOM fallback (a <div>, like the Mars 2 "SYNTHESIZING…" pattern)
// is handed to the R3F reconciler and throws
// "R3F: Div is not part of the THREE namespace" — the whole scene falls
// to the error screen. Mars 2 gets away with its <div> fallback only
// because its scene sits OUTSIDE its Canvas. The page shell's dark
// background covers the brief wait while the chunk loads.
const BladeRunnerScene = dynamic(() => import('./world3d').then((m) => m.BladeRunnerScene), {
  ssr: false,
  loading: () => null,
});

// CHOOSE YOUR CITY picker backgrounds (Merlin, Dec 7 ~05:30 — "pick them
// from the pot"): all four are EXISTING catalog projections, additive
// (black reads as transparent), so they sit on the dark menu with no
// visible rectangle edge. Screen: the neon skyline. Cards: one
// projection per city in its own temperature — waterfall for Teal (the
// blue street / rain), eagle for Gold (brutalist gold), phoenix for
// Orange (orange dust / fire). The card's dark fill stays behind the
// text as a dimming gradient, so the white text stays readable over
// the graphic. No new graphics, no catalog changes. Rejected after
// checking (do not use): proj-pyramids and proj-umbrellas — both are
// 50-graphic contact sheets (numbered panels, "never split").
const PICKER_SCREEN_BG_ID = 'blade-runner-proj-skyline';
const PICKER_CARD_BG_ID = {
  'teal-city': 'blade-runner-proj-waterfall',
  'gold-city': 'blade-runner-proj-eagle',
  'orange-city': 'blade-runner-proj-phoenix',
};

const STICK_RADIUS = 60;
const ACCENT = '#00e5ff';
// The orb's accent: gold, the 2049 palette (gunmetal + gold), so the
// ORB / RISE / SINK / LAND orbs read as the orb's own controls.
const ORB_ACCENT = '#d4af37';

const MODE_LABEL = {
  walk: 'WALKING',
  train: 'RIDING THE TRAIN',
  fly: 'FLYING THE SPINNER',
  orb: 'RIDING THE ORB',
};

export default function BladeRunnerPage() {
  const sceneGuard = useSceneContextGuard({ label: 'BLADE RUNNER' });

  const playerRef = useRef({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, y: 0 });
  const inputRef = useRef({ fwd: 0, strafe: 0, run: false, lookDx: 0, lookDy: 0, up: false, down: false, land: false });
  const rigFrameRef = useRef(0); // rig frame counter, mirrored for the probe hook
  const modeRef = useRef('walk');
  const trainRef = useRef({ cityKey: 'teal-city', t: 0, loopT: {} });
  const spinnerRef = useRef(spinnerSpawn(SPAWN.x + 6, SPAWN.z));
  const orbRef = useRef(orbSpawn(SPAWN.x, SPAWN.z));
  const keysRef = useRef(new Set());
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const stickRef = useRef({ id: null, ox: 0, oy: 0 });
  const lookTouchRef = useRef({ id: null, lastX: 0, lastY: 0 });
  const cameraRef = useRef({ x: 0, y: 0, z: 0 }); // rig writes the live camera pos here (probe hook)
  // Building interiors (Phase 1): { buildingId, entrySpot, entryYaw } —
  // null buildingId on the street. The rig writes it; the probe reads it.
  const interiorRef = useRef({ buildingId: null, entrySpot: null, entryYaw: 0 });
  const interiorFadeRef = useRef(null); // black fade overlay div (rig drives opacity)
  const mountedInteriorsRef = useRef([]); // mounted interior ids, mirrored from the scene (PLAN §17 probe gate)
  const projectionRef = useRef(null); // PLAN §18 probe gate: one shared projection texture (Projectors assigns it on mount)
  const cutoffRef = useRef(null); // render-cutoff probe gate: active/grace/off cities + renderer counts (scene assigns it every frame)
  // ENTRY GATE (brief decision 1): no city picked, no entry — the Canvas
  // mounts only after a pick (or a resume). `start` is the spot the
  // walker begins at; `savedState` is the last spot + parked vehicles.
  const [entered, setEntered] = useState(false);
  const [start, setStart] = useState(null);
  const [savedState, setSavedState] = useState(null);
  // CITY CHANGE (Dec 7, 2026 — roofs round): the picker re-opens OVER
  // the still-mounted Canvas (pickerOpen), so changing cities never
  // unmounts the WebGL canvas, never reloads the page and never flashes
  // white. Before this there was no in-app way back to the picker at
  // all — changing cities forced Leave -> hub -> re-enter, two full
  // document loads, each flashing white before the CSS painted.
  const [pickerOpen, setPickerOpen] = useState(false);

  // WORLD-INFO OVERLAY (Merlin, Dec 7 ~04:13): the info block at the top
  // of the stage (title + tagline + "You are in" + instructions) vanishes
  // 7 seconds after the page loads — a 0.5 s fade, then it unmounts and
  // stays gone for the rest of the session. It shows again on the next
  // page load (every load, every user — no memory). Only the info block
  // goes; the compass, EXIT/TRAIN/FLY/ORB orbs, joystick and back arrow stay.
  const [infoFading, setInfoFading] = useState(false);
  const [infoGone, setInfoGone] = useState(false);
  useEffect(() => {
    const fade = setTimeout(() => setInfoFading(true), 7000);
    const gone = setTimeout(() => setInfoGone(true), 7500);
    return () => { clearTimeout(fade); clearTimeout(gone); };
  }, []);
  const entryCityRef = useRef('teal-city');
  const lastSaveRef = useRef(0);

  const [mode, setMode] = useState('walk');
  const [region, setRegion] = useState('Teal City');
  const [hud, setHud] = useState({ altitude: 0, speed: 0, trainCity: '', headingDeg: 0, x: SPAWN.x, z: SPAWN.z });
  const [nearStation, setNearStation] = useState(null);
  const [touchUI, setTouchUI] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [stick, setStick] = useState({ dx: 0, dy: 0, active: false });

  // FULLSCREEN BY DEFAULT (Merlin, Dec 6 ~18:41 — same pattern as
  // Jupiter 2 / Earth 2 / Earth 3 / Earth 4, dive round Nov 24): the
  // stage mounts fixed inset-0 at z-80, and Escape or the EXIT orb
  // drops it back to the boxed stage. The R3F canvas resizes itself
  // to its parent, so no resize call is needed.
  const [fullscreen, setFullscreen] = useState(true);
  useEffect(() => {
    if (!fullscreen) return undefined;
    const down = (e) => { if (e.key === 'Escape') setFullscreen(false); };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [fullscreen]);

  // COMPASS (Merlin, Dec 6 ~18:41): the strip owns the pose, the
  // page owns the overlay state — the Mars 2 / Earth 2 pattern.
  const [guidanceId, setGuidanceId] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [overlayMinimized, setOverlayMinimized] = useState(false);


  // SOUL HEAT (Merlin, Dec 6 ~08:43): the soul population control
  // display lives top left on this HUD. Collapsed to a small chip
  // by default (gold Ω + lit stars) so it never covers the world
  // title; tap the chip to open the full Five Stars panel.
  // Display only — the murder-drone dispatch trigger is a
  // separate follow-up (see lib/soul-control/dispatch.js).
  const [soulState, setSoulState] = useState(() => {
    try { return loadSoulControlState(); } catch { return null; }
  });
  const [soulOpen, setSoulOpen] = useState(false);
  const [soulView, setSoulView] = useState('stars'); // 'stars' | 'ascended'
  // THE MEMORY VAULT (Merlin, Dec 8, 2026): Ana Stelline's lab. The
  // panel shows while the walker is inside the Vault; the scene's
  // VaultRoom reads vaultOrbs / vaultForming / vaultSlotted.
  const [insideVault, setInsideVault] = useState(false);
  const [vaultOrbs, setVaultOrbs] = useState([]);
  const [vaultCopies, setVaultCopies] = useState([]);
  const [vaultNotifications, setVaultNotifications] = useState([]);
  const [vaultPending, setVaultPending] = useState(false);
  const [vaultForming, setVaultForming] = useState(null);
  const [vaultSlotted, setVaultSlotted] = useState(null);

  // The kill hook (lib/land-of-the-dead/souls.js) writes the same
  // device-local store; re-read it so the chip stays live.
  useEffect(() => {
    const id = setInterval(() => {
      try { setSoulState(loadSoulControlState()); } catch { /* display only */ }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const setModeBoth = useCallback((next) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const boardTrain = useCallback((station) => {
    if (interiorRef.current.buildingId) return; // inside: no train
    const target = station || nearestStation(playerRef.current.x, playerRef.current.z).station;
    if (!target) return;
    trainRef.current.cityKey = target.city;
    const loopT = trainRef.current.loopT || {};
    trainRef.current.t = loopT[target.city] !== undefined ? loopT[target.city] : 0;
    setModeBoth('train');
  }, [setModeBoth]);

  const getOffTrain = useCallback(() => {
    const station = nearestStation(playerRef.current.x, playerRef.current.z).station;
    // Step off at the nearest station ring: put the walker on the
    // street beside the station pad, facing the city.
    if (station) {
      playerRef.current.x = station.x;
      playerRef.current.z = station.z + 12;
      playerRef.current.yaw = Math.PI;
    }
    setModeBoth('walk');
  }, [setModeBoth]);

  const summonSpinner = useCallback(() => {
    if (interiorRef.current.buildingId) return; // inside: no spinner
    const parked = spinnerSpawn(playerRef.current.x, playerRef.current.z);
    parked.yaw = playerRef.current.yaw;
    // ROOFS (Dec 7): the spinner parks at the walker's feet — on a roof
    // that is the roof height, not street level inside the building.
    parked.y = playerRef.current.y ?? 0;
    spinnerRef.current = parked;
    setModeBoth('fly');
  }, []);

  const landSpinner = useCallback(() => {
    inputRef.current.land = true;
  }, []);

  // THE ORB (Merlin, Dec 6 ~10:48): call the see-through orb
  // spaceship in at the walker's feet — it rises on its own to
  // hover, and the pilot takes over there. One orb per user:
  // summoning again moves the same orb to the walker.
  const summonOrb = useCallback(() => {
    if (interiorRef.current.buildingId) return; // inside: no orb
    orbRef.current = summonOrbState(playerRef.current.x, playerRef.current.z, playerRef.current.yaw);
    setModeBoth('orb');
  }, [setModeBoth]);

  const landOrb = useCallback(() => {
    inputRef.current.land = true;
  }, []);

  // The orb rig calls this the moment the auto-landing has touched
  // down slow: the walker is already stepped out beside the orb.
  const onOrbLand = useCallback(() => {
    setModeBoth('walk');
  }, [setModeBoth]);

  const onHud = useCallback((snap) => {
    // Only a known mode string may move the HUD state or the ref: a
    // bad mode is ignored, never stored (the Dec 6 bug stored the
    // OBJECT { current: 'walk' } as the mode, which blanked the mode
    // label and hid the FLY + TRAIN orbs).
    if (typeof snap.mode === 'string' && MODE_LABEL[snap.mode]) {
      setMode(snap.mode);
      modeRef.current = snap.mode;
    }
    setRegion(snap.region);
    setHud({
      altitude: snap.altitude, speed: snap.speed, trainCity: snap.trainCity,
      headingDeg: typeof snap.headingDeg === 'number' ? snap.headingDeg : 0,
      x: typeof snap.x === 'number' ? snap.x : SPAWN.x,
      z: typeof snap.z === 'number' ? snap.z : SPAWN.z,
    });
  }, []);

  const onRegion = useCallback((name) => {
    setRegion(name);
  }, []);

  // Near-station check: the BOARD TRAIN orb only shows at a station.
  // The same tick watches the Vault door: entering Ana Stelline's lab
  // raises insideVault, which mounts the Vault panel + loads its data.
  useEffect(() => {
    const id = setInterval(() => {
      const inVault = interiorRef.current.buildingId === VAULT_BUILDING_ID;
      setInsideVault((prev) => (prev === inVault ? prev : inVault));
      if (modeRef.current !== 'walk') {
        setNearStation(null);
        return;
      }
      const found = nearestStation(playerRef.current.x, playerRef.current.z);
      setNearStation(found.dist <= found.station.boardRadius ? found.station : null);
    }, 500);
    return () => clearInterval(id);
  }, []);

  // THE MEMORY VAULT (Merlin, Dec 8, 2026): token + data load. Silent
  // when signed out or the Vault SQL has not run yet — the panel shows
  // its honest pending state instead, and the next entry retries.
  const getVaultToken = useCallback(async () => {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const refreshVault = useCallback(async () => {
    try {
      const token = await getVaultToken();
      if (!token) return;
      const [o, c, n] = await Promise.all([
        fetchVaultOrbs(token),
        fetchMyVaultCopies(token),
        fetchVaultNotifications(token),
      ]);
      if (o.unavailable || c.unavailable || n.unavailable) { setVaultPending(true); return; }
      setVaultPending(false);
      if (o.ok) setVaultOrbs(o.orbs);
      if (c.ok) setVaultCopies(c.copies);
      if (n.ok) setVaultNotifications(n.notifications);
    } catch { /* silent — the panel keeps its last data */ }
  }, [getVaultToken]);

  // Inside the Vault, load its data; leaving clears the slotted copy
  // (taking it out of the slot stops the memory).
  useEffect(() => {
    if (!insideVault) { setVaultSlotted(null); return undefined; }
    refreshVault();
    return undefined;
  }, [insideVault, refreshVault]);

  useEffect(() => {
    try {
      setTouchUI(navigator.maxTouchPoints > 0);
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch { /* desktop defaults stand */ }
  }, []);

  // RESUME (brief decisions 5+6): load where the player left last.
  // The device-local copy stands on its own; the server copy (when
  // signed in and the tables exist) merges in, newest updatedAt wins.
  // Silent when signed out or the tables have not run yet.
  useEffect(() => {
    let cancelled = false;
    try {
      const localPlayer = loadLocalPlayerState(localStorage);
      const localVehicles = loadLocalVehicleStates(localStorage);
      if (!cancelled && localPlayer) setSavedState({ player: localPlayer, vehicles: localVehicles });
    } catch { /* no local state yet */ }
    (async () => {
      try {
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || null;
        if (!token) return;
        const server = await fetchMyPlayerState(token);
        if (cancelled || !server) return;
        const player = newestPlayerState(loadLocalPlayerState(localStorage), server.player);
        const vehicles = newestVehicleStates(loadLocalVehicleStates(localStorage), server.vehicles);
        if (player) {
          saveLocalPlayerState(localStorage, player);
          saveLocalVehicleStates(localStorage, vehicles);
          if (!cancelled) setSavedState({ player, vehicles });
        }
      } catch { /* server state unavailable — local copy stands */ }
    })();
    return () => { cancelled = true; };
  }, []);

  // ENTER A CITY (brief decision 1): the pick grants entry. The walker
  // starts at the city's entry point; the spinner and the orb start
  // beside them.
  const enterCity = useCallback((cityKey) => {
    const point = cityEntryPoint(cityKey);
    if (!point) return;
    // Changing cities from inside an interior exits it: the rig's
    // preload/unmount logic unmounts the interior on the next frame
    // (far away, grace long passed).
    interiorRef.current = { buildingId: null, entrySpot: null, entryYaw: 0 };
    setPickerOpen(false);
    playerRef.current.x = point.x;
    playerRef.current.z = point.z;
    playerRef.current.yaw = point.yaw;
    playerRef.current.y = 0;
    playerRef.current.vy = 0;
    entryCityRef.current = cityKey;
    spinnerRef.current = spinnerSpawn(point.x + 6, point.z);
    orbRef.current = orbSpawn(point.x, point.z);
    setStart({ x: point.x, z: point.z, yaw: point.yaw });
    setEntered(true);
  }, []);

  // RESUME (brief decision 5): back to the saved spot, in the saved
  // city, with the spinner where it was parked (same city) or beside
  // the walker (parked elsewhere).
  const resumeSaved = useCallback((saved) => {
    if (!saved || !saved.player) return;
    const p = saved.player;
    playerRef.current.x = p.x;
    playerRef.current.z = p.z;
    playerRef.current.yaw = p.yaw;
    playerRef.current.y = 0;
    playerRef.current.vy = 0;
    entryCityRef.current = p.city;
    const parked = (saved.vehicles || []).find((v) => v.vehicleId === 'spinner');
    if (parked && parked.city === p.city) {
      const s = spinnerSpawn(parked.x, parked.z);
      s.yaw = parked.yaw;
      spinnerRef.current = s;
    } else {
      spinnerRef.current = spinnerSpawn(p.x + 6, p.z);
    }
    orbRef.current = orbSpawn(p.x, p.z);
    setStart({ x: p.x, z: p.z, yaw: p.yaw });
    setPickerOpen(false);
    setEntered(true);
  }, []);

  // SAVE (brief decisions 5+6, Mars 2 claims pattern): at most once a
  // minute while open, plus whenever the page hides or unloads
  // (keepalive, so the request outlives the page). Silent when signed
  // out or the tables have not run yet — the device-local copy is the
  // fallback, and the next save cycle retries. Inside an interior the
  // player ref holds LOCAL coords, so the street spot entered from is
  // saved instead — a resume lands on the street and walks back in
  // (PLAN §17: interiors never load at world load).
  useEffect(() => {
    if (!entered) return undefined;
    async function pushPlayerState(keepalive) {
      try {
        const inside = interiorRef.current.buildingId;
        const spot = inside && interiorRef.current.entrySpot
          ? { x: interiorRef.current.entrySpot.x, z: interiorRef.current.entrySpot.z, yaw: interiorRef.current.entrySpot.exitYaw }
          : { x: playerRef.current.x, z: playerRef.current.z, yaw: playerRef.current.yaw };
        const city = cityAt(spot.x, spot.z) || entryCityRef.current;
        const player = { city, x: spot.x, z: spot.z, yaw: spot.yaw, updatedAt: Date.now() };
        const spinner = spinnerRef.current;
        const vehicles = spinner
          ? [{ vehicleId: 'spinner', city: cityAt(spinner.x, spinner.z) || city, x: spinner.x, z: spinner.z, yaw: spinner.yaw || 0, updatedAt: Date.now() }]
          : [];
        saveLocalPlayerState(localStorage, player);
        saveLocalVehicleStates(localStorage, vehicles);
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || null;
        if (!token) return;
        await saveMyPlayerState(token, player, vehicles, keepalive);
      } catch { /* silent — the next save cycle retries */ }
    }
    const id = setInterval(() => {
      const now = Date.now();
      if (now - lastSaveRef.current < 60000) return;
      lastSaveRef.current = now;
      pushPlayerState(false);
    }, 15000);
    function onHide() {
      if (document.visibilityState === 'hidden') {
        lastSaveRef.current = Date.now();
        pushPlayerState(true);
      }
    }
    function onUnload() { pushPlayerState(true); }
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [entered]);

  // Headless probe hook: window.__bladeRunner.player / .mode / .teleport.
  useEffect(() => {
    try {
      window.__bladeRunner = {
        ready: true,
        get mode() { return modeRef.current; },
        get player() { return { ...playerRef.current }; },
        get spinner() { return { ...spinnerRef.current }; },
        get orb() { return { ...orbRef.current }; },
        get train() { return { ...trainRef.current }; },
        get frames() { return rigFrameRef.current; },
        get camera() { return { ...cameraRef.current }; },
        get interior() { return { ...interiorRef.current, mounted: [...mountedInteriorsRef.current] }; },
        get projections() { return { ...projectionRef.current }; },
        get cutoff() { return { ...(cutoffRef.current || {}) }; },
        get beacons() { return buildingBeacons(); },
        get pickerOpen() { return pickerOpen; },
        teleport(x, z, yaw, y) {
          playerRef.current.x = x;
          playerRef.current.z = z;
          if (Number.isFinite(yaw)) playerRef.current.yaw = yaw;
          if (Number.isFinite(y)) { playerRef.current.y = y; playerRef.current.vy = 0; }
        },
        boardTrain(cityKey) {
          const station = nearestStation(playerRef.current.x, playerRef.current.z).station;
          boardTrain(cityKey ? { city: cityKey } : station);
        },
        summonSpinner() { summonSpinner(); },
        landSpinner() { landSpinner(); },
        summonOrb() { summonOrb(); },
        landOrb() { landOrb(); },
      };
    } catch { /* probe hook is best-effort */ }
  }, [boardTrain, summonSpinner, landSpinner, summonOrb, landOrb, pickerOpen]);

  // --- keyboard -------------------------------------------------------------
  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    const strafe = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.fwd = fwd;
    inputRef.current.strafe = strafe;
    inputRef.current.run = k.has('shift');
    inputRef.current.up = k.has(' ');
    inputRef.current.down = k.has('c');
  }, []);

  useEffect(() => {
    const down = (e) => {
      if (pickerOpen) return; // picker open over the world: keys stay with the menu
      const key = String(e.key || '').toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' ', 'c'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        applyKeys();
      }
      if (key === 'f' && modeRef.current === 'walk') summonSpinner();
      else if (key === 'f' && modeRef.current === 'fly') landSpinner();
      if (key === 'o' && modeRef.current === 'walk') summonOrb();
      else if (key === 'o' && modeRef.current === 'orb') landOrb();
      if (key === 't' && modeRef.current === 'walk' && nearStation) boardTrain(nearStation);
      else if (key === 't' && modeRef.current === 'train') getOffTrain();
    };
    const up = (e) => {
      keysRef.current.delete(String(e.key || '').toLowerCase());
      applyKeys();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [applyKeys, summonSpinner, landSpinner, summonOrb, landOrb, boardTrain, getOffTrain, nearStation, pickerOpen]);

  // --- mouse drag to look (desktop) -----------------------------------------
  // Touch drags go through onLookStart/Move/End below (attached to the
  // same wrapper); these pointer handlers are mouse-only by design, so
  // one drag is never counted twice. lookDy rides with lookDx: the rig
  // applies the vertical drag as look pitch (walk / train / fly) and
  // the orb rig as its own pitch — both clamp to the hub's ±84° and
  // both hold where left (lib/look-hold.js).
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse') return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!dragRef.current.active || e.pointerType !== 'mouse') return;
    inputRef.current.lookDx += e.clientX - dragRef.current.lastX;
    inputRef.current.lookDy += e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // --- touch stick (left) + drag-to-look (right) -----------------------------
  const onStickStart = (e) => {
    const t = e.changedTouches[0];
    if (!t || stickRef.current.id !== null) return;
    stickRef.current = { id: t.identifier, ox: t.clientX, oy: t.clientY };
    setStick({ dx: 0, dy: 0, active: true });
  };
  const onStickMove = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      let dx = t.clientX - s.ox;
      let dy = t.clientY - s.oy;
      const len = Math.hypot(dx, dy);
      if (len > STICK_RADIUS) {
        dx = (dx / len) * STICK_RADIUS;
        dy = (dy / len) * STICK_RADIUS;
      }
      inputRef.current.strafe = dx / STICK_RADIUS;
      inputRef.current.fwd = -dy / STICK_RADIUS;
      setStick({ dx, dy, active: true });
    }
  };
  const onStickEnd = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      stickRef.current = { id: null, ox: 0, oy: 0 };
      inputRef.current.strafe = 0;
      inputRef.current.fwd = 0;
      setStick({ dx: 0, dy: 0, active: false });
    }
  };
  const onLookStart = (e) => {
    // A touch starting on an orb (or any button) belongs to that
    // control, never to the look — the orbs sit above the canvas, so
    // their taps still fire and a drag starting on one never turns
    // the view. (In practice the orbs are siblings above the canvas
    // wrapper, so their touches never reach this handler at all; the
    // guard is the explicit rule, pinned by tests/blade-runner-look.)
    if (isOrbTouch(e.target)) return;
    const t = e.changedTouches[0];
    if (!t) return;
    if (lookTouchRef.current.id !== null) return;
    lookTouchRef.current = { id: t.identifier, lastX: t.clientX, lastY: t.clientY };
  };
  const onLookMove = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      inputRef.current.lookDx += t.clientX - l.lastX;
      inputRef.current.lookDy += t.clientY - l.lastY;
      lookTouchRef.current.lastX = t.clientX;
      lookTouchRef.current.lastY = t.clientY;
    }
  };
  const onLookEnd = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      lookTouchRef.current = { id: null, lastX: 0, lastY: 0 };
    }
  };

  const modeLine = mode === 'train' && hud.trainCity
    ? `Riding the ${hud.trainCity} loop — get off at the station`
    : mode === 'fly'
      ? `Flying the spinner — ${hud.altitude} m up, ${hud.speed} km/h (top ${Math.round(SPINNER_TOP_SPEED_MPS * 3.6)} km/h)`
      : mode === 'orb'
        ? `Riding the orb — ${hud.altitude} m up, ${hud.speed} km/h (top ${Math.round(ORB_TOP_SPEED_MPS * 3.6)} km/h)`
        : 'On foot in the rain — walk to a glowing station ring to ride the train';

  return (
    <main className="min-h-dvh text-white" style={{ background: '#0d1420' }}>
      {!fullscreen && (
        <header className="px-4 pb-2 pt-6 text-center">
          <h1 className="text-2xl font-bold tracking-[0.3em] text-slate-100">BLADE RUNNER</h1>
          <p className="mt-1 text-sm text-stone-300">
            {BLADE_RUNNER_WORLD_NAME} — rain, neon, three cities, one wasteland.
          </p>
        </header>
      )}
      {/* The stage: fullscreen it is fixed inset-0 at z-80 (the J2
          pattern); boxed it is a card under the header. Everything
          below — canvas, touch controls, compass, HUD, orbs, debug
          readout — lives inside the stage, so the compass strip is
          the stage's top edge in both states. */}
      <div
        className="stage"
        style={fullscreen
          ? { position: 'fixed', inset: 0, zIndex: 80, margin: 0, height: '100dvh', borderRadius: 0, border: 'none', overflow: 'hidden', touchAction: 'none', background: '#0d1420' }
          : { position: 'relative', height: '72dvh', margin: '0 12px 16px', borderRadius: 16, border: '1px solid rgba(255,255,255,0.15)', overflow: 'hidden', touchAction: 'none', background: '#0d1420' }}
      >
      {/* 3D world — mounted only after the city pick grants entry
          (brief decision 1). Before that, the city picker fills the
          stage; no city picked, no entry. Once entered, the Canvas
          STAYS mounted: re-opening the picker (CITIES orb) lays the
          picker over the live world instead of unmounting it, so a
          city change never rebuilds WebGL and never flashes white. */}
      {entered && start ? (
      <div
        className="absolute inset-0"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchStart={onLookStart}
        onTouchMove={onLookMove}
        onTouchEnd={onLookEnd}
        onTouchCancel={onLookEnd}
      >
        <Canvas
          dpr={[1, 2]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 60, near: 0.1, far: 4000, position: [start.x, 2.4, start.z] }}
          onCreated={sceneGuard.onCreated}
          style={{ width: '100%', height: '100%' }}
        >
          <BladeRunnerScene
            playerRef={playerRef}
            inputRef={inputRef}
            modeRef={modeRef}
            trainRef={trainRef}
            spinnerRef={spinnerRef}
            orbRef={orbRef}
            onOrbLand={onOrbLand}
            onRegion={onRegion}
            onHud={onHud}
            reduced={reduced}
            rigFrameRef={rigFrameRef}
            cameraRef={cameraRef}
            interiorRef={interiorRef}
            interiorFadeRef={interiorFadeRef}
            mountedInteriorsRef={mountedInteriorsRef}
            projectionRef={projectionRef}
            cutoffRef={cutoffRef}
            vaultOrbs={vaultOrbs}
            vaultForming={vaultForming}
            vaultSlottedId={vaultSlotted ? vaultSlotted.orbId : null}
          />
        </Canvas>
      </div>
      ) : null}
      {entered && insideVault && (
        <MemoryVaultPanel
          orbs={vaultOrbs}
          copies={vaultCopies}
          notifications={vaultNotifications}
          pending={vaultPending}
          forming={vaultForming}
          slotted={vaultSlotted}
          getToken={getVaultToken}
          onFormingChange={setVaultForming}
          onSlotChange={setVaultSlotted}
          onRefresh={refreshVault}
        />
      )}
      {(!entered || pickerOpen) && (
        <div
          data-testid="picker-background"
          className="absolute inset-0 z-50 overflow-y-auto"
          style={{
            backgroundColor: '#0d1420',
            // Screen background: the neon-skyline projection, dimmed
            // behind the text by a 55% dark gradient so the white text
            // stays readable. Additive art on black — no rectangle edge.
            backgroundImage: `linear-gradient(rgba(13, 20, 32, 0.55), rgba(13, 20, 32, 0.55)), url(${texturePath(PICKER_SCREEN_BG_ID)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-5 py-8 text-center">
            <h2 className="text-xl font-bold tracking-[0.25em] text-slate-100">CHOOSE YOUR CITY</h2>
            <p className="mt-2 text-sm text-stone-300">Pick a city to enter. No city picked, no entry — the world loads the outside only.</p>
            {entered && pickerOpen ? (
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="mt-5 w-full rounded-full border px-4 py-3 text-sm font-bold"
                style={{ borderColor: '#00e5ff', color: '#00e5ff', background: 'rgba(0,229,255,0.08)' }}
              >
                ← Back to the world
              </button>
            ) : null}
            {savedState && savedState.player ? (
              <button
                type="button"
                onClick={() => resumeSaved(savedState)}
                className="mt-5 w-full rounded-full border px-4 py-3 text-sm font-bold"
                style={{ borderColor: '#d4af37', color: '#ffd27a', background: 'rgba(212,175,55,0.12)' }}
              >
                Continue where you left off — {CITIES.find((c) => c.key === savedState.player.city)?.name || savedState.player.city}
              </button>
            ) : null}
            <div className="mt-5 flex w-full flex-col gap-3">
              {CITIES.map((city) => (
                <button
                  key={city.key}
                  type="button"
                  data-testid={`picker-card-${city.key}`}
                  onClick={() => enterCity(city.key)}
                  className="w-full rounded-2xl border px-4 py-4 text-left"
                  style={{
                    borderColor: city.neon[0],
                    // Card background: the city's projection, dimmed
                    // behind the text by a 72% dark gradient — the
                    // card's existing dark fill, kept as the dimmer,
                    // so the white text stays readable over the art.
                    backgroundImage: `linear-gradient(rgba(13, 20, 32, 0.72), rgba(13, 20, 32, 0.72)), url(${texturePath(PICKER_CARD_BG_ID[city.key])})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <span className="block text-base font-bold" style={{ color: city.neon[0] }}>{city.name}</span>
                  <span className="block text-xs text-stone-300">{city.fullName}</span>
                  <span className="mt-1 block text-sm text-stone-200">{city.blurb}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Portal fade (interiors, Phase 1): black overlay the rig jumps
          to opaque on entry/exit, then decays to clear over 0.3 s.
          pointer-events-none — it never blocks input. */}
      <div
        ref={interiorFadeRef}
        className="pointer-events-none absolute inset-0 z-40 bg-black"
        style={{ opacity: 0 }}
      />

      {/* Compass strip (Merlin, Dec 6 ~18:41): the header of the
          stage — heading, ticks, city markers (Teal / Gold /
          Orange). The other top controls drop below it by
          BR_COMPASS_TOP_OFFSET_PX (54 px), so nothing overlaps. */}
      <BladeRunnerCompass
        headingDeg={hud.headingDeg}
        position={{ x: hud.x, z: hud.z }}
        guidanceId={guidanceId}
        selectedMarker={selectedMarker}
        overlayMinimized={overlayMinimized}
        onSelectMarker={(m) => { setSelectedMarker(m); setOverlayMinimized(false); }}
        onCloseOverlay={() => setSelectedMarker(null)}
        onMinimizeOverlay={() => setOverlayMinimized(true)}
        onExpandOverlay={() => setOverlayMinimized(false)}
        onGuide={(m) => setGuidanceId(m.id)}
        onClearGuide={() => setGuidanceId(null)}
      />

      {/* touch controls: left stick moves; drag anywhere on the world
          to look (the look handlers live on the canvas wrapper above
          — the whole stage is the look area, and a touch starting on
          an orb belongs to that orb). */}
      {touchUI && (
        <div
          className="absolute bottom-0 left-0 z-10 h-[45%] w-[45%]"
          style={{ touchAction: 'none' }}
          onTouchStart={onStickStart}
          onTouchMove={onStickMove}
          onTouchEnd={onStickEnd}
          onTouchCancel={onStickEnd}
        >
          <div
            className="absolute bottom-24 left-8 h-28 w-28 rounded-full border-2 border-white/25 bg-white/5"
            style={{ touchAction: 'none' }}
          >
            <div
              className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/35"
              style={{
                transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))`,
              }}
            />
          </div>
        </div>
      )}

      {/* HUD — plain English, nothing overlaps anything else. The info
          block fades out 7 s after page load (see the timer above) and
          unmounts 0.5 s later; the header above the stage is page chrome,
          not the overlay, and stays. */}
      {!infoGone && (
      <div data-testid="world-info" className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-4 pt-[118px] text-center" style={{ opacity: infoFading ? 0 : 1, transition: 'opacity 0.5s ease' }}>
        <h1 className="text-2xl font-bold tracking-[0.3em] text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          BLADE RUNNER
        </h1>
        <p className="mt-1 text-sm text-stone-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          {BLADE_RUNNER_WORLD_NAME} — rain, neon, three cities, one wasteland.
        </p>
        <p className="mt-1 text-sm font-semibold text-cyan-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          You are in: {region} · {MODE_LABEL[mode]}
        </p>
        <p className="mt-3 rounded-full px-4 py-2 text-xs text-stone-200" style={{ background: 'rgba(13, 20, 32, 0.75)' }}>
          {touchUI
            ? `${modeLine} · Left stick to move · drag to look`
            : `${modeLine} · WASD or arrows to move · drag to look · Shift to run · F to fly the spinner · O to call the orb · T to board the train`}
        </p>
      </div>
      )}

      <div className="absolute left-4 top-[70px] z-30">
        <OrbButton href="/" ariaLabel="Leave Blade Runner" accent="#ffffff">
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
        </OrbButton>
      </div>

      {/* SOUL HEAT — top left (Merlin, Dec 6 ~08:43). The chip row sits
          in the top strip BESIDE the Leave orb (which ends at x=72) and
          ABOVE the world title (which starts at y=64): chip 48 px at
          top-4 ends exactly at y=64, so it never covers the title. The
          open panel drops BELOW the title block (top-256) so the title
          stays visible while the panel is open. */}
      {soulState && (
        <>
          <div className="absolute left-[80px] top-[70px] z-30 flex items-center gap-2">
            <OrbButton
              ariaLabel={soulOpen ? 'Hide soul heat' : 'Show soul heat'}
              accent={furyFor(soulState).active ? '#ff2a1e' : '#d4af37'}
              size={48}
              onClick={() => { setSoulOpen((v) => !v); setSoulView('stars'); }}
            >
              <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1 }}>Ω</span>
            </OrbButton>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] tracking-wider"
              style={{ background: 'rgba(4, 4, 10, 0.85)', color: '#e8d98a' }}
            >
              {'★'.repeat(starsFor(soulState).filledStars)}{'☆'.repeat(5 - starsFor(soulState).filledStars)}
            </span>
          </div>
          {soulOpen && (
            <div
              className="pointer-events-auto absolute left-4 top-[310px] z-30 overflow-y-auto rounded-xl border shadow-2xl"
              style={{ width: 'min(420px, calc(100vw - 2rem))', maxHeight: 'calc(100dvh - 422px)', borderColor: 'rgba(212, 175, 55, 0.4)' }}
            >
              {soulView === 'ascended' ? (
                <div>
                  <AscendedSouls ascended={soulState.ascended || []} />
                  <div className="flex justify-center gap-3 bg-black px-4 py-3">
                    <button type="button" onClick={() => setSoulView('stars')} className="flex h-14 w-14 items-center justify-center rounded-full border border-[#d4af37] bg-[#0a0a12] text-[11px] text-[#f5e6a8]">Stars</button>
                    <OrbButton fn="close" size={56} accent="#d4af37" onClick={() => setSoulOpen(false)} ariaLabel="Dismiss">
                      <span style={{ fontSize: 11 }}>Dismiss</span>
                    </OrbButton>
                  </div>
                </div>
              ) : (
                <FiveStars
                  state={soulState}
                  onViewAscended={() => setSoulView('ascended')}
                  onDismiss={() => setSoulOpen(false)}
                />
              )}
            </div>
          )}
        </>
      )}

      {/* Fullscreen orb — top-right OF the game screen (the
          standing law). In fullscreen it is the EXIT orb; boxed it
          is the FULL orb. */}
      {fullscreen ? (
        <OrbButton ariaLabel="Exit fullscreen" accent={ACCENT} onClick={() => setFullscreen(false)} style={{ position: 'absolute', right: 16, top: 70, zIndex: 30 }}>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>✕</span>
          <span style={{ fontSize: 9 }}>EXIT</span>
        </OrbButton>
      ) : (
        <OrbButton ariaLabel="Enter fullscreen" accent={ACCENT} onClick={() => setFullscreen(true)} style={{ position: 'absolute', right: 16, top: 70, zIndex: 30 }}>
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⛶</span>
          <span style={{ fontSize: 9 }}>FULL</span>
        </OrbButton>
      )}

      {/* Mode orbs — bottom right, one circle per action (the orb law).
          They sit above the canvas, so a touch starting on one belongs
          to that orb: its tap fires and the look never sees the drag. */}
      <div className="absolute bottom-24 right-4 z-30 flex flex-col items-center gap-3">
        {mode === 'walk' && nearStation && (
          <OrbButton ariaLabel={`Board the train at ${nearStation.cityName}`} accent={ACCENT} onClick={() => boardTrain(nearStation)}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🚆</span>
            <span style={{ fontSize: 9 }}>TRAIN</span>
          </OrbButton>
        )}
        {mode === 'walk' && (
          <>
            <OrbButton ariaLabel="Change city" accent={ACCENT} onClick={() => setPickerOpen(true)}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⌂</span>
              <span style={{ fontSize: 9 }}>CITIES</span>
            </OrbButton>
            <OrbButton ariaLabel="Fly the spinner" accent={ACCENT} onClick={summonSpinner}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
              <span style={{ fontSize: 9 }}>FLY</span>
            </OrbButton>
            <OrbButton fn="orbit" ariaLabel="Call in the orb" accent={ORB_ACCENT} onClick={summonOrb}>
              <span style={{ fontSize: 9 }}>ORB</span>
            </OrbButton>
          </>
        )}
        {mode === 'train' && (
          <OrbButton ariaLabel="Get off the train" accent={ACCENT} onClick={getOffTrain}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▼</span>
            <span style={{ fontSize: 9 }}>GET OFF</span>
          </OrbButton>
        )}
        {mode === 'fly' && (
          <>
            <OrbButton
              ariaLabel="Climb higher"
              accent={ACCENT}
              onPointerDown={() => { inputRef.current.up = true; }}
              onPointerUp={() => { inputRef.current.up = false; }}
              onPointerLeave={() => { inputRef.current.up = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
              <span style={{ fontSize: 9 }}>RISE</span>
            </OrbButton>
            <OrbButton
              ariaLabel="Sink lower"
              accent={ACCENT}
              onPointerDown={() => { inputRef.current.down = true; }}
              onPointerUp={() => { inputRef.current.down = false; }}
              onPointerLeave={() => { inputRef.current.down = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▼</span>
              <span style={{ fontSize: 9 }}>SINK</span>
            </OrbButton>
            <OrbButton ariaLabel="Land the spinner" accent={ACCENT} onClick={landSpinner}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⬇</span>
              <span style={{ fontSize: 9 }}>LAND</span>
            </OrbButton>
          </>
        )}
        {mode === 'orb' && (
          <>
            <OrbButton
              ariaLabel="Climb higher in the orb"
              accent={ORB_ACCENT}
              onPointerDown={() => { inputRef.current.up = true; }}
              onPointerUp={() => { inputRef.current.up = false; }}
              onPointerLeave={() => { inputRef.current.up = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
              <span style={{ fontSize: 9 }}>RISE</span>
            </OrbButton>
            <OrbButton
              ariaLabel="Sink lower in the orb"
              accent={ORB_ACCENT}
              onPointerDown={() => { inputRef.current.down = true; }}
              onPointerUp={() => { inputRef.current.down = false; }}
              onPointerLeave={() => { inputRef.current.down = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▼</span>
              <span style={{ fontSize: 9 }}>SINK</span>
            </OrbButton>
            <OrbButton ariaLabel="Land the orb" accent={ORB_ACCENT} onClick={landOrb}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⬇</span>
              <span style={{ fontSize: 9 }}>LAND</span>
            </OrbButton>
          </>
        )}
      </div>
      </div>
    </main>
  );
}
