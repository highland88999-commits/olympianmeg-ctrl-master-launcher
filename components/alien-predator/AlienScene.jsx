'use client';

// components/alien-predator/AlienScene.jsx — the Alien world in 3D:
// cryo/landing base, corridor ring, engineering, medical, cargo,
// hive core, vent network, endless storm wasteland beyond. Darkness
// reads through contrast and an ambient floor (glow law), never a
// pure-black screen. Surfaces wear package wraps by ID with
// procedural fallbacks until Graphics Muse art lands.

import { useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CreatureModel, PortalFrame, SignBoard, SurfBox, SurfCylinder, TriDots,
  WrapMaterial, SurfPlane, usePlayerCamera,
} from './shared-scene';
import { ALIEN_PORTAL, ALIEN_SOLIDS, ALIEN_STATIONS, tickAlien } from '@/lib/alien-predator/alien-logic';

const WALLS = [
  // Corridor ring + room shells (visual; solids are furniture).
  { p: [-22, 3, 8], s: [1, 6, 44] }, { p: [22, 3, 8], s: [1, 6, 44] },
  { p: [-22, 3, -34], s: [1, 6, 42] }, { p: [22, 3, -34], s: [1, 6, 42] },
  { p: [-13, 3, 30], s: [18, 6, 1] }, { p: [13, 3, 30], s: [18, 6, 1] },
  { p: [-13, 3, -14], s: [18, 6, 1] }, { p: [13, 3, -14], s: [18, 6, 1] },
  { p: [-14, 3, -40], s: [16, 6, 1] }, { p: [14, 3, -40], s: [16, 6, 1] },
];

function Egg({ egg }) {
  const burned = egg.state === 'burned';
  const open = egg.state === 'opening' || egg.state === 'spent';
  return (
    <group position={[egg.x, 0, egg.z]}>
      <mesh position={[0, 0.55, 0]} scale={[1, 1.35, 1]}>
        <sphereGeometry args={[0.55, 18, 14]} />
        {burned ? (
          <meshStandardMaterial color="#1a1512" roughness={0.9} />
        ) : (
          <WrapMaterial surfaceId="ap-alien-egg-cluster" roughness={0.75} />
        )}
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          position={[Math.cos(i * 1.57) * 0.28, 1.25, Math.sin(i * 1.57) * 0.28]}
          rotation={[open ? Math.sin(i * 1.57) * 0.9 : 0.15, 0, open ? -Math.cos(i * 1.57) * 0.9 : -0.15]}
        >
          <coneGeometry args={[0.22, 0.62, 8]} />
          <meshStandardMaterial color={burned ? '#14100d' : '#8a7350'} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

export default function AlienScene({ gameRef, inputRef }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 500);
    return () => clearInterval(id);
  }, []);
  usePlayerCamera(gameRef, inputRef);
  useFrame((_, dt) => {
    const game = gameRef.current;
    if (!game) return;
    tickAlien(game, Math.min(dt, 0.05), inputRef.current);
  });
  const game = gameRef.current;
  if (!game) return null;
  const flicker = game.power ? 1 : 0.55;

  return (
    <>
      <color attach="background" args={['#18242c']} />
      <fog attach="fog" args={['#18242c', 55, 240]} />
      <ambientLight intensity={0.78} color="#a8bcc4" />
      <hemisphereLight args={['#b8ccd4', '#26302a', 0.9]} />
      <directionalLight position={[40, 60, 30]} intensity={1.15 * flicker} color="#e8d9b8" />
      <pointLight position={[0, 4.6, 26]} intensity={44 * flicker} distance={36} color="#e8a35c" />
      <pointLight position={[-14, 4.6, -6]} intensity={game.power ? 30 : 8} distance={30} color="#7ac7d9" />
      <pointLight position={[14, 4.6, -6]} intensity={22 * flicker} distance={28} color="#cfe8d9" />
      <pointLight position={[0, 4.8, -50]} intensity={20} distance={34} color="#7ac74f" />
      {/* Player torch pool — reveals, and announces. */}
      {game.torch ? (
        <pointLight
          position={[game.player.x, 2.2, game.player.z]}
          intensity={30}
          distance={26}
          color="#ffe9c4"
        />
      ) : null}

      {/* Endless storm wasteland + complex floor. */}
      <SurfPlane
        surfaceId="ap-alien-colony-exterior"
        position={[0, -0.04, 0]}
        size={[1600, 1600]}
        rotation={[-Math.PI / 2, 0, 0]}
        repeat={[90, 90]}
      />
      <SurfPlane
        surfaceId="ap-alien-corridor-floor"
        position={[0, 0, -12]}
        size={[46, 112]}
        rotation={[-Math.PI / 2, 0, 0]}
        repeat={[8, 18]}
      />
      {/* Resin ground in the hive. */}
      <SurfPlane
        surfaceId="ap-alien-hive-floor"
        position={[0, 0.03, -50]}
        size={[34, 24]}
        rotation={[-Math.PI / 2, 0, 0]}
        repeat={[6, 4]}
      />
      <SurfPlane
        surfaceId="ap-alien-ceiling-vents"
        position={[0, 6.45, -12]}
        size={[46, 112]}
        rotation={[Math.PI / 2, 0, 0]}
        repeat={[8, 18]}
      />
      {/* Ceiling beams + vent network. */}
      {[-44, -32, -20, -8, 4, 16, 28].map((z) => (
        <SurfBox key={z} surfaceId="ap-alien-corridor-wall" position={[0, 6.1, z]} size={[45, 0.5, 1.2]} />
      ))}
      {game.vents.map((vent) => (
        <group key={vent.id} position={[vent.x, 5.7, vent.z]}>
          <SurfBox surfaceId="ap-alien-ceiling-vents" position={[0, 0, 0]} size={[3.2, 0.35, 3.2]} />
          {vent.sealed ? (
            <mesh position={[0, -0.25, 0]}>
              <boxGeometry args={[3.4, 0.18, 3.4]} />
              <meshStandardMaterial color="#5a4632" roughness={0.6} metalness={0.5} emissive="#e8a35c" emissiveIntensity={0.25} />
            </mesh>
          ) : null}
        </group>
      ))}

      {WALLS.map((w, i) => (
        <SurfBox key={i} surfaceId={i % 3 ? 'ap-alien-corridor-wall' : 'ap-alien-pressure-door'} position={w.p} size={w.s} />
      ))}
      {ALIEN_SOLIDS.map((s, i) => (
        <SurfBox
          key={i}
          surfaceId={i % 2 ? 'ap-alien-cargo-hold' : 'ap-alien-engineering-wall'}
          position={[s.x, 1.1, s.z]}
          size={[s.w, 2.2, s.d]}
        />
      ))}

      {/* Cryo pods. */}
      {[-8, -4, 4, 8].map((x) => (
        <SurfCylinder
          key={x}
          surfaceId="ap-alien-cryo-bay"
          position={[x, 1.5, 24]}
          args={[0.9, 0.9, 3, 14]}
          emissive="#3a6a7a"
          emissiveIntensity={0.35}
        />
      ))}
      {/* Engineering reactor. */}
      <SurfCylinder
        surfaceId="ap-alien-engineering-wall"
        position={[-14, 2.4, -6]}
        args={[2.1, 2.4, 4.8, 18]}
        emissive={game.power ? '#2a7a9a' : '#10181d'}
        emissiveIntensity={game.power ? 0.8 : 0.1}
      />
      {/* Lifecycle specimen sheet on the medical wall. */}
      <SurfBox surfaceId="ap-alien-lifecycle-sheet" position={[18.5, 3.1, -6]} size={[0.4, 3.4, 7]} />
      {/* Medical beds. */}
      {[-2.5, 0, 2.5].map((dx) => (
        <SurfBox key={dx} surfaceId="ap-alien-medical-lab" position={[14 + dx, 0.6, -8]} size={[1.8, 1.2, 3.4]} />
      ))}
      {/* Atmosphere processor + derelict landmark outside. */}
      <SurfCylinder surfaceId="ap-alien-colony-exterior" position={[-58, 16, -70]} args={[9, 13, 32, 12]} />
      <SurfBox surfaceId="ap-alien-derelict-hull" position={[64, 7, -96]} size={[52, 14, 18]} rotation={[0, 0.5, 0.08]} />
      {/* Colony towers on the horizon. */}
      {[[-90, -40], [88, -30], [-80, 60], [92, 70], [0, -130]].map(([x, z], i) => (
        <SurfBox key={i} surfaceId="ap-alien-colony-exterior" position={[x, 14, z]} size={[18, 28, 18]} />
      ))}
      {/* Landing pad + dropship silhouette. */}
      <SurfCylinder surfaceId="ap-alien-landing-bay" position={[0, 0.12, 42]} args={[9, 9, 0.24, 28]} />
      <group position={[0, 2.6, 50]}>
        <SurfBox surfaceId="ap-alien-landing-bay" position={[0, 0, 0]} size={[7, 3, 14]} />
        <SurfBox surfaceId="ap-alien-landing-bay" position={[0, 1.2, -8]} size={[5, 2.2, 4]} />
        {[-5.5, 5.5].map((x) => (
          <SurfBox key={x} surfaceId="ap-alien-landing-bay" position={[x, 0.4, 3]} size={[4, 0.5, 6]} />
        ))}
      </group>

      {Object.entries(ALIEN_STATIONS).map(([key, s]) => (
        <SignBoard
          key={key}
          text={s.label.toUpperCase()}
          position={[s.x, 4.4, s.z + 3.2]}
          rotation={[0, Math.PI, 0]}
          width={6.5}
          accent="#e8a35c"
        />
      ))}

      <SurfBox surfaceId="ap-alien-queen-chamber" position={[0, 4, -61]} size={[30, 8, 1.2]} />
      <SurfBox surfaceId="ap-alien-colony-interior" position={[-19, 3, 20]} size={[1, 6, 16]} />
      <SurfBox surfaceId="ap-alien-acid-resin-decals" position={[0, 0.05, -44]} size={[20, 0.1, 8]} />
      {/* Hive dressing: resin pillars + cocooned crew. */}
      {[[-11, -44], [11, -44], [-13, -54], [13, -54]].map(([x, z], i) => (
        <SurfCylinder key={i} surfaceId="ap-alien-hive-resin-wall" position={[x, 3, z]} args={[1.1, 1.7, 6, 9]} />
      ))}
      {game.eggs.map((egg) => <Egg key={egg.id} egg={egg} />)}
      {game.cocooned.map((c) => (
        <group key={c.id} position={[c.x, 0, c.z]}>
          {!c.rescued ? (
            <mesh position={[0, 1.25, 0]}>
              <capsuleGeometry args={[0.52, 1.25, 6, 12]} />
              <meshStandardMaterial color="#4a3d2c" roughness={0.85} emissive="#1c1408" emissiveIntensity={0.6} />
            </mesh>
          ) : null}
          <CreatureModel
            entity={{ id: c.id, x: c.x + 1.1, z: c.z + 0.6, y: 0, yaw: 0.4, health: 80, pose: c.rescued ? 'idle' : 'ko', moving: false }}
            species="human"
            height={1.75}
          />
        </group>
      ))}
      {game.parasites.filter((p) => p.state === 'leap').map((p) => (
        <mesh key={p.id} position={[p.x, 1.15, p.z]}>
          <sphereGeometry args={[0.34, 12, 10]} />
          <meshStandardMaterial color="#8a7350" roughness={0.7} />
        </mesh>
      ))}
      {game.hazards.map((h, i) => (
        <mesh key={i} position={[h.x, 0.06, h.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[h.r, 22]} />
          <meshBasicMaterial color="#7ac74f" transparent opacity={0.42} />
        </mesh>
      ))}

      {/* The cast. */}
      {game.drones.map((drone) => (
        <CreatureModel key={drone.id} entity={drone} species="alien" height={2.35} />
      ))}
      <CreatureModel entity={{ ...game.queen, scale: 2.05 }} species="alien" height={2.5} />
      {game.incursion ? (
        <CreatureModel entity={game.incursion} species="predator" height={2.45} />
      ) : null}
      {/* Hunter tri-dot lock — telegraphs drones and you alike. */}
      {game.incursionWarn ? (() => {
        const target = game.incursionWarn.targetId === 'player'
          ? game.player
          : [...game.drones, game.queen].find((x) => x.id === game.incursionWarn.targetId);
        if (!target) return null;
        return (
          <TriDots
            target={target}
            progress={1 - game.incursionWarn.t / (game.incursionWarn.total || 1.1)}
          />
        );
      })() : null}

      {/* Crossover portal in the hive — walk through, no tap. */}
      <PortalFrame
        surfaceId="ap-alien-airlock-portal"
        position={[ALIEN_PORTAL.x, 0, ALIEN_PORTAL.z]}
        accent="#7ac74f"
        glowSurfaceId="ap-r2-portal-glow-pyramid"
        label="CROSSOVER"
      />
    </>
  );
}
