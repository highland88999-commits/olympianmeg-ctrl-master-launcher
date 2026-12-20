'use client';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  DuatDirector,
  useDuatArena,
} from './DuatArena';
// Sibling arena workers (separate briefs — imported, not defined here).
import DuatEnv from './DuatEnv';
import DuatEnemies from './DuatEnemies';
import DuatCombat from './DuatCombat';
import StreamingGround from '@/components/infinite/StreamingGround';

// DUAT — the Egyptian desert of the dead. Pyramid, obelisks, unblinking sun.
// Arena wiring: accepts the shared walker state (inputRef) and walkMode like
// FloorSylva. The 3D scene is unchanged from the original; the arena systems
// (state machine, env, enemies, combat) mount here. NOTE: this component
// renders INSIDE the R3F <Canvas>, so it must return ONLY three.js elements —
// the DOM overlays (DuatHUD, DuatToasts, DuatFireControls) are mounted at
// page level in app/babel/page.jsx, where the single DuatArenaProvider also
// lives (context flows into the Canvas).

// Glowing arch portal set into the pyramid's spawn-facing (south) face.
// South face plane sits near z=-15.3; arch stands just proud of it at
// z=-14.6 facing spawn (+z). Near-flag drives the ENTER DISTRICT orb.
function PyramidPortal({ gameRef, inputRef }) {
  const swirl = useRef(); const glow = useRef();
  const labelTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const x = c.getContext('2d'); x.fillStyle = 'rgba(4,20,18,0.85)'; x.fillRect(0,0,512,96);
    x.font = '900 44px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#a8ffe9';
    x.shadowColor = '#2ee6c8'; x.shadowBlur = 16; x.fillText('THE DISTRICT', 256, 62);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (swirl.current) { swirl.current.rotation.z = t * 0.7; swirl.current.material.opacity = 0.55 + Math.sin(t*2.2)*0.15; }
    if (glow.current) glow.current.material.opacity = 0.35 + Math.sin(t*2.2)*0.12;
    const g = gameRef && gameRef.current; const inp = inputRef && inputRef.current;
    if (g && inp && inp.pos) g.nearPortal = Math.hypot(inp.pos.x - 0, inp.pos.z + 12) < 7;
  });
  return (
    <group position={[0, 0, -14.6]}>
      <mesh position={[0, 4.2, 0]}><torusGeometry args={[3.4, 0.32, 10, 40, Math.PI]} />
        <meshStandardMaterial color="#0e7a68" emissive="#2ee6c8" emissiveIntensity={1.6} /></mesh>
      {[-3.4, 3.4].map((x) => (<mesh key={x} position={[x, 2.1, 0]}>
        <cylinderGeometry args={[0.32, 0.42, 4.2, 10]} />
        <meshStandardMaterial color="#0e7a68" emissive="#2ee6c8" emissiveIntensity={1.2} /></mesh>))}
      <mesh ref={glow} position={[0, 3.4, -0.15]}><circleGeometry args={[3.25, 36]} />
        <meshBasicMaterial color="#2ee6c8" transparent opacity={0.4} depthWrite={false} /></mesh>
      <mesh ref={swirl} position={[0, 3.4, 0.02]}><torusGeometry args={[2.1, 0.55, 10, 36, 4.6]} />
        <meshBasicMaterial color="#d8fff4" transparent opacity={0.6} depthWrite={false} /></mesh>
      {labelTex && (<mesh position={[0, 8.6, 0.2]}><planeGeometry args={[7.5, 1.4]} />
        <meshBasicMaterial map={labelTex} transparent depthWrite={false} /></mesh>)}
      <pointLight position={[0, 4, 2.5]} intensity={30} distance={22} color="#2ee6c8" />
    </group>
  );
}

function DuatArenaStage({ inputRef, walkMode }) {
  const gameRef = useDuatArena();
  const sand = useTexture('/textures/babel/FloorDuat/sandstone.jpg');
  const sun = useRef();
  const heat = useRef();
  const sunGroup = useRef();

  const sandTex = useMemo(() => {
    const t = sand.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(90, 90);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [sand]);

  // Endless desert floor (Wave 4): the home plane wears sandTex at
  // repeat 30 over 400 m (one tile per 400/30 m); the chunks wear
  // the same texture at repeat 1 with UVs in tile units, so the sand
  // continues seamlessly past the plane. Pyramid, obelisks and the
  // arena stay home-region features.
  const chunkGroundMat = useMemo(() => {
    const t = sand.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
  }, [sand]);

  const wallTex = useMemo(() => {
    const t = sand.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [sand]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (sun.current) sun.current.material.emissiveIntensity = 2.4 + Math.sin(t * 1.3) * 0.35;
    if (heat.current) heat.current.rotation.y = t * 0.05;
    // The unblinking sun + its heat ring ride the camera, keeping
    // their place in the northern sky wherever the desert runs to.
    if (sunGroup.current) {
      const cam = state.camera.position;
      sunGroup.current.position.set(cam.x, 0, cam.z);
    }
  });

  return (
    <>
      <group>
        <fog attach="fog" args={['#d8a95c', 60, 260]} />
        <color attach="background" args={['#e8b96a']} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial map={sandTex} roughness={1} />
        </mesh>
        {/* endless desert past the plane (fog far is 260 m) */}
        <StreamingGround material={chunkGroundMat} tileM={400 / 90} y={-0.02} radius={2} />

        {/* the great pyramid */}
        <mesh position={[0, 24, -45]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[42, 48, 4]} />
          <meshStandardMaterial map={wallTex} roughness={0.95} />
        </mesh>
        {/* stepped base + edge trim: tower/pyramid depth at spawn */}
        {[34,30.5].map((r,i)=>(<mesh key={r} position={[0,0.35+i*0.7,-45]} rotation={[0,Math.PI/4,0]}>
          <cylinderGeometry args={[r,r+1.5,0.7,4]} /><meshStandardMaterial map={wallTex} roughness={0.95} /></mesh>))}
        {/* PORTAL on pyramid face at spawn (Merlin Dec 20): glowing arch,
            exact destination The District; ENTER orb appears when near. */}
        <PyramidPortal gameRef={gameRef} inputRef={inputRef} />
        {/* capstone glint */}
        <mesh position={[0, 49.5, -45]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3, 3.5, 4]} />
          <meshStandardMaterial color="#ffd97a" emissive="#ffbe3c" emissiveIntensity={1.4} metalness={0.8} roughness={0.2} />
        </mesh>

        {/* obelisks */}
        {[-16, 16].map((x) => (
          <group key={x} position={[x, 0, 8]}>
            <mesh position={[0, 3, 0]}>
              <boxGeometry args={[5, 6, 5]} />
              <meshStandardMaterial map={wallTex} roughness={0.9} />
            </mesh>
            <mesh position={[0, 16, 0]} castShadow>
              <cylinderGeometry args={[1.1, 2.2, 20, 4]} />
              <meshStandardMaterial map={wallTex} roughness={0.9} />
            </mesh>
            <mesh position={[0, 27.5, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[1.55, 3, 4]} />
              <meshStandardMaterial color="#e8c46a" metalness={0.6} roughness={0.35} />
            </mesh>
          </group>
        ))}

        {/* the unblinking sun */}
        <group ref={sunGroup} position={[0, 0, 0]}>
          <mesh ref={sun} position={[0, 70, -160]}>
            <sphereGeometry args={[16, 32, 32]} />
            <meshStandardMaterial color="#fff3c9" emissive="#ffdf8a" emissiveIntensity={2.4} />
          </mesh>
          <group ref={heat} position={[0, 70, -160]}>
            <mesh>
              <torusGeometry args={[24, 0.8, 8, 64]} />
              <meshBasicMaterial color="#ffdf8a" transparent opacity={0.35} />
            </mesh>
          </group>
        </group>

        {/* restrained desert light: bright but never washing out the reliefs */}
        <ambientLight intensity={0.55} color="#ffe6b8" />
        <directionalLight position={[20, 60, -80]} intensity={1.25} color="#ffdf9e" />

        {/* arena systems — walk mode only needs inputRef; in orbit mode they
            mount parked (no match can trigger: the director gates on walkMode) */}
        {inputRef && (
          <>
            <DuatDirector gameRef={gameRef} inputRef={inputRef} walkMode={walkMode} />
            {/* DuatEnv reads the walker from gameRef.current.inputRef */}
            <DuatEnv gameRef={gameRef} walkMode={walkMode} />
            <DuatEnemies gameRef={gameRef} inputRef={inputRef} walkMode={walkMode} />
            <DuatCombat gameRef={gameRef} inputRef={inputRef} walkMode={walkMode} />
          </>
        )}
      </group>
    </>
  );
}

export default function FloorDuat({ inputRef, walkMode }) {
  // The DuatArenaProvider lives at page level (app/babel/page.jsx) so the
  // DOM overlays share the same gameRef as this in-Canvas stage.
  return <DuatArenaStage inputRef={inputRef} walkMode={walkMode} />;
}
