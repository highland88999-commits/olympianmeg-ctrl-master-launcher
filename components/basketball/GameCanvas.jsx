// Streetball — the 3D canvas: lights, camera rig, ball, aim arc,
// trail, and the shooter. Merlin, Dec 23 2026: "Basketball 3d
// world characters from character list wraps epic" — the shooter
// is a wrapped native figure (dribble / aim crouch / jump release
// / celebrate / slump, runs between spots) that the travelling
// roster character replaces the moment a character-list pick is
// ready (lib/characters/travelling-embodiment.js, surface
// 'basketball'; the CHARACTER orb in the HUD opens the shared
// picker). No pick = native shooter stands, never a hole.
'use client';
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import * as THREE from 'three';
import { CourtScene } from './Court';
import { BALL_R } from '@/lib/basketball/constants';
import { simulateArc } from '@/lib/basketball/physics';
import { cachedMaps, basketballMaps } from '@/lib/sports/cgi.js';
import { BASKETBALL_WRAPS as W, loadBasketballWrap, wrapProps } from '@/lib/basketball/wraps';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';

// Shared shooter state, written by ShooterView each frame, read by
// BallView + CameraRig: { x, z, yaw, moving, arrived, phase }.
function makeShooterState() {
  return { x: 0, z: -6.3, yaw: Math.PI, moving: false, arrived: true, phase: 'idle' };
}

function ShooterView({ game, shooterRef, rippleRef }) {
  const group = useRef();
  const torso = useRef();
  const head = useRef();
  const armL = useRef();
  const armR = useRef();
  const foreL = useRef();
  const foreR = useRef();
  const legL = useRef();
  const legR = useRef();
  const state = useRef({
    x: 0, z: -6.3, yaw: Math.PI, speed: 0,
    jumpT: 9, celebrateT: 9, slumpT: 9,
    lastPhase: 'idle', lastMakes: 0, lastAttempts: 0,
  });
  const { scene } = useThree();
  const travellerRef = useRef(null);

  // Travelling roster character (character list) replaces the
  // native shooter when a pick is ready; live swaps arrive via
  // the olympus:character-pick event the HUD picker dispatches.
  useEffect(() => {
    const traveller = createTravellingEmbodiment({
      parent: scene,
      surface: 'basketball',
      procSize: { x: 0.72, y: 1.95, z: 0.72 },
    });
    travellerRef.current = traveller;
    return () => {
      traveller.dispose();
      travellerRef.current = null;
    };
  }, [scene]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.getElapsedTime();
    const st = state.current;
    const snap = game.snapshot();
    const spot = game.spots[snap.spotIndex];
    const rim = game.rim;

    // Phase transitions drive the animation beats.
    if (snap.phase === 'flying' && st.lastPhase !== 'flying') st.jumpT = 0;
    if (game.makes > st.lastMakes) {
      st.celebrateT = 0;
      if (rippleRef) rippleRef.current = 1;
    }
    if (snap.phase === 'resetting' && st.lastPhase === 'flying' && game.makes === st.lastMakes) {
      st.slumpT = 0;
    }
    st.lastPhase = snap.phase;
    st.lastMakes = game.makes;
    st.lastAttempts = game.attempts;
    st.jumpT += dt;
    st.celebrateT += dt;
    st.slumpT += dt;
    if (rippleRef && rippleRef.current > 0) {
      rippleRef.current = Math.max(0, rippleRef.current - dt * 1.4);
    }

    // Run to the spot; face travel while moving, rim when set.
    const dx = spot.x - st.x;
    const dz = spot.z - st.z;
    const dist = Math.hypot(dx, dz);
    const moving = dist > 0.08 && snap.phase !== 'aiming';
    if (moving) {
      const step = Math.min(dist, 4.4 * dt);
      st.x += (dx / dist) * step;
      st.z += (dz / dist) * step;
      st.speed = 4.4;
      const targetYaw = Math.atan2(dx, dz);
      let dy = targetYaw - st.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      st.yaw += dy * Math.min(1, dt * 10);
    } else {
      st.speed = 0;
      const targetYaw = Math.atan2(rim.x - st.x, rim.z - st.z);
      let dy = targetYaw - st.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      st.yaw += dy * Math.min(1, dt * 8);
    }

    const jumpY = st.jumpT < 0.55 ? Math.sin((st.jumpT / 0.55) * Math.PI) * 0.55 : 0;
    const celebrate = st.celebrateT < 1.2;
    const slump = st.slumpT < 0.8 && !celebrate;
    const aiming = snap.phase === 'aiming';
    const crouch = aiming ? 0.16 + snap.power01 * 0.14 : 0;
    const bounce = celebrate ? Math.abs(Math.sin(t * 9)) * 0.16 : 0;
    const bob = moving ? Math.abs(Math.sin(t * 11)) * 0.07 : Math.sin(t * 2.2) * 0.015;

    if (group.current) {
      group.current.position.set(st.x, jumpY + bounce + bob - crouch, st.z);
      group.current.rotation.y = st.yaw;
    }
    // Limb posing per beat.
    const swing = moving ? Math.sin(t * 11) * 0.75 : 0;
    if (legL.current) legL.current.rotation.x = swing - crouch * 1.4;
    if (legR.current) legR.current.rotation.x = -swing - crouch * 1.4;
    const dribble = !moving && snap.phase === 'idle';
    const drib = dribble ? Math.sin(t * 5.2) * 0.45 : 0;
    let aL = -0.25; let aR = -0.25; let fL = -0.5; let fR = -0.5;
    if (moving) { aL = -swing * 0.8; aR = swing * 0.8; fL = -0.9; fR = -0.9; }
    else if (dribble) { aL = -0.15; aR = -0.85 + drib; fL = -0.4; fR = -0.25 - drib * 0.5; }
    else if (aiming) { aL = -2.25; aR = -2.45; fL = -0.55; fR = -0.35; }
    else if (st.jumpT < 0.7) { aL = -2.9; aR = -3.05; fL = -0.15; fR = -0.1; }
    else if (celebrate) { aL = -3.1 + Math.sin(t * 9) * 0.25; aR = -3.1 - Math.sin(t * 9) * 0.25; fL = -0.2; fR = -0.2; }
    else if (slump) { aL = 0.35; aR = 0.35; fL = -0.15; fR = -0.15; }
    const k = Math.min(1, dt * 14);
    const ease = (ref, v) => { if (ref.current) ref.current.rotation.x += (v - ref.current.rotation.x) * k; };
    ease(armL, aL); ease(armR, aR); ease(foreL, fL); ease(foreR, fR);
    if (torso.current) torso.current.rotation.x = crouch * 0.9 + (slump ? 0.28 : 0) - jumpY * 0.12;
    if (head.current) head.current.rotation.x = slump ? 0.45 : aiming ? -0.18 : 0;

    // Publish for ball + camera.
    const sh = shooterRef.current;
    sh.x = st.x; sh.z = st.z; sh.yaw = st.yaw;
    sh.moving = moving;
    sh.arrived = dist <= 0.35;
    sh.phase = snap.phase;

    // Roster character replaces the native figure when ready.
    let showing = false;
    if (travellerRef.current) {
      const pose = moving ? 'run'
        : celebrate ? 'win'
        : st.jumpT < 0.7 ? 'special'
        : aiming ? 'block'
        : 'idle';
      showing = travellerRef.current.update({
        x: st.x,
        y: jumpY + bounce,
        z: st.z,
        yaw: st.yaw,
        speed: st.speed,
        moving,
        pose,
        dt,
        now: t,
      });
    }
    if (group.current) group.current.visible = !showing;
  });

  // Native shooter — every part wrapped, mirrored.
  const skin = { ...wrapProps(W.cloth, 1, 1), color: '#c98d64', roughness: 0.75 };
  return (
    <group ref={group} position={[0, 0, -6.3]}>
      {/* legs: shorts + skin + gold shoes */}
      {[
        { ref: legL, x: -0.14 },
        { ref: legR, x: 0.14 },
      ].map(({ ref, x }, i) => (
        <group key={i} ref={ref} position={[x, 0.98, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.19, 0.46, 0.21]} />
            <meshStandardMaterial {...wrapProps(W.jerseyRed, 1, 1)} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.68, 0]}>
            <cylinderGeometry args={[0.075, 0.065, 0.5, 10]} />
            <meshStandardMaterial {...skin} />
          </mesh>
          <mesh position={[0, -0.94, 0.06]}>
            <boxGeometry args={[0.15, 0.09, 0.32]} />
            <meshStandardMaterial
              {...wrapProps(W.gold, 1, 1)}
              color="#fbbf24"
              emissive="#92400e"
              emissiveIntensity={0.35}
              metalness={0.45}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
      {/* torso: jersey wrap */}
      <group ref={torso} position={[0, 0.98, 0]}>
        <mesh position={[0, 0.34, 0]}>
          <boxGeometry args={[0.46, 0.68, 0.26]} />
          <meshStandardMaterial {...wrapProps(W.jersey, 1, 1)} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[0.48, 0.1, 0.28]} />
          <meshStandardMaterial
            {...wrapProps(W.gold, 2, 1)}
            color="#fbbf24"
            emissive="#92400e"
            emissiveIntensity={0.3}
            metalness={0.45}
            roughness={0.4}
          />
        </mesh>
        {/* head + gold headband */}
        <group ref={head} position={[0, 0.82, 0]}>
          <mesh position={[0, 0.14, 0]}>
            <sphereGeometry args={[0.145, 20, 16]} />
            <meshStandardMaterial {...skin} />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.148, 0.032, 8, 24]} />
            <meshStandardMaterial
              {...wrapProps(W.gold, 4, 1)}
              color="#fbbf24"
              emissive="#92400e"
              emissiveIntensity={0.4}
              metalness={0.5}
              roughness={0.35}
            />
          </mesh>
        </group>
        {/* arms: jersey sleeves + skin */}
        {[
          { ref: armL, fore: foreL, x: -0.3 },
          { ref: armR, fore: foreR, x: 0.3 },
        ].map(({ ref, fore, x }, i) => (
          <group key={i} ref={ref} position={[x, 0.6, 0]}>
            <mesh position={[0, -0.16, 0]}>
              <cylinderGeometry args={[0.085, 0.075, 0.34, 10]} />
              <meshStandardMaterial {...wrapProps(W.jersey, 1, 1)} roughness={0.8} />
            </mesh>
            <group ref={fore} position={[0, -0.34, 0]}>
              <mesh position={[0, -0.17, 0]}>
                <cylinderGeometry args={[0.062, 0.055, 0.36, 10]} />
                <meshStandardMaterial {...skin} />
              </mesh>
              <mesh position={[0, -0.38, 0]}>
                <sphereGeometry args={[0.07, 12, 10]} />
                <meshStandardMaterial {...skin} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

function BallView({ game, shooterRef }) {
  const mesh = useRef();
  const shadow = useRef();
  const trailRef = useRef();
  const trailPts = useRef([]);
  const ballMaps = useMemo(() => {
    const m = cachedMaps('basketball', 0xba5e, basketballMaps);
    m.map.wrapS = THREE.MirroredRepeatWrapping;
    m.map.wrapT = THREE.MirroredRepeatWrapping;
    m.bumpMap.wrapS = THREE.MirroredRepeatWrapping;
    m.bumpMap.wrapT = THREE.MirroredRepeatWrapping;
    return m;
  }, []);
  const trailGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(28 * 3), 3));
    return g;
  }, []);
  const sprayTex = useMemo(() => loadBasketballWrap(W.spray, 1, 1), []);

  useFrame(({ clock }) => {
    const b = game.ball;
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    const sh = shooterRef.current;
    let px = b.p.x; let py = b.p.y; let pz = b.p.z;
    // In the shooter's hands: dribble at idle, held high to aim.
    if ((sh.phase === 'idle' || sh.phase === 'aiming') && sh.arrived && !sh.moving) {
      const fx = Math.sin(sh.yaw);
      const fz = Math.cos(sh.yaw);
      if (sh.phase === 'aiming') {
        px = sh.x + fx * 0.42;
        pz = sh.z + fz * 0.42;
        py = 1.62 + Math.sin(t * 3) * 0.02;
      } else {
        // dribble on the right side
        const rx = Math.cos(sh.yaw);
        const rz = -Math.sin(sh.yaw);
        px = sh.x + rx * 0.42 + fx * 0.12;
        pz = sh.z + rz * 0.42 + fz * 0.12;
        py = BALL_R + Math.abs(Math.sin(t * 5.2)) * 0.72;
      }
    }
    mesh.current.position.set(px, py, pz);
    if (b.state === 'flying' || b.state === 'scored') {
      mesh.current.rotation.x -= 0.14;
      mesh.current.rotation.z += 0.02;
    } else if (sh.phase === 'idle') {
      mesh.current.rotation.x += 0.03;
    }
    if (shadow.current) {
      shadow.current.position.set(px, 0.025, pz);
      const h = Math.min(1, py / 5);
      shadow.current.material.opacity = 0.42 * (1 - h * 0.75);
      const s = 1 + h * 1.6;
      shadow.current.scale.set(s, s, s);
    }
    // Trail: spray-wrap points; streak fire turns it gold-hot.
    const line = trailRef.current;
    if (line) {
      if (b.state === 'flying' || b.state === 'scored') {
        trailPts.current.push(px, py, pz);
        while (trailPts.current.length > 28 * 3) trailPts.current.splice(0, 3);
      } else if (trailPts.current.length) {
        trailPts.current.splice(0, 3);
      }
      const pos = trailGeo.attributes.position;
      const n = trailPts.current.length / 3;
      for (let i = 0; i < 28; i++) {
        const src = Math.min(i, n - 1) * 3;
        if (n === 0) { pos.setXYZ(i, 0, -10, 0); continue; }
        pos.setXYZ(i, trailPts.current[src], trailPts.current[src + 1], trailPts.current[src + 2]);
      }
      pos.needsUpdate = true;
      line.visible = n > 1;
      const streak = game.streak || 0;
      line.material.color.set(streak >= 4 ? '#fde68a' : streak >= 2 ? '#fbbf24' : '#fb923c');
      line.material.size = streak >= 2 ? 0.34 : 0.24;
    }
  });

  return (
    <group>
      <mesh ref={mesh}>
        <sphereGeometry args={[BALL_R, 28, 20]} />
        <meshStandardMaterial map={ballMaps.map} bumpMap={ballMaps.bumpMap} bumpScale={0.3} roughness={0.6} />
      </mesh>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[BALL_R * 1.15, 20]} />
        <meshBasicMaterial
          {...wrapProps(W.spray, 1, 1)}
          color="#000000"
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>
      <points ref={trailRef} geometry={trailGeo}>
        <pointsMaterial
          map={sprayTex || undefined}
          color="#fb923c"
          size={0.24}
          transparent
          opacity={0.75}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

const ARC_POINTS = 46;

function AimArc({ game }) {
  const ptsRef = useRef();
  const ringRef = useRef();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_POINTS * 3), 3));
    return g;
  }, []);
  const sprayTex = useMemo(() => loadBasketballWrap(W.spray, 1, 1), []);

  useFrame(({ clock }) => {
    const pts = ptsRef.current;
    if (!pts) return;
    if (game.phase !== 'aiming') {
      pts.visible = false;
      if (ringRef.current) ringRef.current.visible = false;
      return;
    }
    pts.visible = true;
    const arc = simulateArc(game.ballPos, game.currentShotVelocity(), game.rim, ARC_POINTS);
    const pos = geo.attributes.position;
    for (let i = 0; i < ARC_POINTS; i++) {
      const p = arc[Math.min(i, arc.length - 1)];
      pos.setXYZ(i, p.x, Math.max(p.y, 0.03), p.z);
    }
    pos.needsUpdate = true;
    geo.setDrawRange(0, Math.min(arc.length, ARC_POINTS));
    // Landing ring where the arc ends; green when the arc finds
    // the rim, amber when it lands short/long — honest preview.
    if (ringRef.current && arc.length) {
      const end = arc[arc.length - 1];
      const rim = game.rim;
      const nearRim = Math.hypot(end.x - rim.x, end.z - rim.z) < 0.55 && end.y > 2.2;
      ringRef.current.visible = true;
      ringRef.current.position.set(end.x, Math.max(end.y, 0.05), end.z);
      const s = 1 + Math.sin(clock.getElapsedTime() * 6) * 0.15;
      ringRef.current.scale.set(s, s, s);
      ringRef.current.material.color.set(nearRim ? '#34d399' : '#fbbf24');
    }
  });

  return (
    <group>
      <points ref={ptsRef} geometry={geo}>
        <pointsMaterial
          map={sprayTex || undefined}
          color="#22d3ee"
          size={0.16}
          transparent
          opacity={0.95}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.24, 28]} />
        <meshBasicMaterial
          {...wrapProps(W.orbs, 1, 1)}
          color="#fbbf24"
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function CameraRig({ game, shooterRef }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const curLook = useMemo(() => new THREE.Vector3(0, 2, -8), []);

  useFrame((_, dt) => {
    const s = game.snapshot();
    const sh = shooterRef.current;
    const behind = s.end === 0 ? 1 : -1;
    // Behind the shooter, offset so the character and rim both read.
    target.set(sh.x * 0.72 + 1.1, 4.6, sh.z + behind * 8.6);
    look.set(sh.x * 0.3, 2.2, -behind * 9.5);
    // Flight: the camera eyes follow the ball, then settle back.
    if (s.phase === 'flying' || s.phase === 'resetting') {
      const b = game.ball.p;
      look.lerp(new THREE.Vector3(b.x, Math.max(b.y, 1.2), b.z), 0.55);
    }
    const k = 1 - Math.exp(-3.4 * Math.min(dt, 0.05));
    camera.position.lerp(target, k);
    curLook.lerp(look, k);
    camera.lookAt(curLook);
  });
  return null;
}

function SimLoop({ game }) {
  useFrame((_, dt) => {
    game.update(Math.min(dt, 0.1));
  });
  return null;
}

export function GameCanvas({ game, snap, children }) {
  const sceneGuard = useSceneContextGuard({ label: 'BASKETBALL' });
  const shooterRef = useRef(makeShooterState());
  const rippleRef = useRef(0);
  const snapRef = useRef(snap);
  snapRef.current = snap;
  return (
    <Canvas
      onCreated={sceneGuard.onCreated}
      dpr={Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 2)}
      camera={{ position: [1.1, 4.6, 2.3], fov: 55, near: 0.1, far: 220 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#04060c']} />
      <fog attach="fog" args={['#04060c', 40, 110]} />
      <ambientLight intensity={0.6} />
      <hemisphereLight args={['#7dd3fc', '#1a1207', 0.45]} />
      <directionalLight position={[12, 18, 8]} intensity={1.7} color="#e8f4ff" />
      <directionalLight position={[-10, 12, -10]} intensity={0.55} color="#00f2ff" />
      <pointLight position={[0, 9, 0]} intensity={60} color="#fbbf24" distance={40} />
      <SimLoop game={game} />
      <CameraRig game={game} shooterRef={shooterRef} />
      <CourtScene
        spots={game.spots}
        activeIndex={snap.spotIndex}
        showSpots={snap.phase === 'idle'}
        snapRef={snapRef}
        rippleRef={rippleRef}
      />
      <ShooterView game={game} shooterRef={shooterRef} rippleRef={rippleRef} />
      <BallView game={game} shooterRef={shooterRef} />
      <AimArc game={game} />
      {children}
    </Canvas>
  );
}
