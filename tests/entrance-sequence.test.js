// tests/entrance-sequence.test.js — Headless tests for the entrance state machine.
// (Dec 4, 2026 — Merlin) The hub intro is two videos, sequential: the
// welcome montage (video1, 60 s) then the Earth 2 + Sonic video (video2,
// 60.4 s). Both skippable: skipping video 1 advances to video 2; skipping
// video 2 ends the intro. The old ~11 s code cinematic (static → speech →
// glitch → commander → drop) is gone.
// Run: node tests/entrance-sequence.test.js (from the repo root). No browser, no network.
import {
  INTRO_SKIP_KEY,
  PHASES,
  TOTAL_DURATION_MS,
  createEntranceMachine,
} from '../lib/entrance-sequence.js';

let passed = 0;
let failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

// in-memory localStorage stand-in
function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

// --- sequence: two videos, order, lengths ----------------------------------
t('exactly 2 phases', PHASES.length === 2);
t('phase order is video1 then video2', PHASES.map((p) => p.id).join(',') === 'video1,video2');
t('video1 is the welcome montage', PHASES[0].src === '/videos/hub-intro/welcome-montage.mp4');
t('video2 is the Earth 2 + Sonic video', PHASES[1].src === '/videos/hub-intro/earth2-sonic.mp4');
t('video1 is 60 s', PHASES[0].durationMs === 60000);
t('video2 is 60.4 s', PHASES[1].durationMs === 60400);
t('total runtime is ~120.4 s', TOTAL_DURATION_MS === 120400);

// --- autoplay: fresh visitor plays, skipper does not ------------------------
{
  const m = createEntranceMachine(memStorage());
  t('fresh storage: shouldAutoPlay true', m.shouldAutoPlay() === true);
}
{
  const s = memStorage();
  s.setItem(INTRO_SKIP_KEY, '1');
  const m = createEntranceMachine(s);
  t('skip flag set: shouldAutoPlay false', m.shouldAutoPlay() === false);
}
{
  const m = createEntranceMachine(null);
  t('null storage: shouldAutoPlay true, no throw', m.shouldAutoPlay() === true);
}
{
  const bad = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
  const m = createEntranceMachine(bad);
  t('throwing storage: shouldAutoPlay degrades gracefully', m.shouldAutoPlay() === true);
  t('throwing storage: skip does not throw', (() => { try { m.skip(); return true; } catch { return false; } })());
}

// --- lifecycle: idle → playing → done ---------------------------------------
{
  const m = createEntranceMachine(memStorage());
  t('starts idle', m.snapshot().status === 'idle' && m.phase() === null);
  const s0 = m.start();
  t('start → playing at video1', s0.status === 'playing' && s0.phase === 'video1');
  t('phaseDurationMs is the video length', m.phaseDurationMs() === 60000);
  const seen = [m.phase()];
  let snap = m.snapshot();
  while (snap.status === 'playing') { snap = m.advance(); seen.push(snap.phase); }
  t('advance walks video1 → video2', seen.slice(0, 2).join(',') === 'video1,video2');
  t('after last video: done, reason completed', snap.status === 'done' && snap.reason === 'completed');
  t('phase() is null when done', m.phase() === null);
  t('phaseDurationMs is 0 when done', m.phaseDurationMs() === 0);
  t('advance after done is a no-op', m.advance().status === 'done');
}

// --- skip on video 1: advances, does NOT persist (a "next") ---------------
{
  const s = memStorage();
  const m = createEntranceMachine(s);
  m.start();
  const snap = m.skip();
  t('skip on video1 → still playing at video2', snap.status === 'playing' && snap.phase === 'video2');
  t('skip on video1 does NOT persist the flag', s.getItem(INTRO_SKIP_KEY) === null);
  t('after a video1 skip, a later visit still auto-plays', createEntranceMachine(s).shouldAutoPlay() === true);
}

// --- skip on video 2: ends immediately AND persists -------------------------
{
  const s = memStorage();
  const m = createEntranceMachine(s);
  m.start();
  m.advance(); // now on video2
  const snap = m.skip();
  t('skip on video2 → done, reason skipped', snap.status === 'done' && snap.reason === 'skipped');
  t('skip on video2 persists the flag', s.getItem(INTRO_SKIP_KEY) === '1');
  t('skip is idempotent', m.skip().reason === 'skipped');
  const m2 = createEntranceMachine(s);
  t('a later visit does not auto-play', m2.shouldAutoPlay() === false);
}

// --- skip before start: ends + persists (robustness) ------------------------
{
  const s = memStorage();
  const m = createEntranceMachine(s);
  const snap = m.skip();
  t('skip before start → done, reason skipped', snap.status === 'done' && snap.reason === 'skipped');
  t('skip before start persists the flag', s.getItem(INTRO_SKIP_KEY) === '1');
}

// --- watching both through does NOT persist (only bailing does) -------------
{
  const s = memStorage();
  const m = createEntranceMachine(s);
  m.start();
  while (m.snapshot().status === 'playing') m.advance();
  t('completion leaves no skip flag', s.getItem(INTRO_SKIP_KEY) === null);
  t('after completion, a later visit still auto-plays', m.shouldAutoPlay() === true);
}

// --- replay: restarts, never clears the skip flag ---------------------------
{
  const s = memStorage();
  s.setItem(INTRO_SKIP_KEY, '1');
  const m = createEntranceMachine(s);
  const snap = m.replay();
  t('replay → playing at video1', snap.status === 'playing' && snap.phase === 'video1');
  t('replay does not clear the skip flag', s.getItem(INTRO_SKIP_KEY) === '1');
}

// --- fast cut (prefers-reduced-motion): a no-op for real videos -------------
{
  const m = createEntranceMachine(memStorage(), { fast: true });
  t('fast cut does not shorten video runtime', m.totalDurationMs() === TOTAL_DURATION_MS);
  m.start();
  t('fast cut keeps phase order', m.phase() === 'video1');
  t('fast cut phase duration stays the nominal video length', m.phaseDurationMs() === 60000);
  const seen = [];
  let snap = m.snapshot();
  while (snap.status === 'playing') { seen.push(snap.phase); snap = m.advance(); }
  t('fast cut still visits both videos', seen.join(',') === 'video1,video2');
}

console.log(`\nentrance-sequence: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
