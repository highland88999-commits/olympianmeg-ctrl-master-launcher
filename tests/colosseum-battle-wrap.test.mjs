// tests/colosseum-battle-wrap.test.mjs
// Merlin, Dec 28 2026, Colosseum: (1) "wrap moves downwards"
// (Fortress beam rate); (2) inside the timed bout players
// battle each other + AI — seated roster rivals fight in the
// pit, AI labelled AI, humans live-linked, no fake players,
// no simulated glory. Standings decide at the 60 s timeout.
// Run: node --test tests/colosseum-battle-wrap.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ColosseumGame, ROUND_SECONDS, RIVAL_GLORY } from '../lib/colosseum/game.js';
import {
  COLOSSEUM_WRAP_FLOW_DOWN, COLOSSEUM_FLOWING_WRAPS, scrollColosseumWrap,
} from '../lib/colosseum/wraps.js';
import { BEAM_FLOW_SPEED } from '../lib/wraps/flow.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const pit = read('../components/colosseum/Pit.jsx');
const page = read('../app/colosseum/page.jsx');

const npcSeat = (id, name, difficulty = 5) => ({
  seat: 2, kind: 'npc', id, npc: { id, name, difficulty, games: ['colosseum'] },
});
const humanSeat = (id) => ({ seat: 3, kind: 'human', id });

test('wrap flows downward at the Fortress beam rate', () => {
  assert.equal(COLOSSEUM_WRAP_FLOW_DOWN, BEAM_FLOW_SPEED);
  assert.equal(COLOSSEUM_WRAP_FLOW_DOWN, 0.12);
  const tex = { offset: { x: 0, y: 0 } };
  scrollColosseumWrap(tex, 1);
  // offset.y RISING = pattern falls (Fortress blue-light law)
  assert.ok(Math.abs(tex.offset.y - 0.12) < 1e-9, `y=${tex.offset.y}`);
  scrollColosseumWrap(tex, 100); // wraps mod 1, never drifts
  assert.ok(tex.offset.y >= 0 && tex.offset.y < 1);
  scrollColosseumWrap(null, 1); // no-op, never throws
  // vertical arena wraps flow; floors/sky/rings stay still
  for (const k of ['sandstone', 'ashlar', 'carved', 'crowd', 'banner', 'marble']) {
    assert.ok(COLOSSEUM_FLOWING_WRAPS.includes(k), `${k} should flow`);
  }
  for (const k of ['sky', 'sand', 'cobble', 'mosaic', 'arenaFloor', 'goldGlow', 'orbs']) {
    assert.ok(!COLOSSEUM_FLOWING_WRAPS.includes(k), `${k} must stay still`);
  }
  assert.match(pit, /scrollColosseumWrap\(m\.map/);
  assert.match(pit, /COLOSSEUM_FLOWING_WRAPS/);
});

test('solo bout unchanged: no roster, no combatants', () => {
  const g = new ColosseumGame('arena', { seed: 7 });
  assert.equal(g.combatants.length, 0);
  assert.equal(g.snapshot().battle.active, false);
  assert.equal(g.snapshot().timeLeft, ROUND_SECONDS);
});

test('AI seats stand in the pit labelled AI and battle', () => {
  const g = new ColosseumGame('arena', {
    seed: 7, selfId: 'me', selfName: 'MERLIN',
    roster: [{ seat: 1, kind: 'human', id: 'me' }, npcSeat('npc_a', 'Vector Vex', 5), npcSeat('npc_b', 'Pixel Paige', 2)],
  });
  assert.equal(g.combatants.length, 2, 'self seat is not a rival');
  assert.ok(g.combatants.every((c) => c.kind === 'ai' && c.label === 'AI'));
  const snap = g.snapshot();
  assert.equal(snap.battle.active, true);
  assert.equal(snap.battle.aiCount, 2);
  assert.equal(snap.battle.humanCount, 0);
  // They move and fight: park the player far away, AI rivals
  // close on each other / waves and somebody takes damage or
  // earns glory inside the timeout.
  g.player.x = -26; g.player.z = -26;
  const start = g.combatants.map((c) => [c.x, c.z]);
  for (let i = 0; i < 30 * 20 && !g.over; i += 1) g.update(1 / 30);
  const moved = g.combatants.some((c, i) => Math.hypot(c.x - start[i][0], c.z - start[i][1]) > 1);
  assert.ok(moved, 'AI rivals never moved');
  const fought = g.combatants.some((c) => c.score > 0 || c.kills > 0 || c.hp < c.maxHp || !c.alive)
    || g.enemies.some((e) => e.hp < e.maxHp);
  assert.ok(fought, 'AI rivals never fought anyone');
});

test('player strikes an AI rival down for rival glory', () => {
  const g = new ColosseumGame('arena', {
    seed: 7, selfId: 'me', roster: [npcSeat('npc_a', 'Vector Vex', 1)],
  });
  const c = g.combatants[0];
  c.hp = 20; c.shield = 0;
  g.player.x = c.x; g.player.z = c.z;
  assert.equal(g.attackNearest(), true);
  assert.equal(c.alive, false);
  assert.ok(g.score >= RIVAL_GLORY, `score=${g.score}`);
  assert.equal(g.standings()[0].kind, 'you');
});

test('human seat: no fake body, live link, hit travels, link-lost honest', () => {
  const g = new ColosseumGame('arena', {
    seed: 7, selfId: 'me', roster: [humanSeat('rival-1')],
  });
  const c = g.combatants[0];
  assert.equal(c.kind, 'human');
  assert.equal(c.label, 'PLAYER');
  assert.equal(c.linked, false, 'waiting, not faked');
  assert.equal(g.strike(c.id), false, 'unlinked human untargetable');
  // Unseated sender can never invent a player.
  assert.equal(g.applyRemoteState({ id: 'stranger', x: 0, z: 0 }), false);
  assert.equal(g.combatants.length, 1);
  // Their client broadcasts: body links, score is theirs.
  assert.equal(g.applyRemoteState({
    id: 'rival-1', name: 'RIVAL', x: 3, z: 0, heading: 0, score: 700, kills: 2, hearts: 3, alive: true,
  }), true);
  assert.equal(c.linked, true);
  assert.equal(c.score, 700);
  // Our strike emits a travelling hit; local hp is NOT faked down.
  const hits = [];
  g.onEvent((type, payload) => { if (type === 'remoteHit') hits.push(payload); });
  g.strikeTimer = 0;
  assert.equal(g.strike(c.id), true);
  assert.deepEqual(hits, [{ targetId: 'rival-1' }]);
  assert.equal(c.hp, 3, 'owner client owns their hearts');
  // Their strike lands on us through applyRemoteHit.
  const heartsBefore = g.hearts;
  g.invulnTimer = 0;
  assert.equal(g.applyRemoteHit('rival-1'), true);
  assert.ok(g.hearts < heartsBefore || g.over, 'remote hit hurt the player');
  // Silence past the link timeout reads link-lost, never AI.
  for (let i = 0; i < 30 * 7 && !g.over; i += 1) g.update(1 / 30);
  if (!g.over) {
    assert.equal(c.linkLost, true);
    assert.equal(c.label, 'PLAYER');
    assert.equal(g.strike(c.id), false, 'link-lost human untargetable');
  }
});

test('timeout ends the bout with standings; no simulated glory anywhere', () => {
  const g = new ColosseumGame('arena', {
    seed: 7, selfId: 'me', selfName: 'MERLIN',
    roster: [npcSeat('npc_a', 'Vector Vex', 5)],
  });
  let over = null;
  g.onEvent((type, payload) => { if (type === 'over') over = payload; });
  g.timeLeft = 0.05;
  g.update(0.1);
  assert.equal(g.over, true);
  assert.equal(over.reason, 'time');
  assert.ok(Array.isArray(over.standings) && over.standings.length === 2);
  assert.equal(over.standings[0].score >= over.standings[1].score, true);
  assert.ok(!page.includes('simulateNpcGlory'), 'simulated NPC glory must stay gone');
  assert.match(page, /colosseum-battle:/, 'human rivals live-linked by broadcast');
  assert.match(page, /applyRemoteState/);
  assert.match(page, /applyRemoteHit/);
  assert.match(page, /roster: nextMode === 'boss' \? \[\] : \(nextMatch\?\.roster \|\| \[\]\)/);
  assert.match(pit, /snap\.combatants/);
});
