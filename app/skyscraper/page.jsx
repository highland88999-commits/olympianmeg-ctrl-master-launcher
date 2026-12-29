'use client';
import { useState, useEffect, Suspense, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import Script from 'next/script';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import { createClient } from '@supabase/supabase-js';

import RadialMenu from './components/RadialMenu';
import FloorMenu from './components/FloorMenu';
import TowerDirectory from './components/TowerDirectory';
import Telemetry from './components/Telemetry';
import { MapProvider } from './components/MapContext';
import AphroIcon from '@/components/aphrodite/icons';
import { aphroPanel } from '@/components/aphrodite/ambience';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import BackpackHud from '@/components/backpack/BackpackHud';
import { useBackpack, updateBackpack } from '@/lib/backpack/store';
import { normalizeBackMode, BACK_MODE_STORAGE_KEY } from '@/lib/skyscraper/movement';
import { BACKPACK_AD_OPT_IN_KEY, backpackAdsOptedIn } from '@/lib/billboards/ad-surfaces';
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { useCombatMode, combatHudProps } from '@/components/combat/useCombatMode';
import { useChainThrow } from '@/components/chain/useChainThrow';
import { CHAIN_BURN_MESSAGE_MS } from '@/lib/ghost-rider/chain';
import { registerTargetProvider } from '@/lib/combat/target-lock';
import { nextCombo, builtinWeaponFor, isBuiltinStrike, builtinStrikeDamage, handlingProfile } from '@/lib/combat/martial-arts';
import { martialTechniqueFor, martialImpact } from '@/lib/combat/martial-moves';
import { freeHandFor, staffCombatFormFor } from '@/lib/combat/dual-wield';
import { muzzleWorldOrigin, straightShotEndpoint, aimRayClosest, isProjectileClass } from '@/lib/combat/weapon-fire';
import { useThanosSnap, ThanosSnapOrb } from '@/components/combat/ThanosSnap';
import { collectSuperSpeed, drainSuperSpeed, superSpeedState, SUPER_SPEED_RESPAWN_MS } from '@/lib/powerups/superspeed';
import { stepLightcycleRed, formatRedTimer, LIGHTCYCLE_RED_STORAGE_KEY } from '@/lib/skyscraper/lightcycle';
import { getPowerups } from '@/lib/powerups/store';
import { useVitals, collectUpgradeOrb, sprintDrain } from '@/lib/vitals/store';
import { UPGRADE_DEFS } from '@/lib/vitals/vitals';
import { speedMultiplier } from '@/lib/powerups/powerups';
import PortalSuckOverlay from '@/components/concourse/PortalSuckOverlay';
import PortalEnterOverlay from '@/components/portal/PortalEnterOverlay';
import { loadAccountSync, saveAccountSync } from '@/lib/account-sync';
import {
    ELEVATOR_MEMORY_STORAGE_KEY, ELEVATOR_MEMORY_ACCOUNT_KEY,
    elevatorMemoryForFloor,
} from '@/lib/skyscraper/elevator-memory';
import { dinoIdOf, setDinoItemState, DINO_STATE_OUT, DINO_STATE_PACK } from '@/lib/earth2/breeding';
import { loadSoulControlState, saveSoulControlState, furyFor } from '@/lib/soul-control/population';
import { dispatchMurderDrones } from '@/lib/soul-control/dispatch';
import { recordSoulArrival } from '@/lib/land-of-the-dead/souls';
import { damageDragonSentinel } from '@/lib/sentinels/dragon-sentinels';
import { creatureVitalsFor, damageCreature, respawnCreature, tickCreature } from '@/lib/combat/creature-vitals';
import { applyElementalEffect } from '@/lib/combat/elemental-effects';
import { wizardElementalFor } from '@/lib/characters/wizard-elemental';
import { staffOrbShotOrigin } from '@/lib/combat/staff-orb';
import { engageOnly, disengage } from '@/lib/combat/demogorgon-sentry';
import { GAZE_MAX_STATUES, GAZE_RANGE_M, applyGazePetrify, gazeTargetsInCone } from '@/lib/combat/medusa-gaze';
import {
    STATUE_CRUMBLE_MS, STATUE_NOTE_MS, directHitCrumblesStatue,
    parseStatueDeviceState,
    serializeStatueDeviceState, statueDeviceStorageKey,
} from '@/lib/combat/medusa-statues';
import {
    crumbleCreatureStatue, loadCreatureStatues, recordCreatureStatues,
} from '@/lib/combat/medusa-statues-client';
import { texturePath } from '@/lib/textures/catalog';
import { toggleViewMode } from '@/lib/world/camera-law';
import { FLAME_CUTSCENE_FAILSAFE_MS } from '@/lib/skyscraper/eternal-flame-cutscene';
import { hubRouteForHearth } from '@/lib/skyscraper/tower-directory';
import { LOBBY_SPAWN } from '@/lib/skyscraper/elevator';
import EarthMenu from '@/components/EarthMenu';

// APHRODITE light touch (per directive): icon glyphs on the page-level
// buttons + shared panel texture on the two modal panels. Nothing structural.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder';
const supabase = createClient(supabaseUrl, supabaseKey);

// 🚀 CRASH FIX: Forcing NexusEngine to bypass Server-Side Rendering eliminates the Hydration Black Screen
const NexusEngine = dynamic(() => import("./components/NexusEngine"), { ssr: false });

const ExcaliburScene = dynamic(() => import("./components/ExcaliburScene"), { ssr: false, loading: () => null });
const VortexMirrorScene = dynamic(() => import("./components/VortexMirrorScene"), { ssr: false, loading: () => null });
const OmegaArchScene = dynamic(() => import("./components/OmegaArchScene"), { ssr: false, loading: () => null });
const HermesScene = dynamic(() => import("./components/HermesTerminalScene"), { ssr: false, loading: () => null });
const ApparelScene = dynamic(() => import("./components/ApparelRoomScene"), { ssr: false, loading: () => null }); 
const ColosseumScene = dynamic(() => import("./components/ColosseumScene"), { ssr: false, loading: () => null });
const DeathStarScene = dynamic(() => import("./components/DeathStarScene"), { ssr: false, loading: () => null });
const TridentCutsceneScene = dynamic(() => import("./components/TridentCutsceneScene"), { ssr: false, loading: () => null });

const BillboardScene = dynamic(() => import("./components/BillboardUniverseScene"), { ssr: false, loading: () => null });
const ForestScene = dynamic(() => import("./components/ForestUniverseScene"), { ssr: false, loading: () => null });
const DragonScene = dynamic(() => import("./components/DragonUniverseScene"), { ssr: false, loading: () => null });
const HamunaptraScene = dynamic(() => import("./components/HamunaptraUniverseScene"), { ssr: false, loading: () => null });
const Floor4Game = dynamic(() => import("./components/Floor4"), { ssr: false, loading: () => null });

export default function OmegaTower() {
  // Context-loss guard (fleet rollout 2026-10-15): ONE hook watches all
  // five inline tower Canvases below — freeze on loss, heal on restore,
  // recoverable FEED LOST fallback if a context stays gone.
  const sceneGuard = useSceneContextGuard({ label: 'SKYSCRAPER' });
    const [isMobile, setIsMobile] = useState(true);
    // NO intro (Merlin Dec 20 2026): the old landing gate played an
    // intro video reading JUMANJI under SKYSCRAPER. Gone entirely —
    // no video, no poster, no tap gate; the world loads clean and
    // straight in, controls live from the first frame.
    const hasEntered = true;

    // Spawn (Merlin Dec 28 2026, footage 08:54): DEFAULT
    // SPAWN IS THE LOBBY — Ground, in front of the tower
    // door facing it. Entering the tower (door ring / tap)
    // spawns inside the door facing the elevator, not the
    // far side (engine enterTower / TOWER_SPAWN). Elevator
    // memory no longer moves the spawn on load: a reload
    // always starts in the lobby. The memory record below
    // still updates as the user rides (device + account),
    // and an explicit ?floor=99 link still wins over the
    // lobby default (return from the crown / hub).
    const [currentFloor, setCurrentFloor] = useState(LOBBY_SPAWN.floor);
    const currentFloorRef = useRef(LOBBY_SPAWN.floor);
    currentFloorRef.current = currentFloor;
    const elevatorRestoredRef = useRef(false);
    useEffect(() => {
        const explicit = Number(new URLSearchParams(window.location.search).get('floor'));
        elevatorRestoredRef.current = true;
        if (explicit === 99) setCurrentFloor(99);
    }, []);
    // Save every floor change to elevator memory (device
    // immediately, account debounced by saveAccountSync).
    // The mount run is skipped, so the lobby spawn state
    // itself never overwrites the remembered floor; the
    // record updates once the user actually enters/rides.
    const elevatorSaveArmedRef = useRef(false);
    useEffect(() => {
        if (!elevatorSaveArmedRef.current) { elevatorSaveArmedRef.current = true; return; }
        if (!elevatorRestoredRef.current) return;
        const mem = elevatorMemoryForFloor(currentFloor);
        if (!mem) return;
        try { localStorage.setItem(ELEVATOR_MEMORY_STORAGE_KEY, JSON.stringify(mem)); } catch { /* ignore */ }
        saveAccountSync(ELEVATOR_MEMORY_ACCOUNT_KEY, mem);
    }, [currentFloor]);
    const [animState, setAnimState] = useState('FREE_ROAM');
    // Main elevator (Merlin Dec 25 2026): the directory-chosen
    // god planet. Tapping the centred planet in the FLOOR
    // DIRECTORY rides the elevator to that planet, arriving
    // centre of its platform (god-realm spawn). The choice is
    // remembered for the floor's single omega portal.
    const [chosenGod, setChosenGod] = useState(() => {
        try { return window.sessionStorage.getItem('olympus-chosen-god'); } catch { return null; }
    });
    const [pendingPlanet, setPendingPlanet] = useState(null);
    const pendingRideTimerRef = useRef(null);
    const finishPlanetRide = (planet) => {
        if (pendingRideTimerRef.current) clearTimeout(pendingRideTimerRef.current);
        pendingRideTimerRef.current = null;
        window.location.assign(planet.realmRoute);
    };
    const rideToPlanet = (planet) => {
        setChosenGod(planet.god);
        try { window.sessionStorage.setItem('olympus-chosen-god', planet.god); } catch { /* private */ }
        setPendingPlanet(planet);
        setAnimState('ELEVATOR_MOVING');
        if (pendingRideTimerRef.current) clearTimeout(pendingRideTimerRef.current);
        pendingRideTimerRef.current = setTimeout(() => finishPlanetRide(planet), 2200);
    };
    const [controlMode, setControlMode] = useState('LOOK');

    const [portalUrl, setPortalUrl] = useState(null);
    const [isBackpackOpen, setIsBackpackOpen] = useState(false);
    const [isMapOpen, setIsMapOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    // Walking-backwards choice (Merlin Dec 20 night): default
    // TURN & RUN, BACKPEDAL for users who prefer it. Persisted
    // on device + account preferences bundle when signed in.
    const [backMode, setBackMode] = useState('turn-run');
    useEffect(() => {
        try { setBackMode(normalizeBackMode(localStorage.getItem(BACK_MODE_STORAGE_KEY))); } catch { /* device copy optional */ }
        loadAccountSync('preferences').then((data) => {
            if (data && data.backMode) {
                const m = normalizeBackMode(data.backMode);
                setBackMode(m);
                try { localStorage.setItem(BACK_MODE_STORAGE_KEY, m); } catch { /* ignore */ }
            }
        }).catch(() => {});
    }, []);
    // Backpack ad panel opt-in (Merlin Dec 21): wearer
    // chooses; default OFF shows the Olympus house panel.
    const [backpackAdsOptIn, setBackpackAdsOptIn] = useState(false);
    useEffect(() => {
        try { setBackpackAdsOptIn(backpackAdsOptedIn(localStorage.getItem(BACKPACK_AD_OPT_IN_KEY))); } catch { /* optional */ }
        loadAccountSync('preferences').then((data) => {
            if (data && typeof data.backpackAdsOptIn === 'boolean') setBackpackAdsOptIn(data.backpackAdsOptIn);
        }).catch(() => {});
    }, []);
    const chooseBackpackAds = (on) => {
        setBackpackAdsOptIn(on);
        try { localStorage.setItem(BACKPACK_AD_OPT_IN_KEY, on ? '1' : '0'); } catch { /* ignore */ }
        saveAccountSync('preferences', { backpackAdsOptIn: on });
    };
    const chooseBackMode = (m) => {
        const mode = normalizeBackMode(m);
        setBackMode(mode);
        try { localStorage.setItem(BACK_MODE_STORAGE_KEY, mode); } catch { /* ignore */ }
        saveAccountSync('preferences', { backMode: mode });
    };
    const [isFreeRoam, setIsFreeRoam] = useState(false);
    const [isGhostMode, setIsGhostMode] = useState(false);

    const [isDead, setIsDead] = useState(false);
    const [showRespawnPrompt, setShowRespawnPrompt] = useState(false);
    
    const [isExcaliburUnlocked, setIsExcaliburUnlocked] = useState(false);
    const [showExcaliburModal, setShowExcaliburModal] = useState(false);

    const packRecord = useBackpack();
    // Companions JOIN/dismiss (normal backpack): dinos already
    // 'out' join the formation on entry; JOIN/DISMISS in the pack
    // flips the record and the formation list together.
    const [companions, setCompanions] = useState([]);
    const companionsSeeded = useRef(false);
    useEffect(() => {
        if (companionsSeeded.current || !packRecord || !packRecord.items) return;
        companionsSeeded.current = true;
        setCompanions(packRecord.items.filter((it) => it.kind === 'dino' && it.meta && it.meta.state === 'out'));
    }, [packRecord]);
    const joinCompanion = (item) => {
        updateBackpack((rec) => ({ ...rec, items: setDinoItemState(rec.items || [], dinoIdOf(item), DINO_STATE_OUT, undefined, true) }));
        setCompanions((prev) => prev.some((c) => c.uid === item.uid) ? prev : [...prev, item]);
        const c = document.querySelector('[aria-label="Close backpack"]'); if (c) c.click();
    };
    const dismissCompanion = (item) => {
        updateBackpack((rec) => ({ ...rec, items: setDinoItemState(rec.items || [], dinoIdOf(item), DINO_STATE_PACK, undefined, false) }));
        setCompanions((prev) => prev.filter((c) => c.uid !== item.uid));
    };
    const [tunnelMode, setTunnelMode] = useState(null);
    // Portal transportation: walking through a hall portal
    // engages suck-in video + nano loading, then vortex ride.
    const [transport, setTransport] = useState(null); // {program, phase}
    // Portal/video tunnel FAILSAFE (Dec 22 footage): suck-in
    // video + vortex ride must always finish — if either phase
    // stalls past 25 s, travel engages directly. Never stranded
    // in the tunnel.
    useEffect(() => {
        if (!transport) return undefined;
        const route = transport.program && transport.program.route;
        if (!route) return undefined;
        const t = setTimeout(() => window.location.assign(route), 25000);
        return () => clearTimeout(t);
    }, [transport]);
    const startPortalTransport = (portal) => {
        const program = {
            key: portal.route.replace(/^\//, '').split('/')[0],
            title: portal.name, name: portal.name, route: portal.route,
        };
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) { window.location.assign(portal.route); return; }
        setTransport({ program, phase: 'suck' });
    };
    // Hermes ad click: portal transport, then the advertiser
    // destination (Betty / Muse tracking links, Merlin Dec 21).
    useEffect(() => {
        const onAdPortal = (e) => {
            const d = e.detail || {};
            if (!d.url) return;
            const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (reduced) { window.location.assign(d.url); return; }
            setTransport({ program: { key: 'ad', title: d.name || 'Olympus', name: d.name || 'Olympus', route: d.url }, phase: 'suck' });
        };
        window.addEventListener('olympus:ad-portal', onAdPortal);
        return () => window.removeEventListener('olympus:ad-portal', onAdPortal);
    }, []);
    // Super Speed (underground orb -> backpack -> activate):
    // 20x walking, stacks with Swift/other items, charge drains.
    const ssState = superSpeedState(packRecord ? packRecord.items : []);
    const [ssReadyAt, setSsReadyAt] = useState(0);
    const [ssToast, setSsToast] = useState('');
    const collectSuperSpeedOrb = () => {
        updateBackpack((rec) => ({ ...rec, items: collectSuperSpeed(rec.items || []) }));
        setSsReadyAt(Date.now() + SUPER_SPEED_RESPAWN_MS);
        setSsToast('SUPER SPEED collected — stack charges in your backpack, time adds up');
        setTimeout(() => setSsToast(''), 4500);
    };
    useEffect(() => {
        if (!ssState.active) return undefined;
        const id = setInterval(() => {
            updateBackpack((rec) => ({ ...rec, items: drainSuperSpeed(rec.items || [], 1000) }));
        }, 1000);
        return () => clearInterval(id);
    }, [ssState.active]);
    const speedMult = ssState.mult * speedMultiplier(getPowerups());
    // Universal vitals (Merlin Dec 21): permanent health/shield/
    // stamina/attack upgrade orbs underground, new spot every
    // 30 s, mine 10/day each. First shield grants the shield.
    const vitals = useVitals();
    const collectUpgrade = (type) => {
        const r = collectUpgradeOrb(type);
        const label = UPGRADE_DEFS[type].label;
        if (r.ok) {
            setSsToast(r.firstShield
                ? `SHIELD granted — permanent shield online (${r.minedToday}/10 today)`
                : `${label} UP permanent — level ${r.level} (${r.minedToday}/10 today, ${r.remainingToday} left)`);
        } else if (r.reason === 'daily-cap') {
            setSsToast(`${label} UP — 10/10 mined today, back tomorrow`);
        } else if (r.reason === 'attack-cap') {
            setSsToast('ATTACK UP — permanent +100% cap reached');
        }
        setTimeout(() => setSsToast(''), 4500);
        return r;
    };
    // Exhaustion (derived): tired legs walk at 0.6x until stamina
    // recovers — Super Speed itself is never nerfed.
    const effectiveSpeedMult = vitals.exhausted && !ssState.active ? speedMult * 0.6 : speedMult;
    // Lightcycle underground red light (Merlin Dec 21): entering
    // underground turns it red 10 minutes, then normal. Persisted
    // expiry + underground flag in localStorage (session/realm
    // reloads keep the same clock, never retrigger by reloading).
    const [redState, setRedState] = useState({ until: 0, underground: false, red: false, remainingMs: 0 });
    useEffect(() => {
        let stored = { until: 0, underground: false };
        try { stored = { ...stored, ...JSON.parse(window.localStorage.getItem(LIGHTCYCLE_RED_STORAGE_KEY) || '{}') }; } catch { /* fresh */ }
        let cur = stored;
        const tick = () => {
            const es = engineStateRef.current || {};
            const underground = currentFloor === 0 && (isGhostMode || (es.y != null && es.y < -500));
            const next = stepLightcycleRed(cur, underground, Date.now());
            if (next.until !== cur.until || next.underground !== cur.underground) {
                try { window.localStorage.setItem(LIGHTCYCLE_RED_STORAGE_KEY, JSON.stringify({ until: next.until, underground: next.underground })); } catch { /* private mode */ }
            }
            cur = next;
            setRedState((prev) => (prev.red === next.red && Math.abs(prev.remainingMs - next.remainingMs) < 900 ? prev : next));
        };
        tick();
        const id = setInterval(tick, 500);
        return () => clearInterval(id);
    }, [currentFloor, isGhostMode]);
    // WAVE 2: the walker's character pick (the shared controls
    // core's CHARACTER orb reports the effective pick — surface
    // override > profile character — via onCharacterPick, and
    // NexusEngine embodies it; undefined until the picker does).
    // Declared BEFORE the combat block: onFire and the combat-visual
    // effect dependency array read walkerPick during render — when
    // this declaration sat below them, the dep array hit the TDZ
    // ("Cannot access 'e4' before initialization") and crashed the
    // landing page on every load (Dec 20 2026 night).
    const [walkerPick, setWalkerPick] = useState(undefined);

    // Shared controls (camera+bike round): the fixed joystick feeds
    // joyRef, the JUMP orb sets jumpRef, and NexusEngine reads both.
    // Also above combat: onJump closes over jumpRef.
    const joyRef = useRef({ x: 0, y: 0 });
    const jumpRef = useRef(false);
    // Stable camera (Dec 21): third person default, 1ST/3RD
    // toggle orb in shared ControlsCore. Eternal Flame
    // cutscene state + SKIP + failsafe (never trapped).
    const [viewMode, setViewMode] = useState('third');
    const [flameCutscene, setFlameCutscene] = useState(null);
    // Earth menu (Merlin Dec 29 2026): plaza Earth opens it where
    // you stand — Earth versions, other planets, moons, solar
    // creation (shared with the hub). Flame still goes to /hub.
    const [showEarthMenu, setShowEarthMenu] = useState(false);
    const startFlameCutscene = (hearth) => {
        setFlameCutscene((cur) => cur || { hearth: hearth === 'crown' ? 'crown' : 'ground', startedAt: Date.now(), skip: false });
    };
    const flameTransport = (hearth) => { window.location.assign(hubRouteForHearth(hearth)); };
    useEffect(() => {
        if (!flameCutscene) return undefined;
        // FAILSAFE: whatever the engine does, transport fires.
        const t = setTimeout(() => flameTransport(flameCutscene.hearth), FLAME_CUTSCENE_FAILSAFE_MS);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flameCutscene && flameCutscene.startedAt]);
    // Combat: martial arts unarmed, built-in 200% strike,
    // ranged boom, weapons handling/stowing taught in HUD.
    const engineStateRef = useRef({ x: LOBBY_SPAWN.player[0], y: LOBBY_SPAWN.player[1], z: LOBBY_SPAWN.player[2], heading: LOBBY_SPAWN.yaw, floor: LOBBY_SPAWN.floor });
    const combatVisualRef = useRef({ on: false, weaponClass: 'unarmed', offhandClass: null, strikeHand: 'main', strikeStep: 0, strikeAt: 0, limb: null });
    const strikeStepRef = useRef(0);
    const comboRef = useRef({ streak: 0, lastHitAt: 0 });
    const [comboHud, setComboHud] = useState(null);
    const comboHudTimerRef = useRef(null);
    // Burn kill message: shows a couple of seconds, then clears
    // itself (Merlin, Dec 28) — CHAIN_BURN_MESSAGE_MS, and only
    // clears if it is still the burn line showing.
    const showChainBurnHud = (text) => {
        setComboHud(text);
        if (comboHudTimerRef.current) clearTimeout(comboHudTimerRef.current);
        comboHudTimerRef.current = setTimeout(() => {
            setComboHud((cur) => (cur === text ? null : cur));
        }, CHAIN_BURN_MESSAGE_MS);
    };
    // Training creatures are actual Hawkins Demogorgons (Merlin
    // Dec 21), creature-law pools, respawn 20 s after death.
    // Sentry law: idle at post unless the user engages THAT one;
    // only the engaged one fights; death -> respawn sentry.
    const [dummies, setDummies] = useState(() => [
        // Spread out away from spawn/flame/entrance (Merlin
        // Dec 21) — training ground, not the doorway.
        { id: 'demogorgon-1', pos: [30, -478.3, 96] },
        { id: 'demogorgon-2', pos: [-36, -478.3, 82] },
        { id: 'demogorgon-3', pos: [38, -478.3, 54] },
    ].map((d) => ({ ...d, name: 'Demogorgon', engaged: false, ...creatureVitalsFor({ species: 'demogorgon' }), respawnAt: 0 })));
    const dummiesRef = useRef(dummies); dummiesRef.current = dummies;
    // Persistent statues (Merlin, Dec 28): a petrified
    // Demogorgon stands across sessions, for everyone, until
    // a player's direct hit crumbles it (pieces 3 s, then
    // gone). Account record via /api/medusa/creature-statues
    // (the persist SQL ran Dec 28 2026); signed out / offline,
    // statues stand on this device only and the note below
    // says so plainly — then clears itself, never sitting
    // over the realm (Merlin, Dec 28 evening).
    const [statueNote, setStatueNote] = useState(null);
    useEffect(() => {
        if (!statueNote) return undefined;
        const timer = setTimeout(() => setStatueNote(null), STATUE_NOTE_MS);
        return () => clearTimeout(timer);
    }, [statueNote]);
    const statueDeviceRef = useRef({ statues: [], crumbledIds: [] });
    const statueToken = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            return session?.access_token || null;
        } catch { return null; }
    };
    const persistStatueDevice = (device) => {
        statueDeviceRef.current = device;
        try {
            localStorage.setItem(
                statueDeviceStorageKey('skyscraper'),
                serializeStatueDeviceState(device));
        } catch { /* device copy optional */ }
    };
    useEffect(() => {
        let cancelled = false;
        let device = { statues: [], crumbledIds: [] };
        try {
            device = parseStatueDeviceState(
                localStorage.getItem(statueDeviceStorageKey('skyscraper')));
        } catch { /* device copy optional */ }
        statueDeviceRef.current = device;
        loadCreatureStatues({
            realm: 'skyscraper', getToken: statueToken, device,
        }).then((result) => {
            if (result.device) persistStatueDevice(result.device);
            if (cancelled || !result.statues.length) return;
            if (result.note) setStatueNote(result.note);
            setDummies((prev) => {
                const known = new Set(prev.map((d) => d.statueId).filter(Boolean));
                const standing = result.statues
                    .filter((st) => !known.has(st.id))
                    .map((st) => ({ ...st, id: `statue-${st.id}`, statueId: st.id }));
                return standing.length ? [...prev, ...standing] : prev;
            });
        }).catch(() => { /* statues load next entry */ });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    // Elemental effects tick (Merlin Dec 23 2026): poison slowly
    // takes health, fire burns, acid melts — venom/burn ticks
    // land here twice a second; a drain kill respawns sentry.
    useEffect(() => {
        const id = setInterval(() => {
            const now = Date.now();
            let changed = false;
            const next = dummiesRef.current.map((d) => {
                if (d.hp <= 0 || !d.elementalEffects
                    || !Object.keys(d.elementalEffects).length) return d;
                const copy = { ...d, elementalEffects: { ...d.elementalEffects } };
                tickCreature(copy, 0.5, now);
                if (copy.hp !== d.hp || copy.dead !== d.dead
                    || Object.keys(copy.elementalEffects).length
                        !== Object.keys(d.elementalEffects).length) {
                    changed = true;
                    if (copy.dead && !d.dead) {
                        recordSoulArrival({ kind: 'demogorgon', name: 'Demogorgon', origin: 'skyscraper', diedAt: now });
                        setTimeout(() => setDummies((prev) => disengage(prev.map((x) => x.id === copy.id
                            ? { ...x, ...respawnCreature({ ...x }) } : x), copy.id)), 20000);
                    }
                    return copy;
                }
                return d;
            });
            if (changed) setDummies(next);
        }, 500);
        return () => clearInterval(id);
    }, []);
    const [strikeEffects, setStrikeEffects] = useState([]);
    const fxSeq = useRef(0);
    const pushFx = (fx) => {
        const id = ++fxSeq.current;
        setStrikeEffects((prev) => [...prev.slice(-5), { ...fx, id, at: Date.now() }]);
        setTimeout(() => setStrikeEffects((prev) => prev.filter((f) => f.id !== id)), 420);
    };
    // Martial impact sound (Merlin Dec 29, good force):
    // synthesized thud/whoosh, no asset, quiet + short.
    const impactAudioRef = useRef(null);
    const playImpactSound = (sound) => {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC || !sound) return;
            if (!impactAudioRef.current) impactAudioRef.current = new AC();
            const ac = impactAudioRef.current;
            if (ac.state === 'suspended') ac.resume();
            const osc = ac.createOscillator(); const gain = ac.createGain();
            osc.type = sound.kind === 'whoosh' ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(sound.freqHz, ac.currentTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, sound.freqHz * 0.45), ac.currentTime + sound.seconds);
            gain.gain.setValueAtTime(sound.gain, ac.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + sound.seconds);
            osc.connect(gain); gain.connect(ac.destination);
            osc.start(); osc.stop(ac.currentTime + sound.seconds);
        } catch { /* sound never blocks a strike */ }
    };
    // Target lock frame (Merlin Dec 23 2026): live
    // Demogorgon positions + camera yaw from the engine;
    // sentinel dragons lockable but invulnerable, named.
    // Registered as the realm provider so NexusEngine reads
    // fresh candidate positions per frame for the camera lean.
    const lockFrameFn = () => {
            const es = engineStateRef.current || {};
            const candidates = dummiesRef.current.filter((d) => d.hp > 0 && !d.petrified).map((d) => {
                const live = (es.demogorgons || []).find((g) => g.id === d.id);
                return {
                    id: d.id, name: 'Demogorgon',
                    pos: live ? live.pos : d.pos,
                    hp: d.hp, maxHp: d.maxHp, heightM: 2.4,
                };
            });
            for (const dr of es.dragons || []) {
                candidates.push({
                    id: dr.id, name: `${dr.name || 'Sentinel dragon'} (invulnerable)`,
                    pos: dr.pos, heightM: 6, lockable: true, invulnerable: true,
                });
            }
            return {
                player: { x: es.x || 0, y: es.y || 0, z: es.z || 0 },
                eye: { x: es.x || 0, y: (es.y || 0) + 1.6, z: es.z || 0 },
                cameraYaw: es.cameraYaw ?? es.heading ?? 0,
                candidates,
            };
    };
    useEffect(() => registerTargetProvider('skyscraper', lockFrameFn), []);
    // FLAMING CHAIN HELD (Merlin, Dec 27 2026 recording): the
    // chain equips from PACK as the held weapon; ATTACK/FIRE
    // (the CHAIN orb in combat) throws it through the ONE shared
    // throw hook — wrap 3 turns + hold, next press pulls, burns
    // to ash + Lake of Fire, retracts. Targets: the training
    // Demogorgons (live engine positions). ChainFx renders in
    // NexusEngine at the plaza ground offset.
    const chainThrow = useChainThrow({
        getPlayer: () => {
            const es = engineStateRef.current || {};
            return { x: es.x || 0, z: es.z || 0, yaw: es.heading || 0 };
        },
        getFoes: () => [],
        getDamned: () => {
            const es = engineStateRef.current || {};
            return dummiesRef.current.filter((d) => d.hp > 0).map((d) => {
                const live = (es.demogorgons || []).find((g) => g.id === d.id);
                const px = live ? live.pos[0] : d.pos[0];
                const pz = live ? live.pos[2] : d.pos[2];
                return { id: d.id, x: px, z: pz, label: 'Demogorgon' };
            });
        },
        onHits: (found) => {
            const ids = found.map((f) => f.target.id).filter(Boolean);
            if (!ids.length) return;
            recordSoulArrival({ kind: 'demogorgon', name: 'Demogorgon', origin: 'skyscraper', diedAt: Date.now() });
            showChainBurnHud('🔥 The chain burns it to ash — Lake of Fire.');
            setDummies((prev) => prev.map((d) => (ids.includes(d.id)
                ? { ...d, hp: 0, shield: 0, dead: true, engaged: false }
                : d)));
            ids.forEach((id) => {
                setTimeout(() => setDummies((prev) => disengage(prev.map((x) => x.id === id
                    ? { ...x, ...respawnCreature({ ...x }) } : x), id)), 20000);
            });
        },
    });
    const chainThrowRef = useRef(chainThrow);
    chainThrowRef.current = chainThrow;
    const combat = useCombatMode({
        realm: 'skyscraper',
        statueMode: 'host', // Demogorgon statues wired above
        canFire: () => animState === 'FREE_ROAM',
        getLockFrame: lockFrameFn,
        onJump: () => { jumpRef.current = true; },
        onFire: (profile, aiming, entry) => {
            const es = engineStateRef.current;
            // Chain held: ATTACK throws/pulls the chain itself —
            // never a generic swing (Merlin Dec 27).
            if (entry && entry.kind === 'flaming-chain') {
                const ct = chainThrowRef.current;
                if (ct.wrapped) {
                    ct.pullChain();
                    return { hit: true, damage: 0, killed: true };
                }
                ct.throwChain().then((res) => {
                    if (res.ok) setComboHud('🔥 Wrapped — ATTACK again to pull and burn.');
                    else if (res.reason === 'no-target') setComboHud('🔥 No target in the chain’s reach — face one within 300 m.');
                    else if (res.reason === 'no-chain') setComboHud('🔥 You do not hold the Flaming Chain — beat the Rider first.');
                });
                strikeStepRef.current += 1;
                // Free-hand deployment (Merlin, Dec 28): the chain
                // leaves the LEFT hand; the primary weapon class /
                // right hand are untouched (no chain model parked
                // in the main hand).
                combatVisualRef.current = { ...combatVisualRef.current, strikeAt: Date.now(), limb: 'left-hand', strikeHand: 'off', strikeStep: strikeStepRef.current };
                return { hit: false, damage: 0 };
            }
            // Medusa's gaze held/active (Merlin Dec 28): petrify
            // IS the attack — never the generic strike below.
            // That fall-through was the footage bug: profile
            // damage is 0 by law, so the Demogorgon kept its
            // health bar, got ENGAGED by the 0-damage hit, and
            // fought on. Now: stone statue where it fell,
            // lifeless, no health bar, no respawn timer; its
            // soul goes to the Land of the Dead once.
            if ((entry && entry.kind === 'medusa-head') || profile.medusa) {
                const foes = dummiesRef.current.map((d) => {
                    const live = (es.demogorgons || []).find((g) => g.id === d.id);
                    return {
                        ...d,
                        x: live ? live.pos[0] : d.pos[0],
                        z: live ? live.pos[2] : d.pos[2],
                        livePos: live ? live.pos : d.pos,
                        liveHeading: live && Number.isFinite(live.heading) ? live.heading : null,
                    };
                });
                // Up to five statues one hit (Merlin, Dec 28):
                // the locked target counts first inside the
                // 300 m gaze range, then the nearest living
                // foes in the cone fill the rest.
                const lockedId = profile.targetLock && profile.targetLock.id;
                const locked = lockedId
                    ? foes.find((f) => f.id === lockedId && f.hp > 0 && !f.petrified
                        && Math.hypot(f.x - es.x, f.z - es.z) <= GAZE_RANGE_M)
                    : null;
                const cone = gazeTargetsInCone(
                    es.x, es.z, es.heading,
                    locked ? foes.filter((f) => f.id !== locked.id) : foes,
                    GAZE_MAX_STATUES - (locked ? 1 : 0));
                const targets = locked ? [locked, ...cone] : cone;
                strikeStepRef.current += 1;
                combatVisualRef.current = { ...combatVisualRef.current, on: true, weaponClass: 'medusa', strikeAt: Date.now(), limb: 'right-hand', strikeHand: 'main', strikeStep: strikeStepRef.current };
                if (!targets.length) {
                    setComboHud('🐍 The gaze finds no living foe in front of you.');
                    return { hit: false, damage: 0, petrified: false };
                }
                const positions = {};
                for (const t of targets) positions[t.id] = { pos: t.livePos, heading: t.liveHeading };
                const result = applyGazePetrify(
                    dummiesRef.current, targets.map((t) => t.id),
                    { nowMs: Date.now(), positions });
                if (!result.petrifiedIds.length) {
                    setComboHud('🐍 The gaze finds no living foe in front of you.');
                    return { hit: false, damage: 0, petrified: false };
                }
                dummiesRef.current = result.list;
                setDummies(result.list);
                // Stand them for everyone (Merlin, Dec 28):
                // record each statue server-side; device-only
                // fallback is labelled, never silent.
                recordCreatureStatues({
                    realm: 'skyscraper',
                    statues: targets.map((t) => ({
                        creatureKind: 'demogorgon', name: 'Demogorgon',
                        pos: t.livePos, heading: t.liveHeading,
                    })),
                    getToken: statueToken,
                    device: statueDeviceRef.current,
                }).then((recorded) => {
                    if (recorded.device) persistStatueDevice(recorded.device);
                    setStatueNote(recorded.note);
                    if (!recorded.statues.length) return;
                    setDummies((prev) => prev.map((d) => {
                        const i = result.petrifiedIds.indexOf(d.id);
                        return i >= 0 && recorded.statues[i]
                            ? { ...d, statueId: recorded.statues[i].id } : d;
                    }));
                }).catch(() => { /* statue stands this session */ });
                for (const id of result.petrifiedIds) {
                    recordSoulArrival({ kind: 'demogorgon', name: 'Demogorgon', origin: 'skyscraper', diedAt: Date.now() });
                }
                setComboHud(result.petrifiedIds.length > 1
                    ? `🐍 ${result.petrifiedIds.length} turned to stone — the statues stand lifeless where they fell.`
                    : '🐍 Turned to stone — the statue stands lifeless where it fell.');
                const t0 = targets[0];
                pushFx({ from: [es.x, es.y + 1.45, es.z], to: [t0.x, (t0.livePos[1] || es.y) + 1.4, t0.z], boom: false, color: '#7ee787' });
                return { hit: true, damage: 0, killed: true, petrified: true, petrifiedIds: result.petrifiedIds };
            }
            const handling = handlingProfile(entry, walkerPick);
            const builtin = handling.builtin || builtinWeaponFor(walkerPick);
            const unarmed = !entry;
            // Range/cone: martial reach, built-in reach, else weapon.
            const rangeM = unarmed ? (builtin && isBuiltinStrike({ streak: comboRef.current.streak + 1, aiming }) ? builtin.rangeM : 3.2)
                : (profile.range || 3.2);
            const fwd = { x: -Math.sin(es.heading), z: -Math.cos(es.heading) };
            let best = null;
            // Target lock wins the pick: the locked Demogorgon
            // is struck inside weapon range even outside the
            // facing cone — the character turns to it (the
            // engine eases heading/camera to the lock).
            const lockedId = profile.targetLock && profile.targetLock.id;
            if (lockedId) {
                const d = dummiesRef.current.find((x) => x.id === lockedId && x.hp > 0);
                if (d) {
                    const live = (es.demogorgons || []).find((g) => g.id === d.id);
                    const px = live ? live.pos[0] : d.pos[0], pz = live ? live.pos[2] : d.pos[2];
                    const dist = Math.hypot(px - es.x, pz - es.z);
                    if (dist <= rangeM) best = { d, dist, locked: true };
                }
            }
            for (const d of dummiesRef.current) {
                if (best) break;
                if (d.hp <= 0) continue;
                // Live engine position (engaged one moves), home post fallback.
                const live = (es.demogorgons || []).find((g) => g.id === d.id);
                const px = live ? live.pos[0] : d.pos[0], pz = live ? live.pos[2] : d.pos[2];
                const dx = px - es.x, dz = pz - es.z;
                const dist = Math.hypot(dx, dz);
                if (dist > rangeM) continue;
                const dot = dist < 0.01 ? 1 : (dx * fwd.x + dz * fwd.z) / dist;
                if (isProjectileClass(handling.weaponClass)) {
                    // Shot hits where aiming: centre within 1.1 m of
                    // the crosshair ray (derived body radius).
                    const liveY = live && Array.isArray(live.pos) ? live.pos[1] : d.pos[1];
                    const rc = aimRayClosest({ x: es.x, y: es.y + 1.6, z: es.z },
                        Number.isFinite(es.cameraYaw) ? es.cameraYaw : es.heading,
                        Number.isFinite(es.cameraPitch) ? es.cameraPitch : 0,
                        { x: px, y: liveY + 1.4, z: pz });
                    if (rc.along <= 0 || rc.miss > 1.1) continue;
                    if (!best || rc.along < best.dist) best = { d, dist: rc.along };
                    continue;
                }
                if (dot < 0.55) continue;
                if (!best || dist < best.dist) best = { d, dist };
            }
            // Barrel/bow tip, not chest centre (Dec 28): right-hand
            // carry + class muzzle offset, heading-true.
            // Aim truth (Dec 29): direction is the CAMERA crosshair
            // ray (yaw+pitch, ADS and hip); origin is the actual
            // drawn barrel tip the engine publishes, analytic
            // muzzle only as first-frame fallback.
            const aimYaw = Number.isFinite(es.cameraYaw) ? es.cameraYaw : es.heading;
            const aimPitch = Number.isFinite(es.cameraPitch) ? es.cameraPitch : 0;
            const muzzle = (Array.isArray(es.muzzleWorld) && es.muzzleClass === handling.weaponClass)
                ? { x: es.muzzleWorld[0], y: es.muzzleWorld[1], z: es.muzzleWorld[2] }
                : muzzleWorldOrigin({ player: { x: es.x, y: es.y, z: es.z }, yaw: aimYaw, pitch: aimPitch, weaponClass: handling.weaponClass });
            // Elemental orbs shoot FROM the head of the
            // wizard's staff itself (Merlin Dec 28 late): the
            // engine publishes the seated orb slot's world
            // position every frame; the generic muzzle is
            // only the first-frame fallback.
            const staffOrbShot = !!(profile.elemental && profile.elemental.staffOrb);
            const from = staffOrbShot
                ? staffOrbShotOrigin(es.staffHead, [muzzle.x, muzzle.y, muzzle.z])
                : [muzzle.x, muzzle.y, muzzle.z];
            // Straight out barrel/staff head along aim (Dec 29
            // late): origin + aim x distance, no convergence bend.
            const shotTo = (distanceM) => { const p = straightShotEndpoint({ muzzle: { x: from[0], y: from[1], z: from[2] }, yaw: aimYaw, pitch: aimPitch, distanceM }); return [p.x, p.y, p.z]; };
            // Statue crumble (Merlin, Dec 28): ONLY a player's
            // direct hit — this attack's own target pick
            // landing on the statue, nearer than any living
            // foe it would hit. Misses and area/splash never
            // crumble one. Pieces stay on the ground exactly
            // STATUE_CRUMBLE_MS, then disappear; the server
            // crumble record is written at the hit so the
            // statue stays gone across sessions.
            let statueBest = null;
            for (const d of dummiesRef.current) {
                if (!d.petrified || d.crumblingAtMs) continue;
                const sp = Array.isArray(d.statuePos) ? d.statuePos : d.pos;
                const dx = sp[0] - es.x, dz = sp[2] - es.z;
                const dist = Math.hypot(dx, dz);
                if (dist > rangeM) continue;
                const dot = dist < 0.01 ? 1 : (dx * fwd.x + dz * fwd.z) / dist;
                if (dot < 0.55) continue;
                if (!statueBest || dist < statueBest.dist) statueBest = { d, dist, sp };
            }
            if (statueBest && (!best || statueBest.dist < best.dist)
                && directHitCrumblesStatue({
                    hit: true, direct: true,
                    aoe: profile.aoe, splash: profile.splash,
                    attackerKind: 'player',
                })) {
                const target = statueBest.d;
                const crumblingAtMs = Date.now();
                comboRef.current = nextCombo(comboRef.current, true);
                setComboHud('🗿 Direct hit — the statue crumbles into pieces.');
                setDummies((prev) => prev.map((d) => (d.id === target.id
                    ? { ...d, crumblingAtMs } : d)));
                setTimeout(() => setDummies((prev) => prev.filter(
                    (d) => d.id !== target.id)), STATUE_CRUMBLE_MS);
                if (target.statueId) {
                    crumbleCreatureStatue({
                        id: target.statueId, getToken: statueToken,
                        device: statueDeviceRef.current,
                    }).then((crumbled) => {
                        if (crumbled.device) persistStatueDevice(crumbled.device);
                        if (crumbled.note) setStatueNote(crumbled.note);
                    }).catch(() => { /* tombstone next entry */ });
                }
                pushFx({ from, to: isProjectileClass(handling.weaponClass) ? shotTo(statueBest.dist) : [statueBest.sp[0], statueBest.sp[1] + 1.2, statueBest.sp[2]], boom: false, bullet: ['firearm','native'].includes(handling.weaponClass), arrow: handling.weaponClass === 'bow', color: '#cfd2d8' });
                strikeStepRef.current += 1;
                combatVisualRef.current = { ...combatVisualRef.current, on: true, weaponClass: handling.weaponClass, strikeAt: Date.now(), limb: 'right-hand', strikeHand: profile.strikeHand || 'main', strikeStep: strikeStepRef.current };
                return { hit: true, damage: 0, killed: true, crumbled: true, statueId: target.statueId || null };
            }
            // Sentinel dragons are INVULNERABLE (Merlin): a strike
            // that lands on one does zero, says so, never counts.
            if (!best && Array.isArray(es.dragons)) {
                for (const dr of es.dragons) {
                    const dx = dr.pos[0] - es.x, dz = dr.pos[2] - es.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist > Math.max(rangeM, 7)) continue;
                    const dot = dist < 0.01 ? 1 : (dx * fwd.x + dz * fwd.z) / dist;
                    if (dot < 0.55) continue;
                    const verdict = damageDragonSentinel(dr, profile.damage || 20);
                    setComboHud(verdict.reason);
                    pushFx({ from, to: isProjectileClass(handling.weaponClass) ? shotTo(dist) : [dr.pos[0], dr.pos[1] + 2.2, dr.pos[2]], boom: handling.boom, bullet: ['firearm','native'].includes(handling.weaponClass), arrow: handling.weaponClass === 'bow', color: '#7df9ff' });
                    return { hit: false, damage: 0, invulnerable: true };
                }
            }
            if (!best) {
                comboRef.current = nextCombo(comboRef.current, false);
                setComboHud(null);
                if (handling.boom || staffOrbShot || (builtin && builtin.kind === 'ranged')) {
                    pushFx({ from, to: shotTo(Math.min(rangeM, 24)), boom: true, bullet: ['firearm','native'].includes(handling.weaponClass) && !staffOrbShot, arrow: handling.weaponClass === 'bow' && !staffOrbShot, orb: staffOrbShot, element: staffOrbShot ? profile.elemental.element : null, color: staffOrbShot ? profile.elemental.color : '#ffb35c' });
                }
                strikeStepRef.current += 1;
                combatVisualRef.current = { ...combatVisualRef.current, on: true, weaponClass: handling.weaponClass, strikeAt: Date.now(), limb: 'right-hand', strikeHand: profile.strikeHand || 'main', strikeStep: strikeStepRef.current };
                return { hit: false };
            }
            let damage; let label; let limb = 'right-hand'; let boom = handling.boom;
            let martialMove = null; let impact = null;
            if (unarmed) {
                const combo = nextCombo(comboRef.current, true);
                comboRef.current = combo;
                const tech = martialTechniqueFor(walkerPick, combo.streak);
                martialMove = tech.id;
                impact = martialImpact(tech.id, { hit: true, streak: combo.streak });
                if (builtin && isBuiltinStrike({ streak: combo.streak, aiming })) {
                    damage = builtinStrikeDamage(20);
                    label = `${builtin.label} · 200%`;
                    limb = builtin.part.includes('tail') ? 'right-leg' : 'right-hand';
                    boom = builtin.kind === 'ranged';
                } else {
                    damage = Math.max(1, Math.round(20 * combo.mult * impact.forceFactor));
                    label = `${tech.label} · combo x${combo.streak} · ${Math.round(combo.mult * 100)}%`;
                    limb = tech.limb;
                }
                playImpactSound(impact.sound);
                setComboHud(label);
            } else {
                damage = Math.round(profile.damage || 0);
                // One-weapon law (Merlin correction Dec 22): the
                // equipped weapon alone is held; Yoda's staff only
                // when nothing is equipped (staff OR saber).
                const freeHand = freeHandFor({ characterId: walkerPick, equippedUid: entry ? entry.uid : null, mainClass: handling.weaponClass });
                label = freeHand && freeHand.kind === 'staff'
                  ? `Staff: ${staffCombatFormFor(strikeStepRef.current).replace(/-/g, ' ')}`
                  : handling.teach;
                setComboHud(label);
            }
            const verdict = damageCreature(best.d, damage); // shield first
            // Wizard elemental cast (Merlin Dec 23 2026): any
            // weapon lands the element's configured effect —
            // poison venom slowly drains health from here.
            if (!verdict.dead && profile.elemental) {
                applyElementalEffect(best.d, profile.elemental.element, {
                    hitDamage: profile.elementalDamage || damage,
                    sourceId: profile.elemental.characterId,
                });
                if (profile.elemental.secondaryElement) {
                    applyElementalEffect(best.d, profile.elemental.secondaryElement, {
                        hitDamage: profile.secondaryElementalDamage || 0,
                        sourceId: profile.elemental.characterId,
                        strength: profile.elemental.secondaryEffectStrength,
                    });
                }
                label = `${label} · ${profile.elemental.icon} ${profile.elemental.effect.label}`;
                setComboHud(label);
                boom = boom || !!profile.elemental.staffOrb;
            }
            const killed = verdict.dead;
            if (killed) {
                recordSoulArrival({ kind: 'demogorgon', name: 'Demogorgon', origin: 'skyscraper', diedAt: Date.now() });
                // Death clears engagement; respawn stands sentry.
                setTimeout(() => setDummies((prev) => disengage(prev.map((d) => d.id === best.d.id
                    ? { ...d, ...respawnCreature({ ...d }) } : d), best.d.id)), 20000);
            }
            // Engaging this one wakes ONLY this one; others stay sentry.
            setDummies((prev) => engageOnly(
                prev.map((d) => {
                    if (d.id !== best.d.id) return d;
                    const struck = { ...best.d };
                    if (impact && !killed) {
                        struck.pos = [struck.pos[0] + fwd.x * impact.knockbackM,
                            struck.pos[1], struck.pos[2] + fwd.z * impact.knockbackM];
                        struck.staggerUntil = Date.now() + impact.staggerMs;
                        struck.hitstopMs = impact.hitstopMs;
                    }
                    return struck;
                }),
                killed ? null : best.d.id));
            pushFx({ from, to: isProjectileClass(handling.weaponClass) ? shotTo(best.dist) : [best.d.pos[0], best.d.pos[1] + 1.4, best.d.pos[2]], boom, bullet: ['firearm','native'].includes(handling.weaponClass) && !profile.elemental, arrow: handling.weaponClass === 'bow' && !staffOrbShot, orb: staffOrbShot, element: staffOrbShot ? profile.elemental.element : null, color: profile.elemental ? profile.elemental.color : (boom ? '#ffb35c' : '#ffd76a') });
            strikeStepRef.current += 1;
            combatVisualRef.current = { ...combatVisualRef.current, on: true, weaponClass: handling.weaponClass, strikeAt: Date.now(), limb, martialMove, impact, spearStep: strikeStepRef.current, strikeHand: profile.strikeHand || 'main', strikeStep: strikeStepRef.current, element: profile.elemental ? profile.elemental.element : combatVisualRef.current.element };
            return { hit: true, damage, killed };
        },
    });
    useEffect(() => {
        const handling = handlingProfile(combat.entry, walkerPick);
        const freeHand = freeHandFor({ characterId: walkerPick, equippedUid: combat.entry ? combat.entry.uid : null, mainClass: handling.weaponClass });
        // Elemental staff orb (Merlin Dec 28 late): the orb on
        // the staff wears the embodied wizard's primary element
        // (wrap + effect in the engine); non-wizards dormant.
        const wiz = wizardElementalFor(walkerPick);
        combatVisualRef.current = { ...combatVisualRef.current, on: combat.combatOn, weaponClass: handling.weaponClass, offhandClass: null, staffHeld: !!(freeHand && freeHand.kind === 'staff'), element: wiz ? wiz.primary : null, secondaryElement: wiz ? wiz.secondary : null };
    }, [combat.combatOn, combat.entry, combat.weapons, walkerPick]);
    const [activePlot, setActivePlot] = useState(null); 
    const [showMilesModal, setShowMilesModal] = useState(false);
    const [inMilesRoom, setInMilesRoom] = useState(false);
    
    const [showRestrictedModal, setShowRestrictedModal] = useState(false);
    // Restricted Sector gate (Merlin Dec 28, 2026): only the
    // olympiannexus@gmail.com account passes — that account is the
    // gate, no passcode. The check is server-verified
    // (/api/skyscraper/restricted-gate); this page only asks.
    const [restrictedStatus, setRestrictedStatus] = useState('');
    const [restrictedChecking, setRestrictedChecking] = useState(false);
    const requestRestrictedAccess = async () => {
        if (restrictedChecking) return;
        setRestrictedChecking(true);
        setRestrictedStatus('Checking your account…');
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const token = session?.access_token || '';
            if (!token) {
                setRestrictedStatus('Sign in with the olympiannexus@gmail.com account to pass.');
                setShowRestrictedModal(true);
                return;
            }
            const res = await fetch('/api/skyscraper/restricted-gate', {
                headers: { Authorization: `Bearer ${token}` },
            });
            const body = await res.json().catch(() => ({}));
            if (res.ok && body.ok) {
                setIsGhostMode(true);
                setShowRestrictedModal(false);
                setRestrictedStatus('');
            } else if (body.code === 'not_gate_account') {
                setRestrictedStatus('This account cannot pass. Only olympiannexus@gmail.com opens this door.');
                setShowRestrictedModal(true);
            } else {
                setRestrictedStatus('Sign in with the olympiannexus@gmail.com account to pass.');
                setShowRestrictedModal(true);
            }
        } catch {
            setRestrictedStatus('The gate could not be checked. Try again.');
            setShowRestrictedModal(true);
        } finally {
            setRestrictedChecking(false);
        }
    };
    
    const [user, setUser] = useState(null);
    const [showAuthModal, setShowAuthModal] = useState(false);


    // Thanos snap (Merlin Dec 20 night): gauntlet SNAP orb when
    // the walker is Thanos — half the characters in this world
    // dust, soul heat 40/10 still rules (excess protected,
    // zero allowance fizzles, 40th kill = Omega Fury).
    const thanosSnap = useThanosSnap({
        walkerPick, dummies, setDummies, companions,
        dismissCompanion, engineStateRef, combatVisualRef, pushFx,
    });

    // Omega Fury -> Sentinel dragons (Merlin Dec 20 night):
    // 40 kills / 10 min wakes the ARES agents; the Mordor
    // dragons hunt by fastest physical route, kill ONLY the
    // target, and the kill sends them to hell (ghost chain +
    // Lake of Fire dispatch, fury clears only on that kill).
    const [furyHunt, setFuryHunt] = useState(false);
    const [jumpStreak, setJumpStreak] = useState(0);
    const [furyBanner, setFuryBanner] = useState('');
    useEffect(() => {
        const check = () => {
            try {
                const st = loadSoulControlState();
                const fury = furyFor(st);
                setFuryHunt(Boolean(fury.active));
                if (fury.active) {
                    setFuryBanner(`OMEGA FURY · ${fury.windowCount}/40 — SENTINEL DRAGONS DISPATCHED`);
                }
            } catch { /* soul state optional */ }
        };
        check();
        const id = setInterval(check, 1000);
        return () => clearInterval(id);
    }, []);
    const onDragonKill = (dragon) => {
        setFuryBanner(`${dragon.name.toUpperCase()} HAS YOU — TO THE LAKE OF FIRE`);
        recordSoulArrival({
            kind: 'user', name: 'Omega Fury poacher', // death OF the user: ghost chain, never counts as a kill
            origin: 'skyscraper-sentinel-dragon', diedAt: Date.now(),
        });
        const after = loadSoulControlState();
        const fury = furyFor(after);
        dispatchMurderDrones(after, {
            origin: 'skyscraper-sentinel-dragon',
            trippedAt: fury.trippedAt,
            killCount: fury.windowCount,
        }).then(({ state, outcome }) => {
            saveSoulControlState(state);
            setFuryHunt(false);
            setTimeout(() => window.location.assign(outcome.travelTo), 2600);
        }).catch(() => {});
    };

    const [isFullscreen, setIsFullscreen] = useState(true) // fullscreen default (Dec 21 2026), no FULL/minimize button;
    const toggleFullscreen = () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen().catch(() => {});
    };
    useEffect(() => {
        const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFs);
        return () => document.removeEventListener('fullscreenchange', onFs);
    }, []);

    // Entry hint (camera+bike round): the hint now lives in the
    // shared ControlsCore (7 s fade) — the old page-level pill
    // overlapped the left column.

    useEffect(() => {
        setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    }, []);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => setUser(session?.user || null));
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user || null));
        return () => subscription.unsubscribe();
    }, []);


    const handleRespawn = () => {
        setIsDead(false);
        setShowRespawnPrompt(true);
        setTimeout(() => setShowRespawnPrompt(false), 3000);
    };

    useEffect(() => {
        if (!showRespawnPrompt) return;
        const clearPrompt = () => setShowRespawnPrompt(false);
        window.addEventListener('keydown', clearPrompt);
        window.addEventListener('mousedown', clearPrompt);
        window.addEventListener('touchstart', clearPrompt);
        return () => {
            window.removeEventListener('keydown', clearPrompt);
            window.removeEventListener('mousedown', clearPrompt);
            window.removeEventListener('touchstart', clearPrompt);
        };
    }, [showRespawnPrompt]);

    return (
        <main id="skyscraper-root" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100dvh', backgroundColor: '#060a18', overflow: 'hidden', touchAction: 'none', fontFamily: 'monospace' }}>
            {/* Scoped reset ported from the original globals.css base layer --
                scoped under #skyscraper-root so nothing leaks into the launcher. */}
            <style>{`#skyscraper-root, #skyscraper-root * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
#skyscraper-root { z-index: 1; -webkit-user-select: none; user-select: none; }`}</style>
            <Script type="module" src="/skyscraper/model-viewer.min.js" strategy="lazyOnload" />
            
            <Telemetry />
            <FloorMenu animState={animState} setAnimState={setAnimState} currentFloor={currentFloor} setCurrentFloor={setCurrentFloor}
                chosenGod={chosenGod} pendingPlanet={pendingPlanet} onRidePlanet={rideToPlanet}
                onSkipRide={() => { if (pendingPlanet) finishPlanetRide(pendingPlanet); }} />
            <TowerDirectory currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} setAnimState={setAnimState}
                chosenGod={chosenGod} onRidePlanet={rideToPlanet} />


            {showRespawnPrompt && (
                <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translate(-50%, -50%)', color: '#ff00ff', fontSize: '1.2rem', fontWeight: 'bold', letterSpacing: '4px', textShadow: '0 0 10px #ff00ff', zIndex: 7000, pointerEvents: 'none' }}>
                    DRIVE THROUGH THE PORTAL
                </div>
            )}

            {isDead && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#000', overflow: 'hidden' }}>
                    <video autoPlay loop muted playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6, filter: 'contrast(1.2) sepia(1.1)' }}>
                        <source src="/media/skyscraper/8f5xpr.mov" type="video/mp4" />
                    </video>
                    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at center, transparent 20%, rgba(20,0,0,0.8) 100%)', zIndex: 2 }} />
                    <div style={{ position: 'relative', zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                        <h1 style={{ fontSize: 'clamp(2.5rem, 8vw, 5rem)', fontWeight: 900, color: '#ff0055', letterSpacing: '8px', margin: 0, textShadow: '0 0 20px rgba(255,0,85,0.8), 2px 2px 0px #00f0ff, -2px -2px 0px #ff00ff' }}>NEURAL LINK SEVERED</h1>
                        <div style={{ fontSize: 'clamp(0.8rem, 3vw, 1.2rem)', color: '#88a0b5', letterSpacing: '6px', marginTop: '10px', marginBottom: '40px' }}>CRITICAL BIOMETRIC FAILURE</div>
                        <button onClick={handleRespawn} style={{ background: 'rgba(255, 0, 85, 0.1)', border: '2px solid #ff0055', color: '#ff0055', padding: '15px 40px', fontSize: '1.2rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '4px', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 0 20px rgba(255,0,85,0.4)', transition: 'all 0.3s', display: 'inline-flex', alignItems: 'center', gap: 10 }}><AphroIcon name="bolt" size={18} /> RE-ESTABLISH LINK</button>
                    </div>
                </div>
            )}

            {/* Floating joystick gone (camera+bike round): the
                shared ControlsCore owns the fixed stick now. */}

            {!user && hasEntered && (
                <div style={{ position: 'absolute', top: '14px', right: '82px', zIndex: 8000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <button aria-label="System login" onClick={() => setShowAuthModal(true)} style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(0, 255, 255, 0.15)', border: '2px solid #00ffff', color: '#00ffff', cursor: 'pointer', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AphroIcon name="user" size={20} /></button>
                    <span style={{ color: '#00ffff', fontSize: 9, fontWeight: 'bold', letterSpacing: '1px', textShadow: '1px 1px 0 #000' }}>LOGIN</span>
                </div>
            )}

            {/* Left column (Merlin Dec 21 exact HUD): MESSAGE with the
                Omega seal wrap top, DIRECTORY above CHARACTER, same
                56 size evenly spaced; NEXUS bottom-left. CHARACTER
                itself now lives in the shared ControlsCore (the
                universal template orb, left 14 / top 254) — no
                page-level picker, no page-level JUMP orb. Right
                column: PACK top (118), JUMP in the core's right
                column, no overlap. */}
            {hasEntered && (
                <div style={{ position: 'absolute', top: 118, left: 14, zIndex: 8000 }}>
                    <OrbButton accent="#d4af37" size={56} art={texturePath('omega-letter')}
                        ariaLabel="Messages — Omega Comms"
                        onClick={() => window.location.assign('/omega-comms')}>
                        <OrbLabel>MESSAGE</OrbLabel>
                    </OrbButton>
                </div>
            )}
            
            {/* Page hint pill gone (camera+bike round): the
                ControlsCore hint carries it now. */}

            {/* Shared Universal Controls Core (the template every
                character realm copies): fixed joystick bottom-left,
                CHARACTER orb left column (top 254), JUMP in the
                right column, INFO top-right. The pick defaults to
                your profile character, then to Neo, the world's
                main character; the wireframe capsule is the native
                body when a model fails to load. Realm orbs (GHOST /
                SKIP / driving OFF+GRID) ride as REALM children. */}
            {tunnelMode && (
                <div role="status" style={{ position: 'absolute', top: 'calc(var(--olympus-stats-bottom, 124px) + 48px)', left: '50%', transform: 'translateX(-50%)', zIndex: 8000, background: 'rgba(0,0,0,0.72)', border: '1px solid #00f0ff', borderRadius: 999, padding: '7px 16px', color: '#00f0ff', fontSize: 12, fontWeight: 'bold', letterSpacing: '2px', pointerEvents: 'none', width: 'min(340px, calc(100vw - 168px))', boxSizing: 'border-box', textAlign: 'center', overflowWrap: 'break-word', lineHeight: 1.35 }}>
                    TUNNEL · {tunnelMode === 'inside' ? 'INSIDE' : 'OUTSIDE'}
                </div>
            )}
            {isSettingsOpen && (
                <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 'min(92vw,420px)', zIndex: 9000, border: '2px solid #00f0ff', borderRadius: 12, padding: 20, ...aphroPanel({ backgroundColor: 'rgba(8,3,10,0.96)' }) }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h2 style={{ color: '#00f0ff', margin: 0, fontSize: 18, letterSpacing: '3px' }}>SETTINGS</h2>
                        <OrbButton fn="close" accent="#ff00ff" size={56} ariaLabel="Close settings" onClick={() => setIsSettingsOpen(false)}><OrbLabel>CLOSE</OrbLabel></OrbButton>
                    </div>
                    <div style={{ display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <OrbButton fn="orbit" accent={isFreeRoam ? '#39ff14' : '#00ffff'} size={64} active={isFreeRoam} ariaLabel="Toggle grid lock or free roam" onClick={() => setIsFreeRoam(!isFreeRoam)}><OrbLabel>{isFreeRoam ? 'FREE' : 'GRID'}</OrbLabel></OrbButton>
                        <OrbButton fn="ghost" accent="#ff0044" size={64} active={isGhostMode} ariaLabel="Toggle ghost protocol" onClick={() => { if (isGhostMode) setIsGhostMode(false); else requestRestrictedAccess(); }}><OrbLabel>GHOST</OrbLabel></OrbButton>
                        <OrbButton fn="quality" accent="#ffd700" size={64} active={!isMobile} ariaLabel="Toggle graphics quality" onClick={() => setIsMobile(!isMobile)}><OrbLabel>{isMobile ? 'LITE' : 'FULL'}</OrbLabel></OrbButton>
                    </div>
                    <p style={{ color: '#88a0b5', fontSize: 12, textAlign: 'center', marginTop: 16 }}>Stick down:</p>
                    <div style={{ display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <OrbButton fn="orbit" accent="#00ffff" size={72} active={backMode === 'turn-run'} ariaLabel="Walking backwards: turn and run" onClick={() => chooseBackMode('turn-run')}><OrbLabel>TURN &amp; RUN</OrbLabel></OrbButton>
                        <OrbButton fn="ghost" accent="#ffaa00" size={72} active={backMode === 'backpedal'} ariaLabel="Walking backwards: backpedal facing forward" onClick={() => chooseBackMode('backpedal')}><OrbLabel>BACKPEDAL</OrbLabel></OrbButton>
                    </div>
                    <p style={{ color: '#88a0b5', fontSize: 12, textAlign: 'center', marginTop: 16 }}>Backpack display ads (your back panel carries advertiser creative only if you opt in):</p>
                    <div style={{ display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <OrbButton fn="orbit" accent="#00ffff" size={72} active={backpackAdsOptIn} ariaLabel="Backpack ads on" onClick={() => chooseBackpackAds(true)}><OrbLabel>ADS ON</OrbLabel></OrbButton>
                        <OrbButton fn="ghost" accent="#ffaa00" size={72} active={!backpackAdsOptIn} ariaLabel="Backpack ads off" onClick={() => chooseBackpackAds(false)}><OrbLabel>ADS OFF</OrbLabel></OrbButton>
                    </div>
                    <p style={{ color: '#88a0b5', fontSize: 12, textAlign: 'center', marginTop: 16 }}>GRID locks the lightcycle to the city grid. GHOST drops you to the underworld. LITE/FULL is graphics quality. TURN &amp; RUN turns your character around; BACKPEDAL walks backwards facing forward. Saved on this device and your account.</p>
                </div>
            )}
            {hasEntered && (
                <ControlsCore
                    world="skyscraper"
                    accent="#00f0ff"
                    onMove={(x, y) => { joyRef.current = { x, y }; }}
                    onJump={animState !== 'DRIVING' ? () => { jumpRef.current = true; } : undefined}
                    onCharacterPick={setWalkerPick}
                    columnBottom={24} /* JUMP floor = HUD_RIGHT.jump bottom 24, FIRE (bottom 92, 72) stacks above it with a 12 gap. Was 96: JUMP parked exactly on FIRE on Merlin's Dec 28 phone footage (FIREP — the JUMP orb showing through). */
                    viewMode={viewMode}
                    hideThanosSnap /* bespoke ThanosSnapOrb below owns SNAP here — never doubled */
                    onToggleView={() => setViewMode((v) => toggleViewMode(v))}
                >
                    {(isGhostMode || flameCutscene || animState === 'ELEVATOR_MOVING'
                        || animState === 'ELEVATOR_SCENE' || animState === 'DRIVING') ? (<>
                    {isGhostMode && (
                        <OrbButton fn="ghost" accent="#ff0044" size={56} active ariaLabel="Exit ghost protocol" onClick={() => setIsGhostMode(false)}>
                            <OrbLabel>GHOST</OrbLabel>
                        </OrbButton>
                    )}
                    {flameCutscene && (
                        <OrbButton fn="skip" accent="#ffaa00" size={64} ariaLabel="Skip Eternal Flame cutscene, go to hub now"
                            onClick={() => setFlameCutscene((cur) => (cur ? { ...cur, skip: true } : cur))}>
                            <OrbLabel>SKIP</OrbLabel>
                        </OrbButton>
                    )}
                    {animState === 'ELEVATOR_MOVING' && (
                        <OrbButton fn="skip" accent="#ffaa00" size={64} ariaLabel="Skip elevator ride, arrive now"
                            onClick={() => setAnimState('ELEVATOR_SKIP')}><OrbLabel>SKIP</OrbLabel></OrbButton>
                    )}
                    {animState === 'ELEVATOR_SCENE' && (
                        <OrbButton fn="skip" accent="#ffaa00" size={64} ariaLabel="Skip elevator scene, open destination menu"
                            onClick={() => setAnimState('PULLING_IN')}><OrbLabel>SKIP</OrbLabel></OrbButton>
                    )}
                    {/* Driving row wraps inside the realm panel on
                        narrow phones (panel caps at 124 at 320 wide)
                        — orbs stack whole, never clipped (Dec 29). */}
                    {animState === 'DRIVING' && (
                        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center', pointerEvents: 'auto' }}>
                            <OrbButton fn="dismount" accent="#ff0044" size={56} ariaLabel="Dismount the lightcycle" onClick={() => setAnimState('FREE_ROAM')}>
                                <OrbLabel>OFF</OrbLabel>
                            </OrbButton>
                            <OrbButton fn="orbit" accent={isFreeRoam ? '#00ff00' : '#00ffff'} size={56} active={isFreeRoam} ariaLabel={isFreeRoam ? 'Free roam on — tap to lock to the grid' : 'Grid lock on — tap for free roam'} onClick={() => setIsFreeRoam(!isFreeRoam)}>
                                <OrbLabel>{isFreeRoam ? 'FREE' : 'GRID'}</OrbLabel>
                            </OrbButton>
                        </div>
                    )}
                    </>) : null}
                </ControlsCore>
            )}

            {hasEntered && (
                <div style={{ position: 'absolute', right: 14, top: 118, zIndex: 8000 }}>
                    <BackpackHud realm="skyscraper" realmLabel="the Omega Tower" combatApplies docked
                        onDinoSummon={joinCompanion} onDinoRecall={dismissCompanion}
                        onOpenChange={setIsBackpackOpen} />
                </div>
            )}

            {showEarthMenu && (
                <EarthMenu
                    onClose={() => setShowEarthMenu(false)}
                    onPick={(entry) => { setShowEarthMenu(false); window.location.assign(entry.route); }}
                />
            )}

            {showRestrictedModal && (
                <div style={{ position: 'absolute', inset: 0, zIndex: 7002, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', padding: '16px' }}>
                    <div style={{ maxWidth: '400px', width: '100%', border: '2px solid #ff0000', padding: '32px', boxShadow: '0 0 40px rgba(255, 0, 0, 0.4)', position: 'relative', ...aphroPanel({ backgroundColor: 'rgba(10,2,4,0.97)' }) }}>
                        <button onClick={() => setShowRestrictedModal(false)} style={{ position: 'absolute', top: '16px', right: '16px', color: '#ff0000', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>[X]</button>
                        <h1 style={{ fontSize: '20px', textAlign: 'center', letterSpacing: '4px', color: '#ff0000', textShadow: '0 0 15px #ff0000', marginBottom: '24px' }}>RESTRICTED SECTOR</h1>
                        <p style={{ color: '#f3d9d9', fontSize: '14px', textAlign: 'center', lineHeight: 1.5, margin: '0 0 16px' }}>Only the olympiannexus@gmail.com account can pass through here.</p>
                        {restrictedStatus && <p style={{ color: '#ff8888', fontSize: '13px', textAlign: 'center', lineHeight: 1.5, margin: '0 0 16px' }}>{restrictedStatus}</p>}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <button type="button" disabled={restrictedChecking} onClick={requestRestrictedAccess} style={{ background: 'rgba(255, 0, 0, 0.2)', border: '1px solid #ff0000', color: '#ff0000', padding: '12px', letterSpacing: '4px', fontWeight: 'bold', cursor: restrictedChecking ? 'wait' : 'pointer' }}>{restrictedChecking ? 'CHECKING…' : 'CHECK MY ACCOUNT'}</button>
                            {!user && <button type="button" onClick={() => { setShowRestrictedModal(false); setShowAuthModal(true); }} style={{ background: 'transparent', border: '1px solid #ff0000', color: '#ff8888', padding: '12px', letterSpacing: '4px', fontWeight: 'bold', cursor: 'pointer' }}>SIGN IN</button>}
                        </div>
                    </div>
                </div>
            )}

            {activePlot === 'SABER_FORGE_CUTSCENE' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#05070f' }}>
                    <DeathStarScene onComplete={() => window.location.assign('/saber-forge')} onCancel={() => setActivePlot(null)} />
                </div>
            )}

            {activePlot === 'TRIDENT_CUTSCENE' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#04121f' }}>
                    <TridentCutsceneScene onComplete={() => window.location.assign('/atlantis-2')} onCancel={() => setActivePlot(null)} />
                </div>
            )}

            {activePlot === 'BILLBOARDS' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 7001, borderRadius: 999, whiteSpace: 'nowrap', fontSize: '11px', letterSpacing: '1px', background: 'rgba(0,229,255,0.2)', border: '1px solid #00e5ff', color: '#00e5ff', padding: '9px 16px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 100], fov: 60 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><BillboardScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'FOREST' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 7001, borderRadius: 999, whiteSpace: 'nowrap', fontSize: '11px', letterSpacing: '1px', background: 'rgba(57,255,20,0.2)', border: '1px solid #39ff14', color: '#39ff14', padding: '9px 16px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 20, 80], fov: 60 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><ForestScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'DRAGON' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 7001, borderRadius: 999, whiteSpace: 'nowrap', fontSize: '11px', letterSpacing: '1px', background: 'rgba(0,255,255,0.2)', border: '1px solid #00ffff', color: '#00ffff', padding: '9px 16px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> FLEE THE DRAGON</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1500, 3500], fov: 60, near: 0.1, far: 15000 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><DragonScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'HAMUNAPTRA' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 7001, borderRadius: 999, whiteSpace: 'nowrap', fontSize: '11px', letterSpacing: '1px', background: 'rgba(212,175,55,0.2)', border: '1px solid #d4af37', color: '#d4af37', padding: '9px 16px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> ESCAPE THE SANDS</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 50, 1000], fov: 60, near: 1, far: 20000 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><HamunaptraScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'COLOSSEUM' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 7001, borderRadius: 999, whiteSpace: 'nowrap', fontSize: '11px', letterSpacing: '1px', background: 'rgba(0,255,255,0.2)', border: '1px solid #00ffff', color: '#00ffff', padding: '9px 16px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <ColosseumScene onOpenFullscreen={() => setPortalUrl("https://colossus-xi.vercel.app")} />
                </div>
            )}

            {activePlot === 'APPAREL' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 7001, borderRadius: 999, whiteSpace: 'nowrap', fontSize: '11px', letterSpacing: '1px', background: 'rgba(255,215,0,0.2)', border: '1px solid #FFD700', color: '#FFD700', padding: '9px 16px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <ApparelScene onOpenFullscreen={() => setPortalUrl("https://olympus-lac.vercel.app")} />
                </div>
            )}

            {activePlot === 'EXCALIBUR' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 7001, borderRadius: 999, whiteSpace: 'nowrap', fontSize: '11px', letterSpacing: '1px', background: 'rgba(0,255,255,0.2)', border: '1px solid #00ffff', color: '#00ffff', padding: '9px 16px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <ExcaliburScene onObjectClick={() => { if (!isExcaliburUnlocked) setShowExcaliburModal(true); }} isUnlocked={isExcaliburUnlocked} />
                </div>
            )}

{currentFloor === 4 && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 6500, background: '#000' }}>
                    <Floor4Game />
                    <div style={{ position: 'absolute', bottom: '168px', left: '50%', transform: 'translateX(-50%)', zIndex: 6501 }}>
                        <OrbButton fn="door-exit" accent="#00ffcc" size={64} ariaLabel="Leave Floor 4, back to Floor 1 elevator" onClick={() => { setCurrentFloor(1); setAnimState('FREE_ROAM'); }}>
                            <OrbLabel>EXIT</OrbLabel>
                        </OrbButton>
                    </div>
                </div>
            )}

            {portalUrl && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: '#000', zIndex: 9999, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '10px 20px', background: '#050505', borderBottom: '2px solid #d4af37', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#d4af37', letterSpacing: '4px', fontWeight: 'bold', fontSize: '12px' }}>SECURE UPLINK ESTABLISHED</span>
                        <button onClick={() => setPortalUrl(null)} style={{ background: 'rgba(255,0,0,0.2)', color: '#ff0044', border: '1px solid #ff0044', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', letterSpacing: '2px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="x" size={14} /> CLOSE CONNECTION</button>
                    </div>
                    <iframe src={portalUrl} style={{ flex: 1, width: '100%', border: 'none' }} />
                </div>
            )}

            {/* Pill stack width clears both orb columns (14 + 56 each
                side + gap): 72vw reached into MESSAGE/PACK (Dec 22
                footage, TRIPLE JUMP pill touching both). */}
            {(ssState.active || ssToast || comboHud || statueNote || jumpStreak > 0 || redState.red) && (
                <div role="status" style={{ position: 'absolute', top: 'calc(var(--olympus-stats-bottom, calc(env(safe-area-inset-top, 0px) + 124px)) + 8px)' /* below STATS orb/panel, measured live by VitalsHud (Dec 28 footage: banner over STATS) */, left: '50%', transform: 'translateX(-50%)', zIndex: 8000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, pointerEvents: 'none', width: 'min(340px, calc(100vw - 168px))' }}>
                    {ssState.active && <div style={{ background: 'rgba(40,26,0,0.85)', border: '1px solid #ffd76a', borderRadius: 999, padding: '7px 16px', color: '#ffd76a', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, whiteSpace: 'normal', overflowWrap: 'break-word', lineHeight: 1.35, maxWidth: '100%', boxSizing: 'border-box', textAlign: 'center' }}>SUPER SPEED 20x · {Math.ceil(ssState.chargeMs / 1000)}s{ssState.charges > 0 ? ` · ×${ssState.charges} held` : ''}</div>}
                    {redState.red && <div style={{ background: 'rgba(50,0,0,0.85)', border: '1px solid #ff1a1a', borderRadius: 999, padding: '7px 16px', color: '#ffb3b3', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, whiteSpace: 'normal', overflowWrap: 'break-word', lineHeight: 1.35, maxWidth: '100%', boxSizing: 'border-box', textAlign: 'center' }}>LIGHTCYCLE RED · {formatRedTimer(redState.remainingMs)}</div>}
                    {ssToast && <div style={{ background: 'rgba(40,26,0,0.85)', border: '1px solid #ffd76a', borderRadius: 999, padding: '7px 16px', color: '#fff3c4', fontSize: 12, fontWeight: 'bold', letterSpacing: 1, maxWidth: '100%', textAlign: 'center' }}>{ssToast}</div>}
                    {jumpStreak > 0 && <div style={{ background: 'rgba(0,24,40,0.85)', border: '1px solid #4dd8ff', borderRadius: 999, padding: '6px 10px', color: '#b8efff', fontSize: 10, fontWeight: 'bold', letterSpacing: 1, whiteSpace: 'normal', overflowWrap: 'break-word', lineHeight: 1.35, maxWidth: '100%', boxSizing: 'border-box', textAlign: 'center' }}>{jumpStreak >= 3 ? 'TRIPLE JUMP · 3x HEIGHT' : jumpStreak === 2 ? 'DOUBLE JUMP · 2x HEIGHT' : 'JUMP · 15x'}</div>}
                    {statueNote && <div role="status" style={{ background: 'rgba(24,26,34,0.88)', border: '1px solid #cfd2d8', borderRadius: 999, padding: '6px 12px', color: '#e8eaf0', fontSize: 11, fontWeight: 'bold', letterSpacing: 1, whiteSpace: 'normal', maxWidth: '92vw', textAlign: 'center' }}>{statueNote}</div>}
                    {comboHud && combat.combatOn && <div style={{ background: 'rgba(20,0,10,0.85)', border: '1px solid #ff2a1e', borderRadius: 999, padding: '6px 12px', color: '#ffb3ab', fontSize: 11, fontWeight: 'bold', letterSpacing: 0.5, whiteSpace: 'normal', overflowWrap: 'break-word', lineHeight: 1.35, maxWidth: '100%', boxSizing: 'border-box', textAlign: 'center' }}>{comboHud}</div>}
                </div>
            )}
            {furyHunt && furyBanner && (
                <div role="alert" style={{ position: 'absolute', top: 'calc(var(--olympus-stats-bottom, 124px) + 48px)', left: '50%', transform: 'translateX(-50%)', zIndex: 8100, background: 'rgba(40,4,0,0.9)', border: '1px solid #ff5a1e', borderRadius: 999, padding: '7px 16px', color: '#ffb37a', fontSize: 12, fontWeight: 'bold', letterSpacing: 1, pointerEvents: 'none', width: 'min(340px, calc(100vw - 168px))', boxSizing: 'border-box', overflowWrap: 'break-word', lineHeight: 1.35, textAlign: 'center' }}>
                    {furyBanner}
                </div>
            )}
            {hasEntered && animState === 'FREE_ROAM' && (
                <AttackOrbCombat {...combatHudProps(combat, { bottom: 96, right: 86 })} showJump={false} />
            )}
            <ThanosSnapOrb snapState={thanosSnap} visible={hasEntered && animState === 'FREE_ROAM' && currentFloor === 0} />
            {transport && transport.phase === 'suck' && (
                <PortalSuckOverlay program={transport.program}
                    fromRect={{ left: window.innerWidth / 2 - 60, top: window.innerHeight / 2 - 60, width: 120, height: 120 }}
                    onDone={() => setTransport({ program: transport.program, phase: 'ride' })}
                    onCancel={() => setTransport(null)} />
            )}
            {transport && transport.phase === 'ride' && (
                <PortalEnterOverlay program={transport.program}
                    riderPrefs={{ perspective: '3rd' }}
                    onDone={() => window.location.assign(transport.program.route)} />
            )}
            {flameCutscene && (
                <div style={{ position: 'absolute', bottom: '168px', left: '50%', transform: 'translateX(-50%)', zIndex: 9500, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <div role="status" style={{ background: 'rgba(20,10,0,0.9)', border: '1px solid #ffaa00', borderRadius: 999, padding: '7px 16px', color: '#ffd76a', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, whiteSpace: 'nowrap' }}>
                        ETERNAL FLAME · TO THE HUB
                    </div>
                </div>
            )}
            {hasEntered && <RadialMenu openPortalOverlay={setPortalUrl} openBackpack={() => { const b = document.querySelector('[aria-label="Open backpack"]'); if (b) b.click(); }} toggleMap={() => setIsMapOpen(!isMapOpen)} openSettings={setIsSettingsOpen} />}

            <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
                {/* 🚀 Changed near plane to 0.1 to prevent logarithmicDepthBuffer crashing on mobile GPUs */}
                <Canvas dpr={[1, 1.25]} camera={{ position: LOBBY_SPAWN.camera, fov: isMobile ? 85 : 75, near: 0.1, far: 15000 }} gl={{ antialias: !isMobile, alpha: true, powerPreference: "high-performance", logarithmicDepthBuffer: true }} onCreated={sceneGuard.onCreated}>
                    {/* Night-sky ground from the first frame: a
                        reload never sits on a pure black hole
                        while the engine chunk streams in. */}
                    <color attach="background" args={['#060a18']} />
                    <MapProvider>
                        <Suspense fallback={null}>
                            <NexusEngine 
                                currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} 
                                animState={animState} setAnimState={setAnimState} 
                                controlMode={controlMode} isMobile={isMobile} 
                                hasEntered={hasEntered} 
                                isMapOpen={isMapOpen} setIsMapOpen={setIsMapOpen}
                                isFreeRoam={isFreeRoam} isGhostMode={isGhostMode}
                                isDead={isDead}
                                setActivePlot={setActivePlot}
                                inMilesRoom={inMilesRoom} setInMilesRoom={setInMilesRoom}
                                setShowMilesModal={setShowMilesModal}
                                setShowRestrictedModal={() => { setShowRestrictedModal(true); requestRestrictedAccess(); }}
                                supabase={supabase} user={user}
                                walkerCharacterId={walkerPick}
                                joyRef={joyRef} jumpRef={jumpRef} onTunnelMode={setTunnelMode} companions={companions} backMode={backMode}
                                speedMult={effectiveSpeedMult} onCollectSuperSpeed={collectSuperSpeedOrb} superSpeedReadyAt={ssReadyAt} lightcycleRed={redState.red} onCollectUpgrade={collectUpgrade} upgradeMinedToday={vitals.minedToday} onSprint={(dtSec) => sprintDrain(dtSec)}
                                combatVisualRef={combatVisualRef} dummies={currentFloor === 0 ? dummies : []}
                                strikeEffects={strikeEffects} chainFx={chainThrow.chainFx} dustEffects={thanosSnap.dustEffects} engineStateRef={engineStateRef} onPortalTransport={startPortalTransport} furyHunt={furyHunt} onDragonKill={onDragonKill} onJumpStreak={(n) => setJumpStreak(n)} backpackAdsOptIn={backpackAdsOptIn}
                                viewMode={viewMode} aiming={!!(combat.hud && combat.hud.aiming)}
                                flameCutscene={flameCutscene} onFlameActivate={startFlameCutscene} onEarthActivate={() => setShowEarthMenu(true)}
                                onFlameTransport={flameTransport}
                            />
                        </Suspense>
                    </MapProvider>
                </Canvas>
            </div>
        </main>
    );
}
