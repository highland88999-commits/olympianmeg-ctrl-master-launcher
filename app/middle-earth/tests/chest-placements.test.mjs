// Headless tests for app/middle-earth/chest-placements.js —
// one table for all nineteen ring chests: 12 outdoor (Merlin,
// Nov 28 ~16:44), 5 Moria (behind mineable walls), 2 legacy
// (the Gondor chamber, the One Ring's lava cave). One ring per
// chest, one chest per place, never shared.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const P = await import('../chest-placements.js');
const M = await import('../moria.js');

test('nineteen spots, one per ring, one per place', () => {
  assert.equal(P.CHEST_PLACEMENTS.length, 19);
  assert.equal(new Set(P.CHEST_PLACEMENTS.map((s) => s.ringId)).size, 19, 'unique ring ids');
  assert.equal(new Set(P.CHEST_PLACEMENTS.map((s) => s.place)).size, 19, 'unique places');
  assert.equal(new Set(P.CHEST_PLACEMENTS.map((s) => `${s.x},${s.z}`)).size, 19, 'unique coords');
});

test('twelve outdoor, five Moria, two legacy', () => {
  const byKind = (k) => P.CHEST_PLACEMENTS.filter((s) => s.builtIn === k);
  assert.equal(byKind('outdoor').length, 12);
  assert.equal(byKind('moria').length, 5);
  assert.equal(byKind('chamber').length, 1);
  assert.equal(byKind('cave').length, 1);
});

test('the twelve outdoor spots are the ordered placements (with the collider offsets)', () => {
  const spot = (id) => P.chestSpotForRing(id);
  assert.deepEqual([spot('elven-ring-1').x, spot('elven-ring-1').z], [155, 93], 'Dawnlight — offset from the watch-rock');
  assert.deepEqual([spot('elven-ring-2').x, spot('elven-ring-2').z], [-20, -61], 'Mending — offset from the pavilion');
  assert.deepEqual([spot('elven-ring-3').x, spot('elven-ring-3').z], [40, -52], 'Foresight — as ordered, at the arch');
  assert.deepEqual([spot('dwarven-ring-1').x, spot('dwarven-ring-1').z], [174, 112], 'Forgefire — offset from the forge');
  assert.deepEqual([spot('dwarven-ring-2').x, spot('dwarven-ring-2').z], [35, -60], 'Stoneheart — offset from the dwarf-forge');
  assert.deepEqual([spot('mortal-ring-1').x, spot('mortal-ring-1').z], [-215, 183], 'Command — offset from Orthanc');
  assert.deepEqual([spot('mortal-ring-2').x, spot('mortal-ring-2').z], [30, -29], 'Dread — offset from the hall door');
  assert.deepEqual([spot('mortal-ring-3').x, spot('mortal-ring-3').z], [40, -50], 'Shadowstep — as ordered, in the hollow');
  assert.deepEqual([spot('mortal-ring-4').x, spot('mortal-ring-4').z], [3, -78], 'Ambition — offset from the White Tree');
  assert.deepEqual([spot('mortal-ring-5').x, spot('mortal-ring-5').z], [-1200, -1200], 'Tyrant — as ordered, before the throne');
  assert.deepEqual([spot('mortal-ring-6').x, spot('mortal-ring-6').z], [-170, -133], 'Wraith — offset from the Dark Tower');
  assert.deepEqual([spot('mortal-ring-7').x, spot('mortal-ring-7').z], [30, -224], 'Second Wind — as ordered, at the Black Gate');
});

test('the five Moria spots are moria.js, single source of truth', () => {
  const moria = P.CHEST_PLACEMENTS.filter((s) => s.builtIn === 'moria');
  assert.deepEqual(moria, M.MORIA_CHEST_SPOTS, 'the table imports the Moria spots, never copies them');
  for (const s of moria) {
    assert.ok(s.wallId, `${s.ringId} has a wall`);
    assert.ok(M.MORIA_WALL_IDS.includes(s.wallId), `${s.wallId} is a known wall`);
    assert.equal(s.pod, 'rivendell', 'Moria lives in the Rivendell pod');
  }
  /* one wall per chest, one chest per wall */
  assert.equal(new Set(moria.map((s) => s.wallId)).size, 5);
});

test('the two legacy chests are where the Gondor round built them', () => {
  const gondor = P.chestSpotForRing('gondor-ring');
  assert.deepEqual([gondor.x, gondor.z], [-1100, -1200]);
  assert.equal(gondor.builtIn, 'chamber');
  const one = P.chestSpotForRing('one-ring');
  assert.deepEqual([one.x, one.z], [1420, 140]);
  assert.equal(one.builtIn, 'cave');
  /* no outdoor spot collides with a legacy chest */
  for (const s of P.CHEST_PLACEMENTS) {
    if (s.builtIn !== 'outdoor') continue;
    assert.notDeepEqual([s.x, s.z], [-1100, -1200]);
    assert.notDeepEqual([s.x, s.z], [1420, 140]);
  }
});

test('chestSpotsForPod groups by pod', () => {
  assert.equal(P.chestSpotsForPod('rivendell').length, 8, '3 outdoor + 5 Moria');
  assert.equal(P.chestSpotsForPod('gondor').length, 4, '3 outdoor + the chamber');
  assert.equal(P.chestSpotsForPod('mordor').length, 4, '3 outdoor + the cave');
  assert.equal(P.chestSpotsForPod('rohan').length, 2);
  assert.equal(P.chestSpotsForPod('mirkwood').length, 1);
  assert.equal(P.chestSpotForRing('not-a-ring'), null);
});
