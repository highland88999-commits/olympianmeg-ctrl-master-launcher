// Hockey scoreboard drawing tests (stub 2d context — no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawHockeyScoreboard } from '../lib/sports/hockey-scoreboard.js';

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

test('draws the score, teams, period and clock', () => {
  const ctx = stubCtx();
  drawHockeyScoreboard(ctx, 1024, 448, { blue: 3, red: 2, period: 'P2', clock: '1:23' });
  const t = texts(ctx);
  assert.ok(t.includes('3'), 'blue score drawn');
  assert.ok(t.includes('2'), 'red score drawn');
  assert.ok(t.includes('BLUE'), 'blue label drawn');
  assert.ok(t.includes('RED'), 'red label drawn');
  assert.ok(t.includes('OLYMPUS HOCKEY'), 'title drawn');
  assert.ok(t.some((s) => s.includes('P2') && s.includes('1:23')), 'period + clock drawn');
  assert.ok(ctx.calls.some((c) => c[0] === 'fillRect'), 'board painted');
  assert.ok(ctx.calls.some((c) => c[0] === 'strokeRect'), 'gold trim drawn');
});

test('handles a shootout (empty clock) and bad numbers', () => {
  const ctx = stubCtx();
  drawHockeyScoreboard(ctx, 1024, 448, { blue: NaN, red: undefined, period: 'SO', clock: '' });
  const t = texts(ctx);
  assert.ok(t.includes('0'), 'bad scores default to 0');
  assert.ok(t.some((s) => s.includes('SO')), 'shootout period drawn');
  assert.ok(!t.some((s) => s.trim().endsWith('undefined')), 'no undefined text');
});
