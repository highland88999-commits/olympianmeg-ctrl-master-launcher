'use client';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useMemo } from 'react';
import { texturePath } from '@/lib/textures/catalog';
import FrameBorderWrap from './FrameBorderWrap'; // Dec 28 all-frames blue border

export default function Elevator({ currentFloor, animState, setAnimState, isMobile, doorOpenRef }) {
    const doorL = useRef(); const doorR = useRef(); const rearL = useRef(); const rearR = useRef();
    const buttonRef = useRef(); const labelRef = useRef();
    const wrapUrl = texturePath('eternal-flame-golden');
    // Rest of the elevator (Merlin Dec 21): every surface
    // catalog-wrapped, mirrored, glowing, semi-transparent
    // material only — you do NOT see floors pass.
    const shellUrl = texturePath('kit-metal-floor-brushed-dark');
    const wrapTex = useLoader(THREE.TextureLoader, wrapUrl || '/textures/eternal-flame/eternal-flame-golden.webp');
    const tex = useMemo(() => {
        const t = wrapTex.clone();
        t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping;
        t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t;
    }, [wrapTex]);
    const shellRaw = useLoader(THREE.TextureLoader, shellUrl || '/textures/blade-runner/kit/kit-metal-floor-brushed-dark.jpg');
    const shellTex = useMemo(() => {
        const t = shellRaw.clone();
        t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping;
        t.repeat.set(3, 3); t.needsUpdate = true; return t;
    }, [shellRaw]);
    const doorTex = useMemo(() => {
        const t = shellRaw.clone();
        t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping;
        t.repeat.set(1, 1.5); t.needsUpdate = true; return t;
    }, [shellRaw]);
    useFrame(({ clock, camera }) => {
        const t = clock.elapsedTime;
        tex.offset.set((t * 0.05) % 1, (t * 0.03) % 1); // animated light on the wrap
        shellTex.offset.set((t * 0.02) % 1, (t * 0.012) % 1);
        doorTex.offset.set((t * 0.03) % 1, 0);
        if (buttonRef.current) {
            buttonRef.current.material.emissiveIntensity = 1.6 + Math.sin(t * 3.2) * 0.7;
            const s = 1 + Math.sin(t * 3.2) * 0.05;
            buttonRef.current.scale.set(s, s, 1);
        }
        if (labelRef.current) {
            const d = camera.position.distanceTo(new THREE.Vector3(3, 2.6, 6.1));
            labelRef.current.scale.setScalar(Math.max(1, Math.min(2.6, d / 28)));
        }
        const open = doorOpenRef ? doorOpenRef.current : 0;
        if (doorL.current) doorL.current.position.x = -1.6 - open * 2.6;
        if (doorR.current) doorR.current.position.x = 1.6 + open * 2.6;
        if (rearL.current) rearL.current.position.x = -1.6 - open * 2.6;
        if (rearR.current) rearR.current.position.x = 1.6 + open * 2.6;
    });
    const triggerElevator = (e) => {
        e.stopPropagation();
        if (animState === 'FREE_ROAM' && e.distance < 25) {
            // Scene first: character walks up, right hand
            // presses, doors open, enters — then the menu.
            setAnimState('ELEVATOR_SCENE');
        }
    };

    if (currentFloor === 0) return null;

    return (
        // No more position-y math. The elevator is always at ground zero of the pocket universe.
        <group>
            {/* Every surface catalog-wrapped (mirrored, glow),
                semi-transparent material only — no seeing
                floors pass. */}
            <mesh position={[0, 8, 0]} visible={animState === 'FREE_ROAM' || animState === 'ELEVATOR_MOVING'}>
                <boxGeometry args={[12, 16, 12]} />
                <meshStandardMaterial map={shellTex} emissiveMap={shellTex}
                    color="#9fd8e8" emissive="#0e4a5a" emissiveIntensity={0.85}
                    metalness={0.55} roughness={0.22} transparent opacity={0.62}
                    side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            {/* Interior shell: floor, ceiling, side walls,
                frame posts — same semi-transparent wrap. */}
            {(animState === 'ELEVATOR_SCENE' || animState === 'PULLING_IN' || animState === 'UI_ACTIVE') && (<>
                <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}><planeGeometry args={[11.8, 11.8]} />
                    <meshStandardMaterial map={shellTex} emissiveMap={shellTex} color="#9fd8e8" emissive="#0e4a5a" emissiveIntensity={0.7} metalness={0.5} roughness={0.3} transparent opacity={0.78} side={THREE.DoubleSide} /></mesh>
                <mesh rotation-x={Math.PI / 2} position={[0, 7.8, 0]}><planeGeometry args={[11.8, 11.8]} />
                    <meshStandardMaterial map={shellTex} emissiveMap={shellTex} color="#9fd8e8" emissive="#0e4a5a" emissiveIntensity={0.7} metalness={0.5} roughness={0.3} transparent opacity={0.62} side={THREE.DoubleSide} depthWrite={false} /></mesh>
                {[-5.9, 5.9].map((x) => (
                    <mesh key={x} position={[x, 3.9, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[11.8, 7.8]} />
                        <meshStandardMaterial map={shellTex} emissiveMap={shellTex} color="#9fd8e8" emissive="#0e4a5a" emissiveIntensity={0.7} metalness={0.5} roughness={0.3} transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} /></mesh>
                ))}
                {[[-5.9, -5.9], [5.9, -5.9], [-5.9, 5.9], [5.9, 5.9]].map(([x, z]) => (
                    <mesh key={`${x},${z}`} position={[x, 3.9, z]}><boxGeometry args={[0.35, 7.8, 0.35]} />
                        <meshStandardMaterial map={doorTex} emissiveMap={doorTex} color="#b8f6ff" emissive="#00f0ff" emissiveIntensity={0.9} metalness={0.7} roughness={0.2} transparent opacity={0.8} /></mesh>
                ))}
            </>)}
            {/* Doors: slide apart as the scene's press lands */}
            {(animState === 'ELEVATOR_SCENE' || animState === 'PULLING_IN' || animState === 'UI_ACTIVE') && (<>
                <mesh ref={doorL} position={[-1.6, 2.2, 6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial map={doorTex} emissiveMap={doorTex} color="#9fd8e8" metalness={0.7} roughness={0.2} emissive="#00f0ff" emissiveIntensity={0.55} transparent opacity={0.78} /></mesh>
                <mesh ref={doorR} position={[1.6, 2.2, 6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial map={doorTex} emissiveMap={doorTex} color="#9fd8e8" metalness={0.7} roughness={0.2} emissive="#00f0ff" emissiveIntensity={0.55} transparent opacity={0.78} /></mesh>
                {/* Rear doors: arrival exits north, facing the portal */}
                <mesh ref={rearL} position={[-1.6, 2.2, -6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial map={doorTex} emissiveMap={doorTex} color="#9fd8e8" metalness={0.7} roughness={0.2} emissive="#00f0ff" emissiveIntensity={0.55} transparent opacity={0.78} /></mesh>
                <mesh ref={rearR} position={[1.6, 2.2, -6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial map={doorTex} emissiveMap={doorTex} color="#9fd8e8" metalness={0.7} roughness={0.2} emissive="#00f0ff" emissiveIntensity={0.55} transparent opacity={0.78} /></mesh>
                {/* Blue border wrap door frames (Merlin Dec 28
                    2026, all frames): front + rear, centre axis
                    out, threshold clear. */}
                <group position={[0, 2.2, 6.12]}>
                    <FrameBorderWrap width={6.4} height={4.4} border={0.3} bottom={false} z={0.02} />
                </group>
                <group position={[0, 2.2, -6.12]} rotation={[0, Math.PI, 0]}>
                    <FrameBorderWrap width={6.4} height={4.4} border={0.3} bottom={false} z={0.02} />
                </group>
            </>)}
            {/* Call Button - Flashes green instantly upon clicking */}
            <mesh ref={buttonRef} position={[3, 1.2, 6.05]} onClick={triggerElevator}>
                <boxGeometry args={[1.2, 1.6, 0.25]} />
                {/* Universe wrap, same golden effect as the flame */}
                <meshStandardMaterial map={tex} emissiveMap={tex}
                    color={animState === 'FREE_ROAM' ? '#ffd76a' : '#39ff14'}
                    emissive={animState === 'FREE_ROAM' ? '#ffaa00' : '#39ff14'} emissiveIntensity={2} />
            </mesh>
            <pointLight position={[3, 1.6, 7.2]} color="#ffaa00" intensity={1.2} distance={9} />
            {/* Call label — the old button was a bare red square
                with no word on it and no way to know it was the
                elevator. Local font rule: every drei Text names
                the local font. */}
            <group ref={labelRef} position={[3, 2.6, 6.1]}>
                <Text fontSize={0.6} color="#ffd76a" font="/fonts/DejaVuSans.ttf" anchorX="center" anchorY="middle"
                    outlineWidth={0.03} outlineColor="#7a4a00">ELEVATOR</Text>
            </group>
        </group>
    );
}
