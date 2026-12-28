'use client';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { Sparkles, Text } from '@react-three/drei';
import { hubRouteForHearth } from '@/lib/skyscraper/tower-directory';
import { texturePath } from '@/lib/textures/catalog';
import EternalFlameBase from './EternalFlameBase';
import {
    useEternalFlameGalaxyTexture,
    galaxyCoverGeometry,
} from './EternalFlameGalaxy';
import {
    ETERNAL_FLAME_GALAXY_DISC,
    ETERNAL_FLAME_GALAXY_PLATE,
} from '@/lib/skyscraper/eternal-flame-galaxy';
import {
    ETERNAL_FLAME_ORB_REPEAT,
    ETERNAL_FLAME_ORB_WRAP_FILE,
    ETERNAL_FLAME_ORB_WRAP_ID,
    ETERNAL_FLAME_RINGS,
    eternalFlameOrbOffset,
    scaleEternalFlameRingUvs,
} from '@/lib/skyscraper/eternal-flame-rings';

const [ARCH_RING, GYRO_RING, GYRO2_RING] = ETERNAL_FLAME_RINGS;

// Twin flame (Merlin approved): ground hearth at spawn and crown
// hearth Floor 99 share this design. Hub portal lives INSIDE the
// flame: tap flame orb OR gyroscopic ring -> hub. Golden centre
// + ring wear the eternal-flame-golden universe wrap (catalog),
// mirrored every edge, light animated across the wrap. The ring
// spins gyroscopically around the centre — same motion family
// as the Mars 2 orb spaceship ring. HUB letters wear the same
// golden glow, distance-readable like the god-planet names
// (letters grow with camera distance, capped). Dec 28 2026:
// the AREA graphic (backdrop disc + letters backing plate) is
// Merlin's galaxy nebula video, ONE shared load for both
// hearths (EternalFlameGalaxy); flame + base wrap untouched.
// Dec 28 2026 (rings): every ring around the flame — portal
// arch + both gyros — wears the SAME graphic as the orb, from
// the one shared texture instance loaded below (one load),
// mirrored every edge, ring UVs scaled to orb graphic density
// (lib/skyscraper/eternal-flame-rings) so the wrap reads as
// the orb's graphic instead of smearing into gold streaks.
// One texture = one animated offset: ring flow matches the
// flame's flow in phase, always.
export default function EternalFlame({ position, scale = 1, label = 'HUB', hearth = 'ground', onActivate = null, riseT = 0 }) {
    const coreRef = useRef();
    const archRef = useRef();
    const ringRef = useRef();
    const ring2Ref = useRef();
    const lettersRef = useRef();
    const wrapUrl = texturePath(ETERNAL_FLAME_ORB_WRAP_ID);
    const wrapTex = useLoader(THREE.TextureLoader, wrapUrl || ETERNAL_FLAME_ORB_WRAP_FILE);
    const tex = useMemo(() => {
        const t = wrapTex.clone();
        t.wrapS = THREE.MirroredRepeatWrapping;
        t.wrapT = THREE.MirroredRepeatWrapping;
        t.repeat.set(ETERNAL_FLAME_ORB_REPEAT[0], ETERNAL_FLAME_ORB_REPEAT[1]);
        t.needsUpdate = true;
        return t;
    }, [wrapTex]);
    // Galaxy area video (Merlin Dec 28 2026): ONE load instance
    // shared by both hearths and both area surfaces (backdrop
    // disc + HUB letters plate); null until it can play / if it
    // fails, and the plain fallback stands. Geometry UVs carry
    // each surface's cover-crop so the shared texture is never
    // stretched. Flame + base wrap below are untouched.
    const galaxyTex = useEternalFlameGalaxyTexture();
    const galaxyDiscGeo = useMemo(
        () => galaxyCoverGeometry(
            new THREE.CircleGeometry(ETERNAL_FLAME_GALAXY_DISC.radius, 48), 1),
        []);
    const galaxyPlateGeo = useMemo(
        () => galaxyCoverGeometry(
            new THREE.PlaneGeometry(
                ETERNAL_FLAME_GALAXY_PLATE.width,
                ETERNAL_FLAME_GALAXY_PLATE.height),
            ETERNAL_FLAME_GALAXY_PLATE.width / ETERNAL_FLAME_GALAXY_PLATE.height),
        []);
    useFrame(({ clock, camera }) => {
        const t = clock.elapsedTime;
        // Animated light travelling across the mirrored wrap.
        // One shared texture: this single offset flows across
        // orb and rings together, in phase.
        const [flowX, flowY] = eternalFlameOrbOffset(t);
        tex.offset.set(flowX, flowY);
        if (coreRef.current) {
            coreRef.current.scale.setScalar(1 + Math.sin(t * 4) * 0.1);
            coreRef.current.rotation.y = t * 0.35;
        }
        if (archRef.current) archRef.current.material.opacity = 0.55 + Math.sin(t * 2.4) * 0.25;
        // Gyroscopic ring: precessing spin around the centre.
        if (ringRef.current) {
            ringRef.current.rotation.y = t * 0.9;
            ringRef.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.7) * 0.55;
            ringRef.current.rotation.z = Math.cos(t * 0.53) * 0.4;
        }
        if (ring2Ref.current) {
            ring2Ref.current.rotation.y = -t * 0.62;
            ring2Ref.current.rotation.x = Math.PI / 1.7 + Math.cos(t * 0.61) * 0.5;
        }
        // Distance-readable HUB letters (god-planet name law).
        if (lettersRef.current && position) {
            const d = camera.position.distanceTo(new THREE.Vector3(position[0], position[1] + 11, position[2]));
            const s = Math.max(1, Math.min(3.2, d / 55));
            lettersRef.current.scale.setScalar(s);
        }
    });
    // Click gyro orb/ring -> Eternal Flame cutscene (walk,
    // sorcerer, orb rises, black-hole suck to hub). No handler
    // wired = direct transport fallback — never a dead flame.
    const enterHub = (e) => {
        e.stopPropagation();
        if (onActivate) onActivate(hearth);
        else window.location.assign(hubRouteForHearth(hearth));
    };
    return (
        <group position={position} scale={scale}>
            {/* Dec 28 2026: base/plinth wears the flame graphic
                wrap flowing downward (EternalFlameBase); the
                flame itself below is untouched. */}
            <EternalFlameBase />
            {/* Galaxy backdrop disc: the flame AREA graphic,
                behind orb/rings/letters. Plain dark disc until
                the shared video can play (and if it fails). */}
            <mesh
                key={galaxyTex ? 'galaxy' : 'plain'}
                geometry={galaxyDiscGeo}
                position={ETERNAL_FLAME_GALAXY_DISC.position}
            >
                {galaxyTex ? (
                    <meshBasicMaterial map={galaxyTex} toneMapped={false} side={THREE.DoubleSide} />
                ) : (
                    <meshBasicMaterial color={ETERNAL_FLAME_GALAXY_DISC.plainColor} side={THREE.DoubleSide} />
                )}
            </mesh>
            <Sparkles position={[0, 8, 0]} count={150} scale={[4, 8, 4]} size={8} speed={3} color="#ffaa00" opacity={0.8} />
            <Sparkles position={[0, 9, 0]} count={100} scale={[2, 6, 2]} size={5} speed={4} color="#ff3300" opacity={0.9} />
            {/* Cutscene: orb + gyro rings RISE out of the flame */}
            <group position={[0, Math.max(0, Math.min(1, riseT)) * 7.5, 0]}>
            {/* Portal arch inside the flame core — orb graphic
                wrap, shared texture, opacity still pulses */}
            <mesh ref={archRef} position={[0, 6.4, 0]} onPointerDown={enterHub}>
                <torusGeometry args={[1.9, 0.22, 12, 40]} onUpdate={(g) => scaleEternalFlameRingUvs(g, ARCH_RING)} />
                <meshStandardMaterial map={tex} emissive="#ffaa00" emissiveMap={tex} emissiveIntensity={1.15} transparent opacity={0.7} roughness={0.25} metalness={0.35} />
            </mesh>
            {/* Golden centre orb in the universe wrap — tap -> hub */}
            <mesh ref={coreRef} position={[0, 6, 0]} onPointerDown={enterHub}>
                <sphereGeometry args={[1.5, 32, 32]} />
                <meshStandardMaterial map={tex} emissive="#ffaa00" emissiveMap={tex} emissiveIntensity={1.15} transparent opacity={0.96} roughness={0.25} metalness={0.35} />
            </mesh>
            {/* Gyroscopic rings in the orb's own wrap — same
                shared texture, same emissive/material as the
                orb, UVs at orb density — tap -> hub */}
            <mesh ref={ringRef} position={[0, 6, 0]} onPointerDown={enterHub}>
                <torusGeometry args={[2.9, 0.17, 12, 64]} onUpdate={(g) => scaleEternalFlameRingUvs(g, GYRO_RING)} />
                <meshStandardMaterial map={tex} emissive="#ffaa00" emissiveMap={tex} emissiveIntensity={1.15} roughness={0.25} metalness={0.35} />
            </mesh>
            <mesh ref={ring2Ref} position={[0, 6, 0]} onPointerDown={enterHub}>
                <torusGeometry args={[3.5, 0.09, 10, 64]} onUpdate={(g) => scaleEternalFlameRingUvs(g, GYRO2_RING)} />
                <meshStandardMaterial map={tex} emissive="#ffaa00" emissiveMap={tex} emissiveIntensity={1.15} roughness={0.25} metalness={0.35} />
            </mesh>
            {/* Generous tap target over orb + rings */}
            <mesh position={[0, 6, 0]} onPointerDown={enterHub}>
                <sphereGeometry args={[3.8, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            </group>
            {/* HUB letters: golden wrap glow, distance-readable */}
            <group ref={lettersRef} position={[0, 11.2, 0]}>
                <Text font="/fonts/DejaVuSans.ttf" fontSize={1.7} color="#ffd76a" anchorX="center" anchorY="middle"
                    outlineWidth={0.06} outlineColor="#7a4a00" onPointerDown={enterHub}>
                    {label}
                </Text>
                {/* Letters backing plate: galaxy area video
                    replaces the golden wrap here; golden plate
                    is the plain fallback until the video plays. */}
                <mesh
                    key={galaxyTex ? 'galaxy' : 'plain'}
                    geometry={galaxyPlateGeo}
                    position={[0, 0, -0.3]}
                >
                    {galaxyTex ? (
                        <meshBasicMaterial map={galaxyTex} toneMapped={false} transparent opacity={0.95} depthWrite={false} />
                    ) : (
                        <meshBasicMaterial map={tex} transparent opacity={0.35} depthWrite={false} />
                    )}
                </mesh>
            </group>
            <pointLight position={[0, 8, 0]} color="#ffaa00" intensity={70} distance={46} decay={1.8} />
        </group>
    );
}
