'use client';

// HubMessages — the hub's clean floating messages (Dec 17, 2026).
//
// A ring of message cards floats in hub space. Each card shows only
// the message and who it is for — no feature name, ever. True
// colour: normal blending, full opacity, tone mapping off (see
// MESSAGE_MATERIAL in lib/hub-messages.js), so nothing washes out
// toward white. Per-ring cap: 12 newest (flagged proposal, Merlin
// to ratify — lib/hub-messages.js).
//
// Data: hosted greeting globes (public notes). An empty or offline
// list renders nothing — the hub never shows placeholder messages.
// The page's messages orb toggles the ring over the house bus
// (olympus:hub-messages, { visible }); default visible.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MESSAGE_RING,
  capNewestPerRing,
  messageAuthorLabel,
  ringPositions,
} from '@/lib/hub-messages';
import { texturePath } from '@/lib/textures/catalog';

export const HUB_MESSAGES_EVENT = 'olympus:hub-messages';

// Paint one card: deep glass face, the message in true white, the
// author line in gold. When the upgrade wrap art returns it becomes
// the face background (texturePath('hub-message-card')); the text
// still paints on top, so colour and legibility never depend on art.
function paintCard(message, wrapImage) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');
  if (wrapImage) {
    ctx.drawImage(wrapImage, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(4, 10, 24, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#0a1a33');
    grad.addColorStop(1, '#050b18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = String(message.text).split(/\s+/);
  const lines = [];
  let line = '';
  ctx.font = '600 54px system-ui, sans-serif';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > canvas.width - 140 && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
    if (lines.length >= 5) break;
  }
  if (line && lines.length < 6) lines.push(line);
  const shown = lines.slice(0, 6);
  const startY = canvas.height / 2 - ((shown.length - 1) * 66) / 2 - 24;
  shown.forEach((l, i) => ctx.fillText(l, canvas.width / 2, startY + i * 66));

  const label = messageAuthorLabel(message);
  if (label) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText(label, canvas.width / 2, canvas.height - 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function MessageCard({ message, position, wrapImage }) {
  const tex = useMemo(() => paintCard(message, wrapImage), [message, wrapImage]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <Billboard position={position}>
      <mesh>
        <planeGeometry args={[MESSAGE_RING.cardWidth, MESSAGE_RING.cardHeight]} />
        {/* True colour: normal blending, opacity 1, toneMapped off.
            No additive glow, no translucency — the card reads exactly
            as painted. */}
        <meshBasicMaterial
          map={tex}
          blending={THREE.NormalBlending}
          opacity={1}
          transparent={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </Billboard>
  );
}

export default function HubMessages() {
  const [messages, setMessages] = useState([]);
  const [visible, setVisible] = useState(true);
  const [wrapImage, setWrapImage] = useState(null);
  const groupRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/greeting-globes/globes', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && data && Array.isArray(data.globes)) {
          setMessages(capNewestPerRing(data.globes));
        }
      })
      .catch(() => {});
    const wrapPath = texturePath('hub-message-card');
    if (wrapPath) {
      const img = new Image();
      img.onload = () => { if (alive) setWrapImage(img); };
      img.src = wrapPath;
    }
    const onToggle = (e) => setVisible(!!(e && e.detail && e.detail.visible));
    window.addEventListener(HUB_MESSAGES_EVENT, onToggle);
    return () => {
      alive = false;
      window.removeEventListener(HUB_MESSAGES_EVENT, onToggle);
    };
  }, []);

  // Slow drift so the ring feels alive; cards billboard upright.
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.02;
  });

  const positions = useMemo(() => ringPositions(messages.length), [messages.length]);
  if (!visible || messages.length === 0) return null;
  const [cx, cy, cz] = MESSAGE_RING.center;
  return (
    <group position={[cx, cy, cz]}>
      <group ref={groupRef} position={[-cx, -cy, -cz]}>
        {messages.map((m, i) => (
          <MessageCard key={m.id} message={m} position={positions[i]} wrapImage={wrapImage} />
        ))}
      </group>
    </group>
  );
}
