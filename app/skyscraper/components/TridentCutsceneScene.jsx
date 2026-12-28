"use client";
// Trident cutscene (Merlin Dec 28 2026): tap the gold trident
// in /skyscraper -> the walker walks up to it, picks it up,
// raises it high, slams it down in a burst of sparks, and the
// slam carries them to Atlantis 2 (/atlantis-2). Auto-plays,
// no second tap; SKIP + RETURN plain circle orbs; FAILSAFE
// timer guarantees transport — never trapped. Same shape as
// the Saber Forge cutscene (DeathStarScene): pure timeline in
// lib/skyscraper/trident-cutscene, this scene renders it.
// Gold graphic wrap flows UPWARD on trident + pedestal.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useSceneContextGuard } from "@/components/SceneContextGuard";
import { Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import TridentModel, { useGoldWrapMaterial } from "./TridentModel";
import {
  TRIDENT_CUTSCENE_MS, TRIDENT_CUTSCENE_REDUCED_MS, TRIDENT_FAILSAFE_MS,
  tridentCutsceneAt, tridentFlowOffsetY,
} from "@/lib/skyscraper/trident-cutscene";

const SPARK_COUNT = 280;
function CutsceneRig({ startedAt, durationMs }) {
  const walkerRef = useRef(); const legLRef = useRef(); const legRRef = useRef();
  const armRef = useRef(); const bodyRef = useRef();
  const tridentRef = useRef(); const shockRef = useRef(); const slamLightRef = useRef();
  const pedestalMat = useGoldWrapMaterial([3, 2], 0.75);
  const sparkDirs = useMemo(() => Array.from({ length: SPARK_COUNT }, (_, i) => {
    const a = (i / SPARK_COUNT) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.6;
    const up = 0.35 + ((i * 37) % 100) / 100 * 1.5;
    const speed = 2.2 + ((i * 53) % 100) / 100 * 4.6;
    return [Math.cos(a) * speed, up * speed, Math.sin(a) * speed];
  }), []);
  const sparkGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARK_COUNT * 3), 3));
    return g;
  }, []);
  const sparkMat = useMemo(() => new THREE.PointsMaterial({
    color: "#ffd76a", size: 0.14, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }), []);
  useFrame(({ camera, clock }) => {
    const s = tridentCutsceneAt(performance.now() - startedAt.current, durationMs);
    const t = clock.elapsedTime;
    pedestalMat.userData.tex.offset.y = tridentFlowOffsetY(t);
    camera.position.set(
      Math.sin(s.cameraAngle) * s.cameraRadius,
      s.cameraY,
      Math.cos(s.cameraAngle) * s.cameraRadius,
    );
    camera.lookAt(0, 2.4, 0.6);
    if (walkerRef.current) walkerRef.current.position.set(s.walker[0], s.walker[1], s.walker[2]);
    const swing = s.walking ? Math.sin(t * 9) * 0.65 : 0;
    if (legLRef.current) legLRef.current.rotation.x = swing;
    if (legRRef.current) legRRef.current.rotation.x = -swing;
    if (bodyRef.current) bodyRef.current.rotation.x = -s.bend * 0.55;
    if (armRef.current) armRef.current.rotation.x = s.armRaise * 2.7 + s.bend * 0.6;
    if (tridentRef.current) {
      tridentRef.current.position.set(
        s.held * 0.55,
        1.05 + s.tridentLift,
        s.held * (s.walker[2] - 0.4),
      );
      tridentRef.current.rotation.z = s.tridentTilt;
    }
    // Slam sparks: burst from the pedestal top, arc and fall.
    const pos = sparkGeo.attributes.position;
    const travel = s.shock;
    for (let i = 0; i < SPARK_COUNT; i += 1) {
      const d = sparkDirs[i];
      pos.setXYZ(i,
        d[0] * travel,
        1.15 + d[1] * travel - travel * travel * 3.4,
        d[2] * travel + 0.4);
    }
    pos.needsUpdate = true;
    sparkMat.opacity = s.sparks;
    if (shockRef.current) {
      shockRef.current.visible = s.shock > 0.01;
      const r = 0.6 + s.shock * 9;
      shockRef.current.scale.set(r, r, 1);
      shockRef.current.material.opacity = (1 - s.shock) * 0.85;
    }
    if (slamLightRef.current) slamLightRef.current.intensity = s.sparks * 260;
  });
  return (
    <group>
      {/* Sea floor + gold pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[26, 48]} />
        <meshStandardMaterial color="#06283d" emissive="#0a4a66" emissiveIntensity={0.55} roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.35, 0]} material={pedestalMat} dispose={null}>
        <cylinderGeometry args={[1.7, 2.2, 0.7, 36]} />
      </mesh>
      <mesh position={[0, 0.85, 0]} material={pedestalMat} dispose={null}>
        <cylinderGeometry args={[1.0, 1.45, 0.45, 32]} />
      </mesh>
      {/* The walker */}
      <group ref={walkerRef} position={[0, 0, 7]}>
        <group ref={legLRef} position={[-0.17, 0.92, 0]}>
          <mesh position={[0, -0.44, 0]}><capsuleGeometry args={[0.13, 0.62, 4, 10]} />
            <meshStandardMaterial color="#10161f" emissive="#00f0ff" emissiveIntensity={0.18} roughness={0.6} /></mesh>
        </group>
        <group ref={legRRef} position={[0.17, 0.92, 0]}>
          <mesh position={[0, -0.44, 0]}><capsuleGeometry args={[0.13, 0.62, 4, 10]} />
            <meshStandardMaterial color="#10161f" emissive="#00f0ff" emissiveIntensity={0.18} roughness={0.6} /></mesh>
        </group>
        <group ref={bodyRef} position={[0, 0.92, 0]}>
          <mesh position={[0, 0.52, 0]}><capsuleGeometry args={[0.34, 0.72, 6, 14]} />
            <meshStandardMaterial color="#16222e" emissive="#00f0ff" emissiveIntensity={0.28} roughness={0.55} /></mesh>
          <mesh position={[0, 1.32, 0]}><sphereGeometry args={[0.27, 20, 20]} />
            <meshStandardMaterial color="#1a2a38" emissive="#7df9ff" emissiveIntensity={0.35} roughness={0.5} /></mesh>
          <group ref={armRef} position={[0.44, 0.88, 0]}>
            <mesh position={[0, -0.38, 0]}><capsuleGeometry args={[0.11, 0.56, 4, 10]} />
              <meshStandardMaterial color="#16222e" emissive="#ffd76a" emissiveIntensity={0.3} roughness={0.55} /></mesh>
          </group>
          <mesh position={[-0.44, 0.5, 0]} rotation={[0, 0, 0.18]}><capsuleGeometry args={[0.11, 0.56, 4, 10]} />
            <meshStandardMaterial color="#16222e" emissive="#00f0ff" emissiveIntensity={0.2} roughness={0.55} /></mesh>
        </group>
      </group>
      {/* The trident */}
      <group ref={tridentRef} position={[0, 1.05, 0]} scale={0.72}>
        <TridentModel glow={0.8} />
      </group>
      <points geometry={sparkGeo} material={sparkMat} frustumCulled={false} />
      <mesh ref={shockRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0.4]} visible={false}>
        <ringGeometry args={[0.86, 1, 64]} />
        <meshBasicMaterial color="#ffcf5e" transparent opacity={0} side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
      <pointLight ref={slamLightRef} position={[0, 2.2, 0.6]} color="#ffd76a" intensity={0} distance={30} />
      <Sparkles count={240} scale={[30, 16, 30]} size={2.2} speed={0.35} opacity={0.75} color="#bfefff" position={[0, 5, 0]} />
      <Sparkles count={70} scale={[8, 10, 8]} size={5} speed={1.4} color="#ffd76a" position={[0, 4, 0]} />
    </group>
  );
}

const orbStyle = {
  width: 72, height: 72, borderRadius: "50%", border: "2px solid rgba(255,210,122,0.9)",
  background: "rgba(8,10,20,0.72)", color: "#ffd27a", fontWeight: 800, fontSize: 12,
  letterSpacing: 1, cursor: "pointer", backdropFilter: "blur(4px)",
};

export default function TridentCutsceneScene({ onComplete, onCancel }) {
  const sceneGuard = useSceneContextGuard({ label: "TRIDENT" });
  const startedAt = useRef(performance.now());
  const finished = useRef(false);
  const [durationMs] = useState(() => (
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? TRIDENT_CUTSCENE_REDUCED_MS : TRIDENT_CUTSCENE_MS
  ));
  const [state, setState] = useState(() => tridentCutsceneAt(0, durationMs));
  const finish = () => { if (!finished.current) { finished.current = true; onComplete?.(); } };
  useEffect(() => {
    startedAt.current = performance.now();
    let raf;
    const tick = () => {
      const s = tridentCutsceneAt(performance.now() - startedAt.current, durationMs);
      setState(s);
      if (s.done) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // FAILSAFE: whatever the renderer does, transport fires.
    const failsafe = setTimeout(finish, TRIDENT_FAILSAFE_MS);
    return () => { cancelAnimationFrame(raf); clearTimeout(failsafe); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Trident cutscene to Atlantis 2"
      style={{ position: "relative", width: "100%", height: "100%", background: "#04121f", overflow: "hidden" }}>
      <Canvas dpr={[1, 1.5]} camera={{ position: [6, 3.4, 11], fov: 55, near: 0.1, far: 220 }}
        gl={{ antialias: true, alpha: false }} onCreated={sceneGuard.onCreated}>
        <color attach="background" args={["#04121f"]} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[10, 14, 8]} intensity={2.4} color="#fff3d6" />
        <pointLight position={[-12, 6, 6]} intensity={180} color="#1a88ff" distance={55} />
        <pointLight position={[12, 4, -4]} intensity={150} color="#ffcf5e" distance={55} />
        <CutsceneRig startedAt={startedAt} durationMs={durationMs} />
        <EffectComposer disableNormalPass>
          <Bloom luminanceThreshold={0.25} mipmapBlur intensity={1.25} />
        </EffectComposer>
      </Canvas>
      <div aria-live="polite" style={{
        position: "absolute", left: 0, right: 0, top: "9%", textAlign: "center", pointerEvents: "none",
        color: "#ffd76a", fontWeight: 900, letterSpacing: 6, fontSize: "clamp(18px,5vw,34px)",
        textShadow: "0 0 18px rgba(255,190,60,0.95), 0 2px 8px #000",
      }}>{state.caption}</div>
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none", background: "#fff3d6",
        opacity: state.flash * 0.85,
      }} />
      <button type="button" aria-label="Return to city" onClick={() => { finished.current = true; onCancel?.(); }}
        style={{ ...orbStyle, position: "absolute", left: 18, bottom: 24 }}>RETURN</button>
      <button type="button" aria-label="Skip cutscene to Atlantis 2" onClick={finish}
        style={{ ...orbStyle, position: "absolute", right: 18, bottom: 24 }}>SKIP</button>
    </div>
  );
}
