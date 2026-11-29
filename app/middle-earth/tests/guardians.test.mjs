// Headless tests for app/middle-earth/guardians.js — the ten
// Mordor guardian dragons: distinct names, the ring around Mount
// Doom, and persistent kills (no respawn, no new SQL).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const G = await import('../guardians.js');

test('ten guardians, distinct ids and names', () => {
  assert.equal(G.GUARDIAN_COUNT, 10);
  assert.equal(G.GUARDIAN_DEFS.length, 10);
  assert.equal(new Set(G.GUARDIAN_IDS).size, 10);
  assert.equal(new Set(G.GUARDIAN_DEFS.map((d) => d.name)).size, 10);
});

test('six dragon-kind, four fell-beast-kind — the Fell Beast is its own kind', () => {
  const kinds = G.GUARDIAN_DEFS.map((d) => d.kind);
  assert.equal(kinds.filter((k) => k === 'dragon').length, 6);
  assert.equal(kinds.filter((k) => k === 'fell-beast').length, 4);
});

test('guardians ring Mount Doom (200, 140) at 55–85 m', () => {
  for (const d of G.GUARDIAN_DEFS) {
    const r = Math.hypot(d.x - 200, d.z - 140);
    assert.ok(r >= 55 && r <= 85, `${d.name} at ${r.toFixed(1)} m`);
  }
});

test('guardian HP is tougher than the roaming dragons', () => {
  assert.equal(G.GUARDIAN_STATS.dragon.hp, 500);
  assert.equal(G.GUARDIAN_STATS['fell-beast'].hp, 400);
  for (const d of G.GUARDIAN_DEFS) assert.equal(d.hp, G.GUARDIAN_STATS[d.kind].hp);
});

test('persistent kills: count, all-dead, sanitize, idempotent record', () => {
  let s = G.createGuardianState();
  assert.equal(G.guardianKillCount({ guardians: s }), 0);
  assert.equal(G.guardiansAllDead({ guardians: s }), false);
  s = G.recordGuardianKillState(s, 'guardian-ashmaw');
  assert.equal(G.guardianKilled({ guardians: s }, 'guardian-ashmaw'), true);
  assert.equal(G.guardianKillCount({ guardians: s }), 1);
  s = G.recordGuardianKillState(s, 'guardian-ashmaw');
  assert.equal(G.guardianKillCount({ guardians: s }), 1, 're-kill does not double count');
  s = G.recordGuardianKillState(s, 'not-a-guardian');
  assert.equal(G.guardianKillCount({ guardians: s }), 1, 'unknown id ignored');
  for (const id of G.GUARDIAN_IDS) s = G.recordGuardianKillState(s, id);
  assert.equal(G.guardianKillCount({ guardians: s }), 10);
  assert.equal(G.guardiansAllDead({ guardians: s }), true);
  const clean = G.sanitizeGuardianState({ 'guardian-ashmaw': true, 'bogus': true, 'guardian-emberjaw': 0 });
  assert.deepEqual(Object.keys(clean), ['guardian-ashmaw'], 'only known true ids survive');
});

test('each guardian has its own kill task, named after that dragon', () => {
  const fresh = { guardians: G.createGuardianState() };
  const tasks = G.guardianTasks(fresh);
  assert.equal(tasks.length, 10, 'one task per guardian');
  assert.equal(new Set(tasks.map((t) => t.id)).size, 10, 'distinct task ids');
  for (let i = 0; i < 10; i++) {
    assert.equal(tasks[i].id, G.GUARDIAN_DEFS[i].id, 'def order');
    assert.equal(tasks[i].name, G.GUARDIAN_DEFS[i].name);
    assert.equal(tasks[i].title, `Slay ${G.GUARDIAN_DEFS[i].name}`);
    assert.equal(tasks[i].done, false, 'fresh user: nothing done');
  }
  /* killing one marks ONLY its own task done — the other nine
   * stay open, and the door still needs 10/10. */
  let s = G.recordGuardianKillState(G.createGuardianState(), 'guardian-ashmaw');
  const afterOne = G.guardianTasks({ guardians: s });
  assert.equal(afterOne.filter((t) => t.done).length, 1, 'exactly one task done');
  assert.equal(afterOne.find((t) => t.id === 'guardian-ashmaw').done, true);
  assert.equal(afterOne.find((t) => t.id === 'guardian-emberjaw').done, false);
  assert.equal(G.guardiansAllDead({ guardians: s }), false, 'door still shut at 1/10');
  for (const id of G.GUARDIAN_IDS) s = G.recordGuardianKillState(s, id);
  const afterAll = G.guardianTasks({ guardians: s });
  assert.equal(afterAll.filter((t) => t.done).length, 10, 'all ten done');
  assert.equal(G.guardiansAllDead({ guardians: s }), true, 'door opens at 10/10');
});
