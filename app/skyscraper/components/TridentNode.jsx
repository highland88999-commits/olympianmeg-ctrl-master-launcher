'use client';
// Trident plaza node (Merlin Dec 28 2026): the gold trident
// planted in a gold-wrapped pedestal on its own plot in
// /skyscraper (east of Excalibur, south of the Omega Arch).
// The approved gold wavy graphic flows UPWARD over trident and
// pedestal alike; additive glow + sparkles, no new real light
// (Exterior light budget). Tap the trident (or pedestal/sign)
// -> walk / pick up / raise / slam / sparks cutscene -> the
// slam carries you to Atlantis 2.
import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import TridentModel, { useGoldWrapMaterial } from './TridentModel';
import SignText from './SignText';
import { TRIDENT_HALO, tridentFlowOffsetY } from '@/lib/skyscraper/trident-cutscene';

const TridentNode = memo(({ onActivate }) => {
    const pedestalMat = useGoldWrapMaterial([3, 2], 0.7);
    const tridentRef = useRef(null);
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        pedestalMat.userData.tex.offset.y = tridentFlowOffsetY(t);
        // Slow idle sway + bob so it reads alive from across the plaza.
        if (tridentRef.current) {
            tridentRef.current.rotation.z = Math.sin(t * 0.8) * 0.035;
            tridentRef.current.rotation.y = Math.sin(t * 0.35) * 0.4;
            tridentRef.current.position.y = 3.1 + Math.sin(t * 1.1) * 0.14;
        }
    });
    const tap = (e) => { e.stopPropagation(); onActivate?.(); };
    return (
        <group position={[0, 1, 0]} onPointerDown={tap}>
            <SignText billboard position={[0, 17.5, 0]} fontSize={1.9} color="#ffcf5e">
                {TRIDENT_HALO}
            </SignText>
            {/* Pedestal: stepped gold-wrapped drum the trident is planted in */}
            <mesh position={[0, 0.6, 0]} material={pedestalMat} dispose={null}>
                <cylinderGeometry args={[3.4, 4.1, 1.2, 36]} />
            </mesh>
            <mesh position={[0, 1.7, 0]} material={pedestalMat} dispose={null}>
                <cylinderGeometry args={[2.2, 2.9, 1.1, 36]} />
            </mesh>
            <mesh position={[0, 2.6, 0]} material={pedestalMat} dispose={null}>
                <cylinderGeometry args={[1.15, 1.7, 0.9, 32]} />
            </mesh>
            <group ref={tridentRef} position={[0, 3.1, 0]} scale={1.55}>
                <TridentModel glow={0.65} />
            </group>
            <Sparkles count={110} scale={[11, 20, 11]} size={6} color="#ffd76a" position={[0, 8, 0]} speed={1.6} />
            <Sparkles count={50} scale={[7, 12, 7]} size={4} color="#7df9ff" position={[0, 6, 0]} speed={1.1} />
        </group>
    );
});
TridentNode.displayName = 'TridentNode';
export default TridentNode;
