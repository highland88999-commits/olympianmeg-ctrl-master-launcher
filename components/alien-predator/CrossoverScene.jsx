'use client';

// components/alien-predator/CrossoverScene.jsx — the shifting
// pyramid: ice camp, entrance, sacrificial chamber, egg conveyor,
// chained queen, both rite doors. Walls visibly reconfigure on the
// shift timer. Endless ice beyond, no clamps.

import { useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Cocoon, CombatEffects, CreatureModel, PortalFrame, SignBoard, SurfBox,
  SurfCylinder, SurfPlane, TriDots, usePlayerCamera,
} from './shared-scene';
import {
  CROSSOVER_PORTALS, WALL_CONFIGS, tickCrossover,
} from '@/lib/alien-predator/crossover-logic';

export default function CrossoverScene({ gameRef, inputRef }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 500);
    return () => clearInterval(id);
  }, []);
  usePlayerCamera(gameRef, inputRef);
  useFrame((_, dt) => {
    const game = gameRef.current;
    if (!game) return;
    tickCrossover(game, Math.min(dt, 0.05), inputRef.current);
  });
  const game = gameRef.current;
  if (!game) return null;
  const walls = WALL_CONFIGS[game.wallConfig];

  return (
    <>
      <color attach="background" args={['#141c24']} />
      <fog attach="fog" args={['#141c24', 48, 210]} />
      <ambientLight intensity={0.72} color="#a8bfd0" />
      <hemisphereLight args={['#cfe0ea', '#1a2026', 0.88]} />
      <directionalLight position={[40, 65, 40]} intensity={0.85} color="#e8f0f4" />
      <pointLight position={[0, 5, 42]} intensity={20} distance={30} color="#cfe8f4" />
      <pointLight position={[0, 5, -20]} intensity={22} distance={36} color="#e8a35c" />
      <pointLight position={[0, 6, -50]} intensity={20} distance={34} color="#7ac74f" />
      {game.torch ? (
        <pointLight position={[game.player.x, 2.2, game.player.z]} intensity={15} distance={17} color="#ffe9c4" />
      ) : null}

      {/* Endless ice + pyramid floors. */}
      <SurfPlane
        surfaceId="ap-crossover-ice-floor"
        position={[0, -0.04, 0]}
        size={[1600, 1600]}
        rotation={[-Math.PI / 2, 0, 0]}
        repeat={[90, 90]}
      />
      <SurfPlane
        surfaceId="ap-crossover-arena-floor"
        position={[0, 0, -18]}
        size={[52, 96]}
        rotation={[-Math.PI / 2, 0, 0]}
        repeat={[8, 14]}
      />
      <SurfPlane surfaceId="ap-crossover-arena-sky" position={[0, 42, -150]} size={[340, 110]} />
      {/* Pyramid exterior landmark + ice cavern walls. */}
      <SurfCylinder surfaceId="ap-crossover-pyramid-exterior" position={[0, 17, -86]} args={[0.1, 42, 34, 4]} rotation={[0, Math.PI / 4, 0]} />
      {[[-34, -20], [34, -20], [-34, 26], [34, 26]].map(([x, z], i) => (
        <SurfBox key={i} surfaceId="ap-crossover-ice-cavern" position={[x, 7, z]} size={[10, 14, 34]} />
      ))}
      {/* Expedition camp. */}
      {[[-9, 40], [9, 40], [-13, 32], [13, 32]].map(([x, z], i) => (
        <SurfBox key={i} surfaceId="ap-crossover-expedition-camp" position={[x, 1.5, z]} size={[4.5, 3, 4.5]} />
      ))}
      <SurfBox surfaceId="ap-crossover-arena-traps" position={[-12, 0.5, -12]} size={[5, 1, 5]} />
      <SurfBox surfaceId="ap-crossover-arena-traps" position={[12, 0.5, -12]} size={[5, 1, 5]} />
      <SignBoard text="ICE CAMP" position={[0, 4.8, 34]} rotation={[0, Math.PI, 0]} width={6.5} accent="#9ad8e8" />
      <SurfBox surfaceId="ap-ui-god-menu-banner" position={[0, 3.2, 37.5]} size={[12, 2.6, 0.4]} />
      <SurfBox surfaceId="ap-crossover-pyramid-entrance" position={[0, 4.5, 16]} size={[16, 9, 1.4]} />
      <SignBoard text="THE PYRAMID" position={[0, 10.2, 15.2]} rotation={[0, Math.PI, 0]} width={8} accent="#e8a35c" />

      {/* Shifting walls (current configuration). */}
      {walls.map((w, i) => (
        <SurfBox
          key={`${game.wallConfig}-${i}`}
          surfaceId="ap-crossover-pyramid-corridor"
          position={[w.x, 3.4, w.z]}
          size={[w.w, 6.8, w.d]}
        />
      ))}
      {/* Sacrificial chamber + hosts. */}
      <SurfBox surfaceId="ap-crossover-sacrificial-chamber" position={[0, 3.4, -41.5]} size={[24, 6.8, 1.2]} />
      {game.hosts.map((host) => (
        <group key={host.id} position={[host.x, 0, host.z]}>
          <SurfBox surfaceId="ap-crossover-egg-altar" position={[0, 0.55, 0]} size={[2.4, 1.1, 3.6]} />
          {!host.rescued ? (
            <group position={[0, 0.35, 0]} rotation={[Math.PI / 2.6, 0, 0]}>
              <Cocoon surfaceId="ap-crossover-egg-altar" />
            </group>
          ) : null}
          <CreatureModel
            entity={{
              id: host.id, x: host.x + 1.6, z: host.z + 0.8, y: 0, yaw: 0.5,
              health: 80, pose: host.rescued ? 'idle' : 'ko', moving: false,
            }}
            species="human"
            height={1.75}
          />
        </group>
      ))}
      {/* Egg conveyor: belt + eggs laid. */}
      <SurfBox surfaceId="ap-crossover-queen-containment" position={[9, 0.7, -44]} size={[2.2, 1.4, 13]} />
      {Array.from({ length: Math.min(6, game.eggsLaid + 2) }, (_, i) => (
        <mesh key={i} position={[9, 1.75, -49 + i * 2.1]} scale={[1, 1.3, 1]}>
          <sphereGeometry args={[0.5, 16, 12]} />
          <meshStandardMaterial
            color={game.conveyorOn ? '#7a6248' : '#4a3d2c'}
            roughness={0.75}
            emissive="#2a1c08"
            emissiveIntensity={0.5}
          />
        </mesh>
      ))}
      <SignBoard
        text={game.conveyorOn ? 'CONVEYOR RUNNING' : 'CONVEYOR STOPPED'}
        position={[9, 4.2, -38]}
        rotation={[0, Math.PI, 0]}
        width={7}
        accent={game.conveyorOn ? '#e05252' : '#7ac74f'}
      />
      {/* Queen chains. */}
      {game.queenDecision !== 'freed' && game.queen.health > 0 ? (
        <>
          {[-4, 4].map((x) => (
            <mesh key={x} position={[x, 3.4, -50]} rotation={[0.5, 0, x > 0 ? -0.5 : 0.5]}>
              <cylinderGeometry args={[0.14, 0.14, 8.5, 8]} />
              <meshStandardMaterial color="#3a4248" roughness={0.4} metalness={0.8} />
            </mesh>
          ))}
          <SurfBox surfaceId="ap-crossover-queen-containment" position={[0, 4.2, -56.5]} size={[18, 8.4, 1.2]} />
        </>
      ) : null}
      {/* Dropped hunter weapon. */}
      {!game.droppedWeapon.taken ? (
        <mesh position={[game.droppedWeapon.x, 0.5, game.droppedWeapon.z]} rotation={[1.2, 0.6, 0]}>
          <boxGeometry args={[0.16, 0.16, 1.7]} />
          <meshStandardMaterial color="#b9c4c9" roughness={0.25} metalness={0.85} emissive="#c98a3a" emissiveIntensity={0.35} />
        </mesh>
      ) : null}

      {game.drones.filter((d) => d.health > 0).map((drone) => (
        <CreatureModel key={drone.id} entity={drone} species="alien" height={2.35} />
      ))}
      {game.hunters.filter((h) => h.health > 0).map((hunter) => (
        <CreatureModel key={hunter.id} entity={hunter} species="predator" height={2.45} />
      ))}
      {/* Hunter tri-dot locks — on drones and on you. */}
      {game.hunters.filter((h) => h.health > 0 && h.warnT > 0).map((hunter) => {
        const target = hunter.warnTargetId === 'player'
          ? game.player
          : [...game.drones, game.queen].find((x) => x.id === hunter.warnTargetId);
        if (!target) return null;
        return (
          <TriDots
            key={`dots-${hunter.id}`}
            target={target}
            progress={1 - hunter.warnT / 1.1}
          />
        );
      })}
      <CreatureModel entity={game.queen} species="alien" height={2.5} />

      <CombatEffects gameRef={gameRef} />
      {/* Both rite doors. */}
      <PortalFrame
        surfaceId="ap-crossover-portal-alien-side"
        position={[CROSSOVER_PORTALS.alien.x, 0, CROSSOVER_PORTALS.alien.z]}
        accent="#7ac74f"
        glowSurfaceId="ap-r2-portal-glow-hive"
        label="ALIEN WORLD"
      />
      <PortalFrame
        surfaceId="ap-crossover-portal-predator-side"
        position={[CROSSOVER_PORTALS.predator.x, 0, CROSSOVER_PORTALS.predator.z]}
        accent="#c98a3a"
        glowSurfaceId="ap-r2-portal-glow-hunter"
        label="PREDATOR WORLD"
      />
    </>
  );
}
