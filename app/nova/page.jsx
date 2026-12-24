// app/nova/page.jsx — NOVA: Deep Space.
//
// Merlin's deep-space expansion. Pick a tron bike from the garage, then
// free-fly three sectors connected by wormholes: The Shallows (garage
// dock), The Gift Drift (THE GIFT — boardable), Spiral Reach (three named
// galaxies + two nebulae).
//
// Dec 23 2026 (Merlin): every part wrapped; FIRE orb shoots lasers —
// one hit blows a planet up and leaves a pile of Mars-2 materials
// (iron ore / silicon / titanium ore / water-ice, volume-scaled) to
// fly through and collect into the backpack. Planets reform after
// 90 seconds so no sector is ever emptied for good.
//
// Honesty rules:
// - No telemetry, no phone-home, zero network calls. Everything procedural.
// - Labels say what things are ("The Gift — fly close to board").
// - Reduced motion: no auto-rotation, wormhole jumps are instant fade cuts,
//   autopilot still flies (user-initiated) but jumps cut instantly.
// - Plain-English HUD. Touch controls built in (no dependencies).
// - Every panel scrolls; Safari bottom-bar clearance everywhere.

'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { TRON_BIKES, bikeByKey } from '@/components/nova/TronBikes';
import TronRider from '@/components/nova/TronRider';
import {
  Starfield,
  SpiralReachField,
  Wormhole,
  TheGift,
  GiftInterior,
  Planet,
  LaserBeam,
  PlanetExplosion,
  SalvagePile,
} from '@/components/nova/DeepSpace';
import { NOVA_WRAPS } from '@/lib/nova-wraps';
import { useNovaWrap } from '@/components/nova/useNovaWrap';
import { updateBackpack } from '@/lib/backpack/store';
import { addItem } from '@/lib/backpack/backpack';
import { materialItemFor } from '@/lib/economy/materials';
import {
  SECTORS,
  sectorByKey,
  WORMHOLES,
  wormholesIn,
  jumpThrough,
  SECTOR_SPAWN,
  DOCK_POS,
  GIFT_POS,
  GIFT_BOARD_RADIUS,
  canBoard,
  GALAXIES,
  TRON_BIKE_TUNING,
  tuningFor,
  dist3,
  headingOf,
  speedWord,
  stepFlight,
  steerToward,
  planetsIn,
  laserTarget,
  laserEndPoint,
  salvageForPlanet,
  salvageTotal,
  LASER_COOLDOWN_MS,
  PLANET_RESPAWN_MS,
  SALVAGE_COLLECT_RADIUS,
} from '@/lib/nova-flight';
import { fx, unlockFx } from '@/lib/fx';
import { HermesPanelTexture } from '@/components/hermes-ui/HermesUi';
import { RadarIcon, RocketIcon, GiftIcon, DoorIcon } from '@/lib/hermes-icons';

// HERMES treatment: inline-flex icon+label wrapper for HUD buttons.
const HIcon = ({ children }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>{children}</span>
);

const TITLE = 'NOVA — Deep Space';
const PLAQUE_WORDS = 'Poverty needs to end.';

// Autopilot tour: waypoint legs per sector. 'wormhole' legs fly into the
// portal (the jump triggers on contact); 'look' legs dwell and admire.
const TOUR = {
  shallows: [{ kind: 'wormhole', id: 'wh-shallows-gift' }],
  'gift-drift': [
    { kind: 'look', pos: { x: GIFT_POS.x, y: GIFT_POS.y + 4, z: GIFT_POS.z + 42 }, dwell: 4 },
    { kind: 'wormhole', id: 'wh-gift-spiral' },
  ],
  'spiral-reach': [
    ...GALAXIES.map((g) => ({
      kind: 'look',
      pos: { x: g.pos.x, y: g.pos.y, z: g.pos.z + g.radius + 34 },
      dwell: 4,
    })),
    { kind: 'wormhole', id: 'wh-spiral-shallows' },
  ],
};

function tourWaypoint(sectorKey, index) {
  const legs = TOUR[sectorKey] || [];
  const leg = legs[index % legs.length];
  if (!leg) return null;
  if (leg.kind === 'wormhole') {
    const w = WORMHOLES.find((x) => x.id === leg.id);
    return w ? { ...leg, pos: w.pos, wormhole: w } : null;
  }
  return leg;
}

// ---------------------------------------------------------------------------
// 3D: bike rig (flight physics + chase cam)
// ---------------------------------------------------------------------------

function BikeRig({ flightRef, inputRef, bikeKey, autopilotRef, reduced, onWormhole, paused, snapCamRef, pilesRef, onCollectPile }) {
  const group = useRef(null);
  const { camera } = useThree();
  const scratch = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      h: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
      zero: new THREE.Vector3(0, 0, 0),
      camGoal: new THREE.Vector3(),
      look: new THREE.Vector3(),
    }),
    []
  );
  const lastHud = useRef(0);
  const wasBoosting = useRef(false); // edge detector for the boost whoosh

  useFrame((state, rawDt) => {
    const g = group.current;
    if (!g || paused) return;
    const dt = Math.min(0.05, rawDt || 0.016);
    const f = flightRef.current;
    const tuning = tuningFor(bikeKey);

    // Autopilot overrides the input.
    let input = inputRef.current;
    const ap = autopilotRef.current;
    if (ap.active) {
      const wp = tourWaypoint(f.sector, ap.wpIndex);
      if (wp) {
        const steer = steerToward(f, wp.pos, tuning);
        const close = steer.dist < (wp.kind === 'wormhole' ? wp.wormhole.radius * 2.2 : 26);
        if (wp.kind === 'look' && close) {
          // Dwell: hold still, admire, then move on.
          if (!ap.dwellUntil) ap.dwellUntil = state.clock.elapsedTime + wp.dwell;
          input = { thrust: 0, turn: 0, pitch: 0, boost: false, brake: true };
          if (state.clock.elapsedTime >= ap.dwellUntil) {
            ap.dwellUntil = 0;
            ap.wpIndex += 1;
          }
        } else {
          input = {
            thrust: close ? 0.35 : 0.85,
            turn: steer.turn,
            pitch: steer.pitch,
            boost: false,
            brake: false,
          };
        }
      } else {
        ap.wpIndex = 0;
        input = { thrust: 0, turn: 0, pitch: 0, boost: false, brake: false };
      }
    }

    const next = stepFlight(f, input, dt, tuning);
    f.pos = next.pos;
    f.yaw = next.yaw;
    f.pitch = next.pitch;
    f.speed = next.speed;
    f.boosting = !!(input.boost && (input.thrust || 0) > 0.1);
    // Boost edge: fire the whoosh once per engagement, not every frame.
    if (f.boosting && !wasBoosting.current) fx.boost();
    wasBoosting.current = f.boosting;

    // Salvage pile contact? Fly through the pile to gather it.
    if (pilesRef && onCollectPile) {
      for (const pile of pilesRef.current) {
        if (pile.sector === f.sector && dist3(f.pos, pile.pos) < SALVAGE_COLLECT_RADIUS) {
          onCollectPile(pile.id);
          break;
        }
      }
    }

    // Wormhole contact?
    for (const w of wormholesIn(f.sector)) {
      if (dist3(f.pos, w.pos) < w.radius) {
        onWormhole(w.id);
        break;
      }
    }

    // Orient: nose (+Z) along heading, up = +Y (deep space, no planet).
    const s = scratch;
    const h = headingOf(f.yaw, f.pitch);
    s.h.set(h.x, h.y, h.z);
    s.m.lookAt(s.h, s.zero, s.up);
    g.position.set(f.pos.x, f.pos.y, f.pos.z);
    g.quaternion.setFromRotationMatrix(s.m);

    // Chase camera with smoothing — but snap instantly on launch / sector
    // jump / disembark so the bike loads right in front of the user.
    s.camGoal.set(f.pos.x, f.pos.y, f.pos.z).addScaledVector(s.h, -15).addScaledVector(s.up, 5.5);
    if (snapCamRef.current) {
      camera.position.copy(s.camGoal);
      snapCamRef.current = false;
    } else {
      const step = Math.min(1, Math.max(0, dt * 3.2));
      camera.position.lerp(s.camGoal, step);
    }
    s.look.set(f.pos.x, f.pos.y, f.pos.z).addScaledVector(s.h, 22);
    camera.lookAt(s.look);

    if (state.clock.elapsedTime - lastHud.current > 0.2) {
      lastHud.current = state.clock.elapsedTime;
      // HUD reads the ref directly; this just keeps React in sync cheaply.
      autopilotRef.current.hudTick = (autopilotRef.current.hudTick || 0) + 1;
    }
  });

  const Bike = bikeByKey(bikeKey).Cmp;
  return (
    <group ref={group}>
      <Bike color={bikeByKey(bikeKey).color} />
      <TronRider bikeKey={bikeKey} reduced={reduced} />
    </group>
  );
}

// Garage turntable: the chosen bike on its dock pad.
// Click/tap the bike itself to mount — same action as the LAUNCH button.
function GaragePreview({ bikeKey, reduced, onMount }) {
  const group = useRef(null);
  const padWrap = useNovaWrap(NOVA_WRAPS.dockPad, 3, 1);
  const ringWrap = useNovaWrap(NOVA_WRAPS.dockRing, 8, 1);
  useFrame((state, dt) => {
    if (!reduced && group.current) group.current.rotation.y += dt * 0.35;
  });
  const Bike = bikeByKey(bikeKey).Cmp;
  const handleBikeClick = (e) => {
    if (e.delta > 10) return; // swipe/drag across the canvas, not a tap
    if (onMount) onMount();
  };
  const showPointer = (e) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };
  const hidePointer = () => {
    document.body.style.cursor = '';
  };
  return (
    <group position={[DOCK_POS.x, DOCK_POS.y, DOCK_POS.z]}>
      {/* dock pad */}
      <mesh position={[0, -0.65, 0]}>
        <cylinderGeometry args={[3.4, 4.0, 0.5, 32]} />
        <meshStandardMaterial map={padWrap || undefined} color="#5a6a82" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.0, 3.4, 48]} />
        <meshBasicMaterial map={ringWrap || undefined} color={bikeByKey(bikeKey).color} transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>
      <group
        ref={group}
        position={[0, 0.4, 0]}
        onClick={handleBikeClick}
        onPointerOver={showPointer}
        onPointerOut={hidePointer}
      >
        {/* generous invisible touch target around the bike */}
        <mesh>
          <sphereGeometry args={[2.4, 12, 12]} />
          <meshBasicMaterial map={ringWrap || undefined} transparent opacity={0} depthWrite={false} />
        </mesh>
        <Bike color={bikeByKey(bikeKey).color} />
        {/* the rider sits the docked bike on the turntable too */}
        <TronRider bikeKey={bikeKey} reduced={reduced} />
      </group>
    </group>
  );
}

function NovaScene({
  flightRef,
  inputRef,
  autopilotRef,
  bikeKey,
  phase,
  sectorKey,
  reduced,
  onWormhole,
  onMount,
  snapCamRef,
  alivePlanets,
  beams,
  explosions,
  piles,
  pilesRef,
  onCollectPile,
}) {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[60, 80, 40]} intensity={1.4} />
      {phase !== 'interior' && (
        <>
          <Starfield seed={sectorKey === 'shallows' ? 7 : sectorKey === 'gift-drift' ? 21 : 42} />
          {sectorKey === 'shallows' && phase === 'garage' && (
            <GaragePreview bikeKey={bikeKey} reduced={reduced} onMount={onMount} />
          )}
          {sectorKey === 'gift-drift' && <TheGift position={GIFT_POS} reduced={reduced} />}
          {sectorKey === 'spiral-reach' && <SpiralReachField reduced={reduced} />}
          {wormholesIn(sectorKey).map((w, i) => (
            <Wormhole key={w.id} wormhole={w} index={i} reduced={reduced} />
          ))}
          {planetsIn(sectorKey)
            .filter((pl) => alivePlanets.has(pl.key))
            .map((pl) => (
              <Planet key={pl.key} planet={pl} reduced={reduced} />
            ))}
          {piles
            .filter((pile) => pile.sector === sectorKey)
            .map((pile) => (
              <SalvagePile key={pile.id} pile={pile} reduced={reduced} />
            ))}
          {explosions
            .filter((ex) => ex.sector === sectorKey)
            .map((ex) => (
              <PlanetExplosion key={ex.id} pos={ex.pos} radius={ex.radius} bornAt={ex.bornAt} reduced={reduced} />
            ))}
          {beams.map((beam) => (
            <LaserBeam key={beam.id} from={beam.from} to={beam.to} />
          ))}
        </>
      )}
      {phase === 'interior' && (
        <>
          <InteriorCameraSnap />
          <GiftInterior reduced={reduced} />
        </>
      )}
      {phase === 'flying' && (
        <BikeRig
          flightRef={flightRef}
          inputRef={inputRef}
          bikeKey={bikeKey}
          autopilotRef={autopilotRef}
          reduced={reduced}
          onWormhole={onWormhole}
          paused={false}
          snapCamRef={snapCamRef}
          pilesRef={pilesRef}
          onCollectPile={onCollectPile}
        />
      )}
      {phase === 'interior' && (
        <OrbitControls enablePan={false} minDistance={8} maxDistance={34} enableDamping={false} target={[0, 6, -8]} />
      )}
    </>
  );
}

// Snaps the camera to a good vantage once when entering the gift interior,
// before OrbitControls mounts and takes over.
function InteriorCameraSnap() {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(0, 8, 16);
    camera.lookAt(0, 6, -8);
  }, [camera]);
  return null;
}

// Camera drift for garage / interior establishing shots.
function CameraDirector({ phase, reduced }) {
  const { camera } = useThree();
  useFrame((state, dt) => {
    if (phase === 'garage') {
      if (reduced) {
        camera.position.set(14, 7, 20);
      } else {
        const a = state.clock.elapsedTime * 0.18;
        camera.position.set(Math.sin(a) * 24, 8, Math.cos(a) * 24);
      }
      camera.lookAt(DOCK_POS.x, 2, DOCK_POS.z);
    } else if (phase === 'interior' && reduced) {
      // keep a fixed establishing view; OrbitControls takes over on touch
      camera.position.set(0, 8, 16);
      camera.lookAt(0, 6, -8);
    }
  });
  return null;
}

// ---------------------------------------------------------------------------
// Touch controls
// ---------------------------------------------------------------------------

function TouchControls({ inputRef, autopilotRef, visible }) {
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const [nub, setNub] = useState({ x: 0, y: 0 });
  const [slide, setSlide] = useState(0);
  const leftId = useRef(null);
  const leftStart = useRef({ x: 0, y: 0 });
  const rightId = useRef(null);
  const rightStart = useRef({ y: 0 });

  if (!visible) return null;
  const stopAuto = () => {
    autopilotRef.current.active = false;
  };

  return (
    <>
      {/* left half: steer stick */}
      <div
        ref={leftRef}
        className="absolute left-0 bottom-0 w-1/2 h-[46%] touch-none z-30"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          stopAuto();
          leftId.current = e.pointerId;
          leftStart.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== leftId.current) return;
          const dx = Math.max(-60, Math.min(60, e.clientX - leftStart.current.x));
          const dy = Math.max(-60, Math.min(60, e.clientY - leftStart.current.y));
          setNub({ x: dx, y: dy });
          inputRef.current.turn = -(dx / 60);
          inputRef.current.pitch = -(dy / 60);
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== leftId.current) return;
          leftId.current = null;
          setNub({ x: 0, y: 0 });
          inputRef.current.turn = 0;
          inputRef.current.pitch = 0;
        }}
        onPointerCancel={() => {
          leftId.current = null;
          setNub({ x: 0, y: 0 });
          inputRef.current.turn = 0;
          inputRef.current.pitch = 0;
        }}
        aria-label="Steer stick"
      >
        <div className="absolute left-8 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] w-28 h-28 rounded-full border-2 border-white/25 bg-white/5">
          <div
            className="absolute w-14 h-14 rounded-full bg-cyan-300/70 border border-cyan-100/60"
            style={{
              left: `calc(50% - 28px + ${nub.x * 0.55}px)`,
              top: `calc(50% - 28px + ${nub.y * 0.55}px)`,
            }}
          />
        </div>
        <div className="absolute left-8 bottom-[calc(13rem+env(safe-area-inset-bottom))] text-[10px] uppercase tracking-[0.25em] text-white/50">
          Steer
        </div>
      </div>
      {/* right half: thrust slider */}
      <div
        ref={rightRef}
        className="absolute right-0 bottom-0 w-1/2 h-[46%] touch-none z-30"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          stopAuto();
          rightId.current = e.pointerId;
          rightStart.current = { y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== rightId.current) return;
          const dy = Math.max(-90, Math.min(90, e.clientY - rightStart.current.y));
          setSlide(-dy / 90);
          inputRef.current.thrust = Math.max(-1, Math.min(1, -dy / 90));
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== rightId.current) return;
          rightId.current = null;
          setSlide(0);
          inputRef.current.thrust = 0;
        }}
        onPointerCancel={() => {
          rightId.current = null;
          setSlide(0);
          inputRef.current.thrust = 0;
        }}
        aria-label="Thrust slider"
      >
        <div className="absolute right-10 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] w-16 h-40 rounded-full border-2 border-white/25 bg-white/5 overflow-hidden">
          <div
            className="absolute bottom-0 left-0 right-0 bg-amber-300/60"
            style={{ height: `${Math.max(0, slide) * 100}%` }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 bg-sky-300/50"
            style={{ height: `${Math.max(0, -slide) * 100}%` }}
          />
        </div>
        <div className="absolute right-10 bottom-[calc(16rem+env(safe-area-inset-bottom))] text-[10px] uppercase tracking-[0.25em] text-white/50">
          Thrust
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function NovaPage() {
  // Context-loss guard (fleet rollout 2026-10-15): freeze on loss, heal on
  // restore, recoverable FEED LOST fallback if the context stays gone.
  const sceneGuard = useSceneContextGuard({ label: 'NOVA' });
  const [reduced, setReduced] = useState(false);
  const [touchUI, setTouchUI] = useState(false);
  const [bikeKey, setBikeKey] = useState('wisp');
  const [phase, setPhase] = useState('garage'); // garage | flying | interior
  const [sectorKey, setSectorKey] = useState('shallows');
  const [flash, setFlash] = useState(false);
  const [hudTick, setHudTick] = useState(0);
  // Laser law state: which planets still stand, live beams/explosions,
  // salvage piles waiting to be gathered, and the session tally.
  const [alivePlanets, setAlivePlanets] = useState(
    () => new Set(['shallows', 'gift-drift', 'spiral-reach'].flatMap((k) => planetsIn(k).map((pl) => pl.key)))
  );
  const [beams, setBeams] = useState([]);
  const [explosions, setExplosions] = useState([]);
  const [piles, setPiles] = useState([]);
  const [salvageTally, setSalvageTally] = useState(0);
  const [planetsDown, setPlanetsDown] = useState(0);
  const [novaMessage, setNovaMessage] = useState('');
  const pilesRef = useRef([]);
  const aliveRef = useRef(null);
  if (aliveRef.current === null) {
    aliveRef.current = new Set(
      ['shallows', 'gift-drift', 'spiral-reach'].flatMap((k) => planetsIn(k).map((pl) => pl.key))
    );
  }
  const boostThrustRef = useRef(false);
  const lastShotRef = useRef(0);
  const fireHoldRef = useRef(null);
  const messageTimerRef = useRef(null);

  const flightRef = useRef({
    sector: 'shallows',
    pos: { ...SECTOR_SPAWN.shallows },
    yaw: Math.PI,
    pitch: 0,
    speed: 0,
    boosting: false,
  });
  const inputRef = useRef({ thrust: 0, turn: 0, pitch: 0, boost: false, brake: false });
  const autopilotRef = useRef({ active: false, wpIndex: 0, dwellUntil: 0, hudTick: 0 });
  const keysRef = useRef(new Set());
  // When true, the chase camera snaps to behind the bike on the next frame
  // instead of lerping — the bike loads right in front of the user.
  const snapCamRef = useRef(false);

  useEffect(() => {
    document.title = TITLE;
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReduced(!!(mq && mq.matches));
      setTouchUI(navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
    } catch {
      /* defaults stand */
    }
    // FX system: unlock sound+haptics on the first gesture.
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Sync HUD cheaply from the flight ref.
  useEffect(() => {
    if (phase !== 'flying') return;
    const id = setInterval(() => setHudTick((n) => n + 1), 300);
    return () => clearInterval(id);
  }, [phase]);

  const showMessage = useCallback((text) => {
    setNovaMessage(text);
    if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    messageTimerRef.current = setTimeout(() => setNovaMessage(''), 4200);
  }, []);

  // --- laser fire ----------------------------------------------------------
  // Clicking FIRE shoots a laser along the nose. One hit blows a planet
  // up and leaves its Mars-2 salvage pile floating where it was.
  const fireLaser = useCallback(() => {
    const now = Date.now();
    if (now - lastShotRef.current < LASER_COOLDOWN_MS) return;
    lastShotRef.current = now;
    const f = flightRef.current;
    const heading = headingOf(f.yaw, f.pitch);
    const origin = {
      x: f.pos.x + heading.x * 3,
      y: f.pos.y + heading.y * 3,
      z: f.pos.z + heading.z * 3,
    };
    const hit = laserTarget(origin, heading, f.sector, aliveRef.current);
    const end = laserEndPoint(origin, heading, hit ? hit.dist : null);
    const beamId = `beam-${now}-${Math.random()}`;
    setBeams((prev) => [...prev.slice(-5), { id: beamId, from: origin, to: end }]);
    setTimeout(() => setBeams((prev) => prev.filter((b) => b.id !== beamId)), 200);
    fx.shoot('laser');
    if (!hit) return;
    const planet = hit.planet;
    fx.hit();
    fx.victory();
    const yields = salvageForPlanet(planet);
    const total = salvageTotal(yields);
    aliveRef.current.delete(planet.key);
    setAlivePlanets(new Set(aliveRef.current));
    const explosionId = `boom-${planet.key}-${now}`;
    setExplosions((prev) => [
      ...prev,
      { id: explosionId, sector: planet.sector, pos: planet.pos, radius: planet.radius, bornAt: now },
    ]);
    setTimeout(
      () => setExplosions((prev) => prev.filter((ex) => ex.id !== explosionId)),
      1500
    );
    const pile = {
      id: `pile-${planet.key}-${now}`,
      sector: planet.sector,
      name: planet.name,
      pos: planet.pos,
      radius: planet.radius,
      yields,
    };
    pilesRef.current = [...pilesRef.current, pile];
    setPiles(pilesRef.current);
    setPlanetsDown((n) => n + 1);
    showMessage(
      `${planet.name} blown up — ${total} Mars-2 materials floating there. Fly through the pile to gather them.`
    );
    // The planet reforms so the sector is never emptied for good.
    setTimeout(() => {
      aliveRef.current.add(planet.key);
      setAlivePlanets(new Set(aliveRef.current));
    }, PLANET_RESPAWN_MS);
  }, [showMessage]);

  const startFireHold = useCallback(() => {
    fireLaser();
    if (fireHoldRef.current) clearInterval(fireHoldRef.current);
    fireHoldRef.current = setInterval(fireLaser, LASER_COOLDOWN_MS + 20);
  }, [fireLaser]);
  const stopFireHold = useCallback(() => {
    if (fireHoldRef.current) clearInterval(fireHoldRef.current);
    fireHoldRef.current = null;
  }, []);
  useEffect(() => stopFireHold, [stopFireHold]);

  // --- salvage collection --------------------------------------------------
  const collectPile = useCallback(
    (pileId) => {
      const pile = pilesRef.current.find((pl) => pl.id === pileId);
      if (!pile) return;
      pilesRef.current = pilesRef.current.filter((pl) => pl.id !== pileId);
      setPiles(pilesRef.current);
      // Real Mars-2 materials into the real backpack.
      updateBackpack((rec) => {
        let next = rec;
        for (const y of pile.yields) {
          const item = materialItemFor(y.id, y.qty, 'nova-planet-salvage');
          if (item) next = addItem(next, item);
        }
        return next;
      });
      const total = salvageTotal(pile.yields);
      setSalvageTally((n) => n + total);
      fx.coin();
      const parts = pile.yields
        .map((y) => `${y.qty} ${y.id.replace('-ore', ' ore').replace('water-ice', 'water-ice')}`)
        .join(' · ');
      showMessage(`Gathered ${pile.name} salvage: ${parts} — in your backpack.`);
    },
    [showMessage]
  );

  const stopAutopilot = useCallback(() => {
    autopilotRef.current.active = false;
    autopilotRef.current.wpIndex = 0;
    autopilotRef.current.dwellUntil = 0;
  }, []);

  // --- sector jump ---------------------------------------------------------
  const doJump = useCallback(
    (wormholeId) => {
      const from = flightRef.current.sector;
      const to = jumpThrough(from, wormholeId);
      if (!to) return;
      fx.checkpoint(); // sector jump: soft chime + tick
      const swap = () => {
        flightRef.current.sector = to;
        setSectorKey(to);
        flightRef.current.pos = { ...SECTOR_SPAWN[to] };
        flightRef.current.yaw = Math.PI;
        flightRef.current.pitch = 0;
        flightRef.current.speed = 0;
        autopilotRef.current.wpIndex = 0;
        autopilotRef.current.dwellUntil = 0;
        snapCamRef.current = true; // bike loads right in front of the user
      };
      if (reduced) {
        // Reduced motion: instant fade cut.
        setFlash(true);
        swap();
        setTimeout(() => setFlash(false), 80);
      } else {
        setFlash(true);
        setTimeout(() => {
          swap();
          setTimeout(() => setFlash(false), 220);
        }, 200);
      }
    },
    [reduced]
  );

  // --- keyboard ------------------------------------------------------------
  useEffect(() => {
    if (phase !== 'flying') return;
    const down = (e) => {
      const k = e.key.toLowerCase();
      // Game keys must not scroll the page.
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
      if (k === 'x' || k === 'j') {
        if (!e.repeat) startFireHold();
        return;
      }
      stopAutopilot();
      keysRef.current.add(k);
      syncKeys();
    };
    const up = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'x' || k === 'j') {
        stopFireHold();
        return;
      }
      keysRef.current.delete(k);
      syncKeys();
    };
    const syncKeys = () => {
      const ks = keysRef.current;
      const fwd = ks.has('w') || ks.has('arrowup');
      const back = ks.has('s') || ks.has('arrowdown');
      const left = ks.has('a') || ks.has('arrowleft');
      const right = ks.has('d') || ks.has('arrowright');
      inputRef.current.thrust = (fwd ? 1 : 0) + (back ? -1 : 0);
      // Screen-right is -X when the chase cam looks along +Z, and yaw+
      // swings the nose toward +X — so Right needs negative turn.
      inputRef.current.turn = (left ? 1 : 0) + (right ? -1 : 0);
      inputRef.current.pitch = (ks.has('r') ? 1 : 0) + (ks.has('f') ? -1 : 0);
      inputRef.current.boost = ks.has('shift');
      inputRef.current.brake = ks.has(' ');
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      keysRef.current.clear();
      inputRef.current = { thrust: 0, turn: 0, pitch: 0, boost: false, brake: false };
    };
  }, [phase, stopAutopilot, startFireHold, stopFireHold]);

  // --- launch / board / disembark ------------------------------------------
  const launch = useCallback(() => {
    fx.bikeMount(); // mounting the bike: engine-up sweep + haptics
    try {
      const el = document.documentElement;
      if (el && el.requestFullscreen && !document.fullscreenElement) {
        const p = el.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      }
    } catch {
      /* fullscreen is a bonus, never a blocker */
    }
    flightRef.current = {
      sector: 'shallows',
      pos: { ...SECTOR_SPAWN.shallows },
      yaw: Math.PI,
      pitch: 0,
      speed: 0,
      boosting: false,
    };
    setSectorKey('shallows');
    snapCamRef.current = true; // bike loads right in front of the user
    setPhase('flying');
  }, []);

  const boardGift = useCallback(() => {
    stopAutopilot();
    const swap = () => setPhase('interior');
    if (reduced) {
      swap();
    } else {
      setFlash(true);
      setTimeout(() => {
        swap();
        setTimeout(() => setFlash(false), 350);
      }, 320);
    }
  }, [reduced, stopAutopilot]);

  const disembark = useCallback(() => {
    // Park the bike just outside the gift, facing deep space.
    flightRef.current.pos = { x: GIFT_POS.x, y: GIFT_POS.y, z: GIFT_POS.z + GIFT_BOARD_RADIUS + 8 };
    flightRef.current.yaw = 0;
    flightRef.current.pitch = 0;
    flightRef.current.speed = 0;
    snapCamRef.current = true; // bike loads right in front of the user
    const swap = () => setPhase('flying');
    if (reduced) {
      swap();
    } else {
      setFlash(true);
      setTimeout(() => {
        swap();
        setTimeout(() => setFlash(false), 350);
      }, 320);
    }
  }, [reduced]);

  // --- derived HUD ----------------------------------------------------------
  const f = flightRef.current;
  const tuning = tuningFor(bikeKey);
  const sector = sectorByKey(sectorKey);
  const giftDist = sectorKey === 'gift-drift' ? dist3(f.pos, GIFT_POS) : Infinity;
  const nearGift = phase === 'flying' && canBoard(giftDist);
  const speedLabel = speedWord(f.speed || 0, tuning.maxSpeed, !!f.boosting);
  const bike = bikeByKey(bikeKey);
  const autopilot = autopilotRef.current.active;

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-black text-white select-none"
      role="application"
      aria-label="NOVA — Deep Space on tron bikes"
    >
      <Canvas
        onCreated={sceneGuard.onCreated}
        className="absolute inset-0"
        camera={{ position: [14, 7, 20], fov: 55, near: 0.5, far: 4000 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#020208']} />
        <CameraDirector phase={phase} reduced={reduced} />
        <NovaScene
          flightRef={flightRef}
          inputRef={inputRef}
          autopilotRef={autopilotRef}
          bikeKey={bikeKey}
          phase={phase}
          sectorKey={sectorKey}
          reduced={reduced}
          onWormhole={doJump}
          onMount={launch}
          snapCamRef={snapCamRef}
          alivePlanets={alivePlanets}
          beams={beams}
          explosions={explosions}
          piles={piles}
          pilesRef={pilesRef}
          onCollectPile={collectPile}
        />
      </Canvas>

      {/* white flash for wormhole jumps / boarding */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-white pointer-events-none ${reduced ? '' : 'transition-opacity duration-200'}`}
        style={{ opacity: flash ? 1 : 0 }}
      />

      {/* header */}
      <div className="absolute left-0 right-0 flex items-start justify-between p-4 sm:p-5 pointer-events-none" style={{ top: 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))' }}>
        <div className="relative overflow-hidden bg-black/80 backdrop-blur-sm px-4 py-3 border-l-2 border-cyan-400/80 max-w-[70vw]">
          <HermesPanelTexture opacity={0.12} />
          <div className="text-[10px] sm:text-[11px] tracking-[0.3em] uppercase text-cyan-300/90">
            Deep Space
          </div>
          <h1 className="text-lg sm:text-2xl font-bold tracking-widest mt-0.5">DEEP SPACE FLIGHT</h1>
          {phase !== 'garage' && (
            <div className="text-[11px] sm:text-xs text-neutral-300 mt-1 tracking-wider">
              {sector ? sector.name : ''} · {bike.name} ·{' '}
              <span className="text-cyan-300 font-bold">{speedLabel}</span>
              {autopilot && <span className="text-amber-300"> · autopilot</span>}
              {planetsDown > 0 && (
                <span className="text-red-300">
                  {' '}· {planetsDown} planet{planetsDown === 1 ? '' : 's'} down · {salvageTally} salvage gathered
                </span>
              )}
            </div>
          )}
        </div>
        {phase === 'flying' && (
          <button
            onClick={() => {
              if (autopilotRef.current.active) stopAutopilot();
              else {
                autopilotRef.current.active = true;
                autopilotRef.current.wpIndex = 0;
                autopilotRef.current.dwellUntil = 0;
              }
              setHudTick((n) => n + 1);
            }}
            aria-pressed={autopilot}
            className={`pointer-events-auto min-h-[44px] px-4 rounded-lg border text-xs font-bold tracking-widest uppercase transition-colors ${
              autopilot
                ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                : 'border-zinc-700 bg-black/60 text-zinc-300 hover:bg-white/10'
            }`}
          >
            {autopilot ? (<HIcon><RadarIcon size={13} />Stop tour</HIcon>) : (<HIcon><RadarIcon size={13} />Autopilot tour</HIcon>)}
          </button>
        )}
      </div>

      {/* garage */}
      {phase === 'garage' && (
        <div className="absolute bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-0 right-0 md:left-6 md:right-auto md:top-1/2 md:-translate-y-1/2 md:bottom-auto md:w-[24rem] pointer-events-auto">
          <div className="relative bg-zinc-950/90 border border-zinc-800 md:rounded-xl backdrop-blur-md p-4 max-h-[58vh] md:max-h-[82vh] overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <HermesPanelTexture opacity={0.06} />
            <div
              aria-hidden="true"
              className="-mx-4 -mt-4 mb-3 h-20 bg-cover bg-center opacity-50 md:rounded-t-xl"
              style={{ backgroundImage: 'url(/images/nova/bg.webp)' }}
            />
            <div
              aria-hidden="true"
              className="-mx-4 mb-3 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent"
            />
            <div className="text-[10px] tracking-[0.3em] uppercase text-cyan-300/80 mb-1">
              Tron bike garage
            </div>
            <p className="text-[11px] text-zinc-400 mb-3 tracking-wide">
              Three sectors, three wormholes, one very large gift. Pick your ride.
              Your bike carries a laser: one hit blows a planet up and leaves a pile
              of Mars-2 materials — iron ore, silicon, titanium ore and water-ice,
              more from bigger worlds. Fly through the pile to gather it into your
              backpack. Blown planets reform after 90 seconds.
            </p>
            <div className="grid grid-cols-1 gap-1.5 mb-4" role="radiogroup" aria-label="Choose tron bike">
              {TRON_BIKES.map((b) => (
                <button
                  key={b.key}
                  role="radio"
                  aria-checked={bikeKey === b.key}
                  onClick={() => { fx.tap(); setBikeKey(b.key); }}
                  className={`min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg border text-left transition-colors ${
                    bikeKey === b.key
                      ? 'border-cyan-400/70 bg-cyan-400/10'
                      : 'border-zinc-800 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: b.color }} aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-bold tracking-wider">{b.name}</span>
                    <span className="block text-[11px] text-zinc-400">{b.desc}</span>
                  </span>
                </button>
              ))}
            </div>
            <button
              onClick={launch}
              className="w-full min-h-[52px] rounded-xl bg-cyan-300 text-black text-base font-black tracking-[0.2em] uppercase hover:bg-cyan-200 transition-colors inline-flex items-center justify-center gap-2"
            >
              <RocketIcon size={17} />Launch — The Shallows
            </button>
            <p className="text-[10px] text-zinc-500 mt-2 tracking-wider">
              {touchUI
                ? 'Left thumb steers, right thumb pushes thrust, FIRE orb shoots.'
                : 'WASD / arrows fly · R/F pitch · Shift boost · Space brake · X fires the laser.'}
            </p>
          </div>
        </div>
      )}

      {/* touch controls */}
      {phase === 'flying' && (
        <TouchControls inputRef={inputRef} autopilotRef={autopilotRef} visible={touchUI} />
      )}

      {/* laser crosshair — where the nose (and the beam) points */}
      {phase === 'flying' && (
        <div aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20">
          <div className="w-10 h-10 rounded-full border-2 border-red-400/70" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-red-300" />
        </div>
      )}

      {/* plain-English event message */}
      {novaMessage && (
        <div className="absolute left-0 right-0 flex justify-center pointer-events-none px-4 z-40" style={{ top: 'max(9rem, calc(env(safe-area-inset-top) + 8.5rem))' }}>
          <div className="bg-black/80 border border-amber-300/50 text-amber-100 text-xs sm:text-sm font-bold tracking-wide px-4 py-2 rounded-full text-center max-w-[92vw]">
            {novaMessage}
          </div>
        </div>
      )}

      {/* FIRE orb (+ BOOST / BRAKE on touch) — plain circles, bottom centre */}
      {phase === 'flying' && (
        <div className="absolute bottom-0 left-0 right-0 flex items-end justify-center gap-4 pointer-events-none z-40 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
          {touchUI && (
            <button
              aria-label="Boost"
              className="pointer-events-auto w-14 h-14 rounded-full border-2 border-amber-300/70 bg-amber-400/15 text-amber-200 text-[10px] font-black tracking-widest uppercase active:bg-amber-400/40 touch-none"
              onPointerDown={(e) => { e.preventDefault(); stopAutopilot(); inputRef.current.boost = true; if (!(inputRef.current.thrust > 0.1)) { inputRef.current.thrust = 1; boostThrustRef.current = true; } }}
              onPointerUp={() => { inputRef.current.boost = false; if (boostThrustRef.current) { inputRef.current.thrust = 0; boostThrustRef.current = false; } }}
              onPointerCancel={() => { inputRef.current.boost = false; if (boostThrustRef.current) { inputRef.current.thrust = 0; boostThrustRef.current = false; } }}
              onPointerLeave={() => { inputRef.current.boost = false; if (boostThrustRef.current) { inputRef.current.thrust = 0; boostThrustRef.current = false; } }}
            >
              Boost
            </button>
          )}
          <button
            aria-label="Fire laser"
            className="pointer-events-auto w-[4.5rem] h-[4.5rem] rounded-full border-2 border-red-300/80 bg-red-500/25 text-red-100 text-xs font-black tracking-[0.2em] uppercase shadow-[0_0_24px_rgba(255,59,48,0.45)] active:bg-red-500/50 touch-none"
            onPointerDown={(e) => { e.preventDefault(); startFireHold(); }}
            onPointerUp={stopFireHold}
            onPointerCancel={stopFireHold}
            onPointerLeave={stopFireHold}
          >
            Fire
          </button>
          {touchUI && (
            <button
              aria-label="Brake"
              className="pointer-events-auto w-14 h-14 rounded-full border-2 border-sky-300/70 bg-sky-400/15 text-sky-200 text-[10px] font-black tracking-widest uppercase active:bg-sky-400/40 touch-none"
              onPointerDown={(e) => { e.preventDefault(); stopAutopilot(); inputRef.current.brake = true; }}
              onPointerUp={() => { inputRef.current.brake = false; }}
              onPointerCancel={() => { inputRef.current.brake = false; }}
              onPointerLeave={() => { inputRef.current.brake = false; }}
            >
              Brake
            </button>
          )}
        </div>
      )}

      {/* board-the-gift button */}
      {nearGift && (
        <div className="absolute bottom-0 left-0 right-0 flex justify-center pointer-events-none px-4 pb-[calc(11rem+env(safe-area-inset-bottom))] z-40">
          <button
            onClick={boardGift}
            className="pointer-events-auto min-h-[56px] px-8 rounded-2xl bg-amber-300 text-black text-base font-black tracking-[0.15em] uppercase shadow-[0_0_30px_rgba(252,211,77,0.45)] hover:bg-amber-200 transition-colors inline-flex items-center gap-2"
          >
            <GiftIcon size={17} />Board the Gift
          </button>
        </div>
      )}

      {/* gift interior plaque */}
      {phase === 'interior' && (
        <div className="absolute inset-0 flex items-end sm:items-center justify-center pointer-events-none p-4">
          <div className="relative pointer-events-auto w-full max-w-md bg-zinc-950/92 border border-amber-200/30 rounded-2xl backdrop-blur-md p-6 max-h-[62vh] overflow-y-auto pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
            <HermesPanelTexture opacity={0.08} />
            <div className="text-[10px] tracking-[0.35em] uppercase text-amber-200/80 mb-3">
              Inside the gift
            </div>
            <blockquote className="text-xl sm:text-2xl font-serif italic text-amber-100 leading-relaxed">
              “{PLAQUE_WORDS}”
            </blockquote>
            <div className="text-xs text-zinc-400 mt-2 tracking-widest uppercase">— Merlin</div>
            <p className="text-[11px] text-zinc-500 mt-4 leading-relaxed">
              A quiet room at the heart of deep space. Drag to look around the golden star.
            </p>
            <button
              onClick={disembark}
              className="mt-5 w-full min-h-[52px] rounded-xl bg-amber-300 text-black text-base font-black tracking-[0.2em] uppercase hover:bg-amber-200 transition-colors"
            >
              <span className="inline-flex items-center justify-center gap-2"><DoorIcon size={16} />Disembark</span>
            </button>
          </div>
        </div>
      )}

      {/* desktop hint */}
      {phase === 'flying' && !touchUI && (
        <div className="absolute bottom-0 left-0 right-0 hidden md:flex justify-center pointer-events-none pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
          <div className="text-[10px] tracking-[0.25em] uppercase text-white/40">
            WASD / arrows · R/F pitch · Shift boost · Space brake · X fire laser · fly into a ring to jump
          </div>
        </div>
      )}

      {/* Safari bottom-bar clearance */}
      <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-[env(safe-area-inset-bottom)] pointer-events-none" />
    </div>
  );
}
