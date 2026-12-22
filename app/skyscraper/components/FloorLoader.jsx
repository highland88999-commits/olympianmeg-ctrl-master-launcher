'use client';
import React, { useState, useEffect, Suspense } from 'react';
import TowerHall from './TowerHall';

// Phase 2: themed lazy hall shells (TowerHall), ONE hall at a
// time. Legacy floors 1-3 keep scenes; Floor 4 DOM overlay;
// 99 crown flame; 100 Miles' Planet. Portal-out only.
export default function FloorLoader({ currentFloor, setCurrentFloor, isMobile, onFlameActivate = null, flameRiseT = 0 }) {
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
    if (!legacy || hasError) return (
        <Suspense fallback={null}><TowerHall key={currentFloor} floorNum={currentFloor} onFlameActivate={onFlameActivate} flameRiseT={flameRiseT} /></Suspense>
    );
    if (!FloorComponent) return null;
    return <FloorComponent elevation={0} isMobile={isMobile} setCurrentFloor={setCurrentFloor} />;
}
