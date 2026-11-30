// tests/soccer-formation.test.mjs — Soccer Round: formation holding (no
// bunching) and the keeper's save. The pre-fix engine sent EVERY outfielder
// at the ball; now only the nearest 1–2 per team press and the rest hold
// their zone. Deterministic rng (() => 0.5) so no tackles/shots fire.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSoccer, stepSoccer, kickoff } from '../lib/sports/soccer.js';

const STEP = 0.016;
const rng = () => 0.5;
const idle = { mx: 0, mz: 0, act: false };

function stepFor(state, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) stepSoccer(state, STEP, idle, rng);
}

function distToBall(state, p) {
  return Math.hypot(state.ball.x - p.x, state.ball.z - p.z);
}

describe('roster: 7 per side, goalie inside the 7', () => {
  it('fields 7 per team with exactly one keeper each', () => {
    const s = createSoccer();
    for (const team of ['blue', 'red']) {
      const squad = s.players.filter((p) => p.team === team);
      assert.equal(squad.length, 7, `${team} should field 7`);
      assert.equal(squad.filter((p) => p.role === 'gk').length, 1,
        `${team} should have exactly one keeper inside the 7`);
      assert.equal(squad.filter((p) => p.role !== 'gk').length, 6);
    }
  });
});

describe('loose ball: only the nearest 1–2 press, the rest hold shape', () => {
  it('no more than 2 per team crowd the ball after 2 s', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    // Park the human away from the ball so he cannot pick it up.
    const you = s.players.find((p) => p.id === 'blue-f1');
    you.x = -20; you.z = -30;
    // Loose ball on the centre mark.
    s.ball.holder = null; s.ball.x = 0; s.ball.z = 0; s.ball.vx = 0; s.ball.vz = 0;
    stepFor(s, 2);
    for (const team of ['blue', 'red']) {
      const near = s.players.filter((p) => p.team === team && p.role !== 'gk' && !p.isHuman
        && distToBall(s, p) < 6);
      assert.ok(near.length <= 2,
        `${team} has ${near.length} players within 6 m of the ball (${near.map((p) => p.id).join(', ')}) — bunched`);
    }
    // And the shape holds: the back line stays home even when the ball
    // is deep in their half (the mids may step up to press — that is the
    // press working, not bunching — but the defenders never leave).
    for (const team of ['blue', 'red']) {
      const far = s.players.filter((p) => p.team === team && p.role !== 'gk' && !p.isHuman
        && distToBall(s, p) > 8);
      assert.ok(far.length >= 2, `${team} has only ${far.length} players holding shape`);
      for (const p of s.players.filter((q) => q.team === team && q.role === 'df')) {
        const home = { x: p.hx, z: (team === 'blue' ? 1 : -1) * p.hz };
        const moved = Math.hypot(p.x - home.x, p.z - home.z);
        assert.ok(moved < 1, `${p.id} left the defensive line (moved ${moved.toFixed(1)} m)`);
      }
    }
    // And the two pressers never stand on the same spot.
    for (const team of ['blue', 'red']) {
      const near = s.players.filter((p) => p.team === team && p.role !== 'gk' && !p.isHuman
        && distToBall(s, p) < 6);
      for (let i = 0; i < near.length; i++) {
        for (let j = i + 1; j < near.length; j++) {
          const sep = Math.hypot(near[i].x - near[j].x, near[i].z - near[j].z);
          assert.ok(sep > 1, `${team} pressers ${near[i].id}/${near[j].id} are ${sep.toFixed(2)} m apart — piled up`);
        }
      }
    }
  });
});

describe('held ball: only the nearest 1–2 press the carrier', () => {
  it('at most 2 red outfielders leave their zone to press', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    const holder = s.players.find((p) => p.id === 'blue-f2');
    holder.x = 0; holder.z = 0;
    s.ball.holder = 'blue-f2'; s.ball.x = 0; s.ball.z = 0; s.ball.vx = 0; s.ball.vz = 0;
    const atStart = new Map(s.players.map((p) => [p.id, { x: p.x, z: p.z }]));
    stepFor(s, 2);
    // At any instant at most 2 press: at the end, at most 2 are on the ball.
    const near = s.players.filter((p) => p.team === 'red' && p.role !== 'gk' && distToBall(s, p) < 6);
    assert.ok(near.length <= 2, `${near.length} red players within 6 m of the carrier`);
    // The press happened (someone closed a real distance) and the back
    // line never left its zone. (A cumulative moved-count would be wrong
    // here: as the carrier advances, the press hands off from the
    // forwards to the mids, so more than 2 can have moved over 2 s even
    // though only 2 press at any instant.)
    const moved = s.players.filter((p) => p.team === 'red' && p.role !== 'gk' && !p.isHuman
      && Math.hypot(p.x - atStart.get(p.id).x, p.z - atStart.get(p.id).z) > 3);
    assert.ok(moved.length >= 1, 'nobody pressed at all — the press is broken');
    for (const p of s.players.filter((q) => q.team === 'red' && q.role === 'df')) {
      const a = atStart.get(p.id);
      assert.ok(Math.hypot(p.x - a.x, p.z - a.z) < 1, `${p.id} left the defensive line`);
    }
    // The two on the ball are not standing on each other.
    if (near.length === 2) {
      const sep = Math.hypot(near[0].x - near[1].x, near[0].z - near[1].z);
      assert.ok(sep > 1, `red pressers are ${sep.toFixed(2)} m apart — piled up`);
    }
  });
});

describe('keeper: reads a shot and saves it', () => {
  it('emits a save event on an incoming shot instead of standing on the line', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    // Loose ball, 20 m/s at blue's goal (+34 in H1), straight down the middle.
    s.ball.holder = null; s.ball.x = 0; s.ball.z = 20; s.ball.vx = 0; s.ball.vz = 20;
    const keeper = s.players.find((p) => p.id === 'blue-gk');
    const keeperStartZ = keeper.z;
    let saved = false;
    let diving = false;
    for (let i = 0; i < Math.round(3 / STEP); i++) {
      stepSoccer(s, STEP, idle, rng);
      if (keeper.saveU > 0.5) diving = true;
      if (s.events.some((e) => e.type === 'save' && e.playerId === 'blue-gk')) { saved = true; break; }
    }
    assert.ok(diving, 'keeper never went into a dive (saveU never passed 0.5)');
    assert.ok(saved, 'no save event — the shot went in or was never read as a shot');
    assert.equal(s.score.blue, 0, 'blue should not have conceded');
    assert.equal(s.score.red, 0, 'red should not have scored off the save');
    assert.ok(Math.abs(keeper.z - keeperStartZ) > 0.5, 'keeper never left the goal line');
  });
});
