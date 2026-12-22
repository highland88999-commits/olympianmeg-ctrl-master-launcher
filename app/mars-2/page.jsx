"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { generateMarsProfile } from "@/lib/mars/engine";
import { timeOfDay01, getDayNightPlace, requestDayNightPlace, dayNightFor } from "@/lib/day-night";
import { MARS2_SEED, MARS2_WORLD_NAME, outpostSite } from "@/lib/mars2/world";
import Mars2Compass, { MARS2_COMPASS_TOP_OFFSET_PX } from "@/components/mars2/Mars2Compass";
import { fetchMyOutpost, fetchFriendsOutposts } from "@/lib/mars2/outposts-client";
import { fetchMyMineClaims, saveMyMineClaims } from "@/lib/mars2/mines-client";
import { mars2TerrainHeight, setBuiltMineDiscs } from "@/lib/mars2/terrain";
import { ROVER_NAME, ROVER_ID, ROVER_TOP_SPEED_MPS, WALK_SPEED_MPS, roverSpeedKmh } from "@/lib/mars2/rovers";
import { SHIP_NAME, SHIP_ID, SHIP_BLURB, SHIP_TOP_SPEED_MPS, shipSpeedKmh } from "@/lib/mars2/spaceship";
import { IcSunrise, IcSun, IcSunset, IcMoon, IcRoute } from "@/app/artemis-ui/icons";
import OrbButton, { OrbLabel } from "@/components/world/OrbButton";
import ControlsCore from "@/components/world/ControlsCore";
import VehicleSelectMenu from "@/components/world/VehicleSelectMenu";
import { normalizeVehicleOptions } from "@/lib/world/vehicle-select";
import BuildPanel from "@/components/mars2/BuildPanel";
import { texturePath } from "@/lib/textures/catalog";
import { mars2MenuSurface } from "@/lib/mars2/wraps";
import { useBackpack, updateBackpack } from "@/lib/backpack/store";
import { addItem, removeItem, countItem } from "@/lib/backpack/backpack";
import { grantPickaxe, hasPickaxe, PICKAXE_GRANT_MESSAGE } from "@/lib/backpack/pickaxe";
import { readMoriaPickaxeReturn } from "@/app/middle-earth/pickaxe-portal";
import { materialById, materialItemFor, MARS_MINE_MATERIAL_IDS } from "@/lib/economy/materials";
import {
  plotsFor, miningAreasFor, loadBuildState, saveBuildState,
  buildMine, buildBarracks, buildDepot, upgradeBuilding, recruitCrew, assignCrew,
  tickBuildings, collectBuilding, collectAllBuildings, boostMine,
  tradeMaterials, autoCollect, depotStorageBonus, mineLevelDiscs,
  BOOST_DURATION_MS,
  mergeServerMineClaims, mineClaimsForSave,
} from "@/lib/mars2/build-mode";
import { createSoundEngine } from "@/lib/sound/engine";
import { SEED_PROFILES } from "@/lib/sound/seed-profiles";
import { isFxEnabled, setFxEnabled } from "@/lib/fx";
import { sandstormAt } from "@/lib/mars2/weather";
import {
  MARS2_SOUND_PROFILES,
  MARS2_AMBIENT_ID,
  MARS2_STORM_ID,
  stepProfileId,
  MARS2_STEP_STRIDE,
  MARS2_SOUND_CREDIT,
} from "@/lib/mars2/sounds";

// MARS 2 — the successor world (Merlin, Nov 15, 2026). One-word
// spec: ROVERS. Fixed seed, no seed picker, no exobiology — walk
// the red dunes or summon the ARES-2 survey rover and drive them.
// SPACE (Merlin, Nov 17, 2026): the Space Orb floats up out
// of Mars into the space around Mars 2, where the sun and the
// red moon are real destinations — the sun into the Sun Base, the
// moon into its own walkable world. Day/night runs the shared law
// (lib/day-night.js): real time by default, the slider and presets
// take it manual, REAL TIME hands it back. The menu registries are
// owned by the coordinator; this page is the route itself (/mars-2).

// R3F scene loads client-side only (WebGL).
const Mars2Scene = dynamic(() => import("@/components/mars2/Mars2Scene"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffa658", letterSpacing: 3, fontSize: 12 }}>
      SYNTHESIZING MARS 2…
    </div>
  ),
});

const ACCENT = "#e07840";
const PRESET_ICONS = [IcSunrise, IcSun, IcSunset, IcMoon];

// Same clock helpers the other surface pages use (t: 0..1 of a day).
function timeLabel(t) {
  const h = Math.floor((((t % 1) + 1) % 1) * 24);
  if (h >= 5 && h < 8) return "DAWN";
  if (h >= 8 && h < 17) return "DAY";
  if (h >= 17 && h < 20) return "DUSK";
  return "NIGHT";
}
function timeString(t) {
  const mins = Math.floor((((t % 1) + 1) % 1) * 24 * 60);
  return String(Math.floor(mins / 60)).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0");
}

export default function Mars2Page() {
  const router = useRouter();
  const inputRef = useRef({ keys: { fwd: false, back: false, left: false, right: false, up: false, down: false } });
  const jumpRef = useRef(false);
  // SOUNDS (Merlin, Dec 4, 2026 — site-wide sounds round): the
  // shared engine with Mars 2's profiles — wind bed + sandstorm
  // loop, rover/ship engine loops, footsteps from the scene's
  // pose reports, build + travel stings. Unlock on the first
  // gesture (never autoplay); mute follows the launcher FX
  // setting. The sound log mirrors Enyo's (window.__mars2Sound).
  const soundRef = useRef(null);
  const [soundUnlocked, setSoundUnlocked] = useState(false);
  const soundLogRef = useRef([]);
  const lastPoseRef = useRef(null);
  const stepAccumRef = useRef(0);
  const stepCountRef = useRef(0);
  const getSound = () => {
    if (!soundRef.current) {
      soundRef.current = createSoundEngine({ profiles: [...SEED_PROFILES, ...MARS2_SOUND_PROFILES] });
      soundRef.current.setMuted(!isFxEnabled());
      if (typeof window !== "undefined") window.__mars2Sound = { log: soundLogRef.current, engine: soundRef.current };
    }
    return soundRef.current;
  };
  const sfx = (id, sourcePos = null, listenerPos = null) => {
    const res = getSound().playSound(id, null, sourcePos, listenerPos);
    soundLogRef.current = [...soundLogRef.current.slice(-49), { id, at: Date.now(), played: !!(res && res.played), reason: (res && res.reason) || null }];
    if (typeof window !== "undefined") window.__mars2Sound = { log: soundLogRef.current, engine: soundRef.current };
    return res;
  };
  const sfxUi = (id) => sfx(id);
  // MUTE ORB (Merlin, Dec 16, 2026): one mute, the house pattern —
  // toggles the persisted launcher FX setting (nexus_fx_enabled),
  // and the sound engine's master gain follows, so wind bed, storm,
  // engines, footsteps and stings all respect it at once.
  const [muted, setMuted] = useState(() => (typeof window === "undefined" ? false : !isFxEnabled()));
  const toggleMute = () => {
    setFxEnabled(!isFxEnabled());
    const m = !isFxEnabled();
    setMuted(m);
    try {
      const eng = getSound();
      eng.unlock();
      setSoundUnlocked(true);
      eng.setMuted(m);
    } catch { /* audio unavailable */ }
    if (!m) sfxUi("mars2-ui-tap");
  };
  const [time, setTime] = useState(0.32);
  // Day/night (Merlin, 2026-11-14): the clock runs on REAL time
  // by default — the shared law's timeOfDay01 for the walker's
  // place (real location when granted, Sydney when not),
  // refreshed every 10 s. The slider and presets still work:
  // touching either one takes the clock manual, and REAL TIME
  // hands it back.
  const [liveTime, setLiveTime] = useState(true);
  const liveTimeRef = useRef(true);
  const setManualTime = (t) => {
    liveTimeRef.current = false;
    setLiveTime(false);
    setTime(t);
  };
  const resumeLiveTime = () => {
    liveTimeRef.current = true;
    setLiveTime(true);
  };

  useEffect(() => {
    requestDayNightPlace();
    if (!liveTime) return undefined;
    const applyRealTime = () => {
      try {
        const place = getDayNightPlace();
        setTime(timeOfDay01(Date.now(), place.lat, place.lon));
      } catch {}
    };
    applyRealTime();
    const id = setInterval(applyRealTime, 10000);
    return () => clearInterval(id);
  }, [liveTime]);
  const [mode, setMode] = useState("walk"); // walk | orbit | drive | fly — walk is the automatic load-in (Merlin, Dec 16, 2026), orbit stays one tap away
  const [roverCmd, setRoverCmd] = useState(null); // { action: 'summon' | 'dismount', nonce }
  const [rover, setRover] = useState({ active: false, speedKmh: 0 });
  // The ship (Merlin, Nov 17, 2026 — space): the same shape as
  // the rover's state, plus altitude + the landing flags the
  // roverbar reads. The FLIGHT AXIS pill decides what the stick's
  // push means in flight: HORIZONTAL flies level (push = faster),
  // VERTICAL climbs (push = up). Default HORIZONTAL, like the hub.
  const [shipCmd, setShipCmd] = useState(null); // { action: 'summon' | 'dismount', nonce }
  const [ship, setShip] = useState({ active: false, speedKmh: 0, altitudeM: 0, landed: false, landing: false, landBlocked: false, canLand: false });
  const [flightAxis, setFlightAxis] = useState("horizontal"); // 'horizontal' | 'vertical'
  const [vehicleMenuOpen, setVehicleMenuOpen] = useState(false);
  // Switching vehicles while one is active: the current one steps
  // down first (the ship may need seconds to auto-land), then the
  // pending pick summons. Fresh refs — the change handlers fire
  // from the scene, so the guards read refs, not stale closures.
  const pendingSummonRef = useRef(null);
  const roverActiveRef = useRef(false);
  const shipActiveRef = useRef(false);
  // Fullscreen (Merlin, Nov 16 — circle orb law: the maximize
  // orb sits at the very top right): the Earth 3 / Earth 4
  // mechanism — a fixed inset-0 stage at z-80, no Fullscreen API
  // (iPhone Safari has none for arbitrary elements). Escape or
  // the orb drops it back. The R3F canvas resizes itself when
  // the stage changes size.
  // Fullscreen by default (Merlin, Dec 16, 2026): the stage loads
  // filling the screen; the orb/Escape still exits. Best-effort
  // native fullscreen rides the first tap (iOS Safari has no
  // element fullscreen — the fixed stage already fills it there).
  const [fullscreen, setFullscreen] = useState(true);
  const fullscreenRef = useRef(true);
  fullscreenRef.current = fullscreen;
  useEffect(() => {
    const tryNative = () => {
      try {
        if (fullscreenRef.current && document.documentElement.requestFullscreen && !document.fullscreenElement) {
          const p = document.documentElement.requestFullscreen();
          if (p && p.catch) p.catch(() => {});
        }
      } catch { /* CSS stage already fills the screen */ }
    };
    window.addEventListener("pointerdown", tryNative, { once: true });
    return () => window.removeEventListener("pointerdown", tryNative);
  }, []);
  // The merged panel (Merlin, Nov 18, 2026 — phone check): the
  // hint strip + the time/mode controls are ONE panel, and it
  // collapses into a single orb top-left under the hint line.
  // Default open — the controls stay reachable on first entry,
  // as they were; one tap on MIN hides them, one tap on the orb
  // brings them back.
  const [panelMinimized, setPanelMinimized] = useState(false);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const down = (e) => { if (e.key === "Escape") setFullscreen(false); };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [fullscreen]);

  const profile = useMemo(() => generateMarsProfile(MARS2_SEED), []);

  useEffect(() => {
    document.title = "Mars 2 — Rovers & Space";
  }, []);

  // Sounds: unlock on the first gesture; the wind bed starts
  // then, and swaps to the sandstorm loop while a storm is up.
  // Loops stop on unmount. The FX setting is re-read on a
  // storage event (toggled in the launcher, another tab).
  useEffect(() => {
    const unlock = () => {
      try {
        getSound().unlock();
        setSoundUnlocked(true);
      } catch { /* audio unavailable */ }
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    const onStorage = (e) => {
      if (e.key === "nexus_fx_enabled") {
        setMuted(!isFxEnabled());
        if (soundRef.current) {
          try { soundRef.current.setMuted(!isFxEnabled()); } catch { /* ignore */ }
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("storage", onStorage);
      try {
        const s = soundRef.current;
        if (s) {
          s.stopLoop(MARS2_AMBIENT_ID);
          s.stopLoop(MARS2_STORM_ID);
          s.stopLoop("mars2-rover-engine");
          s.stopLoop("mars2-ship-engine");
        }
      } catch { /* already stopped */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The storm watcher: the same pure clock the scene reads, so
  // the sound swaps exactly when the sky does.
  const [stormActive, setStormActive] = useState(false);
  useEffect(() => {
    const id = setInterval(() => {
      try { setStormActive(!!sandstormAt(Date.now()).active); } catch { /* weather unavailable */ }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!soundUnlocked) return undefined;
    const s = getSound();
    if (stormActive) { s.stopLoop(MARS2_AMBIENT_ID); s.startLoop(MARS2_STORM_ID); }
    else { s.stopLoop(MARS2_STORM_ID); s.startLoop(MARS2_AMBIENT_ID); }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundUnlocked, stormActive]);

  // Vehicle engine loops: the rover hums while driving, the ship
  // hums while flying; both cut the moment the ride ends.
  useEffect(() => {
    if (!soundUnlocked) return undefined;
    const s = getSound();
    if (rover.active) s.startLoop("mars2-rover-engine"); else s.stopLoop("mars2-rover-engine");
    if (ship.active) s.startLoop("mars2-ship-engine"); else s.stopLoop("mars2-ship-engine");
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundUnlocked, rover.active, ship.active]);

  function toggleMode(m) {
    sfxUi("mars2-ui-tap");
    // Leaving a vehicle for foot always steps out of it first:
    // walk mode must never carry an active rover or ship, or the
    // stick moves the walker while the roverbar still says ACTIVE
    // (and its speedo freezes at the last value) and the JUMP orb
    // shows as if the vehicle could jump. The dismount parks the
    // vehicle where it stands; SUMMON calls it back. (The rover's
    // rule, extended to the ship: a ship mid-air auto-lands first,
    // and the mode drops to walk when the step-out completes.)
    if (m === "walk" && rover.active) {
      dismountRover();
      return;
    }
    if (m === "walk" && ship.active) {
      dismountShip();
      return;
    }
    setMode((prev) => (prev === m ? "orbit" : m));
  }

  function summonRover() {
    setRoverCmd({ action: "summon", nonce: Date.now() });
    setMode("drive");
  }

  function dismountRover() {
    setRoverCmd({ action: "dismount", nonce: Date.now() });
    setMode("walk");
  }

  // Storm death (outpost round 2, Merlin, Nov 17, 2026): a
  // sandstorm caught the walker exposed and their health hit 0 —
  // the scene already put them back on foot at the outpost spawn
  // with HP restored; the mode drops to walk here so the rover
  // does not carry a dead walker on.
  function handleRespawn() {
    setMode("walk");
  }

  // BUILD MODE (Merlin, Nov 17, 2026): land plots appear on the
  // terrain, mines go in the designated mining areas, barracks
  // recruit crew, everything upgrades. The materials are the
  // SHARED ones (lib/economy/materials.js) — banked into and
  // spent from the backpack, so a Mars-mined unit is the same
  // material the rest of the ecosystem collects. Build state
  // (plots, buildings, crew) is device-local; the materials
  // themselves live in the pack. OFFLINE MINING (Merlin, Dec 6,
  // 2026): a claimed mine keeps working while its owner is away,
  // at 1/8th live speed, never past its tier cap — the credit
  // runs here on reopen (loadBuildState), and the claims +
  // last-seen timestamps also save to Supabase so a mine claimed
  // on one device accrues on another (see the mines effects
  // below). The materials themselves still live in the pack.
  const [buildMode, setBuildMode] = useState(false);
  const backpackRecord = useBackpack();
  // Menu graphics are DOM backgrounds (texturePath, not the 3D
  // load); a missing graphic falls back to the plain translucent bar.
  const infobarBg = texturePath(mars2MenuSurface('infobar'));
  const stickBg = texturePath(mars2MenuSurface('stick'));
  const plots = useMemo(() => plotsFor(profile), [profile]);
  const areas = useMemo(() => miningAreasFor(profile), [profile]);
  const [buildState, setBuildState] = useState(() => loadBuildState(plotsFor(profile)));
  // The latest build state, for the throttled server save below —
  // the save effect runs on a timer, not on the state, so it reads
  // the ref instead of re-subscribing every 5 s tick.
  const buildStateRef = useRef(buildState);
  useEffect(() => { buildStateRef.current = buildState; }, [buildState]);
  const [selectedPlotId, setSelectedPlotId] = useState(null);
  const [buildNotice, setBuildNotice] = useState("");
  /* THE PICKAXE RETURN (Merlin, Nov 29 ~20:30): a user who came
   * to Mars 2 through the Moria pickaxe portal gets the way back
   * offered the moment the pickaxe is theirs — the button routes
   * to Middle-earth, where the pending return record lands them
   * at the wall they left from. False unless a return record
   * waits in sessionStorage. */
  const [moriaReturnOffer, setMoriaReturnOffer] = useState(false);
  /* the pickaxe, retroactively (Merlin, Nov 28 ~16:55): miners who
   * already built a mine before the pickaxe existed get it on
   * entry — the first mine is the earning rule, whenever it was
   * built. The notice only renders while build mode is open, so
   * it shows the next time the panel opens; the pickaxe's
   * backpack description and the task entry carry the guidance
   * regardless. */
  useEffect(() => {
    try {
      const st = loadBuildState(plotsFor(profile));
      const hasMine = (st.buildings || []).some((b) => b.kind === 'mine');
      if (hasMine && !hasPickaxe(backpackRecord)) {
        updateBackpack((rec) => grantPickaxe(rec).record);
        setBuildNotice(PICKAXE_GRANT_MESSAGE);
        /* the pickaxe return: a pending record means this miner
         * came through the Moria portal — offer the way back. */
        try { if (readMoriaPickaxeReturn(window.sessionStorage)) setMoriaReturnOffer(true); } catch { /* no pending return */ }
      }
    } catch { /* pack unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The panel collapses to a chip so the user can see the plots
  // (it covers most of the stage on a phone). Tapping a plot
  // reopens it; the BUILD orb exits build mode outright.
  const [buildPanelCollapsed, setBuildPanelCollapsed] = useState(false);

  // Compass + per-user outposts (Merlin, Nov 25, 2026): the scene
  // reports the walker's pose (heading + position, throttled);
  // the server hands over my outpost site and my accepted
  // friends' sites. Until the server answers — or if it never
  // does (table not run yet) — the shared seeded site is home,
  // exactly as before, and the compass still reads.
  const [pose, setPose] = useState(null);
  const [myOutpost, setMyOutpost] = useState(null);
  const [friendsOutposts, setFriendsOutposts] = useState([]);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [overlayMinimized, setOverlayMinimized] = useState(false);
  const [guidanceId, setGuidanceId] = useState(null);
  // First-time builder hint (Merlin, Dec 16, 2026): until a mine
  // exists or the hint is dismissed, the roverbar teaches the
  // compass mine markers. Starts hidden, the effect below reads
  // the dismissal — no flash for returning builders.
  const [mineHintDismissed, setMineHintDismissed] = useState(true);
  useEffect(() => {
    try { setMineHintDismissed(window.localStorage.getItem('mars2:mine-compass-hint:v1') === 'dismissed'); }
    catch { setMineHintDismissed(false); }
  }, []);
  const dismissMineHint = () => {
    setMineHintDismissed(true);
    try { window.localStorage.setItem('mars2:mine-compass-hint:v1', 'dismissed'); } catch {}
  };
  const hasMine = (buildState.buildings || []).some((b) => b.kind === 'mine');
  const showMineHint = !mineHintDismissed && !hasMine;
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { supabase } = await import("@/lib/supabase");
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || null;
        const mine = await fetchMyOutpost(token);
        if (!cancelled && mine) setMyOutpost(mine);
        const friends = await fetchFriendsOutposts(token);
        if (!cancelled && friends) setFriendsOutposts(friends);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);
  // OFFLINE MINING — server claims (Merlin, Dec 6, 2026): on
  // mount, fetch the claims saved from any device and merge them
  // into the local state — a mine claimed on another device
  // restores here, and the newest last-seen wins, so the same
  // absence never pays twice. Signed out, or the table not run
  // yet (503): nothing changes — the device-local copy, already
  // credited at load, stands on its own.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { supabase } = await import("@/lib/supabase");
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || null;
        if (!token) return;
        const serverClaims = await fetchMyMineClaims(token);
        if (cancelled || !serverClaims || serverClaims.length === 0) return;
        setBuildState((prev) => {
          const next = mergeServerMineClaims(prev, serverClaims, plots);
          saveBuildState(next);
          return next;
        });
      } catch { /* server claims unavailable — local copy stands */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // OFFLINE MINING — save claims (Merlin, Dec 6, 2026): the claims
  // + last-seen timestamps go to Supabase so the next reopen, on
  // any device, credits from the newest stamp. At most once a
  // minute while open, plus whenever the page hides or unloads
  // (keepalive, so the request outlives the page). The 5 s live
  // tick does NOT hit the server. Silent when signed out or the
  // table has not run yet — the device-local copy is the fallback,
  // and the next save cycle retries.
  const lastMineSaveRef = useRef(0);
  useEffect(() => {
    async function pushMineClaims(keepalive) {
      try {
        const { supabase } = await import("@/lib/supabase");
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || null;
        if (!token) return;
        const claims = mineClaimsForSave(buildStateRef.current);
        if (claims.length === 0) return;
        await saveMyMineClaims(token, claims, keepalive);
      } catch { /* silent — the next save cycle retries */ }
    }
    const id = setInterval(() => {
      const now = Date.now();
      if (now - lastMineSaveRef.current < 60000) return;
      lastMineSaveRef.current = now;
      pushMineClaims(false);
    }, 15000);
    function onHide() {
      if (document.visibilityState === 'hidden') {
        lastMineSaveRef.current = Date.now();
        pushMineClaims(true);
      }
    }
    function onUnload() { pushMineClaims(true); }
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Footsteps (sounds round): the scene's pose reports (throttled,
  // ≥2 m moves) accumulate distance; one step per stride, on foot
  // only — never in a vehicle, never while orbiting.
  useEffect(() => {
    if (!pose || mode !== "walk" || rover.active || ship.active) { lastPoseRef.current = pose; stepAccumRef.current = 0; return; }
    const last = lastPoseRef.current;
    lastPoseRef.current = pose;
    if (!last) return;
    stepAccumRef.current += Math.hypot(pose.x - last.x, pose.z - last.z);
    while (stepAccumRef.current >= MARS2_STEP_STRIDE) {
      stepAccumRef.current -= MARS2_STEP_STRIDE;
      stepCountRef.current += 1;
      sfx(stepProfileId(stepCountRef.current), { x: pose.x, z: pose.z }, { x: pose.x, z: pose.z, yaw: (pose.headingDeg || 0) * Math.PI / 180 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose, mode, rover.active, ship.active]);
  // The scene's outpost override: my assigned site, with its
  // ground height, or null (shared site) until it arrives.
  const outpostSiteOverride = useMemo(() => {
    if (!myOutpost) return null;
    return {
      x: myOutpost.x,
      z: myOutpost.z,
      y: mars2TerrainHeight(myOutpost.x, myOutpost.z, profile),
    };
  }, [myOutpost, profile]);
  const homeSite = outpostSiteOverride || outpostSite(profile);
  function handleSelectPlot(plotId) {
    setSelectedPlotId(plotId);
    if (plotId) setBuildPanelCollapsed(false);
  }
  const wallet = useMemo(() => {
    const w = {};
    for (const id of MARS_MINE_MATERIAL_IDS) w[id] = countItem(backpackRecord, id);
    return w;
  }, [backpackRecord]);

  // The Depot bonus (workstream O — the Depot raises max storage):
  // the cap helper reads this one value everywhere (tick +
  // display), so the two can never disagree.
  const depotBonus = depotStorageBonus(buildState);
  // Mines accrue live while the page is open — the tick runs
  // here, every 5 s. The OFFLINE credit runs at load instead
  // (loadBuildState credits the absence at 1/8th, capped at the
  // tier cap), never here.
  useEffect(() => {
    const id = setInterval(() => {
      setBuildState((prev) => {
        const next = tickBuildings(prev, Date.now(), depotBonus);
        saveBuildState(next);
        return next;
      });
    }, 5000);
    return () => clearInterval(id);
  }, []);
  // Crew auto-collect (Merlin, Dec 6, 2026): whenever the build
  // state changes, mines with crew assigned sweep their stored
  // output into the backpack — after every live tick, and on
  // load (whatever was stored when the page closed, plus — once
  // workstream N lands offline accrual — the away-accrual too).
  // Mines with no crew are left alone. The sweep is silent: the
  // wallet rising is the signal — except on reopen, when the
  // notice says once what the crew brought in.
  const autoCollectMountDoneRef = useRef(false);
  useEffect(() => {
    const isMount = !autoCollectMountDoneRef.current;
    autoCollectMountDoneRef.current = true;
    const swept = autoCollect(buildState, plots);
    if (swept.yields.length === 0) return;
    bankYields(swept.yields, "mars-2-mine");
    setBuildState(swept.state);
    saveBuildState(swept.state);
    if (isMount) {
      setBuildNotice(`Your crew collected ${swept.yields.map((y) => `${y.qty} ${(materialById(y.id) || {}).name || y.id}`).join(" + ")} into the backpack.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildState, plots]);

  // Built mines flatten the ground under them (Merlin, Dec 3,
  // 2026): sync the level discs into the terrain module whenever
  // the build state changes, so the streaming chunks, the walker
  // and the plots all read level ground under a built mine.
  useEffect(() => {
    setBuiltMineDiscs(mineLevelDiscs(buildState, plots));
  }, [buildState, plots]);

  // Apply an engine result's wallet spend to the backpack: the
  // engine spends from the plain wallet, the pack is the truth.
  function spendWalletDiff(oldWallet, newWallet) {
    if (!newWallet) return;
    updateBackpack((rec) => {
      let next = rec;
      for (const id of Object.keys(newWallet)) {
        const diff = (oldWallet[id] || 0) - (newWallet[id] || 0);
        if (diff > 0) next = removeItem(next, id, diff);
      }
      return next;
    });
  }

  // Bank engine yields into the backpack: the same shape every
  // other material uses (materialItemFor, source says where it
  // came from) — so a Mars-mined unit lands in the same pack
  // list as the rest of the ecosystem.
  function bankYields(yields, source) {
    if (!yields || yields.length === 0) return;
    updateBackpack((rec) => {
      let next = rec;
      for (const y of yields) {
        const item = materialItemFor(y.id, y.qty, source);
        if (item) next = addItem(next, item);
      }
      return next;
    });
  }

  function handleBuildMine(plotId) {
    /* the pickaxe (Merlin, Nov 28 ~16:55): the reward for building
     * your very first mine — the first mine ever, not the first in
     * an area. The count is taken BEFORE the build, so only the
     * first build ever grants it. */
    const firstMineEver = buildState.buildings.filter((b) => b.kind === 'mine').length === 0;
    const res = buildMine(buildState, plots, plotId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-mine-stake");
    if (firstMineEver && !hasPickaxe(backpackRecord)) {
      try { updateBackpack((rec) => grantPickaxe(rec).record); } catch { /* pack unavailable */ }
      setBuildNotice(`Mine staked — it works the seam now. Collect when it fills. ${PICKAXE_GRANT_MESSAGE}`);
      /* the pickaxe return: a pending record means this miner came
       * through the Moria portal — offer the way back. */
      try { if (readMoriaPickaxeReturn(window.sessionStorage)) setMoriaReturnOffer(true); } catch { /* no pending return */ }
    } else {
      setBuildNotice("Mine staked — it works the seam now. Collect when it fills.");
    }
  }

  function handleBuildBarracks(plotId) {
    const res = buildBarracks(buildState, plots, plotId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-confirm");
    setBuildNotice(res.free ? "First barracks FREE — crew can be recruited here now." : "Barracks up — crew can be recruited here now.");
  }

  function handleBuildDepot(plotId) {
    const res = buildDepot(buildState, plots, plotId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-confirm");
    setBuildNotice("Depot up — every mine now holds more before it must be collected.");
  }

  function handleUpgrade(buildingId) {
    const res = upgradeBuilding(buildState, buildingId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-confirm");
    setBuildNotice("Upgraded — bigger, better output.");
  }

  function handleCollect(buildingId) {
    const building = buildState.buildings.find((b) => b.id === buildingId);
    const res = collectBuilding(buildState, buildingId, plots);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    // Yields carry every material the mine holds (a dual vein
    // banks two); the old single-item path is the fallback when
    // a plot is gone and no yield resolves.
    const yields = (res.yields || []).filter((y) => y.qty > 0);
    if (yields.length > 0) {
      bankYields(yields, "mars-2-mine");
      setBuildNotice(`Collected ${yields.map((y) => `${y.qty} ${(materialById(y.id) || {}).name || y.id}`).join(" + ")} into the backpack.`);
    } else {
      // No plot, no material: the yield has nowhere to bank.
      // Say so plainly instead of claiming it banked.
      setBuildNotice("That mine's plot is gone — its yield couldn't be banked.");
    }
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-collect");
  }

  function handleCollectAll() {
    const res = collectAllBuildings(buildState, plots);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    bankYields(res.yields, "mars-2-mine");
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-collect");
    setBuildNotice(`Collected all — ${res.yields.map((y) => `${y.qty} ${(materialById(y.id) || {}).name || y.id}`).join(" + ")} into the backpack.`);
  }

  function handleBoost(buildingId) {
    const res = boostMine(buildState, buildingId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-confirm");
    setBuildNotice(`Boosted — that mine earns double for ${Math.round(BOOST_DURATION_MS / 60000)} minutes.`);
  }

  function handleTrade(fromId, toId, units) {
    const res = tradeMaterials(wallet, fromId, toId, units);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    updateBackpack((rec) => {
      let next = removeItem(rec, res.spent.id, res.spent.qty);
      const item = materialItemFor(res.gained.id, res.gained.qty, "mars-2-trade");
      if (item) next = addItem(next, item);
      return next;
    });
    sfxUi("mars2-confirm");
    setBuildNotice(`Traded ${res.spent.qty} ${(materialById(res.spent.id) || {}).name || res.spent.id} for ${res.gained.qty} ${(materialById(res.gained.id) || {}).name || res.gained.id}.`);
  }

  function handleRecruit() {
    const res = recruitCrew(buildState, wallet);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-confirm");
    setBuildNotice("Crew recruited — assign them to a mine to raise its output.");
  }

  function handleAssignCrew(buildingId, delta) {
    const res = assignCrew(buildState, buildingId, delta);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    setBuildState(res.state);
    saveBuildState(res.state);
    sfxUi("mars2-confirm");
    setBuildNotice(delta > 0 ? "Crew on the mine — output up." : "Crew pulled off the mine.");
  }

  function summonShip() {
    setShipCmd({ action: "summon", nonce: Date.now() });
    setMode("fly");
  }

  function dismountShip() {
    // The mode stays 'fly' until the step-out completes (at once
    // on the ground, after the auto-landing in the air) — the
    // ship change handler below drops it to walk then.
    setShipCmd({ action: "dismount", nonce: Date.now() });
  }

  // SUMMON opens the vehicle menu (the unify pattern: more than
  // one summonable vehicle means the menu, not a direct summon).
  // Picking a vehicle while the other is active steps the current
  // one down first, then the pending pick summons.
  const vehicleOptions = useMemo(() => normalizeVehicleOptions([
    { id: ROVER_ID, name: ROVER_NAME, blurb: "Six wheels, camera mast, high-gain dish — the survey pace across the dunes", art: "/images/shadow-realm/ui/tron-vehicle-rover.webp" },
    { id: SHIP_ID, name: SHIP_NAME, blurb: SHIP_BLURB, art: "/images/shadow-realm/ui/tron-vehicle-space-orb.webp" },
  ]), []);

  function summonVehicle(id) {
    sfxUi("mars2-ui-tap");
    setVehicleMenuOpen(false);
    if (id === ROVER_ID) {
      if (shipActiveRef.current) {
        pendingSummonRef.current = ROVER_ID;
        dismountShip();
        return;
      }
      summonRover();
      return;
    }
    if (id === SHIP_ID) {
      if (roverActiveRef.current) {
        pendingSummonRef.current = SHIP_ID;
        dismountRover();
        return;
      }
      summonShip();
    }
  }

  function dismountActiveVehicle() {
    if (ship.active) dismountShip();
    else if (rover.active) dismountRover();
  }

  // Vehicle change handlers: the scene reports the state, the page
  // owns the mode. A vehicle stepping down drops a fly/drive mode
  // back to walk, and runs a pending summon (a switch mid-flight
  // waits for the auto-landing, then boards the other craft).
  function handleRoverChange(next) {
    setRover(next);
    roverActiveRef.current = !!next.active;
    if (!next.active && pendingSummonRef.current) {
      const pending = pendingSummonRef.current;
      pendingSummonRef.current = null;
      summonVehicle(pending);
    }
  }

  function handleShipChange(next) {
    setShip(next);
    shipActiveRef.current = !!next.active;
    if (!next.active) {
      setMode((prev) => (prev === "fly" ? "walk" : prev));
      if (pendingSummonRef.current) {
        const pending = pendingSummonRef.current;
        pendingSummonRef.current = null;
        summonVehicle(pending);
      }
    }
  }

  // Entering a space destination: the pull hands the camera to
  // the body, then the route opens — the sun to the Sun Base
  // (with ?from=mars-2 so its way back returns here), the red
  // moon to its own walkable world.
  function handleSpaceEnter(route) {
    if (typeof route === "string" && route) {
      sfxUi("mars2-space-enter");
      router.push(route);
    }
  }


  // Touch stick (the universal controls core): the scene reads
  // these keys for walking AND for driving the rover, so the
  // stick drives both. 0.2 dead zone, so a resting thumb never
  // creeps the walker. The keyboard writes the same keys; a stick
  // release centres them (a held key + stick together is the one
  // overlap — the stick wins while it is held).
  const onMarsMove = (x, y) => {
    const k = inputRef.current.keys;
    k.fwd = y > 0.2;
    k.back = y < -0.2;
    k.left = x < -0.2;
    k.right = x > 0.2;
  };

  const presets = [["Dawn", 0.26], ["Day", 0.5], ["Dusk", 0.72], ["Night", 0.95]];
  const clock = useMemo(() => {
    try {
      const place = getDayNightPlace();
      return dayNightFor(Date.now(), place.lat, place.lon).clock;
    } catch {
      return "";
    }
  }, [time]);

  // The under-screen controls, as shared fragments: the same
  // controls render below the stage in the normal layout and
  // inside the stage in fullscreen (Merlin, Nov 17 ~22:09 — in
  // fullscreen the fixed stage covers the page below it, so the
  // TIME slider, presets and WALK/RIDE/ORBIT were unreachable).
  // Same handlers, same orbs — only where they live changes.
  // The status line — the "information script" that already
  // sits top-left (the roverbar's text). One fragment, two homes:
  // the roverbar itself (normal layout, and fullscreen while the
  // merged panel is minimized) and the merged panel's header row
  // (fullscreen while it is open). Same words either way.
  const statusLine = ship.active ? (
    <span><b>◉ IN FLIGHT</b> · {ship.speedKmh.toFixed(0)} km/h · ALT {ship.altitudeM.toFixed(0)} m · AXIS {flightAxis === "vertical" ? "VERTICAL" : "HORIZONTAL"}{ship.landing ? " · LANDING…" : ""}{ship.landBlocked ? " · FLY BACK OVER THE DUNES TO LAND" : ""}</span>
  ) : rover.active ? (
    <span><b>◉ ROVER ACTIVE</b> · {rover.speedKmh.toFixed(0)} km/h · top {roverSpeedKmh(ROVER_TOP_SPEED_MPS).toFixed(0)} km/h</span>
  ) : (
    <span><b>○ ON FOOT</b> · walk {WALK_SPEED_MPS.toFixed(0)} m/s — summon the rover to drive, or the ship to fly</span>
  );
  const timeSlider = (
    <div className="ctl">
      <span>TIME</span>
      <input type="range" min="0" max="1000" value={Math.round(time * 1000)}
        onChange={(e) => setManualTime(Number(e.target.value) / 1000)} aria-label="Time of day" />
      <span className="clock">{timeString(time)} · {timeLabel(time)}{liveTime ? " · LIVE" : " · MANUAL"}{clock ? ` · ${clock}` : ""}</span>
    </div>
  );
  const timeOrbs = (
    <>
      {presets.map(([label, t], i) => {
        const Icon = PRESET_ICONS[i % PRESET_ICONS.length];
        return (
          <OrbButton key={label} accent="#e07840" onClick={() => { setManualTime(t); sfxUi("mars2-ui-tap"); }} ariaLabel={`Set time to ${label}`}>
            <Icon /><OrbLabel>{label.toUpperCase()}</OrbLabel>
          </OrbButton>
        );
      })}
    </>
  );
  const modeOrbs = (
    <>
      {/* SUMMON opens the vehicle menu (rover + ship — the unify
          pattern): one orb, two rides, each wearing its own
          graphic and no words on the orb itself. */}
      <OrbButton accent="#e07840" fn="summon" onClick={() => { setVehicleMenuOpen(true); sfxUi("mars2-ui-tap"); }} ariaLabel="Summon rover or ship">
        <OrbLabel>SUMMON</OrbLabel>
      </OrbButton>
      {/* Cross-link orbs (Merlin, Dec 8, 2026): JUPITER 1 goes to Jupiter 1, PORT goes to the hub landing facing the Venus Port (and the owned docked ships). The label reads JUPITER — the full name rides in the aria-label. */}
      <OrbButton accent="#e07840" active={muted} onClick={toggleMute} aria-pressed={muted} ariaLabel={muted ? "Unmute Mars 2 sounds" : "Mute Mars 2 sounds"} title={muted ? "Sound off — tap to unmute" : "Sound on — tap to mute"}>
        <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>{muted ? "🔇" : "🔊"}</span>
        <OrbLabel>{muted ? "MUTED" : "SOUND"}</OrbLabel>
      </OrbButton>
      <OrbButton accent="#d8b48a" onClick={() => { sfxUi("mars2-ui-tap"); router.push("/jupiter-1"); }} ariaLabel="Go to Jupiter 1">
        <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>♃</span>
        <OrbLabel>JUPITER</OrbLabel>
      </OrbButton>
    </>
  );

  return (
    <main className="mars2">
      <div className="mars2-bg" aria-hidden="true" />
      <style>{`
        .mars2 { min-height: 100dvh; background: #120806; color: #f6e8da; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; display: flex; flex-direction: column; position: relative; }
        .mars2-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none;
          background: radial-gradient(120% 90% at 50% 0%, #3a1c0d 0%, #22100a 45%, #120806 100%); }
        .mars2 > *:not(.mars2-bg) { position: relative; z-index: 1; }
        .mars2 header { padding: 18px 20px 10px; }
        .mars2 .kicker { font-size: 11px; letter-spacing: 4px; color: ${ACCENT}; text-transform: uppercase; }
        .mars2 h1 { margin: 4px 0 2px; font-size: clamp(1.6rem, 5vw, 2.6rem); letter-spacing: 6px; font-weight: 800; }
        .mars2 .sub { color: #c99a78; font-size: 0.9rem; max-width: 60ch; }
        .mars2 .stage { position: relative; margin: 10px 16px 0; border: 1px solid #5a3220; border-radius: 14px; overflow: hidden; height: min(62dvh, 560px); min-height: 320px; background: #000; }
        .mars2 .stage canvas { touch-action: none; }
        .mars2 .roverbar { position: absolute; left: 12px; top: ${12 + MARS2_COMPASS_TOP_OFFSET_PX}px; z-index: 5;
          max-width: min(50%, calc(100% - 92px));
          background: linear-gradient(rgba(16,7,3,0.93), rgba(16,7,3,0.93)); border: 1px solid ${ACCENT}; border-radius: 10px; padding: 10px 14px;
          font-size: 0.8rem; letter-spacing: 1px; color: #f0dcc8; }
        .mars2 .roverbar b { color: ${ACCENT}; }
        .mars2 .controls { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 14px 20px; }
        .mars2 .ctl { display: flex; align-items: center; gap: 10px; font-size: 0.8rem; letter-spacing: 1px; color: #c99a78; }
        .mars2 input[type="range"] { width: 150px; accent-color: ${ACCENT}; }
        .mars2 button { min-height: 44px; min-width: 44px; padding: 10px 16px; border-radius: 8px; border: 1px solid #5a3220; background: #1c0d06; color: #f6e8da; font-size: 0.8rem; letter-spacing: 1px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
        .mars2 button.on { background: ${ACCENT}; border-color: ${ACCENT}; color: #160a04; font-weight: 700; }
        .mars2 button.rover { border-color: ${ACCENT}; }
        .mars2 .clock { font-variant-numeric: tabular-nums; color: #fff; font-weight: 700; }
        .mars2 .world { margin: 0 16px 20px; border: 1px solid #5a3220; border-radius: 14px; padding: 16px 18px; background: rgba(20,9,4,0.72); }
        .mars2 .world h3 { margin: 0 0 4px; font-size: 0.95rem; letter-spacing: 3px; color: ${ACCENT}; }
        .mars2 .world .biome { color: #e8b48a; font-size: 0.85rem; letter-spacing: 1px; margin-bottom: 10px; }
        .mars2 .vitals { font-size: 0.82rem; color: #c99a78; letter-spacing: 1px; line-height: 1.7; }
        .mars2 .fs-controls { position: absolute; left: 10px; right: 10px; bottom: calc(168px + env(safe-area-inset-bottom, 0px)); z-index: 6;
          display: flex; flex-direction: column; gap: 10px; align-items: center; pointer-events: auto;
          background: linear-gradient(rgba(16,7,3,0.93), rgba(16,7,3,0.93)); border: 1px solid ${ACCENT}; border-radius: 14px; padding: 10px 12px; }
        .mars2 .fs-controls .fs-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; width: 100%; }
        .mars2 .fs-controls .fs-head { display: flex; gap: 8px; align-items: center; justify-content: space-between; width: 100%; }
        .mars2 .fs-controls .fs-status { flex: 1 1 auto; text-align: left; font-size: 0.8rem; letter-spacing: 1px; color: #f0dcc8; }
        .mars2 .fs-controls .fs-status b { color: ${ACCENT}; }
        .mars2 .fs-controls .ctl { flex: 1 1 100%; flex-wrap: wrap; justify-content: center; }
        .mars2 .fs-controls input[type="range"] { flex: 1 1 120px; min-width: 100px; width: auto; }
      `}</style>

      <header>
        <div className="kicker">ARES // OLYMPUS SURFACE PROGRAM</div>
        <h1>MARS 2</h1>
        <div className="sub">{MARS2_WORLD_NAME} — the successor world. Same red Mars, a new reason to be here: rovers. Walk the dunes, or summon the {ROVER_NAME} and drive them — Olympus Mons on the horizon, dust devils crossing the flats, the ARES outpost waiting at the end of the track. And above it all, space: summon the {SHIP_NAME}, float up out of Mars, and look out at the solar system — the sun, the red moon, Earth, Jupiter and the Moon are real places now, and the other planets hang there to fly to.</div>
      </header>

      <div className="stage" style={fullscreen ? { position: "fixed", inset: 0, zIndex: 80, margin: 0, height: "100dvh", borderRadius: 0, border: "none" } : undefined}>
        {/* Compass strip (Merlin, Nov 25, 2026): the header of the
            stage — heading, ticks, home (green) + friends' (blue)
            outpost markers. The other top controls drop below it
            by MARS2_COMPASS_TOP_OFFSET_PX, so nothing overlaps. */}
        <Mars2Compass
          headingDeg={pose ? pose.headingDeg : 0}
          position={pose ? { x: pose.x, z: pose.z } : null}
          home={homeSite}
          friends={friendsOutposts}
          miningAreas={areas}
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
        <Mars2Scene
          profile={profile}
          worldKey={MARS2_SEED}
          timeOfDay={time}
          mode={mode}
          inputRef={inputRef}
          roverCmd={roverCmd}
          onRoverChange={handleRoverChange}
          buildMode={buildMode}
          buildState={buildState}
          buildPlots={plots}
          buildAreas={areas}
          buildDepotBonus={depotBonus}
          selectedPlotId={selectedPlotId}
          onSelectPlot={handleSelectPlot}
          jumpRef={jumpRef}
          onRespawn={handleRespawn}
          shipCmd={shipCmd}
          onShipChange={handleShipChange}
          flightAxis={flightAxis}
          onSpaceEnter={handleSpaceEnter}
          outpostSiteOverride={outpostSiteOverride}
          onPoseChange={setPose}
        />
        {/* Build mode panel — inside the stage, so it stays
            reachable in fullscreen too (the fixed stage covers
            the page below it). Sits below the Thule pill, clear
            of the roverbar, joystick, JUMP and fullscreen orb. */}
        {buildMode && (
          <>
            <BuildPanel
              plots={plots}
              areas={areas}
              state={buildState}
              wallet={wallet}
              selectedPlotId={selectedPlotId}
              onSelectPlot={handleSelectPlot}
              onBuildMine={handleBuildMine}
              onBuildBarracks={handleBuildBarracks}
              onBuildDepot={handleBuildDepot}
              onUpgrade={handleUpgrade}
              onCollect={handleCollect}
              onCollectAll={handleCollectAll}
              onBoost={handleBoost}
              onTrade={handleTrade}
              depotBonus={depotBonus}
              onRecruit={handleRecruit}
              onAssignCrew={handleAssignCrew}
              onClose={() => { setBuildMode(false); setSelectedPlotId(null); setBuildPanelCollapsed(false); }}
              onCollapse={() => setBuildPanelCollapsed(true)}
              collapsed={buildPanelCollapsed}
              onExpand={() => setBuildPanelCollapsed(false)}
              notice={buildNotice}
            />
            {/* THE PICKAXE RETURN (Merlin, Nov 29 ~20:30): offered
                only while a return record waits — the pickaxe is
                earned, and the way back is the wall in Moria it
                came from. A circle orb, like every control under a
                game screen (the orb-controls law — no rectangular
                button element in this page). The record is consumed
                on Middle-earth entry, where the walker spawns at
                that wall. */}
          </>
        )}
        {/* Universal controls core (Merlin, Nov 16 ~03:49): the
            fixed joystick bottom-left + the docked JUMP orb (walk
            mode only, and only while the rover is parked — the
            rover has no jump) + the fullscreen orb at the very
            top right. The roverbar above already carries the
            instructions, so no hint pill here — except in flight,
            where the AXIS switch needs one line of teaching.
            Mars 2 has no backpack, no weapon and no merchant, so
            those core slots stay off — nothing invented. */}
        <ControlsCore world="mars-2" accent={ACCENT} joystickBg={stickBg} hideCharacterPicker hideStreamingDrones
          topOffsetPx={MARS2_COMPASS_TOP_OFFSET_PX}
          onMove={mode === "orbit" ? undefined : onMarsMove}
          onJump={mode === "walk" && !rover.active ? () => { jumpRef.current = true; sfxUi("mars2-jump"); } : undefined}
          columnBottom={96}
          hint={mode === "fly" ? (flightAxis === "vertical" ? "AXIS VERTICAL — stick up climbs, down descends" : "AXIS HORIZONTAL — stick up goes faster · tap AXIS to climb") : undefined}
        >
          {/* LIVE / WALK / OUT / AXIS / ORBIT / BUILD / PORT / MORIA /
              PANEL live inside the REALM orb panel (Merlin, Dec 21
              2026). SUMMON and JUPITER stay in the controls strip
              exactly as they were — his call, not placed here. */}
          <OrbButton accent="#e07840" active={liveTime} onClick={() => { resumeLiveTime(); sfxUi("mars2-ui-tap"); }} aria-pressed={liveTime} ariaLabel="Follow real time">
            <IcSun /><OrbLabel>LIVE</OrbLabel>
          </OrbButton>
          <OrbButton accent="#e07840" active={mode === "walk"} onClick={() => toggleMode("walk")} aria-pressed={mode === "walk"} ariaLabel={mode === "walk" ? "Walking" : "Walk"}>
            <IcRoute /><OrbLabel>WALK</OrbLabel>
          </OrbButton>
          {/* OUT dismounts whichever ride is out: the rover steps out
              beside it; the ship lands first, then steps out. */}
          {ship.active && (
            <OrbButton accent="#e07840" onClick={() => { dismountActiveVehicle(); sfxUi("mars2-ui-tap"); }} ariaLabel="Land and step out of the ship">
              <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⬇</span>
              <OrbLabel>OUT</OrbLabel>
            </OrbButton>
          )}
          {rover.active && (
            <OrbButton accent="#e07840" onClick={() => { dismountActiveVehicle(); sfxUi("mars2-ui-tap"); }} ariaLabel="Dismount rover">
              <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⬇</span>
              <OrbLabel>OUT</OrbLabel>
            </OrbButton>
          )}
          {/* FLIGHT AXIS (the hub's pill, as an orb): HORIZONTAL flies
              level — the stick's push is speed; VERTICAL climbs — the
              stick's push is up/down. Only while flying. */}
          {ship.active && (
            <OrbButton accent="#e07840" fn="flight-axis" active={flightAxis === "vertical"} onClick={() => { setFlightAxis((a) => (a === "vertical" ? "horizontal" : "vertical")); sfxUi("mars2-ui-tap"); }} aria-pressed={flightAxis === "vertical"} ariaLabel={flightAxis === "vertical" ? "Flight axis vertical — stick up climbs" : "Flight axis horizontal — stick up goes faster"}>
              <OrbLabel>AXIS</OrbLabel>
            </OrbButton>
          )}
          <OrbButton accent="#e07840" active={mode === "orbit"} onClick={() => { setMode("orbit"); sfxUi("mars2-ui-tap"); }} aria-pressed={mode === "orbit"} ariaLabel={mode === "orbit" ? "Orbiting" : "Orbit"}>
            <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>◍</span>
            <OrbLabel>ORBIT</OrbLabel>
          </OrbButton>
          {/* BUILD MODE (Merlin, Nov 17, 2026): plots appear on the
              terrain, mines in the mining areas, barracks for crew.
              An overlay mode — the walker still walks, drives and
              flies while it is on. */}
          <OrbButton accent="#e07840" active={buildMode} onClick={() => { setBuildMode((b) => !b); setSelectedPlotId(null); setBuildPanelCollapsed(false); sfxUi("mars2-ui-tap"); }} aria-pressed={buildMode} ariaLabel={buildMode ? "Exit build mode" : "Enter build mode"}>
            <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⬢</span>
            <OrbLabel>BUILD</OrbLabel>
          </OrbButton>
          <OrbButton accent="#e8c88a" onClick={() => { sfxUi("mars2-ui-tap"); router.push("/?to=venus-port"); }} ariaLabel="Go to the Venus Port">
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⚓</span>
            <OrbLabel>PORT</OrbLabel>
          </OrbButton>
          {buildMode && moriaReturnOffer && (
            <OrbButton accent="#e07840" onClick={() => router.push("/middle-earth")} ariaLabel="Return to Moria">
              <span aria-hidden="true">⛏️</span><OrbLabel>MORIA</OrbLabel>
            </OrbButton>
          )}
          {fullscreen && !buildMode && panelMinimized && (
            <OrbButton fn="expand" ariaLabel="Expand Mars 2 controls" title="Expand Mars 2 controls" onClick={() => setPanelMinimized(false)}>
              <OrbLabel>PANEL</OrbLabel>
            </OrbButton>
          )}
        </ControlsCore>
        {/* The roverbar — the information script, top-left. It
            shows whenever the merged panel is NOT open in
            fullscreen: in the normal layout always, and in
            fullscreen while the panel is minimized (the orb sits
            directly under it). While the panel is open, the same
            status line is the panel's header row, so the roverbar
            hides — one status line, never two. */}
        {(!fullscreen || panelMinimized) && (
          <div className="roverbar" aria-live="polite" style={{ backgroundImage: infobarBg ? `url(${infobarBg})` : undefined, backgroundSize: 'cover' }}>
            {statusLine}
            {showMineHint && (
              <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <span>
                  <b>⛏ NEW BUILDER?</b> Follow a mine marker on the compass (⛏ ◆ ⬡ ❄ + distance), open BUILD inside the area — first mine free. Tap <b>i</b> for the legend.
                </span>
                <button
                  type="button" onClick={dismissMineHint}
                  aria-label="Dismiss the mine-finding hint"
                  style={{ background: 'transparent', border: `1px solid ${ACCENT}`, color: '#f0dcc8', borderRadius: 999, width: 22, height: 22, fontSize: 11, lineHeight: 1, cursor: 'pointer', padding: 0, flexShrink: 0 }}
                >✕</button>
              </div>
            )}
          </div>
        )}
        {/* The vehicle menu: rover + ship orbs with their own
            graphics, no words on the orbs — the unify pattern. */}
        {vehicleMenuOpen && (
          <VehicleSelectMenu
            options={vehicleOptions}
            selectedId={ship.active ? SHIP_ID : (rover.active ? ROVER_ID : null)}
            onSelect={(opt) => summonVehicle(opt.id)}
            onClose={() => setVehicleMenuOpen(false)}
            title="Choose your ride"
            accent={ACCENT}
          />
        )}
        {/* Fullscreen controls (Merlin, Nov 17 ~22:09): the fixed
            stage covers the page below it, so the under-screen
            controls move INSIDE the stage while fullscreen is on —
            the same fragments, parked above the joystick row (the
            stick's top edge sits 138 px + safe-area off the floor,
            so the panel's 150 px + safe-area floor clears it by
            12 px) where they never cover the stick, JUMP, roverbar,
            Thule pill or the fullscreen orb. Normal layout keeps
            them below the stage, exactly as before. They hide
            while build mode is on (dive round item 4, Nov 24):
            the strip runs ~390 px tall once its orb rows wrap, and
            it ran under the build panel at both widths — the panel
            owns the stage while building, and its own ✕ exits
            build mode, which brings the strip back. */}
        {fullscreen && !buildMode && (
          <>
            {!panelMinimized && (
              <div className="fs-controls" role="group" aria-label="Mars 2 controls">
                <div className="fs-head">
                  <span className="fs-status">{statusLine}</span>
                  <OrbButton fn="minimize" size={40} ariaLabel="Minimize panel" title="Minimize panel" onClick={() => setPanelMinimized(true)} />
                </div>
                <div className="fs-row">{timeSlider}</div>
                <div className="fs-row">{timeOrbs}</div>
                <div className="fs-row">{modeOrbs}</div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Under-screen controls — circle orbs only (Merlin, Nov 16 —
          standing law). The TIME slider stays a slider: a continuous
          range input has no orb form, and its thumb is already a
          circle. The maximize orb lives on the stage itself, top
          right, via the controls core. In fullscreen these live
          inside the stage instead (see .fs-controls above) — the
          fixed stage covers this part of the page. */}
      {!fullscreen && (
        <>
          <div className="controls" style={{ paddingRight: 92 }}>
            {timeSlider}
            {timeOrbs}
          </div>

          <div className="controls" style={{ paddingTop: 0 }}>
            {modeOrbs}
          </div>
        </>
      )}

      <section className="world" aria-label="World profile">
        <h3>{MARS2_WORLD_NAME}</h3>
        <div className="biome">Dune Sea · Seed {MARS2_SEED} · Successor to Mars 1</div>
        <div className="vitals">
          ROVER {ROVER_NAME} · TOP {roverSpeedKmh(ROVER_TOP_SPEED_MPS).toFixed(0)} KM/H · 6 WHEELS · CAMERA MAST · HIGH-GAIN DISH<br />
          SHIP {SHIP_NAME} · TOP {shipSpeedKmh(SHIP_TOP_SPEED_MPS).toFixed(0)} KM/H · SEE-THROUGH ORB · FLOATS UP OUT OF MARS · THE SOLAR SYSTEM FROM INSIDE IT<br />
          WALK {WALK_SPEED_MPS.toFixed(0)} M/S ON FOOT · OLYMPUS MONS ON THE HORIZON · DUST DEVILS · ARES OUTPOST · DAY / NIGHT ON THE REAL CLOCK
        </div>
        <div style={{ opacity: 0.55, fontSize: 11, marginTop: 8 }}>{MARS2_SOUND_CREDIT}</div>
      </section>
    </main>
  );
}
