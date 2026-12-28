'use client';
// The Trident itself (Merlin Dec 28 2026), shared by the plaza
// node and the cutscene so they can never drift apart. Gold
// wavy graphic wrap (Merlin-approved) on shaft, prongs and
// collar, flowing UPWARD (texture.offset.y decreases — see
// lib/skyscraper/trident-cutscene), mirrored on every edge,
// emissive so it reads after dark, plus an additive gold glow
// sheath. Origin at the butt of the shaft; ~7.4 units tall.
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { TRIDENT_WRAP, tridentFlowOffsetY } from '@/lib/skyscraper/trident-cutscene';

export function useGoldWrapMaterial(repeat = [2, 3], emissiveIntensity = 0.85) {
    return useMemo(() => {
        const tex = new THREE.TextureLoader().load(TRIDENT_WRAP);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(repeat[0], repeat[1]);
        const mat = new THREE.MeshStandardMaterial({
            map: tex, emissive: '#ffffff', emissiveMap: tex,
            emissiveIntensity, roughness: 0.3, metalness: 0.55,
        });
        mat.userData.tex = tex;
        return mat;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}

const PRONGS = [
    { x: -0.62, len: 1.9 },
    { x: 0, len: 2.4 },
    { x: 0.62, len: 1.9 },
];

export default function TridentModel({ glow = 0.5, name = 'PORTAL_Trident' }) {
    const goldMat = useGoldWrapMaterial([2, 3], 0.85);
    const glowMat = useMemo(() => new THREE.MeshBasicMaterial({
        color: '#ffcf5e', transparent: true, opacity: 0.18,
        blending: THREE.AdditiveBlending, depthWrite: false,
        side: THREE.DoubleSide, fog: false,
    }), []);
    const glowRef = useRef(null);
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        // Upward flow of the approved gold graphic.
        goldMat.userData.tex.offset.y = tridentFlowOffsetY(t);
        glowMat.opacity = 0.1 + glow * 0.22 + Math.sin(t * 2.4) * 0.04;
        if (glowRef.current) {
            const s = 1 + glow * 0.5 + Math.sin(t * 2.4) * 0.06;
            glowRef.current.scale.set(s, 1, s);
        }
    });
    return (
        <group>
            {/* Shaft */}
            <mesh name={name} position={[0, 2.6, 0]} material={goldMat} dispose={null}>
                <cylinderGeometry args={[0.13, 0.17, 5.2, 16]} />
            </mesh>
            {/* Butt spike */}
            <mesh position={[0, -0.25, 0]} rotation={[Math.PI, 0, 0]} material={goldMat} dispose={null}>
                <coneGeometry args={[0.17, 0.55, 16]} />
            </mesh>
            {/* Collar rings */}
            {[0.7, 4.55].map((y) => (
                <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat} dispose={null}>
                    <torusGeometry args={[0.24, 0.09, 12, 28]} />
                </mesh>
            ))}
            {/* Crossbar joining the prongs */}
            <mesh position={[0, 5.15, 0]} rotation={[0, 0, Math.PI / 2]} material={goldMat} dispose={null}>
                <cylinderGeometry args={[0.11, 0.11, 1.5, 14]} />
            </mesh>
            {/* Three prongs with spear tips + barbs */}
            {PRONGS.map((p) => (
                <group key={p.x} position={[p.x, 5.15, 0]}>
                    <mesh position={[0, p.len / 2, 0]} material={goldMat} dispose={null}>
                        <cylinderGeometry args={[0.07, 0.1, p.len, 12]} />
                    </mesh>
                    <mesh position={[0, p.len + 0.28, 0]} material={goldMat} dispose={null}>
                        <coneGeometry args={[0.16, 0.6, 14]} />
                    </mesh>
                    <mesh position={[0, p.len - 0.18, 0]} rotation={[Math.PI, 0, 0]} material={goldMat} dispose={null}>
                        <coneGeometry args={[0.15, 0.34, 12]} />
                    </mesh>
                </group>
            ))}
            {/* Additive gold glow sheath (no new real light) */}
            <mesh ref={glowRef} position={[0, 3.4, 0]} material={glowMat} dispose={null}>
                <cylinderGeometry args={[0.42, 0.42, 7.6, 18, 1, true]} />
            </mesh>
        </group>
    );
}
