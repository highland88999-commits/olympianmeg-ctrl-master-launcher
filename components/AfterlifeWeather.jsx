// components/AfterlifeWeather.jsx — HEAVEN & HELL WEATHER
// renderer (Merlin, Dec 24 2026): "Add weather effects to all
// the heaven and hell scapes that reflect their description."
//
// The register (lib/afterlife/weather.js) says WHAT falls/rises/
// drifts in each realm and why; this component is the sky that
// performs it: one THREE.Points draw per layer, wearing the
// house particle graphics (lib/particles/sprites.js), seeded so
// every visitor's sky starts the same, riding with the walker
// (followRef, like the sun/moon discs) so the weather never
// ends at the home region's edge. Visual only — no damage, no
// mechanics, nothing charges. Reduced-motion walkers get the
// same sky at a crawl instead of a storm in the face.
//
// Mounted by DayNightRig when a scene passes weatherRealm, and
// directly by the Land of the Dead scene (each copy wears the
// weather of the realm it dropped from).
'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { weatherForRealm } from '@/lib/afterlife/weather';
import { getParticleTexture } from '@/lib/particles/sprites';

// mulberry32 — the house seeded generator (lib/day-night.js).
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFor(key, layerIndex) {
  let s = 0x5eED;
  const str = String(key || 'weather');
  for (let i = 0; i < str.length; i++) s = (Math.imul(s, 31) + str.charCodeAt(i)) | 0;
  return (s ^ Math.imul(layerIndex + 1, 2654435761)) >>> 0;
}

function WeatherLayer({ layer, seed, reducedRef }) {
  const ref = useRef(null);
  const tex = useMemo(() => getParticleTexture(layer.kind), [layer.kind]);
  const sim = useMemo(() => {
    const rng = mulberry32(seed);
    const n = layer.count;
    const positions = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    const speedF = new Float32Array(n);
    const [yMin, yMax] = layer.height;
    for (let i = 0; i < n; i++) {
      positions[i * 3] = (rng() * 2 - 1) * layer.radius;
      positions[i * 3 + 1] = yMin + rng() * (yMax - yMin);
      positions[i * 3 + 2] = (rng() * 2 - 1) * layer.radius;
      phase[i] = rng() * Math.PI * 2;
      speedF[i] = 0.55 + rng() * 0.9;
    }
    return { positions, phase, speedF };
  }, [layer, seed]);

  useEffect(() => () => {
    const pts = ref.current;
    if (pts) {
      if (pts.geometry) pts.geometry.dispose();
      if (pts.material) pts.material.dispose();
    }
  }, []);

  useFrame((state, rawDt) => {
    const pts = ref.current;
    if (!pts) return;
    const dt = Math.min(rawDt, 0.05) * (reducedRef.current ? 0.15 : 1);
    if (dt <= 0) return;
    const t = state.clock.elapsedTime;
    const pos = pts.geometry.attributes.position;
    const arr = pos.array;
    const [yMin, yMax] = layer.height;
    const spanY = yMax - yMin;
    const R = layer.radius;
    const [windX, windZ] = layer.wind;
    for (let i = 0; i < layer.count; i++) {
      const j = i * 3;
      let x = arr[j];
      let y = arr[j + 1];
      let z = arr[j + 2];
      const f = sim.speedF[i];
      const swayX = Math.sin(t * 0.9 + sim.phase[i]) * layer.sway;
      const swayZ = Math.cos(t * 0.7 + sim.phase[i] * 1.3) * layer.sway * 0.6;
      if (layer.motion === 'fall') {
        y -= layer.speed * f * dt;
        x += (windX + swayX) * dt;
        z += (windZ + swayZ) * dt;
        if (y < yMin) y += spanY;
      } else if (layer.motion === 'rise') {
        y += layer.speed * f * dt;
        x += (windX + swayX) * dt;
        z += (windZ + swayZ) * dt;
        if (y > yMax) y -= spanY;
      } else if (layer.motion === 'streak') {
        // Obsidian-wind law: the wind IS the motion, sideways
        // and fast, sinking only a little as it crosses.
        x += windX * f * dt;
        z += windZ * f * dt;
        y += (swayX * 0.35 - layer.speed * 0.06 * f) * dt;
        if (y < yMin) y += spanY;
        if (y > yMax) y -= spanY;
      } else if (layer.motion === 'swirl') {
        const r = Math.max(4, Math.hypot(x, z));
        const tangential = (layer.speed * f) / r;
        x += (-z * tangential + windX * 0.3) * dt;
        z += (x * tangential + windZ * 0.3) * dt;
        y += Math.sin(t * 0.8 + sim.phase[i]) * layer.sway * dt;
        if (y < yMin) y = yMin;
        if (y > yMax) y = yMax;
      } else {
        // drift: hangs in the air, wandering with the breeze,
        // breathing up and down inside its band.
        x += (windX + swayX) * dt;
        z += (windZ + swayZ) * dt;
        y += Math.sin(t * 0.55 + sim.phase[i]) * layer.speed * f * dt;
        if (y < yMin) y = yMin + (yMin - y);
        if (y > yMax) y = yMax - (y - yMax);
      }
      if (x > R) x -= R * 2;
      if (x < -R) x += R * 2;
      if (z > R) z -= R * 2;
      if (z < -R) z += R * 2;
      arr[j] = x;
      arr[j + 1] = y;
      arr[j + 2] = z;
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[sim.positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={layer.size}
        color={layer.color}
        transparent
        opacity={layer.opacity}
        blending={layer.additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        depthWrite={false}
        sizeAttenuation
        map={tex ?? undefined}
      />
    </points>
  );
}

export default function AfterlifeWeather({ realm = null, followRef = null }) {
  const groupRef = useRef(null);
  const reducedRef = useRef(false);
  const weather = weatherForRealm(realm);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedRef.current = mq.matches;
    const onChange = (e) => { reducedRef.current = e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', onChange); };
  }, []);

  useFrame(() => {
    const group = groupRef.current;
    const fp = followRef && followRef.current;
    if (group && fp) group.position.set(fp.x, 0, fp.z);
  });

  if (!weather) return null;
  return (
    <group ref={groupRef}>
      {weather.layers.map((layer, i) => (
        <WeatherLayer
          key={`${realm}-${i}-${layer.kind}-${layer.motion}`}
          layer={layer}
          seed={seedFor(realm, i)}
          reducedRef={reducedRef}
        />
      ))}
    </group>
  );
}
