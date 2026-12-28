// Merlin Dec 27 2026 20:31: "The chain should be used as a
// secondary weapon, same as medusas head, so, when either of
// those are active, a secondary fire function should appear?"
// Law: chain + head = secondary slot beside the primary; one
// active at a time; CHAIN/GAZE orb only while active.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  activeSecondaryEntry, addFlamingChainItem, addMedusaHeadItem,
  createItem, emptyBackpackRecord, equippedWeaponEntry,
  isSecondaryEntry, sanitizeBackpackRecord, secondaryEntries,
  setActiveSecondary, setActiveWeapon, weaponHand,
} from '../lib/backpack/backpack.js';
import { backpackWeaponProfile } from '../lib/alien-predator/hunt.js';
import { HUD_RIGHT, hudRects, rectsOverlap } from '../lib/world/hud-layout.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function pack() {
  let rec = emptyBackpackRecord();
  rec = addFlamingChainItem(rec, { id: 'flaming-chain', kind: 'flaming-chain', name: 'Flaming Chain', meta: {} });
  rec = addMedusaHeadItem(rec, { id: 'medusa-head', kind: 'medusa-head', name: "Medusa's Head", meta: {} });
  const sword = createItem({ id: 'preset-sword', kind: 'weapon', name: 'Short Sword', meta: { weaponClass: 'blade', damage: 12 } });
  rec = { ...rec, items: [...rec.items, sword] };
  return {
    rec, sword,
    chain: rec.items.find((e) => e.kind === 'flaming-chain'),
    head: rec.items.find((e) => e.kind === 'medusa-head'),
  };
}

describe('secondary weapons: chain + Medusa head', () => {
  it('both are secondary entries; sword is not', () => {
    const { rec, chain, head, sword } = pack();
    assert.ok(isSecondaryEntry(chain) && isSecondaryEntry(head) && !isSecondaryEntry(sword));
    assert.equal(secondaryEntries(rec).length, 2);
    assert.equal(weaponHand(head), 'secondary');
    assert.equal(head.meta.weaponClass, 'medusa');
  });
  it('one active at a time, primary stays held, switching replaces', () => {
    const { rec, chain, head, sword } = pack();
    let r = setActiveWeapon(rec, sword.uid, 'skyscraper');
    r = setActiveSecondary(r, chain.uid, 'skyscraper');
    assert.equal(equippedWeaponEntry(r).uid, sword.uid);
    assert.equal(activeSecondaryEntry(r).uid, chain.uid);
    r = setActiveSecondary(r, head.uid, 'skyscraper');
    assert.equal(activeSecondaryEntry(r).uid, head.uid, 'head replaces chain');
    assert.equal(equippedWeaponEntry(r).uid, sword.uid, 'primary still held');
    r = setActiveSecondary(r, null);
    assert.equal(activeSecondaryEntry(r), null);
    assert.equal(equippedWeaponEntry(r).uid, sword.uid);
  });
  it('old setActiveWeapon(chain/head) routes to secondary', () => {
    const { rec, chain, sword } = pack();
    let r = setActiveWeapon(rec, sword.uid);
    r = setActiveWeapon(r, chain.uid);
    assert.equal(activeSecondaryEntry(r).uid, chain.uid);
    assert.equal(equippedWeaponEntry(r).uid, sword.uid);
  });
  it('legacy primary-slot chain migrates to secondary on sanitize', () => {
    const { rec, chain } = pack();
    const legacy = { ...rec, activeWeaponUid: chain.uid, activeSecondaryUid: null };
    const healed = sanitizeBackpackRecord(JSON.parse(JSON.stringify(legacy)));
    assert.equal(activeSecondaryEntry(healed).uid, chain.uid);
    assert.equal(equippedWeaponEntry(healed), null);
  });
  it('profiles: chain 300m, gaze 300m petrify cone, both secondary/no ammo/no generic damage', () => {
    const { chain, head } = pack();
    const c = backpackWeaponProfile(chain, {});
    assert.deepEqual([c.chain, c.secondary, c.range, c.spendsAmmo, c.damage], [true, true, 300, false, 0]);
    const m = backpackWeaponProfile(head, {});
    assert.deepEqual([m.medusa, m.secondary, m.range, m.cone, m.spendsAmmo, m.damage], [true, true, 300, 0.42, false, 0]);
  });
  it('secondary orb slot overlaps nothing at phone sizes', () => {
    for (const [w, h] of [[390, 844], [320, 568], [844, 390], [768, 1024]]) {
      const r = hudRects(w, h);
      for (const k of ['fire', 'aim', 'jump', 'reload', 'swap', 'grapple', 'view', 'lock', 'joystick']) {
        assert.ok(!rectsOverlap(r.secondary, r[k]), `${w}x${h} secondary vs ${k}`);
      }
    }
    assert.equal(HUD_RIGHT.secondary.size, 56);
  });
  it('orb appears only when secondary active; fire broadcasts + host path', () => {
    const orb = read('components/combat/AttackOrbCombat.jsx');
    assert.ok(orb.includes('{secondary && ('));
    assert.ok(orb.includes("secondary.label === 'CHAIN'"));
    const hook = read('components/combat/useCombatMode.js');
    assert.ok(hook.includes('activeSecondaryEntry'));
    assert.ok(hook.includes("'olympus:chain-fire'") && hook.includes("'olympus:medusa-gaze'"));
    assert.ok(hook.includes('secondary: combat.secondary'));
    assert.ok(hook.includes('onSecondaryFire: combat.secondaryFire'));
  });
  it('pack rows equip secondary (HUD + profile), head included', () => {
    const hud = read('components/backpack/BackpackHud.jsx');
    assert.ok(hud.includes("const isSecondary = isChain || it.kind === 'medusa-head'"));
    assert.ok(hud.includes('GAZE orb appears in combat'));
    const prof = read('components/profile/BackpackSection.jsx');
    assert.ok(prof.includes("const isSecondary = isChain || e.kind === 'medusa-head'"));
    assert.ok(prof.includes('Secondary equipped'));
  });
});
