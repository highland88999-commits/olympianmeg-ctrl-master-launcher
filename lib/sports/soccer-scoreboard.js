// lib/sports/soccer-scoreboard.js — the hanging scoreboard's face.
//
// Pure drawing on a caller-supplied 2d context: no DOM, no three, so it is
// node-testable with a stub context. The page owns the canvas + texture and
// redraws whenever the HUD changes (score, half, clock). Mirrors
// lib/sports/hockey-scoreboard.js (Soccer Round 2).
//
// Board: 1024x512 (8x4 m on the wall). Left half = the score; right half
// = a LIVE ball-cam — a top-down pitch window that follows the ball
// (Soccer Round 2, orders 5+6). The goal cinematic (drawSoccerGoalCinematic)
// is a separate full-face takeover the page drives for a few seconds after
// a goal: a flash, a procedural hero silhouette of the scorer, then GOAL +
// scorer + new score. All original procedural CGI — no footage, no assets.

import { PITCH_W, PITCH_L, GOAL_W } from './soccer.js';

const TEAM_COLORS = { blue: '#3b82f6', red: '#ef4444' };

// The ball-cam window: metres of pitch shown around the ball.
export const BALL_CAM_WINDOW = 30;

// ---- Hanging scoreboard placement + header fade (Soccer Round fix) ----
// The board hangs at the far end (z = -(PITCH_L / 2 + 3)), 8 m wide x
// 4 m tall. It was lowered from centre y 7 to y 5.0 and still overlapped
// the DOM header at kickoff and clipped at the top edge — lowering alone
// cannot clear it at every camera position (the board rises toward the
// top edge as the camera moves away from it), so the hang is lowered
// again AND the board fades out while its projected top would cover the
// header. The fade is the guarantee; the lower hang is what the fan
// sees most of the time.
export const SCOREBOARD_CENTER_Y = 3.4; // board centre (top edge 5.4)
export const SCOREBOARD_TOP_Y = 5.4; // top edge of the 8x4 m board
export const SCOREBOARD_BOTTOM_Y = 1.4; // bottom edge
export const SCOREBOARD_TRIM_Y = 5.45; // gold trim just above the top edge
export const SCOREBOARD_CABLE_Y = 7.9; // cables centre (span 5.4..10.4)
// Opacity fade driven by the board's projected top edge (CSS px, from
// the page's project()): fully opaque once the top sits below the header
// + a margin, fully transparent once it would cover the header.
export const SCOREBOARD_FADE_TOP = 58; // DOM header bottom (CSS px)
export const SCOREBOARD_FADE_MARGIN = 8; // fully opaque once top >= 66
export function scoreboardOpacity(projectedTopPx) {
  const t = Number.isFinite(projectedTopPx) ? projectedTopPx : SCOREBOARD_FADE_TOP + SCOREBOARD_FADE_MARGIN;
  if (t <= SCOREBOARD_FADE_TOP) return 0;
  if (t >= SCOREBOARD_FADE_TOP + SCOREBOARD_FADE_MARGIN) return 1;
  return (t - SCOREBOARD_FADE_TOP) / SCOREBOARD_FADE_MARGIN;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Draw the scoreboard face.
 * @param {object} ctx - a 2d canvas context (real or stub)
 * @param {number} w - canvas width in px
 * @param {number} h - canvas height in px
 * @param {{ blue: number, red: number, half: string, clock: string, feed?: { players: Array<{x:number,z:number,team:string,role:string}>, ball: {x:number,z:number} } }} s - the game state to show
 */
export function drawSoccerScoreboard(ctx, w, h, s) {
  const blue = Number.isFinite(s.blue) ? s.blue : 0;
  const red = Number.isFinite(s.red) ? s.red : 0;
  const half = typeof s.half === 'string' && s.half ? s.half : 'H1';
  const clock = typeof s.clock === 'string' && s.clock ? s.clock : '';

  // Board
  ctx.fillStyle = '#0a1f0a';
  ctx.fillRect(0, 0, w, h);
  // Gold trim
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const splitX = w * 0.52; // left = score, right = ball-cam

  // ---- Left: the score ----
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 ${Math.round(h * 0.075)}px sans-serif`;
  ctx.fillText('OLYMPUS SOCCER', splitX / 2, h * 0.13);
  // Score, big
  ctx.font = `800 ${Math.round(h * 0.30)}px sans-serif`;
  ctx.fillStyle = TEAM_COLORS.blue;
  ctx.fillText(String(blue), splitX * 0.28, h * 0.52);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('–', splitX * 0.5, h * 0.52);
  ctx.fillStyle = TEAM_COLORS.red;
  ctx.fillText(String(red), splitX * 0.72, h * 0.52);
  // Team labels
  ctx.font = `700 ${Math.round(h * 0.07)}px sans-serif`;
  ctx.fillStyle = TEAM_COLORS.blue;
  ctx.fillText('BLUE', splitX * 0.28, h * 0.66);
  ctx.fillStyle = TEAM_COLORS.red;
  ctx.fillText('RED', splitX * 0.72, h * 0.66);
  // Half + clock
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 ${Math.round(h * 0.11)}px sans-serif`;
  ctx.fillText(`${half}${clock ? `  ${clock}` : ''}`, splitX / 2, h * 0.88);

  // Divider
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(splitX, h * 0.06);
  ctx.lineTo(splitX, h * 0.94);
  ctx.stroke();

  // ---- Right: the LIVE ball-cam ----
  drawBallCam(ctx, splitX + 8, h * 0.06, w - splitX - 16, h * 0.88, s.feed);
}

/**
 * Top-down pitch feed in a rect (x, y, fw, fh). The window follows the
 * ball: 30 m of pitch around it, clamped inside the touchlines. Players
 * are dots in team colours (keepers wear a white ring); the ball is a
 * white dot with a gold ring. No feed → the empty pitch + a BALL CAM label.
 * Pure + node-testable.
 */
export function drawBallCam(ctx, x, y, fw, fh, feed) {
  const ball = feed?.ball || { x: 0, z: 0 };
  const win = BALL_CAM_WINDOW;
  const scale = Math.min(fw, fh) / win;
  // Window centre follows the ball, clamped so the window never leaves the pitch.
  const cx = clamp(ball.x, -(PITCH_W / 2 - win / 2), PITCH_W / 2 - win / 2);
  const cz = clamp(ball.z, -(PITCH_L / 2 - win / 2), PITCH_L / 2 - win / 2);
  const ox = x + fw / 2; // screen centre of the feed rect
  const oy = y + fh / 2;
  const toScreen = (wx, wz) => ({ sx: ox + (wx - cx) * scale, sy: oy + (wz - cz) * scale });

  // Pitch background
  ctx.fillStyle = '#14532d';
  ctx.fillRect(x, y, fw, fh);
  // Touchline outline (the part of the pitch inside the window)
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.strokeRect(x, y, fw, fh);
  // Pitch lines that fall inside the window
  const line = (z, color, width = 2) => {
    const a = toScreen(-PITCH_W / 2, z);
    const b = toScreen(PITCH_W / 2, z);
    if (a.sy < y - 4 || a.sy > y + fh + 4) return; // outside the window
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(Math.max(x, a.sx), a.sy);
    ctx.lineTo(Math.min(x + fw, b.sx), b.sy);
    ctx.stroke();
  };
  line(0, '#f8fafc', 3); // halfway line
  line(PITCH_L / 2, '#f8fafc', 2);
  line(-PITCH_L / 2, '#f8fafc', 2);
  // Goals (small rects on the goal lines)
  for (const gz of [PITCH_L / 2, -PITCH_L / 2]) {
    const c = toScreen(0, gz);
    if (c.sy < y || c.sy > y + fh) continue;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.sx - (GOAL_W / 2) * scale, c.sy - 3, GOAL_W * scale, 6);
  }
  // Centre circle (when it falls inside the window)
  const cc = toScreen(0, 0);
  if (cc.sx > x - 40 && cc.sx < x + fw + 40 && cc.sy > y - 40 && cc.sy < y + fh + 40) {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cc.sx, cc.sy, 6 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Players
  const players = (feed && Array.isArray(feed.players)) ? feed.players : [];
  for (const p of players) {
    const c = toScreen(p.x, p.z);
    if (c.sx < x - 8 || c.sx > x + fw + 8 || c.sy < y - 8 || c.sy > y + fh + 8) continue;
    ctx.fillStyle = TEAM_COLORS[p.team] || '#94a3b8';
    ctx.beginPath();
    ctx.arc(c.sx, c.sy, p.role === 'gk' ? 8 : 7, 0, Math.PI * 2);
    ctx.fill();
    if (p.role === 'gk') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.sx, c.sy, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Ball: white dot, gold ring — the thing the camera is following.
  const pc = toScreen(ball.x, ball.z);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(pc.sx, pc.sy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(pc.sx, pc.sy, 10, 0, Math.PI * 2);
  ctx.stroke();

  // LIVE tag
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(x + 14, y + 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 ${Math.round(fh * 0.05)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('LIVE', x + 26, y + 20);
  ctx.textAlign = 'center';
}

/**
 * The goal cinematic — a full-face takeover for a few seconds after a
 * goal (Soccer Round 2; same language as the hockey cinematic Merlin
 * confirmed Nov 29 ~14:45 — built here as ORIGINAL procedural CGI:
 * no footage, no assets).
 *
 * t runs 0 → 1 over the animation (~3.6 s):
 *   0.00–0.25  gold/white flash bursts over the pitch
 *   0.10–0.80  a backlit hero silhouette of the scorer fades + scales in
 *   0.40–1.00  huge GOAL! + scorer + new score
 *   0.90–1.00  fade back toward the normal board
 * Pure + node-testable (t is the only input).
 */
export function drawSoccerGoalCinematic(ctx, w, h, g) {
  const t = clamp(typeof g?.t === 'number' ? g.t : 0, 0, 1);
  const team = g?.team === 'red' ? 'red' : 'blue';
  const teamColor = TEAM_COLORS[team];
  const scorer = typeof g?.scorer === 'string' && g.scorer ? g.scorer : (team === 'blue' ? 'BLUE' : 'RED');
  const blue = Number.isFinite(g?.blue) ? g.blue : 0;
  const red = Number.isFinite(g?.red) ? g.red : 0;
  const number = (g && Number.isFinite(g.number)) ? g.number : null;
  const fadeOut = t > 0.9 ? 1 - (t - 0.9) / 0.1 : 1;

  // Backdrop: deep stadium dark
  ctx.globalAlpha = fadeOut;
  ctx.fillStyle = '#052e12';
  ctx.fillRect(0, 0, w, h);

  // Opening flash: gold radial burst, strongest at t=0.
  const flash = t < 0.25 ? 1 - t / 0.25 : 0;
  if (flash > 0) {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
    grad.addColorStop(0, `rgba(251, 191, 36, ${0.9 * flash})`);
    grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.5 * flash})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Hero silhouette: fades + scales in 0.10–0.35, holds, fades 0.75–1.
  const heroIn = clamp((t - 0.1) / 0.25, 0, 1);
  const heroOut = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
  const heroA = heroIn * heroOut * fadeOut;
  if (heroA > 0) {
    const hx = w * 0.30;
    const hy = h * 0.56;
    const s = (0.7 + 0.3 * heroIn) * h / 512;
    // Backlight glow behind the hero, team colour.
    const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, h * 0.55);
    glow.addColorStop(0, team === 'blue' ? `rgba(59, 130, 246, ${0.55 * heroA})` : `rgba(239, 68, 68, ${0.55 * heroA})`);
    glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    // Light rays fanning from behind the hero's head.
    ctx.save();
    ctx.globalAlpha = 0.18 * heroA;
    ctx.fillStyle = '#fbbf24';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(hx, hy - 60 * s);
      ctx.rotate((i * 0.35) + 0.1 * Math.sin(t * 6));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-14 * s, -h * 0.5);
      ctx.lineTo(14 * s, -h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    // The hero: head, team-colour kit, both arms raised in celebration.
    ctx.save();
    ctx.globalAlpha = heroA;
    ctx.translate(hx, hy);
    ctx.scale(s, s);
    // Legs (mid-stride)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 60);
    ctx.lineTo(-34, 150);
    ctx.moveTo(10, 60);
    ctx.lineTo(38, 148);
    ctx.stroke();
    // Kit torso (team colour, broad shoulders)
    ctx.fillStyle = teamColor;
    ctx.beginPath();
    ctx.moveTo(-62, -30);
    ctx.lineTo(62, -30);
    ctx.lineTo(48, 70);
    ctx.lineTo(-48, 70);
    ctx.closePath();
    ctx.fill();
    // Kit number, white
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(number ?? ''), 0, 34);
    // Head
    ctx.fillStyle = '#d9a066';
    ctx.beginPath();
    ctx.arc(0, -62, 34, 0, Math.PI * 2);
    ctx.fill();
    // Raised arms (the celebration)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-52, -14);
    ctx.lineTo(-108, -108);
    ctx.moveTo(52, -14);
    ctx.lineTo(108, -108);
    ctx.stroke();
    // The ball at the hero's feet
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(52, 150, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // GOAL! + scorer + new score: pop in 0.40–0.55, hold, fade with the rest.
  const goalIn = clamp((t - 0.4) / 0.15, 0, 1);
  if (goalIn > 0) {
    const gx = w * 0.68;
    ctx.save();
    ctx.globalAlpha = goalIn * fadeOut;
    ctx.textAlign = 'center';
    const pop = 1.25 - 0.25 * goalIn;
    ctx.translate(gx, h * 0.42);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#fbbf24';
    ctx.font = `800 ${Math.round(h * 0.26)}px sans-serif`;
    ctx.fillText('GOAL!', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = goalIn * fadeOut;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 ${Math.round(h * 0.09)}px sans-serif`;
    ctx.fillText(scorer, gx, h * 0.58);
    ctx.fillStyle = teamColor;
    ctx.font = `800 ${Math.round(h * 0.13)}px sans-serif`;
    ctx.fillText(`${blue} – ${red}`, gx, h * 0.76);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
