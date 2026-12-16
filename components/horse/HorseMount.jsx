'use client';
// components/horse/HorseMount.jsx — universal horse summon HUD +
// R3F figure (Merlin, Dec 16 2026). Circle orbs only (standing
// law): HORSE summons beside the rider, MOUNT steps on, the gait
// orb cycles walk/trot/gallop, OFF dismounts (horse waits), SEND
// recalls. Realm scenes read horseRef for speed/figure updates.
import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  createHorseState, horseSummon, horseMount, horseDismount,
  horseRecall, horseCycleGait, horseGaitLabel,
  buildHorseFigure, updateHorseFigure,
} from '@/lib/horse/figure';

export function useHorseMount() {
  const horseRef = useRef(null);
  if (!horseRef.current) horseRef.current = createHorseState();
  const [status, setStatus] = useState('none');
  const [gait, setGait] = useState(() => horseGaitLabel(horseRef.current));
  const sync = () => {
    setStatus(horseRef.current.status);
    setGait(horseGaitLabel(horseRef.current));
  };
  return {
    horseRef,
    status,
    gait,
    summon: () => { horseSummon(horseRef.current); sync(); },
    mount: () => { horseMount(horseRef.current); sync(); },
    dismount: () => { horseDismount(horseRef.current); sync(); },
    recall: () => { horseRecall(horseRef.current); sync(); },
    cycleGait: () => { horseCycleGait(horseRef.current); sync(); },
  };
}

/** Orb column. Caller owns placement via style (no-overlap law). */
export function HorseOrbs({ horse, accent = '#e8a35c', style }) {
  if (!horse) return null;
  const col = {
    position: 'absolute', display: 'flex', flexDirection: 'column',
    gap: 10, zIndex: 7, ...style,
  };
  if (horse.status === 'none') {
    return (
      <div style={col}>
        <OrbButton accent={accent} ariaLabel="Summon horse" onClick={horse.summon}>
          <OrbLabel>HORSE</OrbLabel>
        </OrbButton>
      </div>
    );
  }
  if (horse.status === 'waiting') {
    return (
      <div style={col}>
        <OrbButton accent={accent} active ariaLabel="Mount horse" onClick={horse.mount}>
          <OrbLabel>MOUNT</OrbLabel>
        </OrbButton>
        <OrbButton accent={accent} ariaLabel="Send horse away" onClick={horse.recall}>
          <OrbLabel>SEND</OrbLabel>
        </OrbButton>
      </div>
    );
  }
  return (
    <div style={col}>
      <OrbButton accent={accent} active
        ariaLabel={`Horse gait ${horse.gait} — tap to change speed`}
        onClick={horse.cycleGait}>
        <OrbLabel>{String(horse.gait).toUpperCase()}</OrbLabel>
      </OrbButton>
      <OrbButton accent={accent} ariaLabel="Dismount horse" onClick={horse.dismount}>
        <OrbLabel>OFF</OrbLabel>
      </OrbButton>
    </div>
  );
}

/** R3F horse figure. getPlayer() -> { x, y, z, yaw, speed } or
 *  null to hide (inside a building / in a vehicle / flying). */
export function HorseFigureR3F({ horseRef, getPlayer, coat }) {
  const fig = useMemo(() => buildHorseFigure(THREE, coat ? { coat } : {}), [coat]);
  useFrame((_, dt) => {
    const player = getPlayer ? getPlayer() : null;
    if (!player) { fig.visible = false; return; }
    updateHorseFigure(fig, horseRef.current, player, dt);
  });
  return <primitive object={fig} />;
}
