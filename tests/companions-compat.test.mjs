// tests/companions-compat.test.mjs
// ALL companions, any user, whole process (Merlin Dec 21 2026):
// one species/size/formation law every realm, JOIN/DISMISS never
// dead in any backpack realm, spawn in slot, keep-out, labels.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canonicalCompanionSpecies, companionRenderLengthM,
  companionFormationTarget, companionKeepOutM, companionJoinItems,
  makeDinoItem, dinoStateOf, dinoIdOf,
} from '../lib/earth2/breeding.js';
import { companionLengthAt } from '../lib/dino-companion.js';

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(join(here, '..', rel), 'utf8');

describe('one species law', () => {
  it('aliases resolve to registry slugs', () => {
    assert.equal(canonicalCompanionSpecies('t-rex'), 'tyrannosaurus-rex');
    assert.equal(canonicalCompanionSpecies('Tyrannosaurus'), 'tyrannosaurus-rex');
    assert.equal(canonicalCompanionSpecies('raptor'), 'velociraptor');
    assert.equal(canonicalCompanionSpecies('velociraptor'), 'velociraptor');
  });
  it('size law: raptor 75% adult 1.5m, T-Rex 1.0m, any name', () => {
    assert.equal(companionRenderLengthM(1, 2, 'velociraptor'), 1.5);
    assert.equal(companionRenderLengthM(1, 2, 'raptor'), 1.5);
    assert.equal(companionRenderLengthM(1, 12.3, 'tyrannosaurus-rex'), 1.0);
    assert.equal(companionRenderLengthM(1, 12.3, 't-rex'), 1.0);
    assert.equal(companionLengthAt(1, 2, 'raptor'), 1.5);
    assert.equal(companionLengthAt(1, 12.3, 't-rex'), 1.0);
    assert.equal(companionLengthAt(1, 22, 'brachiosaurus'), 2.5);
  });
});

describe('formation + keep-out', () => {
  it('slots are side/back, opposite, never stacked, 6-10m out', () => {
    const a = companionFormationTarget(0, 1.5, 0, 0, 0);
    const b = companionFormationTarget(1, 1.0, 0, 0, 0);
    assert.ok(a.x > 0 && b.x < 0, 'opposite sides');
    assert.ok(a.z > 0 && b.z > 0, 'behind walker (yaw 0 faces -z)');
    assert.ok(Math.hypot(a.x, a.z) >= 6 && Math.hypot(b.x, b.z) >= 6);
    assert.notDeepEqual(a, b);
  });
  it('keep-out at least 3.5m', () => {
    assert.equal(companionKeepOutM(1.0), 3.5);
    assert.ok(companionKeepOutM(7) > 3.5);
  });
});

describe('JOIN/DISMISS record law', () => {
  it('join sets out+travel, dismiss recalls pack, ownership id stable', () => {
    const item = makeDinoItem('velociraptor', 1234);
    const id = dinoIdOf(item);
    const joined = companionJoinItems([item], id, true);
    assert.equal(dinoStateOf(joined[0]), 'out');
    assert.equal(joined[0].meta.travel, true);
    const dismissed = companionJoinItems(joined, id, false);
    assert.equal(dinoStateOf(dismissed[0]), 'pack');
    assert.equal(dismissed[0].meta.travel, false);
    assert.equal(dinoIdOf(dismissed[0]), id);
  });
});

describe('host wiring (source pins)', () => {
  it('backpack JOIN/DISMISS never dead without a host handler', () => {
    const hud = read('components/backpack/BackpackHud.jsx');
    assert.ok(hud.includes("const canSummon = isDino && dinoState !== 'out';"));
    assert.ok(hud.includes('companionJoinItems(rec.items, dinoIdOf(it), true)'));
    assert.ok(hud.includes('companionJoinItems(rec.items, dinoIdOf(it), false)'));
  });
  it('shared companion spawns in slot, heels to slot, keep-out', () => {
    const mod = read('lib/dino-companion.js');
    assert.ok(mod.includes('companionFormationTarget('));
    assert.ok(mod.includes('companionKeepOutM(len)'));
    assert.ok(!mod.includes('const sx = wx + 2;'));
    assert.ok(mod.includes('slotIndex: companions.length') === false); // pages pass it
    assert.ok(read('app/middle-earth/page.jsx').includes('slotIndex: companions.length'));
    assert.ok(read('app/hollow-earth/page.jsx').includes('slotIndex: companions.length'));
  });
  it('tower snaps into slot, keep-out, staggered labels', () => {
    const eng = read('app/skyscraper/components/NexusEngine.jsx');
    assert.ok(eng.includes('mesh.userData.placed'));
    assert.ok(eng.includes('companionKeepOutM(len)'));
    assert.ok(eng.includes('2.1 + (ci % 2) * 0.55'));
  });
});
