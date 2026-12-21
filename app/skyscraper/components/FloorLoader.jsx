'use client';
import React, { useState, useEffect } from 'react';
import { Text } from '@react-three/drei';
import EternalFlame from './EternalFlame';
import { floorName, roomsOnFloor, isUnderConstruction } from '@/lib/skyscraper/tower-directory';

// Phase 1 halls are light shells only: name, portal frames for
// this floor's rooms, directory orb (DOM) does GO/RIDE. The
// tower never embeds 336 worlds in one scene (memory law).
// Legacy floors 1-3 keep their scenes; Floor 4 DOM overlay;
// Floor 99 crown flame; Floor 100 Miles' Planet shell.
function HallShell({ floorNum }) {
    const rooms = roomsOnFloor(floorNum).slice(0, 12);
    const name = floorName(floorNum);
    return (
        <group>
            <mesh rotation-x={-Math.PI / 2} position-y={0}>
                <planeGeometry args={[60, 60]} />
                <meshStandardMaterial color="#07070d" roughness={0.85} />
            </mesh>
            <gridHelper args={[60, 20, 0xffaa00, 0x221100]} position={[0, 0.05, 0]} />
            <Text font="/fonts/DejaVuSans.ttf" position={[0, 9, -24]} fontSize={3.2} color="#ffd700" anchorX="center">
                {floorNum === 100 ? "MILES' PLANET" : `FLOOR ${floorNum}`}
            </Text>
            <Text font="/fonts/DejaVuSans.ttf" position={[0, 5.8, -24]} fontSize={1.7} color="#00ffff" anchorX="center">
                {name.toUpperCase()}
            </Text>
            <Text font="/fonts/DejaVuSans.ttf" position={[0, 3.6, -24]} fontSize={1.05} color="#88a0b5" anchorX="center">
                {floorNum === 100 ? 'TOP FLOOR · INHERITANCE FLOOR · CONTENT BY MERLIN'
                    : isUnderConstruction(floorNum) ? 'UNDER CONSTRUCTION · DIRECTORY STILL WORKS'
                    : 'OPEN DIRECTORY · GO FAST-TRAVELS · RIDE JOURNEYS'}
            </Text>
            {rooms.map((r, i) => {
                const x = -22 + (i % 6) * 8.8;
                const z = -14 + Math.floor(i / 6) * 12;
                return (
                    <group key={r.route} position={[x, 0, z]}
                        onPointerDown={(e) => { e.stopPropagation(); window.location.assign(r.route); }}>
                        <mesh position={[0, 3.4, 0]}>
                            <torusGeometry args={[2.6, 0.18, 10, 36]} />
                            <meshBasicMaterial color="#00ffff" transparent opacity={0.75} />
                        </mesh>
                        <Text font="/fonts/DejaVuSans.ttf" position={[0, 7.2, 0]} fontSize={0.85} color="#ffffff" anchorX="center" maxWidth={8}>
                            {r.name.toUpperCase()}
                        </Text>
                    </group>
                );
            })}
            {floorNum === 99 && <EternalFlame position={[0, 0, -8]} scale={1.35} label="HUB" />}
        </group>
    );
}

export default function FloorLoader({ currentFloor, setCurrentFloor, isMobile }) {
    const [FloorComponent, setFloorComponent] = useState(null);
    const [hasError, setHasError] = useState(false);
    const legacy = [1, 2, 3].includes(currentFloor);

    useEffect(() => {
        if (!legacy) return;
        let isMounted = true;
        setFloorComponent(null); setHasError(false);
        import(`./Floor${currentFloor}`)
            .then((m) => { if (isMounted) setFloorComponent(() => m.default); })
            .catch(() => { if (isMounted) setHasError(true); });
        return () => { isMounted = false; };
    }, [currentFloor, legacy]);

    if (currentFloor === 0 || currentFloor === 4) return null;
    if (!legacy) return <HallShell floorNum={currentFloor} />;
    if (hasError) return <HallShell floorNum={currentFloor} />;
    if (!FloorComponent) return null;
    return <FloorComponent elevation={0} isMobile={isMobile} setCurrentFloor={setCurrentFloor} />;
}
