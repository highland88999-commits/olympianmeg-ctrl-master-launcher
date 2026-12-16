'use client';

// PlanetRealmContent — a hub planet's seeded surface as in-Canvas
// content. The Mars realm's scene composition is fully
// profile-driven, so a planet realm is that composition fed a planet
// profile; Mars's own door stays byte-untouched.
//
// Dec 16 2026 seed-planet upgrade (Merlin's Venus/Saturn footage):
// the seven raw-seed planets (Venus, Saturn, Neptune, Uranus,
// Tempest, Vesta, Mercury) inherit the shared upgrade — endless
// region-streamed skin + solid dressing (PlanetLandscape), endless
// re-anchoring fauna (PlanetCreatures), solid trees/rocks/animals
// for the walker, and walking on the skin height the eye sees.
// Jupiter 1 is excluded by Merlin's word: it keeps the regional
// layer without dressing/collision/identity. Earth 2 / Mars 2 /
// Jupiter 2 are other doors entirely. Mars 1 mounts none of this.
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MarsRealmContent } from '@/components/mars/MarsScene';
import PlanetLandscape from '@/components/planets/PlanetLandscape';
import PlanetCreatures from '@/components/planets/PlanetCreatures';
import { getLandscape } from '@/lib/planets/landscape';
import {
  isUpgradedSeedWorld, collidersNear, resolveCollision,
} from '@/lib/planets/seed-world';

function CameraGroundTracker({ posRef, mode }) {
  const { camera } = useThree();
  const acc = useRef(0);
  useFrame((_, dt) => {
    if (!posRef) return;
    acc.current += dt;
    if (acc.current < 0.12) return;
    acc.current = 0;
    if (mode === 'orbit') {
      posRef.current = { x: 10, z: 26 };
    } else {
      posRef.current = { x: camera.position.x, z: camera.position.z };
    }
  });
  return null;
}

export function PlanetRealmContent({ profile, timeOfDay, mode, inputRef, focusReq, onSelect, selectedId, posRef, horseRef = null }) {
  const regional = profile.planetKey !== 'mars';
  const upgraded = isUpgradedSeedWorld(profile.planetKey);
  const animalCollidersRef = useRef([]);
  const landscape = useMemo(
    () => (upgraded ? getLandscape(profile) : null), [profile, upgraded],
  );

  // Solid world: dressing scatter (same list the renderer draws,
  // basin-filtered the same way) + this scene's ground fauna +
  // regional fauna, resolved by the shared law. Small rocks under
  // 0.5 m carry walkOver and never block.
  const collidersAt = useMemo(() => {
    if (!upgraded) return null;
    return (x, z, sceneAnimals = []) => {
      const dressing = collidersNear(profile.seed, x, z)
        .filter((it) => !profile.basins.some(
          (b) => Math.hypot(it.x - b.x, it.z - b.z) < b.radius * 0.85,
        ));
      const animals = [...sceneAnimals, ...animalCollidersRef.current]
        .filter((a) => a && Math.hypot(a.x - x, a.z - z) < 8);
      return resolveCollision(x, z, [...dressing, ...animals]);
    };
  }, [profile, upgraded]);

  const groundHeightAt = useMemo(
    () => (landscape ? (x, z) => landscape.heightAt(x, z) : null),
    [landscape],
  );

  return (
    <>
      <MarsRealmContent
        profile={profile}
        timeOfDay={timeOfDay}
        mode={mode}
        inputRef={inputRef}
        focusReq={focusReq}
        onSelect={onSelect}
        selectedId={selectedId}
        collidersAt={collidersAt}
        groundHeightAt={groundHeightAt}
        horseRef={horseRef}
      />
      {regional && <PlanetLandscape profile={profile} dressing={upgraded} />}
      {regional && (
        <PlanetCreatures
          profile={profile}
          upgraded={upgraded}
          animalCollidersRef={upgraded ? animalCollidersRef : null}
        />
      )}
      {posRef && <CameraGroundTracker posRef={posRef} mode={mode} />}
    </>
  );
}
