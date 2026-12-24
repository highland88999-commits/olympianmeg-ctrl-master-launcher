// app/undulatus/render.js — Canvas 2D rendering for UNDULATUS.
// Merlin, Dec 23 2026: "Give this a wrap job ... and give the elements
// of it a wrap too." Every element wears a catalog wrap from wraps.js,
// mirrored in every edge: each wrap is pre-tiled 2x2 with flipped
// copies, so the pattern repeats with no visible seam. Sky/storm sky,
// far clouds, cloud sea + ripples + crest, wires + poles, thermals,
// treeline, storm wash + rain, lightning telegraph + strike, every
// particle kind, and the sky-swimmer. Flat colours remain only as the
// loading fallback until a wrap image arrives, and as translucent
// light/shade washes over the wraps. Kept lean for 60fps on iPhone
// Safari: capped DPR, pre-rendered sprites/tiles, no shadowBlur.

import { surfaceY, treeTop, TUNE } from './game.js';
import { UNDULATUS_WRAPS } from './wraps.js';

let playerSprite = null;
let spriteDpr = 0;
const wrapImages = {};
const wrapTiles = {};

// Mirrored-every-edge pattern for a wrap key, scrolled by (ox, oy).
function wrapPattern(x, key, tile, ox, oy) {
  if (typeof document === 'undefined') return null;
  let img = wrapImages[key];
  if (!img) {
    img = new Image();
    img.onload = () => {
      playerSprite = null; // re-render swimmer once its wrap lands
    };
    img.src = UNDULATUS_WRAPS[key];
    wrapImages[key] = img;
  }
  if (!img.complete || !img.naturalWidth) return null;
  const t = tile || 256;
  const tk = key + ':' + t;
  let tileCanvas = wrapTiles[tk];
  if (!tileCanvas) {
    tileCanvas = document.createElement('canvas');
    tileCanvas.width = t * 2;
    tileCanvas.height = t * 2;
    const c = tileCanvas.getContext('2d');
    c.drawImage(img, 0, 0, t, t);
    c.save();
    c.translate(t * 2, 0);
    c.scale(-1, 1);
    c.drawImage(img, 0, 0, t, t);
    c.restore();
    c.save();
    c.translate(0, t * 2);
    c.scale(1, -1);
    c.drawImage(img, 0, 0, t, t);
    c.restore();
    c.save();
    c.translate(t * 2, t * 2);
    c.scale(-1, -1);
    c.drawImage(img, 0, 0, t, t);
    c.restore();
    wrapTiles[tk] = tileCanvas;
  }
  const pat = x.createPattern(tileCanvas, 'repeat');
  if (pat && pat.setTransform && typeof DOMMatrix !== 'undefined') {
    const period = t * 2;
    pat.setTransform(
      new DOMMatrix().translate(-(((ox || 0) % period) + period) % period, -(((oy || 0) % period) + period) % period)
    );
  }
  return pat;
}

function fillWrap(x, key, fallback, tile, ox, oy) {
  x.fillStyle = wrapPattern(x, key, tile, ox, oy) || fallback;
}
function strokeWrap(x, key, fallback, tile, ox, oy) {
  x.strokeStyle = wrapPattern(x, key, tile, ox, oy) || fallback;
}

function makePlayerSprite(dpr) {
  // A small sky-swimmer wearing its wraps: body = undulatus orbs wrap,
  // fins = undulatus letter wrap, soft glow over the top.
  const S = 64;
  const c = document.createElement('canvas');
  c.width = S * dpr;
  c.height = S * dpr;
  const x = c.getContext('2d');
  x.scale(dpr, dpr);
  const g = x.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(190,235,255,0.85)');
  g.addColorStop(0.45, 'rgba(140,205,250,0.35)');
  g.addColorStop(1, 'rgba(140,205,250,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  // fins (wrapped)
  fillWrap(x, 'fin', '#bfe3ff', 64, 0, 0);
  x.beginPath();
  x.moveTo(S * 0.42, S * 0.5);
  x.quadraticCurveTo(S * 0.3, S * 0.22, S * 0.24, S * 0.16);
  x.quadraticCurveTo(S * 0.38, S * 0.26, S * 0.48, S * 0.44);
  x.fill();
  x.beginPath();
  x.moveTo(S * 0.42, S * 0.5);
  x.quadraticCurveTo(S * 0.3, S * 0.78, S * 0.24, S * 0.84);
  x.quadraticCurveTo(S * 0.38, S * 0.74, S * 0.48, S * 0.56);
  x.fill();
  // body: teardrop pointing right (wrapped)
  fillWrap(x, 'swimmer', '#f4fbff', 64, 0, 0);
  x.beginPath();
  x.moveTo(S * 0.82, S * 0.5);
  x.quadraticCurveTo(S * 0.55, S * 0.3, S * 0.3, S * 0.42);
  x.quadraticCurveTo(S * 0.18, S * 0.5, S * 0.3, S * 0.58);
  x.quadraticCurveTo(S * 0.55, S * 0.7, S * 0.82, S * 0.5);
  x.fill();
  // light wash so the wrap reads as a living body, not a sticker
  const sheen = x.createLinearGradient(0, S * 0.3, 0, S * 0.72);
  sheen.addColorStop(0, 'rgba(255,255,255,0.45)');
  sheen.addColorStop(1, 'rgba(90,150,210,0.25)');
  x.fillStyle = sheen;
  x.fill();
  // eye
  x.fillStyle = '#12324a';
  x.beginPath();
  x.arc(S * 0.66, S * 0.46, S * 0.045, 0, Math.PI * 2);
  x.fill();
  return c;
}

function wavePath(x, w, h, worldX, t, yFn, step) {
  x.beginPath();
  for (let sx = -20; sx <= w + 20; sx += step) {
    const wx = worldX + (sx - w * TUNE.playerScreenXFrac);
    const y = yFn(wx, t, h);
    if (sx === -20) x.moveTo(sx, y);
    else x.lineTo(sx, y);
  }
}

function drawCloudSea(x, s) {
  const { w, h, worldX, t } = s;
  const px = w * TUNE.playerScreenXFrac;

  // Sea body: undulatus hero wrap, scrolling with the world.
  wavePath(x, w, h, worldX, t, surfaceY, 14);
  x.lineTo(w + 20, h + 20);
  x.lineTo(-20, h + 20);
  x.closePath();
  fillWrap(x, 'cloudSea', '#dbe9f7', 320, worldX, 0);
  x.fill();
  // depth shade wash over the wrap
  const g = x.createLinearGradient(0, h * 0.35, 0, h);
  g.addColorStop(0, 'rgba(247,251,255,0.55)');
  g.addColorStop(0.35, 'rgba(219,233,247,0.25)');
  g.addColorStop(1, 'rgba(120,155,200,0.45)');
  x.fillStyle = g;
  x.fill();

  // Undulatus ripple texture: wrapped strokes riding the wave field.
  const ripples = [
    { amp: 0.55, alpha: 0.5, width: 7, off: 26 },
    { amp: 0.8, alpha: 0.38, width: 12, off: 52 },
    { amp: 1.15, alpha: 0.28, width: 18, off: 88 },
  ];
  for (const r of ripples) {
    x.beginPath();
    for (let sx = -20; sx <= w + 20; sx += 18) {
      const wx = worldX + (sx - px);
      const y =
        surfaceY(wx, t, h) * r.amp +
        h * TUNE.surfaceBaseFrac * (1 - r.amp) +
        r.off;
      if (sx === -20) x.moveTo(sx, y);
      else x.lineTo(sx, y);
    }
    x.save();
    x.globalAlpha = r.alpha;
    strokeWrap(x, 'ripple', 'rgba(255,255,255,0.5)', 180, worldX, r.off);
    x.lineWidth = r.width;
    x.lineCap = 'round';
    x.stroke();
    x.restore();
  }

  // Crest: foam wrap where the wave faces the sun.
  wavePath(x, w, h, worldX, t, surfaceY, 10);
  x.save();
  x.globalAlpha = 0.9;
  strokeWrap(x, 'crest', 'rgba(255,255,255,0.75)', 140, worldX, 0);
  x.lineWidth = 3;
  x.stroke();
  x.restore();
}

function drawFarClouds(x, s) {
  const { w, h, worldX, t } = s;
  const px = w * TUNE.playerScreenXFrac;
  const layers = [
    { yFrac: 0.18, amp: 26, alpha: 0.55, par: 0.25 },
    { yFrac: 0.32, amp: 34, alpha: 0.42, par: 0.45 },
  ];
  for (const L of layers) {
    x.beginPath();
    for (let sx = -20; sx <= w + 20; sx += 26) {
      const wx = worldX * L.par + (sx - px);
      const y =
        h * L.yFrac +
        L.amp * Math.sin(wx * 0.006 - t * 0.5) +
        L.amp * 0.5 * Math.sin(wx * 0.014 + t * 0.3);
      if (sx === -20) x.moveTo(sx, y);
      else x.lineTo(sx, y);
    }
    x.save();
    x.globalAlpha = L.alpha;
    strokeWrap(x, 'farCloud', 'rgba(255,255,255,0.5)', 300, worldX * L.par, 0);
    x.lineWidth = 30;
    x.lineCap = 'round';
    x.stroke();
    x.restore();
  }
}

function drawWires(x, s) {
  const { w, worldX } = s;
  const px = w * TUNE.playerScreenXFrac;
  x.lineCap = 'round';
  for (const wr of s.wires) {
    const sx = px + (wr.wx - worldX);
    if (sx < -80 || sx > w + 80) continue;
    const sag = (yBase) => {
      x.beginPath();
      x.moveTo(-40, yBase + 26);
      x.quadraticCurveTo(w / 2, yBase + 46, w + 40, yBase + 26);
      x.stroke();
    };
    // gap glow — the safe thread zone (bolt wrap when zapped)
    const gapH = wr.gapBottom - wr.gapTop;
    x.save();
    x.globalAlpha = wr.zapped ? 0.3 : 0.22;
    fillWrap(x, wr.zapped ? 'boltWarn' : 'ripple', 'rgba(120,200,255,0.13)', 160, sx, wr.gapTop);
    x.fillRect(sx - 34, wr.gapTop, 68, gapH);
    x.restore();

    // the wires themselves wear the panel wrap, darkened by a shade pass
    x.save();
    strokeWrap(x, 'wire', wr.zapped ? '#5a2b2b' : '#232a33', 120, worldX, 0);
    x.lineWidth = 4;
    sag(wr.gapTop);
    sag(wr.gapBottom);
    x.globalAlpha = 0.55;
    x.strokeStyle = wr.zapped ? '#3a1414' : '#141a21';
    x.lineWidth = 2;
    sag(wr.gapTop);
    sag(wr.gapBottom);
    x.restore();

    // occasional pole rising from the sea, pine-trunk wrap
    const poleWx = Math.floor(wr.wx / 900) * 900;
    const poleSx = px + (poleWx - worldX);
    if (poleSx > -40 && poleSx < w + 40) {
      const topY = Math.min(wr.gapTop, wr.gapBottom) - 90;
      const baseY = s.h * 0.98;
      x.save();
      strokeWrap(x, 'pole', '#1d242e', 90, poleWx, 0);
      x.lineWidth = 8;
      x.beginPath();
      x.moveTo(poleSx, baseY);
      x.lineTo(poleSx, topY);
      x.stroke();
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(poleSx - 26, topY + 44);
      x.lineTo(poleSx + 26, topY + 44);
      x.stroke();
      x.restore();
    }
  }
}

function drawThermals(x, s) {
  const { w } = s;
  const px = w * TUNE.playerScreenXFrac;
  for (const th of s.thermals) {
    const sx = px + (th.wx - s.worldX);
    if (sx < -120 || sx > w + 120) continue;
    const top = s.h * 0.08;
    const bot = s.h * 0.72;
    // golden column: gold wrap scrolling upward (healing light)
    x.save();
    x.globalAlpha = 0.4;
    fillWrap(x, 'thermal', 'rgba(255,195,95,0.3)', 150, sx, -s.t * 90);
    x.fillRect(sx - th.w / 2, top, th.w, bot - top);
    x.restore();
    const g = x.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(255,205,110,0)');
    g.addColorStop(0.55, 'rgba(255,195,95,0.18)');
    g.addColorStop(1, 'rgba(255,180,70,0.08)');
    x.fillStyle = g;
    x.fillRect(sx - th.w / 2, top, th.w, bot - top);
    x.save();
    x.globalAlpha = 0.8;
    strokeWrap(x, 'thermal', 'rgba(255,210,120,0.5)', 90, 0, -s.t * 60);
    x.lineWidth = 2.5;
    x.setLineDash([10, 14]);
    x.lineDashOffset = -s.t * 60;
    x.beginPath();
    x.moveTo(sx - th.w / 2, top);
    x.lineTo(sx - th.w / 2, bot);
    x.moveTo(sx + th.w / 2, top);
    x.lineTo(sx + th.w / 2, bot);
    x.stroke();
    x.restore();
    x.setLineDash([]);
  }
}

function drawTrees(x, s) {
  const { w, h, worldX } = s;
  const step = 26;
  const path = () => {
    x.beginPath();
    x.moveTo(-20, h + 20);
    for (let sx = -20; sx <= w + 20; sx += step) {
      const wx = worldX + (sx - w * TUNE.playerScreenXFrac);
      const top = treeTop(wx, h);
      x.lineTo(sx + step * 0.25, top - 26 - 8 * Math.abs(Math.sin(wx * 0.3)));
      x.lineTo(sx + step * 0.5, top);
      x.lineTo(sx + step * 0.75, top - 18 - 6 * Math.abs(Math.sin(wx * 0.23 + 1)));
      x.lineTo(sx + step, top);
    }
    x.lineTo(w + 20, h + 20);
    x.closePath();
  };
  // treeline wears the pine-forest wrap, shaded to a silhouette
  path();
  fillWrap(x, 'trees', '#1b2830', 300, worldX, 0);
  x.fill();
  path();
  x.fillStyle = 'rgba(16,30,38,0.62)';
  x.fill();
  x.save();
  x.globalAlpha = 0.7;
  strokeWrap(x, 'trees', 'rgba(60,90,105,0.5)', 160, worldX, 0);
  x.lineWidth = 2;
  x.beginPath();
  for (let sx = -20; sx <= w + 20; sx += step) {
    const wx = worldX + (sx - w * TUNE.playerScreenXFrac);
    const top = treeTop(wx, h);
    if (sx === -20) x.moveTo(sx, top);
    else x.lineTo(sx, top);
  }
  x.stroke();
  x.restore();
}

function drawStorm(x, s) {
  const { w, h, worldX } = s;
  const px = w * TUNE.playerScreenXFrac;
  const active = s.stormMode > 0;
  const approaching = s.stormWallX != null;

  if (approaching) {
    const wallSx = px + (s.stormWallX - worldX);
    if (wallSx < w + 300) {
      // storm wall: storm-sky wrap rolling in
      x.save();
      x.globalAlpha = 0.85;
      fillWrap(x, 'stormSky', 'rgba(40,52,72,0.85)', 360, worldX * 0.6, 0);
      x.fillRect(Math.max(0, wallSx), 0, w - Math.max(0, wallSx) + 100, h);
      x.restore();
      const g = x.createLinearGradient(wallSx, 0, w + 100, 0);
      g.addColorStop(0, 'rgba(40,52,72,0)');
      g.addColorStop(1, 'rgba(40,52,72,0.45)');
      x.fillStyle = g;
      x.fillRect(Math.max(0, wallSx), 0, w - Math.max(0, wallSx) + 100, h);
    }
  }
  if (active) {
    x.save();
    x.globalAlpha = 0.5;
    fillWrap(x, 'stormSky', 'rgba(28,36,54,0.42)', 380, worldX * 0.5, s.t * 20);
    x.fillRect(0, 0, w, h);
    x.restore();
    // rain streaks wear the spray-sheet wrap
    x.save();
    x.globalAlpha = 0.75;
    strokeWrap(x, 'rain', 'rgba(180,200,225,0.35)', 120, s.t * 300, s.t * 500);
    x.lineWidth = 2;
    x.beginPath();
    for (let i = 0; i < 46; i++) {
      const rx = ((i * 197.3 + s.t * 900) % (w + 40)) - 20;
      const ry = ((i * 311.7 + s.t * 1400) % (h + 40)) - 20;
      x.moveTo(rx, ry);
      x.lineTo(rx - 6, ry + 22);
    }
    x.stroke();
    x.restore();
  }
}

function drawBolts(x, s) {
  for (const b of s.bolts) {
    if (!b.struck) {
      // telegraph band wears the lightning panel wrap — dodge it,
      // a direct strike deals heavy damage
      const a = Math.max(0, 1 - b.timer / TUNE.boltTelegraph);
      x.save();
      x.globalAlpha = 0.22 + a * 0.4;
      fillWrap(x, 'boltWarn', 'rgba(255,90,90,0.2)', 200, s.t * 140, b.y);
      x.fillRect(0, b.y - TUNE.boltBandHalf, s.w, TUNE.boltBandHalf * 2);
      x.restore();
      x.fillStyle = `rgba(255,90,90,${0.06 + a * 0.12})`;
      x.fillRect(0, b.y - TUNE.boltBandHalf, s.w, TUNE.boltBandHalf * 2);
    } else if (b.flash > 0) {
      // the strike itself: lightning hero wrap along the jagged path
      x.save();
      x.globalAlpha = b.flash;
      strokeWrap(x, 'bolt', 'rgba(255,246,200,0.9)', 160, s.t * 400, b.y);
      x.lineWidth = 7;
      x.beginPath();
      const y0 = b.y;
      x.moveTo(-20, y0);
      for (let sx = 0; sx <= s.w + 20; sx += 34) {
        x.lineTo(sx, y0 + (Math.random() - 0.5) * 44);
      }
      x.stroke();
      x.strokeStyle = `rgba(255,255,255,${b.flash * 0.95})`;
      x.lineWidth = 1.8;
      x.stroke();
      x.restore();
    }
  }
}

const PARTICLE_WRAPS = {
  gold: 'particleGold',
  zap: 'particleZap',
  thread: 'particleThread',
  trail: 'particleTrail',
  blast: 'particleBlast',
};
const PARTICLE_FALLBACK = {
  gold: 'rgba(255,205,110,0.9)',
  zap: 'rgba(255,140,120,1)',
  thread: 'rgba(150,215,255,0.9)',
  trail: 'rgba(220,240,255,0.7)',
  blast: 'rgba(255,170,90,1)',
};

function drawParticles(x, s) {
  for (const p of s.particles) {
    const k = 1 - p.life / p.maxLife;
    x.save();
    x.globalAlpha = Math.max(0, k);
    fillWrap(
      x,
      PARTICLE_WRAPS[p.kind] || 'particleTrail',
      PARTICLE_FALLBACK[p.kind] || PARTICLE_FALLBACK.trail,
      70,
      p.x,
      p.y
    );
    x.beginPath();
    const r = (p.kind === 'blast' ? p.size * 2.2 : p.size) * k + 0.5;
    x.arc(p.x, p.y, r, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }
}

function drawPlayer(x, s, dpr) {
  if (s.blownUp) return; // blown up — only the blast remains
  if (!playerSprite || spriteDpr !== dpr) {
    playerSprite = makePlayerSprite(dpr);
    spriteDpr = dpr;
  }
  const px = s.w * TUNE.playerScreenXFrac;
  const S = 64;
  const tilt = Math.max(-0.5, Math.min(0.5, s.vy / 1400));
  x.save();
  x.translate(px, s.py);
  x.rotate(tilt);
  if (s.flow > 0.4) {
    x.save();
    x.globalAlpha = Math.min(1, (s.flow - 0.4) * 1.4);
    strokeWrap(x, 'ripple', 'rgba(140,220,255,0.8)', 90, s.t * 60, 0);
    x.lineWidth = 3;
    x.beginPath();
    x.arc(0, 0, 26 + Math.sin(s.t * 9) * 3, 0, Math.PI * 2);
    x.stroke();
    x.restore();
  }
  // hurt swimmer flickers with the bolt wrap
  if (s.zapTimer > 0.55) {
    x.save();
    x.globalAlpha = 0.55;
    fillWrap(x, 'bolt', 'rgba(255,240,190,0.6)', 64, s.t * 300, 0);
    x.beginPath();
    x.arc(0, 0, 24, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }
  x.drawImage(playerSprite, -S / 2, -S / 2, S, S);
  x.restore();
}

export function drawGame(ctx, s, dpr) {
  const { w, h } = s;
  const stormy = s.stormMode > 0;

  // sky wears its wrap (calm or storm), light wash over the top
  fillWrap(ctx, stormy ? 'stormSky' : 'sky', stormy ? '#7d8ea3' : '#a9c9ec', 420, s.worldX * 0.06, 0);
  ctx.fillRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (stormy) {
    sky.addColorStop(0, 'rgba(70,88,110,0.45)');
    sky.addColorStop(1, 'rgba(154,169,188,0.25)');
  } else {
    sky.addColorStop(0, 'rgba(110,168,221,0.35)');
    sky.addColorStop(0.55, 'rgba(169,201,236,0.15)');
    sky.addColorStop(1, 'rgba(220,235,251,0.3)');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  drawFarClouds(ctx, s);
  drawStorm(ctx, s);
  drawCloudSea(ctx, s);
  drawThermals(ctx, s);
  drawWires(ctx, s);
  drawTrees(ctx, s);
  drawBolts(ctx, s);
  drawParticles(ctx, s);
  drawPlayer(ctx, s, dpr);

  if (s.thermalGlow > 0) {
    ctx.fillStyle = `rgba(255,195,100,${s.thermalGlow * 0.16})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,235,235,${s.flash * 0.35})`;
    ctx.fillRect(0, 0, w, h);
  }
  // low-health danger vignette — one more strike could blow you up
  if (s.phase === 'playing' && s.health <= TUNE.boltDamage) {
    const pulse = 0.16 + 0.1 * Math.sin(s.t * 6);
    const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.85);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, `rgba(190,30,30,${pulse})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }
  if (s.slowmo > 0) {
    const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.85);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(20,30,50,0.35)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }
}

export function invalidateSprites() {
  playerSprite = null;
}
