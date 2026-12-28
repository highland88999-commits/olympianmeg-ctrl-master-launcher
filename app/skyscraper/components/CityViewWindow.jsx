'use client';
import { useMemo } from 'react';
import { materialForSkyscraper } from '@/lib/skyscraper-cgi/textures.js';
import FrameBorderWrap from './FrameBorderWrap'; // Dec 28 all-frames blue border

// CGI (Nov 15, 2026): the tower interiors had no view out —
// four video-textured walls and no sense of the 480 m drop.
// A CityViewWindow hangs the night city far below on an interior
// wall: the street grid receding to a warm horizon haze, so the
// height can be felt from inside. The view is emissive (it glows
// like a lit city at night) and needs no new real light. Shared
// by Floor1, Floor2 and Floor3 so the three rooms match.
export default function CityViewWindow({ position = [0, 30, 0], rotation = [0, 0, 0], width = 40, height = 24 }) {
    const viewMat = useMemo(() => materialForSkyscraper('cityView', 'omega-tower-view', '#ffffff', {
        emissiveIntensity: 1.0,
    }), []);
    const barH = 0.8;
    const barV = 0.8;
    return (
        <group position={position} rotation={rotation}>
            <mesh material={viewMat} dispose={null}>
                <planeGeometry args={[width, height]} />
            </mesh>
            {/* Frame: Merlin's blue border wrap (Dec 28 2026,
                all frames), centre axis out, flush with the
                view edge — replaces the cyan-lit steel bars. */}
            <FrameBorderWrap width={width} height={height} border={barH} z={0.1} />
        </group>
    );
}
