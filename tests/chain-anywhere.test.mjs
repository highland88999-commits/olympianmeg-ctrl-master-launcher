// Chain usable anywhere (Dec 4, 2026): the flaming chain is a
// universal backpack item — once earned by defeating the Rider, it
// can be selected for use from the backpack and thrown anywhere in
// Olympus.
//
// Pins:
//   · ONE ChainFx: the shared component is the only effect — both
//     the Rider's world and Hades render it, neither keeps a local
//     copy, and Hades' plain orange links/flame spheres are gone.
//   · ONE throw hook: both worlds + Hell throw through
//     useChainThrow; the hook never grants (the earn gate holds —
//     the only grant is the victory effect, the rest are mirrors
//     off server-owned state).
//   · Hell mounts it: the shades are the targets, burned shades
//     hide for 45 s and rejoin the lake roamers.
//   · The pack says so: the chain's detail line reads that it
//     throws anywhere in Olympus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createChainItem, useChain, chainUsable } from '../lib/ghost-rider/chain.js';
import { trophyDetailFor, healTrophies } from '../lib/backpack/trophies.js';
import { addFlamingChainItem, countItem } from '../lib/backpack/backpack.js';
import { makeWorld } from '../lib/hell/world.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(REPO, rel), 'utf8');

test('one ChainFx: both worlds render the shared effect, no local copy', () => {
  const shared = read('components/chain/ChainFx.jsx');
  assert.ok(shared.includes('export function ChainFx'), 'shared ChainFx exported');
  assert.ok(shared.includes('makeHotMetalMaterial'), 'links wear the hot metal');
  assert.ok(shared.includes('makeChainFlameMaterial'), 'bursts wear the flame texture');
  assert.ok(shared.includes('chainFlameShell'), 'flame shell flows outward');
  assert.ok(shared.includes('(reduced ? 8 : 16)'), 'ash respects reduced motion');
  for (const rel of ['app/ghost-rider/world3d.js', 'app/nether-realm/world3d.js']) {
    const src = read(rel);
    assert.ok(src.includes("import { ChainFx } from '@/components/chain/ChainFx'"), `${rel} imports the shared effect`);
    assert.ok(!src.includes('function ChainFx('), `${rel} keeps no local ChainFx`);
    assert.ok(src.includes('<ChainFx chainFx={chainFx} reduced={reduced} getOrigin={() => freeHandChainOrigin(playerRef.current)} />'), `${rel} renders it from the free hand`);
  }
  // Hades' plain orange links and flame spheres are gone.
  const hades = read('app/nether-realm/world3d.js');
  assert.equal(hades.includes('#ff6a1a'), false, 'plain orange links gone from Hades');
});

test('one throw hook: both worlds + Hell throw through it', () => {
  const hook = read('components/chain/useChainThrow.js');
  assert.ok(hook.includes('export function useChainThrow'), 'hook exported');
  assert.ok(hook.includes("kind === 'flaming-chain'"), 'hook reads the pack item');
  assert.ok(hook.includes('findChainTargets'), 'hook finds targets in range and cone');
  assert.ok(hook.includes("reason: 'no-chain'"), 'hook refuses without the item');
  assert.ok(hook.includes('CHAIN_FX_MS'), 'hook clears the payload');
  // The hook NEVER grants — no grant call anywhere in it.
  assert.equal(hook.includes('addFlamingChainItem'), false, 'hook never grants');
  assert.equal(hook.includes('createChainItem'), false, 'hook never mints an item');
  for (const rel of ['app/ghost-rider/page.jsx', 'app/nether-realm/page.jsx', 'app/hell/page.jsx']) {
    const src = read(rel);
    assert.ok(src.includes('useChainThrow({'), `${rel} throws through the shared hook`);
    assert.ok(src.includes('onChainHits'), `${rel} keeps its own aftermath`);
  }
  assert.ok(read('app/hell/page.jsx').includes('<ChainFx chainFx={chainFx} reduced={reduced} getOrigin={() => freeHandChainOrigin(playerRef.current)} />'), 'Hell mounts the effect in its Canvas');
});

test('earn gate: the only grant is the victory; the rest are mirrors', () => {
  // The battle only ends 'won' when the Rider's HP hits zero.
  const battle = read('lib/ghost-rider/battle.js');
  assert.ok(battle.includes('if (b.riderHp <= 0) {'), 'win needs the Rider at zero HP');
  assert.ok(battle.includes("b.phase = 'won';"), 'win phase set there and only there');
  assert.equal((battle.match(/phase = 'won'/g) || []).length, 1, 'one win assignment in the law');
  // Grant call sites: the victory effect + two server-mirrors + the
  // trophy healer — and none of them is in Hell or in the hook.
  const grantSites = [];
  for (const rel of ['app/ghost-rider/page.jsx', 'app/nether-realm/page.jsx', 'lib/backpack/trophies.js', 'app/hell/page.jsx', 'components/chain/useChainThrow.js']) {
    const n = (read(rel).match(/addFlamingChainItem\(/g) || []).length;
    if (n > 0) grantSites.push([rel, n]);
  }
  assert.deepEqual(grantSites, [
    ['app/ghost-rider/page.jsx', 2],
    ['app/nether-realm/page.jsx', 1],
    ['lib/backpack/trophies.js', 1],
  ]);
  // The mirrors only restore what the server already says is owned.
  assert.ok(read('app/ghost-rider/page.jsx').includes('if (data.owned)'), 'victory page mirrors server-owned state');
  assert.ok(read('lib/backpack/trophies.js').includes('if (status.chainOwned'), 'healer mirrors server-owned state');
  // The hook spends nothing; it never mints either.
  // Permanent + endless (Merlin, Dec 22): held is ready, always.
  const item = createChainItem();
  assert.equal(chainUsable(item).ok, true, 'fresh chain usable');
  let cur = item;
  for (let i = 0; i < 25; i += 1) cur = useChain(cur);
  assert.equal(cur, item, '25 fires spend nothing');
  assert.equal(chainUsable(cur).ok, true, 'still ready');
  assert.equal(chainUsable(cur).reason, 'ready', 'never a cooldown');
});

test('Hell mounts the chain: shades are the targets, burns rejoin the lake', () => {
  // Deterministic: the page reads the same shades the scene renders.
  const a = makeWorld(1338).shades;
  const b = makeWorld(1338).shades;
  assert.equal(a.length, 18, '18 shades across the three discs');
  assert.deepEqual(a, b, 'same seed, same shades');
  for (const s of a) {
    assert.equal(typeof s.x, 'number');
    assert.equal(typeof s.z, 'number');
    assert.match(s.id, /^[ate]\d+$/);
  }
  const hell = read('app/hell/page.jsx');
  assert.ok(hell.includes('makeWorld(1338).shades'), 'page reads the scene shades');
  assert.ok(hell.includes("getDamned: () => hellShades.filter"), 'shades are the throw targets');
  assert.ok(hell.includes('burnedIds'), 'burned shades tracked');
  const scene = read('app/hell/world3d.js');
  assert.ok(scene.includes('burnedIds'), 'scene takes burnedIds');
  assert.ok(scene.includes('...(burnedIds || [])'), 'burned shades hide with the delivered');
});

test('the pack says the chain throws anywhere in Olympus', () => {
  const entry = createChainItem();
  const line = trophyDetailFor(entry, { chain: { serverLive: true } }, 1000);
  assert.ok(line.includes('Permanent · endless'), 'permanent/endless on the detail line');
  assert.ok(line.includes('300 m') && line.includes('wraps 3 turns'), 'reach + wrap on the line');
  assert.equal(line.includes('charges'), false, 'no charges wording');
  assert.ok(line.includes('fire wraps, pull sends them to the Lake of Fire'), 'fire + pull line present');
  assert.ok(line.includes('throws anywhere in Olympus'), 'anywhere-use line present');
  // The healer still only restores server-owned chains.
  const rec = { items: [] };
  assert.equal(countItem(healTrophies(rec, { chainOwned: false }), 'flaming-chain'), 0, 'no server ownership, no item');
  assert.equal(countItem(healTrophies(rec, { chainOwned: true }), 'flaming-chain'), 1, 'server-owned restores the handle');
});
