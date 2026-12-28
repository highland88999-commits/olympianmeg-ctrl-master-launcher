// COLOSSEUM — the Pit: a full 3D world (Merlin, Dec 23 2026:
// "Turn this into a 3d world. Replace the characters that spawn
// with characters from our character list. Wrap the world and
// make it epic").
//
// Every fighter who spawns stands in the pit as a character from
// the shared character list (lib/colosseum/spawn-roster.js draws
// them; the champion is the player's chosen rival, Hulk by
// default), and the player stands centre-pit as their travelling
// character. The wrapped procedural body only shows until a model
// is ready — and forever if a load fails — so nobody is invisible.
//
// Every surface wears a catalog wrap, mirrored in every edge
// (lib/colosseum/wraps.js): sky dome, sand, stone tiers, marble
// columns, crowd stands, banners, gates, braziers, the Eye.
// Tint rides over the wrap, never instead of it.
'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import * as THREE from 'three';
import { PIT_RADIUS, ENEMY_TYPES } from '@/lib/colosseum/game';
import { championProcSize } from '@/lib/colosseum/champion';
import {
  COLOSSEUM_WRAPS, COLOSSEUM_FLOWING_WRAPS, scrollColosseumWrap,
  colosseumWrapMaterial, colosseumWrapBasic,
} from '@/lib/colosseum/wraps';
import CharacterGlb from '@/components/characters/CharacterGlb';

const TYPE_COLORS = Object.fromEntries(
  Object.entries(ENEMY_TYPES).map(([k, v]) => [k, v.color])
);
const TYPE_SCALES = Object.fromEntries(
  Object.entries(ENEMY_TYPES).map(([k, v]) => [k, v.scale])
);

function useWrapMats() {
  return useMemo(() => {
    const W = COLOSSEUM_WRAPS;
    return {
      sky: colosseumWrapBasic(W.sky, { side: THREE.BackSide }, 3, 1.5),
      cobble: colosseumWrapMaterial(W.cobble, { roughness: 1 }, 18, 18),
      sand: colosseumWrapMaterial(W.sand, { roughness: 1 }, 6, 6),
      arenaFloor: colosseumWrapMaterial(W.arenaFloor, { roughness: 0.95 }, 10, 10),
      mosaic: colosseumWrapMaterial(W.mosaic, { roughness: 0.7 }, 3, 3),
      sandstone: colosseumWrapMaterial(W.sandstone, { side: THREE.DoubleSide }, 24, 2),
      ashlar: colosseumWrapMaterial(W.ashlar, { side: THREE.DoubleSide }, 24, 2),
      carved: colosseumWrapMaterial(W.carved, { side: THREE.DoubleSide }, 24, 2),
      marble: colosseumWrapMaterial(W.marble, { roughness: 0.55 }, 1, 3),
      agoraMarble: colosseumWrapMaterial(W.agoraMarble, { roughness: 0.5 }, 2, 1),
      terracotta: colosseumWrapMaterial(W.terracotta, {}, 8, 1),
      plaster: colosseumWrapMaterial(W.plaster, { side: THREE.DoubleSide }, 16, 2),
      bronze: colosseumWrapMaterial(W.bronze, { metalness: 0.65, roughness: 0.4 }, 2, 1),
      gold: colosseumWrapMaterial(W.gold, { metalness: 0.8, roughness: 0.3 }, 2, 1),
      goldGlow: colosseumWrapBasic(W.gold, { transparent: true, opacity: 0.85, side: THREE.DoubleSide }, 6, 1),
      cloth: colosseumWrapMaterial(W.cloth, { roughness: 0.95 }, 1, 2),
      banner: colosseumWrapMaterial(W.banner, { side: THREE.DoubleSide, roughness: 0.9 }, 1, 1),
      panel: colosseumWrapMaterial(W.panel, { side: THREE.DoubleSide, roughness: 0.9 }, 1, 1),
      hero: colosseumWrapMaterial(W.hero, { roughness: 0.8 }, 1, 1),
      crowd: colosseumWrapMaterial(W.crowd, { side: THREE.DoubleSide, roughness: 1 }, 20, 1),
      fire: colosseumWrapBasic(W.fire, { transparent: true, opacity: 0.92, side: THREE.DoubleSide }, 1, 1),
      iron: colosseumWrapMaterial(W.iron, { metalness: 0.7, roughness: 0.45 }, 2, 2),
      blade: colosseumWrapMaterial(W.blade, { metalness: 0.9, roughness: 0.25 }, 1, 1),
      orbs: colosseumWrapBasic(W.orbs, { transparent: true, opacity: 0.8, side: THREE.DoubleSide }, 4, 1),
      eye: colosseumWrapMaterial(W.orbs, {
        emissive: '#2dd4bf', emissiveIntensity: 0.7, wireframe: true,
      }, 2, 2),
    };
  }, []);
}

function Brazier({ mats, position, phase = 0 }) {
  const flame = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + phase;
    if (flame.current) {
      flame.current.scale.set(1 + Math.sin(t * 9) * 0.12, 1 + Math.sin(t * 11) * 0.22, 1 + Math.cos(t * 8) * 0.12);
      flame.current.rotation.y = t * 1.4;
    }
  });
  return (
    <group position={position}>
      <mesh material={mats.bronze} position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.28, 0.5, 2.2, 10]} />
      </mesh>
      <mesh material={mats.bronze} position={[0, 2.35, 0]}>
        <cylinderGeometry args={[1.05, 0.45, 0.55, 12]} />
      </mesh>
      <mesh ref={flame} material={mats.fire} position={[0, 3.45, 0]}>
        <coneGeometry args={[0.85, 2.1, 12]} />
      </mesh>
    </group>
  );
}

function Gate({ mats, angle }) {
  const x = Math.cos(angle) * (PIT_RADIUS + 2.2);
  const z = Math.sin(angle) * (PIT_RADIUS + 2.2);
  return (
    <group position={[x, 0, z]} rotation-y={-angle + Math.PI / 2}>
      {[-3.1, 3.1].map((dx) => (
        <group key={dx} position={[dx, 0, 0]}>
          <mesh material={mats.marble} position={[0, 4.5, 0]}>
            <cylinderGeometry args={[0.75, 0.9, 9, 12]} />
          </mesh>
          <mesh material={mats.gold} position={[0, 9.25, 0]}>
            <boxGeometry args={[2, 0.55, 2]} />
          </mesh>
          <mesh material={mats.agoraMarble} position={[0, 0.35, 0]}>
            <boxGeometry args={[2.1, 0.7, 2.1]} />
          </mesh>
        </group>
      ))}
      <mesh material={mats.bronze} position={[0, 9.9, 0]}>
        <boxGeometry args={[9.4, 1.1, 1.7]} />
      </mesh>
      <mesh material={mats.panel} position={[0, 8.55, 0.9]}>
        <planeGeometry args={[6.4, 1.7]} />
      </mesh>
      {[-1.45, 1.45].map((dx) => (
        <mesh key={dx} material={mats.iron} position={[dx, 3.6, -0.35]}>
          <boxGeometry args={[2.8, 7.2, 0.35]} />
        </mesh>
      ))}
    </group>
  );
}

function Arena({ mats }) {
  const holo = useRef();
  const orbit1 = useRef();
  const orbit2 = useRef();
  const banners = useRef();

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    // Merlin Dec 28: the wrap moves DOWNWARDS, Fortress beam
    // rate (lib/colosseum/wraps.js). Vertical arena wraps only;
    // floors/sky/rings stay still. Each mat owns a cloned
    // texture, so scrolling here touches nothing else.
    for (const key of COLOSSEUM_FLOWING_WRAPS) {
      const m = mats[key];
      if (m && m.map) scrollColosseumWrap(m.map, Math.min(dt, 0.1));
    }
    if (holo.current) {
      holo.current.rotation.y = t * 0.8;
      holo.current.rotation.x = t * 0.5;
      holo.current.position.y = 13 + Math.sin(t * 1.6) * 0.8;
    }
    if (orbit1.current) orbit1.current.rotation.z = t * 0.6;
    if (orbit2.current) orbit2.current.rotation.z = -t * 0.4;
    if (banners.current) banners.current.rotation.y = Math.sin(t * 0.35) * 0.012;
  });

  const tiers = [
    { radius: 38, y: 0, h: 5, mat: 'sandstone' },
    { radius: 43, y: 5, h: 5, mat: 'ashlar' },
    { radius: 48, y: 10, h: 5, mat: 'carved' },
  ];
  const pillarCount = 36;

  return (
    <group>
      {/* wrapped sky dome + epic light: warm sun, ambient floor */}
      <mesh material={mats.sky}>
        <sphereGeometry args={[220, 32, 20]} />
      </mesh>
      <ambientLight intensity={0.55} color="#b8a888" />
      <hemisphereLight args={['#ffe0b3', '#33241a', 0.65]} />
      <directionalLight position={[-45, 60, 30]} intensity={1.9} color="#ffd9a0" />
      <pointLight position={[0, 16, 0]} intensity={90} color="#ff9a5c" distance={90} />
      <pointLight position={[30, 8, -30]} intensity={40} color="#ff7a3c" distance={60} />
      <pointLight position={[-30, 8, 30]} intensity={40} color="#ff7a3c" distance={60} />

      {/* outer cobbled ground, pit sand, arena ring, mosaic heart */}
      <mesh material={mats.cobble} rotation-x={-Math.PI / 2} position={[0, -0.25, 0]}>
        <circleGeometry args={[130, 48]} />
      </mesh>
      <mesh material={mats.sand} rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <circleGeometry args={[PIT_RADIUS, 72]} />
      </mesh>
      <mesh material={mats.arenaFloor} rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
        <ringGeometry args={[PIT_RADIUS - 5, PIT_RADIUS, 72]} />
      </mesh>
      <mesh material={mats.mosaic} rotation-x={-Math.PI / 2} position={[0, 0.05, 0]}>
        <circleGeometry args={[6.5, 48]} />
      </mesh>
      <mesh material={mats.goldGlow} rotation-x={-Math.PI / 2} position={[0, 0.09, 0]}>
        <ringGeometry args={[10.7, 11.25, 72]} />
      </mesh>
      <mesh material={mats.orbs} rotation-x={-Math.PI / 2} position={[0, 0.09, 0]}>
        <ringGeometry args={[20.7, 21.15, 72]} />
      </mesh>
      <mesh material={mats.goldGlow} rotation-x={-Math.PI / 2} position={[0, 0.09, 0]}>
        <ringGeometry args={[PIT_RADIUS - 0.7, PIT_RADIUS - 0.15, 72]} />
      </mesh>

      {/* inner arena wall + terracotta coping */}
      <mesh material={mats.plaster} position={[0, 2.5, 0]}>
        <cylinderGeometry args={[PIT_RADIUS + 1.6, PIT_RADIUS + 1.6, 5, 72, 1, true]} />
      </mesh>
      <mesh material={mats.terracotta} position={[0, 5.25, 0]}>
        <cylinderGeometry args={[PIT_RADIUS + 2.1, PIT_RADIUS + 2.1, 0.55, 72, 1, true]} />
      </mesh>

      {/* three stone tiers: walls, crowd stands, marble columns,
          gold capitals and architrave rings */}
      {tiers.map((tier, ti) => (
        <group key={ti}>
          <mesh material={mats[tier.mat]} position={[0, tier.y + tier.h / 2, 0]}>
            <cylinderGeometry args={[tier.radius, tier.radius, tier.h, 72, 1, true]} />
          </mesh>
          <mesh material={mats.crowd} position={[0, tier.y + tier.h + 1.7, 0]}>
            <cylinderGeometry args={[tier.radius + 2.4, tier.radius + 2.4, 3.4, 72, 1, true]} />
          </mesh>
          <mesh material={mats.agoraMarble} rotation-x={-Math.PI / 2} position={[0, tier.y + tier.h + 3.55, 0]}>
            <ringGeometry args={[tier.radius - 1, tier.radius + 3.4, 72]} />
          </mesh>
          {Array.from({ length: pillarCount }).map((_, i) => {
            const a = (i / pillarCount) * Math.PI * 2 + ti * 0.08;
            return (
              <group
                key={i}
                position={[Math.cos(a) * tier.radius, tier.y, Math.sin(a) * tier.radius]}
                rotation-y={-a}
              >
                <mesh material={mats.marble} position={[0, 2.9, 0]}>
                  <cylinderGeometry args={[0.55, 0.68, 5.8, 10]} />
                </mesh>
                <mesh material={mats.gold} position={[0, 6, 0]}>
                  <boxGeometry args={[1.7, 0.45, 1.7]} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      {/* hanging banners around the pit */}
      <group ref={banners}>
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2 + 0.26;
          const r = PIT_RADIUS + 3.4;
          return (
            <mesh
              key={i}
              material={i % 2 ? mats.banner : mats.panel}
              position={[Math.cos(a) * r, 7.6, Math.sin(a) * r]}
              rotation-y={-a + Math.PI / 2}
            >
              <planeGeometry args={[3.4, 5.6]} />
            </mesh>
          );
        })}
      </group>

      {/* four hero gates the fighters pour from */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a) => (
        <Gate key={a} mats={mats} angle={a} />
      ))}

      {/* braziers ring the sand */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const r = PIT_RADIUS - 2.6;
        return (
          <Brazier
            key={i}
            mats={mats}
            phase={i * 1.7}
            position={[Math.cos(a) * r, 0, Math.sin(a) * r]}
          />
        );
      })}

      {/* hero statues on the rim: wrapped plinths + hero panels */}
      {Array.from({ length: 4 }).map((_, i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const r = PIT_RADIUS + 6;
        return (
          <group
            key={i}
            position={[Math.cos(a) * r, 0, Math.sin(a) * r]}
            rotation-y={-a + Math.PI / 2}
          >
            <mesh material={mats.agoraMarble} position={[0, 2, 0]}>
              <boxGeometry args={[3.4, 4, 1.6]} />
            </mesh>
            <mesh material={mats.hero} position={[0, 6.4, 0]}>
              <boxGeometry args={[3, 4.8, 0.5]} />
            </mesh>
            <mesh material={mats.gold} position={[0, 9.05, 0]}>
              <boxGeometry args={[3.6, 0.5, 1.2]} />
            </mesh>
          </group>
        );
      })}

      {/* central hologram: the Eye */}
      <group>
        <mesh ref={holo} material={mats.eye}>
          <octahedronGeometry args={[2.4, 0]} />
        </mesh>
        <mesh ref={orbit1} material={mats.orbs} position={[0, 13, 0]} rotation-x={Math.PI / 2.4}>
          <torusGeometry args={[4.6, 0.13, 8, 56]} />
        </mesh>
        <mesh ref={orbit2} material={mats.goldGlow} position={[0, 13, 0]} rotation-x={-Math.PI / 3}>
          <torusGeometry args={[5.9, 0.11, 8, 56]} />
        </mesh>
      </group>
    </group>
  );
}

function Fighter({ mats, x, z, color, scale = 1, staggered, hitFlash, enraged, onStrike, characterId = null, heading = null }) {
  const s = scale;
  const [embReady, setEmbReady] = useState(false);
  const embHost = useMemo(() => new THREE.Group(), []);
  const embPose = useRef('walk');
  embPose.current = staggered ? 'idle' : hitFlash > 0 ? 'hit' : 'walk';
  // Face the pit centre — the direction of the advance.
  // Seated rivals pass their own heading instead (group turns).
  embHost.rotation.y = heading == null ? Math.atan2(z, -x) : 0;
  useEffect(() => { setEmbReady(false); }, [characterId]);

  const bodyMat = useMemo(() => {
    const m = colosseumWrapMaterial(COLOSSEUM_WRAPS.cloth, {
      color: hitFlash > 0 ? '#ffffff' : color,
      emissive: staggered ? '#eab308' : enraged ? '#ef4444' : color,
      emissiveIntensity: staggered ? 0.9 : enraged ? 0.65 : 0.18,
      roughness: 0.7,
    }, 1, 2);
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, staggered, enraged, hitFlash > 0]);

  return (
    <group
      position={[x, 0, z]}
      rotation-y={heading == null ? 0 : -heading}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 6) return; // it was a camera drag, not a strike
        onStrike();
      }}
    >
      {/* fat invisible hit-target for touch (never rendered) */}
      <mesh position={[0, 1.8 * s, 0]}>
        <cylinderGeometry args={[2.4 * s, 2.4 * s, 5 * s, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* type ring under the fighter, wrap-tinted */}
      <mesh material={mats.orbs} rotation-x={-Math.PI / 2} position={[0, 0.12, 0]}>
        <ringGeometry args={[1.35 * s, 1.65 * s, 32]} />
      </mesh>
      {/* wrapped procedural body until the roster model stands */}
      <mesh visible={!embReady} material={bodyMat} position={[0, 1.1 * s, 0]}>
        <cylinderGeometry args={[0.55 * s, 0.78 * s, 2.2 * s, 12]} />
      </mesh>
      <mesh visible={!embReady} material={mats.agoraMarble} position={[0, 2.62 * s, 0]}>
        <sphereGeometry args={[0.5 * s, 14, 12]} />
      </mesh>
      <mesh visible={!embReady} material={mats.gold} position={[0, 3.02 * s, 0]}>
        <boxGeometry args={[0.16 * s, 0.42 * s, 0.95 * s]} />
      </mesh>
      <mesh visible={!embReady} material={mats.blade} position={[0.95 * s, 1.7 * s, 0]} rotation-z={-0.5}>
        <boxGeometry args={[0.12 * s, 1.9 * s, 0.3 * s]} />
      </mesh>
      <mesh visible={!embReady} material={mats.bronze} position={[-0.85 * s, 1.45 * s, 0]} rotation-z={0.25}>
        <cylinderGeometry args={[0.72 * s, 0.72 * s, 0.16 * s, 20]} />
      </mesh>
      {characterId && (
        <>
          <primitive object={embHost} />
          <CharacterGlb
            characterId={characterId}
            host={embHost}
            poseRef={embPose}
            procSize={championProcSize(s)}
            onReady={setEmbReady}
          />
        </>
      )}
      {staggered && (
        <mesh material={mats.fire} position={[0, 3.9 * s, 0]}>
          <sphereGeometry args={[0.38 * s, 10, 10]} />
        </mesh>
      )}
      {enraged && (
        <mesh material={mats.fire} rotation-x={-Math.PI / 2} position={[0, 0.2, 0]}>
          <ringGeometry args={[1.9 * s, 2.3 * s, 32]} />
        </mesh>
      )}
    </group>
  );
}

function PlayerFigure({ mats, characterId = null, player = null }) {
  const ref = useRef();
  const [embReady, setEmbReady] = useState(false);
  const embHost = useMemo(() => new THREE.Group(), []);
  const embPose = useRef('idle');
  useEffect(() => { setEmbReady(false); }, [characterId]);
  // Joystick body (Dec 26): position/heading from the game,
  // walk pose + arm swing while moving, punch on ATTACK, hop
  // arc on JUMP, head toward heading (lookYaw 0 = facing travel).
  const pl = player || { x: 0, z: 0, heading: 0, moving: false, jumping: false, jumpT: 0, attackT: 0 };
  embPose.current = pl.attackT > 0
    ? { pose: 'punch', ctx: { actionT: 0.32 - pl.attackT, actionDur: 0.32, lookYaw: 0 } }
    : { pose: pl.moving && !pl.jumping ? 'walk' : 'idle', ctx: { speed: pl.moving ? 4.2 : 0, lookYaw: 0, weaponHeld: true } };
  const hop = pl.jumping ? Math.sin((1 - pl.jumpT / 0.55) * Math.PI) * 1.6 : 0;
  return (
    <group ref={ref} position={[pl.x, hop, pl.z]} rotation-y={-pl.heading}>
      <mesh material={mats.goldGlow} rotation-x={-Math.PI / 2} position={[0, 0.14, 0]}>
        <ringGeometry args={[1.7, 2.05, 40]} />
      </mesh>
      <mesh visible={!embReady} material={mats.cloth} position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.6, 0.82, 2.2, 12]} />
      </mesh>
      <mesh visible={!embReady} material={mats.agoraMarble} position={[0, 2.62, 0]}>
        <sphereGeometry args={[0.52, 14, 12]} />
      </mesh>
      <mesh visible={!embReady} material={mats.banner} position={[0, 3.18, 0]}>
        <boxGeometry args={[0.18, 0.52, 0.95]} />
      </mesh>
      <mesh visible={!embReady} material={mats.blade} position={[1.05, 1.8, 0]} rotation-z={-0.9}>
        <boxGeometry args={[0.14, 2.5, 0.34]} />
      </mesh>
      <mesh visible={!embReady} material={mats.bronze} position={[-0.95, 1.5, 0]} rotation-z={0.25}>
        <cylinderGeometry args={[0.8, 0.8, 0.16, 22]} />
      </mesh>
      {characterId && (
        <>
          <primitive object={embHost} />
          <CharacterGlb
            characterId={characterId}
            host={embHost}
            poseRef={embPose}
            procSize={championProcSize(1)}
            onReady={setEmbReady}
          />
        </>
      )}
    </group>
  );
}

function Effects({ mats, effects }) {
  return (
    <group>
      {effects.map((fx) => {
        const k = fx.t / fx.ttl;
        if (fx.kind === 'burst' || fx.kind === 'finish') {
          return (
            <mesh key={fx.id} material={fx.kind === 'finish' ? mats.goldGlow : mats.fire} position={[fx.x, 1.6, fx.z]}>
              <sphereGeometry args={[0.45 + k * 2.6, 14, 12]} />
            </mesh>
          );
        }
        if (fx.kind === 'shockwave') {
          return (
            <mesh key={fx.id} material={mats.orbs} position={[0, 0.35, 0]} rotation-x={-Math.PI / 2}>
              <ringGeometry args={[2 + k * 4, 4 + k * 32, 56]} />
            </mesh>
          );
        }
        return null;
      })}
    </group>
  );
}

function Scene({ game, snap, championId = null, playerCharacterId = null }) {
  const mats = useWrapMats();
  const angle = useRef(0.6);
  const height = useRef(27);
  const radius = useRef(46);
  const drag = useRef(null);
  const { gl } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const down = (e) => { drag.current = { x: e.clientX, y: e.clientY }; };
    const move = (e) => {
      if (!drag.current) return;
      angle.current -= (e.clientX - drag.current.x) * 0.005;
      height.current = Math.max(12, Math.min(48, height.current + (e.clientY - drag.current.y) * 0.08));
      drag.current = { x: e.clientX, y: e.clientY };
    };
    const up = () => { drag.current = null; };
    const wheel = (e) => {
      radius.current = Math.max(30, Math.min(72, radius.current + Math.sign(e.deltaY) * 3));
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    el.addEventListener('wheel', wheel, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [gl]);

  useFrame(({ camera, clock }, dt) => {
    game.update(Math.min(dt, 0.1));
    if (!drag.current) angle.current += dt * 0.055; // slow epic orbit
    const t = clock.getElapsedTime();
    camera.position.set(
      Math.sin(angle.current) * radius.current,
      height.current + Math.sin(t * 0.4) * 1.2,
      Math.cos(angle.current) * radius.current
    );
    const pl = game.player || { x: 0, z: 0 };
    camera.lookAt(pl.x * 0.55, 3.5, pl.z * 0.55);
  });

  return (
    <>
      <Arena mats={mats} />
      <PlayerFigure mats={mats} characterId={playerCharacterId} player={snap.player} />
      {snap.enemies.map((e) => (
        <Fighter
          key={e.id}
          mats={mats}
          x={e.x}
          z={e.z}
          color={TYPE_COLORS[e.type] || '#ffffff'}
          scale={TYPE_SCALES[e.type] || 1}
          staggered={e.staggered}
          hitFlash={e.hitFlash}
          enraged={e.enraged}
          onStrike={() => game.strike(e.id)}
          characterId={e.characterId || (e.type === 'champion' ? championId : null)}
        />
      ))}
      {/* Seated rivals battle in the pit (Dec 28): AI rivals
          amber, live-linked player rivals teal. A human seat
          with no link yet gets NO body — the HUD says waiting,
          nobody is faked. Tap a rival to strike, like fighters. */}
      {(snap.combatants || [])
        .filter((c) => c.alive && (c.kind === 'ai' || c.linked))
        .map((c) => (
          <Fighter
            key={c.id}
            mats={mats}
            x={c.x}
            z={c.z}
            color={c.kind === 'human' ? '#2dd4bf' : '#f59e0b'}
            scale={1}
            staggered={false}
            hitFlash={c.hitFlash}
            enraged={false}
            heading={c.heading}
            onStrike={() => game.strike(c.id)}
            characterId={c.characterId}
          />
        ))}
      <Effects mats={mats} effects={snap.effects} />
    </>
  );
}

export function Pit({ game, snap, championId = null, playerCharacterId = null }) {
  // Context-loss guard (fleet rollout 2026-10-15): freeze on loss, heal on
  // restore, recoverable FEED LOST fallback if the context stays gone.
  const sceneGuard = useSceneContextGuard({ label: 'COLOSSEUM' });
  return (
    <Canvas
      onCreated={sceneGuard.onCreated}
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 55, near: 0.5, far: 500, position: [30, 27, 36] }}
      style={{ touchAction: 'none' }}
    >
      <Scene game={game} snap={snap} championId={championId} playerCharacterId={playerCharacterId} />
    </Canvas>
  );
}
