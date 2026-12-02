'use client';
import * as THREE from 'three';
import { useTexture, useVideoTexture } from '@react-three/drei';
import { AdaptivePOM } from './POMMaterial';
import CityViewWindow from './CityViewWindow';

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

// The portal used to swap its video for an iframe to `url` when
// the camera came within 20 m — but the target (valkyries) is
// dead (404), so the wall went black up close. The video loops
// now; the iframe is gone.
const Portal = ({ videoUrl, fallbackUrl, position, rotation, isMobile }) => {
    return (
        <group position={position} rotation={rotation}>
            <mesh>
                <planeGeometry args={[60, 60]} />
                {isMobile ? <StaticPoster url={fallbackUrl} /> : <VideoPoster url={videoUrl} />}
            </mesh>
        </group>
    );
};

const ExtShell = () => {
    const extTex = useTexture('/media/skyscraper/0s2n0h.png');
    extTex.wrapS = extTex.wrapT = THREE.RepeatWrapping; extTex.repeat.set(4, 4);
    return <meshBasicMaterial map={extTex} side={THREE.DoubleSide} />;
};

export default function Floor2({ elevation, isMobile }) {
    return (
        <group position-y={elevation}>
            <mesh position={[0, 30, 0]}>
                <boxGeometry args={[60.2, 60.2, 60.2]} />
                <ExtShell />
            </mesh>

            <mesh rotation-x={-Math.PI / 2}>
                <planeGeometry args={[60, 60]} />
                <AdaptivePOM isMobile={isMobile} imgUrl="/media/skyscraper/oxe2do.png" videoUrl="/media/skyscraper/mun0ip.mp4" scale={0.03} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} position-y={60}>
                <planeGeometry args={[60, 60]} />
                <AdaptivePOM isMobile={isMobile} imgUrl="/media/skyscraper/oxe2do.png" videoUrl="/media/skyscraper/mun0ip.mp4" scale={0.03} />
            </mesh>

            <Portal videoUrl="/media/skyscraper/jbl8mg.mp4" fallbackUrl="/media/skyscraper/fwv664.jpeg" position={[0, 30, -30]} rotation={[0, 0, 0]} isMobile={isMobile} />

            {/* CGI: the city far below, seen from inside the tower —
                the height you can feel. Portal wall (z=-30) untouched;
                windows hang on the side walls. */}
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
        </group>
    );
}
