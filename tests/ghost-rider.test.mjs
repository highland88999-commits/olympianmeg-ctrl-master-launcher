// tests/ghost-rider.test.mjs — GHOST RIDER realm: layout math, the
// turn-based battle law, the flaming chain (permanent/endless, 300 m, Dec 22),
// the incineration/respawn law, and static audits of the page, the
// scene, the registries, and the API route.
// Run: node --test tests/ghost-rider.test.mjs   (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import {
  WORLD_RADIUS,
  SPAWN,
  RIDER,
  DAMNED_FIELD,
  DAMNED_COUNT,
  PORTALS,
  PORTAL_TRIGGER_RADIUS,
  TALK_RANGE_M,
  RIDER_PUSH_OUT_M,
  WALK_SPEED,
  RUN_SPEED,
  forward,
  right,
  stepPosition,
  regionAt,
  nearRider,
  pushOutOfRider,
  nearestPortal,
  makeDamned,
  damnedWanderTarget,
  mulberry32,
} from '../lib/ghost-rider/world.js';
import {
  RIDER_MAX_HP,
  PLAYER_MOVES,
  RIDER_MOVES,
  DIALOGUE,
  createBattle,
  takeTurn,
  battleOver,
  hpFraction,
} from '../lib/ghost-rider/battle.js';
import { vitalsNow, __resetVitalsMemory } from '../lib/vitals/bridge.js';
// Player HP is universal vitals now (no PLAYER_MAX_HP): reset the
// in-memory pool so each battle starts full, as a fresh player would.
const PLAYER_MAX_HP = vitalsNow().maxHp;
import {
  LAKE_OF_FIRE,
  LAKE_RESPAWN,
  LAKE_LANDING_KEY,
  CHAIN_ITEM_ID,
  CHAIN_MAX_USES,
  CHAIN_COOLDOWN_MS,
  CHAIN_RANGE_M,
  CHAIN_CONE_DEG,
  CHAIN_WRAP_TURNS,
  chainThrowPlan, chainLinkPitchM, CHAIN_MAX_LINKS,
  createChainItem,
  chainStateOf,
  refreshChain,
  chainUsable,
  useChain,
  chainStatus,
  formatCooldown,
  findChainTarget,
  findChainTargets,
  incinerationRecordFor,
  sanitizeIncineration,
  npcLakeWanderTarget,
  setLakeLanding,
  consumeLakeLanding,
} from '../lib/ghost-rider/chain.js';
import { REGIONS as HELL_REGIONS } from '../lib/hell/world.js';
import {
  BACKPACK_ITEM_KINDS,
  addFlamingChainItem,
  createItem,
} from '../lib/backpack/backpack.js';

const NOW = 1800000000000;
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

/** An rng that returns the given values in order, then repeats the last. */
function seq(values) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] ?? 0.5;
}

const memStore = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, v),
    removeItem: (k) => m.delete(k),
  };
};

// --- the realm layout ------------------------------------------------------

test('layout: spawn south, Rider north, one arch back to Hell', () => {
  assert.equal(WORLD_RADIUS, 260);
  assert.deepEqual({ x: SPAWN.x, z: SPAWN.z }, { x: 0, z: 140 });
  assert.deepEqual({ x: RIDER.x, z: RIDER.z }, { x: 0, z: -60 });
  assert.equal(PORTALS.length, 1);
  assert.equal(PORTALS[0].route, '/hell');
  assert.equal(PORTALS[0].key, 'hell');
  assert.ok(dist(PORTALS[0].x, PORTALS[0].z, SPAWN.x, SPAWN.z) < 60, 'the way back is beside the spawn');
  assert.ok(dist(RIDER.x, RIDER.z, SPAWN.x, SPAWN.z) > 150, 'a real walk to the Rider');
  assert.equal(WALK_SPEED, 8);
  assert.equal(RUN_SPEED, 14);
});

test('regionAt names the circle, the field, the approach', () => {
  assert.equal(regionAt(RIDER.x, RIDER.z), "The Rider's Circle");
  assert.equal(regionAt(DAMNED_FIELD.x, DAMNED_FIELD.z), 'The Damned Field');
  assert.equal(regionAt(SPAWN.x, SPAWN.z), 'The Approach');
});

test('nearRider: talk range is 10 m', () => {
  assert.equal(TALK_RANGE_M, 10);
  assert.equal(nearRider(0, -60), true);
  assert.equal(nearRider(0, -54), true);
  assert.equal(nearRider(0, -50), true);
  assert.equal(nearRider(0, -49), false);
});

test('pushOutOfRider: never inside his body, always inside talk range', () => {
  assert.equal(RIDER_PUSH_OUT_M, 2);
  assert.ok(RIDER_PUSH_OUT_M < TALK_RANGE_M, 'the ring stays inside talk range');
  // Outside the ring: untouched.
  assert.deepEqual(pushOutOfRider(0, -50), { x: 0, z: -50, pushed: false });
  // Inside the ring: clamped to the 2 m circle.
  const close = pushOutOfRider(0, -59);
  assert.equal(close.pushed, true);
  assert.ok(Math.abs(Math.hypot(close.x - RIDER.x, close.z - RIDER.z) - 2) < 1e-9);
  // Dead centre: pushed out due south.
  const centre = pushOutOfRider(0, -60);
  assert.equal(centre.pushed, true);
  assert.deepEqual({ x: centre.x, z: centre.z }, { x: 0, z: -58 });
});

test('movement: forward/right, no edge, no river to block (endless)', () => {
  assert.deepEqual(forward(0), { x: -0, z: -1 });
  assert.deepEqual(right(0), { x: 1, z: -0 });
  // ENDLESS (Merlin, Nov 18, 2026): a step past the old 260 m rim
  // lands where it lands — no clamp, no wall, no turn-back.
  const past = stepPosition(250, 0, 30, 0);
  assert.deepEqual({ x: past.x, z: past.z, blocked: past.blocked }, { x: 280, z: 0, blocked: false });
  const s = stepPosition(0, 0, 10, 0);
  assert.deepEqual({ x: s.x, z: s.z, blocked: s.blocked }, { x: 10, z: 0, blocked: false });
  assert.equal(nearestPortal(-40, 120, PORTAL_TRIGGER_RADIUS).key, 'hell');
  assert.equal(nearestPortal(0, 0), null);
});

test('the damned: 8 souls, seeded, inside the field disc', () => {
  const damned = makeDamned();
  assert.equal(damned.length, DAMNED_COUNT);
  const ids = new Set(damned.map((d) => d.id));
  assert.equal(ids.size, DAMNED_COUNT);
  for (const d of damned) {
    assert.ok(dist(d.x, d.z, DAMNED_FIELD.x, DAMNED_FIELD.z) <= DAMNED_FIELD.r,
      `${d.id} stands in the field`);
    assert.ok(d.slow > 0 && d.slow < 1, 'a slow wander speed');
  }
  assert.deepEqual(makeDamned(), damned, 'seeded — same souls every load');
  const t = damnedWanderTarget(mulberry32(7));
  assert.ok(dist(t.x, t.z, DAMNED_FIELD.x, DAMNED_FIELD.z) <= DAMNED_FIELD.r);
});

// --- the battle ------------------------------------------------------------

test('battle: fresh state — you move first, full HP both sides', () => {
  __resetVitalsMemory();
  const b = createBattle(NOW);
  assert.equal(b.phase, 'player');
  assert.equal(b.playerHp, PLAYER_MAX_HP);
  assert.equal(b.riderHp, RIDER_MAX_HP);
  assert.equal(b.turn, 1);
  assert.equal(b.log.length, 0);
});

test('battle: a hit lands, the Rider answers, the turn advances', () => {
  __resetVitalsMemory();
  // rng 0: your roll hits (0 < accuracy), his pick is move 0 (Chain Sweep, 14).
  const b = takeTurn(createBattle(NOW), 'chain-lash', seq([0, 0]));
  assert.equal(b.riderHp, RIDER_MAX_HP - PLAYER_MOVES['chain-lash'].damage);
  assert.equal(b.playerHp, PLAYER_MAX_HP - RIDER_MOVES[0].damage);
  assert.equal(b.turn, 2);
  assert.equal(b.phase, 'player');
  assert.equal(b.log.length, 2);
});

test('battle: a miss costs the turn — the Rider still answers', () => {
  __resetVitalsMemory();
  // rng 0.9: hellfire (0.75) misses, his pick 0.9 -> move 2 (Skull Bash, 10).
  const b = takeTurn(createBattle(NOW), 'hellfire', seq([0.9, 0.9]));
  assert.equal(b.riderHp, RIDER_MAX_HP);
  assert.equal(b.playerHp, PLAYER_MAX_HP - RIDER_MOVES[2].damage);
  assert.equal(b.turn, 2);
});

test('battle: win — four Penance Stares end it, and the turn stops', () => {
  __resetVitalsMemory();
  let b = createBattle(NOW);
  for (let i = 0; i < 4; i += 1) b = takeTurn(b, 'penance-stare', seq([0, 0]));
  assert.equal(b.phase, 'won');
  assert.equal(b.riderHp, 0);
  assert.ok(b.playerHp > 0, 'you survive the four turns');
  assert.equal(battleOver(b), true);
  const again = takeTurn(b, 'chain-lash', seq([0, 0]));
  assert.equal(again.phase, 'won', 'a finished battle takes no more turns');
  assert.equal(again.log.length, b.log.length + 1);
});

test('battle: lose — five missed hellfires and his fire takes you', () => {
  __resetVitalsMemory();
  let b = createBattle(NOW);
  // rng 0.9 misses hellfire every time; his pick 0.5 -> move 1 (Hellfire, 20).
  for (let i = 0; i < 5; i += 1) b = takeTurn(b, 'hellfire', seq([0.9, 0.5]));
  assert.equal(b.phase, 'lost');
  assert.equal(b.playerHp, 0);
  assert.equal(battleOver(b), true);
});

test('battle: a move that is not yours does nothing', () => {
  __resetVitalsMemory();
  const b = takeTurn(createBattle(NOW), 'skull-bash', seq([0, 0]));
  assert.equal(b.phase, 'player');
  assert.equal(b.riderHp, RIDER_MAX_HP);
  assert.equal(b.playerHp, PLAYER_MAX_HP);
  assert.equal(b.turn, 1);
});

test('battle: the conversation is three exchanges, then the fight', () => {
  assert.equal(DIALOGUE.length, 3);
  for (const step of DIALOGUE) {
    assert.ok(step.rider.length > 0, 'he speaks');
    assert.equal(step.choices.length, 2, 'you answer');
  }
});

test('battle: hpFraction is 0–1 for the bars', () => {
  assert.equal(hpFraction(50, 100), 0.5);
  assert.equal(hpFraction(0, 100), 0);
  assert.equal(hpFraction(150, 100), 1);
  assert.equal(hpFraction(-5, 100), 0);
});

// --- the chain -------------------------------------------------------------

test('chain: the item — one chain, permanent + endless', () => {
  assert.ok(BACKPACK_ITEM_KINDS.includes('flaming-chain'));
  const item = createItem(createChainItem());
  assert.equal(item.id, CHAIN_ITEM_ID);
  assert.equal(item.kind, 'flaming-chain');
  assert.equal(item.qty, 1);
  assert.equal(item.meta.chain.permanent, true);
  assert.equal(item.meta.chain.endless, true);
  assert.deepEqual(chainStateOf(item), {
    charges: CHAIN_MAX_USES, cooldownUntilMs: 0, permanent: true, endless: true,
  });
  assert.equal(CHAIN_COOLDOWN_MS, 0, 'no cooldown (Merlin, Dec 22)');
});

test('chain: one per user — a second chain is refused', () => {
  let rec = addFlamingChainItem(null, createChainItem());
  assert.equal(rec.items.length, 1);
  rec = addFlamingChainItem(rec, createChainItem());
  assert.equal(rec.items.length, 1, 'the pack holds at most one chain');
});

test('chain: endless — a hundred fires spend nothing, never a cooldown', () => {
  let item = createItem(createChainItem());
  for (let i = 0; i < 100; i += 1) {
    assert.equal(chainUsable(item, NOW + i * 1000).ok, true, `fire ${i + 1} is allowed`);
    item = useChain(item, NOW + i * 1000);
  }
  assert.equal(chainUsable(item, NOW + 100000).reason, 'ready');
  const label = chainStatus(item, NOW + 100000).label;
  assert.ok(label.includes('permanent') && label.includes('endless'), label);
  assert.equal(label.includes('charges left'), false);
  assert.equal(label.includes('cooling down'), false);
});

test('chain: an old spent charge-era record reads ready and normalises', () => {
  const old = { ...createChainItem(), meta: { chain: { charges: 0, cooldownUntilMs: NOW + 3600000 } } };
  assert.equal(chainUsable(old, NOW).ok, true, 'held is ready');
  const refreshed = refreshChain(old, NOW);
  assert.deepEqual(chainStateOf(refreshed), {
    charges: CHAIN_MAX_USES, cooldownUntilMs: 0, permanent: true, endless: true,
  });
  assert.ok(chainStatus(refreshed, NOW).label.includes('permanent · endless'));
  assert.equal(formatCooldown(59999), '1:00', 'legacy helper still formats');
});

test('chain: the throw plan — wrap 3 turns, burn-tip, retract', () => {
  assert.equal(CHAIN_WRAP_TURNS, 3);
  const plan = chainThrowPlan(120);
  assert.deepEqual(plan.phases.map((ph) => ph.key),
    ['extend', 'wrap', 'compress', 'burn-tip', 'retract']);
  assert.equal(plan.wrapTurns, 3);
  assert.equal(plan.tipBurns, true);
  assert.equal(plan.retracts, true);
  assert.equal(plan.endless, true);
  assert.equal(plan.linkCount, Math.ceil(120 / chainLinkPitchM(120)), 'threaded link count (Dec 29 interlock)');
  assert.equal(chainThrowPlan(36).linkCount, Math.ceil(36 / chainLinkPitchM(36)));
  assert.ok(chainThrowPlan(300).linkCount <= CHAIN_MAX_LINKS, 'instanced cap at 300 m');
});

test('chain: the reach — nearest in front, inside 300 m and the 30° cone', () => {
  assert.equal(CHAIN_RANGE_M, 300);
  assert.equal(CHAIN_CONE_DEG, 30);
  const player = { x: 0, z: 0, yaw: 0 }; // facing north (-Z)
  const ahead = { id: 'u1', label: 'Foe', x: 0, z: -10 };
  const behind = { id: 'u2', label: 'Back', x: 0, z: 10 };
  const far = { id: 'u3', label: 'Far', x: 0, z: -301 };
  const aside = { id: 'u4', label: 'Aside', x: 10, z: -10 }; // 45° off — outside the cone
  assert.equal(findChainTarget(player, [behind, far, aside, ahead], []).target.id, 'u1');
  assert.equal(findChainTarget(player, [behind], []), null);
  assert.equal(findChainTarget(player, [behind, far, aside], []), null, '301 m is past the reach');
  assert.equal(findChainTarget(player, [{ id: 'u9', label: 'Edge', x: 0, z: -300 }], []).target.id, 'u9', '300 m exactly reaches');
  assert.equal(findChainTarget(player, [], []), null);
  // The nearest wins, and NPCs count the same as users.
  const near = { id: 'n1', label: 'Damned', x: 2, z: -5 };
  const hit = findChainTarget(player, [ahead], [near]);
  assert.equal(hit.kind, 'npc');
  assert.equal(hit.target.id, 'n1');
});

// --- the upgrades are GONE (Merlin, Dec 5 ~19:43: the new law
// replaces 3 uses + 1-hour cooldown + upgrades to 5 chains) --------
// One throw is one chain around ONE enemy, always. The old helpers
// (chainsPerThrow, canUpgradeChain, chainUpgradeCostFor) no longer
// exist in the law module, and no page or route offers an upgrade.

test('chain: no upgrades — one throw wraps one target, nearest first', () => {
  const player = { x: 0, z: 0, yaw: 0 }; // facing north (-Z)
  const foes = [
    { id: 'u7', x: 0, z: -18 },
    { id: 'u1', x: 0, z: -4 },
    { id: 'u5', x: 0, z: -14 },
    { id: 'u3', x: 0, z: -9 },
    { id: 'u2', x: 0, z: -6 },
    { id: 'u6', x: 0, z: -16 },
    { id: 'u4', x: 0, z: -11 },
  ];
  const one = findChainTargets(player, foes, [], 1);
  assert.equal(one.length, 1, 'one chain, one enemy');
  assert.equal(one[0].target.id, 'u1', 'nearest first');
  // The single-target finder is the only case.
  assert.equal(findChainTarget(player, foes, []).target.id, 'u1');
  assert.deepEqual(findChainTargets(player, foes, [], 0), [], 'a zero limit wraps nothing');
  assert.deepEqual(findChainTargets(null, foes, [], 5), [], 'no walker, no throw');
  // The law module carries no upgrade surface at all.
  const law = readFileSync('lib/ghost-rider/chain.js', 'utf8');
  assert.equal(law.includes('chainsPerThrow'), false, 'no chains-per-throw helper');
  assert.equal(law.includes('canUpgradeChain'), false, 'no upgrade check');
  assert.equal(law.includes('CHAIN_MAX_UPGRADE'), false, 'no upgrade cap');
  assert.equal(law.includes('CHAIN_UPGRADE_SHARD_COST'), false, 'no shard cost');
});

test('chain: permanent/endless is the whole law — no level changes it', () => {
  let item = createItem(createChainItem());
  for (let i = 0; i < 50; i += 1) item = useChain(item, NOW + i * 1000);
  assert.deepEqual(chainStateOf(item), {
    charges: CHAIN_MAX_USES, cooldownUntilMs: 0, permanent: true, endless: true,
  });
  assert.equal(chainUsable(item, NOW + 50000).reason, 'ready');
  assert.equal(chainStatus(item, NOW + 50000).label.includes('permanent · endless'), true);
});

// --- the incineration / respawn law ----------------------------------------

test('respawn: the Lake of Fire is Hell’s own region, single source of truth', () => {
  const hellLake = HELL_REGIONS.find((r) => r.key === 'lake-of-fire');
  assert.deepEqual(
    { x: LAKE_OF_FIRE.x, z: LAKE_OF_FIRE.z, r: LAKE_OF_FIRE.r },
    { x: hellLake.x, z: hellLake.z, r: hellLake.r },
  );
  assert.equal(LAKE_OF_FIRE.x, 160);
  assert.equal(LAKE_OF_FIRE.z, -70);
});

test('respawn: the lake landing sits on the lake’s east rim, facing the fire', () => {
  assert.ok(dist(LAKE_RESPAWN.x, LAKE_RESPAWN.z, LAKE_OF_FIRE.x, LAKE_OF_FIRE.z) < LAKE_OF_FIRE.r,
    'inside the lake disc');
  // Dec 27 2026: the old south-rim point (160, -5) sat inside the
  // Phlegethon band off the bridge — a permanent movement trap.
  assert.equal(LAKE_RESPAWN.x, 222);
  assert.equal(LAKE_RESPAWN.z, -70);
  assert.equal(LAKE_RESPAWN.yaw, Math.PI / 2);
});

test('respawn: the lake-landing flag is set once and consumed once', () => {
  const store = memStore();
  assert.equal(consumeLakeLanding(store), false);
  assert.equal(setLakeLanding(store), true);
  assert.equal(consumeLakeLanding(store), true);
  assert.equal(consumeLakeLanding(store), false, 'a plain visit is untouched');
  assert.equal(LAKE_LANDING_KEY, 'olympus:ghost-rider:lake-landing:v1');
});

test('respawn: an incinerated NPC wanders inside the lake disc', () => {
  const rand = mulberry32(99);
  for (let i = 0; i < 10; i += 1) {
    const t = npcLakeWanderTarget(rand);
    assert.ok(dist(t.x, t.z, LAKE_OF_FIRE.x, LAKE_OF_FIRE.z) <= LAKE_OF_FIRE.r - 8,
      'the damned roam around the lake, never leaving it');
  }
});

test('incineration: records carry victim, chainer, realm, place', () => {
  const rec = incinerationRecordFor({
    victim: { id: 'v1', name: 'Foe' },
    chainer: { id: 'c1', name: 'Me' },
    realm: 'hades',
    x: 10,
    z: -20,
    kind: 'user',
  });
  assert.equal(rec.victim_user_id, 'v1');
  assert.equal(rec.chainer_user_id, 'c1');
  assert.equal(rec.realm, 'hades');
  assert.equal(rec.victim_kind, 'user');
  const npc = incinerationRecordFor({
    victim: { id: 'damned-3', name: 'Damned' },
    chainer: { id: 'c1', name: 'Me' },
    realm: 'ghost-rider',
    x: 0,
    z: 40,
    kind: 'npc',
  });
  assert.equal(npc.victim_kind, 'npc');
  assert.equal(sanitizeIncineration({ ...rec, id: 'r1', created_at: new Date(NOW).toISOString() }).id, 'r1');
  assert.equal(sanitizeIncineration({}), null);
  assert.equal(sanitizeIncineration({ id: 'r1' }).victim_kind, 'user');
});

// --- static audits: page, scene, registries, API, SQL ---------------------

test('files exist: realm page + scene, API routes, staged SQL', () => {
  assert.ok(existsSync('app/ghost-rider/page.jsx'), 'the realm page');
  assert.ok(existsSync('app/ghost-rider/world3d.js'), 'the realm scene');
  assert.ok(existsSync('app/api/ghost-rider/incinerations/route.js'), 'the incinerations API');
  assert.ok(existsSync('app/api/ghost-rider/chains/route.js'), 'the chains claim/status API');
  assert.ok(!existsSync('app/api/ghost-rider/chains/upgrade/route.js'), 'the upgrade endpoint is gone with the old law');
  assert.ok(existsSync('supabase/ghost-rider.sql'), 'the staged SQL');
  assert.ok(!existsSync('app/ghost-rider/page.tsx'), 'no duplicate page');
});

test('page wires the talk, the battle, the chain — FIRE, then PULL', () => {
  const src = readFileSync('app/ghost-rider/page.jsx', 'utf8');
  assert.ok(src.includes('Talk to the Ghost Rider'), 'the talk prompt');
  assert.ok(src.includes('createBattle'), 'the battle law');
  assert.ok(src.includes('takeTurn'), 'turns are taken');
  assert.ok(src.includes('DIALOGUE'), 'the conversation');
  assert.ok(src.includes('addFlamingChainItem'), 'winning grants the chain');
  assert.ok(src.includes('claimChain'), 'the win claims the server row');
  assert.ok(src.includes('Fire the Chain'), 'the FIRE orb');
  assert.ok(src.includes('Pull the Chain'), 'the PULL orb');
  assert.ok(src.includes('onFireChain'), 'the fire handler');
  assert.ok(src.includes('onPullChain'), 'the pull handler');
  assert.ok(src.includes('useChainThrow'), 'the throw finds its targets (shared hook)');
  assert.ok(src.includes('10 charges an hour'), 'the win notice says 10 charges an hour');
  assert.equal(src.includes('onUpgradeChain'), false, 'no upgrade handler');
  assert.equal(src.includes('Chain level'), false, 'no upgrade button');
  assert.equal(src.includes('/api/ghost-rider/chains/upgrade'), false, 'no upgrade route');
  assert.ok(src.includes('ghost-rider'), 'presence sector');
});

test('page: the talk + battle UI never fades with the realm intro', () => {
  const src = readFileSync('app/ghost-rider/page.jsx', 'utf8');
  const fadeAt = src.indexOf('style={infoStyle}');
  assert.ok(fadeAt >= 0, 'the intro still fades');
  // The fading block closes before any fight UI appears: the first
  // </div> after the fade opens is the intro's own close (it holds
  // no nested divs).
  const fadeClose = src.indexOf('</div>', fadeAt);
  assert.ok(fadeClose > fadeAt, 'the fading block closes');
  for (const marker of ['Talk to the Ghost Rider', 'THE FIGHT', 'dialogue.rider']) {
    const at = src.indexOf(marker);
    assert.ok(at > fadeClose, `${marker} sits outside the fading block`);
  }
  assert.ok(src.includes('The Ghost Rider is waiting'), 'the in-range notice');
});

test('page: losing to the Rider incinerates you to the Lake of Fire', () => {
  const src = readFileSync('app/ghost-rider/page.jsx', 'utf8');
  assert.ok(src.includes("battle.phase === 'lost'"), 'the lost branch');
  assert.ok(src.includes('setLakeLanding'), 'the lake flag is set on a loss');
  assert.ok(src.includes("travel('/hell'"), 'the loss travels to Hell');
  assert.ok(src.includes('You wake in the Lake of Fire'), 'the notice says where you wake');
});

test('scene is procedural CGI — no GLB, no Tripo', () => {
  const src = readFileSync('app/ghost-rider/world3d.js', 'utf8');
  assert.ok(!/\.glb/i.test(src), 'no GLB in the scene');
  assert.ok(!/tripo/i.test(src), 'no Tripo in the scene');
  assert.ok(src.includes('ChainFx') || src.includes('chain'), 'the chain effect renders');
  assert.ok(src.includes('Rider') || src.includes('RIDER'), 'the Rider renders');
});

test('scene: labels are fixed-size and fade out up close — no distanceFactor', () => {
  const src = readFileSync('app/ghost-rider/world3d.js', 'utf8');
  assert.ok(!/distanceFactor=\{/.test(src), 'no distanceFactor scaling left on any label');
  assert.ok(src.includes('FadingLabel'), 'labels go through the fading label');
  assert.ok(src.includes('The Ghost Rider'), 'the Rider keeps his name');
  assert.ok(src.includes('The Damned Field'), 'the field keeps its name');
  assert.ok(src.includes('pushOutOfRider'), 'the camera rig pushes out of his body');
});

test('registries: ghost-rider in BOTH, plus all 34 locales', () => {
  const sats = readFileSync('lib/i18n/satellites.ts', 'utf8');
  assert.ok(sats.includes('key: "ghost-rider"'), 'satellites.ts carries it');
  assert.ok(sats.includes('route: "/ghost-rider"'), 'the route is /ghost-rider');
  const menus = readFileSync('lib/god-menus.js', 'utf8');
  assert.ok(menus.includes("'ghost-rider'"), 'god-menus.js carries it');
  assert.ok(menus.includes("'hell', 'ghost-rider'"), 'it rides under the HELL menu home — a realm in Christian hell, not a new god');
  const locales = readdirSync('lib/i18n/locales').filter((f) => f.endsWith('.json'));
  assert.equal(locales.length, 34);
  for (const f of locales) {
    const data = JSON.parse(readFileSync(`lib/i18n/locales/${f}`, 'utf8'));
    assert.equal(data['sat.ghost-rider.title'], 'Ghost Rider', `${f} titles it`);
    assert.ok(typeof data['sat.ghost-rider.subtitle'] === 'string' && data['sat.ghost-rider.subtitle'].length > 0, `${f} subtitles it`);
  }
});

test('Hades wires the chain: FIRE, PULL, effect, victim poll', () => {
  const page = readFileSync('app/nether-realm/page.jsx', 'utf8');
  assert.ok(page.includes('onFireChain'), 'the fire handler');
  assert.ok(page.includes('onPullChain'), 'the pull handler');
  assert.ok(page.includes("'fire-chain'"), 'the FIRE dock button');
  assert.ok(page.includes("'pull-chain'"), 'the PULL dock button');
  assert.ok(page.includes('chainFx'), 'the effect prop');
  assert.ok(page.includes('fetchIncinerations'), 'the victim poll');
  assert.ok(page.includes('setLakeLanding'), 'a burned victim is sent to the lake');
  assert.ok(page.includes('findChainTargets'), 'the throw finds its targets');
  assert.equal(page.includes('onUpgradeChain'), false, 'no upgrade handler');
  assert.equal(page.includes('Chain level'), false, 'no upgrade button');
  assert.equal(page.includes('/api/ghost-rider/chains/upgrade'), false, 'no upgrade route');
  assert.ok(page.includes('fetchChainStatus'), 'owned is read from the server');
  const scene = readFileSync('app/nether-realm/world3d.js', 'utf8');
  assert.ok(scene.includes('ChainFx'), 'the scene renders the chain effect');
  assert.ok(scene.includes('targets'), 'the scene renders one chain per target');
  const grScene = readFileSync('app/ghost-rider/world3d.js', 'utf8');
  assert.ok(grScene.includes('targets'), 'the Rider scene renders one chain per target');
});

test('Hell honours the lake landing', () => {
  const src = readFileSync('app/hell/page.jsx', 'utf8');
  assert.ok(src.includes('consumeLakeLanding'), 'the flag is read on mount');
  assert.ok(src.includes('LAKE_RESPAWN'), 'the landing is the lake rim');
  assert.ok(src.includes('The Lake of Fire'), 'the region reads as the lake');
});

test('API + SQL: the incinerations table, the chains table, public read, service-only write', () => {
  const route = readFileSync('app/api/ghost-rider/incinerations/route.js', 'utf8');
  assert.ok(route.includes('ghost_rider_incinerations'), 'the table');
  assert.ok(route.includes("status: 503"), 'honest 503 while the SQL is staged');
  const chains = readFileSync('app/api/ghost-rider/chains/route.js', 'utf8');
  assert.ok(chains.includes('ghost_rider_chains'), 'the chains table');
  assert.equal(chains.includes('chainsPerThrow'), false, 'the status carries no throw width — no level any more');
  assert.equal(chains.includes('upgradeLevel'), false, 'the status carries no level');
  assert.ok(chains.includes('verifyClaimProof'), 'the claim still needs the victory proof');
  assert.ok(!existsSync('app/api/ghost-rider/chains/upgrade/route.js'), 'no upgrade endpoint left');
  const sql = readFileSync('supabase/ghost-rider.sql', 'utf8');
  assert.ok(sql.includes('create table if not exists public.ghost_rider_incinerations'), 'the table');
  assert.ok(sql.includes('create table if not exists public.ghost_rider_chains'), 'the chains table');
  assert.ok(sql.includes('check (upgrade_level >= 0 and upgrade_level <= 4)'), 'the level cap is in the schema');
  assert.ok(sql.includes('ghost_rider_chains owner read'), 'owner-only chain read');
  assert.ok(sql.includes('ghost_rider_incinerations public read'), 'public read');
  assert.ok(sql.includes('STAGED, DO NOT RUN YET'), 'staged, not run');
});
