'use client';

// app/prometheus/page.jsx — PROMETHEUS (Merlin, Dec 26 2026): the
// myth in full 3D. Prometheus is chained to the cliff face, the fire
// he stole for mortals burns at ground level below, and YOU fly the
// eagle to him. Strike close and the eagle takes his liver; the
// liver regrows; you fly in and it happens again, over and over —
// as the story is told, depicted plainly, not gory for its own sake.
// Replaces the old 2D forge canvas. Eagle math: lib/prometheus/eagle.js.
// Wraps: cliff = catalog 'rock-granite', sky = 'ps-loop-storm-lull-sky',
// fire = 'fire-flames' — all mirrored in every edge, emissive-lit.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import ControlsCore from '@/components/world/ControlsCore';
import {
  CLIFF, LIVER_POS, createEagleState, stepEagle, distanceToPrometheus,
  STRIKE_RANGE, REGROW_SECONDS,
} from '@/lib/prometheus/eagle';

const WRAPS = {
  cliff: '/textures/rock/granite.jpg',
  sky: '/textures/perfect-storm/ps-loop-storm-lull-sky.jpg',
  fire: '/textures/fire/fire.jpg',
};

function wrapTexture(src, rx, ry) {
  if (typeof document === 'undefined') return null;
  const tex = new THREE.TextureLoader().load(src);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function CliffAndFire({ reduced }) {
  const cliffTex = useMemo(() => wrapTexture(WRAPS.cliff, 4, 3), []);
  const skyTex = useMemo(() => wrapTexture(WRAPS.sky, 3, 2), []);
  const fireTex = useMemo(() => wrapTexture(WRAPS.fire, 2, 2), []);
  const fireRef = useRef(null);
  const lightRef = useRef(null);
  const embersRef = useRef(null);
  const emberData = useMemo(() => {
    const n = 260;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = Math.random() * 14;
      pos[i * 3 + 2] = -18 + (Math.random() - 0.5) * 16;
      seed[i] = Math.random() * 100;
    }
    return { pos, seed, n };
  }, []);
  const emberGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(emberData.pos, 3));
    return g;
  }, [emberData]);

  // Displaced cliff face so it reads as rock, not a wall.
  const cliffGeom = useMemo(() => {
    const g = new THREE.PlaneGeometry(150, 95, 42, 28);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const d = Math.hypot(x - CLIFF.x, y - (CLIFF.y - 30));
      const flat = Math.min(1, Math.max(0, (d - 9) / 18)); // flat where he is chained
      p.setZ(i, (Math.sin(x * 0.31) * Math.cos(y * 0.27) * 4.5
        + Math.sin(x * 0.09 + y * 0.13) * 6) * flat);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (fireRef.current && !reduced) {
      const s = 1 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 13.1) * 0.05;
      fireRef.current.scale.set(s, 1 + Math.sin(t * 9.7) * 0.14, s);
      fireRef.current.rotation.y += dt * 0.7;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 900 + Math.sin(t * 11) * 180 + Math.sin(t * 23) * 90;
    }
    if (embersRef.current && !reduced) {
      const attr = embersRef.current.geometry.getAttribute('position');
      for (let i = 0; i < emberData.n; i++) {
        let y = attr.getY(i) + dt * (2.2 + (emberData.seed[i] % 3));
        if (y > 16) y = 0;
        attr.setY(i, y);
        attr.setX(i, attr.getX(i) + Math.sin(t * 2 + emberData.seed[i]) * dt * 0.7);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Wrapped sky dome, mirrored, emissive-bright (nothing fully dark) */}
      <mesh>
        <sphereGeometry args={[420, 28, 18]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} />
      </mesh>
      {/* The cliff */}
      <mesh geometry={cliffGeom} position={[0, 30, -34]}>
        <meshStandardMaterial map={cliffTex} emissiveMap={cliffTex}
          emissive="#8a7a68" emissiveIntensity={0.34} roughness={0.96} />
      </mesh>
      {/* Ground the fire burns on */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 10]}>
        <circleGeometry args={[190, 40]} />
        <meshStandardMaterial map={cliffTex} emissiveMap={cliffTex}
          emissive="#5c4c3c" emissiveIntensity={0.3} roughness={1} />
      </mesh>
      {/* The stolen fire, burning at ground level below Prometheus */}
      <group position={[0, 0, -18]}>
        <group ref={fireRef}>
          <mesh position={[0, 4.6, 0]}>
            <coneGeometry args={[6.5, 10, 18, 1, true]} />
            <meshBasicMaterial map={fireTex} transparent opacity={0.92}
              side={THREE.DoubleSide} depthWrite={false}
              blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
          <mesh position={[0, 3.2, 0]} rotation={[0, Math.PI / 3, 0]}>
            <coneGeometry args={[4.4, 7, 14, 1, true]} />
            <meshBasicMaterial map={fireTex} transparent opacity={0.95}
              side={THREE.DoubleSide} depthWrite={false}
              blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        </group>
        {/* logs + stones */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.05) * 3.4, 0.5, Math.sin(i * 1.05) * 3.4]}
            rotation={[Math.PI / 2.4, 0, i * 1.05]}>
            <cylinderGeometry args={[0.42, 0.5, 5.5, 8]} />
            <meshStandardMaterial color="#3a2415" emissive="#571f05"
              emissiveIntensity={0.5} roughness={1} />
          </mesh>
        ))}
        <pointLight ref={lightRef} position={[0, 6, 0]} color="#ff9a3c"
          distance={150} decay={1.7} />
      </group>
      <points ref={embersRef} geometry={emberGeom}>
        <pointsMaterial color="#ffb347" size={0.34} transparent opacity={0.9}
          depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}

function PrometheusFigure({ eagleRef, reduced }) {
  const headRef = useRef(null);
  const bodyRef = useRef(null);
  const liverRef = useRef(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const eagle = eagleRef.current;
    const taken = eagle.phase === 'carry' || eagle.phase === 'strike';
    // He strains against the chains; when the eagle strikes, he recoils.
    if (bodyRef.current && !reduced) {
      const strain = taken ? Math.sin(t * 26) * 0.05 : Math.sin(t * 0.9) * 0.02;
      bodyRef.current.rotation.z = strain;
      bodyRef.current.position.y = CLIFF.y - 3.4 + Math.sin(t * 1.3) * 0.06;
    }
    if (headRef.current && !reduced) {
      headRef.current.rotation.x = taken ? -0.55 : Math.sin(t * 0.6) * 0.12 - 0.1;
    }
    if (liverRef.current) {
      const s = Math.max(0.001, eagle.liver);
      liverRef.current.scale.set(s, s, s);
      liverRef.current.visible = eagle.liver > 0.02 && eagle.phase !== 'carry';
    }
  });
  const skin = { color: '#b98a68', emissive: '#4a2c18', emissiveIntensity: 0.42, roughness: 0.8 };
  const chain = { color: '#6b7280', emissive: '#2c313a', emissiveIntensity: 0.5, metalness: 0.85, roughness: 0.4 };
  return (
    <group>
      <group ref={bodyRef} position={[CLIFF.x, CLIFF.y - 3.4, CLIFF.z + 1.6]}>
        {/* torso, chained flat to the rock */}
        <mesh position={[0, 1.8, 0]}>
          <capsuleGeometry args={[1.05, 2.6, 6, 14]} />
          <meshStandardMaterial {...skin} />
        </mesh>
        <group ref={headRef} position={[0, 4.15, 0.15]}>
          <mesh>
            <sphereGeometry args={[0.78, 18, 16]} />
            <meshStandardMaterial {...skin} />
          </mesh>
          {/* hair + beard */}
          <mesh position={[0, 0.28, -0.18]} scale={[1.05, 0.85, 1.05]}>
            <sphereGeometry args={[0.8, 16, 12]} />
            <meshStandardMaterial color="#2c1d12" emissive="#120a05" emissiveIntensity={0.5} roughness={1} />
          </mesh>
          <mesh position={[0, -0.62, 0.42]}>
            <coneGeometry args={[0.55, 1.5, 12]} />
            <meshStandardMaterial color="#2c1d12" emissive="#120a05" emissiveIntensity={0.5} roughness={1} />
          </mesh>
        </group>
        {/* arms spread and chained to the cliff */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 2.5, 3.1, -0.2]} rotation={[0, 0, side * 1.15]}>
              <capsuleGeometry args={[0.36, 3.1, 5, 10]} />
              <meshStandardMaterial {...skin} />
            </mesh>
            {/* chain: wrist to rock anchor, sagging links */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const k = i / 6;
              return (
                <mesh key={i}
                  position={[side * (4.15 + k * 3.4), 3.95 - Math.sin(k * Math.PI) * 0.85 + k * 1.5, -0.5 - k * 0.9]}
                  rotation={[i * 0.9, i * 0.4, 0]}>
                  <torusGeometry args={[0.3, 0.09, 8, 14]} />
                  <meshStandardMaterial {...chain} />
                </mesh>
              );
            })}
            <mesh position={[side * 4.15, 3.95, -0.5]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.48, 0.13, 8, 16]} />
              <meshStandardMaterial {...chain} />
            </mesh>
            {/* legs */}
            <mesh position={[side * 0.62, -1.9, 0.1]} rotation={[0.12, 0, side * 0.1]}>
              <capsuleGeometry args={[0.42, 3.2, 5, 10]} />
              <meshStandardMaterial {...skin} />
            </mesh>
          </group>
        ))}
        {/* waist chain */}
        <mesh position={[0, 0.4, -0.3]} rotation={[Math.PI / 2.15, 0, 0]}>
          <torusGeometry args={[1.35, 0.14, 8, 22]} />
          <meshStandardMaterial {...chain} />
        </mesh>
        {/* the liver — regrows, every time */}
        <mesh ref={liverRef} position={[0.42, 1.55, 1.02]}>
          <sphereGeometry args={[0.52, 14, 12]} />
          <meshStandardMaterial color="#7a1f1f" emissive="#3d0a0a"
            emissiveIntensity={0.65} roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

function Eagle({ eagleRef, inputRef, reduced, onEvent }) {
  const groupRef = useRef(null);
  const wingL = useRef(null);
  const wingR = useRef(null);
  const { camera } = useThree();
  const scratch = useMemo(() => ({
    look: new THREE.Matrix4(), quat: new THREE.Quaternion(),
    dir: new THREE.Vector3(), zero: new THREE.Vector3(),
    up: new THREE.Vector3(0, 1, 0), camGoal: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
  }), []);
  useFrame((state, rawDt) => {
    const dt = Math.min(0.05, rawDt || 0.016);
    const eagle = eagleRef.current;
    const events = stepEagle(eagle, inputRef.current, reduced ? dt * 0.7 : dt);
    inputRef.current.strike = false;
    for (const ev of events) onEvent(ev);
    const g = groupRef.current;
    if (!g) return;
    g.position.set(eagle.pos.x, eagle.pos.y, eagle.pos.z);
    const s = scratch;
    s.dir.set(
      Math.sin(eagle.heading) * Math.cos(eagle.pitch),
      Math.sin(eagle.pitch),
      Math.cos(eagle.heading) * Math.cos(eagle.pitch),
    );
    s.look.lookAt(s.dir, s.zero, s.up);
    s.quat.setFromRotationMatrix(s.look);
    g.quaternion.slerp(s.quat, Math.min(1, dt * 7));
    // Wingbeat: hard flap climbing/striking, glide on the carry.
    const t = state.clock.elapsedTime;
    const flapRate = eagle.phase === 'carry' ? 2.2 : 7.5;
    const flapAmp = eagle.phase === 'carry' ? 0.16 : 0.62;
    const flap = reduced ? 0.12 : Math.sin(t * flapRate) * flapAmp;
    if (wingL.current) wingL.current.rotation.z = flap;
    if (wingR.current) wingR.current.rotation.z = -flap;
    // Chase camera behind and above the eagle, looking past it.
    s.camGoal.copy(g.position).addScaledVector(s.dir, -15).add(s.up.clone().multiplyScalar(5));
    camera.position.lerp(s.camGoal, Math.min(1, dt * 3.4));
    s.lookAt.copy(g.position).addScaledVector(s.dir, 18);
    camera.lookAt(s.lookAt);
  });
  const feather = { color: '#4a3220', emissive: '#1d1208', emissiveIntensity: 0.55, roughness: 0.9 };
  const featherLight = { color: '#7a5a38', emissive: '#2c1c0e', emissiveIntensity: 0.55, roughness: 0.9 };
  return (
    <group ref={groupRef}>
      {/* body + head + beak, forward +Z */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.62, 1.9, 6, 12]} />
        <meshStandardMaterial {...feather} />
      </mesh>
      <mesh position={[0, 0.34, 1.55]}>
        <sphereGeometry args={[0.52, 16, 14]} />
        <meshStandardMaterial color="#e8e2d4" emissive="#5c5546" emissiveIntensity={0.5} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.2, 2.15]} rotation={[Math.PI / 2.3, 0, 0]}>
        <coneGeometry args={[0.26, 0.85, 10]} />
        <meshStandardMaterial color="#e8a33c" emissive="#6b3d08" emissiveIntensity={0.6} roughness={0.6} />
      </mesh>
      {/* wings */}
      {[-1, 1].map((side) => (
        <group key={side} ref={side < 0 ? wingL : wingR} position={[side * 0.5, 0.25, 0.2]}>
          <mesh position={[side * 2.6, 0, -0.3]} rotation={[0, side * 0.16, 0]} scale={[1, 1, 1]}>
            <boxGeometry args={[5.2, 0.14, 1.9]} />
            <meshStandardMaterial {...feather} />
          </mesh>
          <mesh position={[side * 5.6, 0, -0.75]} rotation={[0, side * 0.34, 0]}>
            <boxGeometry args={[2.6, 0.11, 1.35]} />
            <meshStandardMaterial {...featherLight} />
          </mesh>
          {/* talons tucked under */}
          <mesh position={[side * 0.34, -0.72, 0.5]} rotation={[Math.PI / 2.6, 0, 0]}>
            <coneGeometry args={[0.17, 0.8, 8]} />
            <meshStandardMaterial color="#e8a33c" emissive="#6b3d08" emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}
      {/* tail fan */}
      <mesh position={[0, 0.05, -1.9]} rotation={[0.18, 0, 0]}>
        <boxGeometry args={[1.7, 0.12, 1.5]} />
        <meshStandardMaterial color="#e8e2d4" emissive="#5c5546" emissiveIntensity={0.5} roughness={0.9} />
      </mesh>
    </group>
  );
}

export default function PrometheusPage() {
  const sceneGuard = useSceneContextGuard({ label: 'PROMETHEUS' });
  const eagleRef = useRef(null);
  if (!eagleRef.current) eagleRef.current = createEagleState();
  const inputRef = useRef({ turn: 0, pitch: 0, thrust: 0.45, strike: false });
  const [reduced, setReduced] = useState(false);
  const [hud, setHud] = useState({ cycles: 0, liver: 1, dist: 0, phase: 'fly' });
  const [toast, setToast] = useState(null);
  const [nub, setNub] = useState({ x: 0, y: 0 });
  const stickId = useRef(null);
  const stickStart = useRef({ x: 0, y: 0 });
  const toastTimer = useRef(null);

  useEffect(() => {
    document.title = 'Prometheus — the eagle and the liver';
    try {
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch { /* default stands */ }
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const onEvent = useCallback((ev) => {
    if (ev === 'liver-taken') {
      showToast('The eagle takes his liver. It will regrow — it always does.');
    } else if (ev === 'liver-regrown') {
      showToast('The liver has regrown whole. Fly in again.');
    } else if (ev === 'too-far') {
      showToast(`Too far — get within ${STRIKE_RANGE} of Prometheus to strike.`);
    } else if (ev === 'not-regrown') {
      showToast('Not yet — the liver has not regrown enough.');
    }
  }, [showToast]);

  useEffect(() => {
    const id = setInterval(() => {
      const e = eagleRef.current;
      setHud({
        cycles: e.cycles,
        liver: e.liver,
        dist: Math.round(distanceToPrometheus(e)),
        phase: e.phase,
      });
    }, 200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const keys = new Set();
    const sync = () => {
      inputRef.current.turn = (keys.has('a') || keys.has('arrowleft') ? 1 : 0)
        + (keys.has('d') || keys.has('arrowright') ? -1 : 0);
      inputRef.current.pitch = (keys.has('w') || keys.has('arrowup') ? 0.8 : 0)
        + (keys.has('s') || keys.has('arrowdown') ? -0.8 : 0);
      inputRef.current.thrust = keys.has('shift') ? 1 : 0.45;
    };
    const down = (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'x') { inputRef.current.strike = true; e.preventDefault(); return; }
      keys.add(k); sync();
    };
    const up = (e) => { keys.delete(e.key.toLowerCase()); sync(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const inRange = hud.dist <= STRIKE_RANGE;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-white select-none"
      role="application" aria-label="Prometheus chained to the cliff — fly the eagle to him">
      <Canvas onCreated={sceneGuard.onCreated} className="absolute inset-0"
        camera={{ position: [20, 38, 44], fov: 55, near: 0.5, far: 1200 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }} dpr={[1, 2]}>
        <color attach="background" args={['#1a120c']} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[60, 90, 70]} intensity={1.5} color="#ffd9a8" />
        <CliffAndFire reduced={reduced} />
        <PrometheusFigure eagleRef={eagleRef} reduced={reduced} />
        <Eagle eagleRef={eagleRef} inputRef={inputRef} reduced={reduced} onEvent={onEvent} />
      </Canvas>

      {/* Title, wrap-filled letters */}
      <div className="absolute left-4 pointer-events-none"
        style={{ top: 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))' }}>
        <h1 className="text-3xl sm:text-4xl font-black tracking-[0.18em]"
          style={{
            backgroundImage: `url(${WRAPS.fire})`,
            backgroundSize: 'cover',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.85))',
          }}>
          PROMETHEUS
        </h1>
        <p className="text-xs sm:text-sm text-amber-100/90 mt-1 max-w-[70vw] leading-relaxed"
          style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
          Chained to the cliff for stealing fire for mortals — it burns below.
          You are the eagle. Fly to him and strike; his liver regrows
          ({REGROW_SECONDS}s), and it happens again. Over and over.
        </p>
        <div className="mt-2 inline-flex gap-2 text-[11px] font-bold tracking-widest uppercase">
          <span className="px-3 py-1.5 rounded-full bg-black/70 border border-amber-400/40 text-amber-200">
            Liver taken × {hud.cycles}
          </span>
          <span className="px-3 py-1.5 rounded-full bg-black/70 border border-white/20 text-white/85">
            {hud.phase === 'carry' ? 'carrying it away'
              : hud.liver >= 1 ? 'liver whole'
                : `regrowing ${Math.round(hud.liver * 100)}%`}
          </span>
          <span className={`px-3 py-1.5 rounded-full bg-black/70 border ${inRange
            ? 'border-emerald-400/70 text-emerald-200' : 'border-white/20 text-white/85'}`}>
            {inRange ? 'in strike range' : `${hud.dist} to Prometheus`}
          </span>
        </div>
      </div>

      {toast && (
        <div className="absolute top-40 left-0 right-0 flex justify-center pointer-events-none px-4">
          <div className="bg-black/75 px-5 py-3 rounded-full border border-amber-400/50 text-amber-100 text-xs sm:text-sm font-bold tracking-wide text-center">
            {toast}
          </div>
        </div>
      )}

      {/* Steer stick — plain circle orb joystick */}
      <div className="absolute left-0 bottom-0 w-1/2 h-[44%] touch-none" style={{ touchAction: 'none' }}
        aria-label="Steer the eagle"
        onPointerDown={(e) => {
          stickId.current = e.pointerId;
          stickStart.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== stickId.current) return;
          const dx = Math.max(-60, Math.min(60, e.clientX - stickStart.current.x));
          const dy = Math.max(-60, Math.min(60, e.clientY - stickStart.current.y));
          setNub({ x: dx, y: dy });
          inputRef.current.turn = -(dx / 60);
          inputRef.current.pitch = -(dy / 60) * 0.9;
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== stickId.current) return;
          stickId.current = null;
          setNub({ x: 0, y: 0 });
          inputRef.current.turn = 0;
          inputRef.current.pitch = 0;
        }}
        onPointerCancel={() => {
          stickId.current = null;
          setNub({ x: 0, y: 0 });
          inputRef.current.turn = 0;
          inputRef.current.pitch = 0;
        }}>
        <div className="absolute left-8 bottom-10 w-28 h-28 rounded-full border-2 border-white/25 bg-white/5">
          <div className="absolute w-14 h-14 rounded-full border border-amber-100/60"
            style={{
              left: `calc(50% - 28px + ${nub.x * 0.55}px)`,
              top: `calc(50% - 28px + ${nub.y * 0.55}px)`,
              background: `linear-gradient(rgba(20,10,4,0.35), rgba(20,10,4,0.35)), url(${WRAPS.fire}) center/cover`,
            }} />
        </div>
        <div className="absolute left-8 bottom-40 text-[10px] uppercase tracking-[0.25em] text-white/60">
          Fly the eagle
        </div>
      </div>

      <ControlsCore world="prometheus" accent="#fbbf24">
        <OrbButton accent="#fbbf24" size={72} active={inRange}
          onClick={() => { inputRef.current.strike = true; }}
          ariaLabel="Strike — take the liver">
          <span aria-hidden="true" style={{ fontSize: 18 }}>🦅</span>
          <OrbLabel>STRIKE</OrbLabel>
        </OrbButton>
        <OrbButton accent="#fbbf24"
          onPointerDown={() => { inputRef.current.thrust = 1; }}
          onPointerUp={() => { inputRef.current.thrust = 0.45; }}
          onPointerLeave={() => { inputRef.current.thrust = 0.45; }}
          ariaLabel="Hold to fly faster">
          <span aria-hidden="true" style={{ fontSize: 16 }}>»</span>
          <OrbLabel>FAST</OrbLabel>
        </OrbButton>
      </ControlsCore>

      <div className="absolute bottom-0 left-0 right-0 hidden md:flex justify-center pointer-events-none pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        <div className="text-[10px] tracking-[0.25em] uppercase text-white/45">
          WASD / arrows steer · Shift fast · Space strike
        </div>
      </div>
    </div>
  );
}
