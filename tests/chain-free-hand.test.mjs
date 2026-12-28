// Chain free-hand deployment + burn message (Merlin, Dec 28 2026):
// the Flaming Chain is a secondary — primary weapon stays in the
// main (right) hand, the chain deploys from the attached FREE
// (left) hand/arm bone, never chest/centre; and the burn kill
// message shows a couple of seconds (~2-3 s), not instant/long.
// Chain law unchanged: 300 m, wraps 3 turns, pull burns to the
// Lake of Fire.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  CHAIN_BURN_MESSAGE_MS, CHAIN_FREE_HAND_SIDE, CHAIN_PRIMARY_SIDE,
  CHAIN_RANGE_M, CHAIN_WRAP_TURNS, chainThrowPlan, freeHandChainOrigin,
} from '../lib/ghost-rider/chain.js';
import { freeHandSide } from '../lib/combat/weapon-grip.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n += 1; };
const near = (a, b, m) => ok(Math.abs(a - b) < 1e-9, `${m}: got ${a}, want ${b}`);

// Law unchanged.
assert.equal(CHAIN_RANGE_M, 300); n += 1;
assert.equal(CHAIN_WRAP_TURNS, 3); n += 1;
assert.equal(chainThrowPlan(300).wrapTurns, 3); n += 1;

// Primary right, chain free left.
assert.equal(CHAIN_PRIMARY_SIDE, 'R'); n += 1;
assert.equal(CHAIN_FREE_HAND_SIDE, 'L'); n += 1;
assert.equal(freeHandSide('R'), 'L'); n += 1;
assert.equal(freeHandSide('L'), 'R'); n += 1;

// Free-hand origin: left of the walker, forward of the body,
// hand height — never centre (0,0) / chest.
const north = freeHandChainOrigin({ x: 10, z: 20, yaw: 0 }); // facing -Z
near(north.x, 10 - 0.48, 'facing north: origin on the left (-X)');
near(north.z, 20 - 0.3, 'facing north: origin forward of body');
near(north.y, 1.05, 'hand height');
assert.equal(north.side, 'L'); n += 1;
const east = freeHandChainOrigin({ x: 0, z: 0, yaw: -Math.PI / 2 }); // facing +X
near(east.x, 0.3, 'facing east: forward +X');
near(east.z, -0.48, 'facing east: left is -Z');
ok(Math.hypot(north.x - 10, north.z - 20) > 0.4, 'origin is off-centre, not chest');

// Burn message: a couple of seconds.
ok(CHAIN_BURN_MESSAGE_MS >= 2000 && CHAIN_BURN_MESSAGE_MS <= 3000,
  `burn message ~2-3 s, got ${CHAIN_BURN_MESSAGE_MS}`);

// Hook payload deploys from the free hand, host bone wins.
const hook = read('components/chain/useChainThrow.js');
ok(hook.includes('freeHandChainOrigin(p)'), 'hook falls back to free-hand origin');
ok(hook.includes('getChainOrigin'), 'hook accepts a host hand-bone origin');
ok(hook.includes("side: 'L'") && hook.includes("originKind: 'free-hand'"), 'payload names the free hand');
ok(!hook.includes('from: { x: p.x, z: p.z }'), 'centre origin gone');

// ChainFx re-anchors to the live hand every frame.
const fx = read('components/chain/ChainFx.jsx');
ok(fx.includes('getOrigin'), 'ChainFx takes a live origin');
ok(fx.includes('origin.x + odx * l.f'), 'links recomputed from the live hand');

// NexusEngine: primary right bone, chain left bone, same frame.
const engine = read('app/skyscraper/components/NexusEngine.jsx');
ok(engine.includes("side: 'R',\n                    });"), 'primary attaches to right hand');
ok(engine.includes("handWorldPosition({\n                    modelRoot: selfHost, side: 'L'"), 'chain reads left hand bone');
ok(engine.includes('getOrigin={() => chainOriginRef.current}'), 'ChainFx anchored to free hand');
ok(engine.includes('offhandWeaponRef.current.visible = false'), 'no second weapon in free hand');

// Burn message wired at ~2.5 s in every host; general notices keep theirs.
for (const rel of [
  'app/skyscraper/page.jsx', 'app/ghost-rider/page.jsx',
  'app/nether-realm/page.jsx', 'app/hell/page.jsx',
]) {
  ok(read(rel).includes('CHAIN_BURN_MESSAGE_MS'), `${rel} burn message uses the couple-seconds law`);
}
const sky = read('app/skyscraper/page.jsx');
ok(sky.includes("showChainBurnHud('🔥 The chain burns it to ash — Lake of Fire.')"), 'skyscraper burn line timed');
ok(sky.includes("limb: 'left-hand'"), 'chain strike is the left/free hand');
ok(!sky.includes("weaponClass: 'chain'"), 'chain no longer parked as main-hand weapon class');

console.log(`chain-free-hand ${n}/${n}`);
