// tests/hockey-round2.test.mjs — Hockey Round 2 engine behaviour: 6v6
// rosters (LW/C/RW/LD/RD/G), OT 3v3 benching + 4v3 on a penalty,
// short-handed 5v4, and the PvP humanInputs map.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHockey, stepHockey, faceoff, activeSkaters,
  GOAL_LINE_Z,
} from '../lib/sports/hockey.js';

const calm = () => 0.9; // deterministic rng

function mk() {
  const s = createHockey('Tester');
  s.status = 'play';
  return s;
}
function byId(s, id) {
  return s.players.find((p) => p.id === id);
}

test('rosters: 6 on the ice per team — 5 skaters (LW/C/RW/LD/RD) + 1 goalie', () => {
  const s = createHockey('Tester');
  assert.equal(s.players.length, 12);
  for (const team of ['blue', 'red']) {
    const skaters = s.players.filter((p) => p.team === team && p.role !== 'G');
    const goalies = s.players.filter((p) => p.team === team && p.role === 'G');
    assert.equal(skaters.length, 5, `${team} has 5 skaters`);
    assert.equal(goalies.length, 1, `${team} has 1 goalie`);
    assert.deepEqual(
      skaters.map((p) => p.role).sort(),
      ['C', 'LD', 'LW', 'RD', 'RW'],
    );
    assert.ok(skaters.every((p) => p.number > 0), 'every skater wears a number');
    assert.ok(skaters.every((p) => p.benched === false), 'nobody benched at puck drop');
    assert.equal(activeSkaters(s, team).length, 5);
  }
  const you = byId(s, 'you');
  assert.equal(you.team, 'blue');
  assert.equal(you.role, 'C');
  assert.equal(you.number, 19);
  assert.equal(byId(s, 'red-c').role, 'C');
  assert.equal(byId(s, 'blue-g').number, 1);
  assert.equal(byId(s, 'red-g').number, 30);
});

test('faceoff lines up the full roster by role (C dot, LW/RW ±7, LD/RD ±6 back)', () => {
  const s = mk();
  faceoff(s, 0);
  const you = byId(s, 'you');
  assert.equal(you.x, 0);
  assert(Math.abs(you.z - 1.5) < 0.01, 'center on the dot');
  assert.equal(byId(s, 'blue-lw').x, -7);
  assert.equal(byId(s, 'blue-rw').x, 7);
  assert(Math.abs(byId(s, 'blue-lw').z - 6) < 0.01);
  assert.equal(byId(s, 'blue-ld').x, -6);
  assert.equal(byId(s, 'blue-rd').x, 6);
  assert(Math.abs(byId(s, 'blue-ld').z - 10) < 0.01, 'defence behind the wings');
  assert.equal(byId(s, 'blue-g').z, GOAL_LINE_Z - 0.6);
});

test('short-handed: a team with a player in the box plays 5v4', () => {
  const s = mk();
  byId(s, 'blue-lw').penalty = 120;
  assert.equal(activeSkaters(s, 'blue').length, 4);
  assert.equal(activeSkaters(s, 'red').length, 5);
  byId(s, 'red-rd').penalty = 120;
  assert.equal(activeSkaters(s, 'red').length, 4);
});

test('OT is 3v3: the defencemen sit, and a penalty makes it 4v3', () => {
  const s = mk();
  s.period = 'ot';
  s.clock = 60;
  faceoff(s, 0);
  for (const id of ['blue-ld', 'blue-rd', 'red-ld', 'red-rd']) {
    assert.equal(byId(s, id).benched, true, `${id} benched in OT`);
  }
  assert.equal(activeSkaters(s, 'blue').length, 3);
  assert.equal(activeSkaters(s, 'red').length, 3);
  // Benched players stand at the bench along the boards, off the play.
  assert.equal(byId(s, 'blue-ld').x, 13);
  assert.equal(byId(s, 'blue-ld').z, -2);
  assert.equal(byId(s, 'blue-rd').x, 13);
  assert.equal(byId(s, 'blue-rd').z, 2);
  assert.equal(byId(s, 'red-ld').x, -13);

  // Blue takes a penalty (interference: 'you' checks a red non-carrier
  // while blue holds the puck) → red gets a defenceman back: 4v3.
  const you = byId(s, 'you');
  you.x = 0; you.z = 0;
  const rc = byId(s, 'red-c');
  rc.x = 0; rc.z = 1;
  byId(s, 'blue-lw').x = 5; byId(s, 'blue-lw').z = 5;
  s.puck.holder = 'blue-lw'; s.puck.x = 5; s.puck.z = 5;
  stepHockey(s, 0.05, { mx: 0, mz: 0, check: true }, calm);
  assert.equal(you.penalty, 120, 'blue takes the minor');
  assert.equal(byId(s, 'red-rd').benched, false, 'red gets its RD back for the power play');
  assert.equal(activeSkaters(s, 'red').length, 4, 'red plays 4v3');
  assert.equal(activeSkaters(s, 'blue').length, 2, 'blue is down two (one in the box, one on the bench)');

  // Penalty expires → next faceoff puts the defencemen back on the bench.
  you.penalty = 0;
  you.penaltyType = null;
  faceoff(s, 0);
  assert.equal(byId(s, 'red-rd').benched, true, 'RD sits again once the penalty is gone');
  assert.equal(activeSkaters(s, 'red').length, 3);
  assert.equal(activeSkaters(s, 'blue').length, 3);
});

test('PvP humanInputs: both humans skate from the map; solo path unchanged', () => {
  const s = mk();
  const redC = byId(s, 'red-c');
  redC.isHuman = true; // the guest's skater in PvP
  const you = byId(s, 'you');
  you.x = 0; you.z = 0;
  redC.x = 0; redC.z = 0;
  stepHockey(s, 0.05, null, calm, {
    you: { mx: 0, mz: 1 },
    'red-c': { mx: 0, mz: -1 },
  });
  assert.ok(you.z > 0, 'host skater moves from the map');
  assert.ok(redC.z < 0, 'guest skater moves from the map');
  assert.equal(you.x, 0);
  assert.equal(redC.x, 0);

  // Solo: the single `human` still drives 'you' and nobody else moves from
  // the input. (Round 5: separation may push the AI red center AWAY from
  // the pile — he starts exactly on top of 'you' — but he never follows
  // the human's direction.)
  const s2 = mk();
  const you2 = byId(s2, 'you');
  const redC2 = byId(s2, 'red-c');
  you2.x = 0; you2.z = 0;
  redC2.x = 0; redC2.z = 0;
  stepHockey(s2, 0.05, { mx: 0, mz: 1 }, calm);
  assert.ok(you2.z > 0, 'solo human still skates');
  assert.ok(redC2.z <= 0, 'AI red center does not take the human input');
});

test('a red human is kept out of BLUE\'s crease (attacking crease is per-team)', () => {
  const s = mk();
  const redC = byId(s, 'red-c');
  redC.isHuman = true;
  redC.x = 0; redC.z = 24; // outside blue's crease (goal line 26, r 1.8)
  s.puck.x = 0; s.puck.z = 0; s.puck.holder = null;
  stepHockey(s, 0.05, null, calm, { 'red-c': { mx: 0, mz: 1 } });
  assert.equal(redC.z, 24, 'red human may not skate into blue\'s crease');
});

test('shootout rotation runs through all five skaters (NHL 84.4)', () => {
  const s = mk();
  s.period = 'shootout';
  s.status = 'shootout';
  const so = { round: 0, blueMade: 0, redMade: 0, turn: 'blue', attempts: [], shotBy: [], phase: 'setup' };
  s.shootout = so;
  so.turn = 'blue'; so.phase = 'setup'; so.shotBy = ['you', 'blue-lw', 'blue-rw', 'blue-ld'];
  stepHockey(s, 0.05, { mx: 0, mz: 0 }, calm);
  assert.equal(so.shooterId, 'blue-rd', 'the last unshot skater gets the puck');
});
