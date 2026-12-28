// tests/medusa-gaze-secondary.test.mjs
// GAZE SECONDARY (Merlin, Dec 28 2026): "GAZE kills character
// -> turn stone statue stays lifeless, no health bar" (footage:
// Demogorgon health remains, ghost) + "GAZE 10 uses per
// 10 minutes", HUD remaining/cooldown honest.
//
// Root cause pinned here: the head profile is medusa:true /
// damage:0 ("hosts key on profile.medusa") and NO host keyed
// on it — secondary fire fell through to the generic strike,
// dealt 0, engaged the Demogorgon, left its health bar full.
// Run: node --test tests/medusa-gaze-secondary.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  GAZE_ARC_HALF_RAD, GAZE_LIMIT_STORAGE_KEY, GAZE_MAX_STATUES,
  GAZE_MAX_USES,
  GAZE_RANGE_M, GAZE_WINDOW_MS, applyGazePetrify, canPetrify,
  formatGazeCooldown, gazeLimitSnapshot, gazeTargetsInCone,
  isStoneStatue, parseGazeUses, petrifyCreature,
  serializeGazeUses, showsHealthBar, trySpendGazeUse,
} from '../lib/combat/medusa-gaze.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const pageSrc = read('app/skyscraper/page.jsx');
const engineSrc = read('app/skyscraper/components/NexusEngine.jsx');
const hookSrc = read('components/combat/useCombatMode.js');
const orbSrc = read('components/combat/AttackOrbCombat.jsx');

const MIN = 60 * 1000;
const demo = (over = {}) => ({
  id: 'demogorgon-1', name: 'Demogorgon', pos: [30, -478.3, 96],
  hp: 220, maxHp: 220, shield: 55, maxShield: 55,
  dead: false, engaged: true, elementalEffects: { venom: {} },
  respawnAt: 123, ...over,
});

describe('gaze numbers mirror the lair law', () => {
  it('300 m (same as chain), ±0.42 rad cone, 5 statues; 10 uses/10 min', () => {
    assert.equal(GAZE_RANGE_M, 300);
    assert.equal(GAZE_MAX_STATUES, 5);
    assert.equal(GAZE_ARC_HALF_RAD, 0.42);
    assert.equal(GAZE_MAX_USES, 10);
    assert.equal(GAZE_WINDOW_MS, 10 * MIN);
    assert.ok(GAZE_LIMIT_STORAGE_KEY.includes('medusa-gaze'));
  });
});

describe('rate limit: 10 uses per rolling 10 minutes', () => {
  it('ten fires spend, the eleventh is refused and spends nothing', () => {
    let uses = [];
    const t0 = 1_000_000;
    for (let i = 0; i < 10; i += 1) {
      const r = trySpendGazeUse(uses, t0 + i * 1000);
      assert.equal(r.ok, true, `use ${i + 1}`);
      assert.equal(r.snapshot.remaining, 9 - i);
      uses = r.uses;
    }
    const refused = trySpendGazeUse(uses, t0 + 10 * 1000);
    assert.equal(refused.ok, false);
    assert.equal(refused.uses.length, 10, 'refusal spends nothing');
    assert.equal(refused.snapshot.remaining, 0);
    assert.equal(refused.snapshot.ready, false);
    // Next slot frees exactly when the OLDEST use ages out.
    assert.equal(refused.snapshot.retryInMs, GAZE_WINDOW_MS - 10 * 1000);
  });

  it('the window ROLLS: slots free one by one, no fixed reset', () => {
    const t0 = 5_000_000;
    // 5 uses at t0, 5 uses 5 minutes later.
    let uses = [];
    for (let i = 0; i < 5; i += 1) uses = trySpendGazeUse(uses, t0).uses;
    for (let i = 0; i < 5; i += 1) uses = trySpendGazeUse(uses, t0 + 5 * MIN).uses;
    assert.equal(trySpendGazeUse(uses, t0 + 5 * MIN).ok, false);
    // 10 min after t0: the first five free, the later five hold.
    const snap = gazeLimitSnapshot(uses, t0 + 10 * MIN + 1);
    assert.equal(snap.remaining, 5);
    assert.equal(snap.used, 5);
    // And a spend there works, leaving 4.
    const r = trySpendGazeUse(uses, t0 + 10 * MIN + 1);
    assert.equal(r.ok, true);
    assert.equal(r.snapshot.remaining, 4);
  });

  it('HUD snapshot is honest: remaining label, then countdown', () => {
    const t0 = 9_000_000;
    assert.deepEqual(
      (({ remaining, limit, ready, label }) => ({ remaining, limit, ready, label }))(
        gazeLimitSnapshot([], t0)),
      { remaining: 10, limit: 10, ready: true, label: '10/10' });
    let uses = [];
    for (let i = 0; i < 10; i += 1) uses = trySpendGazeUse(uses, t0 + i).uses;
    const spent = gazeLimitSnapshot(uses, t0 + 28 * 1000);
    assert.equal(spent.remaining, 0);
    assert.equal(spent.label, '9:32'); // 600s - 28s
    assert.equal(formatGazeCooldown(7000), '0:07');
    assert.equal(formatGazeCooldown(0), '0:00');
  });

  it('persists across reload/realm hop; corrupt state drops', () => {
    const t0 = 20_000_000;
    let uses = [];
    for (let i = 0; i < 3; i += 1) uses = trySpendGazeUse(uses, t0 + i).uses;
    const raw = serializeGazeUses(uses, t0 + 2);
    assert.deepEqual(parseGazeUses(raw, t0 + MIN), uses);
    assert.deepEqual(parseGazeUses(raw, t0 + 11 * MIN), [], 'stale window prunes');
    assert.deepEqual(parseGazeUses('not json', t0), []);
    assert.deepEqual(parseGazeUses(null, t0), []);
    assert.deepEqual(parseGazeUses(JSON.stringify([t0 + 999999, 'x', null]), t0), [],
      'future/garbage entries never grant or eat uses');
  });
});

describe('petrify: stone statue, lifeless, no health bar', () => {
  it('a gazed Demogorgon: hp/shield 0, dead, disengaged, frozen where it fell', () => {
    const s = petrifyCreature(demo(), { nowMs: 42, pos: [12, -478.3, 80], heading: 1.2 });
    assert.equal(s.hp, 0);
    assert.equal(s.shield, 0);
    assert.equal(s.dead, true);
    assert.equal(s.petrified, true);
    assert.equal(s.engaged, false, 'no AI/attack from stone');
    assert.deepEqual(s.elementalEffects, {});
    assert.deepEqual(s.statuePos, [12, -478.3, 80]);
    assert.equal(s.statueHeading, 1.2);
    assert.equal(s.respawnAt, 0, 'a statue stays — no respawn scheduled');
    assert.equal(isStoneStatue(s), true);
    assert.equal(showsHealthBar(s), false);
  });

  it('health bar belongs to the living only — even hp>0 stone shows none', () => {
    assert.equal(showsHealthBar(demo()), true);
    assert.equal(showsHealthBar(demo({ hp: 0, dead: true })), false);
    assert.equal(showsHealthBar(demo({ petrified: true })), false,
      'the footage bug gated: statue + leftover hp still no bar');
    assert.equal(showsHealthBar(null), false);
  });

  it('idempotent: repeat gaze never re-kills, invulnerable/dead immune', () => {
    const list = [demo(), demo({ id: 'demogorgon-2' }),
      demo({ id: 'sentinel', invulnerable: true }),
      demo({ id: 'corpse', hp: 0, dead: true })];
    const first = applyGazePetrify(list, ['demogorgon-1', 'sentinel', 'corpse'], { nowMs: 1 });
    assert.deepEqual(first.petrifiedIds, ['demogorgon-1'],
      'one soul arrival per statue; sentinel + corpse untouched');
    const again = applyGazePetrify(first.list, ['demogorgon-1'], { nowMs: 2 });
    assert.deepEqual(again.petrifiedIds, [], 'no double-count on repeat gaze');
    assert.equal(again.list[0].petrifiedAt, 1, 'the statue never re-dies');
    assert.equal(canPetrify(first.list[1]), true, 'the other Demogorgon still lives');
  });

  it('cone: living foes in 300 m / ±24°, statues never soak it', () => {
    // Holder at origin facing -z (yaw 0 -> forward (0,-1)).
    const foes = [
      { ...demo({ id: 'far' }), x: 0, z: -299 },
      { ...demo({ id: 'near' }), x: 0, z: -10 },
      { ...demo({ id: 'behind' }), x: 0, z: 10 },
      { ...demo({ id: 'out-of-range' }), x: 0, z: -301 },
      { ...demo({ id: 'wide' }), x: -10, z: -10 },
      { ...demo({ id: 'statue', petrified: true, hp: 0, dead: true }), x: 0, z: -5 },
    ];
    assert.deepEqual(gazeTargetsInCone(0, 0, 0, foes, 1).map((f) => f.id), ['near']);
    assert.deepEqual(gazeTargetsInCone(0, 0, 0, foes, 5).map((f) => f.id), ['near', 'far']);
    assert.deepEqual(gazeTargetsInCone(0, 0, 0, foes, 0), []);
  });

  it('one gaze, up to five statues: default 5, ceiling 5, nearest first', () => {
    const crowd = Array.from({ length: 8 }, (_, i) => (
      { ...demo({ id: `foe-${i}` }), x: 0, z: -(10 + i * 30) }));
    const five = ['foe-0', 'foe-1', 'foe-2', 'foe-3', 'foe-4'];
    assert.deepEqual(gazeTargetsInCone(0, 0, 0, crowd).map((f) => f.id), five,
      'no limit named: five statues one hit');
    assert.deepEqual(gazeTargetsInCone(0, 0, 0, crowd, 99).map((f) => f.id), five,
      'never more than five');
    const hit = applyGazePetrify(crowd, five, { nowMs: 7 });
    assert.deepEqual(hit.petrifiedIds, five);
    assert.equal(hit.list.filter((c) => c.petrified).length, 5);
  });
});

describe('wiring: host keys on the gaze, hook enforces the limit', () => {
  it('skyscraper petrifies before the generic strike, no respawn, one soul', () => {
    const gazeAt = pageSrc.indexOf("entry.kind === 'medusa-head'");
    const genericAt = pageSrc.indexOf('const handling = handlingProfile(entry, walkerPick);');
    assert.ok(gazeAt > 0 && genericAt > gazeAt,
      'gaze branch runs before the 0-damage generic strike');
    const branch = pageSrc.slice(gazeAt, genericAt);
    assert.ok(branch.includes('applyGazePetrify('));
    assert.ok(branch.includes('gazeTargetsInCone('));
    assert.ok(branch.includes('<= GAZE_RANGE_M'),
      'locked target checked against the 300 m gaze range, no bare 50');
    assert.ok(!branch.includes('<= 50'), 'no stale 50 m locked check');
    assert.ok(branch.includes('GAZE_MAX_STATUES - (locked ? 1 : 0)'),
      'locked counts first, cone fills to five statues');
    assert.ok(branch.includes('locked ? [locked, ...cone] : cone'));
    assert.ok(branch.includes("recordSoulArrival({ kind: 'demogorgon'"),
      'soul to the Land of the Dead');
    assert.ok(!branch.includes('setTimeout'), 'no respawn timer for a statue');
    assert.ok(!branch.includes('engageOnly'), 'gaze never wakes/engages its victim');
    assert.ok(pageSrc.includes('d.hp > 0 && !d.petrified'),
      'statues are not lock candidates');
  });

  it('engine renders the statue visible + frozen, health bar gated', () => {
    assert.ok(engineSrc.includes('if (d.petrified) {'));
    const branch = engineSrc.slice(
      engineSrc.indexOf('if (d.petrified) {'),
      engineSrc.indexOf('if (st.stoneApplied) {'));
    assert.ok(branch.includes('g.visible = true'), 'statue stands, not hidden/ghost');
    assert.ok(branch.includes("n.material.color.set('#cfd2d8')"), 'pale stone (Dec 28 footage)');
    assert.ok(branch.includes('n.material.map = null'), 'living texture stripped so stone reads pale, not near-black');
    assert.ok(branch.includes('n.material.opacity = 1'), 'solid, never translucent');
    assert.ok(!branch.includes('demogorgonStep'), 'no movement/AI for stone');
    assert.ok(!branch.includes('vitalsDamage'), 'stone never attacks');
    assert.ok(engineSrc.includes('{d.hp > 0 && !d.petrified && ('),
      'no health bar on a statue');
  });

  it('universal hook gates GAZE before broadcast/host; CHAIN unlimited', () => {
    // Dec 28 account limit: the hook asks the account first
    // (spendGazeUseAccountFirst) and only delivers the gaze —
    // broadcast + host call — on an ok verdict. A refusal
    // (account cap, or device window signed out) never fires.
    const gateAt = hookSrc.indexOf('spendGazeUseAccountFirst({');
    const deliverAt = hookSrc.indexOf('deliverSecondary(prof, false, liveSecondary)');
    assert.ok(gateAt > 0 && deliverAt > gateAt,
      'refused gaze never broadcasts or reaches the host');
    assert.ok(hookSrc.includes('if (!spend.ok) { syncHud(); return; }'));
    assert.ok(hookSrc.includes("if (isChain) return deliverSecondary(prof, true, liveSecondary);"),
      'CHAIN secondary is not gaze-limited');
    assert.ok(hookSrc.includes('GAZE_LIMIT_STORAGE_KEY'),
      'device fallback window persists across reload/realms');
    assert.ok(hookSrc.includes('secondary.gaze = currentGazeSnapshot'),
      'orb snapshot carries remaining/cooldown + source');
  });

  it('orb face shows remaining uses, then the cooldown, honestly', () => {
    assert.ok(orbSrc.includes('{secondary.gaze.label}'),
      "face reads '7/10' or the '9:32' cooldown");
    assert.ok(orbSrc.includes('10 uses per 10 minutes'));
    assert.ok(orbSrc.includes('this device only'),
      'device fallback is labelled, never passed off as account');
    assert.ok(orbSrc.includes('uses left'));
    assert.ok(orbSrc.includes("secondary.label === 'CHAIN' ? '#ff6a3c'"),
      'CHAIN face unchanged');
  });
});
