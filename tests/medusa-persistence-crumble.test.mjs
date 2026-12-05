// tests/medusa-persistence-crumble.test.mjs
// MEDUSA STATUE PERSISTENCE + CRUMBLE (Merlin, Dec 4 ~23:53):
// a user turned to stone by Medusa's head → their statue is
// registered server-side and REMAINS exactly where they died →
// the victim wakes in the Lake of Fire in Hell. A user SHOOTING
// the stone crumbles it and collects exactly 3 of ONE randomly
// selected Mars 2 mining resource — and that is the ONLY way a
// statue goes away: no expiry, no despawn, no other removal path.
// The statue IS the victim's own model wrapped in granite
// (Merlin, Dec 4 ~23:55), user-run character or any ecosystem
// model (Dec 4 ~23:55); the soul copy still goes to the Land of
// the Dead (Dec 4 ~23:56).
// Run: node --test tests/medusa-persistence-crumble.test.mjs
//   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CRUMBLE_REWARD_QTY,
  CRUMBLE_SHOT_ARC_COS,
  CRUMBLE_SHOT_COOLDOWN_S,
  CRUMBLE_SHOT_RANGE_M,
  DEFAULT_STATUE_MODEL_KIND,
  PETRIFY_RESPAWN,
  STATUE_MODEL_KINDS,
  modelKindFor,
  randomCrumbleMaterialId,
  sanitizeStatue,
  soulArrivalForStatue,
  statueRecordFor,
  statuesInBowCone,
} from '../lib/nether-realm/medusa.js';
import { MARS_MINE_MATERIAL_IDS, materialItemFor } from '../lib/economy/materials.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(REPO, rel), 'utf8');

function statueAt(x, z, overrides = {}) {
  return statueRecordFor({
    victim: { id: 'v1', name: 'Autumn', appearance: { color: '#ff0000' } },
    petrifier: { id: 'p1', name: 'Merlin' },
    x,
    z,
    nowMs: 1000,
    ...overrides,
  });
}

describe('the statue is registered at the death position', () => {
  it('records who died, who petrified them, where, and when', () => {
    const rec = statueAt(12, -34);
    assert.equal(rec.victim_user_id, 'v1');
    assert.equal(rec.victim_name, 'Autumn');
    assert.equal(rec.petrifier_user_id, 'p1');
    assert.equal(rec.petrifier_name, 'Merlin');
    assert.equal(rec.x, 12);
    assert.equal(rec.z, -34);
    assert.equal(rec.realm, 'hades');
    assert.equal(rec.created_at, new Date(1000).toISOString());
  });

  it('sanitizeStatue keeps the death position and the victim', () => {
    const s = sanitizeStatue({ id: 's1', ...statueAt(12, -34) });
    assert.equal(s.x, 12);
    assert.equal(s.z, -34);
    assert.equal(s.victim_name, 'Autumn');
    assert.equal(s.petrifier_name, 'Merlin');
  });

  it('rejects a record with no usable position', () => {
    assert.equal(sanitizeStatue({ id: 's1', victim_user_id: 'v1', x: NaN, z: 0 }), null);
    assert.equal(sanitizeStatue({ id: 's1', victim_user_id: 'v1', x: 0 }), null);
  });
});

describe('the victim wakes in the Lake of Fire in Hell', () => {
  it('PETRIFY_RESPAWN is the Lake of Fire, not a distance', () => {
    assert.deepEqual(PETRIFY_RESPAWN, { route: '/hell', place: 'the Lake of Fire' });
    // The 100 m Dutchman wake is gone from the module entirely.
    const src = read('lib/nether-realm/medusa.js');
    assert.ok(!src.includes('PETRIFY_RESPAWN_M'), 'no 100 m constant remains');
    assert.ok(!src.includes('petrifyRespawnSpot'), 'no 100 m helper remains');
  });

  it('the page sends the victim through the chain door, not an in-place teleport', () => {
    const page = read('app/nether-realm/page.jsx');
    // The self-petrify effect sets the lake-landing flag, then travels
    // through the law constant (PETRIFY_RESPAWN) — not a literal.
    assert.ok(page.includes('setLakeLanding(window.localStorage);'),
      'the victim lands at the lake');
    assert.ok(page.includes('travel(PETRIFY_RESPAWN.route, PETRIFY_RESPAWN.place,'),
      'the victim travels to Hell through the respawn law');
    // The old in-place 100 m teleport is gone. (The name survives
    // only in one comment, naming what was superseded.)
    assert.ok(!page.includes('petrifyRespawnSpot('), 'no 100 m teleport remains');
    assert.ok(!page.includes('you wake 100 m away'), 'no 100 m notice remains');
  });
});

describe('shooting crumbles the statue — the bow law', () => {
  const statues = [
    { id: 'near', x: 0, z: -10 },
    { id: 'far', x: 0, z: -25 },
    { id: 'edge', x: 0, z: -30 },
    { id: 'past', x: 0, z: -31 },
    { id: 'back', x: 0, z: 10 },
    { id: 'wide', x: 10, z: -10 },
  ];

  it('the crumble shot follows the Middle-earth bow, number for number', () => {
    const orcs = read('app/middle-earth/orcs.js');
    const bow = orcs.match(/export const BOW = \{[^}]*\}/);
    assert.ok(bow, 'the Middle-earth BOW law exists');
    assert.ok(bow[0].includes('range: 30'), 'bow range is 30 m');
    assert.ok(bow[0].includes('arcCos: Math.cos(0.21)'), 'bow arc is ±12°');
    assert.ok(bow[0].includes('cooldown: 0.8'), 'bow cooldown is 0.8 s');
    assert.equal(CRUMBLE_SHOT_RANGE_M, 30);
    assert.equal(CRUMBLE_SHOT_ARC_COS, Math.cos(0.21));
    assert.equal(CRUMBLE_SHOT_COOLDOWN_S, 0.8);
  });

  it('takes the nearest statue inside the cone, first', () => {
    // Facing -z (yaw 0): forward is (0, -1).
    assert.deepEqual(statuesInBowCone(0, 0, 0, statues, 1).map((s) => s.id), ['near']);
    assert.deepEqual(statuesInBowCone(0, 0, 0, statues, 3).map((s) => s.id), ['near', 'far', 'edge']);
  });

  it('refuses statues out of range, behind, or past the cone edge', () => {
    assert.deepEqual(statuesInBowCone(0, 0, 0, [{ id: 'past', x: 0, z: -31 }], 1), []);
    assert.deepEqual(statuesInBowCone(0, 0, 0, [{ id: 'back', x: 0, z: 10 }], 1), []);
    // 45° off-axis is past the ±12° cone.
    assert.deepEqual(statuesInBowCone(0, 0, 0, [{ id: 'wide', x: 10, z: -10 }], 1), []);
    assert.deepEqual(statuesInBowCone(0, 0, 0, statues, 0), []);
  });

  it('the page only shoots when a statue is in the cone (FIRE orb)', () => {
    const page = read('app/nether-realm/page.jsx');
    assert.ok(page.includes('statuesInBowCone(pp.x, pp.z, pp.yaw, statuesRef.current, 1)'),
      'the tick counts statues in the bow cone');
    assert.ok(page.includes("key: 'fire-bow'"), 'the FIRE bow orb exists');
    assert.ok(page.includes('if (statuesInReach > 0)'), 'FIRE shows only when a statue is in sights');
    assert.ok(page.includes('hunterRef.current.bowT = BOW.cooldown'), 'the shot sets the bow cooldown');
  });

  it('every fight-dock button wears the dock shape — a wrong shape crashes the page', () => {
    // Dec 5 probe: the FIRE orb was pushed as { label, emoji,
    // style, readout } while the dock render reads b.icon and
    // calls b.lines.map(...) — the page crashed into the error
    // boundary the moment a statue entered the cone. This guard
    // pins the shape for EVERY button, so no orb can ship with
    // a missing icon or lines again.
    const page = read('app/nether-realm/page.jsx');
    assert.ok(page.includes('{b.lines.map((line) => ('),
      'the dock render reads b.icon and b.lines.map(...)');
    const parts = page.split('fightButtons.push({');
    const pushes = parts.slice(1);
    assert.equal(pushes.length, 7, 'seven fight-dock buttons');
    for (const [i, segment] of pushes.entries()) {
      // One segment runs to the next push (or the dock layout for
      // the last one); the guards between pushes carry no keys.
      const block = segment.split('fightButtons.push({')[0].split('const fightDock = fightDockLayout')[0];
      for (const key of ['icon:', 'lines:', 'ariaLabel:', 'onClick:']) {
        assert.ok(block.includes(key), `button ${i + 1} carries ${key}`);
      }
      assert.ok(!block.includes('readout:'), `button ${i + 1} carries no readout key (not a dock key)`);
      assert.ok(!block.includes('emoji:'), `button ${i + 1} carries no emoji key (not a dock key)`);
    }
    const fire = pushes.find((segment) => segment.includes("key: 'fire-bow'"));
    assert.ok(fire, 'the FIRE orb is one of the seven');
    assert.ok(fire.includes("icon: '🏹'"), 'FIRE shows the bow');
    assert.ok(fire.includes("lines: ['FIRE',"), 'FIRE reads FIRE on its face');
    assert.ok(fire.includes('in sights'), 'FIRE counts the statues in sights');
    assert.ok(fire.includes("tone: 'orange'"), 'FIRE wears the orange action tone');
  });
});

describe('the crumble reward: exactly 3 of one random Mars 2 resource', () => {
  it('the quantity is exactly 3', () => {
    assert.equal(CRUMBLE_REWARD_QTY, 3);
  });

  it('the random pick is always one of the four Mars 2 mining resources', () => {
    assert.deepEqual([...MARS_MINE_MATERIAL_IDS], ['iron-ore', 'silicon', 'titanium-ore', 'water-ice']);
    // A seeded roll per slot covers every resource; an unseeded
    // roll is always one of the four.
    const seen = new Set();
    for (let i = 0; i < 4; i += 1) {
      seen.add(randomCrumbleMaterialId(() => (i + 0.5) / 4));
    }
    assert.deepEqual([...seen].sort(), [...MARS_MINE_MATERIAL_IDS].sort());
    for (let i = 0; i < 50; i += 1) {
      assert.ok(MARS_MINE_MATERIAL_IDS.includes(randomCrumbleMaterialId()));
    }
  });

  it('credits as a Mars 2 mining yield: qty 3, kind material, source named', () => {
    const item = materialItemFor('titanium-ore', CRUMBLE_REWARD_QTY, 'medusa-statue-crumble');
    assert.equal(item.id, 'titanium-ore');
    assert.equal(item.kind, 'material');
    assert.equal(item.qty, 3);
    assert.equal(item.meta.source, 'medusa-statue-crumble');
  });

  it('the server picks the reward — the client never chooses', () => {
    const route = read('app/api/medusa/statues/route.js');
    assert.ok(route.includes('materialId: randomCrumbleMaterialId()'),
      'DELETE returns the server-picked resource');
    assert.ok(route.includes('qty: CRUMBLE_REWARD_QTY'), 'DELETE returns exactly 3');
    const page = read('app/nether-realm/page.jsx');
    assert.ok(page.includes('creditCrumbleReward(data.materialId, data.qty)'),
      'the client credits what the server returned');
  });
});

describe('the crumble is the ONLY way a statue goes away', () => {
  it('the statues route deletes in exactly one place — the crumble DELETE', () => {
    const route = read('app/api/medusa/statues/route.js');
    assert.equal(route.match(/\.delete\(\)/g)?.length, 1, 'one delete, the crumble');
    assert.ok(route.includes('export const DELETE'), 'the crumble is a DELETE handler');
    assert.ok(route.includes('That statue is already gone.'), 'a raced statue answers 404, no second reward');
  });

  it('no expiry, no despawn, no timer removes a statue', () => {
    const medusa = read('lib/nether-realm/medusa.js');
    assert.equal((medusa.match(/setTimeout|setInterval/g) || []).length, 0,
      'no timer in the petrify law');
    assert.ok(!medusa.includes('despawn('), 'no despawn call');
    assert.ok(medusa.includes('No expiry, no despawn'),
      'the law is written down: no expiry, no despawn — and the checks above prove the code has neither');
  });

  it('the page drops a statue locally only on the crumble path', () => {
    const page = read('app/nether-realm/page.jsx');
    const drops = page.match(/setStatues\(\(prev\) => prev\.filter\(\(s\) => s\.id !== target\.id\)\)/g) || [];
    assert.equal(drops.length, 3, 'three local drops, all inside onShootBow');
    const shoot = page.indexOf('const onShootBow');
    const chain = page.indexOf('Use the chain: foes in front of you');
    assert.ok(shoot !== -1 && chain !== -1 && shoot < chain, 'onShootBow exists before the chain handler');
    for (const m of page.matchAll(/setStatues\(\(prev\) => prev\.filter\(\(s\) => s\.id !== target\.id\)\)/g)) {
      assert.ok(m.index > shoot && m.index < chain, 'every local drop is inside onShootBow');
    }
  });
});

describe('the statue is the victim’s own model, in granite', () => {
  it('a user-run character records as robed; the kind rides in the appearance', () => {
    const rec = statueAt(12, -34);
    assert.equal(rec.victim_appearance.model_kind, 'robed');
    assert.equal(modelKindFor({}), 'robed');
    assert.equal(modelKindFor({ modelKind: 'robed' }), 'robed');
    assert.equal(modelKindFor({ modelKind: 'shade' }), 'shade');
    assert.equal(modelKindFor({ modelKind: 'medusa' }), 'robed',
      'an unknown kind falls back to robed at the creator, never through as-is');
    assert.deepEqual([...STATUE_MODEL_KINDS], ['robed', 'shade']);
    assert.equal(DEFAULT_STATUE_MODEL_KIND, 'robed');
  });

  it('sanitizeStatue drops a kind the renderer does not know — never the wrong model', () => {
    const base = { id: 's1', ...statueAt(12, -34) };
    assert.equal(sanitizeStatue(base).model_kind, 'robed');
    const shade = sanitizeStatue({ ...base, victim_appearance: { ...base.victim_appearance, model_kind: 'shade' } });
    assert.equal(shade.model_kind, 'shade');
    assert.equal(
      sanitizeStatue({ ...base, victim_appearance: { ...base.victim_appearance, model_kind: 'dragon' } }),
      null,
    );
    // A record written before model kinds existed reads as robed.
    const legacy = sanitizeStatue({ id: 's0', victim_user_id: 'v0', victim_name: 'Old', x: 1, z: 2, victim_appearance: { color: '#fff' } });
    assert.equal(legacy.model_kind, 'robed');
  });

  it('the render wears granite on the victim’s model — never the old cone + sphere', () => {
    const world = read('app/nether-realm/world3d.js');
    assert.ok(world.includes("kind === 'robed'"), 'the robed figure branch exists');
    assert.ok(world.includes("kind === 'shade'"), 'the shade figure branch exists');
    assert.ok(!world.includes('coneGeometry args={[0.55, 2.4, 8]}'),
      'the generic cone body is gone');
    assert.ok(world.includes('coneGeometry args={[0.5, 2.2, 8]}'),
      'the robe cone is the victim’s own figure');
    assert.ok(world.includes('coneGeometry args={[0.7, 1.9, 12]}'),
      'the shade body is the shade’s own figure');
  });
});

describe('the soul copy still goes to the Land of the Dead — once', () => {
  it('the canonical record is one per statue row, from either device', () => {
    const statue = { ...sanitizeStatue({ id: 's1', ...statueAt(12, -34) }), created_at: new Date(1000).toISOString() };
    const a = soulArrivalForStatue(statue);
    const b = soulArrivalForStatue(statue);
    assert.deepEqual(a, b, 'both devices build the same record — the server keeps one row');
    assert.deepEqual(a, {
      kind: 'user',
      name: 'Autumn',
      origin: 'nether-realm',
      died_at: new Date(1000).toISOString(),
    });
  });

  it('a shade kill arrives as a creature, a user kill as a user', () => {
    const shade = { ...sanitizeStatue({ id: 's2', ...statueAt(1, 2) }), model_kind: 'shade', created_at: new Date(2000).toISOString() };
    assert.equal(soulArrivalForStatue(shade).kind, 'creature');
    const user = { ...sanitizeStatue({ id: 's3', ...statueAt(1, 2) }), created_at: new Date(2000).toISOString() };
    assert.equal(soulArrivalForStatue(user).kind, 'user');
  });

  it('the server route dedupes on kind + name + origin + died_at', () => {
    const route = read('app/api/afterlife/soul-arrivals/route.js');
    assert.ok(route.includes(".eq('kind', row.kind)"), 'dedupe checks kind');
    assert.ok(route.includes(".eq('name', row.name)"), 'dedupe checks name');
    assert.ok(route.includes(".eq('origin', row.origin)"), 'dedupe checks origin');
    assert.ok(route.includes(".eq('died_at', row.died_at)"), 'dedupe checks died_at');
    assert.ok(route.includes('wasDuplicate: true'), 'the second reporter is told it is a duplicate');
  });

  it('both devices report it — the petrifier’s and the victim’s', () => {
    const page = read('app/nether-realm/page.jsx');
    // One call in onUseHead (per server statue) and one in the
    // self-petrify effect (the victim's own statue as they wake).
    assert.equal(
      (page.match(/void reportPetrifySoul\(s\);/g) || []).length, 2,
      'the petrifier and the victim each report the death once',
    );
  });
});
