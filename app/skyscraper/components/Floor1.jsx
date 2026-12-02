'use client';
import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useTexture, useVideoTexture, Text, Sparkles } from '@react-three/drei';
import { AdaptivePOM } from './POMMaterial';
import CityViewWindow from './CityViewWindow';

// OPTIMIZATION: Preload the heavy exterior texture so it caches before the user even reaches this floor
useTexture.preload('/media/skyscraper/0s2n0h.png');

const StaticPoster = ({ url }) => {
    const tex = useTexture(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    return <meshBasicMaterial map={tex} side={THREE.DoubleSide} />;
};

const VideoPoster = ({ url }) => {
    const tex = useVideoTexture(url, { muted: true, loop: true, playsInline: true });
    tex.colorSpace = THREE.SRGBColorSpace;
    return <meshBasicMaterial map={tex} side={THREE.DoubleSide} />;
};

// The portal used to swap its video for an iframe to `url` after
// 3 s — but the target (georgia-aquarium) is dead (402), so the
// wall went black. The video loops now; the iframe is gone.
const HoloPortal = ({ videoUrl, fallbackUrl, position, rotation, isMobile }) => {
    return (
        <group position={position} rotation={rotation}>
            <mesh>
                <planeGeometry args={[60, 60]} />
                {isMobile ? <StaticPoster url={fallbackUrl} /> : <VideoPoster url={videoUrl} />}
            </mesh>
        </group>
    );
};

const VortexExit = ({ onExit }) => {
    const ringRef = useRef();
    
    useFrame((state, delta) => {
        if (ringRef.current) {
            ringRef.current.rotation.z -= delta * 1.5;
        }
    });

    return (
        <group position={[0, 0, 29.9]} rotation={[0, Math.PI, 0]}>
            <mesh position={[0, 5, 0]}>
                <planeGeometry args={[12, 12]} />
                <meshBasicMaterial color="#000000" />
            </mesh>

            <group position={[0, 5, 0.2]}>
                <Sparkles count={200} scale={[10, 10, 2]} size={6} speed={1.5} color="#00ffff" opacity={0.8} />
                <Sparkles count={100} scale={[6, 6, 2]} size={4} speed={3} color="#39ff14" opacity={0.8} />
                <mesh ref={ringRef}>
                    <torusGeometry args={[3.5, 0.05, 16, 100]} />
                    <meshBasicMaterial color="#00ffff" transparent opacity={0.4} />
                </mesh>
            </group>

            <Text font="/fonts/DejaVuSans.ttf" 
                position={[0, 12.5, 0.3]} 
                fontSize={1.8} 
                color="#ff0000" 
                letterSpacing={0.2}
                anchorX="center" 
                anchorY="middle"
            >
                EXIT
                <meshBasicMaterial color="#ff0000" toneMapped={false} />
            </Text>

            <mesh position={[0, 5, 0.5]} onClick={(e) => { e.stopPropagation(); onExit(); }}>
                <planeGeometry args={[12, 12]} />
                <meshBasicMaterial transparent opacity={0} />
            </mesh>
        </group>
    );
};

const ExtShell = () => {
    const extTex = useTexture('/media/skyscraper/0s2n0h.png');
    extTex.wrapS = extTex.wrapT = THREE.RepeatWrapping; 
    extTex.repeat.set(4, 4);
    return <meshBasicMaterial map={extTex} side={THREE.DoubleSide} />;
};

export default function Floor1({ elevation, isMobile, setCurrentFloor }) {
    return (
        <group position-y={elevation}>
            <mesh position={[0, 30, 0]}>
                <boxGeometry args={[60.2, 60.2, 60.2]} />
                <ExtShell />
            </mesh>

            <mesh rotation-x={-Math.PI / 2}>
                <planeGeometry args={[60, 60]} />
                <AdaptivePOM isMobile={isMobile} imgUrl="/media/skyscraper/oxe2do.png" videoUrl="/media/skyscraper/4ab3h5.mp4" scale={0.03} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} position-y={60}>
                <planeGeometry args={[60, 60]} />
                <AdaptivePOM isMobile={isMobile} imgUrl="/media/skyscraper/oxe2do.png" videoUrl="/media/skyscraper/4ab3h5.mp4" scale={0.03} />
            </mesh>

            <HoloPortal 
                videoUrl="/media/skyscraper/aaqd8a.mp4" 
                fallbackUrl="/media/skyscraper/fwv664.jpeg" 
                position={[0, 30, -30]} 
                rotation={[0, 0, 0]} 
                isMobile={isMobile} 
            />

            {/* CGI: the city far below, seen from inside the tower —
                the height you can feel. Portal wall (z=-30) and exit
                (z=+30) untouched; windows hang on the side walls. */}
            <CityViewWindow position={[30.15, 16, 0]} rotation={[0, -Math.PI / 2, 0]} />
            <CityViewWindow position={[-30.15, 16, 0]} rotation={[0, Math.PI / 2, 0]} />
            {/* Warm light + props (Dec 2, 2026): the stone room was
                bare grey rock — two warm lanterns, a stone bench and
                a neon strip at the portal wall's base. Dark neon city
                + grey stone; nothing new imported. */}
            <pointLight position={[0, 12, 0]} color="#ffb36b" intensity={50} distance={60} decay={2} />
            <pointLight position={[0, 12, -20]} color="#ff9a3c" intensity={40} distance={50} decay={2} />
            <mesh position={[-24, 1, -24]}>
                <boxGeometry args={[10, 2, 3]} />
                <meshStandardMaterial color="#3a3a3f" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.6, -29.5]}>
                <boxGeometry args={[40, 0.3, 0.3]} />
                <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={2} />
            </mesh>

            <VortexExit onExit={() => setCurrentFloor(0)} />
        </group>
    );
}
