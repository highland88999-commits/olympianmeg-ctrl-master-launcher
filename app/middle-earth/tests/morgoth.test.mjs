// Headless tests for app/middle-earth/morgoth.js — the duel:
// wakes only for a saber-armed hunter, never for an unseen one;
// telegraphed slash + phase-2 blasts; damage only in combat.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const M = await import('../morgoth.js');

const near = (x, z) => ({ x, z, alive: true, invisible: false });

test('phases: 1 above two-thirds, 2 above one-third, 3 below', () => {
  assert.equal(M.morgothPhase(800), 1);
  assert.equal(M.morgothPhase(529), 1);
  assert.equal(M.morgothPhase(528), 2);
  assert.equal(M.morgothPhase(265), 2);
  assert.equal(M.morgothPhase(264), 3);
  assert.equal(M.morgothPhase(1), 3);
  assert.equal(M.morgothPhase(0), 0);
});

test('dormant without a lightsaber, ready with one', () => {
  assert.equal(M.createMorgoth().state, 'dormant');
  assert.equal(M.createMorgoth(1200, 126, true).state, 'ready');
  assert.equal(M.MORGOTH_MAX_HP, 800);
  assert.equal(M.MORGOTH_WAKE_DIST, 18);
});

test('wakes inside 18 m, only when seen and alive', () => {
  const m = M.createMorgoth(1200, 126, true);
  let ev = M.stepMorgoth(m, 0.1, near(1200, 140));
  assert.equal(m.state, 'combat');
  assert.ok(ev.some((e) => e.type === 'woke'));

  const far = M.createMorgoth(1200, 126, true);
  M.stepMorgoth(far, 0.1, near(1200, 100));
  assert.equal(far.state, 'ready', '26 m is too far');

  const unseen = M.createMorgoth(1200, 126, true);
  M.stepMorgoth(unseen, 0.1, { x: 1200, z: 130, alive: true, invisible: true });
  assert.equal(unseen.state, 'ready', 'invisibility does not wake him');

  const dead = M.createMorgoth(1200, 126, true);
  M.stepMorgoth(dead, 0.1, { x: 1200, z: 130, alive: false, invisible: false });
  assert.equal(dead.state, 'ready', 'a fallen hunter does not wake him');

  const unarmed = M.createMorgoth(1200, 126, false);
  M.stepMorgoth(unarmed, 0.1, near(1200, 130));
  assert.equal(unarmed.state, 'dormant', 'no saber, no duel');
});

test('slash: telegraph, then a hit inside range, nothing outside it', () => {
  const m = M.createMorgoth(1200, 126, true);
  M.stepMorgoth(m, 0.1, near(1200, 128));
  // force the wind-up, then run the telegraph out
  m.slashT = 0;
  const ev = M.stepMorgoth(m, 0.1, near(1200, 128));
  assert.ok(ev.some((e) => e.type === 'slashTelegraph'));
  assert.equal(m.pending.length, 1);
  const hit = M.stepMorgoth(m, 1.0, near(1200, 128));
  assert.ok(hit.some((e) => e.type === 'hitPlayer' && e.dmg === M.MORGOTH_SLASH.dmg));
  assert.equal(m.pending.length, 0);

  const far = M.createMorgoth(1200, 126, true);
  M.stepMorgoth(far, 0.1, near(1200, 128));
  far.slashT = 0;
  M.stepMorgoth(far, 0.1, near(1200, 128));
  const miss = M.stepMorgoth(far, 1.0, near(1200, 118));
  assert.ok(!miss.some((e) => e.type === 'hitPlayer'), 'out of range when the slash lands');
});

test('blasts start at phase 2, never at phase 1', () => {
  const p1 = M.createMorgoth(1200, 126, true);
  M.stepMorgoth(p1, 0.1, near(1200, 128));
  p1.blastT = 0;
  const ev1 = M.stepMorgoth(p1, 0.1, near(1200, 128));
  assert.ok(!ev1.some((e) => e.type === 'telegraph'), 'phase 1 casts no blast');

  const p2 = M.createMorgoth(1200, 126, true);
  p2.hp = 400;
  M.stepMorgoth(p2, 0.1, near(1200, 128));
  p2.blastT = 0;
  const ev2 = M.stepMorgoth(p2, 0.1, near(1200, 128));
  const tele = ev2.find((e) => e.type === 'telegraph');
  assert.ok(tele && tele.r === M.MORGOTH_BLAST.radius);
  const burst = M.stepMorgoth(p2, 1.2, near(1200, 128));
  assert.ok(burst.some((e) => e.type === 'burst'));
  assert.ok(burst.some((e) => e.type === 'hitPlayer' && e.dmg === M.MORGOTH_BLAST.dmg));
});

test('damage only lands in combat, and death ends him', () => {
  const m = M.createMorgoth(1200, 126, true);
  assert.deepEqual(M.damageMorgoth(m, 100), [], 'ready is not damageable');
  M.stepMorgoth(m, 0.1, near(1200, 128));
  const ev = M.damageMorgoth(m, 790);
  assert.equal(m.hp, 10);
  assert.ok(ev.some((e) => e.type === 'phase' && e.phase === 3), 'phase event on the fall');
  const dying = M.damageMorgoth(m, 20);
  assert.equal(m.hp, 0);
  assert.equal(m.state, 'dead');
  assert.ok(dying.some((e) => e.type === 'died'));
  assert.deepEqual(M.damageMorgoth(m, 50), [], 'the dead take no more');
});
