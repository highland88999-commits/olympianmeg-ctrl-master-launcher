// tests/medusa-statues-persist.test.mjs
// PERSISTENT CREATURE STATUES + DIRECT-HIT CRUMBLE (Merlin,
// Dec 28 2026): statues happen but weren't persistent; they
// should be — in every realm the gaze can petrify, keyed by
// realm. Only any player attacking one and making a direct
// hit crumbles it: pieces on the ground exactly 3 seconds,
// then gone, and gone across sessions. Misses / area effects
// never crumble. Pale stone, lifeless, no health bar.
// SQL RAN Dec 28 2026 (his green light, verified): statues
// stand on the shared record; only signed out / offline do
// hosts fall back to device, labelled with the real reason
// and never blaming the SQL (Merlin, Dec 28 evening).
// Run: node --test tests/medusa-statues-persist.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  STATUE_CRUMBLE_MS, STATUE_DEVICE_NOTE, STATUE_NOTE_MS,
  STATUE_OFFLINE_NOTE, creatureStatueRow,
  crumblePhase, crumblePiecesRemainingMs, directHitCrumblesStatue,
  mergeCreatureStatues, parseStatueDeviceState,
  sanitizeCreatureStatue, serializeStatueDeviceState,
  statueDeviceStorageKey,
} from '../lib/combat/medusa-statues.js';
import {
  crumbleCreatureStatue, loadCreatureStatues, recordCreatureStatues,
} from '../lib/combat/medusa-statues-client.js';
import { showsHealthBar } from '../lib/combat/medusa-gaze.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(REPO, rel), 'utf8');
const has = (rel) => existsSync(join(REPO, rel));

const ROW = {
  id: '11111111-1111-1111-1111-111111111111',
  victim_user_id: null, victim_name: 'Demogorgon',
  victim_appearance: { creature_kind: 'demogorgon' },
  petrifier_user_id: 'p1', petrifier_name: 'Traveller',
  realm: 'skyscraper', creature_kind: 'demogorgon',
  x: 30, y: -478.3, z: 96, heading: 1.2,
  crumbled_at: null, created_at: '2026-12-28T12:00:00.000Z',
};

describe('the persistence shape: a creature statue stands across sessions', () => {
  it('records realm + creature kind + place + heading, no account victim', () => {
    const row = creatureStatueRow({
      realm: 'skyscraper', creatureKind: 'demogorgon', name: 'Demogorgon',
      pos: [30, -478.3, 96], heading: 1.2,
    });
    assert.equal(row.victim_user_id, null);
    assert.equal(row.creature_kind, 'demogorgon');
    assert.equal(row.realm, 'skyscraper');
    assert.deepEqual([row.x, row.y, row.z], [30, -478.3, 96]);
    assert.equal(row.heading, 1.2);
    assert.equal(row.crumbled_at, null);
    assert.equal(row.petrifier_user_id, null, 'server stamps the caller');
  });

  it('refuses a statue with no realm, no kind, or no finite place', () => {
    assert.equal(creatureStatueRow({ creatureKind: 'demogorgon', pos: [0, 0, 0] }), null);
    assert.equal(creatureStatueRow({ realm: 'skyscraper', pos: [0, 0, 0] }), null);
    assert.equal(creatureStatueRow({ realm: 'skyscraper', creatureKind: 'demogorgon', pos: [NaN, 0, 0] }), null);
    assert.equal(creatureStatueRow({ realm: '../etc', creatureKind: 'demogorgon', pos: [0, 0, 0] }), null);
  });

  it('a loaded statue is lifeless: hp 0, petrified, no health bar, no respawn', () => {
    const s = sanitizeCreatureStatue(ROW);
    assert.equal(s.hp, 0);
    assert.equal(s.petrified, true);
    assert.equal(s.dead, true);
    assert.equal(s.engaged, false);
    assert.equal(s.respawnAt, 0);
    assert.equal(showsHealthBar(s), false);
    assert.deepEqual(s.statuePos, [30, -478.3, 96]);
    assert.equal(s.statueHeading, 1.2);
  });

  it('a crumbled statue never renders again — the crumble sticks', () => {
    assert.equal(sanitizeCreatureStatue({ ...ROW, crumbled_at: '2026-12-28T13:00:00Z' }), null);
    assert.deepEqual(mergeCreatureStatues([[ROW]], [ROW.id]), []);
  });

  it('merge dedupes device + server, server row wins, oldest first', () => {
    const older = { ...ROW, id: 'a', created_at: '2026-12-27T00:00:00Z', x: 1 };
    const merged = mergeCreatureStatues([[ROW], [{ ...ROW, x: 99 }, older]]);
    assert.deepEqual(merged.map((s) => s.id), ['a', ROW.id]);
    assert.equal(merged[1].x, 99);
  });

  it('device fallback state round-trips and honours tombstones', () => {
    const raw = serializeStatueDeviceState({ statues: [ROW], crumbledIds: ['gone-1'] });
    const parsed = parseStatueDeviceState(raw);
    assert.equal(parsed.statues.length, 1);
    assert.deepEqual(parsed.crumbledIds, ['gone-1']);
    assert.equal(statueDeviceStorageKey('skyscraper'),
      'olympus:medusa-statues:skyscraper:v1');
    assert.deepEqual(parseStatueDeviceState('not json'), { statues: [], crumbledIds: [] });
  });
});

describe('the crumble rule: only a player direct hit', () => {
  it('a player direct hit crumbles', () => {
    assert.equal(directHitCrumblesStatue({ hit: true, direct: true, attackerKind: 'player' }), true);
  });
  it('a miss never crumbles', () => {
    assert.equal(directHitCrumblesStatue({ hit: false, direct: true, attackerKind: 'player' }), false);
    assert.equal(directHitCrumblesStatue({ direct: true, attackerKind: 'player' }), false);
  });
  it('no-hit / indirect never crumbles — silence is not a direct hit', () => {
    assert.equal(directHitCrumblesStatue({ hit: true, attackerKind: 'player' }), false);
    assert.equal(directHitCrumblesStatue({ hit: true, direct: false, attackerKind: 'player' }), false);
  });
  it('area / splash never crumbles, even on a hit', () => {
    assert.equal(directHitCrumblesStatue({ hit: true, direct: true, aoe: true, attackerKind: 'player' }), false);
    assert.equal(directHitCrumblesStatue({ hit: true, direct: true, splash: 3, attackerKind: 'player' }), false);
    assert.equal(directHitCrumblesStatue({ hit: true, direct: true, area: true, attackerKind: 'player' }), false);
  });
  it('a creature attack never crumbles — any PLAYER, only a player', () => {
    assert.equal(directHitCrumblesStatue({ hit: true, direct: true, attackerKind: 'creature' }), false);
  });
});

describe('pieces on the ground exactly 3 seconds, then gone', () => {
  it('STATUE_CRUMBLE_MS is exactly 3000', () => {
    assert.equal(STATUE_CRUMBLE_MS, 3000);
  });
  it('standing before the hit, pieces through 2999 ms, gone at 3000', () => {
    assert.equal(crumblePhase({}, 5000), 'standing');
    assert.equal(crumblePhase({ crumblingAtMs: 5000 }, 5000), 'pieces');
    assert.equal(crumblePhase({ crumblingAtMs: 5000 }, 7999), 'pieces');
    assert.equal(crumblePhase({ crumblingAtMs: 5000 }, 8000), 'gone');
    assert.equal(crumblePiecesRemainingMs({ crumblingAtMs: 5000 }, 6500), 1500);
    assert.equal(crumblePiecesRemainingMs({ crumblingAtMs: 5000 }, 9000), 0);
  });
});

describe('the client: account first, honest labelled device fallback', () => {
  const token = async () => 'tok';
  const noToken = async () => null;
  const fetchOk = (body) => async () => ({ status: 200, json: async () => body });
  const fetch503 = async () => ({
    status: 503, json: async () => ({ ok: false, code: 'statue_sql_waiting' }),
  });

  it('loads standing statues from the account record', async () => {
    const r = await loadCreatureStatues({
      realm: 'skyscraper', getToken: token,
      fetchImpl: fetchOk({ ok: true, statues: [ROW] }),
      device: { statues: [], crumbledIds: [] },
    });
    assert.equal(r.source, 'account');
    assert.equal(r.statues.length, 1);
    assert.equal(r.note, null);
  });

  it('offline load falls back to the device list, labelled unreachable', async () => {
    const device = { statues: [ROW], crumbledIds: [] };
    const r = await loadCreatureStatues({
      realm: 'skyscraper', getToken: token, fetchImpl: fetch503, device,
    });
    assert.equal(r.source, 'device');
    // The load read is public: failing it is never sign-in,
    // and never the SQL — that ran Dec 28 2026.
    assert.equal(r.note, STATUE_OFFLINE_NOTE);
    assert.equal(r.statues.length, 1);
  });

  it('no banner ever blames the SQL that already ran', () => {
    for (const note of [STATUE_DEVICE_NOTE, STATUE_OFFLINE_NOTE]) {
      assert.ok(!/sql/i.test(note), note);
      assert.ok(note.includes('device only'), note);
    }
    assert.ok(STATUE_DEVICE_NOTE.includes('sign in'));
    assert.ok(STATUE_OFFLINE_NOTE.includes('could not be reached'));
    assert.ok(STATUE_NOTE_MS > 0, 'the label clears itself');
  });

  it('signed-in load promotes device statues to the shared record', async () => {
    const deviceStatue = {
      ...ROW, id: 'device-skyscraper-4242-0',
    };
    const calls = [];
    const fetchImpl = async (path, opts) => {
      calls.push(opts.method);
      if (opts.method === 'GET') {
        return { status: 200, json: async () => ({ ok: true, statues: [] }) };
      }
      return { status: 200, json: async () => ({ ok: true, statues: [ROW] }) };
    };
    const r = await loadCreatureStatues({
      realm: 'skyscraper', getToken: token, fetchImpl,
      device: { statues: [deviceStatue], crumbledIds: [] },
    });
    assert.deepEqual(calls, ['GET', 'POST'], 'promoted on load');
    assert.equal(r.source, 'account');
    assert.equal(r.note, null, 'no banner once shared');
    assert.deepEqual(r.device.statues, [], 'device copy settled');
    assert.equal(r.statues.length, 1);
    assert.equal(r.statues[0].id, ROW.id, 'server id stands');
  });

  it('signed-out load keeps device statues and says sign in', async () => {
    const deviceStatue = { ...ROW, id: 'device-skyscraper-4242-0' };
    const r = await loadCreatureStatues({
      realm: 'skyscraper', getToken: noToken,
      fetchImpl: fetchOk({ ok: true, statues: [] }),
      device: { statues: [deviceStatue], crumbledIds: [] },
    });
    assert.equal(r.note, STATUE_DEVICE_NOTE);
    assert.equal(r.device.statues.length, 1, 'still waiting on device');
    assert.equal(r.statues.length, 1, 'and still standing here');
  });

  it('records a gaze on the account; device ids + label when signed out', async () => {
    const input = [{
      creatureKind: 'demogorgon', name: 'Demogorgon', pos: [1, 0, 2], heading: 0,
    }];
    const account = await recordCreatureStatues({
      realm: 'skyscraper', statues: input, getToken: token,
      fetchImpl: fetchOk({ ok: true, statues: [ROW] }),
      device: { statues: [], crumbledIds: [] },
    });
    assert.equal(account.source, 'account');
    assert.equal(account.statues[0].id, ROW.id);

    const device = await recordCreatureStatues({
      realm: 'skyscraper', statues: input, getToken: noToken,
      fetchImpl: fetchOk({ ok: true, statues: [ROW] }),
      device: { statues: [], crumbledIds: [] }, nowMs: 4242,
    });
    assert.equal(device.source, 'device');
    assert.equal(device.note, STATUE_DEVICE_NOTE);
    assert.equal(device.statues[0].id, 'device-skyscraper-4242-0');
    assert.equal(device.device.statues.length, 1, 'host persists this device state');
  });

  it('crumble stamps the server; 404 already-gone still stays gone', async () => {
    const ok = await crumbleCreatureStatue({
      id: ROW.id, getToken: token,
      fetchImpl: fetchOk({ ok: true, statueId: ROW.id }),
      device: { statues: [ROW], crumbledIds: [] },
    });
    assert.equal(ok.source, 'account');
    assert.deepEqual(ok.device.statues, []);
    assert.deepEqual(ok.device.crumbledIds, [ROW.id]);

    const raced = await crumbleCreatureStatue({
      id: ROW.id, getToken: token,
      fetchImpl: async () => ({ status: 404, json: async () => ({ ok: false }) }),
      device: { statues: [], crumbledIds: [] },
    });
    assert.equal(raced.ok, true);
    assert.equal(raced.alreadyGone, true);
  });

  it('crumble the server cannot hear leaves a device tombstone', async () => {
    const r = await crumbleCreatureStatue({
      id: ROW.id, getToken: token, fetchImpl: fetch503,
      device: { statues: [ROW], crumbledIds: [] },
    });
    assert.equal(r.source, 'device');
    assert.deepEqual(r.device.statues, []);
    assert.deepEqual(r.device.crumbledIds, [ROW.id]);
  });
});

describe('the SQL: RAN Dec 28 2026, minimal + idempotent, RLS preserved', () => {
  const sql = read('supabase/medusa-statues-persist.sql');
  it('records that it ran on his green light', () => {
    assert.ok(sql.includes('RAN Dec 28, 2026'));
    assert.ok(!sql.includes('DO NOT RUN'));
  });
  it('nullable victim + creature kind + heading + crumble record', () => {
    assert.ok(sql.includes('alter column victim_user_id drop not null'));
    assert.ok(sql.includes('add column if not exists creature_kind text'));
    assert.ok(sql.includes('add column if not exists heading double precision'));
    assert.ok(sql.includes('add column if not exists crumbled_at timestamptz'));
    assert.ok(sql.includes('add column if not exists crumbled_by uuid'));
  });
  it('public read preserved, no client write policy', () => {
    assert.ok(sql.includes('"medusa_statues public read"'));
    assert.ok(!/create policy[^;]*for (insert|update|delete)/i.test(sql));
  });
});

describe('the route: service role, signed-in writes, honest 503', () => {
  const route = read('app/api/medusa/creature-statues/route.js');
  it('answers an honest 503 only if the shared record is unreachable', () => {
    assert.ok(route.includes("code: 'statue_sql_waiting'"));
    assert.ok(route.includes('status: 503'));
    assert.ok(route.includes("error.code === '42703'"), 'missing column is SQL waiting');
  });
  it('write + crumble require sign-in; petrifier stamped server-side', () => {
    assert.ok((route.match(/getUserFromRequest/g) || []).length >= 2);
    assert.ok(route.includes('row.petrifier_user_id = auth.user.id'));
  });
  it('crumble stamps crumbled_at, never deletes the row', () => {
    assert.ok(route.includes('crumbled_at: new Date().toISOString()'));
    assert.ok(!route.includes('.delete()'));
    assert.ok(route.includes(".is('crumbled_at', null)"), 'race-safe: stands only');
    assert.ok(route.includes('That statue is already gone.'));
  });
  it('list is per realm, standing creature statues only', () => {
    assert.ok(route.includes(".eq('realm', realm)"));
    assert.ok(route.includes(".not('creature_kind', 'is', null)"));
  });
});

describe('Skyscraper host wiring: load, record, direct-hit crumble, pale stone', () => {
  const page = read('app/skyscraper/page.jsx');
  const engine = read('app/skyscraper/components/NexusEngine.jsx');
  it('loads statues on entry and records each gaze', () => {
    assert.ok(page.includes('loadCreatureStatues({'));
    assert.ok(page.includes("realm: 'skyscraper'"));
    assert.ok(page.includes('recordCreatureStatues({'));
    assert.ok(page.includes('statueDeviceStorageKey'));
  });
  it('only the direct-hit pick crumbles; pieces removed after exactly 3 s', () => {
    assert.ok(page.includes('directHitCrumblesStatue({'));
    assert.ok(page.includes('aoe: profile.aoe, splash: profile.splash'));
    assert.ok(page.includes('STATUE_CRUMBLE_MS)'));
    assert.ok(page.includes('crumbleCreatureStatue({'));
  });
  it('device fallback is labelled on screen, then clears itself', () => {
    assert.ok(page.includes('statueNote'));
    assert.ok(page.includes('setStatueNote(result.note)'));
    assert.ok(page.includes('STATUE_NOTE_MS'), 'banner auto-clears');
    assert.ok(!page.includes('SQL waiting'), 'no stale SQL claim');
    const shared = read('components/combat/useMedusaStatues.js');
    assert.ok(shared.includes('STATUE_NOTE_MS'), 'shared hook auto-clears');
  });
  it('statue reads pale stone, pieces pale on the ground, no health bar', () => {
    assert.ok(engine.includes("n.material.color.set('#cfd2d8')"));
    assert.ok(engine.includes('n.material.map = null'));
    assert.ok(engine.includes('d.crumblingAtMs'));
    assert.ok(engine.includes('dodecahedronGeometry'));
    assert.ok(engine.includes('d.hp > 0 && !d.petrified'), 'health bar gate');
  });
  it('black reload + wireframe spawn audited and fixed', () => {
    assert.ok(page.includes('<color attach="background" args={[\'#060a18\']} />'));
    assert.ok(!engine.includes('wireframe: true'), 'no wireframe spawn figure');
  });
});

describe('all realms: shared hook/route keyed by realm + host sweep', () => {
  it('direct-hit pick: nearest standing statue in cone, pieces never re-hit', async () => {
    const { pickStatueDirectHit } = await import('../lib/combat/medusa-statues.js');
    const statues = [
      { id: 'near', statuePos: [0, 0, -10] },
      { id: 'far', statuePos: [0, 0, -25] },
      { id: 'behind', statuePos: [0, 0, 10] },
      { id: 'pieces', statuePos: [0, 0, -5], crumblingAtMs: 123 },
    ];
    // Facing -z (heading 0): forward (0,-1).
    assert.equal(pickStatueDirectHit(statues, { x: 0, z: 0, heading: 0, rangeM: 45 }).statue.id, 'near');
    assert.equal(pickStatueDirectHit(statues, { x: 0, z: 0, heading: 0, rangeM: 3 }), null, 'out of reach = miss');
    assert.equal(pickStatueDirectHit([{ id: 'b', statuePos: [0, 0, 10] }], { x: 0, z: 0, heading: 0, rangeM: 45 }), null, 'behind = miss');
  });

  it('useCombatMode carries the shared layer for every combat realm', () => {
    const hook = read('components/combat/useCombatMode.js');
    assert.ok(hook.includes('useMedusaStatues(statueMode === \'host\' ? null : realm'));
    assert.ok(hook.includes('statuesRef.current.tryCrumble({'));
    assert.ok(hook.includes('result.statueRows'));
    assert.ok(hook.includes('statues,'));
    const shared = read('components/combat/useMedusaStatues.js');
    assert.ok(shared.includes('STATUE_CRUMBLE_MS'));
    assert.ok(shared.includes('directHitCrumblesStatue({'));
    assert.ok(shared.includes('loadCreatureStatues({'));
  });

  it('adopted hosts mount the pale render; ice + hamunaptra petrify', () => {
    for (const rel of ['app/ice-dragon/page.jsx', 'app/ice-monster/page.jsx', 'app/hamunaptra/page.jsx']) {
      assert.ok(has(rel), rel);
      assert.ok(read(rel).includes('<MedusaStatues statues={combat.statues.list}'), rel);
    }
    const ice = read('components/ice-hunt/IceHuntWorld.jsx');
    assert.ok(ice.includes('profile.medusa'));
    assert.ok(ice.includes('statueRows'));
    assert.ok(ice.includes('gazeTargetsInCone('));
    const hamu = read('app/skyscraper/components/HamunaptraUniverseScene.jsx');
    assert.ok(hamu.includes('profile.medusa'));
    assert.ok(hamu.includes('statueRows'));
    assert.ok(hamu.includes('onStatueDirectHit'));
    const render = read('components/combat/MedusaStatues.jsx');
    assert.ok(render.includes("const STONE = '#cfd2d8'"));
    assert.ok(!render.includes('Html'), 'no health bar / label');
  });
});
