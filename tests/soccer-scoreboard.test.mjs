// tests/soccer-scoreboard.test.mjs — Soccer Round 2: the hanging
// scoreboard (score + LIVE ball-cam) and the goal cinematic. Stub 2d
// context — no DOM. Mirrors tests/hockey-scoreboard-round2.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALL_CAM_WINDOW, drawSoccerScoreboard, drawSoccerGoalCinematic,
} from '../lib/sports/soccer-scoreboard.js';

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

const feed = {
  players: [
    { x: 0, z: 0, team: 'blue', role: 'fw' },
    { x: 2, z: -3, team: 'red', role: 'gk' },
  ],
  ball: { x: 0, z: 0 },
};

test('draws the score, teams, half and clock', () => {
  const ctx = stubCtx();
  drawSoccerScoreboard(ctx, 1024, 512, { blue: 3, red: 2, half: 'H1', clock: '8:52', feed });
  const t = texts(ctx);
  assert.ok(t.includes('3'), 'blue score drawn');
  assert.ok(t.includes('2'), 'red score drawn');
  assert.ok(t.includes('BLUE'), 'blue label drawn');
  assert.ok(t.includes('RED'), 'red label drawn');
  assert.ok(t.includes('OLYMPUS SOCCER'), 'title drawn');
  assert.ok(t.some((s) => s.includes('H1') && s.includes('8:52')), 'half + clock drawn');
  assert.ok(t.includes('LIVE'), 'ball-cam is labelled LIVE');
  assert.ok(ctx.calls.some((c) => c[0] === 'fillRect'), 'board painted');
  assert.ok(ctx.calls.some((c) => c[0] === 'strokeRect'), 'gold trim drawn');
});

test('handles a second half and bad numbers', () => {
  const ctx = stubCtx();
  drawSoccerScoreboard(ctx, 1024, 512, { blue: NaN, red: undefined, half: 'H2', clock: '' });
  const t = texts(ctx);
  assert.ok(t.includes('0'), 'bad scores default to 0');
  assert.ok(t.some((s) => s.includes('H2')), 'second half drawn');
});

test('ball-cam follows the ball and draws players + ball', () => {
  const ctx = stubCtx();
  drawSoccerScoreboard(ctx, 1024, 512, { blue: 0, red: 0, half: 'H1', clock: '10:00', feed });
  // Players are dots, the ball a dot + gold ring: arcs drawn.
  const arcs = ctx.calls.filter((c) => c[0] === 'arc');
  assert.ok(arcs.length >= 4, `expected player + ball arcs, got ${arcs.length}`);
  // No feed at all still draws the pitch + LIVE label, never throws.
  const ctx2 = stubCtx();
  drawSoccerScoreboard(ctx2, 1024, 512, { blue: 1, red: 0, half: 'H1', clock: '9:00' });
  assert.ok(texts(ctx2).includes('LIVE'));
});

test('ball-cam window is 30 m of pitch', () => {
  assert.equal(BALL_CAM_WINDOW, 30);
});

test('goal cinematic: flash, hero, GOAL + scorer + new score', () => {
  // t = 0.5: the hero is in and GOAL! is up.
  const ctx = stubCtx();
  drawSoccerGoalCinematic(ctx, 1024, 512, { t: 0.5, team: 'blue', scorer: 'BLUE #9', number: 9, blue: 2, red: 1 });
  const t = texts(ctx);
  assert.ok(t.includes('GOAL!'), 'GOAL! drawn');
  assert.ok(t.includes('BLUE #9'), 'scorer drawn');
  assert.ok(t.some((s) => s.includes('2') && s.includes('1')), 'new score drawn');
  assert.ok(ctx.calls.some((c) => c[0] === 'createRadialGradient'), 'flash glow drawn');
  // t = 0: the flash is at full strength, GOAL! not yet up.
  const ctx0 = stubCtx();
  drawSoccerGoalCinematic(ctx0, 1024, 512, { t: 0, team: 'red', scorer: 'RED #10', blue: 0, red: 1 });
  assert.ok(!texts(ctx0).includes('GOAL!'), 'GOAL! waits for the hero');
  // t = 1: faded out, nothing crashes.
  const ctx1 = stubCtx();
  drawSoccerGoalCinematic(ctx1, 1024, 512, { t: 1, team: 'blue', scorer: 'BLUE #9', blue: 3, red: 1 });
  assert.ok(ctx1.calls.length > 0, 'final frame still paints');
});

test('goal cinematic defaults to blue and clamps t', () => {
  const ctx = stubCtx();
  drawSoccerGoalCinematic(ctx, 1024, 512, { t: 2, team: 'purple', scorer: '', blue: 1, red: 0 });
  assert.ok(texts(ctx).includes('GOAL!'), 't clamped to 1, still draws');
});
