'use client';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, Text } from '@react-three/drei';
import { hubRouteForHearth } from '@/lib/skyscraper/tower-directory';

// Twin flame (Merlin approved): ground hearth at spawn and crown
// hearth Floor 99 share this design. Hub portal lives INSIDE the
// flame: glowing arch in the core, tap flame/HUB to enter.
// Never accidental walk-through — tap only, touch-glow pulse.
export default function EternalFlame({ position, scale = 1, label = 'HUB', hearth = 'ground' }) {
    const coreRef = useRef();
    const archRef = useRef();
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        if (coreRef.current) coreRef.current.scale.setScalar(1 + Math.sin(t * 4) * 0.1);
        if (archRef.current) archRef.current.material.opacity = 0.55 + Math.sin(t * 2.4) * 0.25;
    });
    const enterHub = (e) => { e.stopPropagation(); window.location.assign(hubRouteForHearth(hearth)); };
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
            {/* Portal arch inside the flame core */}
            <mesh ref={archRef} position={[0, 6.4, 0]} onPointerDown={enterHub}>
                <torusGeometry args={[1.9, 0.22, 12, 40]} />
                <meshBasicMaterial color="#ffd700" transparent opacity={0.7} />
            </mesh>
            <mesh ref={coreRef} position={[0, 6, 0]} onPointerDown={enterHub}>
                <sphereGeometry args={[1.5, 16, 16]} />
                <meshBasicMaterial color="#ffaa00" transparent opacity={0.85} />
            </mesh>
            <Text font="/fonts/DejaVuSans.ttf" position={[0, 11.2, 0]} fontSize={1.6} color="#ffd700" anchorX="center" onPointerDown={enterHub}>
                {label}
            </Text>
            <pointLight position={[0, 8, 0]} color="#ffaa00" intensity={1.5} distance={18} decay={2} />
        </group>
    );
}
