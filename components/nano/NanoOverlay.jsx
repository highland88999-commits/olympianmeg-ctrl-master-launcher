'use client';

// NanoOverlay — 2D nanobot crawl over portal entry (Merlin,
// Dec 16 2026). Bots stream in from the screen edges, plate a
// portal arch silhouette over the playing video, hold, then
// dissolve into it. Canvas 2D, device-tier bot count, pointer
// events none (tap-to-skip stays with the parent), reduced motion
// renders nothing. Math: lib/nano-loading.js buildPortalSwarm.

import { useEffect, useRef } from 'react';
import {
  NANO_PORTAL_MS, NANO_COLOURS,
  botStateAt, buildPortalSwarm, nanoBotCount, nanoEnv, nanoRng,
} from '@/lib/nano-loading';

export default function NanoOverlay() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const count = Math.min(450, nanoBotCount(nanoEnv()));
    if (!count) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const g = canvas.getContext('2d');
    if (!g) return undefined;
    g.scale(dpr, dpr);
    const swarm = buildPortalSwarm(count, w, h, nanoRng(16122026));
    const start = performance.now();
    let raf = 0;
    const draw = (now) => {
      const t = now - start;
      g.clearRect(0, 0, w, h);
      for (const bot of swarm) {
        const s = botStateAt(bot, t, NANO_PORTAL_MS);
        if (s.alpha <= 0.01 || s.scale <= 0.01) continue;
        const size = 16 * s.scale; // tiny bots, s.scale now ~0.16-0.38
        g.globalAlpha = Math.min(1, s.alpha);
        g.fillStyle = NANO_COLOURS[bot.kind] || NANO_COLOURS.red;
        g.save();
        g.translate(s.pos[0], s.pos[1]);
        g.rotate(bot.phase + (s.fitted ? 0 : t * 0.002));
        g.fillRect(-size / 2, -size / 2, size, size * 0.72);
        g.fillStyle = 'rgba(140,240,255,0.95)';
        g.beginPath();
        g.arc(0, 0, Math.max(0.8, size * 0.14), 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.globalAlpha = 1;
      if (t < NANO_PORTAL_MS + 120) raf = requestAnimationFrame(draw);
      else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute', inset: 0, width: '100%', height: '100%',
        pointerEvents: 'none', zIndex: 5,
      }}
    />
  );
}
