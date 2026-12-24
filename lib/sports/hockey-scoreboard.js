// lib/sports/hockey-scoreboard.js — the hanging jumbotron's face.
//
// Pure drawing on a caller-supplied 2d context: no DOM, no three, so it is
// node-testable with a stub context. The page owns the canvas + texture and
// redraws whenever the HUD changes (score, period, clock).
//
// Board: 1024x512 (8x4 m on the wall). Left half = the score; right half
// = a LIVE puck-cam — a top-down rink window that follows the puck
// (Hockey Round 2, orders 5+6). The goal cinematic (drawHockeyGoalCinematic)
// is a separate full-face takeover the page drives for a few seconds after
// a goal: a flash, a procedural hero silhouette of the scorer, then GOAL +
// scorer + new score. All original procedural CGI — no footage, no assets.

import { RINK_W, RINK_L, BLUE_LINE_Z, GOAL_LINE_Z, GOAL_W } from './hockey.js';

const TEAM_COLORS = { blue: '#3b82f6', red: '#ef4444' };

// Wrapped panel pattern under the board's content (Merlin, Dec 23
// 2026: wrap the components of the scoreboard — the physical housing
// wears catalog wraps in the page; the face wears this mirrored
// diagonal panel pattern so no part of the board is bare flat fill).
function drawWrapPattern(ctx, x, y, w, h, stripe) {
  ctx.save();
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 10;
  ctx.beginPath();
  const step = 72;
  for (let d = -h; d < w + h; d += step) {
    ctx.moveTo(x + d, y + h);
    ctx.lineTo(x + d + h, y);
    ctx.moveTo(x + d + h, y + h);
    ctx.lineTo(x + d, y);
  }
  ctx.stroke();
  ctx.restore();
}

// The puck-cam window: metres of rink shown around the puck.
export const PUCK_CAM_WINDOW = 24;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Draw the scoreboard face.
 * @param {object} ctx - a 2d canvas context (real or stub)
 * @param {number} w - canvas width in px
 * @param {number} h - canvas height in px
 * @param {{ blue: number, red: number, period: string, clock: string, blueColor?: string, redColor?: string, blueName?: string, redName?: string, feed?: { players: Array<{x:number,z:number,team:string,role:string,benched?:boolean}>, puck: {x:number,z:number} } }} s - the game state to show. blueColor/redColor + blueName/redName are the teams' ACTUAL jersey colours and names (round 5: the board label follows the picked design's colour, so the board and the ice agree); they default to the old BLUE/RED.
 */
export function drawHockeyScoreboard(ctx, w, h, s) {
  const blue = Number.isFinite(s.blue) ? s.blue : 0;
  const red = Number.isFinite(s.red) ? s.red : 0;
  const period = typeof s.period === 'string' && s.period ? s.period : 'P1';
  const clock = typeof s.clock === 'string' && s.clock ? s.clock : '';
  const blueColor = typeof s.blueColor === 'string' && s.blueColor ? s.blueColor : TEAM_COLORS.blue;
  const redColor = typeof s.redColor === 'string' && s.redColor ? s.redColor : TEAM_COLORS.red;
  const blueName = typeof s.blueName === 'string' && s.blueName ? s.blueName : 'BLUE';
  const redName = typeof s.redName === 'string' && s.redName ? s.redName : 'RED';

  // Board — wrapped panel pattern under the score.
  ctx.fillStyle = '#0a1020';
  ctx.fillRect(0, 0, w, h);
  drawWrapPattern(ctx, 0, 0, w, h, 'rgba(56, 89, 150, 0.20)');
  // Gold trim
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const splitX = w * 0.52; // left = score, right = puck-cam

  // ---- Left: the score ----
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 ${Math.round(h * 0.075)}px sans-serif`;
  ctx.fillText('OLYMPUS HOCKEY', splitX / 2, h * 0.13);
  // Score, big
  ctx.font = `800 ${Math.round(h * 0.30)}px sans-serif`;
  ctx.fillStyle = blueColor;
  ctx.fillText(String(blue), splitX * 0.28, h * 0.52);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('–', splitX * 0.5, h * 0.52);
  ctx.fillStyle = redColor;
  ctx.fillText(String(red), splitX * 0.72, h * 0.52);
  // Team labels — the ACTUAL jersey colour names (round 5), in the actual colours.
  ctx.font = `700 ${Math.round(h * 0.07)}px sans-serif`;
  ctx.fillStyle = blueColor;
  ctx.fillText(blueName, splitX * 0.28, h * 0.66);
  ctx.fillStyle = redColor;
  ctx.fillText(redName, splitX * 0.72, h * 0.66);
  // Period + clock
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 ${Math.round(h * 0.11)}px sans-serif`;
  ctx.fillText(`${period}${clock ? `  ${clock}` : ''}`, splitX / 2, h * 0.88);

  // Divider
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(splitX, h * 0.06);
  ctx.lineTo(splitX, h * 0.94);
  ctx.stroke();

  // ---- Right: the LIVE puck-cam ----
  drawPuckCam(ctx, splitX + 8, h * 0.06, w - splitX - 16, h * 0.88, s.feed, { blue: blueColor, red: redColor });
}

/**
 * Top-down rink feed in a rect (x, y, fw, fh). The window follows the
 * puck: 24 m of rink around it, clamped inside the boards. Players are
 * dots in team colours (goalies wear a white ring); the puck is a white
 * dot with a gold ring. No feed → the empty rink + a PUCK CAM label.
 * Pure + node-testable.
 */
export function drawPuckCam(ctx, x, y, fw, fh, feed, colors = TEAM_COLORS) {
  const puck = feed?.puck || { x: 0, z: 0 };
  const win = PUCK_CAM_WINDOW;
  const scale = Math.min(fw, fh) / win;
  // Window centre follows the puck, clamped so the window never leaves the rink.
  const cx = clamp(puck.x, -(RINK_W / 2 - win / 2), RINK_W / 2 - win / 2);
  const cz = clamp(puck.z, -(RINK_L / 2 - win / 2), RINK_L / 2 - win / 2);
  const ox = x + fw / 2; // screen centre of the feed rect
  const oy = y + fh / 2;
  const toScreen = (wx, wz) => ({ sx: ox + (wx - cx) * scale, sy: oy + (wz - cz) * scale });

  // Rink background — same wrapped panel pattern, quieter.
  ctx.fillStyle = '#0f1b33';
  ctx.fillRect(x, y, fw, fh);
  drawWrapPattern(ctx, x, y, fw, fh, 'rgba(56, 89, 150, 0.14)');
  // Boards outline (the part of the rink inside the window)
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.strokeRect(x, y, fw, fh);
  // Rink lines that fall inside the window
  const line = (z, color, width = 2) => {
    const a = toScreen(-RINK_W / 2, z);
    const b = toScreen(RINK_W / 2, z);
    if (a.sy < y - 4 || a.sy > y + fh + 4) return; // outside the window
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(Math.max(x, a.sx), a.sy);
    ctx.lineTo(Math.min(x + fw, b.sx), b.sy);
    ctx.stroke();
  };
  line(0, '#94a3b8', 3); // centre red line
  line(BLUE_LINE_Z, '#3b82f6', 3);
  line(-BLUE_LINE_Z, '#3b82f6', 3);
  line(GOAL_LINE_Z, '#ef4444', 2);
  line(-GOAL_LINE_Z, '#ef4444', 2);
  // Nets (small rects on the goal lines)
  for (const gz of [GOAL_LINE_Z, -GOAL_LINE_Z]) {
    const c = toScreen(0, gz);
    if (c.sy < y || c.sy > y + fh) continue;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.sx - (GOAL_W / 2) * scale, c.sy - 3, GOAL_W * scale, 6);
  }
  // Players
  const players = (feed && Array.isArray(feed.players)) ? feed.players : [];
  for (const p of players) {
    if (p.benched) continue; // benched skaters are off the play
    const c = toScreen(p.x, p.z);
    if (c.sx < x - 8 || c.sx > x + fw + 8 || c.sy < y - 8 || c.sy > y + fh + 8) continue;
    ctx.fillStyle = (colors && colors[p.team]) || TEAM_COLORS[p.team] || '#94a3b8';
    ctx.beginPath();
    ctx.arc(c.sx, c.sy, p.role === 'G' ? 8 : 7, 0, Math.PI * 2);
    ctx.fill();
    if (p.role === 'G') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.sx, c.sy, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Puck: white dot, gold ring — the thing the camera is following.
  const pc = toScreen(puck.x, puck.z);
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
 * goal (Hockey Round 2, order 6; Merlin confirmed the cinematic feel
 * Nov 29 ~14:45 from his Marvel fan edit — built here as ORIGINAL
 * procedural CGI: no Marvel footage, characters or assets).
 *
 * t runs 0 → 1 over the animation (~3.6 s):
 *   0.00–0.25  gold/white flash bursts over the rink
 *   0.10–0.80  a backlit hero silhouette of the scorer fades + scales in
 *   0.40–1.00  huge GOAL! + scorer + new score
 *   0.90–1.00  fade back toward the normal board
 * Pure + node-testable (t is the only input).
 */
export function drawHockeyGoalCinematic(ctx, w, h, g) {
  const t = clamp(typeof g?.t === 'number' ? g.t : 0, 0, 1);
  const team = g?.team === 'red' ? 'red' : 'blue';
  // Round 5: the hero jersey + score wear the team's ACTUAL jersey colour.
  const teamColor = team === 'blue'
    ? (typeof g?.blueColor === 'string' && g.blueColor ? g.blueColor : TEAM_COLORS.blue)
    : (typeof g?.redColor === 'string' && g.redColor ? g.redColor : TEAM_COLORS.red);
  const scorer = typeof g?.scorer === 'string' && g.scorer ? g.scorer : (team === 'blue' ? 'BLUE' : 'RED');
  const blue = Number.isFinite(g?.blue) ? g.blue : 0;
  const red = Number.isFinite(g?.red) ? g.red : 0;
  const number = (g && Number.isFinite(g.number)) ? g.number : null;
  const fadeOut = t > 0.9 ? 1 - (t - 0.9) / 0.1 : 1;

  // Backdrop: deep arena dark
  ctx.globalAlpha = fadeOut;
  ctx.fillStyle = '#070d1d';
  ctx.fillRect(0, 0, w, h);
  drawWrapPattern(ctx, 0, 0, w, h, 'rgba(251, 191, 36, 0.10)');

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
    // The hero: white helmet, team-colour jersey, stick raised high.
    ctx.save();
    ctx.globalAlpha = heroA;
    ctx.translate(hx, hy);
    ctx.scale(s, s);
    // Legs (skating stance)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 60);
    ctx.lineTo(-34, 150);
    ctx.moveTo(10, 60);
    ctx.lineTo(38, 148);
    ctx.stroke();
    // Jersey torso (team colour, broad shoulders)
    ctx.fillStyle = teamColor;
    ctx.beginPath();
    ctx.moveTo(-62, -30);
    ctx.lineTo(62, -30);
    ctx.lineTo(48, 70);
    ctx.lineTo(-48, 70);
    ctx.closePath();
    ctx.fill();
    // Jersey number, white
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(number ?? ''), 0, 34);
    // Helmet (white) with a team-colour stripe
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -62, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = teamColor;
    ctx.fillRect(-34, -70, 68, 10);
    // Raised arm + stick (the celebration)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(52, -14);
    ctx.lineTo(108, -108);
    ctx.stroke();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(108, -108);
    ctx.lineTo(168, -196);
    ctx.stroke();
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
