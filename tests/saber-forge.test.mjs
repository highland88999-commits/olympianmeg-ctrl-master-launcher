// tests/saber-forge.test.mjs — the lightsaber forge (Merlin,
// Dec 15, 2026): build your saber (hilt parts, crystal, blade
// colour/length), it lands in the backpack as a named card,
// equips, fights in Alien/Predator/Crossover with its own
// colour, and a timed swing turns incoming bolts aside.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  SABER_BLADE_COLOURS, SABER_BLADE_LENGTHS, SABER_BODIES, SABER_CRYSTALS,
  SABER_EMITTERS, SABER_FORGE_DAMAGE, SABER_GRIPS, SABER_POMMELS,
  canDeflectShot, defaultSaberName, forgeSaberIntoRecord, forgedSabers,
  isForgedSaber, saberBladeColour, saberBladeMetres, saberDesignOf,
  saberGuardActive, sanitizeSaberDesign, stampSaberSwing,
} from '../lib/saber-forge/saber-forge.js';
import {
  emptyBackpackRecord, equippedWeaponEntry, isLightsaberEntry,
  lightsaberEntry, sanitizeBackpackRecord, setActiveWeapon,
} from '../lib/backpack/backpack.js';
import { backpackWeaponProfile } from '../lib/alien-predator/hunt.js';
import { createAlienRun, alienFire } from '../lib/alien-predator/alien-logic.js';
import { createPredatorRun, predatorBlade } from '../lib/alien-predator/predator-logic.js';
import { createCrossoverRun, crossoverFire } from '../lib/alien-predator/crossover-logic.js';

const read = (p) => readFileSync(p, 'utf8');
const DESIGN = {
  emitter: 'crown-teeth', body: 'solar-brass', grip: 'crossweave',
  pommel: 'crystal-orb', crystal: 'ember', bladeColour: '#ff5a3c',
  bladeLength: 'long',
  wraps: {
    blade: { id: 'galaxy', src: '/textures/space/galaxy.jpg', title: 'Galaxy' },
    emitter: { id: 'rock-granite', src: '/textures/rock/granite.jpg', title: 'Granite' },
    body: null, grip: null, pommel: null, crystal: null,
  },
};

test('the parts shelf is complete: emitters, bodies, grips, pommels, crystals, colours, lengths', () => {
  assert.ok(SABER_EMITTERS.length >= 4);
  assert.ok(SABER_BODIES.length >= 4);
  assert.ok(SABER_GRIPS.length >= 4);
  assert.ok(SABER_POMMELS.length >= 4);
  assert.ok(SABER_CRYSTALS.length >= 6);
  assert.equal(SABER_BLADE_COLOURS.length, SABER_CRYSTALS.length);
  assert.deepEqual(SABER_BLADE_LENGTHS.map((l) => l.id), ['short', 'standard', 'long']);
  for (const list of [SABER_EMITTERS, SABER_BODIES, SABER_GRIPS, SABER_POMMELS, SABER_CRYSTALS]) {
    const ids = list.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, 'unique ids');
    for (const part of list) assert.ok(part.name && part.blurb, `${part.id} named + described`);
  }
  // No franchise names in the forge copy.
  const lib = read('lib/saber-forge/saber-forge.js');
  const page = read('app/saber-forge/page.jsx');
  for (const banned of ['Jedi', 'Sith', 'Kyber', 'padawan', 'Skywalker']) {
    assert.ok(!lib.includes(banned), `lib free of ${banned}`);
    assert.ok(!page.includes(banned), `page free of ${banned}`);
  }
});

test('design sanitize: junk falls back piece by piece, colour to the crystal', () => {
  const d = sanitizeSaberDesign({ emitter: 'nope', crystal: 'violet', bladeColour: 'red', bladeLength: 'huge' });
  assert.equal(d.emitter, 'halo-ring');
  assert.equal(d.crystal, 'violet');
  assert.equal(d.bladeColour, '#c084fc');
  assert.equal(d.bladeLength, 'standard');
  assert.deepEqual(sanitizeSaberDesign(null).crystal, 'dawn');
  assert.equal(saberBladeMetres(DESIGN), 1.26);
  assert.equal(defaultSaberName(DESIGN), 'Ember Lightsaber');
});

test('forging lands a named saber in the pack, equipped, design intact through sanitize', () => {
  const { ok, record, item, reforged } = forgeSaberIntoRecord(emptyBackpackRecord(), {
    design: DESIGN, name: 'Dawnbreaker',
  });
  assert.equal(ok, true);
  assert.equal(reforged, false);
  assert.equal(item.name, 'Dawnbreaker');
  assert.equal(item.kind, 'weapon');
  assert.equal(item.meta.weaponClass, 'saber');
  assert.equal(item.meta.damage, SABER_FORGE_DAMAGE);
  assert.equal(item.meta.reticle.style, 'dot');
  assert.deepEqual(saberDesignOf(item), DESIGN);
  assert.equal(saberBladeColour(item), '#ff5a3c');
  assert.ok(isForgedSaber(item));
  // The pack slot finds it even though the name hides "saber".
  assert.ok(isLightsaberEntry(item));
  assert.equal(lightsaberEntry(record).uid, item.uid);
  assert.equal(equippedWeaponEntry(record).uid, item.uid, 'walks out holding it');
  // Persistence shape: survives the record sanitize round-trip
  // (localStorage + /api/ui-state account copy both ride this).
  const revived = sanitizeBackpackRecord(JSON.parse(JSON.stringify(record)));
  assert.deepEqual(saberDesignOf(revived.items[0]), DESIGN);
  assert.equal(equippedWeaponEntry(revived).name, 'Dawnbreaker');
});

test('multiple sabers supported; re-forge in place keeps uid + equip state', () => {
  let { record, item: first } = forgeSaberIntoRecord(emptyBackpackRecord(), { design: DESIGN, name: 'First' });
  ({ record } = forgeSaberIntoRecord(record, {
    design: { ...DESIGN, crystal: 'verdant', bladeColour: '#4ade80' }, name: 'Second',
  }));
  assert.equal(forgedSabers(record).length, 2);
  assert.equal(lightsaberEntry(record).name, 'First', 'slot shows the first');
  // Equip the first, re-forge it violet: same uid, still equipped.
  record = setActiveWeapon(record, first.uid, 'alien');
  const out = forgeSaberIntoRecord(record, {
    design: { ...DESIGN, crystal: 'violet', bladeColour: '#c084fc', bladeLength: 'short' },
    name: 'First, Remade', uid: first.uid,
  });
  assert.equal(out.reforged, true);
  assert.equal(out.item.uid, first.uid);
  assert.equal(out.item.name, 'First, Remade');
  assert.equal(saberDesignOf(out.item).bladeColour, '#c084fc');
  assert.equal(equippedWeaponEntry(out.record).uid, first.uid);
  assert.equal(forgedSabers(out.record).length, 2, 're-forge adds nothing');
});

test('hunt profile: saber class, own damage, blade colour + length reach', () => {
  const { item } = forgeSaberIntoRecord(emptyBackpackRecord(), { design: DESIGN, name: 'Reach' });
  const profile = backpackWeaponProfile(item, { damage: 34, range: 34, cone: 0.5 });
  assert.equal(profile.weaponClass, 'saber');
  assert.equal(profile.hand, 'melee');
  assert.equal(profile.damage, SABER_FORGE_DAMAGE);
  assert.equal(profile.spendsAmmo, false);
  assert.equal(profile.bladeColour, '#ff5a3c');
  assert.ok(profile.range > 3.4, 'long blade reaches further');
  const short = forgeSaberIntoRecord(emptyBackpackRecord(), {
    design: { ...DESIGN, bladeLength: 'short' }, name: 'Short',
  }).item;
  assert.ok(backpackWeaponProfile(short, {}).range < 3.4, 'short blade reaches less');
  const standard = forgeSaberIntoRecord(emptyBackpackRecord(), {
    design: { ...DESIGN, bladeLength: 'standard' }, name: 'Std',
  }).item;
  assert.equal(backpackWeaponProfile(standard, {}).range, 3.4, 'standard keeps class range');
});

test('swing guard: only inside the window, only from the front', () => {
  const { item } = forgeSaberIntoRecord(emptyBackpackRecord(), { design: DESIGN, name: 'Guard' });
  const player = { x: 0, z: 0, yaw: 0, backpackWeapon: item }; // facing +z
  assert.equal(saberGuardActive(player, 10), false, 'no swing, no guard');
  stampSaberSwing(player, 10);
  assert.equal(saberGuardActive(player, 10.5), true);
  assert.equal(saberGuardActive(player, 11.5), false, 'window closes');
  assert.equal(canDeflectShot(player, { x: 0, z: 12 }, 10.5), true, 'bolt from the front');
  assert.equal(canDeflectShot(player, { x: 0, z: -12 }, 10.5), false, 'behind you it cannot help');
  assert.equal(canDeflectShot(player, { x: 12, z: 0 }, 10.5), false, 'side shot outside the cone');
  const unarmed = { x: 0, z: 0, yaw: 0, backpackWeapon: null };
  stampSaberSwing(unarmed, 10);
  assert.equal(canDeflectShot(unarmed, { x: 0, z: 12 }, 10.5), false, 'no saber, no deflection');
});

test('Alien + Crossover: saber swing strikes with its colour, stamps the guard', () => {
  const { item } = forgeSaberIntoRecord(emptyBackpackRecord(), { design: DESIGN, name: 'Hivebane' });
  for (const [create, fire, foeKey] of [
    [createAlienRun, alienFire, 'drones'],
    [createCrossoverRun, crossoverFire, 'drones'],
  ]) {
    const s = create({});
    s.phase = 'hunt';
    s.player.backpackWeapon = item;
    const foe = s[foeKey][0];
    foe.x = s.player.x + Math.sin(s.player.yaw) * 2;
    foe.z = s.player.z + Math.cos(s.player.yaw) * 2;
    foe.health = 500; foe.maxHealth = 500;
    const before = foe.health;
    fire(s);
    assert.equal(foe.health, before - SABER_FORGE_DAMAGE, 'saber damage lands');
    const fx = s.combatEffects[s.combatEffects.length - 1];
    assert.equal(fx.weaponClass, 'saber');
    assert.equal(fx.kind, 'slash');
    assert.equal(fx.colour, '#ff5a3c', 'slash wears the blade colour');
    assert.equal(fx.hit, true);
    assert.ok(s.player.saberGuardUntil >= s.time, 'swing raises the guard');
  }
});

test('Predator: BLADE with a saber equipped swings the saber, not wrist blades', () => {
  const { item } = forgeSaberIntoRecord(emptyBackpackRecord(), { design: DESIGN, name: 'Junglebane' });
  const s = createPredatorRun({});
  s.phase = 'hunt';
  s.player.backpackWeapon = item;
  const prey = s.prey[0];
  prey.x = s.player.x + 2; prey.z = s.player.z;
  prey.health = 500; prey.maxHealth = 500;
  predatorBlade(s);
  assert.equal(prey.health, 500 - SABER_FORGE_DAMAGE);
  const fx = s.combatEffects[s.combatEffects.length - 1];
  assert.equal(fx.weaponClass, 'saber');
  assert.equal(fx.colour, '#ff5a3c');
  assert.ok(s.player.saberGuardUntil >= s.time);
});

test('deflection wiring: caster bolts + prey shots check the guard in all three logics', () => {
  for (const f of ['alien-logic.js', 'crossover-logic.js', 'predator-logic.js']) {
    const src = read(`lib/alien-predator/${f}`);
    assert.match(src, /canDeflectShot/, `${f} checks deflection`);
    assert.match(src, /stampSaberSwing/, `${f} stamps saber swings`);
    assert.match(src, /turned aside|turns .* aside|deflect/i, `${f} tells the bearer`);
  }
});

test('appearance wiring: forge route, pack slot links, tinted thumb, in-hand viewmodel', () => {
  const page = read('app/saber-forge/page.jsx');
  assert.match(page, /SaberPreview/);
  assert.match(page, /IGNITE|DOUSE/);
  assert.match(page, /forgeSaberIntoRecord/);
  assert.match(page, /free for now/i, 'no invented price');
  const hud = read('components/backpack/BackpackHud.jsx');
  assert.match(hud, /href="\/saber-forge"/, 'realm pack slot reaches the forge');
  const profile = read('components/profile/BackpackSection.jsx');
  assert.match(profile, /href="\/saber-forge"/, 'profile pack slot reaches the forge');
  const packArt = read('components/backpack/PackArt.jsx');
  assert.match(packArt, /saberBladeColour/, 'card thumb tinted by blade colour');
  const scene = read('components/alien-predator/shared-scene.jsx');
  assert.match(scene, /SaberViewmodel/, 'first-person saber in hand');
  assert.match(scene, /saberDesignOrDefault/, 'viewmodel wears the forged design');
  const shell = read('components/alien-predator/GameShell.jsx');
  assert.match(shell, /saberBladeColour/, 'equipped orb ringed in blade colour');
});
