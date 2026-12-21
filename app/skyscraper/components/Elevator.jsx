'use client';
import * as THREE from 'three';
import { AdaptivePOM } from './POMMaterial';
import { Text } from '@react-three/drei';
import { useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useMemo } from 'react';
import { texturePath } from '@/lib/textures/catalog';

export default function Elevator({ currentFloor, animState, setAnimState, isMobile, doorOpenRef }) {
    const doorL = useRef(); const doorR = useRef(); const rearL = useRef(); const rearR = useRef();
    const buttonRef = useRef(); const labelRef = useRef();
    const wrapUrl = texturePath('eternal-flame-golden');
    const wrapTex = useLoader(THREE.TextureLoader, wrapUrl || '/textures/eternal-flame/eternal-flame-golden.webp');
    const tex = useMemo(() => {
        const t = wrapTex.clone();
        t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping;
        t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t;
    }, [wrapTex]);
    useFrame(({ clock, camera }) => {
        const t = clock.elapsedTime;
        tex.offset.set((t * 0.05) % 1, (t * 0.03) % 1); // animated light on the wrap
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
            {/* Elevator wrap — OPEN ITEM (camera+bike round): the
                elevator keeps its AdaptivePOM image/video; no
                entry in the texture database fits the
                Skyscraper's glass/neon theme, so no database
                wrap goes on here. */}
            {/* The Solid Exterior */}
            <mesh position={[0, 8, 0]} visible={animState === 'FREE_ROAM'}>
                <boxGeometry args={[12, 16, 12]} />
                <AdaptivePOM isMobile={isMobile} imgUrl="/media/skyscraper/oxe2do.png" videoUrl="/media/skyscraper/3iyk49.mp4" scale={0.04} />
            </mesh>
            
            {/* The Glass Warp State */}
            <mesh position={[0, 8, 0]} visible={animState === 'ELEVATOR_MOVING'}>
                <boxGeometry args={[11.9, 15.9, 11.9]} />
                <meshPhysicalMaterial color={0x00ffff} metalness={0.2} roughness={0.1} transmission={0.9} opacity={0.3} transparent side={THREE.DoubleSide} />
            </mesh>
            
            {/* Doors: slide apart as the scene's press lands */}
            {(animState === 'ELEVATOR_SCENE' || animState === 'PULLING_IN' || animState === 'UI_ACTIVE') && (<>
                <mesh ref={doorL} position={[-1.6, 2.2, 6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial color="#12303e" metalness={0.8} roughness={0.25} emissive="#00f0ff" emissiveIntensity={0.25} /></mesh>
                <mesh ref={doorR} position={[1.6, 2.2, 6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial color="#12303e" metalness={0.8} roughness={0.25} emissive="#00f0ff" emissiveIntensity={0.25} /></mesh>
                {/* Rear doors: arrival exits north, facing the portal */}
                <mesh ref={rearL} position={[-1.6, 2.2, -6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial color="#12303e" metalness={0.8} roughness={0.25} emissive="#00f0ff" emissiveIntensity={0.25} /></mesh>
                <mesh ref={rearR} position={[1.6, 2.2, -6.02]}><boxGeometry args={[3.2, 4.4, 0.18]} /><meshStandardMaterial color="#12303e" metalness={0.8} roughness={0.25} emissive="#00f0ff" emissiveIntensity={0.25} /></mesh>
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
