// tests/racket-dec16.test.mjs — Merlin Dec 16: table tennis 11-0 fix
// (tap paddle to ball, buffered contact, aim, fair AI/serve) + tennis
// service boxes/crowd/camera. Simulation, not just wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRacket, stepRacket, serveRacket } from '../lib/sports/tennis.js';
import { RACKET_WRAPS } from '../lib/sports/racket-wraps.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const R05 = () => 0.5;

// Simulate: AI serves, human taps HIT once when ball bounces their side.
function humanReturnsServe(seedRng) {
  const s = createRacket('table');
  s.serving = 'ai';
  serveRacket(s, seedRng);
  let tapped = false; let returned = false;
  for (let i = 0; i < 600 && s.status === 'rally'; i++) {
    const b = s.ball;
    const act = !tapped && b.serve === null && b.bounces >= 1 && b.lastBounceSide === 'you';
    if (act) tapped = true;
    stepRacket(s, 1 / 60, { mx: 0, mz: 0, act, aimX: 0.8 }, seedRng);
    if (s.events.some((e) => e.type === 'hit' && e.hitter === 'you')) returned = true;
    if (returned) break;
  }
  return { returned, aimVx: s.ball.vx };
}
t('table: one tap returns the AI serve (was 11-0)', () => {
  const r = humanReturnsServe(R05);
  assert.ok(r.returned);
});
t('table: aim right sends ball right', () => {
  const r = humanReturnsServe(R05);
  assert.ok(r.aimVx > 0, `vx=${r.aimVx}`);
});
t('table: AI can actually miss (one attempt, not 95%/frame)', () => {
  // Ball heading to AI, AI in position, rng high = miss roll.
  const s = createRacket('table');
  s.status = 'rally';
  Object.assign(s.ball, {
    x: 0, y: 0.95, z: -0.8, vx: 0, vy: 0.5, vz: -2,
    lastHit: 'you', serve: null, servePhase: null, bounces: 1,
    lastBounceSide: 'ai', toSide: 'ai', touchedReceiver: true,
  });
  s.ai.x = 0; s.ai.z = -1.2;
  let aiHit = false;
  for (let i = 0; i < 90 && s.status === 'rally'; i++) {
    stepRacket(s, 1 / 60, null, () => 0.99);
    if (s.events.some((e) => e.type === 'hit' && e.hitter === 'ai')) aiHit = true;
  }
  assert.equal(aiHit, false);
  assert.equal(s.score.you, 1, 'point to you when AI misses');
});
t('table: rally is winnable — scripted human scores', () => {
  const s = createRacket('table');
  let guard = 0;
  while (s.status !== 'done' && guard++ < 200) {
    if (s.status === 'serve') { serveRacket(s, R05); continue; }
    const b = s.ball;
    const act = b.serve === null && b.bounces >= 1 && b.lastBounceSide === 'you' && b.vz > -0.5;
    stepRacket(s, 1 / 60, { mx: 0, mz: 0, act, aimX: (guard % 2 ? 0.9 : -0.9) }, () => 0.99);
  }
  assert.ok(s.score.you > 0, `score ${s.score.you}-${s.score.ai}`);
});
t('wraps expanded: tennis 16, table 14, unique', () => {
  assert.equal(RACKET_WRAPS.filter((w) => w.dir === 'tennis').length, 16);
  assert.equal(RACKET_WRAPS.filter((w) => w.dir === 'table-tennis').length, 14);
  assert.equal(new Set(RACKET_WRAPS.map((w) => w.id)).size, RACKET_WRAPS.length);
});
t('tennis page: service boxes, centre line, side crowd, camera follow', () => {
  const src = readFileSync(new URL('../app/tennis/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('mkLine(d.W, 0.1, 0, 6.4)'));
  assert.ok(src.includes('mkLine(0.1, 12.8, 0, 0)'));
  assert.ok(src.includes('SINGLES_W'));
  assert.ok(src.includes('crowd on ALL sides'));
  assert.ok(src.includes('state.you.x * 0.72'));
  assert.ok(src.includes('paddingRight: 76'));
});
t('table page: proper arms, trail, table view, tap aim', () => {
  const src = readFileSync(new URL('../app/table-tennis/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('mkArm'));
  assert.ok(src.includes('trailHist'));
  assert.ok(src.includes('camera.position.set(state.you.x * 0.35, 3.1, 4.6)'));
  assert.ok(src.includes('Tap where you want the ball'));
  assert.ok(src.includes('table-paddle-front'));
});
console.log(`${n} passed`);
