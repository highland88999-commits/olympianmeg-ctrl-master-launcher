'use client';
// WrappedGlowLabel — Merlin Dec 20: names glow, letters wrapped in
// the same graphic/texture as the thing they belong to, readable at
// distance. Canvas texture: the owner's texture image is the fill
// pattern inside the letters, with a coloured glow halo. Billboard
// plane, fog-free, depth-tested off so distance never eats it.
import { useMemo, useEffect } from 'react';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';

export function makeWrappedLabelTexture(text, texture, color = '#ffffff') {
  if (typeof document === 'undefined') return null;
  const label = String(text || '').toUpperCase();
  const fontPx = 160;
  const pad = 60;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `900 ${fontPx}px system-ui, sans-serif`;
  const w = Math.ceil(meas.measureText(label).width) + pad * 2;
  const h = fontPx + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(2048, w); canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.font = `900 ${fontPx}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const img = texture && texture.image;
  let fill = color;
  if (img && img.width) {
    try { fill = ctx.createPattern(img, 'repeat') || color; } catch { fill = color; }
  }
  // Glow halo passes, then wrapped letters, then a bright core edge.
  ctx.shadowColor = color; ctx.shadowBlur = 42;
  ctx.fillStyle = fill;
  for (let i = 0; i < 3; i++) ctx.fillText(label, canvas.width / 2, h / 2);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeText(label, canvas.width / 2, h / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: canvas.width / h };
}

export default function WrappedGlowLabel({ text, texture = null, color = '#ffffff', height = 60, position = [0, 0, 0], opacity = 1 }) {
  const made = useMemo(() => makeWrappedLabelTexture(text, texture, color), [text, texture, color]);
  useEffect(() => () => { if (made) made.tex.dispose(); }, [made]);
  if (!made) return null;
  return (
    <Billboard position={position}>
      <mesh renderOrder={20}>
        <planeGeometry args={[height * made.aspect, height]} />
        <meshBasicMaterial map={made.tex} transparent opacity={opacity} depthWrite={false} depthTest={false} fog={false} />
      </mesh>
    </Billboard>
  );
}
