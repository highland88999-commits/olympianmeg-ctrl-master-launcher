// lib/sports/hockey-scoreboard.js — the hanging jumbotron's face.
//
// Pure drawing on a caller-supplied 2d context: no DOM, no three, so it is
// node-testable with a stub context. The page owns the canvas + texture and
// redraws whenever the HUD changes (score, period, clock).

/**
 * Draw the scoreboard face.
 * @param {object} ctx - a 2d canvas context (real or stub)
 * @param {number} w - canvas width in px
 * @param {number} h - canvas height in px
 * @param {{ blue: number, red: number, period: string, clock: string }} s - the game state to show
 */
export function drawHockeyScoreboard(ctx, w, h, s) {
  const blue = Number.isFinite(s.blue) ? s.blue : 0;
  const red = Number.isFinite(s.red) ? s.red : 0;
  const period = typeof s.period === 'string' && s.period ? s.period : 'P1';
  const clock = typeof s.clock === 'string' && s.clock ? s.clock : '';

  // Board
  ctx.fillStyle = '#0a1020';
  ctx.fillRect(0, 0, w, h);
  // Gold trim
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  // Title
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 ${Math.round(h * 0.09)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('OLYMPUS HOCKEY', w / 2, h * 0.13);
  // Score, big
  ctx.font = `800 ${Math.round(h * 0.34)}px sans-serif`;
  ctx.fillStyle = '#3b82f6';
  ctx.fillText(String(blue), w * 0.28, h * 0.55);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('–', w * 0.5, h * 0.55);
  ctx.fillStyle = '#ef4444';
  ctx.fillText(String(red), w * 0.72, h * 0.55);
  // Team labels
  ctx.font = `700 ${Math.round(h * 0.08)}px sans-serif`;
  ctx.fillStyle = '#3b82f6';
  ctx.fillText('BLUE', w * 0.28, h * 0.68);
  ctx.fillStyle = '#ef4444';
  ctx.fillText('RED', w * 0.72, h * 0.68);
  // Period + clock
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 ${Math.round(h * 0.13)}px sans-serif`;
  ctx.fillText(`${period}${clock ? `  ${clock}` : ''}`, w * 0.5, h * 0.88);
}
