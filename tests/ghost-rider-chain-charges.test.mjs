// tests/ghost-rider-chain-charges.test.mjs — GHOST RIDER CHAIN:
// CHARGES + FIRE + PULL (Merlin, Dec 5 ~19:43) + title move and
// the /hell portal to the Rider (Merlin, Dec 5 ~19:44).
//
// Pins:
//   · 10 charges an hour, device-local (the pack item meta — no
//     server charges table, no Supabase in the law module).
//   · FIRE wraps and HOLDS (phase 'wrap': coil only, no flame, no
//     ash, no burn); PULL burns — the send to the Lake of Fire and
//     the turn to ash land in the SAME tick.
//   · The pull is free: the fire already spent the charge; the
//     11th fire in the hour is refused in plain words.
//   · A FIRE orb (plain circle orb) in all three mounted worlds,
//     swapping to PULL while a target is wrapped; charges visible
//     by the button.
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
  createChainItem,
  chainStateOf,
  chainUsable,
  useChain,
  refreshChain,
} from '../lib/ghost-rider/chain.js';
import { PORTALS, nearestPortal } from '../lib/hell/world.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(REPO, rel), 'utf8');
const NOW = 1800000000000;

// --- the charges law -------------------------------------------------------

test('charges: 10 an hour, device-local in the pack item meta', () => {
  assert.equal(CHAIN_MAX_USES, 10);
  assert.equal(CHAIN_COOLDOWN_MS, 60 * 60 * 1000);
  const item = createChainItem();
  assert.deepEqual(chainStateOf(item), { charges: 10, cooldownUntilMs: 0 });
  // The law module is pure: no Supabase client, no fetch, no server
  // call — the per-hour budget lives on the device, like Mars 2
  // mining. (The word 'supabase' appears only in a comment naming
  // the staged SQL file — the module never talks to it.)
  const law = read('lib/ghost-rider/chain.js');
  assert.equal(law.includes('getServiceClient'), false, 'no Supabase client in the law');
  assert.equal(law.includes("from '@/lib/supabase'"), false, 'no Supabase import in the law');
  assert.equal(law.includes('fetch('), false, 'no fetch in the law');
  assert.ok(law.includes('device-local'), 'the law says device-local');
});

test('charges: ten fires, then the hour — the 11th is refused', () => {
  let item = createChainItem();
  for (let i = 0; i < 10; i += 1) {
    assert.equal(chainUsable(item, NOW + i * 1000).ok, true, `fire ${i + 1} allowed`);
    item = useChain(item, NOW + i * 1000);
  }
  assert.deepEqual(chainStateOf(item), { charges: 0, cooldownUntilMs: NOW + 9000 + CHAIN_COOLDOWN_MS });
  assert.equal(chainUsable(item, NOW + 10000).reason, 'cooldown', 'the 11th fire is refused');
  assert.equal(useChain(item, NOW + 10000).meta.chain.charges, 0, 'no 11th charge to spend');
  // After the hour the 10 return.
  const after = NOW + 9000 + CHAIN_COOLDOWN_MS;
  assert.deepEqual(chainStateOf(refreshChain(item, after)), { charges: 10, cooldownUntilMs: 0 });
  // An old 3-use item reads into the 10-charge budget, not against it.
  const old = { ...createChainItem(), meta: { chain: { charges: 2, cooldownUntilMs: 0 } } };
  assert.equal(chainStateOf(old).charges, 2, 'old charges carry over');
});

test('charges: the refusal is plain words in every world', () => {
  for (const rel of ['app/ghost-rider/page.jsx', 'app/hell/page.jsx', 'app/nether-realm/page.jsx']) {
    const src = read(rel);
    assert.ok(src.includes('The chain has no charges left — 10 charges return in'),
      `${rel} refuses the 11th fire in plain words`);
  }
});

// --- the fire + pull split -------------------------------------------------

test('hook: FIRE wraps and holds — no burn, no aftermath, until the pull', () => {
  const hook = read('components/chain/useChainThrow.js');
  // The fire raises a wrap payload and keeps it — no auto-clear.
  assert.ok(hook.includes("phase: 'wrap'"), 'the fire payload is phase wrap');
  assert.ok(hook.includes('setWrapped(wrap)'), 'the wrapped state is kept');
  // The fire spends exactly one charge.
  assert.ok(hook.includes('useChain(item, now)'), 'the fire spends the charge');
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
  // The pull spends no charge — the fire already did.
  assert.equal(pull.includes('useChain('), false, 'the pull is free');
  // A pull with nothing wrapped is refused plainly.
  assert.ok(pull.includes("reason: 'nothing-wrapped'"), 'nothing wrapped is refused');
  // The effect clears only after the burn.
  assert.ok(pull.includes('setTimeout(() => setChainFx(null), CHAIN_FX_MS)'), 'the burn clears after ~3.4 s');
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

test('charges are visible by the button in all three worlds', () => {
  // The Rider's world + Hell print the chain status line under the
  // title; Hades prints it on the FIRE button itself.
  assert.ok(read('app/ghost-rider/page.jsx').includes('{chainLabel && ('), 'Rider world shows the charges line');
  assert.ok(read('app/hell/page.jsx').includes('{chainLabel && ('), 'Hell shows the charges line');
  assert.ok(read('app/nether-realm/page.jsx').includes('`${chainStatus(chainItem, nowTick).charges} charges`'),
    'Hades shows the charges on the FIRE button');
  for (const rel of ['app/ghost-rider/page.jsx', 'app/hell/page.jsx']) {
    assert.ok(read(rel).includes('charges left'), `${rel} FIRE orb names the charges left`);
  }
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

test('portal: /hell has a sixth arch that walks to the Rider', () => {
  const rider = PORTALS.find((p) => p.key === 'ghost-rider');
  assert.ok(rider, 'the Rider arch exists');
  assert.equal(rider.route, '/ghost-rider');
  assert.equal(rider.label, 'The Rider');
  assert.equal(PORTALS.length, 6);
  // Walking into it is the same vortex travel as every other arch:
  // the portal registry, not a special case.
  assert.equal(nearestPortal(rider.x, rider.z).key, 'ghost-rider', 'standing in the arch finds it');
  const hell = read('app/hell/page.jsx');
  assert.ok(hell.includes('onPortal'), 'Hell walks portals through onPortal');
  assert.ok(hell.includes('travel(portal.route, portal.label)'), 'the arch travels its own route');
});
