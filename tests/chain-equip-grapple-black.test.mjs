// Merlin Dec 27 2026 (63 s recording): in Skyscraper PACK the
// Flaming Chain row only expanded its description — no equip
// control — so the chain could never be held; he equipped the
// Rusty Grappling Hook instead and the grapple rope was cyan.
// Law now: grapple rope/line BLACK everywhere it renders, and
// the chain equips as SECONDARY weapon (Merlin Dec 27 20:31; CHAIN orb throws it).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GRAPPLE_ROPE_COLOR } from '../lib/earth2/grapple.js';
import {
  addFlamingChainItem, createItem, emptyBackpackRecord,
  activeSecondaryEntry, equippedWeaponEntry, equippableEntries, isFlamingChainEntry,
  sanitizeBackpackRecord, setActiveSecondary, setActiveWeapon, weaponHand, weaponReticle,
} from '../lib/backpack/backpack.js';
import { backpackWeaponProfile } from '../lib/alien-predator/hunt.js';
import { handlingProfile } from '../lib/combat/martial-arts.js';
import { weaponClassFor } from '../lib/combat/weapon-forms.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('grapple rope is black everywhere', () => {
  it('the one rope colour law is black', () => {
    assert.equal(GRAPPLE_ROPE_COLOR, 0x000000);
  });
  it('Earth 2 main + alt ropes read the law (no cyan alt)', () => {
    const scene = read('components/earth2/Earth2World.jsx');
    assert.ok(!/altRope.*0x6ee7ff/.test(scene), 'cyan alt rope retired (alt hook head marker may stay cyan)');
    assert.equal((scene.match(/MeshBasicMaterial\(\{ color: GRAPPLE_ROPE_COLOR \}\)/g) || []).length, 2);
  });
  it('grapple-host realms (Skyscraper/Hamunaptra/Babel/NYC/Paris/Provinces/Excalibur) read the law', () => {
    assert.ok(read('lib/world/grapple-host.js').includes('MeshBasicMaterial({ color: GRAPPLE_ROPE_COLOR })'));
  });
  it('Argo ship grapple line is black', () => {
    const argo = read('app/argo/page.jsx');
    assert.ok(argo.includes('grappleLine = new THREE.Line(grappleGeo, new THREE.LineBasicMaterial({ color: 0x000000 }))'));
    assert.ok(!argo.includes('LineBasicMaterial({ color: 0xfbbf24 })'));
  });
});

function packWithChainAndHook() {
  let rec = emptyBackpackRecord();
  rec = addFlamingChainItem(rec, { id: 'flaming-chain', kind: 'flaming-chain', name: 'Flaming Chain', meta: {} });
  const hook = createItem({ id: 'rusty-grappling-hook', kind: 'weapon', name: 'Rusty Grappling Hook', meta: { weaponClass: 'spear', damage: 12 } });
  rec = { ...rec, items: [...rec.items, hook] };
  const chain = rec.items.find((e) => e.kind === 'flaming-chain');
  return { rec, chain, hook };
}

describe('Flaming Chain equips as the secondary weapon', () => {
  it('chain entry carries weaponClass chain + reticle, kind unchanged', () => {
    const { chain } = packWithChainAndHook();
    assert.equal(chain.meta.weaponClass, 'chain');
    assert.ok(weaponReticle(chain));
    assert.ok(isFlamingChainEntry(chain));
    assert.equal(weaponHand(chain), 'secondary');
    assert.equal(weaponClassFor(chain), 'chain');
  });
  it('tapping equip takes the secondary slot; primary stays held', () => {
    const { rec, chain, hook } = packWithChainAndHook();
    let r = setActiveWeapon(rec, hook.uid, 'skyscraper');
    r = setActiveSecondary(r, chain.uid, 'skyscraper');
    assert.equal(equippedWeaponEntry(r).uid, hook.uid, 'primary untouched');
    assert.equal(activeSecondaryEntry(r).uid, chain.uid);
    assert.equal(r.activeSecondaryUid, chain.uid);
  });
  it('unequip works and equip persists through sanitize (reload)', () => {
    const { rec, chain } = packWithChainAndHook();
    let r = setActiveSecondary(rec, chain.uid, 'skyscraper');
    const reloaded = sanitizeBackpackRecord(JSON.parse(JSON.stringify(r)));
    assert.equal(activeSecondaryEntry(reloaded).uid, chain.uid, 'secondary chain survives reload');
    r = setActiveSecondary(reloaded, null, 'skyscraper');
    assert.equal(activeSecondaryEntry(r), null);
    assert.equal(r.activeSecondaryUid, null);
  });
  it('SWAP cycle is primary weapons only (chain is secondary)', () => {
    const { rec, chain, hook } = packWithChainAndHook();
    const uids = equippableEntries(rec).map((e) => e.uid);
    assert.ok(!uids.includes(chain.uid) && uids.includes(hook.uid));
  });
  it('combat profile: chain, 300 m, no ammo, no generic damage', () => {
    const { chain } = packWithChainAndHook();
    const p = backpackWeaponProfile(chain, { damage: 20, range: 45, cone: 0.21 });
    assert.equal(p.equipped, true);
    assert.equal(p.chain, true);
    assert.equal(p.weaponClass, 'chain');
    assert.equal(p.range, 300);
    assert.equal(p.spendsAmmo, false);
    assert.equal(p.damage, 0);
    assert.equal(handlingProfile(chain, null).chain, true);
  });
  it('PACK rows equip (HUD + profile), not select-only', () => {
    const hud = read('components/backpack/BackpackHud.jsx');
    assert.ok(hud.includes('setActiveSecondary(rec, chainEquipped ? null : it.uid, realm)'));
    assert.ok(hud.includes('Equip secondary ${it.name}'));
    const prof = read('components/profile/BackpackSection.jsx');
    assert.ok(prof.includes('setActiveSecondary(rec, isSecondaryEquipped ? null : e.uid)'));
  });
  it('Skyscraper secondary throws/pulls via shared hook + ChainFx; CHAIN orb only when active', () => {
    const page = read('app/skyscraper/page.jsx');
    assert.ok(page.includes('useChainThrow({'));
    assert.ok(page.includes("entry.kind === 'flaming-chain'"));
    assert.ok(page.includes('ct.pullChain()') && page.includes('ct.throwChain()'));
    assert.ok(page.includes('chainFx={chainThrow.chainFx}'));
    assert.ok(read('app/skyscraper/components/NexusEngine.jsx').includes('<ChainFx chainFx={chainFx}'));
    const orb = read('components/combat/AttackOrbCombat.jsx');
    assert.ok(orb.includes('{secondary && (') && orb.includes('secondary.label'));
    assert.ok(read('components/combat/useCombatMode.js').includes('equippableEntries'));
  });
});
