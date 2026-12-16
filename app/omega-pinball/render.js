// Omega Pinball — canvas renderer. Kaleidoscope neon theme with restrained,
// localized glow (shadowBlur only on the ball, bumpers and lit targets).
//
// WRAPS (Dec 16 2026): every surface wears its graphic wrap from
// lib/pinball/wraps.js (public/textures/pinball/) when the art has
// landed; until then — or if a file 404s — the procedural fallback
// (base + accent + pattern, drawn here) carries it. Never white,
// never magenta (magenta means "wrap me"), never a black void:
// the cabinet wrap fills the letterbox, the playfield wrap fills
// the table. Tiled wraps mirror in every edge; the wrap light
// animates (pattern scroll / sweep) unless reduced motion.

import { TABLE_W, TABLE_H, TOP_ARC, GATE, flipperTip } from './physics.js';
import { PINBALL_WRAPS, pinballWrap } from '@/lib/pinball/wraps';

const COLORS = {
  bg0: '#0d0a24',
  bg1: '#1a1140',
  cyan: '#00ffcc',
  rose: '#ff4d7a',
  gold: '#ffc233',
  violet: '#7a5cff',
  wall: '#3ae0ff',
  dimWall: 'rgba(58, 224, 255, 0.55)',
};

function makeBackdrop() {
  const s = 900;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  g.translate(s / 2, s / 2);
  const petals = 12;
  for (let ring = 0; ring < 4; ring++) {
    const r0 = 60 + ring * 90;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + ring * 0.26;
      const hue = (i * 30 + ring * 45) % 360;
      g.save();
      g.rotate(a);
      const grad = g.createRadialGradient(r0, 0, 4, r0, 0, 90);
      grad.addColorStop(0, `hsla(${hue}, 100%, 60%, 0.16)`);
      grad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(r0, 0, 90, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  g.strokeStyle = 'rgba(122, 92, 255, 0.10)';
  g.lineWidth = 1;
  for (let ring = 1; ring <= 6; ring++) {
    g.beginPath();
    g.arc(0, 0, ring * 70, 0, Math.PI * 2);
    g.stroke();
  }
  return c;
}

// Procedural fallback tile for a wrap: base + accent pattern.
// Drawn once per wrap at 256px; mirrored when tiled.
function makeFallbackTile(wrap) {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  const { base, accent, pattern } = wrap.fallback;
  const grad = g.createLinearGradient(0, 0, s, s);
  grad.addColorStop(0, base);
  grad.addColorStop(1, '#0a0720');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  g.strokeStyle = accent;
  g.fillStyle = accent;
  g.globalAlpha = 0.5;
  g.lineWidth = 3;
  if (pattern === 'chevron' || pattern === 'triangles') {
    for (let y = -32; y < s + 32; y += 64) {
      g.beginPath();
      for (let x = 0; x <= s; x += 64) g.lineTo(x, y + ((x / 64) % 2 ? 24 : 0));
      g.stroke();
    }
  } else if (pattern === 'stripes') {
    for (let x = -s; x < s; x += 42) {
      g.beginPath(); g.moveTo(x, s); g.lineTo(x + s, 0); g.stroke();
    }
  } else if (pattern === 'rings' || pattern === 'chrome') {
    for (let r = 24; r < s; r += 36) {
      g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.stroke();
    }
  } else if (pattern === 'circuit') {
    for (let i = 0; i < 14; i++) {
      const x = (i * 73) % s; const y = (i * 119) % s;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 56, y); g.lineTo(x + 56, y + 56); g.stroke();
      g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
    }
  } else if (pattern === 'star') {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 44 : 104;
      g.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r);
    }
    g.closePath(); g.stroke();
  } else { // mandala / omega-grid
    for (let r = 30; r < s; r += 44) {
      g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(s / 2 + Math.cos(a) * 30, s / 2 + Math.sin(a) * 30);
      g.lineTo(s / 2 + Math.cos(a) * 120, s / 2 + Math.sin(a) * 120);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  return c;
}

export function createRenderer(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = !!opts.reducedMotion;
  const backdrop = makeBackdrop();
  let rot = 0;
  let time = 0;

  // Wrap art: load each registry file once; a 404/error keeps the
  // procedural fallback tile (never white/magenta/black).
  const wraps = new Map();
  for (const wrap of PINBALL_WRAPS) {
    const entry = { wrap, img: null, ready: false, tile: makeFallbackTile(wrap), pattern: null };
    wraps.set(wrap.id, entry);
    try {
      const img = new Image();
      img.onload = () => { entry.img = img; entry.ready = true; entry.pattern = null; };
      img.onerror = () => { entry.ready = false; };
      img.src = wrap.path;
    } catch { /* fallback carries it */ }
  }
  const entryFor = (id) => wraps.get(id) || null;

  // Small pattern source (art scaled down, or the fallback tile).
  function patternFor(id, tilePx = 128) {
    const e = entryFor(id);
    if (!e) return null;
    if (!e.pattern) {
      let src = e.tile;
      if (e.ready && e.img) {
        const c = document.createElement('canvas');
        c.width = tilePx; c.height = tilePx;
        c.getContext('2d').drawImage(e.img, 0, 0, tilePx, tilePx);
        src = c;
      }
      e.pattern = ctx.createPattern(src, 'repeat');
    }
    return e.pattern;
  }

  // Mirrored tiling: alternate tiles flip, so every edge mirrors.
  function drawMirrored(id, x, y, w, h, tilePx, alpha) {
    const e = entryFor(id);
    if (!e) return;
    const src = e.ready && e.img ? e.img : e.tile;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const scroll = reducedMotion ? 0 : (time * 6) % (tilePx * 2);
    for (let ty = -1; ty * tilePx < h + tilePx; ty++) {
      for (let tx = -1; tx * tilePx < w + tilePx; tx++) {
        ctx.save();
        ctx.translate(x + tx * tilePx + scroll, y + ty * tilePx);
        ctx.scale(tx % 2 ? -1 : 1, ty % 2 ? -1 : 1);
        ctx.drawImage(src, tx % 2 ? -tilePx : 0, ty % 2 ? -tilePx : 0, tilePx, tilePx);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Cover-fit a wrap (art or fallback) into a rect.
  function drawCover(id, x, y, w, h, alpha) {
    const e = entryFor(id);
    if (!e) return;
    const src = e.ready && e.img ? e.img : e.tile;
    const sw = src.naturalWidth || src.width;
    const sh = src.naturalHeight || src.height;
    const scale = Math.max(w / sw, h / sh);
    const dw = sw * scale; const dh = sh * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / TABLE_W, rect.height / TABLE_H);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    return { dpr, scale, rect };
  }

  function roundSeg(x1, y1, x2, y2, r, color, glow, wrapId) {
    const pat = wrapId ? patternFor(wrapId) : null;
    ctx.strokeStyle = pat || color;
    ctx.lineWidth = r * 2;
    ctx.lineCap = 'round';
    if (glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (pat) { // accent edge so the part still reads at speed
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function render(game, dt) {
    if (!reducedMotion) time += dt;
    const { dpr, scale, rect } = resize();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ox = (rect.width - TABLE_W * scale) / 2;
    const oy = (rect.height - TABLE_H * scale) / 2;
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Cabinet wrap fills the whole screen — no black letterbox void.
    const bgGrad = ctx.createLinearGradient(0, 0, 0, rect.height);
    bgGrad.addColorStop(0, COLORS.bg1);
    bgGrad.addColorStop(1, COLORS.bg0);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, rect.width, rect.height);
    drawMirrored('cabinet', 0, 0, rect.width, rect.height, 220, 0.55);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Playfield wrap (cover) + readability tint + mandala light.
    drawCover('playfield', 0, 0, TABLE_W, TABLE_H, 0.9);
    ctx.fillStyle = 'rgba(10, 12, 32, 0.58)';
    ctx.fillRect(0, 0, TABLE_W, TABLE_H);
    if (!reducedMotion) rot += dt * 0.05;
    ctx.save();
    ctx.translate(TABLE_W / 2, TABLE_H * 0.42);
    ctx.rotate(rot);
    ctx.globalAlpha = 0.4;
    ctx.drawImage(backdrop, -450, -450);
    ctx.restore();
    ctx.globalAlpha = 1;
    // Animated light sweep travelling up the playfield wrap.
    if (!reducedMotion) {
      const sweepY = TABLE_H - ((time * 90) % (TABLE_H + 240)) + 120;
      const sweep = ctx.createLinearGradient(0, sweepY - 120, 0, sweepY + 120);
      sweep.addColorStop(0, 'rgba(122,92,255,0)');
      sweep.addColorStop(0.5, 'rgba(122,92,255,0.14)');
      sweep.addColorStop(1, 'rgba(122,92,255,0)');
      ctx.fillStyle = sweep;
      ctx.fillRect(0, sweepY - 120, TABLE_W, 240);
    }
    // Backglass band across the top arc + apron at the drain.
    drawCover('backglass', 0, 0, TABLE_W, 86, 0.5);
    drawMirrored('apron', 0, TABLE_H - 64, TABLE_W, 64, 128, 0.65);
    // Table edge trim so the playfield never blends into cabinet.
    ctx.strokeStyle = 'rgba(58,224,255,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, TABLE_W - 3, TABLE_H - 3);

    // Top arc + walls wear the rail wrap.
    ctx.strokeStyle = patternFor('wall-rail') || COLORS.dimWall;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(TOP_ARC.cx, TOP_ARC.cy, TOP_ARC.r, TOP_ARC.a0, TOP_ARC.a1);
    ctx.stroke();
    for (const w of game.walls) {
      roundSeg(w.ax, w.ay, w.bx, w.by, 5, COLORS.dimWall, false, 'wall-rail');
    }

    if (game.gateArmed) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(GATE.x0, GATE.y);
      ctx.lineTo(GATE.x1, GATE.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const s of game.slings) {
      const c = s.flash > 0 ? COLORS.gold : COLORS.rose;
      roundSeg(s.ax, s.ay, s.bx, s.by, 7, c, s.flash > 0, 'slingshot');
    }

    for (const t of game.targets) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.clip();
      drawCover('target-star', t.x - t.r, t.y - t.r, t.r * 2, t.r * 2, t.lit ? 1 : 0.45);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      if (t.lit) {
        ctx.shadowColor = COLORS.gold;
        ctx.shadowBlur = 16;
        ctx.fillStyle = 'rgba(255,194,51,0.35)';
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.strokeStyle = t.lit ? '#fff2cf' : 'rgba(255,194,51,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = t.lit ? '#5a3c00' : 'rgba(255,194,51,0.6)';
      ctx.beginPath();
      ctx.moveTo(t.x - 5, t.y); ctx.lineTo(t.x + 5, t.y);
      ctx.moveTo(t.x, t.y - 5); ctx.lineTo(t.x, t.y + 5);
      ctx.stroke();
    }

    for (const b of game.bumpers) {
      const hot = b.flash > 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.clip();
      drawCover('bumper-cap', b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 1);
      const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
      g.addColorStop(0, hot ? 'rgba(255,255,255,0.85)' : 'rgba(18,58,68,0.25)');
      g.addColorStop(0.55, hot ? 'rgba(0,255,204,0.55)' : 'rgba(14,90,102,0.25)');
      g.addColorStop(1, 'rgba(8,35,43,0.45)');
      ctx.fillStyle = g;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      if (hot) { ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 22; }
      ctx.strokeStyle = hot ? '#eafffb' : COLORS.cyan;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.strokeStyle = hot ? '#ffffff' : 'rgba(0,255,204,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const side of ['left', 'right']) {
      const f = game.flippers[side];
      const tip = flipperTip(f);
      const c = f.pressed ? COLORS.rose : COLORS.violet;
      roundSeg(f.pivot.x, f.pivot.y, tip.x, tip.y, 9, c, f.pressed, 'flipper');
      ctx.beginPath();
      ctx.arc(f.pivot.x, f.pivot.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#141033';
      ctx.fill();
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Plunger lane wrap + charge gauge (light climbs with charge).
    drawMirrored('plunger-lane', 340, 600, 40, 190, 40, 0.6);
    if (game.mode === 'serve') {
      const ch = game.plunger.charge;
      const gx = 360;
      const gy0 = 770;
      const gh = 120 * ch;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(gx - 14, gy0 - 120, 28, 120);
      const pg = ctx.createLinearGradient(0, gy0, 0, gy0 - 120);
      pg.addColorStop(0, COLORS.rose);
      pg.addColorStop(1, COLORS.gold);
      ctx.fillStyle = pg;
      ctx.fillRect(gx - 14, gy0 - gh, 28, gh);
    }

    if (game.mode === 'play' || game.mode === 'serve') {
      const b = game.ball;
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.clip();
      drawCover('ball', b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 1);
      const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r + 2);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.6, 'rgba(255,215,244,0.35)');
      g.addColorStop(1, 'rgba(255,77,122,0.55)');
      ctx.fillStyle = g;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      ctx.restore();
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.textAlign = 'center';
    for (const e of game.fx || []) {
      if (e.text) {
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.fillStyle = e.color || '#ffffff';
        ctx.shadowColor = e.color || '#ffffff';
        ctx.shadowBlur = 10;
        ctx.fillText(e.text, e.x, e.y);
        ctx.shadowBlur = 0;
      }
    }

    ctx.restore();
  }

  return { render, resize };
}

// Re-exported for tests / HUD: the wrap a surface wears.
export { pinballWrap };
