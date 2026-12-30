'use client';

// STAR WARS — open-world galaxy pocket universe.
// Modes: menu | crawl | map | zone.
// map  -> galaxy.js spiral map (tap a planet to select, Travel to launch).
// zone -> buildZone(THREE, PLANETS[id], T): walk or fly per planet kind,
//         with beat detection (checkpoints -> target) wired to data.js progress.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { buildGalaxy } from './galaxy';
import { buildZone } from './zone';
import * as T from './textures';
import {
  CHAPTERS, PLANETS, createProgress, chapterIndexOf,
  isChapterUnlocked, isPlanetUnlocked, completeBeat, completeMission,
  isMissionDone, planetMissionsDone, DIFFICULTY_LABELS,
  chapterBeatsDone, loadProgress, saveProgress,
} from './data';
import { createWalker, stepWalker, applyLook, walkerCamera } from '@/lib/world/walk-controls';
import { createKeyInput, attachDragLook } from '@/lib/world/walk-input';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import BackpackHud from '@/components/backpack/BackpackHud';
import {
  mountVehicle, dismountPoint, parkVehicle, stepVehicle,
  vehicleInPromptRange, chaseCameraPose, VEHICLE_TYPES,
} from './vehicles';
import VehicleSelectMenu from '@/components/world/VehicleSelectMenu';
import { starWarsVehicleOptions, summonSpawnPose } from '@/lib/world/vehicle-select';
import { speederInPromptRange, speederDismountSpot } from './riding';
import {
  gridSlots, raceGates, createRace, stepRace, aiInput, damagePod,
  collisionDamage, wallDamage, stepPodSystems, respawnPose,
  standings, racerPlace, POD_PLAYER_SLOT, cutsceneState,
  startCutsceneCamera, finishCutsceneCamera, POD_CUTSCENE_TOTAL,
  POD_FINISH_CUTSCENE,
} from '@/lib/pod-racing/race';
import { graphicForPlanet, artScrimBackground, NEUTRAL_GRAPHIC } from '../../lib/star-wars/menu-graphics';
import { lifeFor } from './operators';
import { isFxEnabled } from '@/lib/fx';
import { createSoundEngine } from '@/lib/sound/engine';
import { SEED_PROFILES } from '@/lib/sound/seed-profiles';
import {
  STARWARS_SOUND_PROFILES,
  STARWARS_AMBIENT_ID,
} from '@/lib/starwars/sounds';

const BANNER_CLEAR = 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))';
const BOTTOM_CLEAR = 'max(1.5rem, calc(env(safe-area-inset-bottom) + 1rem))';
// The planet card floats well clear of the global Concourse Orb
// (bottom-right) so its buttons never hide behind it.
const CARD_CLEAR = 'max(7.5rem, calc(env(safe-area-inset-bottom) + 6.5rem))';

/* Deterministic CSS starfield + nebula wash for the DOM screens
 * (menu / crawl) — the canvas only renders in map and zone modes. */
function StarBackdrop() {
  const stars = useMemo(() => {
    let a = 987654321;
    const rnd = () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return Array.from({ length: 110 }, (_, i) => ({
      key: i,
      left: (rnd() * 100).toFixed(2) + '%',
      top: (rnd() * 100).toFixed(2) + '%',
      size: rnd() < 0.85 ? 1.5 : 2.6,
      delay: (rnd() * 5).toFixed(2) + 's',
      dur: (3 + rnd() * 4).toFixed(2) + 's',
    }));
  }, []);
  return (
    <div style={styles.starWrap} aria-hidden="true">
      <div style={{ ...styles.nebula, ...styles.nebulaA }} />
      <div style={{ ...styles.nebula, ...styles.nebulaB }} />
      {stars.map((s) => (
        <span key={s.key} style={{
          position: 'absolute', left: s.left, top: s.top,
          width: s.size, height: s.size, borderRadius: '50%',
          background: '#dfe8ff',
          animation: `swTwinkle ${s.dur} ease-in-out ${s.delay} infinite`,
        }} />
      ))}
    </div>
  );
}

/* Shortest signed arc between two headings, for drag-steering a
 * mounted vehicle without a 2π snap. */
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// A beat counts as done. data.js stores it as progress.beatsDone[planetId].
function beatDone(progress, planetId) {
  if (!progress) return false;
  if (progress.beatsDone && progress.beatsDone[planetId]) return true;
  // fallbacks for other plausible shapes
  if (progress.beats && progress.beats[planetId]) return true;
  if (Array.isArray(progress.done) && progress.done.includes(planetId)) return true;
  return false;
}

const SAGA = (CHAPTERS || [])
  .flatMap((c) => c.planets || [])
  .filter((id) => PLANETS && PLANETS[id]);

export default function StarWarsPage() {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null); // created once per page lifetime
  const contextGuardRef = useRef(null); // one context-loss guard for that renderer
  const joyRef = useRef({ x: 0, y: 0 });
  const toastTimer = useRef(null);
  const introRef = useRef(false);
  // Rideable vehicles: the zone effect owns the drive state and
  // fills vehicleApiRef with mount/dismount for the HUD buttons.
  const vehicleApiRef = useRef(null);
  const ridePromptRef = useRef(null);

  const [mode, setMode] = useState('menu'); // menu | crawl | map | zone
  const [planetId, setPlanetId] = useState(null);
  // How the current world was entered: { kind: 'mission', missionId } or
  // { kind: 'roam' }. Null outside a zone.
  const [entry, setEntry] = useState(null);
  const [cardView, setCardView] = useState('main'); // planet card: main | missions
  const [elapsed, setElapsed] = useState(0); // mission clock, seconds
  const [finishInfo, setFinishInfo] = useState(null); // { seconds, par } at completion
  const missionStartRef = useRef(0);
  const [progress, setProgress] = useState(() => {
    try {
      const p = loadProgress();
      return p || createProgress();
    } catch {
      return createProgress();
    }
  });
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState('');
  const [intro, setIntro] = useState(false);
  const [beatState, setBeatState] = useState(null); // { reached, total }
  const [beatOverlay, setBeatOverlay] = useState(false);
  const [webglFail, setWebglFail] = useState(false);
  const [crawlIdx, setCrawlIdx] = useState(0);
  const [ridePrompt, setRidePrompt] = useState(null); // vehicle id offering a ride
  const [mountedId, setMountedId] = useState(null); // vehicle id being driven
  // VEHICLE SELECTION MENU (Merlin, Nov 16 ~03:49 — workstream E):
  // Star Wars can summon MORE THAN ONE vehicle, so SUMMON opens
  // the menu instead of summoning directly. zoneVehicles is the
  // zone's parked roster ({ id, type }) for the menu; the summon
  // itself runs through vehicleApiRef (the zone effect owns the
  // walker + groundHeight it needs).
  const [showVehicleMenu, setShowVehicleMenu] = useState(false);
  const [zoneVehicles, setZoneVehicles] = useState([]);
  const [lifeCard, setLifeCard] = useState(null); // tapped life: { name, line, kind, planet }
  const [roamCard, setRoamCard] = useState(true); // free-roam banner: full card -> chip
  /* POD RACE HUD (Merlin Dec 29, 2026): place/lap/damage/heat +
   * standings, fed by the zone effect; boost/repair orbs write refs
   * the drive step reads. */
  const [raceHud, setRaceHud] = useState(null);
  const [repairOn, setRepairOn] = useState(false);
  const boostRef = useRef(false);
  const repairRef = useRef(false);

  // Sounds (Dec 4, 2026): real recordings through the shared engine.
  // The engine is created once per page lifetime; the zone effect
  // below plays sounds with real source/listener positions, and menu
  // actions play centred UI sounds. Mute follows the launcher FX
  // setting (isFxEnabled) at creation — the launcher gear is the
  // mute control.
  const soundRef = useRef(null);
  const soundLogRef = useRef([]);
  const getSound = useCallback(() => {
    if (!soundRef.current) {
      const eng = createSoundEngine({ profiles: [...SEED_PROFILES, ...STARWARS_SOUND_PROFILES] });
      eng.setMuted(!isFxEnabled());
      soundRef.current = eng;
      if (typeof window !== 'undefined') window.__starwarsSound = { engine: eng, log: soundLogRef.current };
    }
    return soundRef.current;
  }, []);
  // Sound log: last 50 plays, for the headless probe and phone
  // debugging (window.__starwarsSound). Entries: { id, played, reason, dist }.
  const playSfx = useCallback((id, sourcePos, listenerPos) => {
    const sound = getSound();
    const from = sourcePos || null;
    const to = listenerPos || null;
    const dist = from && to
      ? Math.hypot(from.x - to.x, (from.y || 0) - (to.y || 0), from.z - to.z)
      : null;
    const res = sound.playSound(id, null, from, to);
    soundLogRef.current.push({ id, played: res.played, reason: res.reason, dist: dist == null ? null : Math.round(dist * 10) / 10 });
    if (soundLogRef.current.length > 50) soundLogRef.current.shift();
    return res;
  }, [getSound]);
  const sfxUi = useCallback((id) => playSfx(id, null, null), [playSfx]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => { introRef.current = intro; }, [intro]);

  // FX system: unlock the sound engine on the first gesture (deep
  // links may land here without passing through the hub).
  useEffect(() => {
    const unlock = () => getSound().unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      try { soundRef.current?.stopLoop(STARWARS_AMBIENT_ID); } catch { /* noop */ }
    };
  }, [getSound]);

  /* Free-roam banner law (Merlin QA 2026-10-23): the full "no
   * objectives" card shows on entry, then fades after ~6 s of
   * exploring to a small persistent mode chip — it never sits
   * top-centre forever again. */
  useEffect(() => {
    if (mode !== 'zone' || !entry || entry.kind !== 'roam') return undefined;
    if (intro) { setRoamCard(true); return undefined; }
    const t = setTimeout(() => setRoamCard(false), 6000);
    return () => clearTimeout(t);
  }, [mode, entry, intro]);

  const doneCount = SAGA.filter((id) => beatDone(progress, id)).length;

  // ---------- menu actions ----------
  const beginSaga = useCallback(() => {
    const idx = (CHAPTERS || []).findIndex((c, i) => {
      if (!isChapterUnlocked(progress, i)) return false;
      const { done, total } = chapterBeatsDone(progress, i);
      return done < total;
    });
    if (idx >= 0) {
      setCrawlIdx(idx);
      setMode('crawl');
    } else {
      setMode('map');
    }
  }, [progress]);

  // Enter a world. kind: 'mission' (with missionId) or 'roam'.
  // Progress and unlocks only ever change in mission mode.
  const travelTo = useCallback((id, kind, missionId) => {
    // Travelling to a planet: the hyperspace jump recording.
    getSound().unlock();
    sfxUi('starwars-jump');
    setSelectedId(null);
    setCardView('main');
    setBeatOverlay(false);
    setBeatState(null);
    setFinishInfo(null);
    setElapsed(0);
    missionStartRef.current = 0;
    setEntry(kind === 'roam' ? { kind: 'roam' } : { kind: 'mission', missionId: missionId || null });
    setPlanetId(id);
    setIntro(true);
    setMode('zone');
  }, [getSound, sfxUi]);

  const startExploring = useCallback(() => {
    // Dismissing the zone intro is the gesture: the bridge-tone bed
    // starts here, never over the greeting overlay.
    missionStartRef.current = performance.now();
    setIntro(false);
    getSound().unlock();
    getSound().startLoop(STARWARS_AMBIENT_ID);
  }, [getSound]);

  // Mission clock: ticks while a mission is live (intro dismissed, not
  // yet complete). Drives the par display in the HUD.
  useEffect(() => {
    if (mode !== 'zone' || !entry || entry.kind !== 'mission' || intro || beatOverlay) return;
    const iv = setInterval(() => {
      if (missionStartRef.current) {
        setElapsed(Math.floor((performance.now() - missionStartRef.current) / 1000));
      }
    }, 500);
    return () => clearInterval(iv);
  }, [mode, entry, intro, beatOverlay]);

  // ---------- one render loop, keyed by mode + planet ----------
  useEffect(() => {
    if (mode !== 'map' && mode !== 'zone') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let renderer = rendererRef.current;
    if (!renderer) {
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      } catch (e) {
        setWebglFail(true);
        return;
      }
      rendererRef.current = renderer;
      // Context-loss guard (fleet rollout 2026-10-15): one guard for the
      // page-lifetime renderer — transient losses heal in place, a loss
      // that stays gone surfaces the FEED LOST fallback, and frame()
      // freezes while the context is lost. The renderer lives for the
      // page's lifetime and is never disposed, so neither is the guard.
      contextGuardRef.current = guardCanvasContext(canvas, { label: 'STAR WARS' });
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2500);
    camera.rotation.order = 'YXZ';

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(dpr);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();
    let cleanup = null;

    // ================= MAP =================
    if (mode === 'map') {
      scene.add(new THREE.AmbientLight(0xffffff, 0.9));
      const dir = new THREE.DirectionalLight(0xffffff, 1.2);
      dir.position.set(40, 60, 20);
      scene.add(dir);

      const galaxy = buildGalaxy(THREE, canvas, PLANETS, CHAPTERS, progress,
        (id) => {
          if (isPlanetUnlocked(progress, id)) {
            sfxUi('starwars-ui-tap');
            setSelectedId(id);
            setCardView('main');
          } else {
            // The blocking chapter is the earliest unlocked-but-incomplete one.
            const blocking = (CHAPTERS || []).find((c, i) => {
              if (!isChapterUnlocked(progress, i)) return false;
              try {
                const { done, total } = chapterBeatsDone(progress, i);
                return done < total;
              } catch { return false; }
            });
            const ci = chapterIndexOf(id);
            const ch = blocking || CHAPTERS[ci];
            showToast(ch ? `Finish ${ch.title} first` : 'Finish the previous episode first');
          }
        },
        camera
      );
      scene.add(galaxy.group);
      camera.position.set(0, 30, 52);
      camera.lookAt(0, 0, 0);

      const frame = (now) => {
        if (cancelled) return;
        if (contextGuardRef.current && contextGuardRef.current.isLost()) { raf = requestAnimationFrame(frame); return; } // frozen while the context is gone
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        galaxy.update(now / 1000, dt);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      cleanup = () => galaxy.dispose();
    }

    // ================= ZONE =================
    if (mode === 'zone' && planetId && PLANETS[planetId]) {
      const def = PLANETS[planetId];
      const roam = !!entry && entry.kind === 'roam';
      const mission = !roam
        ? ((def.missions || []).find((m) => m.id === (entry && entry.missionId)) || def.beat || null)
        : null;
      const zone = buildZone(THREE, def, T, roam ? { freeRoam: true } : { mission });
      scene.add(zone.group);
      // The parked roster, for the vehicle selection menu (one
      // landspeeder + five grid podracers, each with its own vid).
      setZoneVehicles((zone.vehicles || []).map((v) => ({ id: v.id, type: v.type })));
      if (def.sky) scene.background = new THREE.Color(def.sky);
      if (def.fog) scene.fog = new THREE.FogExp2(new THREE.Color(def.fog), def.fogDensity || 0.015);

      const detachers = [];
      const spawn = zone.spawn || { x: 0, z: 0, yaw: 0 };
      const isFly = def.kind === 'fly';

      // Beat markers are the zone's own beams now (zone.js): one gold
      // beam per checkpoint, the target's light pillar, each standing
      // on a flat ground-zone disc. No page-owned rings — the
      // reached-state colour lives on the beams and zones instead
      // (checkBeat below turns a reached beam + its zone green). The
      // beams and zones ride in zone.group, so zone.dispose() owns
      // their cleanup.

      const total = (zone.checkpoints || []).length + (zone.target ? 1 : 0);
      setBeatState({ reached: 0, total });
      let reached = 0;
      let done = false;

      const complete = () => {
        if (done || cancelled) return;
        done = true;
        // Mission mode only — free roam never reaches here (the zone
        // was built with no beat), and never writes progress.
        const np = mission
          ? completeMission(progress, planetId, mission.id)
          : completeBeat(progress, planetId);
        try { saveProgress(np); } catch (e) { /* storage may be unavailable */ }
        setProgress(np);
        const secs = missionStartRef.current
          ? Math.floor((performance.now() - missionStartRef.current) / 1000)
          : 0;
        setFinishInfo({ seconds: secs, par: mission && mission.par ? mission.par : null });
        setBeatOverlay(true);
        sfxUi('starwars-mission-complete');
      };

      const checkBeat = (x, z) => {
        if (done) return;
        const cps = zone.checkpoints || [];
        if (reached < cps.length) {
          const cp = cps[reached];
          if (Math.hypot(x - cp.x, z - cp.z) <= (cp.r || 2)) {
            const cpBeam = cps[reached] && cps[reached].beam;
            if (cpBeam) cpBeam.material.color.set(0x44ff77);
            const cpZone = cps[reached] && cps[reached].zone;
            if (cpZone) cpZone.material.color.set(0x44ff77);
            reached += 1;
            setBeatState({ reached, total });
            // Checkpoint reached: the confirm chime, from the ring.
            playSfx('starwars-checkpoint', { x: cp.x, z: cp.z }, !isFly && walker
              ? { x: walker.pos.x, y: 1.6, z: walker.pos.z, yaw: walker.yaw }
              : { x: flight.x, y: flight.y, z: flight.z, yaw: flight.yaw });
            if (reached >= cps.length && !zone.target) complete();
          }
          return;
        }
        if (zone.target) {
          const t = zone.target;
          if (Math.hypot(x - t.x, z - t.z) <= (t.r || 2)) {
            if (zone.target && zone.target.pillar) zone.target.pillar.material.color.set(0x44ff77);
            if (zone.target && zone.target.zone) zone.target.zone.material.color.set(0x44ff77);
            setBeatState({ reached: total, total });
            complete();
          }
        }
      };

      let keys = null;
      let walker = null;
      const flight = { x: spawn.x, y: spawn.y != null ? spawn.y : 12, z: spawn.z, yaw: spawn.yaw || 0, pitch: 0 };

      /* Rideable vehicles (zone.vehicles, from `vehicle:` landmark
       * defs): `mounted` is the entry being driven; the HUD buttons
       * reach mount/dismount through vehicleApiRef. The vehicle's
       * own parked colliders are ignored by its drive step only —
       * parked vehicles stay solid to the walker. */
      let mounted = null;
      const vehIgnore = new Set();

      /* POD RACE (Merlin Dec 29, 2026): mounting a grid pod in the
       * Beggar's Canyon mission starts the race — five pods on the
       * grid behind the start line, countdown, four AI rivals,
       * laps through the mission gates, damage/heat/boost/repair,
       * blow up and respawn at the last gate. Law:
       * lib/pod-racing/race.js. */
      const raceMission = !!(def.podRace && mission && mission.id === def.podRace.missionId);
      const racePods = raceMission
        ? (zone.vehicles || []).filter((v) => v.type === 'podracer')
        : [];
      const raceSlots = raceMission ? gridSlots(def.podRace.start) : [];
      let race = null;
      let raceHudKey = '';
      let finishCutT = 0; // finish celebration orbit timer
      const igniteArcs = []; // purple engine arcs, one per pod
      /* The user-run pod is the footage model exactly as built
       * (orange podracer, landmarks.js) — never tinted. AI rivals
       * are variants: own hull colour, slight scale difference. */
      const AI_RIVALS = [
        { name: 'Sebulba', skill: 0.99, color: 0x7a3fd1, scale: 0.63 },
        { name: 'Gasgano', skill: 0.96, color: 0x2e9e5b, scale: 0.58 },
        { name: 'Mawhonic', skill: 0.94, color: 0xc22e2e, scale: 0.61 },
        { name: 'Dud Bolt', skill: 0.92, color: 0x2e6fd1, scale: 0.59 },
      ];
      const tintPod = (pod, color) => {
        pod.group.traverse((o) => {
          if (!o.isMesh || !o.material || !o.material.color) return;
          if (o.userData.origColor == null) {
            o.material = o.material.clone();
            o.userData.origColor = o.material.color.getHex();
          }
          /* Only the orange hull panels take the variant colour;
           * silver engines, dark canopy, energy beam stay. */
          if (o.userData.origColor === 0xd96c27) {
            o.material.color.setHex(color == null ? o.userData.origColor : color);
          }
        });
      };
      const startRace = (playerPod) => {
        if (race || racePods.length < 2) return;
        const aiPods = racePods.filter((v) => v !== playerPod);
        const ordered = [];
        let ai = 0;
        for (let slot = 0; slot < racePods.length; slot++) {
          ordered.push(slot === POD_PLAYER_SLOT ? playerPod : aiPods[ai++]);
        }
        const racers = ordered.map((v, slot) => {
          const pose = raceSlots[slot];
          v.state.x = pose.x; v.state.z = pose.z; v.state.yaw = pose.yaw;
          v.state.speed = 0;
          v.state.y = zone.groundHeight(pose.x, pose.z) + 0.55;
          v.state.mode = 'mounted';
          v.group.visible = true;
          const rival = slot === POD_PLAYER_SLOT ? null : AI_RIVALS[slot < POD_PLAYER_SLOT ? slot : slot - 1];
          tintPod(v, rival ? rival.color : null);
          v.group.scale.setScalar(rival ? rival.scale : 0.6);
          return {
            id: v.id,
            name: rival ? rival.name : 'You',
            ai: !!rival,
            skill: rival ? rival.skill : 1,
          };
        });
        race = createRace({
          gates: raceGates(mission),
          laps: def.podRace.laps || 3,
          racers,
        });
        /* Purple arc between the engines ahead of each pod,
         * igniting through the start cutscene (frame footage). */
        for (const v of ordered) {
          const pts = [];
          for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(-2.6 + i * (5.2 / 12), 1.5, -5.2));
          const arc = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: 0xb46bff, transparent: true, opacity: 0 })
          );
          arc.visible = false;
          v.group.add(arc);
          igniteArcs.push(arc);
        }
        showToast('Pod race — ' + racePods.length + ' pods, ' + race.laps + ' laps. On the grid…');
      };
      const podOf = (id) => racePods.find((v) => v.id === id);
      const racerOf = (id) => (race ? race.racers.find((r) => r.id === id) : null);
      let lastYaw = spawn.yaw || 0;
      vehicleApiRef.current = {
        mount(id) {
          const v = (zone.vehicles || []).find((e) => e.id === id);
          if (!v || mounted || !walker) return;
          if (!mountVehicle(v.state)) return;
          mounted = v;
          vehIgnore.clear();
          for (const c of v.colliders) vehIgnore.add(c);
          walker.yaw = v.state.yaw;
          lastYaw = walker.yaw;
          setMountedId(id);
          if (raceMission && v.type === 'podracer') startRace(v);
          ridePromptRef.current = null;
          setRidePrompt(null);
          playSfx('starwars-mount', { x: v.state.x, z: v.state.z }, { x: walker.pos.x, y: 1.6, z: walker.pos.z, yaw: walker.yaw });
        },
        dismount() {
          if (!mounted || !walker) return;
          // The landspeeder dismounts through the shared mounting
          // module (app/star-wars/riding.js — the same 3.8 m right
          // flank vehicles.js dismountPoint gives); podracers keep
          // their own vehicles.js flow.
          const pt = mounted.state.type === 'landspeeder'
            ? speederDismountSpot(mounted.state)
            : dismountPoint(mounted.state);
          parkVehicle(mounted.state, zone.groundHeight);
          walker.pos.x = pt.x;
          walker.pos.z = pt.z;
          walker.yaw = pt.yaw;
          walker.jumpY = 0;
          walker.jumpV = 0;
          walker.grounded = true;
          lastYaw = walker.yaw;
          mounted = null;
          vehIgnore.clear();
          setMountedId(null);
        },
        // SUMMON (Merlin, Nov 16 ~03:49 — workstream E): the menu's
        // pick brings THAT parked vehicle to the rider and mounts
        // it, ready to go — front-forward (the shared
        // summonSpawnPose: the vehicle arrives ahead of the
        // walker on the walker's own heading, nose facing the
        // way the walker faces), then the plain mount above
        // takes over. The vehicle's old parked colliders stay
        // where they were (the same as driving away from a
        // parked spot — colliders never followed a driven
        // vehicle); the summon itself is a relocation, not a
        // new vehicle. Returns true when a mount followed.
        summon(id) {
          const v = (zone.vehicles || []).find((e) => e.id === id);
          if (!v || mounted || !walker) return false;
          const def = VEHICLE_TYPES[v.state.type];
          if (!def) return false;
          const pose = summonSpawnPose({
            walkerX: walker.pos.x, walkerZ: walker.pos.z,
            walkerYaw: walker.yaw, bodyRadiusM: def.radius,
          });
          v.state.x = pose.x;
          v.state.z = pose.z;
          v.state.yaw = pose.yaw;
          v.state.y = zone.groundHeight(pose.x, pose.z) + def.rest;
          this.mount(id);
          return true;
        },
      };

      if (!isFly) {
        walker = createWalker({ x: spawn.x, z: spawn.z, yaw: spawn.yaw || 0, pitch: 0 });
        keys = createKeyInput();
        keys.attach();
        detachers.push(() => keys.detach());
        detachers.push(attachDragLook(canvas, {
          onLook: (dx, dy) => applyLook(walker, dx, dy),
        }));
      } else {
        detachers.push(attachDragLook(canvas, {
          onLook: (dx, dy) => applyLook(flight, dx, dy),
        }));
      }

      /* LIFE TAP CARDS (Nov 15, 2026 — integration): tap a creature or
       * a named figure to see its life card (name + operator life
       * line). A tap is a short, still pointer-up — drag-look moves
       * too far or lasts too long to count, so looking around never
       * opens a card. A tap on empty ground closes the open card. */
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      let tapDown = null;
      const onTapDown = (e) => {
        tapDown = { x: e.clientX, y: e.clientY, t: performance.now() };
      };
      const onTapUp = (e) => {
        if (!tapDown) return;
        const moved = Math.hypot(e.clientX - tapDown.x, e.clientY - tapDown.y);
        const held = performance.now() - tapDown.t;
        tapDown = null;
        if (moved > 12 || held > 500 || introRef.current) return;
        const rect = canvas.getBoundingClientRect();
        ndc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(ndc, camera);
        const targets = [];
        for (const rec of (zone.ambient || [])) if (rec.group) targets.push({ rec, group: rec.group, kind: 'ambient' });
        for (const rec of (zone.characters || [])) if (rec.group) targets.push({ rec, group: rec.group, kind: 'character' });
        if (!targets.length) return;
        const hits = raycaster.intersectObjects(targets.map((t) => t.group), true);
        if (!hits.length) { setLifeCard(null); return; }
        let hitGroup = hits[0].object;
        while (hitGroup && !targets.some((t) => t.group === hitGroup)) hitGroup = hitGroup.parent;
        if (!hitGroup) { setLifeCard(null); return; }
        const found = targets.find((t) => t.group === hitGroup);
        if (!found) { setLifeCard(null); return; }
        try {
          const life = found.kind === 'character'
            ? lifeFor({ kind: 'character', id: found.rec.id, name: found.rec.name })
            : lifeFor({ type: found.rec.type, planet: found.rec.planet, index: found.rec.index });
          if (life) {
            setLifeCard({
              name: life.name || found.rec.name || found.rec.type,
              line: life.line || '',
              kind: found.kind === 'character' ? 'Named figure' : 'Creature',
              planet: life.planetName || def.name,
            });
          }
        } catch (err) { /* a bad life line never breaks the walk */ }
      };
      canvas.addEventListener('pointerdown', onTapDown);
      canvas.addEventListener('pointerup', onTapUp);
      detachers.push(() => {
        canvas.removeEventListener('pointerdown', onTapDown);
        canvas.removeEventListener('pointerup', onTapUp);
      });

      const frame = (now) => {
        if (cancelled) return;
        if (contextGuardRef.current && contextGuardRef.current.isLost()) { raf = requestAnimationFrame(frame); return; } // frozen while the context is gone
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        const t = now / 1000;

        if (!isFly && walker) {
          /* Drag-look steers a mounted vehicle: capture the yaw
           * delta the drag produced this frame before anything
           * else consumes walker.yaw. */
          const dragDelta = wrapAngle(walker.yaw - lastYaw);
          lastYaw = walker.yaw;
          if (!introRef.current) {
            if (mounted) {
              const st = mounted.state;
              st.yaw += dragDelta;
              const me = race ? racerOf(mounted.id) : null;
              const locked = !!(race && (race.phase === 'countdown' || finishCutT > 0 || (me && me.blownT > 0)));
              const sys = me
                ? stepPodSystems(me, dt, { boost: boostRef.current, repair: repairRef.current })
                : { scale: 1 };
              if (me && me.damage >= 100 && me.blownT > 0 && mounted.group.visible) {
                mounted.group.visible = false;
                showToast('Your pod blew up — respawning at the last gate');
              }
              const px = st.x, pz = st.z, pSpeed = Math.abs(st.speed);
              stepVehicle(st, {
                fwd: locked ? 0 : keys.state.fwd + joyRef.current.y,
                turn: keys.state.strafe + joyRef.current.x,
                speedScale: sys.scale,
              }, dt, {
                groundHeight: zone.groundHeight,
                colliders: zone.colliders,
                bounds: zone.bounds,
                ignore: vehIgnore,
              });
              if (me && !locked && pSpeed > 6) {
                const moved = Math.hypot(st.x - px, st.z - pz);
                const deficit = pSpeed * dt - moved;
                const dmg = wallDamage(pSpeed, deficit);
                if (dmg > 0 && damagePod(race, me.id, dmg) === 'blown') {
                  mounted.group.visible = false;
                  st.speed = 0;
                  showToast('Your pod blew up — respawning at the last gate');
                }
              }
              /* Rider, mission gates and saber proximity all read
               * the VEHICLE's position while mounted — the podrace
               * runs on the pod. */
              walker.pos.x = st.x;
              walker.pos.z = st.z;
            } else {
              const jump = keys.consumeJump();
              stepWalker(walker, {
                fwd: keys.state.fwd + joyRef.current.y,
                strafe: keys.state.strafe + joyRef.current.x,
                sprint: keys.state.sprint, jump,
              }, dt, {
                groundHeight: zone.groundHeight,
                colliders: zone.colliders,
                bounds: zone.bounds,
                /* EXACT ground follow: walker y = groundHeight +
                 * eye every frame (Merlin QA 2026-10-23). */
                snapY: true,
              });
              /* Ride prompt: nearest parked vehicle in range. The
               * landspeeder prompts through the shared mounting
               * module (app/star-wars/riding.js — the same 3.5 m);
               * podracers keep their own vehicles.js check. */
              let promptId = null;
              for (const v of zone.vehicles || []) {
                const inRange = v.state.type === 'landspeeder'
                  ? speederInPromptRange(v.state, walker.pos.x, walker.pos.z)
                  : vehicleInPromptRange(v.state, walker.pos.x, walker.pos.z);
                if (v.state.mode === 'parked' && inRange) {
                  promptId = v.id;
                  break;
                }
              }
              if (promptId !== ridePromptRef.current) {
                ridePromptRef.current = promptId;
                setRidePrompt(promptId);
              }
            }
          }
          if (mounted && race && race.phase === 'countdown' && def.podRace) {
            /* Start cutscene: aerial grandstands -> grid sweep ->
             * engines ignite -> behind the pod for 3-2-1-GO. */
            const elapsed = POD_CUTSCENE_TOTAL - race.countdown;
            const cs = cutsceneState(elapsed);
            for (const arc of igniteArcs) {
              arc.visible = cs.ignite > 0;
              arc.material.opacity = cs.ignite * (0.55 + 0.45 * Math.sin(t * 31));
              const pos = arc.geometry.attributes.position;
              for (let i = 1; i < pos.count - 1; i++) {
                pos.setY(i, 1.5 + Math.sin(t * 27 + i * 1.7) * 0.16 * cs.ignite);
              }
              pos.needsUpdate = true;
            }
            const st = def.podRace.start;
            const pose = startCutsceneCamera(elapsed, st, zone.groundHeight(st.x, st.z));
            camera.position.set(pose.x, pose.y, pose.z);
            camera.lookAt(pose.lx, pose.ly, pose.lz);
          } else if (mounted && finishCutT > 0) {
            /* Finish celebration: orbit the pod, crowd-side. */
            finishCutT = Math.max(0, finishCutT - dt);
            const pose = finishCutsceneCamera(POD_FINISH_CUTSCENE - finishCutT, mounted.state, zone.groundHeight(mounted.state.x, mounted.state.z));
            camera.position.set(pose.x, pose.y, pose.z);
            camera.lookAt(pose.lx, pose.ly, pose.lz);
          } else if (mounted) {
            const pose = chaseCameraPose(mounted.state);
            camera.position.set(pose.x, pose.y, pose.z);
            camera.lookAt(pose.lx, pose.ly, pose.lz);
          } else {
            const cam = walkerCamera(walker, {});
            camera.position.set(cam.x, cam.y, cam.z);
            camera.rotation.set(walker.pitch, walker.yaw, 0);
          }
          if (race) {
            /* AI rivals drive the same vehicle law the player does. */
            if (race.phase === 'racing') {
              for (const r of race.racers) {
                if (!r.ai || r.finished) continue;
                const pod = podOf(r.id);
                if (!pod) continue;
                if (r.blownT > 0) { pod.group.visible = false; pod.state.speed = 0; continue; }
                const input = aiInput(race, r, pod.state);
                const sys = stepPodSystems(r, dt, input);
                const ax = pod.state.x, az = pod.state.z, aSpeed = Math.abs(pod.state.speed);
                stepVehicle(pod.state, {
                  fwd: input.fwd, turn: input.turn, speedScale: sys.scale,
                }, dt, {
                  groundHeight: zone.groundHeight,
                  colliders: zone.colliders,
                  bounds: zone.bounds,
                  ignore: new Set(pod.colliders),
                });
                if (aSpeed > 6) {
                  const deficit = aSpeed * dt - Math.hypot(pod.state.x - ax, pod.state.z - az);
                  if (damagePod(race, r.id, wallDamage(aSpeed, deficit)) === 'blown') {
                    pod.group.visible = false;
                    pod.state.speed = 0;
                    showToast(r.name + "'s pod blew up");
                  }
                }
              }
              /* Pod-on-pod: closing speed is damage points, both ways,
               * and the pods shove apart — no passing through. */
              for (let i = 0; i < race.racers.length; i++) {
                for (let j = i + 1; j < race.racers.length; j++) {
                  const ra = race.racers[i], rb = race.racers[j];
                  if (ra.blownT > 0 || rb.blownT > 0 || ra.finished || rb.finished) continue;
                  const pa = podOf(ra.id), pb = podOf(rb.id);
                  if (!pa || !pb) continue;
                  const dx = pb.state.x - pa.state.x, dz = pb.state.z - pa.state.z;
                  const d = Math.hypot(dx, dz);
                  if (d < 4.2 && d > 1e-4) {
                    const fa = { x: -Math.sin(pa.state.yaw), z: -Math.cos(pa.state.yaw) };
                    const fb = { x: -Math.sin(pb.state.yaw), z: -Math.cos(pb.state.yaw) };
                    const closing = Math.abs(
                      (fa.x * pa.state.speed - fb.x * pb.state.speed) * (dx / d)
                      + (fa.z * pa.state.speed - fb.z * pb.state.speed) * (dz / d)
                    );
                    const dmg = collisionDamage(closing);
                    if (dmg > 0) {
                      if (damagePod(race, ra.id, dmg) === 'blown') { pa.group.visible = false; pa.state.speed = 0; }
                      if (damagePod(race, rb.id, dmg) === 'blown') { pb.group.visible = false; pb.state.speed = 0; }
                    }
                    const push = (4.2 - d) / 2;
                    pa.state.x -= (dx / d) * push; pa.state.z -= (dz / d) * push;
                    pb.state.x += (dx / d) * push; pb.state.z += (dz / d) * push;
                  }
                }
              }
            }
            const positions = {};
            for (const r of race.racers) {
              const pod = podOf(r.id);
              if (pod) positions[r.id] = { x: pod.state.x, z: pod.state.z };
            }
            const events = stepRace(race, dt, positions);
            for (const ev of events) {
              if (ev.type === 'go') { showToast('GO!'); for (const arc of igniteArcs) arc.visible = false; }
              if (ev.type === 'respawn') {
                const pod = podOf(ev.id);
                const r = racerOf(ev.id);
                if (pod && r) {
                  const pose = respawnPose(race, r, raceSlots);
                  pod.state.x = pose.x; pod.state.z = pose.z; pod.state.yaw = pose.yaw;
                  pod.state.speed = 0;
                  pod.state.y = zone.groundHeight(pose.x, pose.z) + 0.55;
                  pod.group.visible = true;
                  if (!r.ai) { walker.pos.x = pose.x; walker.pos.z = pose.z; }
                }
              }
              if (ev.type === 'lap' && mounted && ev.id === mounted.id) {
                showToast('Lap ' + ev.lap + ' of ' + race.laps);
              }
              if (ev.type === 'finish' && mounted && ev.id === mounted.id) {
                showToast('Finished ' + ev.place + ' of ' + race.racers.length);
                finishCutT = POD_FINISH_CUTSCENE;
                complete();
              }
            }
            const me = mounted ? racerOf(mounted.id) : null;
            if (me) {
              setBeatState({
                reached: (me.lap - 1) * race.gates.length + me.gate,
                total: race.laps * race.gates.length,
              });
              const hud = {
                phase: race.phase,
                banner: race.phase === 'countdown'
                  ? cutsceneState(POD_CUTSCENE_TOTAL - race.countdown).banner : '',
                countdown: race.phase === 'countdown'
                  ? cutsceneState(POD_CUTSCENE_TOTAL - race.countdown).number : 0,
                time: Math.floor(race.time),
                speed: mounted ? Math.round(Math.abs(mounted.state.speed) * 3.6) : 0,
                finishCut: finishCutT > 0,
                dots: race.racers.map((r) => {
                  const pod = podOf(r.id);
                  return pod ? { x: Math.round(pod.state.x), z: Math.round(pod.state.z), you: !r.ai } : null;
                }).filter(Boolean),
                gates: race.gates.map((g) => ({ x: Math.round(g.x), z: Math.round(g.z) })),
                place: racerPlace(race, me.id),
                count: race.racers.length,
                lap: Math.min(me.lap, race.laps),
                laps: race.laps,
                damage: Math.round(me.damage),
                heat: Math.round(me.heat),
                blown: me.blownT > 0,
                board: standings(race).map((r) => r.name + (r.finished ? ' ✓' : '')),
              };
              const key = JSON.stringify(hud);
              if (key !== raceHudKey) { raceHudKey = key; setRaceHud(hud); }
            }
          } else {
            checkBeat(walker.pos.x, walker.pos.z);
          }
        } else if (isFly) {
          if (!introRef.current) {
            const jr = joyRef.current;
            flight.yaw -= jr.x * 1.4 * dt;
            flight.pitch = Math.max(-1.2, Math.min(1.2, flight.pitch + jr.y * 1.0 * dt));
            const cp = Math.cos(flight.pitch), sp = Math.sin(flight.pitch);
            const fx = -Math.sin(flight.yaw) * cp;
            const fy = sp;
            const fz = -Math.cos(flight.yaw) * cp;
            const speed = 26;
            flight.x += fx * speed * dt;
            flight.y += fy * speed * dt;
            flight.z += fz * speed * dt;
            flight.y = Math.max(-30, Math.min(40, flight.y));
            const gh = zone.groundHeight(flight.x, flight.z);
            if (flight.y < gh + 1.5) flight.y = gh + 1.5;
            for (const c of zone.colliders || []) {
              const dx = flight.x - c.x, dz = flight.z - c.z;
              const d = Math.hypot(dx, dz);
              if (d < c.r && d > 1e-4) {
                const back = c.r - d;
                flight.x -= fx * back;
                flight.z -= fz * back;
              }
            }
            if (zone.bounds && zone.bounds.kind === 'circle') {
              const d = Math.hypot(flight.x, flight.z);
              if (d > zone.bounds.max) {
                flight.x *= zone.bounds.max / d;
                flight.z *= zone.bounds.max / d;
              }
            }
          }
          camera.position.set(flight.x, flight.y, flight.z);
          camera.rotation.set(flight.pitch, flight.yaw, 0);
          checkBeat(flight.x, flight.z);
        }

        if (zone.setObserver) {
          zone.setObserver(
            !isFly && walker ? walker.pos.x : flight.x,
            !isFly && walker ? walker.pos.z : flight.z
          );
        }
        zone.update(t, dt);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        detachers.forEach((d) => { try { d(); } catch (e) {} });
        try { zone.dispose(); } catch (e) {}
        scene.remove(zone.group);
      };
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (cleanup) cleanup();
      try { soundRef.current?.stopLoop(STARWARS_AMBIENT_ID); } catch { /* noop */ }
      vehicleApiRef.current = null;
      ridePromptRef.current = null;
      setRidePrompt(null);
      setMountedId(null);
      setZoneVehicles([]);
      setRaceHud(null);
      boostRef.current = false;
      repairRef.current = false;
      setRepairOn(false);
      setShowVehicleMenu(false);
      setLifeCard(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, planetId, entry]);

  // ---------- derived view data ----------
  const activeChapterIdx = (CHAPTERS || []).findIndex((c, i) => {
    if (!isChapterUnlocked(progress, i)) return false;
    try {
      const { done, total } = chapterBeatsDone(progress, i);
      return done < total;
    } catch { return false; }
  });
  const activeChapter = activeChapterIdx >= 0 ? CHAPTERS[activeChapterIdx] : null;
  const chapterProg = activeChapterIdx >= 0
    ? (() => { try { return chapterBeatsDone(progress, activeChapterIdx); } catch { return null; } })()
    : null;

  const crawl = CHAPTERS[crawlIdx] || { ep: '', title: '', crawl: '', planets: [] };
  const sel = selectedId ? PLANETS[selectedId] : null;
  const def = planetId ? PLANETS[planetId] : null;
  const inRoam = !!entry && entry.kind === 'roam';
  const activeMission = def && !inRoam
    ? ((def.missions || []).find((m) => m.id === (entry && entry.missionId)) || def.beat || null)
    : null;
  const selMissionCount = sel ? planetMissionsDone(progress, sel.id) : null;
  const fmtClock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  /* Menu graphics (per-part art, lib/star-wars/menu-graphics.js):
   * the selected part's art dresses its card banner, its travel
   * buttons and its mission rows; the neutral galaxy art dresses the
   * menu/crawl screens. Dark scrims keep every label legible at
   * phone size in bright light. No sizes, order or actions change. */
  const selArt = selectedId ? graphicForPlanet(selectedId) : NEUTRAL_GRAPHIC;
  const menuArtBg = {
    backgroundImage: `linear-gradient(rgba(2,2,10,0.62), rgba(2,2,10,0.88)), url(${NEUTRAL_GRAPHIC})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
  const artTravelBtn = selectedId ? {
    backgroundImage: artScrimBackground(selectedId, 0.68),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    color: '#ffe81f',
  } : {};
  const artMissionRow = selectedId ? {
    backgroundImage: artScrimBackground(selectedId, 0.8),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  } : {};

  const nextId = (() => {
    const i = SAGA.indexOf(planetId);
    return i >= 0 ? SAGA[i + 1] : null;
  })();
  const nextAvailable = nextId && isPlanetUnlocked(progress, nextId) && !beatDone(progress, nextId);

  const onJoy = useCallback((x, y) => { joyRef.current = { x, y }; }, []);

  return (
    <div style={styles.root}>
      <style>{'@keyframes swTwinkle{0%,100%{opacity:.22}50%{opacity:.95}}'}</style>
      <canvas ref={canvasRef} style={styles.canvas} />

      {/* Exit to lobby — always visible, top left, in every mode */}
      <a href="/" style={styles.exitBtn} aria-label="Exit to lobby">← Exit to Lobby</a>

      {webglFail && (
        <div style={styles.overlay}>
          <div style={styles.panel}>
            <div style={styles.panelTitle}>3D isn't available on this device.</div>
          </div>
        </div>
      )}

      {/* ================= MENU ================= */}
      {mode === 'menu' && (
        <div style={{ ...styles.menu, ...menuArtBg }}>
          <StarBackdrop />
          <div style={styles.menuInner}>
            <h1 style={styles.swTitle}>Star Wars</h1>
            <p style={styles.swSub}>An open-world saga · Episodes I–IX</p>
            <p style={styles.swProg}>{doneCount} of {SAGA.length} worlds explored</p>
            <button style={styles.btn} onClick={beginSaga}>Begin the saga</button>
            <button style={{ ...styles.btn, ...styles.btnGhost }} onClick={() => setMode('map')}>Galaxy map</button>
            <p style={{ fontSize: 11, color: '#71717a', letterSpacing: 1, marginTop: 4, textAlign: 'center' }}>Sound effects by vinish.dev, CC BY 4.0</p>
          </div>
        </div>
      )}

      {/* ================= CRAWL ================= */}
      {mode === 'crawl' && (
        <div style={{ ...styles.menu, ...menuArtBg }}>
          <StarBackdrop />
          <div style={{ ...styles.menuInner, maxWidth: 640, textAlign: 'left' }}>
            <div style={styles.crawlEp}>{crawl.ep}</div>
            <h2 style={styles.crawlTitle}>{crawl.title}</h2>
            <p style={styles.crawlText}>{crawl.crawl}</p>
            <div style={styles.beatList}>
              {(crawl.planets || []).map((id) => {
                const p = PLANETS[id];
                if (!p) return null;
                return (
                  <div key={id} style={styles.beatRow}>
                    <span style={styles.beatPlanet}>{p.name}</span>
                    <span style={styles.beatTitle}>{p.beat ? p.beat.title : ''}</span>
                  </div>
                );
              })}
            </div>
            <button style={styles.btn} onClick={() => setMode('map')}>Travel to the galaxy map</button>
          </div>
        </div>
      )}

      {/* ================= MAP HUD ================= */}
      {mode === 'map' && (
        <div style={styles.hud}>
          <div style={styles.mapTop}>
            <div>
              <div style={styles.mapTitle}>Galaxy map</div>
              {activeChapter && chapterProg && (
                <div style={styles.mapProg}>
                  {activeChapter.title} · {chapterProg.done}/{chapterProg.total} worlds
                </div>
              )}
              {!activeChapter && <div style={styles.mapProg}>Saga complete</div>}
            </div>
            <button style={styles.smallBtn} onClick={() => { setSelectedId(null); setMode('menu'); }}>Back</button>
          </div>

          {sel && cardView === 'main' && (
            <div style={styles.card}>
              <div style={{ ...styles.cardArt, backgroundImage: `linear-gradient(rgba(6,8,18,0) 55%, rgba(6,8,18,0.55)), url(${selArt})` }} aria-hidden="true" />
              <div style={styles.cardName}>{sel.name}</div>
              <div style={styles.cardMeta}>{sel.biome}</div>
              {selMissionCount && (
                <div style={styles.cardBeat}>
                  Missions {selMissionCount.done}/{selMissionCount.total}
                  {sel.beat ? ` · ${sel.beat.title}` : ''}
                </div>
              )}
              <div style={styles.cardHint}>How do you want to visit?</div>
              <div style={styles.cardRow}>
                <button style={{ ...styles.btn, ...artTravelBtn }} onClick={() => setCardView('missions')}>🎯 Missions</button>
                <button style={{ ...styles.btn, ...styles.btnGhost, ...artTravelBtn }} onClick={() => travelTo(selectedId, 'roam')}>🧭 Free Roam</button>
                <button style={{ ...styles.btn, ...styles.btnGhost }} onClick={() => setSelectedId(null)}>Close</button>
              </div>
              {selectedId === 'coruscant' && (
                <a href="/world-engine/weapons?patron=kyber" style={{ ...styles.btn, ...styles.btnGhost, display: 'block', marginTop: '0.5rem', textAlign: 'center', textDecoration: 'none' }}>
                  💎 The Kyber Smith keeps a forge at the Jedi Temple — commission a weapon
                </a>
              )}
            </div>
          )}

          {sel && cardView === 'missions' && (
            <div style={styles.card}>
              <div style={{ ...styles.cardArt, backgroundImage: `linear-gradient(rgba(6,8,18,0) 55%, rgba(6,8,18,0.55)), url(${selArt})` }} aria-hidden="true" />
              <div style={styles.cardName}>{sel.name}</div>
              <div style={styles.cardMeta}>Missions · progress counts here</div>
              <div style={styles.missionList}>
                {(sel.missions || []).map((m) => {
                  const doneM = isMissionDone(progress, sel.id, m);
                  return (
                    <button
                      key={m.id}
                      style={{ ...styles.missionRow, ...artMissionRow }}
                      onClick={() => travelTo(selectedId, 'mission', m.id)}
                    >
                      <span style={styles.missionTitle}>
                        {doneM ? '✓ ' : ''}{m.title}
                      </span>
                      <span style={styles.missionMeta}>
                        {DIFFICULTY_LABELS[m.difficulty] || 'Story'}
                        {m.par ? ` · par ${fmtClock(m.par)}` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div style={styles.cardRow}>
                <button style={{ ...styles.btn, ...styles.btnGhost }} onClick={() => setCardView('main')}>Back</button>
                <button style={{ ...styles.btn, ...styles.btnGhost, ...artTravelBtn }} onClick={() => travelTo(selectedId, 'roam')}>🧭 Free Roam instead</button>
              </div>
            </div>
          )}

          {toast && <div style={styles.toast}>{toast}</div>}
        </div>
      )}

      {/* ================= ZONE HUD ================= */}
      {mode === 'zone' && def && (
        <div style={styles.hud}>
          <div style={styles.zoneTop}>
            <div style={styles.zoneName}>{def.name}</div>
            <OrbButton accent="#ffe81f" onPointerDown={(e) => { e.preventDefault(); setIntro(false); setMode('map'); }} ariaLabel="Map"
              style={{ pointerEvents: 'auto' }}>
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>🗺</span>
              <OrbLabel>MAP</OrbLabel>
            </OrbButton>
            <BackpackHud realm="star-wars" realmLabel="Star Wars" docked
              displayNote="The saber stays — lightsaber encounters keep their own blades. The pack rides along." />
          </div>

          {activeMission && beatState && (
            <div style={styles.objective}>
              <div style={styles.objText}>{activeMission.objective}</div>
              {beatState.total > 0 && (
                <div style={styles.pips}>{beatState.reached}/{beatState.total}</div>
              )}
              {activeMission.par ? (
                <div style={styles.pips}>
                  ⏱ {fmtClock(elapsed)} · par {fmtClock(activeMission.par)}
                </div>
              ) : null}
            </div>
          )}

          {inRoam && roamCard && (
            <div style={styles.objective}>
              <div style={styles.objText}>🧭 Free Roam — no objectives. The world is yours.</div>
            </div>
          )}

          {inRoam && !roamCard && (
            <div style={styles.modeChip}>🧭 Free Roam</div>
          )}

          <div style={styles.stickWrap}>
            <ControlsCore world="star-wars" onMove={onJoy} size={120} />
          </div>

          {/* rideable vehicles: walk-up MOUNT prompt + EXIT control — plain
              circle orbs, each in its own spot, never overlapping.
              The zone HUD is pointerEvents:'none', so every orb here
              MUST re-enable pointerEvents:'auto' or taps pass through
              to the canvas and the button reads dead (Merlin Dec 29:
              mount button not working). Plain word labels on each:
              MOUNT / EXIT / SUMMON (bottom-right up-arrow is SUMMON,
              not JUMP — this page wires no jump orb). */}
          {ridePrompt && !mountedId && !intro && (
            <OrbButton accent="#ffe81f"
              onPointerDown={(e) => { e.preventDefault(); if (vehicleApiRef.current) vehicleApiRef.current.mount(ridePrompt); }}
              ariaLabel="Mount vehicle"
              style={{ position: 'absolute', left: '50%', bottom: 'calc(' + BOTTOM_CLEAR + ' + 132px)', transform: 'translateX(-50%)', pointerEvents: 'auto', zIndex: 60 }}>
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>🛸</span>
              <OrbLabel>MOUNT</OrbLabel>
            </OrbButton>
          )}
          {mountedId && (
            <OrbButton accent="#ffe81f"
              onPointerDown={(e) => { e.preventDefault(); if (vehicleApiRef.current) vehicleApiRef.current.dismount(); }}
              ariaLabel="Dismount vehicle"
              style={{ position: 'absolute', right: 20, bottom: BOTTOM_CLEAR, pointerEvents: 'auto', zIndex: 60 }}>
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬇</span>
              <OrbLabel>EXIT</OrbLabel>
            </OrbButton>
          )}

          {/* POD RACE HUD (Merlin Dec 29, 2026): place, lap, damage
              and heat bars, standings; BOOST (hold) and REPAIR
              (toggle) plain circle orbs clear of the exit orb. */}
          {raceHud && mountedId && (
            <>
              <div style={{
                position: 'absolute', left: 16, top: 'calc(' + BANNER_CLEAR + ' + 170px)',
                background: 'rgba(5,5,12,0.62)', border: '1px solid rgba(255,232,31,0.4)',
                borderRadius: 12, padding: '10px 12px', color: '#ffe9b0',
                fontSize: 12, letterSpacing: 1, minWidth: 132, pointerEvents: 'none',
              }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {raceHud.place}/{raceHud.count} · Lap {raceHud.lap}/{raceHud.laps} · {Math.floor(raceHud.time / 60)}:{String(raceHud.time % 60).padStart(2, '0')} · {raceHud.speed} km/h
                </div>
                <div style={{ marginTop: 6 }}>Damage {raceHud.damage}</div>
                <div style={{ height: 6, background: 'rgba(255,255,255,0.15)', borderRadius: 3 }}>
                  <div style={{ height: 6, borderRadius: 3, width: raceHud.damage + '%', background: raceHud.damage > 70 ? '#ff4444' : '#ff9a3a' }} />
                </div>
                <div style={{ marginTop: 6 }}>Heat {raceHud.heat}</div>
                <div style={{ height: 6, background: 'rgba(255,255,255,0.15)', borderRadius: 3 }}>
                  <div style={{ height: 6, borderRadius: 3, width: raceHud.heat + '%', background: raceHud.heat > 80 ? '#ff4444' : '#ffe81f' }} />
                </div>
                <div style={{ marginTop: 8, lineHeight: 1.5, color: '#c9d6ee' }}>
                  {raceHud.board.map((n, i) => (
                    <div key={n + i}>{i + 1}. {n}</div>
                  ))}
                </div>
                {raceHud.blown && <div style={{ marginTop: 6, color: '#ff6666' }}>Pod blown — respawning…</div>}
                <div style={{ position: 'relative', marginTop: 8, width: 110, height: 84, background: 'rgba(20,26,44,0.7)', borderRadius: 8 }}>
                  {raceHud.gates.map((g, i) => (
                    <div key={'g' + i} style={{ position: 'absolute', width: 5, height: 5, borderRadius: '50%', background: '#ffe81f', left: 52 + g.x * 0.55, top: 40 + g.z * 0.4 }} />
                  ))}
                  {raceHud.dots.map((d, i) => (
                    <div key={'d' + i} style={{ position: 'absolute', width: d.you ? 8 : 6, height: d.you ? 8 : 6, borderRadius: '50%', background: d.you ? '#ff9a3a' : '#c9d6ee', border: d.you ? '1px solid #fff' : 'none', left: 51 + d.x * 0.55, top: 39 + d.z * 0.4 }} />
                  ))}
                </div>
              </div>
              {raceHud.banner && (
                <div style={{
                  position: 'absolute', left: '50%', top: '16%',
                  transform: 'translateX(-50%)', fontSize: 22, fontWeight: 800,
                  color: '#ffe9b0', textShadow: '0 2px 18px rgba(0,0,0,0.8)',
                  letterSpacing: 2, pointerEvents: 'none', whiteSpace: 'nowrap',
                }}>{raceHud.banner}</div>
              )}
              {raceHud.finishCut && (
                <div style={{
                  position: 'absolute', left: '50%', top: '16%',
                  transform: 'translateX(-50%)', fontSize: 26, fontWeight: 800,
                  color: '#ffe81f', textShadow: '0 2px 18px rgba(0,0,0,0.8)',
                  letterSpacing: 2, pointerEvents: 'none', whiteSpace: 'nowrap',
                }}>🏁 Finished {raceHud.place} of {raceHud.count}!</div>
              )}
              {raceHud.phase === 'countdown' && raceHud.countdown > 0 && (
                <div style={{
                  position: 'absolute', left: '50%', top: '38%',
                  transform: 'translate(-50%,-50%)', fontSize: 84, fontWeight: 800,
                  color: '#ffe81f', textShadow: '0 0 30px rgba(255,232,31,0.6)',
                  pointerEvents: 'none',
                }}>{raceHud.countdown}</div>
              )}
              <button
                aria-label="Boost (hold)"
                onPointerDown={(e) => { e.preventDefault(); boostRef.current = true; }}
                onPointerUp={() => { boostRef.current = false; }}
                onPointerLeave={() => { boostRef.current = false; }}
                onPointerCancel={() => { boostRef.current = false; }}
                style={{
                  position: 'absolute', right: 20, bottom: 'calc(' + BOTTOM_CLEAR + ' + 152px)',
                  width: 56, height: 56, borderRadius: '50%', pointerEvents: 'auto',
                  background: 'rgba(10,10,20,0.72)', color: '#ffe81f',
                  border: '2px solid rgba(255,232,31,0.8)', fontSize: 10,
                  fontWeight: 700, letterSpacing: 1, touchAction: 'none',
                }}>BOOST</button>
              <button
                aria-label="Repair (toggle, sacrifices speed)"
                onClick={() => {
                  repairRef.current = !repairRef.current;
                  setRepairOn(repairRef.current);
                }}
                style={{
                  position: 'absolute', right: 20, bottom: 'calc(' + BOTTOM_CLEAR + ' + 76px)',
                  width: 56, height: 56, borderRadius: '50%', pointerEvents: 'auto',
                  background: repairOn ? 'rgba(255,232,31,0.85)' : 'rgba(10,10,20,0.72)',
                  color: repairOn ? '#0a0a12' : '#ffe81f',
                  border: '2px solid rgba(255,232,31,0.8)', fontSize: 9,
                  fontWeight: 700, letterSpacing: 1, touchAction: 'none',
                }}>REPAIR</button>
            </>
          )}

          {/* VEHICLE SELECTION MENU (Merlin, Nov 16 ~03:49 —
              workstream E): Star Wars can summon more than one
              vehicle, so SUMMON opens the menu — one orb per
              parked ride, each wearing that vehicle's graphic,
              no words on the orbs. A pick summons that vehicle
              to the rider and mounts it, ready to go. The
              SUMMON orb sits where DISMOUNT sits while mounted
              (the two never show together). */}
          {!mountedId && !intro && !showVehicleMenu && (
            <OrbButton fn="summon" accent="#ffe81f"
              onPointerDown={(e) => { e.preventDefault(); setShowVehicleMenu(true); }}
              ariaLabel="Summon a vehicle"
              style={{ position: 'absolute', right: 20, bottom: BOTTOM_CLEAR, pointerEvents: 'auto', zIndex: 60 }}>
              <OrbLabel>SUMMON</OrbLabel>
            </OrbButton>
          )}
          {showVehicleMenu && !mountedId && (
            <VehicleSelectMenu
              options={starWarsVehicleOptions(zoneVehicles)}
              onSelect={(opt) => {
                const ok = vehicleApiRef.current ? vehicleApiRef.current.summon(opt.id) : false;
                if (ok) setShowVehicleMenu(false);
              }}
              onClose={() => setShowVehicleMenu(false)}
            />
          )}

          {/* life card: tap a creature or named figure for its life line */}
          {lifeCard && (
            <div style={styles.lifeCard}>
              <div style={styles.lifeName}>{lifeCard.name}</div>
              <div style={styles.lifeMeta}>{lifeCard.kind}{lifeCard.planet ? ` · ${lifeCard.planet}` : ''}</div>
              {lifeCard.line && <div style={styles.lifeLine}>{lifeCard.line}</div>}
              <OrbButton accent="#ffe81f" size={48} onClick={() => setLifeCard(null)} ariaLabel="Close" style={{ position: 'absolute', top: 10, right: 10, pointerEvents: 'auto' }}>
                <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>✕</span>
              </OrbButton>
            </div>
          )}

          {/* mission intro */}
          {intro && activeMission && (
            <div style={styles.overlay}>
              <div style={styles.panel}>
                <div style={styles.panelName}>{def.name}</div>
                <div style={styles.panelMeta}>{def.biome}</div>
                <div style={styles.panelBeat}>{activeMission.title}</div>
                <div style={styles.panelMeta}>
                  {DIFFICULTY_LABELS[activeMission.difficulty] || 'Story'}
                  {activeMission.par ? ` · par ${fmtClock(activeMission.par)}` : ''}
                </div>
                <p style={styles.panelText}>{activeMission.text}</p>
                <button style={styles.btn} onClick={startExploring}>Start exploring</button>
              </div>
            </div>
          )}

          {/* free-roam intro: no objectives, no gating — just the place */}
          {intro && inRoam && (
            <div style={styles.overlay}>
              <div style={styles.panel}>
                <div style={styles.panelName}>{def.name}</div>
                <div style={styles.panelMeta}>{def.biome}</div>
                <div style={styles.panelBeat}>🧭 Free Roam</div>
                <p style={styles.panelText}>
                  No objectives, no clock, nothing to complete — just {def.name},
                  its landmarks and its life. Progress only changes in Missions.
                </p>
                <button style={styles.btn} onClick={startExploring}>Start exploring</button>
              </div>
            </div>
          )}

          {/* mission complete */}
          {beatOverlay && activeMission && (
            <div style={styles.overlay}>
              <div style={styles.panel}>
                <div style={styles.panelBeat}>Mission complete</div>
                <div style={styles.panelName}>{activeMission.title}</div>
                {finishInfo && (
                  <div style={styles.panelMeta}>
                    ⏱ {fmtClock(finishInfo.seconds)}
                    {finishInfo.par
                      ? (finishInfo.seconds <= finishInfo.par
                        ? ` · under the ${fmtClock(finishInfo.par)} par — nice run`
                        : ` · par was ${fmtClock(finishInfo.par)}`)
                      : ''}
                  </div>
                )}
                <div style={styles.cardRow}>
                  <button style={styles.btn} onClick={() => { setBeatOverlay(false); setMode('map'); }}>Galaxy map</button>
                  {nextAvailable && (
                    <button
                      style={{ ...styles.btn, ...styles.btnGhost }}
                      onClick={() => { setBeatOverlay(false); setSelectedId(nextId); setCardView('main'); setMode('map'); }}
                    >
                      Next world
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {toast && <div style={styles.toast}>{toast}</div>}
        </div>
      )}
    </div>
  );
}

const styles = {
  root: { position: 'fixed', inset: 0, background: '#020208', overflow: 'hidden', color: '#eee' },
  canvas: { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none' },
  hud: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 50 },
  // menu / crawl
  menu: {
    position: 'absolute', inset: 0, zIndex: 60, display: 'flex',
    justifyContent: 'center', alignItems: 'center', padding: 24,
    background: 'radial-gradient(ellipse at 50% 30%, #0b1030 0%, #04040c 60%, #000 100%)',
    overflowY: 'auto',
  },
  menuInner: { textAlign: 'center', maxWidth: 480, position: 'relative', zIndex: 1 },
  starWrap: { position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' },
  nebula: { position: 'absolute', borderRadius: '50%', filter: 'blur(46px)' },
  nebulaA: {
    width: '72vw', height: '72vw', left: '-14vw', top: '-20vh', opacity: 0.5,
    background: 'radial-gradient(circle, rgba(64,44,168,0.5) 0%, rgba(64,44,168,0) 68%)',
  },
  nebulaB: {
    width: '64vw', height: '64vw', right: '-12vw', bottom: '-16vh', opacity: 0.42,
    background: 'radial-gradient(circle, rgba(24,84,150,0.5) 0%, rgba(24,84,150,0) 68%)',
  },
  swTitle: {
    fontSize: 'min(18vw, 84px)', fontWeight: 700, letterSpacing: 14, margin: '0 0 10px',
    color: '#ffe81f',
    textShadow: '0 0 16px rgba(255,232,31,0.35), 0 0 46px rgba(255,196,32,0.32), 0 0 110px rgba(122,84,255,0.28)',
  },
  swSub: { color: '#9fb4d8', fontSize: 15, letterSpacing: 2, margin: '0 0 18px' },
  swProg: { color: '#66779a', fontSize: 13, letterSpacing: 1, margin: '0 0 30px' },
  btn: {
    display: 'inline-block', margin: '8px 6px 0', padding: '14px 30px',
    fontSize: 15, letterSpacing: 2, color: '#0a0a12', background: '#ffe81f',
    border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700,
    pointerEvents: 'auto',
    boxShadow: '0 6px 26px rgba(255,232,31,0.28), inset 0 1px 0 rgba(255,255,255,0.55)',
  },
  btnGhost: {
    background: 'rgba(255,232,31,0.06)', color: '#ffe81f',
    border: '1px solid rgba(255,232,31,0.75)',
    boxShadow: '0 4px 18px rgba(0,0,0,0.45)',
  },
  smallBtn: {
    padding: '10px 18px', fontSize: 13, letterSpacing: 1, color: '#ffe81f',
    background: 'rgba(10,10,20,0.55)', border: '1px solid rgba(255,232,31,0.5)',
    borderRadius: 8, cursor: 'pointer', pointerEvents: 'auto',
  },
  crawlEp: { color: '#7fa0d8', fontSize: 13, letterSpacing: 4, marginBottom: 8 },
  crawlTitle: { color: '#ffe81f', fontSize: 30, letterSpacing: 2, margin: '0 0 16px', fontWeight: 700 },
  crawlText: { color: '#c9d6ee', fontSize: 15, lineHeight: 1.9, whiteSpace: 'pre-wrap', margin: '0 0 22px' },
  beatList: { margin: '0 0 26px', borderTop: '1px solid rgba(255,255,255,0.12)' },
  beatRow: {
    display: 'flex', justifyContent: 'space-between', gap: 12,
    padding: '10px 2px', borderBottom: '1px solid rgba(255,255,255,0.08)',
    fontSize: 13,
  },
  beatPlanet: { color: '#9fb4d8', letterSpacing: 1 },
  beatTitle: { color: '#ffe81f', textAlign: 'right' },
  exitBtn: {
    position: 'absolute', top: BANNER_CLEAR, left: 20, zIndex: 90,
    display: 'inline-flex', alignItems: 'center', minHeight: 44,
    padding: '10px 16px', fontSize: 13, letterSpacing: 1, fontWeight: 700,
    color: '#ffe81f', background: 'rgba(10,10,20,0.72)',
    border: '1px solid rgba(255,232,31,0.55)', borderRadius: 8,
    textDecoration: 'none', pointerEvents: 'auto', cursor: 'pointer',
  },
  // map HUD
  mapTop: {
    // 54px, not 44: the exit button is minHeight 44 + 10px padding
    // top/bottom (~64px tall), so a 44px top put the title's first
    // line under its bottom edge on the left of the row (Nov 15,
    // 2026 — caught by the lobby-pods suite). Matches zoneTop.
    position: 'absolute', top: 'calc(' + BANNER_CLEAR + ' + 54px)', left: 12, right: 12,
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    pointerEvents: 'none', padding: '12px 10px 30px', borderRadius: 14,
    // scrim: 3D planet labels drifting behind the header can no
    // longer clash with the title / progress lines
    background: 'linear-gradient(180deg, rgba(2,2,10,0.8) 0%, rgba(2,2,10,0.45) 62%, rgba(2,2,10,0) 100%)',
  },
  mapTitle: { color: '#ffe81f', fontSize: 17, letterSpacing: 3, fontWeight: 700 },
  mapProg: { color: '#9fb4d8', fontSize: 12, letterSpacing: 1, marginTop: 6 },
  card: {
    position: 'absolute', left: 16, right: 16, bottom: CARD_CLEAR,
    // near-opaque + blur: planet labels behind the card (the "YAVIN 4"
    // bleed-through) can no longer ghost through it
    background: 'rgba(6,8,18,0.97)', backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255,232,31,0.45)',
    borderRadius: 14, padding: 18, pointerEvents: 'auto', maxWidth: 440, margin: '0 auto',
    boxShadow: '0 18px 50px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,0,0,0.4)',
  },
  cardName: { color: '#fff', fontSize: 20, fontWeight: 700, letterSpacing: 1 },
  /* Per-part menu art banner (lib/star-wars/menu-graphics.js): the
   * selected planet's illustrated graphic, cover-cropped, with a
   * soft dark blend into the card at its foot. */
  cardArt: {
    height: 116, borderRadius: 10, marginBottom: 14,
    backgroundSize: 'cover', backgroundPosition: 'center',
    border: '1px solid rgba(255,232,31,0.25)',
  },
  cardMeta: { color: '#9fb4d8', fontSize: 12, letterSpacing: 2, marginTop: 4, textTransform: 'uppercase' },
  cardBeat: { color: '#ffe81f', fontSize: 14, marginTop: 10 },
  cardHint: { color: '#9fb4d8', fontSize: 12, letterSpacing: 1, marginTop: 12 },
  missionList: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 },
  missionRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
    width: '100%', textAlign: 'left', padding: '12px 14px', minHeight: 48,
    background: 'rgba(255,232,31,0.05)', color: '#eee',
    border: '1px solid rgba(255,232,31,0.35)', borderRadius: 10,
    cursor: 'pointer', pointerEvents: 'auto', fontSize: 14,
  },
  missionTitle: { color: '#ffe81f', fontWeight: 600, letterSpacing: 0.5 },
  missionMeta: { color: '#9fb4d8', fontSize: 12, letterSpacing: 1, whiteSpace: 'nowrap' },
  cardRow: { display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  toast: {
    position: 'absolute', left: '50%', bottom: 'calc(' + CARD_CLEAR + ' + 190px)',
    transform: 'translateX(-50%)', background: 'rgba(10,10,20,0.94)',
    border: '1px solid rgba(255,232,31,0.4)', color: '#ffe81f',
    padding: '10px 18px', borderRadius: 10, fontSize: 13, letterSpacing: 1,
    whiteSpace: 'nowrap', maxWidth: '92vw', overflow: 'hidden', textOverflow: 'ellipsis',
  },
  // zone HUD
  zoneTop: {
    position: 'absolute', top: 'calc(' + BANNER_CLEAR + ' + 54px)', left: 20, right: 20,
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    pointerEvents: 'none',
  },
  zoneName: { color: '#fff', fontSize: 17, letterSpacing: 3, fontWeight: 700, textShadow: '0 0 12px rgba(0,0,0,0.9)' },
  objective: {
    position: 'absolute', top: 'calc(' + BANNER_CLEAR + ' + 100px)', left: '50%',
    transform: 'translateX(-50%)', textAlign: 'center', maxWidth: '88vw',
  },
  objText: {
    color: '#ffe81f', fontSize: 13, letterSpacing: 1, lineHeight: 1.6,
    textShadow: '0 0 10px rgba(0,0,0,0.9)', background: 'rgba(5,5,12,0.55)',
    padding: '8px 16px', borderRadius: 10,
  },
  pips: { color: '#9fb4d8', fontSize: 12, letterSpacing: 3, marginTop: 6, textShadow: '0 0 8px rgba(0,0,0,0.9)' },
  // the free-roam banner's resting state: a small mode chip in the
  // same top-centre slot, mission-HUD weight, never a full card
  modeChip: {
    position: 'absolute', top: 'calc(' + BANNER_CLEAR + ' + 100px)', left: '50%',
    transform: 'translateX(-50%)', color: '#9fb4d8', fontSize: 11, letterSpacing: 2,
    background: 'rgba(5,5,12,0.45)', padding: '4px 12px', borderRadius: 999,
    textShadow: '0 0 8px rgba(0,0,0,0.9)', whiteSpace: 'nowrap',
  },
  rideBtn: {
    position: 'absolute', left: '50%', bottom: 'calc(' + BOTTOM_CLEAR + ' + 132px)',
    transform: 'translateX(-50%)', padding: '13px 26px', minHeight: 48,
    fontSize: 15, letterSpacing: 1, fontWeight: 700, color: '#0a0a12',
    background: '#ffe81f', border: 'none', borderRadius: 10, cursor: 'pointer',
    pointerEvents: 'auto', boxShadow: '0 6px 26px rgba(255,232,31,0.35)',
    whiteSpace: 'nowrap',
  },
  exitVehicleBtn: {
    position: 'absolute', right: 20, bottom: BOTTOM_CLEAR,
    padding: '12px 20px', minHeight: 48,
    fontSize: 14, letterSpacing: 1, fontWeight: 700, color: '#ffe81f',
    background: 'rgba(10,10,20,0.78)', border: '1px solid rgba(255,232,31,0.6)',
    borderRadius: 10, cursor: 'pointer', pointerEvents: 'auto',
    whiteSpace: 'nowrap',
  },
  // life card: sits above the ride prompt, below the objective —
  // never over the joystick (left), the exit button (right) or the
  // ride prompt (bottom-centre)
  lifeCard: {
    position: 'absolute', left: 16, right: 16, bottom: 'calc(' + BOTTOM_CLEAR + ' + 200px)',
    background: 'rgba(6,8,18,0.97)', backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255,232,31,0.45)',
    borderRadius: 14, padding: 16, pointerEvents: 'auto', maxWidth: 440, margin: '0 auto',
    boxShadow: '0 18px 50px rgba(0,0,0,0.6)', textAlign: 'center',
  },
  lifeName: { color: '#fff', fontSize: 18, fontWeight: 700, letterSpacing: 1, paddingRight: 64 },
  lifeMeta: { color: '#9fb4d8', fontSize: 12, letterSpacing: 2, marginTop: 4, textTransform: 'uppercase' },
  lifeLine: { color: '#ffe9b0', fontSize: 14, lineHeight: 1.6, margin: '10px 0 12px' },
  stickWrap: {
    position: 'absolute', left: 20, bottom: BOTTOM_CLEAR, pointerEvents: 'auto',
  },
  overlay: {
    position: 'absolute', inset: 0, zIndex: 70, display: 'flex',
    justifyContent: 'center', alignItems: 'center', padding: 24,
    background: 'rgba(2,2,10,0.72)', pointerEvents: 'auto',
  },
  panel: {
    background: 'rgba(8,10,24,0.95)', border: '1px solid rgba(255,232,31,0.4)',
    borderRadius: 16, padding: 28, maxWidth: 460, width: '100%', textAlign: 'center',
  },
  panelName: { color: '#fff', fontSize: 24, fontWeight: 700, letterSpacing: 2 },
  panelMeta: { color: '#9fb4d8', fontSize: 12, letterSpacing: 3, marginTop: 6, textTransform: 'uppercase' },
  panelBeat: { color: '#ffe81f', fontSize: 16, letterSpacing: 1, marginTop: 14, fontWeight: 700 },
  panelTitle: { color: '#fff', fontSize: 18, letterSpacing: 1 },
  panelText: { color: '#c9d6ee', fontSize: 14, lineHeight: 1.8, margin: '14px 0 20px' },
};
