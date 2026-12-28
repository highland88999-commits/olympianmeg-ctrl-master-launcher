"use client";
// Enhanced Saber Forge cutscene (Merlin Dec 27 2026 21:37 CST, video
// watched whole): clicking the crossed sabers used to land in a mostly
// black Death Star scene — dark sphere, then black uplink bars to the
// old lightsaber-company site. Now a longer, lit, auto-playing 12s
// cutscene (approach -> dish charge -> red/blue clash -> forge ignition
// -> arrival) that ends at our native /saber-forge. No company, no
// second tap needed, SKIP/RETURN plain circle orbs. The old
// Environment preset (network HDR fetch) is gone — a likely cause of
// the black wait — replaced by the house galaxy graphic as backdrop.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useSceneContextGuard } from "@/components/SceneContextGuard";
import { Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import {
  SABER_CUTSCENE_MS, SABER_CUTSCENE_REDUCED_MS, cutsceneAt,
} from "@/lib/skyscraper/saber-forge-cutscene";

const DISH_DIR = new THREE.Vector3(0.5, 0.38, 0.78).normalize();
const trenchLights = Array.from({ length: 64 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2;
  return [Math.cos(a) * 4.02, 0, Math.sin(a) * 4.02];
});
const panelRings = [-2.6, -1.3, 1.3, 2.6];

function Backdrop() {
  const tex = useLoader(THREE.TextureLoader, "/art/star-wars/galaxy.jpg");
  return (
    <mesh scale={90}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} />
    </mesh>
  );
}

function Saber({ color, tilt, glowRef }) {
  return (
    <group rotation={[0, 0, tilt]}>
      <mesh position={[0, -2.5, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.9, 12]} />
        <meshStandardMaterial color="#222" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 5.2, 12]} />
        <meshBasicMaterial color="#ffffff" fog={false} />
      </mesh>
      <mesh ref={glowRef} position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 5.2, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
    </group>
  );
}

function CutsceneRig({ startedAt, durationMs }) {
  const dsRef = useRef(); const dishCoreRef = useRef(); const beamRef = useRef();
  const sabersRef = useRef(); const redGlowRef = useRef(); const blueGlowRef = useRef();
  const shockRef = useRef(); const clashLightRef = useRef();
  useFrame(({ camera, clock }) => {
    const s = cutsceneAt(performance.now() - startedAt.current, durationMs);
    const t = clock.elapsedTime;
    camera.position.set(
      Math.sin(s.cameraAngle) * s.cameraRadius,
      s.cameraY + Math.sin(t * 0.4) * 0.15,
      Math.cos(s.cameraAngle) * s.cameraRadius,
    );
    camera.lookAt(0, 0.4, 0);
    if (dsRef.current) {
      dsRef.current.rotation.y = t * 0.05;
      const shrink = 1 - s.implode * 0.92;
      dsRef.current.scale.setScalar(Math.max(0.02, shrink));
    }
    if (dishCoreRef.current) {
      const pulse = 0.25 + s.dishCharge * (0.9 + Math.sin(t * 14) * 0.25);
      dishCoreRef.current.scale.setScalar(Math.max(0.05, pulse));
      dishCoreRef.current.material.opacity = 0.25 + s.dishCharge * 0.75;
    }
    if (beamRef.current) {
      beamRef.current.visible = s.beam > 0.01;
      beamRef.current.scale.set(0.4 + s.beam, Math.max(0.01, s.beam), 0.4 + s.beam);
      beamRef.current.material.opacity = s.beam * 0.9;
    }
    if (sabersRef.current) {
      // Crossed sabers sweep in front of the station for the clash, then
      // part and fade as the forge ignites.
      sabersRef.current.visible = s.sabersIn > 0.01 && s.flash < 0.9;
      sabersRef.current.position.set(0, -0.4 + (1 - s.sabersIn) * -3, 6.2);
      sabersRef.current.rotation.z = Math.sin(t * 2.2) * 0.04 * (1 + s.clash);
      const sc = 0.7 + s.sabersIn * 0.5;
      sabersRef.current.scale.setScalar(sc);
    }
    const glow = 0.4 + s.clash * 0.55 + Math.sin(t * 9) * 0.06;
    if (redGlowRef.current) redGlowRef.current.material.opacity = glow;
    if (blueGlowRef.current) blueGlowRef.current.material.opacity = glow;
    if (clashLightRef.current) clashLightRef.current.intensity = s.clash * 60;
    if (shockRef.current) {
      shockRef.current.visible = s.implode > 0.01;
      shockRef.current.scale.setScalar(1 + s.implode * 26);
      shockRef.current.material.opacity = (1 - s.implode) * 0.85;
    }
  });
  const dishPos = useMemo(() => DISH_DIR.clone().multiplyScalar(3.9), []);
  const dishQuat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0), DISH_DIR), []);
  return (
    <group>
      <group ref={dsRef}>
        <mesh>
          <sphereGeometry args={[4, 64, 64]} />
          <meshStandardMaterial color="#8a93a3" metalness={0.65} roughness={0.45} emissive="#1a2233" emissiveIntensity={0.55} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.02, 0.14, 16, 128]} />
          <meshStandardMaterial color="#232936" metalness={0.7} roughness={0.5} />
        </mesh>
        {trenchLights.map((pos, i) => (
          <mesh key={i} position={pos}>
            <boxGeometry args={[0.09, 0.09, 0.09]} />
            <meshBasicMaterial color={i % 8 === 0 ? "#ffd27a" : "#9fd8ff"} fog={false} />
          </mesh>
        ))}
        {panelRings.map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[Math.sqrt(Math.max(0.1, 16 - y * y)) + 0.01, 0.025, 8, 96]} />
            <meshStandardMaterial color="#39424f" metalness={0.7} roughness={0.5} />
          </mesh>
        ))}
        <group position={dishPos} quaternion={dishQuat}>
          <mesh>
            <cylinderGeometry args={[1.25, 0.9, 0.45, 40]} />
            <meshStandardMaterial color="#2b3342" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh ref={dishCoreRef} position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.55, 24, 24]} />
            <meshBasicMaterial color="#39ff6a" transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
          </mesh>
          <mesh ref={beamRef} position={[0, 7, 0]} visible={false}>
            <cylinderGeometry args={[0.32, 0.9, 14, 20]} />
            <meshBasicMaterial color="#39ff6a" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
          </mesh>
        </group>
      </group>
      <group ref={sabersRef} visible={false}>
        <group position={[-0.7, 0, 0]}><Saber color="#ff1a1a" tilt={0.72} glowRef={redGlowRef} /></group>
        <group position={[0.7, 0, 0]}><Saber color="#1a88ff" tilt={-0.72} glowRef={blueGlowRef} /></group>
        <pointLight ref={clashLightRef} position={[0, 1.2, 1]} color="#cfe8ff" intensity={0} distance={18} />
        <Sparkles count={160} scale={[4, 4, 2]} size={7} color="#ffe9b0" speed={3} position={[0, 1.1, 0]} />
      </group>
      <mesh ref={shockRef} visible={false}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshBasicMaterial color="#ffb84d" transparent opacity={0} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
      <Sparkles count={900} scale={70} size={1.6} speed={0.15} opacity={0.8} color="#ffffff" />
    </group>
  );
}

const orbStyle = {
  width: 72, height: 72, borderRadius: "50%", border: "2px solid rgba(255,210,122,0.9)",
  background: "rgba(8,10,20,0.72)", color: "#ffd27a", fontWeight: 800, fontSize: 12,
  letterSpacing: 1, cursor: "pointer", backdropFilter: "blur(4px)",
};

export default function DeathStarScene({ onComplete, onCancel }) {
  const sceneGuard = useSceneContextGuard({ label: "SABER FORGE" });
  const startedAt = useRef(performance.now());
  const finished = useRef(false);
  const [durationMs] = useState(() => (
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? SABER_CUTSCENE_REDUCED_MS : SABER_CUTSCENE_MS
  ));
  const [state, setState] = useState(() => cutsceneAt(0, durationMs));
  const finish = () => { if (!finished.current) { finished.current = true; onComplete?.(); } };
  useEffect(() => {
    startedAt.current = performance.now();
    let raf;
    const tick = () => {
      const s = cutsceneAt(performance.now() - startedAt.current, durationMs);
      setState(s);
      if (s.done) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Saber Forge cutscene"
      style={{ position: "relative", width: "100%", height: "100%", background: "#05070f", overflow: "hidden" }}>
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 6, 26], fov: 55, near: 0.1, far: 220 }}
        gl={{ antialias: true, alpha: false }} onCreated={sceneGuard.onCreated}>
        <color attach="background" args={["#05070f"]} />
        <ambientLight intensity={0.85} />
        <directionalLight position={[12, 9, 8]} intensity={2.6} color="#ffffff" />
        <pointLight position={[-14, -4, 6]} intensity={220} color="#1a88ff" distance={60} />
        <pointLight position={[14, -6, 6]} intensity={220} color="#ff1a1a" distance={60} />
        <React.Suspense fallback={null}><Backdrop /></React.Suspense>
        <CutsceneRig startedAt={startedAt} durationMs={durationMs} />
        <EffectComposer disableNormalPass>
          <Bloom luminanceThreshold={0.25} mipmapBlur intensity={1.35} />
        </EffectComposer>
      </Canvas>
      <div aria-live="polite" style={{
        position: "absolute", left: 0, right: 0, top: "9%", textAlign: "center", pointerEvents: "none",
        color: "#ffd27a", fontWeight: 900, letterSpacing: 6, fontSize: "clamp(18px,5vw,34px)",
        textShadow: "0 0 18px rgba(255,170,40,0.9), 0 2px 8px #000",
      }}>{state.caption}</div>
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none", background: "#fff3d6",
        opacity: state.flash * 0.92,
      }} />
      <button type="button" aria-label="Return to city" onClick={() => { finished.current = true; onCancel?.(); }}
        style={{ ...orbStyle, position: "absolute", left: 18, bottom: 24 }}>RETURN</button>
      <button type="button" aria-label="Skip cutscene to Saber Forge" onClick={finish}
        style={{ ...orbStyle, position: "absolute", right: 18, bottom: 24 }}>SKIP</button>
    </div>
  );
}
