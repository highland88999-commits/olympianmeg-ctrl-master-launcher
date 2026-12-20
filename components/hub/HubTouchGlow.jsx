'use client';
// HubTouchGlow — Merlin Dec 20: tapping anything in the hub
// (planet, satellite, moon, star, port, ship) gives a glow touch
// indicator: an expanding ring pulse at the touched point plus a
// selected glow that stays until the next tap. Any hub click
// handler dispatches window 'olympus:hub-touch' {x,y,z,color}.
import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';

export function dispatchHubTouch(point, color = '#7dd3fc') {
  if (typeof window === 'undefined' || !point) return;
  window.dispatchEvent(new CustomEvent('olympus:hub-touch', {
    detail: { x: point.x, y: point.y, z: point.z, color },
  }));
}

export default function HubTouchGlow() {
  const [touch, setTouch] = useState(null);
  const ringRef = useRef();
  const haloRef = useRef();
  const bornRef = useRef(0);
  useEffect(() => {
    const onTouch = (e) => {
      if (!e.detail) return;
      bornRef.current = performance.now();
      setTouch(e.detail);
    };
    window.addEventListener('olympus:hub-touch', onTouch);
    return () => window.removeEventListener('olympus:hub-touch', onTouch);
  }, []);
  useFrame(({ camera }) => {
    if (!touch) return;
    const age = (performance.now() - bornRef.current) / 1000;
    const dist = camera.position.distanceTo(new THREE.Vector3(touch.x, touch.y, touch.z));
    const base = Math.max(6, dist * 0.045);
    const ring = ringRef.current;
    if (ring) {
      const t = Math.min(1, age / 0.9);
      const s = base * (0.4 + t * 1.8);
      ring.scale.set(s, s, 1);
      if (ring.material) ring.material.opacity = 0.95 * (1 - t);
    }
    const halo = haloRef.current;
    if (halo) {
      const pulse = base * (1.15 + Math.sin(age * 4) * 0.12);
      halo.scale.set(pulse, pulse, 1);
      if (halo.material) halo.material.opacity = 0.55;
    }
  });
  if (!touch) return null;
  return (
    <Billboard position={[touch.x, touch.y, touch.z]}>
      <mesh ref={haloRef} renderOrder={30}>
        <ringGeometry args={[0.82, 1, 48]} />
        <meshBasicMaterial color={touch.color} transparent opacity={0.55} depthWrite={false} depthTest={false} fog={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ringRef} renderOrder={31}>
        <ringGeometry args={[0.9, 1, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} depthTest={false} fog={false} side={THREE.DoubleSide} />
      </mesh>
    </Billboard>
  );
}
