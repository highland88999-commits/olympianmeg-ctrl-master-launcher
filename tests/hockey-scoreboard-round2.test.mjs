// tests/hockey-scoreboard-round2.test.mjs — Hockey Round 2, orders 5+6:
// the jumbotron's LIVE puck-cam feed and the cinematic goal animation
// (original procedural CGI — no footage, no assets).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  drawHockeyScoreboard, drawHockeyGoalCinematic, drawPuckCam, PUCK_CAM_WINDOW,
} from '../lib/sports/hockey-scoreboard.js';

function stubCtx() {
  const calls = [];
  const gradient = { addColorStop() { calls.push(['addColorStop']); } };
  return {
    calls,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: '',
    globalAlpha: 1,
    lineCap: '',
    fillRect(...a) { calls.push(['fillRect', ...a]); },
    strokeRect(...a) { calls.push(['strokeRect', ...a]); },
    fillText(text, x, y) { calls.push(['fillText', String(text), x, y]); },
    beginPath() { calls.push(['beginPath']); },
    arc(...a) { calls.push(['arc', ...a]); },
    fill() { calls.push(['fill']); },
    stroke() { calls.push(['stroke']); },
    save() { calls.push(['save']); },
    restore() { calls.push(['restore']); },
    translate(...a) { calls.push(['translate', ...a]); },
    scale(...a) { calls.push(['scale', ...a]); },
    rotate(...a) { calls.push(['rotate', ...a]); },
    moveTo(...a) { calls.push(['moveTo', ...a]); },
    lineTo(...a) { calls.push(['lineTo', ...a]); },
    closePath() { calls.push(['closePath']); },
    createRadialGradient(...a) { calls.push(['createRadialGradient', ...a]); return gradient; },
    createLinearGradient(...a) { calls.push(['createLinearGradient', ...a]); return gradient; },
  };
}

function texts(ctx) {
  return ctx.calls.filter((c) => c[0] === 'fillText').map((c) => c[1]);
}
function arcs(ctx) {
  return ctx.calls.filter((c) => c[0] === 'arc');
}

const FEED = {
  puck: { x: 0, z: 0 },
  players: [
    { x: 2, z: 1, team: 'blue', role: 'C' },
    { x: -3, z: -2, team: 'red', role: 'LW' },
    { x: 0, z: -8, team: 'red', role: 'G' },
    { x: 13, z: 2, team: 'blue', role: 'RD', benched: true },
  ],
};

test('scoreboard carries the LIVE puck-cam: players as dots, puck ringed in gold', () => {
  const ctx = stubCtx();
  drawHockeyScoreboard(ctx, 1024, 512, { blue: 2, red: 1, period: 'P1', clock: '12:08', feed: FEED });
  const t = texts(ctx);
  assert.ok(t.includes('LIVE'), 'LIVE tag drawn');
  assert.ok(t.includes('2') && t.includes('1'), 'score still drawn beside the feed');
  // 2 skaters + goalie dot + goalie ring + puck dot + puck ring + LIVE
  // dot = 7 arcs; the benched RD is NOT drawn.
  assert.equal(arcs(ctx).length, 7, `expected 7 arcs (2 skaters + goalie + ring + puck + ring + LIVE dot), got ${arcs(ctx).length}`);
});

test('the puck-cam follows the puck: the puck stays centred, the rink moves', () => {
  const ctx = stubCtx();
  // Puck at (2, 5): the window recentres on it, so the puck dot is at
  // the feed rect's centre while a player at (0,0) shifts away.
  drawPuckCam(ctx, 100, 50, 400, 400, { puck: { x: 2, z: 5 }, players: [{ x: 0, z: 0, team: 'blue', role: 'C' }] });
  const a = arcs(ctx);
  // arcs: player dot, puck dot, puck ring (LIVE dot is at a fixed corner).
  const puckDot = a.find((c) => c[3] === 6); // the puck's white dot, r=6
  assert.ok(puckDot, 'puck dot drawn');
  assert.equal(puckDot[1], 300, 'puck stays at the feed centre x');
  assert.equal(puckDot[2], 250, 'puck stays at the feed centre y');
  const playerDot = a.find((c) => c[3] === 7);
  assert.ok(playerDot, 'player dot drawn');
  assert.ok(Math.abs(playerDot[1] - 300) > 20, 'player at (0,0) is offset from the puck-centred view');
  assert.ok(Math.abs(playerDot[2] - 250) > 50, 'player at (0,0) is offset in z too');
});

test('the puck-cam window is 24 m and clamps inside the rink', () => {
  assert.equal(PUCK_CAM_WINDOW, 24);
  const ctx = stubCtx();
  // Puck in the corner: the window clamps, so the puck dot is off-centre
  // toward the corner instead of centred.
  drawPuckCam(ctx, 100, 50, 400, 400, { puck: { x: 14, z: 29 }, players: [] });
  const puckDot = arcs(ctx).find((c) => c[3] === 6);
  assert.ok(puckDot[1] > 300 && puckDot[2] > 250, 'corner puck sits off-centre (window clamped)');
});

test('goal cinematic: flash first, then GOAL! + scorer + new score, then fade', () => {
  // t=0: the flash fires (radial gradient), no GOAL! yet.
  let ctx = stubCtx();
  drawHockeyGoalCinematic(ctx, 1024, 512, { team: 'blue', scorer: 'BLUE #19', number: 19, blue: 2, red: 1, t: 0 });
  assert.ok(ctx.calls.some((c) => c[0] === 'createRadialGradient'), 'opening flash drawn');
  assert.ok(!texts(ctx).includes('GOAL!'), 'no GOAL! before the hero lands');
  // t=0.5: the hero is in and GOAL! + scorer + score are up.
  ctx = stubCtx();
  drawHockeyGoalCinematic(ctx, 1024, 512, { team: 'blue', scorer: 'BLUE #19', number: 19, blue: 2, red: 1, t: 0.5 });
  const t = texts(ctx);
  assert.ok(t.includes('GOAL!'), 'GOAL! drawn mid-animation');
  assert.ok(t.includes('BLUE #19'), 'scorer drawn');
  assert.ok(t.some((s) => s.includes('2') && s.includes('1')), 'new score drawn');
  // t=1: the animation has faded back (globalAlpha restored to 1).
  ctx = stubCtx();
  drawHockeyGoalCinematic(ctx, 1024, 512, { team: 'red', scorer: 'RED #77', number: 77, blue: 2, red: 2, t: 1 });
  assert.equal(ctx.globalAlpha, 1, 'alpha restored so the page can crossfade back to the board');
  assert.ok(texts(ctx).includes('RED #77'), 'red scorer drawn for a red goal');
});
