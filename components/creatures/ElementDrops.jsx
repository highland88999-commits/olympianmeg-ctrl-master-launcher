'use client';
// components/creatures/ElementDrops.jsx — R3F wrapper for the
// universal element-drop field. Kill sites push
// { x, y, z, creatureId, boss } onto queueRef; shards appear where
// the creature fell and collect on walk-over into the backpack.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createElementDropField } from '@/lib/creatures/drop-field';

export function ElementDropsR3F({ planet, queueRef, getPlayerPos, onCollect }) {
  const group = useMemo(() => new THREE.Group(), []);
  const fieldRef = useRef(null);
  useEffect(() => {
    const field = createElementDropField(THREE, group, planet, onCollect);
    fieldRef.current = field;
    return () => { field.dispose(); fieldRef.current = null; };
  }, [group, planet, onCollect]);
  useFrame((_, dt) => {
    const field = fieldRef.current;
    if (!field) return;
    if (queueRef && queueRef.current && queueRef.current.length) {
      for (const q of queueRef.current.splice(0)) {
        field.spawn(q.x, q.y || 0, q.z, q.creatureId || '', !!q.boss);
      }
    }
    field.update(getPlayerPos ? getPlayerPos() : null, Math.min(dt || 0, 0.05));
  });
  return <primitive object={group} />;
}
