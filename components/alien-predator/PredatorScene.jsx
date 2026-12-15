'use client';

// components/alien-predator/PredatorScene.jsx — the Predator world:
// jungle river valley or heatwave city, hunter ship + trophy wall,
// canopy/rooftop perches, bronze portal. Thermal vision tints prey
// heat-bright and mud prey stays cold; cloak shimmer is material
// opacity with water flicker. Endless ground beyond, no clamps.

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CombatEffects, CreatureModel, PortalFrame, SignBoard, SurfBox,
  SurfCylinder, SurfPlane, TriDots, usePlayerCamera,
} from './shared-scene';
import { PREDATOR_PORTAL, PREDATOR_SOLIDS, tickPredator } from '@/lib/alien-predator/predator-logic';

function seeded(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export default function PredatorScene({ gameRef, inputRef }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 500);
    return () => clearInterval(id);
  }, []);
  usePlayerCamera(gameRef, inputRef);
  useFrame((_, dt) => {
    const game = gameRef.current;
    if (!game) return;
    tickPredator(game, Math.min(dt, 0.05), inputRef.current);
    // Thermal tint rides on prey entities for CreatureModel.
    for (const prey of game.prey) {
      prey.thermalTint = game.thermal && prey.health > 0 && !prey.mud
        ? (prey.armed ? '#ff5a2a' : '#ffb02a')
        : null;
    }
    // No heat signature: the alien stays cold in thermal, a faint
    // green EM smudge only when it is already close.
    if (game.incursion) {
      const dAlien = Math.hypot(
        game.incursion.x - game.player.x, game.incursion.z - game.player.z,
      );
      game.incursion.thermalTint = game.thermal && game.incursion.health > 0 && dAlien < 8
        ? '#2a7a4a' : null;
    }
  });
  const game = gameRef.current;
  // Sky with depth (Merlin, Dec 15): gradient dome + sun glow,
  // never a flat dark void. Jungle dawn / heatwave dusk.
  const skyTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (game && game.ground === 'jungle') {
      grad.addColorStop(0, '#7fb08a');
      grad.addColorStop(0.45, '#c8d8a8');
      grad.addColorStop(0.72, '#f2d9a0');
      grad.addColorStop(1, '#8a9a6a');
    } else {
      grad.addColorStop(0, '#4a5a7d');
      grad.addColorStop(0.42, '#9a7a5c');
      grad.addColorStop(0.7, '#e8a35c');
      grad.addColorStop(1, '#6a4a34');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [game && game.ground]);
  const trees = useMemo(() => Array.from({ length: 90 }, (_, i) => ({
    x: (seeded(i, 1) - 0.5) * 260,
    z: (seeded(i, 2) - 0.5) * 260 - 10,
    h: 9 + seeded(i, 3) * 9,
    r: 2.6 + seeded(i, 4) * 2.6,
  })).filter((t) => Math.hypot(t.x, t.z - 36) > 12 && Math.abs(t.x) > 7), []);
  const towers = useMemo(() => Array.from({ length: 46 }, (_, i) => ({
    x: (seeded(i, 5) - 0.5) * 300,
    z: (seeded(i, 6) - 0.5) * 300 - 20,
    h: 18 + seeded(i, 7) * 42,
    w: 10 + seeded(i, 8) * 12,
  })).filter((t) => Math.hypot(t.x, t.z - 36) > 20 && Math.abs(t.x) > 14), []);
  if (!game) return null;
  const jungle = game.ground === 'jungle';

  return (
    <>
      <color attach="background" args={[jungle ? '#a8c898' : '#c8986a']} />
      <fog attach="fog" args={[jungle ? '#b8cc9a' : '#d8a878', 70, 320]} />
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[700, 24, 16]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      <mesh position={[180, 150, -420]}>
        <sphereGeometry args={[42, 20, 14]} />
        <meshBasicMaterial color="#ffe9b8" fog={false} transparent opacity={0.95} />
      </mesh>
      <mesh position={[180, 150, -425]}>
        <sphereGeometry args={[78, 20, 14]} />
        <meshBasicMaterial color="#ffb86a" fog={false} transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <ambientLight intensity={0.72} color={jungle ? '#b8d0a8' : '#e8c9a8'} />
      <hemisphereLight args={[jungle ? '#cfe8b8' : '#ffe0b8', '#1c2418', 0.9]} />
      <directionalLight position={[50, 70, 20]} intensity={1.15} color="#ffe9c4" />
      <pointLight position={[0, 5, 36]} intensity={24} distance={30} color="#e8a35c" />
      <pointLight position={[0, 4, -54]} intensity={16} distance={26} color="#c98a3a" />

      <SurfPlane
        surfaceId={jungle ? 'ap-predator-jungle-floor' : 'ap-predator-city-street'}
        position={[0, -0.04, 0]}
        size={[1600, 1600]}
        rotation={[-Math.PI / 2, 0, 0]}
        repeat={[260, 260]}
      />
      {jungle ? (
        <>
          {/* River — cloak flickers in water. */}
          <SurfPlane surfaceId="ap-predator-riverbank-mud" position={[0, 0.01, -22]} size={[11, 150]} rotation={[-Math.PI / 2, 0, 0]} repeat={[2, 24]} />
          <mesh position={[0, 0.02, -22]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[7, 150]} />
            <meshStandardMaterial color="#1d3a44" roughness={0.25} metalness={0.35} transparent opacity={0.88} />
          </mesh>
          {trees.map((t, i) => (
            <group key={i} position={[t.x, 0, t.z]}>
              <SurfCylinder surfaceId="ap-predator-trunks-vines" position={[0, t.h / 2, 0]} args={[0.45, 0.8, t.h, 8]} />
              <mesh position={[0, t.h + t.r * 0.5, 0]}>
                <sphereGeometry args={[t.r, 12, 10]} />
                <meshStandardMaterial color="#1e3a22" roughness={0.95} />
              </mesh>
            </group>
          ))}
          {/* Canopy perches. */}
          {[[-14, 6], [15, -4], [-11, -24], [12, -38]].map(([x, z], i) => (
            <SurfBox key={i} surfaceId="ap-predator-jungle-canopy" position={[x, 5.4, z]} size={[6, 0.5, 2.2]} />
          ))}
        </>
      ) : (
        <>
          {towers.map((t, i) => (
            <group key={i} position={[t.x, 0, t.z]}>
              <SurfBox
                surfaceId={i % 3 ? 'ap-predator-warehouse' : 'ap-predator-city-rooftop'}
                position={[0, t.h / 2, 0]}
                size={[t.w, t.h, t.w]}
              />
              <SurfBox
                surfaceId="ap-predator-city-rooftop"
                position={[0, t.h + 0.35, 0]}
                size={[t.w + 0.7, 0.7, t.w + 0.7]}
              />
              {[0.32, 0.55, 0.78].map((f) => (
                <mesh key={f} position={[0, t.h * f, t.w / 2 + 0.06]}>
                  <planeGeometry args={[t.w * 0.78, 0.55]} />
                  <meshBasicMaterial color="#ffd97a" transparent opacity={0.75} toneMapped={false} />
                </mesh>
              ))}
              <mesh position={[0, t.h + 1.6, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 2.6, 6]} />
                <meshStandardMaterial color="#3a4248" roughness={0.4} metalness={0.8} />
              </mesh>
              <mesh position={[0, t.h + 3.0, 0]}>
                <sphereGeometry args={[0.22, 10, 8]} />
                <meshBasicMaterial color="#ff5a3c" toneMapped={false} />
              </mesh>
            </group>
          ))}
          {/* Steam vents — thermal false heat. */}
          {[[-9, -12], [11, -28], [-14, 2]].map(([x, z], i) => (
            <mesh key={i} position={[x, 2.4, z]}>
              <cylinderGeometry args={[1.6, 2.4, 4.8, 12, 1, true]} />
              <meshBasicMaterial color="#d8e2e6" transparent opacity={0.16} depthWrite={false} />
            </mesh>
          ))}
        </>
      )}

      {PREDATOR_SOLIDS.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]}>
          <SurfBox
            surfaceId={jungle ? 'ap-predator-waterfall-rocks' : 'ap-predator-city-alley'}
            position={[0, 1.6, 0]}
            size={[s.w, 3.2, s.d]}
          />
          <SurfBox
            surfaceId={jungle ? 'ap-predator-jungle-canopy' : 'ap-predator-city-rooftop'}
            position={[0, 3.35, 0]}
            size={[s.w + 0.5, 0.3, s.d + 0.5]}
          />
          <mesh position={[0, 3.55, 0]}>
            <boxGeometry args={[s.w + 0.55, 0.09, s.d + 0.55]} />
            <meshBasicMaterial color={jungle ? '#9fe870' : '#ffb86a'} transparent opacity={0.55} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Hunter ship + trophy wall base. */}
      <group position={[0, 0, 44]}>
        <SurfCylinder surfaceId="ap-predator-ship-interior" position={[0, 5, 4]} args={[4.5, 6.5, 10, 14]} />
        <SurfBox surfaceId="ap-predator-trophy-wall" position={[0, 2.6, -3.4]} size={[11, 5.2, 0.8]} />
        {[-3.6, -1.2, 1.2, 3.6].map((x) => (
          <mesh key={x} position={[x, 3.4, -3.9]}>
            <sphereGeometry args={[0.62, 14, 12]} />
            <meshStandardMaterial color="#c8bfa8" roughness={0.7} />
          </mesh>
        ))}
        <SurfBox surfaceId="ap-predator-camp-gear" position={[-7.5, 1.1, -2]} size={[3.4, 2.2, 2.6]} />
        <SurfBox surfaceId="ap-predator-weapon-rack" position={[7.5, 1.4, -2]} size={[3.4, 2.8, 1.2]} />
        {/* Wrist-computer shrine + mask variants by the trophy wall. */}
        <SurfBox surfaceId="ap-predator-wrist-computer" position={[-4.6, 1.5, -3.2]} size={[1.6, 1.1, 0.5]} emissive="#e05252" emissiveIntensity={0.4} />
        <SurfBox surfaceId="ap-predator-mask-reference" position={[4.6, 2.8, -3.2]} size={[2.6, 2.2, 0.4]} />
        <SignBoard text="HUNTER SHIP" position={[0, 6.4, -3.8]} rotation={[0, Math.PI, 0]} width={7} accent="#c98a3a" />
      </group>
      <SignBoard
        text={jungle ? 'RIVER VALLEY' : 'HEATWAVE CITY'}
        position={[0, 4.6, 18]}
        rotation={[0, Math.PI, 0]}
        width={7}
        accent="#c98a3a"
      />

      {/* Traps + three-dot warning marker. */}
      {game.traps.filter((t) => !t.sprung).map((t, i) => (
        <mesh key={i} position={[t.x, 0.16, t.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.1, 1.7, 20]} />
          <meshBasicMaterial color="#8a6a3a" transparent opacity={0.55} />
        </mesh>
      ))}
      {game.warning ? (() => {
        const target = [...game.prey, ...(game.incursion ? [game.incursion] : [])]
          .find((x) => x.id === game.warning.targetId);
        if (!target) return null;
        return (
          <TriDots
            target={target}
            progress={1 - game.warning.t / (game.warning.total || 1.25)}
          />
        );
      })() : null}
      {/* Prey patrol camp dressing + mud trail clues (jungle). */}
      {jungle ? (
        <>
          <SurfBox surfaceId="ap-predator-prey-patrol" position={[-9, 1.4, -14]} size={[5, 2.8, 0.6]} />
          <SurfBox surfaceId="ap-predator-prey-patrol" position={[11, 1.4, -30]} size={[5, 2.8, 0.6]} rotation={[0, 0.5, 0]} />
          <SurfPlane surfaceId="ap-predator-mud-trail-decals" position={[3.4, 0.04, -18]} size={[3.2, 26]} rotation={[-Math.PI / 2, 0, 0]} repeat={[1, 6]} />
          <SurfPlane surfaceId="ap-predator-mud-trail-decals" position={[-3.6, 0.04, 2]} size={[3, 20]} rotation={[-Math.PI / 2, 0, 0.3]} repeat={[1, 5]} />
        </>
      ) : null}

      {/* Prey + incursion. Hunter body shown only as cloak shimmer
          marker at feet (first-person). */}
      {game.prey.map((prey) => (
        <group key={prey.id}>
          {prey.health > 0 ? (
            <mesh position={[prey.x, 0.06, prey.z]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.55, 0.78, 24]} />
              <meshBasicMaterial color={prey.armed ? '#ffb86a' : '#b8e986'} transparent opacity={0.5} depthWrite={false} toneMapped={false} />
            </mesh>
          ) : null}
          <CreatureModel
            entity={prey}
            species={prey.armed ? 'marine' : 'human'}
            height={1.78}
          />
        </group>
      ))}
      {game.incursion ? (
        <CreatureModel entity={game.incursion} species="alien" height={2.35} />
      ) : null}
      {game.cloak ? (
        <mesh position={[game.player.x, 0.08, game.player.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.8, 24]} />
          <meshBasicMaterial color="#9ad8e8" transparent opacity={0.4} />
        </mesh>
      ) : null}

      <CombatEffects gameRef={gameRef} />
      <PortalFrame
        surfaceId="ap-crossover-portal-predator-side"
        position={[PREDATOR_PORTAL.x, 0, PREDATOR_PORTAL.z]}
        accent="#c98a3a"
        glowSurfaceId="ap-r2-portal-glow-pyramid"
        label="CROSSOVER"
      />
    </>
  );
}
