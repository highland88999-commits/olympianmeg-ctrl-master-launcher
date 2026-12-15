'use client';

// components/PlanetBeacon.jsx — the far-planet beacon sprite
// (ships/planets glow round, Dec 15, 2026).
//
// A camera-facing radial-gradient sprite at the planet centre,
// tinted the planet's glow colour, so a small/far planet still
// reads as a light source like the god planets do. Additive,
// fog:false (the hub fog must not eat it — that was the root
// cause of the dim ring-1 planets), depthWrite:false,
// depthTest:true (the planet body occludes the sprite centre;
// the halo reads around the limb, and other bodies in front
// occlude it honestly).
//
// Scale + opacity come from lib/glow-distance.js (beaconScale /
// beaconOpacity), updated in the existing GlowDistanceDriver
// loop via registerGlowBeacon — no per-planet useFrame. The
// gradient texture is ONE shared canvas texture for every
// beacon in the scene, created lazily and never disposed (it
// outlives any single planet; 128x128, negligible).
//
// renderOrder 2: after the glow shell (renderOrder 1 in
// HomeScene), so shell < beacon in the transparent pass.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { registerGlowBeacon, BEACON_MIN_SCALE_R } from '../lib/glow-distance';

let _beaconTexture = null;

function beaconTexture() {
  if (_beaconTexture) return _beaconTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  // Bright core, long soft falloff — the visible annulus beyond
  // the limb (depthTest occludes the centre) still carries light.
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  _beaconTexture = tex;
  return tex;
}

/**
 * Beacon for one planet. Render inside the planet's centre
 * group; `radius` is the planet radius, `color` its glow colour.
 * Starts invisible at the 2.6R floor scale — the driver loop
 * sets opacity/scale from camera distance on the first frame.
 */
export default function PlanetBeacon({ radius, color }) {
  const spriteRef = useRef();
  useEffect(() => {
    const sprite = spriteRef.current;
    if (!sprite) return undefined;
    return registerGlowBeacon(sprite, sprite, radius);
  }, [radius]);
  const floor = BEACON_MIN_SCALE_R * radius;
  return (
    <sprite ref={spriteRef} scale={[floor, floor, 1]} renderOrder={2} frustumCulled={false}>
      <spriteMaterial
        map={beaconTexture()}
        color={color}
        transparent={true}
        opacity={0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        depthTest={true}
        fog={false}
      />
    </sprite>
  );
}
