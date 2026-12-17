'use client';
// components/tetrus/Tetrus2D.jsx
// Flat classic renderer: reads the pure classic engine state from a ref
// every frame and paints a 10 x 20 Tartarus well on a 2D canvas.
// Wrap art (classic-well backdrop, carved stone face) drops in from
// public/textures/tetrus/ when it lands; until then procedural colour
// carries the whole look — a missing file never leaves a hole.

import { useEffect, useRef } from 'react';
import {
  CLASSIC_W,
  CLASSIC_H,
  CLASSIC_PIECES,
  CLASSIC_COLORS,
  classicCells,
  classicGhostY,
} from '@/lib/tetrus/classic';
import { tetrusWrap } from '@/lib/tetrus/wraps';

function loadImage(path) {
  if (typeof window === 'undefined' || !path) return null;
  const img = new Image();
  img.src = path;
  return img;
}
const ready = (img) => img && img.complete && img.naturalWidth > 0;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function Tetrus2D({ stateRef }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!wrapRef.current) {
      wrapRef.current = {
        well: loadImage(tetrusWrap('tetrus-classic-well')?.path),
        stone: loadImage(tetrusWrap('tetrus-stone-face')?.path),
        backdrop: loadImage(tetrusWrap('tetrus-backdrop-tartarus')?.path),
      };
    }
    let raf = 0;
    let w = 0;
    let h = 0;
    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(50, rect.width);
      h = Math.max(50, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize);

    const drawCell = (x, yTop, cell, color, ghost) => {
      const pad = Math.max(1, cell * 0.05);
      const px = x + pad;
      const py = yTop + pad;
      const s = cell - pad * 2;
      const r = Math.max(2, cell * 0.16);
      if (ghost) {
        ctx.save();
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.5, cell * 0.06);
        roundRect(ctx, px + 1, py + 1, s - 2, s - 2, r);
        ctx.stroke();
        ctx.restore();
        return;
      }
      const grad = ctx.createLinearGradient(px, py, px, py + s);
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#0a0618');
      roundRect(ctx, px, py, s, s, r);
      ctx.fillStyle = grad;
      ctx.fill();
      const stone = wrapRef.current.stone;
      if (ready(stone)) {
        ctx.save();
        roundRect(ctx, px, py, s, s, r);
        ctx.clip();
        ctx.globalAlpha = 0.55;
        ctx.globalCompositeOperation = 'overlay';
        ctx.drawImage(stone, px, py, s, s);
        ctx.restore();
      }
      ctx.save();
      roundRect(ctx, px, py, s, s, r);
      ctx.strokeStyle = 'rgba(255,233,168,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      roundRect(ctx, px + s * 0.12, py + s * 0.08, s * 0.76, s * 0.2, r * 0.7);
      ctx.fill();
      ctx.restore();
    };

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const s = stateRef.current;
      // Backdrop: Tartarus cavern wrap or deep gradient + Kronos eyes.
      const bg = ctx.createRadialGradient(w / 2, h * 0.2, 10, w / 2, h * 0.55, Math.max(w, h));
      bg.addColorStop(0, '#241243');
      bg.addColorStop(0.5, '#0a0618');
      bg.addColorStop(1, '#030208');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const backdrop = wrapRef.current.backdrop;
      if (ready(backdrop)) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.drawImage(backdrop, 0, 0, w, h);
        ctx.restore();
      }
      // Kronos eyes in the dark behind the well.
      const t = performance.now() / 1000;
      const strain = s && s.cfg ? Math.min(1, s.cfg.strain || 0.2) : 0.2;
      const flare = 0.55 + strain * 0.45 + Math.max(0, Math.sin(t * 2.3)) * strain * 0.25;
      ctx.save();
      ctx.fillStyle = `rgba(255,157,46,${flare.toFixed(3)})`;
      ctx.shadowColor = '#ff9d2e';
      ctx.shadowBlur = 18 + strain * 22;
      for (const ex of [w / 2 - Math.min(46, w * 0.13), w / 2 + Math.min(46, w * 0.13)]) {
        ctx.beginPath();
        ctx.ellipse(ex, h * 0.09, Math.max(4, w * 0.016), Math.max(2.5, w * 0.009), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Well geometry: fit 10 x 20 inside the stage, centred.
      const cell = Math.floor(Math.min(w / (CLASSIC_W + 1.2), h / (CLASSIC_H + 1.2)));
      if (cell < 4) return;
      const wellW = cell * CLASSIC_W;
      const wellH = cell * CLASSIC_H;
      const ox = (w - wellW) / 2;
      const oy = (h - wellH) / 2;
      const yTop = (y) => oy + (CLASSIC_H - 1 - y) * cell;

      // Well panel.
      roundRect(ctx, ox - cell * 0.32, oy - cell * 0.32, wellW + cell * 0.64, wellH + cell * 0.64, 14);
      ctx.fillStyle = 'rgba(8,5,20,0.88)';
      ctx.fill();
      const wellImg = wrapRef.current.well;
      if (ready(wellImg)) {
        ctx.save();
        roundRect(ctx, ox, oy, wellW, wellH, 8);
        ctx.clip();
        ctx.globalAlpha = 0.8;
        ctx.drawImage(wellImg, ox, oy, wellW, wellH);
        ctx.restore();
      }
      ctx.save();
      roundRect(ctx, ox - cell * 0.32, oy - cell * 0.32, wellW + cell * 0.64, wellH + cell * 0.64, 14);
      ctx.strokeStyle = 'rgba(201,150,54,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Grid seams.
      ctx.save();
      ctx.strokeStyle = 'rgba(201,150,54,0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < CLASSIC_W; x++) { ctx.moveTo(ox + x * cell, oy); ctx.lineTo(ox + x * cell, oy + wellH); }
      for (let y = 1; y < CLASSIC_H; y++) { ctx.moveTo(ox, oy + y * cell); ctx.lineTo(ox + wellW, oy + y * cell); }
      ctx.stroke();
      ctx.restore();

      if (!s || s.mode !== '2d') return;

      // Sealing lid glow gathers with depth progress.
      const progress = s.cfg && s.cfg.layersGoal > 0 ? s.layersThisLevel / s.cfg.layersGoal : 0;
      if (progress > 0) {
        ctx.save();
        ctx.globalAlpha = 0.1 + progress * 0.55;
        ctx.fillStyle = '#ffd23f';
        ctx.shadowColor = '#ffd23f';
        ctx.shadowBlur = 16;
        const lidW = wellW * (0.35 + progress * 0.65);
        roundRect(ctx, ox + (wellW - lidW) / 2, oy - cell * 0.24, lidW, Math.max(3, cell * 0.14), 4);
        ctx.fill();
        ctx.restore();
      }

      // Locked stones.
      for (const [k, v] of s.grid) {
        const [x, y] = k.split(',').map(Number);
        if (y < 0 || y >= CLASSIC_H) continue;
        drawCell(ox + x * cell, yTop(y), cell, CLASSIC_COLORS[v] || '#ffffff', false);
      }

      // Active stone + ghost.
      const p = s.active;
      if (p && (s.status === 'playing' || s.status === 'ready')) {
        const color = CLASSIC_PIECES[p.id]?.color || '#ffffff';
        if (s.status === 'playing') {
          const gy = classicGhostY(s);
          if (gy < p.pos.y) {
            for (const c of classicCells(p)) {
              const y = gy + (c.y - p.pos.y);
              if (y >= 0 && y < CLASSIC_H) drawCell(ox + c.x * cell, yTop(y), cell, color, true);
            }
          }
        }
        for (const c of classicCells(p)) {
          if (c.y >= 0 && c.y < CLASSIC_H) drawCell(ox + c.x * cell, yTop(c.y), cell, color, false);
        }
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (ro) ro.disconnect();
    };
  }, [stateRef]);

  return <canvas ref={canvasRef} aria-label="Tetrus 2D classic well" />;
}
