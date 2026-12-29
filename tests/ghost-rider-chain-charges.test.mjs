// tests/ghost-rider-chain-charges.test.mjs — GHOST RIDER CHAIN:
// PERMANENT + ENDLESS (Merlin, Dec 22, 2026 — supersedes the Dec 5
// charges law; filename kept) + FIRE + PULL + title move and the
// /hell portal to the Rider (Merlin, Dec 5 ~19:44).
//
// Pins:
//   · Permanent/endless: no charges spent, no cooldown, held is
//     ready — even an old 0-charge mid-cooldown record. Reach
//     300 m; the throw plan wraps exactly 3 turns, compresses,
//     burn-tip (sparks + ash), retracts.
//   · FIRE wraps and HOLDS (phase 'wrap': extend/wrap/compress,
//     no flame, no ash, no burn); PULL burns — the send to the
//     Lake of Fire and the turn to ash land in the SAME tick, the
//     coil burns away and the chain retracts to the player.
//   · Medusa's head is permanent too (HEAD_PERMANENT).
//   · A FIRE orb (plain circle orb) in all three mounted worlds,
//     swapping to PULL while a target is wrapped.
//   · The GHOST RIDER title sits at the very top, above the Rider.
//   · /hell has a sixth portal arch leading to the Rider's world.
// Run: node --test tests/ghost-rider-chain-charges.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CHAIN_MAX_USES,
  CHAIN_COOLDOWN_MS,
  CHAIN_RANGE_M,
  CHAIN_WRAP_TURNS,
  chainThrowPlan, chainLinkPitchM, CHAIN_MAX_LINKS,
  chainStatus,
  createChainItem,
  chainStateOf,
  chainUsable,
  useChain,
  refreshChain,
} from '../lib/ghost-rider/chain.js';
import { HEAD_PERMANENT, medusaHeadItem, medusaHeadStatus } from '../lib/nether-realm/medusa.js';
import { PORTALS, nearestPortal } from '../lib/hell/world.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(REPO, rel), 'utf8');
const NOW = 1800000000000;

// --- the permanent/endless law (Dec 22) ------------------------------------

test('permanent: held is ready, nothing is spent, no cooldown', () => {
  assert.equal(CHAIN_RANGE_M, 300, 'extends up to 300 m');
  assert.equal(CHAIN_COOLDOWN_MS, 0, 'no cooldown any more');
  const item = createChainItem();
  assert.equal(item.meta.chain.permanent, true);
  assert.equal(item.meta.chain.endless, true);
  assert.deepEqual(chainStateOf(item), {
    charges: CHAIN_MAX_USES, cooldownUntilMs: 0, permanent: true, endless: true,
  });
  // Fire it a hundred times: unspent every time, ready every time.
  let cur = item;
  for (let i = 0; i < 100; i += 1) {
    assert.equal(chainUsable(cur, NOW + i * 1000).ok, true, `fire ${i + 1} allowed`);
    assert.equal(chainUsable(cur, NOW + i * 1000).reason, 'ready');
    cur = useChain(cur, NOW + i * 1000);
  }
  assert.equal(cur, item, 'useChain returns the item unspent');
  // An old charge-era record at 0 charges mid-cooldown reads ready.
  const old = { ...createChainItem(), meta: { chain: { charges: 0, cooldownUntilMs: NOW + 3600000 } } };
  assert.equal(chainUsable(old, NOW).ok, true, 'old spent record is ready again');
  assert.equal(chainStateOf(old).permanent, true);
  const refreshed = refreshChain(old, NOW);
  assert.equal(refreshed.meta.chain.permanent, true);
  assert.equal(refreshed.meta.chain.cooldownUntilMs, 0);
  assert.equal(refreshChain(item, NOW), item, 'refresh is a no-op on a permanent item');
  assert.equal(chainUsable(null, NOW).reason, 'no-chain');
  // Status speaks permanent/endless — no charges-left wording.
  const label = chainStatus(item, NOW).label;
  assert.ok(label.includes('permanent') && label.includes('endless'), label);
  assert.ok(label.includes('300 m') && label.includes('3 turns'), label);
  assert.equal(label.includes('charges left'), false);
  assert.equal(label.includes('cooling down'), false);
  // The law module is pure: no Supabase client, no fetch.
  const law = read('lib/ghost-rider/chain.js');
  assert.equal(law.includes('getServiceClient'), false, 'no Supabase client in the law');
  assert.equal(law.includes("from '@/lib/supabase'"), false, 'no Supabase import in the law');
  assert.equal(law.includes('fetch('), false, 'no fetch in the law');
});

test('plan: extend / wrap 3 turns / compress / burn-tip / retract', () => {
  assert.equal(CHAIN_WRAP_TURNS, 3);
  const near = chainThrowPlan(10);
  const far = chainThrowPlan(300);
  for (const plan of [near, far]) {
    assert.deepEqual(plan.phases.map((ph) => ph.key),
      ['extend', 'wrap', 'compress', 'burn-tip', 'retract']);
    assert.equal(plan.wrapTurns, 3);
    assert.equal(plan.phases[1].turns, 3, 'wraps exactly 3 turns');
    assert.equal(plan.tipBurns, true);
    assert.equal(plan.phases[3].sparks, true);
    assert.equal(plan.phases[3].ash, true);
    assert.equal(plan.retracts, true);
    assert.equal(plan.endless, true);
    assert.equal(plan.holdAfter, 'compress', 'holds after compressing, until the pull');
  }
  // Link count scales with distance, capped; durations scale too.
  assert.equal(near.linkCount, Math.ceil(10 / chainLinkPitchM(10)));
  assert.ok(far.linkCount <= CHAIN_MAX_LINKS, 'instanced cap at 300 m');
  assert.ok(far.extendMs > near.extendMs && far.retractMs > near.retractMs);
  // Out-of-range / junk distances clamp to the 300 m reach.
  assert.equal(chainThrowPlan(9999).distanceM, 300);
  assert.equal(chainThrowPlan(-5).distanceM, 0);
  assert.equal(chainThrowPlan(NaN).distanceM, 0);
});

test("medusa: the head is permanent, never consumed", () => {
  assert.equal(HEAD_PERMANENT, true);
  assert.equal(medusaHeadItem().meta.permanent, true);
  assert.ok(medusaHeadStatus(true).label.includes('permanent'));
  assert.equal(medusaHeadStatus(true).ready, true);
  assert.equal(medusaHeadStatus(false).ready, false);
});

// --- the fire + pull split -------------------------------------------------

test('hook: FIRE wraps and holds — no burn, no aftermath, until the pull', () => {
  const hook = read('components/chain/useChainThrow.js');
  // The fire raises a wrap payload and keeps it — no auto-clear.
  assert.ok(hook.includes("phase: 'wrap'"), 'the fire payload is phase wrap');
  assert.ok(hook.includes('setWrapped(wrap)'), 'the wrapped state is kept');
  // The fire spends NOTHING: no useChain, no pack rewrite.
  assert.equal(hook.includes('useChain('), false, 'no charge spend');
  assert.equal(hook.includes('updateBackpack'), false, 'no pack rewrite on a throw');
  // The payload carries the distance + the throw plan.
  assert.ok(hook.includes('distanceM,'), 'payload carries distanceM');
  assert.ok(hook.includes('plan,'), 'payload carries the plan');
  assert.ok(hook.includes('chainThrowPlan(distanceM)'), 'plan from the pure law');
  assert.equal(hook.includes("reason: 'cooldown'"), false, 'no cooldown reason');
  // The fire never burns: onHits is not called anywhere in throwChain.
  const fireAt = hook.indexOf('const throwChain');
  const pullAt = hook.indexOf('const pullChain');
  assert.ok(fireAt > -1 && pullAt > fireAt, 'throwChain precedes pullChain');
  assert.equal(hook.slice(fireAt, pullAt).includes('onHits('), false, 'the fire calls no aftermath');
  assert.equal(hook.slice(fireAt, pullAt).includes('CHAIN_FX_MS'), false, 'the wrap does not auto-clear');
});

test('hook: PULL burns — send to the Lake of Fire and ash in the same tick', () => {
  const hook = read('components/chain/useChainThrow.js');
  const pullAt = hook.indexOf('const pullChain');
  const pull = hook.slice(pullAt);
  assert.ok(pull.includes("phase: 'burn'"), 'the pull raises the burn phase');
  // The burn phase starts and the aftermath runs in the same tick:
  // setChainFx(burn) precedes onHits, with no await or timer between
  // the two that could split them.
  const setAt = pull.indexOf('setChainFx(burn)');
  const hitsAt = pull.indexOf('await onHits(');
  assert.ok(setAt > -1 && hitsAt > setAt, 'burn first, aftermath in the same tick');
  assert.equal(pull.slice(setAt, hitsAt).includes('setTimeout'), false, 'no timer splits them');
  // The pull spends nothing either — the chain is endless.
  assert.equal(pull.includes('useChain('), false, 'the pull spends nothing');
  // A pull with nothing wrapped is refused plainly.
  assert.ok(pull.includes("reason: 'nothing-wrapped'"), 'nothing wrapped is refused');
  // The effect clears only after the burn.
  assert.ok(pull.includes('plan.burnTipMs + plan.retractMs + 400'), 'clears after burn-tip + retract');
  assert.ok(pull.includes('setTimeout(() => setChainFx(null), fxMs)'), 'the effect clears after retracting');
  // The hook returns the wrapped state so the pages can swap orbs.
  assert.ok(hook.includes('return { chainFx, wrapped, throwChain, pullChain }'), 'wrapped is exposed');
});

test('effect: wrap shows coil only — flame and ash are burn-only', () => {
  const fx = read('components/chain/ChainFx.jsx');
  assert.ok(fx.includes("chainFx.phase !== 'wrap'"), 'the wrap phase is read');
  // Flame burst + ash sit inside the burning guard.
  const guardAt = fx.indexOf('{burning && (');
  assert.ok(guardAt > -1, 'flame + ash are behind the burning guard');
  assert.ok(fx.indexOf('burstCones', guardAt) > guardAt, 'the burst cones are burn-only');
  assert.ok(fx.indexOf('Ash: dark motes', guardAt) > guardAt, 'the ash is burn-only');
  // The coil renders outside the guard — it is the whole wrap.
  const coilAt = fx.indexOf('Coil: the helix');
  assert.ok(coilAt > -1 && coilAt < guardAt, 'the coil renders in the wrap phase');
  // Dec 22 animation: progressive extend, 3-turn coil, compress,
  // sparks, coil burns away, retract target-end first.
  assert.ok(fx.includes('chainThrowPlan'), 'effect animates the pure plan');
  assert.ok(fx.includes('CHAIN_WRAP_TURNS'), 'coil turns from the law');
  assert.ok(fx.includes('extendVisible'), 'links appear progressively');
  assert.ok(fx.includes('COIL_RADIUS_TIGHT'), 'coil compresses tight');
  assert.ok(fx.includes('Sparks: small bright motes'), 'burn-tip sparks');
  assert.ok(fx.includes('coilAlive'), 'coil burns away');
  assert.ok(fx.includes('extendAlive'), 'chain retracts, target end first');
  assert.ok(fx.includes('visible={false}'), 'links start hidden — no full-line flash');
});

// --- the FIRE / PULL orbs --------------------------------------------------

test('orbs: FIRE then PULL in all three mounted worlds', () => {
  for (const rel of ['app/ghost-rider/page.jsx', 'app/hell/page.jsx']) {
    const src = read(rel);
    assert.ok(src.includes('onFireChain'), `${rel} has the fire handler`);
    assert.ok(src.includes('onPullChain'), `${rel} has the pull handler`);
    assert.ok(src.includes('<OrbLabel>FIRE</OrbLabel>'), `${rel} shows a FIRE orb`);
    assert.ok(src.includes('<OrbLabel>PULL</OrbLabel>'), `${rel} shows a PULL orb`);
    // The PULL orb appears only while something is wrapped; the
    // FIRE orb only while nothing is.
    assert.ok(src.includes('!wrapped'), `${rel} gates FIRE on nothing wrapped`);
    assert.ok(src.includes('wrapped &&'), `${rel} gates PULL on wrapped`);
  }
  const hades = read('app/nether-realm/page.jsx');
  assert.ok(hades.includes("'fire-chain'"), 'Hades has the FIRE dock button');
  assert.ok(hades.includes("'pull-chain'"), 'Hades has the PULL dock button');
  assert.ok(hades.includes("lines: ['FIRE'"), 'FIRE carries its readout');
  assert.ok(hades.includes("lines: ['PULL', 'wrapped']"), 'PULL says wrapped');
});

test('status: permanent/endless wording from the law', () => {
  // The shared status label is the permanent/endless line; worlds
  // that print chainStatus show it verbatim.
  const st = chainStatus(createChainItem(), NOW);
  assert.equal(st.ready, true);
  assert.ok(st.label.includes('permanent · endless'));
  assert.equal(chainStatus(null, NOW).ready, false);
});

// --- the title move ----------------------------------------------------------

test('title: GHOST RIDER sits at the very top, above the Rider', () => {
  const src = read('app/ghost-rider/page.jsx');
  // The HUD container moved from pt-16 to pt-2 (Dec 5 ~19:44: the
  // old position put the title across the middle over the Rider).
  assert.ok(src.includes('px-16 pt-2'), 'the title block sits at the very top');
  assert.equal(src.includes('px-4 pt-16'), false, 'the old middle position is gone');
  assert.ok(src.includes('tracking-[0.2em]'), 'the title still fits one line beside the Leave orb');
});

// --- the /hell portal to the Rider -------------------------------------------

test('portal: /hell has an arch that walks to the Rider', () => {
  const rider = PORTALS.find((p) => p.key === 'ghost-rider');
  assert.ok(rider, 'the Rider arch exists');
  assert.equal(rider.route, '/ghost-rider');
  assert.equal(rider.label, 'The Rider');
  // Seven since Dec 22, 2026: the Skyscraper Hub arch north of
  // The Pit joined the six plaza arches (the Rider's included).
  assert.equal(PORTALS.length, 6); // five plaza (Styx deleted Dec 26) + Skyscraper Hub
  // Walking into it is the same vortex travel as every other arch:
  // the portal registry, not a special case.
  assert.equal(nearestPortal(rider.x, rider.z).key, 'ghost-rider', 'standing in the arch finds it');
  const hell = read('app/hell/page.jsx');
  assert.ok(hell.includes('onPortal'), 'Hell walks portals through onPortal');
  assert.ok(hell.includes('travel(portal.route, portal.label)'), 'the arch travels its own route');
});
