'use client';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { Sparkles, Text } from '@react-three/drei';
import { hubRouteForHearth } from '@/lib/skyscraper/tower-directory';
import { texturePath } from '@/lib/textures/catalog';

// Twin flame (Merlin approved): ground hearth at spawn and crown
// hearth Floor 99 share this design. Hub portal lives INSIDE the
// flame: tap flame orb OR gyroscopic ring -> hub. Golden centre
// + ring wear the eternal-flame-golden universe wrap (catalog),
// mirrored every edge, light animated across the wrap. The ring
// spins gyroscopically around the centre — same motion family
// as the Mars 2 orb spaceship ring. HUB letters wear the same
// golden glow, distance-readable like the god-planet names
// (letters grow with camera distance, capped).
export default function EternalFlame({ position, scale = 1, label = 'HUB', hearth = 'ground', onActivate = null, riseT = 0 }) {
    const coreRef = useRef();
    const archRef = useRef();
    const ringRef = useRef();
    const ring2Ref = useRef();
    const lettersRef = useRef();
    const wrapUrl = texturePath('eternal-flame-golden');
    const wrapTex = useLoader(THREE.TextureLoader, wrapUrl || '/textures/eternal-flame/eternal-flame-golden.webp');
    const tex = useMemo(() => {
        const t = wrapTex.clone();
        t.wrapS = THREE.MirroredRepeatWrapping;
        t.wrapT = THREE.MirroredRepeatWrapping;
        t.repeat.set(2, 2);
        t.needsUpdate = true;
        return t;
    }, [wrapTex]);
    useFrame(({ clock, camera }) => {
        const t = clock.elapsedTime;
        // Animated light travelling across the mirrored wrap.
        tex.offset.set((t * 0.03) % 1, (t * 0.017) % 1);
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
            <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[3, 4, 4, 8]} />
                <meshStandardMaterial color="#0a0a0a" metalness={0.9} roughness={0.1} />
            </mesh>
            <mesh position={[0, 4.5, 0]}>
                <cylinderGeometry args={[2.5, 3, 1, 8]} />
                <meshStandardMaterial color="#111111" metalness={0.8} roughness={0.4} />
            </mesh>
            <Sparkles position={[0, 8, 0]} count={150} scale={[4, 8, 4]} size={8} speed={3} color="#ffaa00" opacity={0.8} />
            <Sparkles position={[0, 9, 0]} count={100} scale={[2, 6, 2]} size={5} speed={4} color="#ff3300" opacity={0.9} />
            {/* Cutscene: orb + gyro rings RISE out of the flame */}
            <group position={[0, Math.max(0, Math.min(1, riseT)) * 7.5, 0]}>
            {/* Portal arch inside the flame core */}
            <mesh ref={archRef} position={[0, 6.4, 0]} onPointerDown={enterHub}>
                <torusGeometry args={[1.9, 0.22, 12, 40]} />
                <meshBasicMaterial color="#ffd700" transparent opacity={0.7} />
            </mesh>
            {/* Golden centre orb in the universe wrap — tap -> hub */}
            <mesh ref={coreRef} position={[0, 6, 0]} onPointerDown={enterHub}>
                <sphereGeometry args={[1.5, 32, 32]} />
                <meshStandardMaterial map={tex} emissive="#ffaa00" emissiveMap={tex} emissiveIntensity={1.15} transparent opacity={0.96} roughness={0.25} metalness={0.35} />
            </mesh>
            {/* Gyroscopic rings in the same wrap — tap -> hub */}
            <mesh ref={ringRef} position={[0, 6, 0]} onPointerDown={enterHub}>
                <torusGeometry args={[2.9, 0.17, 12, 64]} />
                <meshStandardMaterial map={tex} emissive="#ffd76a" emissiveMap={tex} emissiveIntensity={1.3} roughness={0.2} metalness={0.6} />
            </mesh>
            <mesh ref={ring2Ref} position={[0, 6, 0]} onPointerDown={enterHub}>
                <torusGeometry args={[3.5, 0.09, 10, 64]} />
                <meshStandardMaterial map={tex} emissive="#ffaa00" emissiveMap={tex} emissiveIntensity={1.0} roughness={0.25} metalness={0.55} />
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
                <mesh position={[0, 0, -0.3]}>
                    <planeGeometry args={[4.6, 1.9]} />
                    <meshBasicMaterial map={tex} transparent opacity={0.35} depthWrite={false} />
                </mesh>
            </group>
            <pointLight position={[0, 8, 0]} color="#ffaa00" intensity={70} distance={46} decay={1.8} />
        </group>
    );
}
