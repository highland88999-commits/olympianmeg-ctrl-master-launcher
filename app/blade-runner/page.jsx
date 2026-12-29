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
// client-side only. Plain-English HUD, mobile-first: the shared
// ControlsCore stick on the left (Skyscraper template, Dec 21 2026),
// drag-to-look on the right, no desktop-only controls. The flying
// car controls (FLY on foot; RISE / SINK / LAND in the air) are
// plain circle orbs ON the page, always visible (Merlin Dec 27
// 2026: "I want my flying car controls back" — they had been
// buried inside the core's REALM panel, which starts closed, so
// on his phone they were gone). TRAIN / CITIES / ORB / GET OFF
// stay inside the REALM panel; the ATTACK roster, backpack, soul
// chip and compass keep their exact-HUD places.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AROrb from '@/components/ar/AROrb';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import OrbButton from '@/components/world/OrbButton';
import ControlsCore from '@/components/world/ControlsCore';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm'; // drones follow the character in world (Dec 23 2026)
import BladeRunnerCompass from '@/components/blade-runner/BladeRunnerCompass';
import { BLADE_RUNNER_WORLD_NAME, CITIES, SPAWN, STATIONS, cityByKey, makeCityBuildings, nearestStation } from '@/lib/blade-runner/world';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import ZombiesHud from '@/components/blade-runner/ZombiesHud';
import {
  HORNS,
  ZOMBIE_TYPES,
  addBuildingToSession,
  cityForUmbrellaInterior,
  collectDrop,
  createSession,
  damagePlayer,
  damageZombie,
  decodeTriggerVehicle,
  encodeTriggerVehicle,
  escapeBuilding,
  hornCountsFromBackpackItems,
  makeTrigger,
  mergeTrigger,
  playerHitDamage,
  playerStats,
  recordPlayerDeaths,
  stepSession,
  triggerFromPresenceRows,
  umbrellaSites,
} from '@/lib/blade-runner/zombies';
import {
  RUNTIME_NUMBERS,
  attacksDue,
  bladeRunnerPersistenceAdapter,
  dropAtPlayer,
  forwardForYaw,
  hasEscapedUmbrella,
  hudSnapshot,
  moveZombies,
  pickFireTarget,
  umbrellaButtonCityAt,
} from '@/lib/blade-runner/zombies-runtime';
import { addItem } from '@/lib/backpack/backpack';
import { vitalsNow, vitalsRespawn, vitalsSpendStamina } from '@/lib/vitals/bridge';
import { getBackpackRecord, initBackpack, updateBackpack } from '@/lib/backpack/store';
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
import { CUTSCENE_MS, cutscenePhase } from '@/lib/blade-runner/zombies-leaderboard';
import { texturePath } from '@/lib/textures/catalog';
import { isOrbTouch } from '@/lib/blade-runner/look';
import { SPINNER_TOP_SPEED_MPS, spinnerSpawn } from '@/lib/blade-runner/spinner';
// AIR TAXI (Merlin, Dec 28 2026): tap the spinner to board, then
// PASSENGER (autopilot ride, simulated route) or DRIVER (fly her
// yourself). Pure logic: lib/blade-runner/air-taxi.js.
import {
  AIR_TAXI_CHOICE_ORBS,
  canBoardAirTaxi,
  createTaxiRide,
  taxiDestination,
  taxiExitHere,
} from '@/lib/blade-runner/air-taxi';
import { buildingBeacons, interiorLayout } from '@/lib/blade-runner/interiors';
import { floorLabel, floorOptions, liftNearPlayer } from '@/lib/blade-runner/elevator';
import MemoryVaultPanel from '@/components/blade-runner/MemoryVaultPanel';
import { VAULT_BUILDING_ID, fetchMyVaultCopies, fetchVaultNotifications, fetchVaultOrbs } from '@/lib/blade-runner/memory-vault';
import { ORB_TOP_SPEED_MPS, orbSpawn, summonOrbState } from '@/lib/blade-runner/orb';
// SOUL HEAT (Merlin, Dec 6 ~08:43 — 'top left for soul heat'):
// the soul population control display, mounted top left on this HUD.
import { FiveStars } from '@/components/soul-control/FiveStars';
import { AscendedSouls } from '@/components/soul-control/AscendedSouls';
import { loadSoulControlState, saveSoulControlState, starsFor, furyFor } from '@/lib/soul-control/population';
// ZOMBIE SOUL WIRING (Merlin, Dec 15, 2026 — "yes and yes"): every
// zombie killed here arrives in the Land of the Dead and counts
// toward soul heat (recordSoulArrival feeds the five stars /
// Omega Fury); the player going down arrives as a 'user' soul.
// Fury tripped or continued by a Blade Runner kill dispatches
// the murder drones and travels to the Lake of Fire (/hell).
import { recordSoulArrival } from '@/lib/land-of-the-dead/souls';
import { dispatchMurderDrones } from '@/lib/soul-control/dispatch';
import BackpackHud from '@/components/backpack/BackpackHud';
// ATTACK ORB + ENYO COMBAT (Merlin, Dec 15, 2026 19:23): the bottom-
// right ATTACK orb wears the equipped weapon's class face and kicks
// in Enyo's COD combat buttons (AIM/FIRE/JUMP/RELOAD/SWAP). Weapon
// profile from the one bridge (backpackWeaponProfile via combat.js),
// stance machine is Enyo's lib/enyo/aim.js as-is, effects are the
// Alien/Predator combat records. Vehicle ram damage (19:24) rides
// the same kill wiring: soul heat + Land of the Dead.
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { useHorseMount, HorseOrbs } from '@/components/horse/HorseMount';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';
import {
  combatConeRad,
  combatProfile,
  combatShotEndpoint,
  combatShotOrigin,
  saberGuardBlocks,
  vehicleRamHits,
} from '@/lib/blade-runner/combat';
import { pushCombatEffect } from '@/lib/alien-predator/shared';
import { equippedWeaponEntry } from '@/lib/backpack/backpack';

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

const ACCENT = '#00e5ff';
// The orb's accent: gold, the 2049 palette (gunmetal + gold), so the
// ORB / RISE / SINK / LAND orbs read as the orb's own controls.
const ORB_ACCENT = '#d4af37';

const ZOMBIES_PLAYER_ID = 'local';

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
  const enteredRef = useRef(false);
  useEffect(() => { enteredRef.current = entered; }, [entered]);
  // ZOMBIES mode state: the session lives in a ref (10 Hz logic tick,
  // the scene renders from it); React state holds only the HUD snapshot.
  const zombiesRef = useRef({
    session: null, trigger: null, positions: {}, renderZombies: [], renderDrops: [],
    // stamina is a read-only MIRROR of the universal pool for the
    // scene's sprint gate (world3d.js) — never a local pool.
    tracer: null, speedMultiplier: 1, stamina: 100, notice: '', noticeUntil: 0,
    peers: 0, peerIds: [], presence: 'solo', fireAt: 0,
    ignoredTriggerIds: new Set(), obstacles: [], flashById: {}, lastTickMs: 0,
  });
  // Top-floor desk button in reach (city key) + which interior we are
  // in, for the PRESS orb and the Umbrella objective pill.
  const [buttonCity, setButtonCity] = useState(null);
  const buttonCityRef = useRef(null);
  const [insideBuildingId, setInsideBuildingId] = useState(null);
  // Elevator floor choice (Merlin Dec 28): FLOOR orb at any lift car
  // or door, in every interior; picker lists that lift's stops.
  const [liftHud, setLiftHud] = useState(null); // {liftId, stops, inCar, carY}
  const liftHudJsonRef = useRef('');
  const liftLayoutRef = useRef({ id: null, layout: null });
  const [floorPickerOpen, setFloorPickerOpen] = useState(false);
  const presenceRef = useRef(null);
  const [zombiesHud, setZombiesHud] = useState(null);
  const [cutsceneAt, setCutsceneAt] = useState(null);
  const [cutsceneTick, setCutsceneTick] = useState(0);
  const [leaderboard, setLeaderboard] = useState(null);
  const leaderboardSentRef = useRef('');
  const zombiesHudJsonRef = useRef('');
  // COMBAT MODE (Dec 15, 2026): the UNIVERSAL attack-orb system
  // (components/combat/useCombatMode.js + AttackOrbCombat.jsx) —
  // ATTACK toggles Enyo's COD buttons, hooked to the equipped
  // weapon type. This page owns only targeting/damage (onFire
  // below) and the vehicle ram; stance/magazine/swap live in the
  // hook. combatRef.player.backpackWeapon feeds the saber
  // viewmodel — set only while combat is on.
  const [insideInterior, setInsideInterior] = useState(false);
  const applyZombieDamageRef = useRef(null);
  const combat = useCombatMode({
    realm: 'blade-runner',
    canFire: () => modeRef.current === 'walk' && !interiorRef.current.buildingId,
    onJump: () => { inputRef.current.jumpQueued = true; },
    onFire: (profile, aiming) => {
      const c = combatRef.current;
      const player = playerRef.current;
      const z = zombiesRef.current;
      const origin = combatShotOrigin(player, profile.weaponClass);
      const hit = z.session && z.session.phase !== 'ended'
        ? pickFireTarget(z.session.zombies, z.positions, player, {
          rangeM: profile.range,
          coneRad: combatConeRad(profile, aiming),
        })
        : null;
      if (!hit) {
        // Honest miss: the shot flies past, nothing pretends.
        pushCombatEffect(c, {
          weaponClass: profile.weaponClass || 'firearm',
          from: origin,
          to: combatShotEndpoint(player, profile.hand === 'melee' ? 2.4 : Math.min(profile.range, 24), profile.weaponClass),
          hit: false,
          colour: profile.bladeColour,
          bladeLength: profile.bladeLengthM,
        });
        return { hit: false };
      }
      const me = z.session.players[ZOMBIES_PLAYER_ID];
      const damage = playerHitDamage(me.hornCounts, profile.damage);
      pushCombatEffect(c, {
        weaponClass: profile.weaponClass || 'firearm',
        from: origin,
        to: { x: hit.x, y: ((player.y) || 0) + 1.35, z: hit.z },
        hit: true,
        damage,
        targetId: hit.zombie.id,
        colour: profile.bladeColour,
        bladeLength: profile.bladeLengthM,
      });
      if (applyZombieDamageRef.current) applyZombieDamageRef.current(hit.zombie, damage, Date.now());
      return { hit: true };
    },
  });
  const combatRef = combat.combatRef;
  const combatOn = combat.combatOn;
  const equippedProfile = combat.profile;

  // WORLD PERSISTENCE (shared player-state record): base is the Teal
  // station spawn; return-to-base only on foot on the street, never
  // inside an interior and never before the city pick grants entry.
  // The older br_player_state resume below still owns the picker.
  useWorldPersistence(bladeRunnerPersistenceAdapter({
    playerRef,
    modeRef,
    interiorRef,
    enteredRef,
    base: { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0 },
  }));

  const entryCityRef = useRef('teal-city');
  const lastSaveRef = useRef(0);

  const [mode, setMode] = useState('walk');
  // AIR TAXI seat state: 'none' | 'choice' (boarded, PASSENGER /
  // DRIVER orbs up) | 'passenger' (autopilot ride) | 'driver'
  // (existing flight). The live ride object rides in taxiRef for
  // the rig; React state only drives the orbs + HUD wording.
  const [taxiPhase, setTaxiPhase] = useState('none');
  const [taxiMinimized, setTaxiMinimized] = useState(false);
  const [taxiDestName, setTaxiDestName] = useState('');
  const taxiRef = useRef({ ride: null });
  const horse = useHorseMount();
  const dropQueueRef = useRef([]);
  const [region, setRegion] = useState('Teal City');
  const [hud, setHud] = useState({ altitude: 0, speed: 0, trainCity: '', headingDeg: 0, x: SPAWN.x, z: SPAWN.z });
  const [nearStation, setNearStation] = useState(null);
  const [touchUI, setTouchUI] = useState(false);
  const [reduced, setReduced] = useState(false);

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
  // title; tap the chip to open the full Five Stars panel. Since
  // Dec 15, 2026 the zombie kills feed it and a Blade Runner kill
  // that trips/continues Omega Fury dispatches the murder drones
  // (checkOmegaFury below). Fury latched in another realm does NOT
  // dispatch on entry here — only a kill in this world fires it,
  // so arriving in Blade Runner never ambushes the player.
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
  // Panel stand-down (Dec 15, 2026): while the soul panel, the
  // backpack panel or the Vault panel owns the screen, the stick /
  // mode orbs / FIRE orb stand down instead of painting under it.
  const [packOpen, setPackOpen] = useState(false);
  const [vaultPanelOpen, setVaultPanelOpen] = useState(false);
  // One dispatch per fury latch: the trippedAt of the latch already
  // dispatched from this page (re-entry guard for hold-to-fire).
  const furyDispatchRef = useRef(null);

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

  // AIR TAXI BOARDING (Merlin, Dec 28 2026): boarding her — by
  // tapping the craft or by the FLY orb calling her to your feet —
  // no longer takes off at once. Exactly two plain circle orbs
  // appear, PASSENGER and DRIVER, and the chosen seat flies.
  const boardTaxi = useCallback(() => {
    if (!canBoardAirTaxi({
      mode: modeRef.current,
      insideBuilding: !!interiorRef.current.buildingId,
      player: playerRef.current,
      spinner: spinnerRef.current,
    })) return false;
    taxiRef.current.ride = null;
    setTaxiMinimized(false);
    setTaxiPhase('choice');
    return true;
  }, []);

  const summonSpinner = useCallback(() => {
    if (interiorRef.current.buildingId) return; // inside: no spinner
    if (modeRef.current !== 'walk') return;
    const parked = spinnerSpawn(playerRef.current.x, playerRef.current.z);
    parked.yaw = playerRef.current.yaw;
    // ROOFS (Dec 7): the spinner parks at the walker's feet — on a roof
    // that is the roof height, not street level inside the building.
    parked.y = playerRef.current.y ?? 0;
    spinnerRef.current = parked;
    boardTaxi(); // at your feet = in range: the seat choice appears
  }, [boardTaxi]);

  const chooseTaxiSeat = useCallback((seat) => {
    if (modeRef.current !== 'walk') return;
    if (seat === 'passenger') {
      const dest = taxiDestination(STATIONS, spinnerRef.current);
      const ride = createTaxiRide(spinnerRef.current, dest);
      if (!ride) return;
      taxiRef.current.ride = ride;
      setTaxiDestName(ride.destName);
      setTaxiPhase('passenger');
    } else {
      taxiRef.current.ride = null;
      setTaxiPhase('driver');
    }
    setTaxiMinimized(false);
    setModeBoth('fly');
  }, [setModeBoth]);

  // Step back out of the choice (still on foot beside her).
  const exitTaxiChoice = useCallback(() => {
    taxiRef.current.ride = null;
    setTaxiMinimized(false);
    setTaxiPhase('none');
  }, []);

  // Passenger EXIT orb: land here and get out, wherever she is.
  const exitTaxiRide = useCallback(() => {
    if (taxiRef.current.ride) {
      taxiRef.current.ride = taxiExitHere(taxiRef.current.ride, spinnerRef.current);
    }
  }, []);

  const landSpinner = useCallback(() => {
    inputRef.current.land = true;
  }, []);

  // Landed (either seat): the rig hands the walker back out and
  // mode returns to 'walk' — clear the seat state with it. The
  // 'choice' phase is already on foot, so it is left alone.
  useEffect(() => {
    if (mode === 'walk' && (taxiPhase === 'passenger' || taxiPhase === 'driver')) {
      taxiRef.current.ride = null;
      setTaxiPhase('none');
    }
  }, [mode, taxiPhase]);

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

  // --- ZOMBIES mode controller ---------------------------------------------
  // Entering Umbrella triggers nothing. Top floor, big red button on
  // the desk: THAT building's zombies trigger, held until the presser
  // escapes the building. Another city's button adds that building.
  // The trigger rides presence (sector blade-runner:zombies, vehicle
  // string: building mask + sender's deaths), so everyone active at
  // the click joins; the roster frozen then must each die 5 times
  // for the mode to end, pending another press. No presence table =
  // honestly solo (roster is just you). Horns collect into the pack.
  const syncZombiesHud = useCallback(() => {
    const z = zombiesRef.current;
    const snap = hudSnapshot(z.session, ZOMBIES_PLAYER_ID, Date.now(), {
      peers: z.peers,
      presence: z.presence === 'live' ? 'live' : 'solo',
      notice: Date.now() < z.noticeUntil ? z.notice : '',
    });
    const json = JSON.stringify(snap);
    if (json !== zombiesHudJsonRef.current) {
      zombiesHudJsonRef.current = json;
      setZombiesHud(snap);
    }
  }, []);

  useEffect(() => {
    if (!cutsceneAt) return undefined;
    const id = setInterval(() => {
      if (Date.now() - cutsceneAt >= CUTSCENE_MS) { setCutsceneAt(null); clearInterval(id); }
      else setCutsceneTick(Date.now());
    }, 90);
    return () => clearInterval(id);
  }, [cutsceneAt]);
  // Global leaderboard: submit once when mode finishes, then read board.
  useEffect(() => {
    if (!zombiesHud || zombiesHud.phase !== 'ended') return;
    const key = `${zombiesHud.points}-${zombiesHud.kills}-${zombiesHud.round}`;
    if (leaderboardSentRef.current === key) return;
    leaderboardSentRef.current = key;
    (async () => {
      try {
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await fetch('/api/blade-runner/zombies-leaderboard', {
            method: 'POST', cache: 'no-store',
            headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ points: zombiesHud.points, kills: zombiesHud.kills, wave: zombiesHud.round,
              deaths: zombiesHud.deaths, diamonds: zombiesHud.diamonds || 0,
              name: session.user.user_metadata?.display_name || 'Runner' }),
          });
        }
        const res = await fetch('/api/blade-runner/zombies-leaderboard', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        setLeaderboard(Array.isArray(data.leaderboard) ? data.leaderboard : []);
      } catch { setLeaderboard([]); }
    })();
  }, [zombiesHud]);
  const startZombiesSession = useCallback(({
    trigger = null, cityKey = null, announce = '', escapeCity = null, rosterIds = null,
  } = {}) => {
    const z = zombiesRef.current;
    try { initBackpack(); } catch { /* pack loads on first collect */ }
    const hornCounts = hornCountsFromBackpackItems(getBackpackRecord().items);
    const roster = [...new Set([ZOMBIES_PLAYER_ID, ...(rosterIds || z.peerIds || [])])];
    const session = createSession({
      trigger,
      cityKey: cityKey || (trigger && trigger.city) || 'teal-city',
      escapeCity,
      playerIds: roster,
      localPlayerId: ZOMBIES_PLAYER_ID,
      hornsByPlayer: { [ZOMBIES_PLAYER_ID]: hornCounts },
      // Presence honesty: a late joiner starts on the trigger's
      // clock, not their own arrival time.
      startedAtMs: trigger && Number.isFinite(trigger.atMs) ? trigger.atMs : Date.now(),
    });
    if (!session) return false;
    if (vitalsNow().hp <= 0) vitalsRespawn(); // restarting downed respawns the universal pool
    z.session = session;
    z.trigger = trigger;
    z.positions = {};
    z.flashById = {};
    // PER BUILDING (Merlin, Dec 22, 2026): each triggered building
    // pours its own full wave; obstacles cover all three cities so
    // an added building's horde slides around its own streets.
    z.obstacles = umbrellaSites().flatMap((s) => {
      const c = cityByKey(s.city);
      const suppressed = new Set(s.suppressedBuildingIds || []);
      return [
        ...(c ? makeCityBuildings(c).filter((b) => !suppressed.has(b.id)) : []),
        { x: s.x, z: s.z, w: s.w, d: s.d },
      ];
    });
    const stats = playerStats(hornCounts);
    z.speedMultiplier = stats.speedMultiplier;
    z.stamina = vitalsNow().stamina; // mirror of the universal pool
    z.notice = announce || (escapeCity
      ? 'BUTTON PRESSED — now ESCAPE THE BUILDING'
      : `ZOMBIES — Umbrella is pouring them out (${session.waveTotalPerBuilding} per building)`);
    z.noticeUntil = Date.now() + 6000;
    syncZombiesHud();
    return true;
  }, [syncZombiesHud]);

  const endZombiesSession = useCallback(() => {
    const z = zombiesRef.current;
    if (z.trigger) z.ignoredTriggerIds.add(z.trigger.id);
    z.session = null;
    z.trigger = null;
    z.positions = {};
    z.renderZombies = [];
    z.renderDrops = [];
    z.tracer = null;
    zombiesHudJsonRef.current = '';
    setZombiesHud(null);
  }, []);

  // OMEGA FURY (Dec 15, 2026): after a Blade Runner zombie kill,
  // if fury is latched and this latch has not dispatched yet, the
  // murder drones kill the user and send them to the Lake of Fire
  // (canon — it interrupts the session). Guarded by trippedAt so
  // hold-to-fire can never dispatch twice for one latch. The
  // cleared state is saved before travelling, so fury does not
  // re-trip on the next realm's first kill.
  const checkOmegaFury = useCallback((now) => {
    try {
      const state = loadSoulControlState();
      const fury = furyFor(state, now);
      if (!fury.active) return;
      const latch = String(fury.trippedAt || 'active');
      if (furyDispatchRef.current === latch) return;
      furyDispatchRef.current = latch;
      const z = zombiesRef.current;
      z.notice = 'OMEGA FURY — the murder drones are coming';
      z.noticeUntil = now + 6000;
      dispatchMurderDrones(state, {
        origin: 'blade-runner',
        trippedAt: fury.trippedAt,
        killCount: fury.windowCount,
      }).then(({ state: cleared, outcome }) => {
        try { saveSoulControlState(cleared); } catch { /* travel anyway */ }
        setSoulState(cleared);
        window.location.assign((outcome && outcome.travelTo) || '/hell');
      }).catch(() => {
        window.location.assign('/hell');
      });
    } catch { /* fury check never breaks a kill */ }
  }, []);

  // One kill path for every weapon: fire, combat fire and vehicle
  // ram all land here, so points/drops/soul heat/Omega Fury can
  // never drift between them.
  const applyZombieDamage = useCallback((zombie, damage, now, verb = '') => {
    const z = zombiesRef.current;
    if (!z.session || z.session.phase === 'ended') return null;
    z.flashById[zombie.id] = now;
    const result = damageZombie(z.session, zombie.id, damage, {
      playerId: ZOMBIES_PLAYER_ID,
      nowMs: now,
    });
    z.session = result.session;
    if (result.killed) {
      const zpos = z.positions[zombie.id] || zombie;
      dropQueueRef.current.push({ x: zpos.x, y: 0, z: zpos.z, creatureId: `zombie-${zombie.type || 'walker'}` });
      delete z.positions[zombie.id];
      z.notice = `${verb}+${result.pointsAwarded} pts${result.drop ? ` — ${HORNS[result.drop.horn].name} dropped` : ''}`;
      z.noticeUntil = now + 3500;
      try {
        recordSoulArrival({
          kind: 'monster',
          name: (ZOMBIE_TYPES[zombie.type] || {}).name || 'Zombie',
          origin: 'blade-runner',
          diedAt: now,
        });
      } catch { /* a soul record never breaks a kill */ }
      checkOmegaFury(now);
    } else if (verb) {
      z.notice = `${verb}-${damage} hp`;
      z.noticeUntil = now + 1800;
    }
    syncZombiesHud();
    return result;
  }, [syncZombiesHud, checkOmegaFury]);

  // VEHICLE RAM (Merlin, Dec 15 19:24): the rig calls this per
  // frame while flying the spinner / riding the orb; speed-scaled
  // damage, per-creature cooldown, hit burst + marker, kills feed
  // the same soul wiring. Throttled here so the session work runs
  // at most every 60 ms however fast the rig frames.
  const onVehicleRam = useCallback((vehicle) => {
    const z = zombiesRef.current;
    if (!z.session || z.session.phase === 'ended') return;
    const now = Date.now();
    const c = combatRef.current;
    if (now - c.ramCheckedAt < 60) return;
    c.ramCheckedAt = now;
    const creatures = z.session.zombies.map((zb) => {
      const pos = z.positions[zb.id] || zb;
      return { id: zb.id, x: pos.x, z: pos.z, zombie: zb };
    });
    const hits = vehicleRamHits({
      vehicle, creatures, lastHitById: c.ramLastHitById, nowMs: now,
    });
    for (const hit of hits) {
      c.ramLastHitById[hit.id] = now;
      const creature = creatures.find((cr) => cr.id === hit.id);
      pushCombatEffect(c, {
        weaponClass: 'cannon',
        from: { x: vehicle.x, y: (vehicle.y || 0) + 1, z: vehicle.z },
        to: { x: hit.x, y: 1.1, z: hit.z },
        hit: true,
        damage: hit.damage,
        targetId: hit.id,
      });
      if (creature) applyZombieDamage(creature.zombie, hit.damage, now, 'RAM! ');
    }
    if (hits.length) combat.syncHud();
  }, [applyZombieDamage, combat]);

  useEffect(() => {
    combatRef.current.onVehicleRam = onVehicleRam;
  }, [onVehicleRam]);

  useEffect(() => {
    applyZombieDamageRef.current = applyZombieDamage;
  }, [applyZombieDamage]);

  // Leaving the street (interior / vehicle / train) leaves combat
  // mode clean — no latched aim waiting on return.
  useEffect(() => {
    if (!entered) return undefined;
    const id = setInterval(() => {
      if (combatRef.current.on
        && (modeRef.current !== 'walk' || interiorRef.current.buildingId)) {
        combat.setMode(false);
      }
    }, 100);
    return () => clearInterval(id);
  }, [entered, combat, combatRef]);

  const fireZombies = useCallback(() => {
    const z = zombiesRef.current;
    const now = Date.now();
    if (!z.session || z.session.phase === 'ended') return;
    if (modeRef.current !== 'walk' || interiorRef.current.buildingId) return;
    if (now - z.fireAt < RUNTIME_NUMBERS.fireCooldownMs) return;
    z.fireAt = now;
    const player = playerRef.current;
    const hit = pickFireTarget(z.session.zombies, z.positions, player);
    if (!hit) {
      const f = forwardForYaw(player.yaw);
      z.tracer = { x1: player.x, z1: player.z, x2: player.x + f.x * 18, z2: player.z + f.z * 18, atMs: now };
      return;
    }
    z.tracer = { x1: player.x, z1: player.z, x2: hit.x, z2: hit.z, atMs: now };
    const me = z.session.players[ZOMBIES_PLAYER_ID];
    applyZombieDamage(hit.zombie, playerHitDamage(me.hornCounts), now);
  }, [applyZombieDamage]);

  // THE BUTTON. Pressing it in a building not yet in the mode adds
  // that building (held until you escape it); with no live mode it
  // starts one, roster = everyone active right now. A live building
  // re-press does nothing new. After the mode ends (5 deaths each)
  // only a fresh press starts again — there is no restart shortcut.
  const pressUmbrellaButton = useCallback((cityKey) => {
    const z = zombiesRef.current;
    const now = Date.now();
    if (z.session && z.session.phase !== 'ended') {
      if (z.session.activeCities.includes(cityKey)) {
        z.notice = 'That building is already pouring them out — ESCAPE';
        z.noticeUntil = now + 4000;
        syncZombiesHud();
        return false;
      }
      const added = addBuildingToSession(z.session, cityKey, now, { requireEscape: true });
      if (!added.added) return false;
      z.session = added.session;
      if (z.trigger) {
        z.trigger = { ...z.trigger, cities: [...z.session.activeCities] };
      }
      setCutsceneAt(Date.now());
      z.notice = 'BUTTON PRESSED — that building joins the mode. ESCAPE THE BUILDING';
      z.noticeUntil = now + 6000;
      syncZombiesHud();
      return true;
    }
    const trigger = makeTrigger({
      cityKey, triggeredBy: 'local', atMs: now, nonce: String(now),
    });
    setCutsceneAt(Date.now());
    return startZombiesSession({
      trigger,
      cityKey,
      escapeCity: cityKey,
      rosterIds: z.peerIds,
      announce: 'BUTTON PRESSED — now ESCAPE THE BUILDING',
    });
  }, [startZombiesSession, syncZombiesHud]);

  // Game-over close: the mode stays ended, pending another press.
  const restartZombies = useCallback(() => {
    endZombiesSession();
  }, [endZombiesSession]);

  // The 10 Hz logic tick: portal trigger, spawns/waves, movement,
  // attacks, horn pickup, universal stamina, render state.
  useEffect(() => {
    if (!entered) return undefined;
    const id = setInterval(() => {
      const z = zombiesRef.current;
      const now = Date.now();
      const dt = z.lastTickMs ? Math.min(0.5, (now - z.lastTickMs) / 1000) : 0.1;
      z.lastTickMs = now;
      const player = playerRef.current;
      const onFootStreet = modeRef.current === 'walk' && !interiorRef.current.buildingId && !pickerOpen;
      // Desk-button reach (interior-local coords while inside).
      const btnCity = interiorRef.current.buildingId
        ? umbrellaButtonCityAt(interiorRef.current.buildingId, player)
        : null;
      if (btnCity !== buttonCityRef.current) {
        buttonCityRef.current = btnCity;
        setButtonCity(btnCity);
      }
      // Elevator FLOOR orb: any lift, in car or at its door.
      let nextLiftHud = null;
      const insideId = interiorRef.current.buildingId;
      if (insideId) {
        if (liftLayoutRef.current.id !== insideId) {
          let layout = null;
          try { layout = interiorLayout(insideId); } catch { layout = null; }
          liftLayoutRef.current = { id: insideId, layout };
        }
        const near = liftNearPlayer(liftLayoutRef.current.layout, player, interiorRef.current.liftCarYs || {});
        if (near) {
          nextLiftHud = {
            liftId: near.lift.id, stops: near.lift.stops,
            inCar: near.inCar, carY: near.carY,
          };
        }
      }
      const liftJson = JSON.stringify(nextLiftHud);
      if (liftJson !== liftHudJsonRef.current) {
        liftHudJsonRef.current = liftJson;
        setLiftHud(nextLiftHud);
        if (!nextLiftHud) setFloorPickerOpen(false);
      }
      if (!z.session) return;
      // ESCAPE FIRST: a pressed building's horde is held until the
      // presser is back on the street and clear of the door.
      for (const cityKey of [...(z.session.escapePendingCities || [])]) {
        const site = umbrellaSites().find((s) => s.city === cityKey);
        if (site && hasEscapedUmbrella(site, player, !!interiorRef.current.buildingId)) {
          z.session = escapeBuilding(z.session, cityKey, now).session;
          z.notice = `You escaped — ${site.cityName} Umbrella is pouring them out (${z.session.waveTotalPerBuilding} this building)`;
          z.noticeUntil = now + 6000;
        }
      }
      const stepped = stepSession(z.session, now);
      z.session = stepped.session;
      for (const event of stepped.events) {
        if (event.kind === 'wave-cleared') {
          z.notice = `Wave ${event.round} clear — next wave in 6s, grab any horns`;
          z.noticeUntil = now + 5500;
        } else if (event.kind === 'wave-started') {
          z.notice = event.fast ? `WAVE ${event.round} — THE FAST ONES ARE COMING` : `Wave ${event.round} — here they come`;
          z.noticeUntil = now + 4500;
        }
      }
      if (z.session.phase !== 'ended') {
        // Inside an interior the player ref holds local coords; the
        // horde gathers at the street spot entered from instead.
        const target = interiorRef.current.buildingId && interiorRef.current.entrySpot
          ? interiorRef.current.entrySpot
          : player;
        moveZombies(z.session.zombies, z.positions, target, dt, z.obstacles);
        if (onFootStreet && (player.y || 0) < 4) {
          for (const attack of attacksDue(z.session.zombies, z.positions, player, now)) {
            // Saber guard: a swing inside the window turns a frontal
            // strike aside for no damage (Alien/Predator law).
            const cState = combatRef.current;
            const atkPos = z.positions[attack.zombie.id] || attack.zombie;
            if (cState.on
              && combatProfile(equippedWeaponEntry(getBackpackRecord())).weaponClass === 'saber'
              && saberGuardBlocks({
                player, zombieX: atkPos.x, zombieZ: atkPos.z,
                swingAtMs: cState.swingAtMs, nowMs: now,
              })) {
              z.notice = 'Guard turned the strike aside';
              z.noticeUntil = now + 1800;
              continue;
            }
            const hurt = damagePlayer(z.session, ZOMBIES_PLAYER_ID, attack.damage, { nowMs: now });
            z.session = hurt.session;
            if (hurt.died) {
              // Each death: your soul arrives in the Land of the
              // Dead, you respawn, and the roster count moves.
              try {
                recordSoulArrival({ kind: 'user', origin: 'blade-runner', diedAt: now });
              } catch { /* never break the tick */ }
            }
            z.notice = hurt.modeEnded
              ? 'Everyone active at the press has died 5 times — mode over, pending another button press'
              : hurt.died
                ? `You died (${hurt.deaths}/5) — respawned, keep fighting`
                : `Hit for ${attack.damage}${hurt.shieldAbsorbed ? ` (shield took ${hurt.shieldAbsorbed})` : ''}`;
            z.noticeUntil = now + (hurt.died ? 5000 : 2500);
            if (z.session.phase === 'ended') break;
          }
          const drop = z.session.phase !== 'ended' ? dropAtPlayer(z.session.drops, player) : null;
          if (drop) {
            const got = collectDrop(z.session, drop.id, ZOMBIES_PLAYER_ID);
            if (got.collected) {
              z.session = got.session;
              try {
                updateBackpack((rec) => addItem(rec, got.backpackItem));
              } catch { /* pack unavailable — the stat still applied */ }
              z.notice = `Diamond +${got.pointsAwarded || 25} pts — ` + (drop.horn === 'shield' && vitalsNow().maxShield <= 0
                ? `${HORNS[drop.horn].name} in your backpack — no shield to refill yet: mine a shield upgrade underground in Omega Tower.`
                : `${HORNS[drop.horn].name} in your backpack — ${HORNS[drop.horn].blurb}`);
              z.noticeUntil = now + 4500;
            }
          }
        }
        const me = z.session.players[ZOMBIES_PLAYER_ID];
        const running = !!((inputRef.current.run || inputRef.current.sprinting) && (inputRef.current.fwd || inputRef.current.strafe));
        // Sprint spends the UNIVERSAL stamina (10/s, the vitals
        // drain); regen is the universal regen. z.stamina only
        // mirrors the pool for the scene's sprint gate.
        if (running) vitalsSpendStamina(10 * dt);
        z.stamina = vitalsNow().stamina;
        z.speedMultiplier = playerStats(me.hornCounts).speedMultiplier;
      }
      // Nearest first, capped at the render pool (96 = 32 fast
      // alive per building x 3 buildings): the horde in front of
      // the player always renders; far-city zombies join the
      // pool as they close in.
      z.renderZombies = z.session.zombies
        .map((zb) => {
          const pos = z.positions[zb.id] || zb;
          return {
            id: zb.id, type: zb.type, city: zb.city, x: pos.x, z: pos.z, yaw: pos.yaw ?? zb.yaw,
            scale: zb.type === 'slow-heavy' ? 1.35 : zb.type === 'fast-alpha' ? 1.45 : 1,
            healthFrac: zb.maxHealth ? zb.health / zb.maxHealth : 1,
            phase: (zb.spawnIndex || 0) * 1.7,
            flash: z.flashById[zb.id] || 0,
            dist2: (pos.x - player.x) ** 2 + (pos.z - player.z) ** 2,
          };
        })
        .sort((a, b) => a.dist2 - b.dist2)
        .slice(0, 96);
      z.renderDrops = z.session.drops.map((d) => ({ id: d.id, horn: d.horn, x: d.x, z: d.z }));
      syncZombiesHud();
    }, 100);
    return () => clearInterval(id);
  }, [entered, pickerOpen, startZombiesSession, syncZombiesHud]);

  // Presence: publish our trigger (building mask + our deaths), poll
  // everyone else's. Earliest press is the mode; later presses add
  // buildings; each roster peer's broadcast deaths count toward the
  // 5-each end. Honest limits: roster is who each client could see
  // active at click/mode start (presence poll cadence), and a peer
  // who leaves simply stops updating. No presence table = solo.
  useEffect(() => {
    if (!entered) return undefined;
    let cancelled = false;
    let client = null;
    let updateId = null;
    (async () => {
      try {
        const [{ supabase }, { createPresenceClient }] = await Promise.all([
          import('@/lib/supabase'),
          import('@/lib/presence'),
        ]);
        const { data } = await supabase.auth.getSession();
        const sessionUser = data && data.session ? data.session.user : null;
        if (cancelled) return;
        client = createPresenceClient(supabase, {
          sector: 'blade-runner:zombies',
          userId: sessionUser ? sessionUser.id : undefined,
          label: 'Runner',
          getState: () => {
            const z = zombiesRef.current;
            return {
              pos: { x: playerRef.current.x, y: playerRef.current.y || 0, z: playerRef.current.z },
              vehicle: z.session && z.trigger
                ? encodeTriggerVehicle(
                  { ...z.trigger, cities: z.session.activeCities },
                  'walker',
                  z.session.players[ZOMBIES_PLAYER_ID].deaths || 0,
                )
                : 'walker',
            };
          },
          onPeers: (peers) => {
            if (cancelled) return;
            const z = zombiesRef.current;
            z.peers = (peers || []).length;
            z.peerIds = (peers || []).map((p) => String(p.id));
            z.presence = 'live';
            const now = Date.now();
            const incoming = triggerFromPresenceRows(peers, now);
            if (!incoming || z.ignoredTriggerIds.has(incoming.id)) { syncZombiesHud(); return; }
            const winner = mergeTrigger(z.trigger, incoming, now);
            const live = z.session && z.session.phase !== 'ended';
            if (!live || !z.trigger || z.trigger.id !== winner.id) {
              // New mode (or an earlier press than ours): join it.
              // Roster = everyone active now; no escape hold (we were
              // not the presser inside).
              startZombiesSession({
                trigger: winner,
                rosterIds: z.peerIds,
                announce: 'ZOMBIES — another runner pressed the Umbrella button',
              });
              return;
            }
            // Same mode: adopt added buildings + roster deaths.
            z.trigger = winner;
            for (const cityKey of winner.cities) {
              if (!z.session.activeCities.includes(cityKey)) {
                z.session = addBuildingToSession(z.session, cityKey, now).session;
                z.notice = 'Another Umbrella building joins the mode';
                z.noticeUntil = now + 5000;
              }
            }
            for (const peer of peers || []) {
              const decoded = decodeTriggerVehicle(peer.vehicle, now).trigger;
              if (!decoded || decoded.id !== winner.id) continue;
              if (!z.session.roster.includes(String(peer.id))) continue;
              const rec = recordPlayerDeaths(z.session, String(peer.id), decoded.deaths, now);
              z.session = rec.session;
              if (rec.modeEnded) {
                z.notice = 'Everyone active at the press has died 5 times — mode over, pending another button press';
                z.noticeUntil = now + 8000;
              }
            }
            syncZombiesHud();
          },
          onChange: ({ available }) => {
            zombiesRef.current.presence = available ? 'live' : 'unavailable';
            syncZombiesHud();
          },
        });
        presenceRef.current = client;
        const joined = await client.join();
        if (!cancelled) zombiesRef.current.presence = joined ? 'live' : 'unavailable';
        updateId = setInterval(() => {
          try { if (presenceRef.current) void presenceRef.current.update(); } catch { /* noop */ }
        }, 1000);
      } catch { /* presence unavailable — solo mode */ }
    })();
    return () => {
      cancelled = true;
      if (updateId) clearInterval(updateId);
      if (client) void client.leave();
      presenceRef.current = null;
    };
  }, [entered, startZombiesSession, syncZombiesHud]);

  // Near-station check: the BOARD TRAIN orb only shows at a station.
  // The same tick watches the Vault door: entering Ana Stelline's lab
  // raises insideVault, which mounts the Vault panel + loads its data.
  useEffect(() => {
    const id = setInterval(() => {
      const inVault = interiorRef.current.buildingId === VAULT_BUILDING_ID;
      setInsideVault((prev) => (prev === inVault ? prev : inVault));
      const inside = !!interiorRef.current.buildingId;
      setInsideInterior((prev) => (prev === inside ? prev : inside));
      const insideId = interiorRef.current.buildingId || null;
      setInsideBuildingId((prev) => (prev === insideId ? prev : insideId));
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
    if (!insideVault) { setVaultSlotted(null); setVaultPanelOpen(false); return undefined; }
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
      if (!cancelled && localPlayer) setSavedState({ player: localPlayer, vehicles: localVehicles, source: 'device' });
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
          // Honest source: 'supabase' only when the server row is
          // the one that won (the tables exist and answered).
          const fromServer = !!(server.player && player === server.player);
          if (!cancelled) setSavedState({ player, vehicles, source: fromServer ? 'supabase' : 'device' });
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
    endZombiesSession();
    enteredRef.current = true;
    setPickerOpen(false);
    playerRef.current.x = point.x;
    playerRef.current.z = point.z;
    playerRef.current.yaw = point.yaw;
    playerRef.current.y = 0;
    playerRef.current.vy = 0;
    entryCityRef.current = cityKey;
    spinnerRef.current = spinnerSpawn(point.x + 6, point.z);
    taxiRef.current.ride = null;
    setTaxiPhase('none');
    orbRef.current = orbSpawn(point.x, point.z);
    setStart({ x: point.x, z: point.z, yaw: point.yaw });
    setEntered(true);
  }, [endZombiesSession]);

  // RESUME (brief decision 5): back to the saved spot, in the saved
  // city, with the spinner where it was parked (same city) or beside
  // the walker (parked elsewhere).
  const resumeSaved = useCallback((saved) => {
    if (!saved || !saved.player) return;
    const p = saved.player;
    playerRef.current.x = p.x;
    playerRef.current.z = p.z;
    playerRef.current.yaw = p.yaw;
    // Roof spot resumes on the roof; a buildingId save holds the
    // street-door spot, so resume lands at the door (interiors
    // never load at world load) and the walker walks back in.
    playerRef.current.y = Number.isFinite(p.y) ? p.y : 0;
    playerRef.current.vy = 0;
    entryCityRef.current = p.city;
    const parked = (saved.vehicles || []).find((v) => v.vehicleId === 'spinner');
    if (parked && parked.city === p.city) {
      const s = spinnerSpawn(parked.x, parked.z);
      s.yaw = parked.yaw;
      s.y = Number.isFinite(parked.y) ? parked.y : 0;
      spinnerRef.current = s;
    } else {
      spinnerRef.current = spinnerSpawn(p.x + 6, p.z);
    }
    orbRef.current = orbSpawn(p.x, p.z);
    taxiRef.current.ride = null;
    setTaxiPhase('none');
    endZombiesSession();
    enteredRef.current = true;
    setStart({ x: p.x, z: p.z, yaw: p.yaw });
    setPickerOpen(false);
    setEntered(true);
  }, [endZombiesSession]);

  // SAVE (brief decisions 5+6, Mars 2 claims pattern): at most once a
  // minute while open, plus whenever the page hides or unloads
  // (keepalive, so the request outlives the page). Silent when signed
  // out or the tables have not run yet — the device-local copy is the
  // fallback, and the next save cycle retries. Inside an interior the
  // player ref holds LOCAL coords, so the street spot entered from is
  // saved instead — a resume lands on the street and walks back in
  // (PLAN §17: interiors never load at world load).
  const saveNowRef = useRef(null);
  useEffect(() => {
    if (!entered) return undefined;
    async function pushPlayerState(keepalive) {
      try {
        const inside = interiorRef.current.buildingId;
        const spot = inside && interiorRef.current.entrySpot
          ? { x: interiorRef.current.entrySpot.x, z: interiorRef.current.entrySpot.z, yaw: interiorRef.current.entrySpot.exitYaw, y: interiorRef.current.entrySpot.y || 0 }
          : { x: playerRef.current.x, z: playerRef.current.z, yaw: playerRef.current.yaw, y: playerRef.current.y || 0 };
        const city = cityAt(spot.x, spot.z) || entryCityRef.current;
        // Location memory + state (Merlin Dec 27 2026): spot,
        // height, the building they are inside (resume at its
        // door), and what they were doing.
        const player = {
          city, x: spot.x, z: spot.z, y: spot.y, yaw: spot.yaw,
          buildingId: inside || null, mode: modeRef.current,
          updatedAt: Date.now(),
        };
        const spinner = spinnerRef.current;
        const vehicles = spinner
          ? [{ vehicleId: 'spinner', city: cityAt(spinner.x, spinner.z) || city, x: spinner.x, z: spinner.z, y: spinner.y || 0, yaw: spinner.yaw || 0, updatedAt: Date.now() }]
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
    // Prompt save when the state changes shape (entered/left a
    // building, took off, landed) instead of waiting out the
    // minute — the effect below calls this.
    saveNowRef.current = () => { lastSaveRef.current = Date.now(); pushPlayerState(false); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      clearInterval(id);
      saveNowRef.current = null;
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [entered]);

  // State changed shape: remember it now, not in a minute.
  useEffect(() => {
    if (!entered) return undefined;
    const t = setTimeout(() => { if (saveNowRef.current) saveNowRef.current(); }, 400);
    return () => clearTimeout(t);
  }, [entered, mode, insideBuildingId]);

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
        get savedState() { return savedState; },
        get zombieSites() { return umbrellaSites(); },
        get zombies() {
          const z = zombiesRef.current;
          return {
            active: !!(z.session && z.session.phase !== 'ended'),
            phase: z.session ? z.session.phase : null,
            city: z.session ? z.session.city : null,
            round: z.session ? z.session.round : null,
            alive: z.session ? z.session.zombies.length : 0,
            remaining: z.session ? z.session.spawnQueue.length + z.session.zombies.length : 0,
            points: z.session ? z.session.players[ZOMBIES_PLAYER_ID].points : 0,
            health: z.session ? vitalsNow().hp : null, // universal pool, mirrored for the probe
            trigger: z.trigger,
            startedAtMs: z.session ? z.session.startedAtMs : null,
            presence: z.presence,
            peers: z.peers,
          };
        },
        startZombies(cityKey) {
          const trigger = makeTrigger({ cityKey: cityKey || 'teal-city', triggeredBy: 'probe', atMs: Date.now(), nonce: String(Date.now()) });
          return startZombiesSession({ trigger, cityKey: cityKey || 'teal-city' });
        },
        pressUmbrellaButton(cityKey) { return pressUmbrellaButton(cityKey || 'teal-city'); },
        fireZombies() { fireZombies(); },
        get combat() {
          const c = combatRef.current;
          return {
            on: c.on, aiming: c.aim.aiming, sprinting: c.aim.sprinting,
            blend: c.aim.blend, mag: c.magazine.mag,
            weapon: combatProfile(equippedWeaponEntry(getBackpackRecord())),
            effects: c.combatEffects.length,
          };
        },
        toggleCombat() { combat.toggle(); },
        fireCombat() { combat.fireOnce(); },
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
        boardTaxi() { return boardTaxi(); },
        chooseTaxiSeat(seat) { chooseTaxiSeat(seat); },
        exitTaxiRide() { exitTaxiRide(); },
        get taxi() {
          return {
            phase: taxiPhase,
            ride: taxiRef.current.ride ? { ...taxiRef.current.ride } : null,
          };
        },
        landSpinner() { landSpinner(); },
        summonOrb() { summonOrb(); },
        landOrb() { landOrb(); },
      };
    } catch { /* probe hook is best-effort */ }
  }, [boardTrain, summonSpinner, boardTaxi, chooseTaxiSeat, exitTaxiRide, taxiPhase, landSpinner, summonOrb, landOrb, pickerOpen, savedState, startZombiesSession, pressUmbrellaButton, fireZombies, combat]);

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
      else if (key === 'f' && modeRef.current === 'fly' && taxiRef.current.ride) exitTaxiRide();
      else if (key === 'f' && modeRef.current === 'fly') landSpinner();
      if (key === 'o' && modeRef.current === 'walk') summonOrb();
      else if (key === 'o' && modeRef.current === 'orb') landOrb();
      if (key === 'e') { if (combatRef.current.on) combat.fireOnce(); else fireZombies(); }
      if (key === 'r' && combatRef.current.on) combat.reload();
      if (key === 'q' && combatRef.current.on) combat.swap();
      if (key === ' ' && combatRef.current.on && modeRef.current === 'walk' && !e.repeat) combat.jump();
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
  }, [applyKeys, summonSpinner, exitTaxiRide, landSpinner, summonOrb, landOrb, boardTrain, getOffTrain, nearStation, pickerOpen, fireZombies, combat]);

  // --- mouse drag to look (desktop) -----------------------------------------
  // Touch drags go through onLookStart/Move/End below (attached to the
  // same wrapper); these pointer handlers are mouse-only by design, so
  // one drag is never counted twice. lookDy rides with lookDx: the rig
  // applies the vertical drag as look pitch (walk / train / fly) and
  // the orb rig as its own pitch — both clamp to the hub's ±84° and
  // both hold where left (lib/look-hold.js).
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse') return;
    // Desktop combat (Enyo): left button fires while combat is on,
    // right button holds ADS. The drag-look still runs underneath.
    if (combatRef.current.on && e.button === 0) combat.startFire();
    if (combatRef.current.on && e.button === 2) combat.aimDown();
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
  const onPointerUp = (e) => {
    if (e && e.pointerType === 'mouse' && combatRef.current.on) {
      if (e.button === 0) combat.stopFire();
      // Right-mouse ADS is a hold: release returns to the latch.
      if (e.button === 2) combat.aimHoldEnd();
    }
    dragRef.current.active = false;
  };

  // --- drag-to-look (the ControlsCore stick owns movement) -------------------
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

  // Yield rule (house pattern): announce the bottom-right mode-orb
  // column so the Concourse master orb lifts clear of it while the
  // world HUD is up (it sat on the ORB orb — probe Dec 15, 2026).
  const hudLive = entered && !pickerOpen;
  useEffect(() => {
    const announce = (visible) => {
      try {
        window.dispatchEvent(new CustomEvent('olympus:game-orbs', {
          detail: {
            visible,
            // The ATTACK orb + mode column above it (walk) and the
            // combat cluster stand taller than the old 292 column.
            lift: combatOn ? 380 : mode === 'walk' ? (nearStation ? 452 : 384) : 292,
            source: 'blade-runner',
          },
        }));
      } catch { /* bus is a courtesy */ }
    };
    announce(hudLive);
    const t1 = setTimeout(() => announce(hudLive), 600);
    const t2 = setTimeout(() => announce(hudLive), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); announce(false); };
  }, [hudLive, combatOn, mode, nearStation]);
  // Compass overlay owns the top of the screen: the top orb row and
  // the backpack dock stand down under it (probe Dec 15, 2026).
  const compassOverlayOpen = !!selectedMarker && !overlayMinimized;

  const modeLine = mode === 'train' && hud.trainCity
    ? `Riding the ${hud.trainCity} loop — get off at the station`
    : mode === 'fly' && taxiPhase === 'passenger'
      ? `Air taxi PASSENGER — autopilot to ${taxiDestName || 'the station'} (simulated route), ${hud.altitude} m up, ${hud.speed} km/h; drag to look around, EXIT lands here`
      : mode === 'fly'
        ? `Flying the spinner — ${hud.altitude} m up, ${hud.speed} km/h (top ${Math.round(SPINNER_TOP_SPEED_MPS * 3.6)} km/h)`
      : mode === 'orb'
        ? `Riding the orb — ${hud.altitude} m up, ${hud.speed} km/h (top ${Math.round(ORB_TOP_SPEED_MPS * 3.6)} km/h)`
        : `On foot in the rain — ATTACK orb opens combat (${equippedProfile.name || 'street blaster'}); walk to a glowing station ring to ride the train`;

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
        onContextMenu={(e) => { if (combatRef.current.on) e.preventDefault(); }}
      >
        <Canvas
          dpr={[1, 1.5]} /* Dec 28 crash fix: full 2x DPR at peak scene memory killed phone tabs; 1.5 keeps the read */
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
            zombiesRef={zombiesRef}
            combatRef={combatRef}
            horseRef={horse.horseRef}
            dropQueueRef={dropQueueRef}
            taxiRef={taxiRef}
            onBoardTaxi={boardTaxi}
          />
                <CharacterDroneSwarm anchorRef={playerRef} />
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
          onOpenChange={setVaultPanelOpen}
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
                <span className="block text-xs font-normal" style={{ color: '#c9b98a' }}>
                  {savedState.source === 'supabase'
                    ? 'Remembered in Supabase — follows your account'
                    : 'Remembered on this device only'}
                  {savedState.player.buildingId ? ' · at the door of the building you were in' : ''}
                </span>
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

      {/* Backpack — docked under the Leave orb (Dec 15, 2026): the
          horns the zombies drop live in this pack, so the pack opens
          here. The info block is narrowed clear of this dock. */}
      {entered && !pickerOpen && !(compassOverlayOpen && !packOpen) && (
        <div className="absolute left-4 top-[134px] z-30">
          <BackpackHud
            realm="blade-runner"
            realmLabel="Blade Runner"
            docked
            onOpenChange={setPackOpen}
            displayNote="Horns from the Umbrella horde ride in this pack and apply at once."
          />
        </div>
      )}

      {entered && !pickerOpen && !compassOverlayOpen && (
      <div className="absolute left-4 top-[70px] z-30">
        <OrbButton href="/" ariaLabel="Leave Blade Runner" accent="#ffffff">
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
        </OrbButton>
      </div>
      )}

      {/* SOUL HEAT — top left (Merlin, Dec 6 ~08:43). The chip row sits
          in the top strip BESIDE the Leave orb (which ends at x=72) and
          ABOVE the world title (which starts at y=64): chip 48 px at
          top-4 ends exactly at y=64, so it never covers the title. The
          open panel drops BELOW the title block (top-256) so the title
          stays visible while the panel is open. */}
      {soulState && entered && !pickerOpen && (
        <>
          {!compassOverlayOpen && (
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
          )}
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

      {/* Fullscreen default (Dec 21 2026): FULL/EXIT orbs deleted. */}

      {/* Shared ControlsCore (Skyscraper template): fixed stick
          bottom-left, INFO/REALM below the compass strip
          (topOffsetPx 54), GRAPPLE inner column. The mode orbs ride
          as REALM children; while combat is on they stand down
          (the ATTACK roster owns the right column) but the stick,
          INFO and grapple stay. Panels stand the whole core down,
          exactly as the old stick/mode orbs stood down. */}
      {entered && !pickerOpen && !soulOpen && !packOpen && !vaultPanelOpen && (
        <ControlsCore
          world="blade-runner"
          accent={ACCENT}
          topOffsetPx={54}
          onMove={(x, y) => { inputRef.current.strafe = x; inputRef.current.fwd = y; }}
          infoTitle="BLADE RUNNER"
          info={(
            <>
              <p style={{ margin: '6px 0' }}>
                {BLADE_RUNNER_WORLD_NAME} — rain, neon, three cities, one wasteland.
              </p>
              <p style={{ margin: '6px 0' }}>
                You are in: {region} · {MODE_LABEL[mode]}
              </p>
              <p style={{ margin: '6px 0' }}>
                {touchUI
                  ? `${modeLine} · Left stick to move · drag to look · walk into the red Umbrella building for zombies`
                  : `${modeLine} · WASD or arrows to move · drag to look · Shift to run · F to fly the spinner · O to call the orb · T to board the train · walk into the red Umbrella building for zombies, E to fire`}
              </p>
              <p style={{ margin: '6px 0' }}>
                Tap your air taxi (the spinner) or the FLY orb to board her: PASSENGER rides the autopilot to a station ring (simulated route, drag to look around, EXIT lands where you are), DRIVER flies her yourself with RISE / SINK / LAND. Train, cities and orb live inside the REALM orb.
              </p>
            </>
          )}
        >
          {combatOn ? null : (<>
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
          </>)}
        </ControlsCore>
      )}

      {/* FLYING CAR CONTROLS (Merlin Dec 27 2026: "I want my flying
          car controls back in that program"). Plain circle orbs ON
          the page, never inside the REALM panel (which starts
          closed — that is where they vanished). FLY sits in the
          inner right column floor (right 98, bottom 24): clear of
          the joystick, GRAPPLE (bottom 244), AIM/VIEW/LOCK combat
          rows (bottom 100/176/312) and the zombies FIRE orb
          (right 100, bottom 96). In the air, RISE / SINK / LAND
          stack on the right edge (bottom 160/92/24) — the combat
          roster that owns that column on foot stands down in
          flight, and the master orb lift (292) clears the stack.
          Hold RISE/SINK to climb/sink; LAND sets her down. The
          orb spaceship wears the same stack in gold. Panels stand
          them down like every other control. */}
      {entered && !pickerOpen && !soulOpen && !packOpen && !vaultPanelOpen && !insideInterior && (
        <>
          {mode === 'walk' && !combatOn && (
            <OrbButton
              ariaLabel="Fly the spinner — call your flying car"
              accent={ACCENT}
              onClick={summonSpinner}
              style={{ position: 'absolute', right: 98, bottom: 24, zIndex: 30 }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
              <span style={{ fontSize: 9 }}>FLY</span>
            </OrbButton>
          )}
          {/* AIR TAXI PASSENGER: the autopilot flies, so RISE/SINK/
              LAND stand down — one EXIT orb in the LAND spot lands
              her here and lets you out. */}
          {mode === 'fly' && taxiPhase === 'passenger' && (
            <OrbButton
              ariaLabel="Exit the air taxi — land here and get out"
              accent={ACCENT}
              onClick={exitTaxiRide}
              style={{ position: 'absolute', right: 14, bottom: 24, zIndex: 30 }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⬇</span>
              <span style={{ fontSize: 9 }}>EXIT</span>
            </OrbButton>
          )}
          {((mode === 'fly' && taxiPhase !== 'passenger') || mode === 'orb') && (
            <>
              <OrbButton
                ariaLabel={mode === 'fly' ? 'Climb higher' : 'Climb higher in the orb'}
                accent={mode === 'fly' ? ACCENT : ORB_ACCENT}
                onPointerDown={() => { inputRef.current.up = true; }}
                onPointerUp={() => { inputRef.current.up = false; }}
                onPointerLeave={() => { inputRef.current.up = false; }}
                onPointerCancel={() => { inputRef.current.up = false; }}
                style={{ position: 'absolute', right: 14, bottom: 160, zIndex: 30 }}
              >
                <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
                <span style={{ fontSize: 9 }}>RISE</span>
              </OrbButton>
              <OrbButton
                ariaLabel={mode === 'fly' ? 'Sink lower' : 'Sink lower in the orb'}
                accent={mode === 'fly' ? ACCENT : ORB_ACCENT}
                onPointerDown={() => { inputRef.current.down = true; }}
                onPointerUp={() => { inputRef.current.down = false; }}
                onPointerLeave={() => { inputRef.current.down = false; }}
                onPointerCancel={() => { inputRef.current.down = false; }}
                style={{ position: 'absolute', right: 14, bottom: 92, zIndex: 30 }}
              >
                <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▼</span>
                <span style={{ fontSize: 9 }}>SINK</span>
              </OrbButton>
              <OrbButton
                ariaLabel={mode === 'fly' ? 'Land the spinner' : 'Land the orb'}
                accent={mode === 'fly' ? ACCENT : ORB_ACCENT}
                onClick={mode === 'fly' ? landSpinner : landOrb}
                style={{ position: 'absolute', right: 14, bottom: 24, zIndex: 30 }}
              >
                <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⬇</span>
                <span style={{ fontSize: 9 }}>LAND</span>
              </OrbButton>
            </>
          )}
        </>
      )}

      {/* AIR TAXI SEAT CHOICE (Merlin, Dec 28 2026): boarded — exactly
          two plain circle orbs, PASSENGER and DRIVER, centre-screen
          clear of the joystick (bottom-left), ATTACK/FLY (bottom-
          right) and the top orb row. Small MIN / EXIT orbs sit above
          the pair: MIN folds the choice to one TAXI orb, EXIT steps
          back out on foot. Panels stand the choice down with every
          other control. */}
      {entered && !pickerOpen && !soulOpen && !packOpen && !vaultPanelOpen && !insideInterior
        && mode === 'walk' && taxiPhase === 'choice' && (
        taxiMinimized ? (
          <OrbButton
            ariaLabel="Air taxi boarded — show PASSENGER and DRIVER"
            accent={ACCENT}
            size={56}
            onClick={() => setTaxiMinimized(false)}
            style={{ position: 'absolute', left: 'calc(50% - 28px)', bottom: 'max(190px, 30dvh)', zIndex: 30 }}
          >
            <span style={{ fontSize: 10 }}>TAXI</span>
          </OrbButton>
        ) : (
          <>
            {AIR_TAXI_CHOICE_ORBS.map((orb, i) => (
              <OrbButton
                key={orb.id}
                ariaLabel={orb.id === 'passenger'
                  ? 'Ride as PASSENGER — autopilot to a station ring, simulated route'
                  : 'Ride as DRIVER — fly the air taxi yourself'}
                accent={ACCENT}
                size={76}
                onClick={() => chooseTaxiSeat(orb.id)}
                style={{
                  position: 'absolute',
                  left: i === 0 ? 'calc(50% - 86px)' : 'calc(50% + 10px)',
                  bottom: 'max(190px, 30dvh)',
                  zIndex: 30,
                }}
              >
                <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>{orb.id === 'passenger' ? '◉' : '▲'}</span>
                <span style={{ fontSize: 10 }}>{orb.label}</span>
              </OrbButton>
            ))}
            <OrbButton
              ariaLabel="Minimize the air taxi seat choice"
              accent={ACCENT}
              size={44}
              onClick={() => setTaxiMinimized(true)}
              style={{ position: 'absolute', left: 'calc(50% - 50px)', bottom: 'calc(max(190px, 30dvh) + 88px)', zIndex: 30 }}
            >
              <span style={{ fontSize: 9 }}>MIN</span>
            </OrbButton>
            <OrbButton
              ariaLabel="Exit the air taxi — step back out on foot"
              accent={ACCENT}
              size={44}
              onClick={exitTaxiChoice}
              style={{ position: 'absolute', left: 'calc(50% + 6px)', bottom: 'calc(max(190px, 30dvh) + 88px)', zIndex: 30 }}
            >
              <span style={{ fontSize: 9 }}>EXIT</span>
            </OrbButton>
          </>
        )
      )}

      {cutsceneAt && (() => { const cs = cutscenePhase((cutsceneTick || cutsceneAt) - cutsceneAt); return (
        <div className="pointer-events-none absolute inset-0 z-50" style={{
          background: cs.alarm && cs.alarmOn ? 'rgba(255,20,10,0.38)' : 'rgba(5,0,0,0.45)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14,
        }}>
          <div style={{ fontSize: 54, transform: `translateY(${cs.slam * 46}px) scale(${1 + cs.slam * 0.25})` }}>
            {cs.face === 'terrified' ? '😱' : '😐'}
          </div>
          <div style={{ width: 92, height: 92, borderRadius: '50%', background: '#ff2a1e',
            border: '6px solid #7a0d08', transform: `scale(${1 - cs.slam * 0.18})`,
            boxShadow: cs.alarm && cs.alarmOn ? '0 0 70px 24px rgba(255,30,20,0.85)' : 'none' }} />
          {cs.phase === 'slam' && <div style={{ color: '#fff', fontWeight: 900, letterSpacing: 3 }}>SLAM</div>}
          {cs.exitSign && (
            <div style={{ background: cs.alarmOn ? '#ff2a1e' : '#5a0a06', color: '#fff', fontWeight: 900,
              letterSpacing: 4, padding: '12px 26px', borderRadius: 8, fontSize: 22 }}>EXIT THE BUILDING</div>
          )}
        </div> ); })()}
      {/* ZOMBIES HUD — status pill, FIRE / EXIT orbs, game over. */}
      {entered && !pickerOpen && zombiesHud && (
        <ZombiesHud
          hud={zombiesHud}
          mode={mode}
          onFire={fireZombies}
          onExit={endZombiesSession}
          onRestart={restartZombies}
          controlsHidden={soulOpen || packOpen || vaultPanelOpen || combatOn || insideInterior}
          leaderboard={leaderboard}
        />
      )}

      {/* UMBRELLA objective + the big red button press orb. */}
      {entered && !pickerOpen && cityForUmbrellaInterior(insideBuildingId) && (
        <div
          className="pointer-events-none absolute z-30"
          style={{
            left: '50%', transform: 'translateX(-50%)', top: 196,
            width: 'min(430px, calc(100vw - 176px))', textAlign: 'center',
            background: 'rgba(12,8,10,0.85)', border: '1px solid rgba(255,42,30,0.65)',
            borderRadius: 999, padding: '7px 16px', color: '#f2ead8', fontSize: 12,
            fontWeight: 800, letterSpacing: 1,
          }}
        >
          {zombiesHud && zombiesHud.escapePendingCities.length
            ? 'BUTTON PRESSED — ESCAPE THE BUILDING'
            : buttonCity
              ? 'THE BIG RED BUTTON — press it, then escape'
              : 'UMBRELLA CORP — lift to the TOP FLOOR, press the big red button on the desk'}
        </div>
      )}
      {entered && !pickerOpen && buttonCity && (
        <OrbButton
          ariaLabel="Press the big red button"
          accent="#ff2a1e"
          size={92}
          onClick={() => pressUmbrellaButton(buttonCity)}
          style={{ position: 'absolute', right: 24, bottom: 150, zIndex: 40 }}
        >
          <span aria-hidden="true" style={{ fontSize: 30, lineHeight: 1, color: '#ff2a1e' }}>●</span>
          <span style={{ fontSize: 10 }}>PRESS</span>
        </OrbButton>
      )}

      {/* ELEVATOR FLOOR orb + floor picker — every lift, every
          interior (Merlin Dec 28). Plain circle orbs only. */}
      {entered && !pickerOpen && liftHud && (
        <OrbButton
          ariaLabel="Choose elevator floor"
          accent={ACCENT}
          size={76}
          onClick={() => setFloorPickerOpen((v) => !v)}
          style={{ position: 'absolute', right: 112, bottom: 262, zIndex: 41 }} /* clear of the right-side REALM stack (footage Dec 28) */
        >
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⇅</span>
          <span style={{ fontSize: 10 }}>FLOOR</span>
          <span style={{ fontSize: 9, opacity: 0.85 }}>
            {floorLabel(liftHud.stops, liftHud.carY)}
          </span>
        </OrbButton>
      )}
      {entered && !pickerOpen && liftHud && floorPickerOpen && (
        <div
          className="absolute z-50"
          style={{
            right: 112, bottom: 150, maxHeight: '62vh', overflowY: 'auto',
            display: 'grid', gridTemplateColumns: 'repeat(4, 52px)', gap: 8,
            padding: 10, borderRadius: 24,
            background: 'rgba(6,8,16,0.92)', border: `1px solid ${ACCENT}`,
          }}
        >
          {floorOptions({ stops: liftHud.stops }).map((opt) => (
            <OrbButton
              key={opt.y}
              ariaLabel={`Go to floor ${opt.label}`}
              accent={Math.abs(opt.y - liftHud.carY) <= 0.05 ? '#ffd166' : ACCENT}
              size={52}
              onClick={() => {
                interiorRef.current.liftRequest = { liftId: liftHud.liftId, targetY: opt.y };
                setFloorPickerOpen(false);
              }}
            >
              <span style={{ fontSize: 13 }}>{opt.label}</span>
              {opt.isTop && <span style={{ fontSize: 8, opacity: 0.9 }}>TOP</span>}
            </OrbButton>
          ))}
        </div>
      )}

      {/* ATTACK orb + Enyo combat buttons — always on foot on the
          street (not only zombies); panels stand it down. */}
      {entered && !pickerOpen && mode === 'walk' && !insideInterior
        && !soulOpen && !packOpen && !vaultPanelOpen && (
        <AttackOrbCombat {...combatHudProps(combat)} />
      )}
      {entered && !pickerOpen && mode === 'walk' && !insideInterior
        && !soulOpen && !packOpen && !vaultPanelOpen && !combatOn && (
        <HorseOrbs horse={horse} accent={ACCENT}
          style={{ left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 232px)' }} />
      )}
      </div>
          <AROrb href="/blade-runner/ar" />
</main>
  );
}
