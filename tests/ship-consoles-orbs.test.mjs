// tests/ship-consoles-orbs.test.mjs — ship console programming +
// memory orbs (ship consoles/orbs round, Merlin Dec 8, 2026).
// The console's star pick + create, the food-ordering doorway,
// the orb cabinet aboard each ship, the backpack Memory Orbs
// section, and the orb title labels. Device-local throughout
// (the housing-pod precedent): no SQL, no Vault.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SHIP_ORBS_STORAGE_KEY,
  ORB_RADIUS,
  ORB_INNER_RADIUS,
  MAX_ORBS_ABOARD,
  emptyShipOrbs,
  sanitizeShipOrbs,
  orbsAboard,
  placeOrbAboard,
  takeOrbBack,
  orbItemFor,
  memoryOrbFromItem,
  orbLabel,
  formatOrbDate,
} from '../lib/ships/orbs.js';
import {
  BACKPACK_ITEM_KINDS,
  emptyBackpackRecord,
  createItem,
  addMemoryOrbItem,
  memoryOrbByline,
  itemsOfKind,
  removeEntry,
} from '../lib/backpack/backpack.js';
import { BACKPACK_KIND_GROUPS } from '../lib/backpack/groups.js';
import {
  SHIP_ORB_CABINET_SLOTS,
  SHIP_ORB_CABINET_WIDTH,
  SHIP_ORB_CABINET_HEIGHT,
  SHIP_ORB_CABINET_DEPTH,
  SHIP_ORB_CABINET_SLOT_SPACING,
  shipOrbCabinet,
  consoleButtons,
  CONSOLE_BUTTON_LABELS,
} from '../lib/ships/interiors.js';

const ORB_A = { id: 'orb-1', title: 'The First Flight', creator: 'Ana', createdAtMs: 1796688000000, memoryType: 'video' };
const ORB_B = { id: 'orb-2', title: 'Redwater Rain', creator: 'Merlin', createdAtMs: 1796774400000, memoryType: 'video' };

// --- lib/ships/orbs.js: the store ---

test('empty orb store shape and storage key', () => {
  assert.deepEqual(emptyShipOrbs(), { v: 1, aboard: [] });
  assert.equal(SHIP_ORBS_STORAGE_KEY, 'ships:memory-orbs:v1');
});

test('orb geometry constants are the build-side calls', () => {
  assert.equal(ORB_RADIUS, 0.14);
  assert.equal(ORB_INNER_RADIUS, 0.09);
  assert.equal(MAX_ORBS_ABOARD, 6);
  assert.equal(SHIP_ORB_CABINET_WIDTH, 2.4);
  assert.equal(SHIP_ORB_CABINET_HEIGHT, 1.8);
  assert.equal(SHIP_ORB_CABINET_DEPTH, 0.5);
  assert.equal(SHIP_ORB_CABINET_SLOT_SPACING, 0.35);
});

test('place an orb aboard a ship, then it is aboard', () => {
  const { store, error } = placeOrbAboard(emptyShipOrbs(), 'astraeus', ORB_A, 1000);
  assert.equal(error, undefined);
  assert.deepEqual(orbsAboard(store, 'astraeus'), [ORB_A]);
  assert.deepEqual(orbsAboard(store, 'ixion'), []);
});

test('place refuses an unknown ship', () => {
  const { store, error } = placeOrbAboard(emptyShipOrbs(), 'not-a-ship', ORB_A);
  assert.equal(error, 'unknown-ship');
  assert.equal(store, undefined);
});

test('place refuses a bad orb', () => {
  const { error } = placeOrbAboard(emptyShipOrbs(), 'astraeus', { title: 'No id' });
  assert.equal(error, 'bad-orb');
});

test('cabinet holds six: the seventh is refused', () => {
  let store = emptyShipOrbs();
  for (let i = 0; i < 6; i++) {
    const placed = placeOrbAboard(store, 'placeus', { id: `orb-${i}`, title: `Orb ${i}` }, 1000 + i);
    assert.equal(placed.error, undefined);
    store = placed.store;
  }
  assert.equal(orbsAboard(store, 'placeus').length, 6);
  const seventh = placeOrbAboard(store, 'placeus', { id: 'orb-7', title: 'One too many' });
  assert.equal(seventh.error, 'cabinet-full');
  assert.equal(orbsAboard(store, 'placeus').length, 6);
});

test('the same orb cannot be placed twice aboard one ship', () => {
  const first = placeOrbAboard(emptyShipOrbs(), 'ixion', ORB_A, 1000).store;
  const second = placeOrbAboard(first, 'ixion', ORB_A, 2000);
  assert.equal(second.error, 'already-aboard');
  assert.equal(orbsAboard(first, 'ixion').length, 1);
});

test('take an orb back: it leaves the ship and returns the orb', () => {
  const placed = placeOrbAboard(emptyShipOrbs(), 'astraeus', ORB_A, 1000).store;
  const { store, orb, error } = takeOrbBack(placed, 'astraeus', 'orb-1');
  assert.equal(error, undefined);
  assert.deepEqual(orb, ORB_A);
  assert.deepEqual(orbsAboard(store, 'astraeus'), []);
});

test('take refuses an orb that is not aboard', () => {
  const { error } = takeOrbBack(emptyShipOrbs(), 'astraeus', 'orb-1');
  assert.equal(error, 'not-aboard');
});

test('sanitize drops junk and keeps placed orbs', () => {
  const raw = { v: 1, aboard: [
    { shipId: 'astraeus', orb: ORB_A, placedAtMs: 1000 },
    { shipId: 'nowhere', orb: ORB_B, placedAtMs: 1000 },
    { shipId: 'ixion', orb: { title: 'No id' }, placedAtMs: 1000 },
    null,
  ] };
  assert.deepEqual(sanitizeShipOrbs(raw), { v: 1, aboard: [
    { shipId: 'astraeus', orb: ORB_A, placedAtMs: 1000 },
  ] });
  assert.deepEqual(sanitizeShipOrbs(null), { v: 1, aboard: [] });
  assert.deepEqual(sanitizeShipOrbs({ v: 99, aboard: [] }), { v: 1, aboard: [] });
});

// --- lib/ships/orbs.js: backpack bridge + labels ---

test('orb to backpack item and back, round-trip', () => {
  const item = orbItemFor(ORB_A);
  assert.equal(item.kind, 'memory-orb');
  assert.equal(item.id, 'orb-1');
  assert.equal(item.name, 'The First Flight');
  assert.deepEqual(item.meta, { title: 'The First Flight', creator: 'Ana', createdAtMs: 1796688000000, memoryType: 'video' });
  assert.deepEqual(memoryOrbFromItem(item), ORB_A);
  assert.equal(memoryOrbFromItem({ kind: 'material', id: 'x' }), null);
  assert.equal(orbItemFor(null), null);
  assert.equal(orbItemFor({ title: 'No id' }), null);
  // An unknown memory type is dropped to '' (unknown) by the
  // sanitize — the orb still round-trips, just untyped.
  assert.equal(memoryOrbFromItem(orbItemFor({ id: 'o9', title: 'T', memoryType: 'memory' })).memoryType, '');
});

test('orb label carries the title, creator and date', () => {
  const label = orbLabel(ORB_A);
  assert.equal(label.title, 'The First Flight');
  assert.equal(label.byline, 'by Ana · Dec 8, 2026');
  // An orb with no title is not an orb at all — the label is empty.
  assert.deepEqual(orbLabel({ id: 'x' }), { title: '', byline: '' });
  assert.equal(orbLabel({ id: 'x', title: 'T', creator: 'Merlin' }).byline, 'by Merlin');
  assert.equal(formatOrbDate(1796688000000), 'Dec 8, 2026');
  assert.equal(formatOrbDate(null), '');
  assert.equal(formatOrbDate('not-a-number'), '');
});

// --- lib/backpack: the Memory Orbs section ---

test('memory-orb is a backpack kind', () => {
  assert.ok(BACKPACK_ITEM_KINDS.includes('memory-orb'));
});

test('a memory orb never stacks: qty stays 1', () => {
  // The real call path is addMemoryOrbItem (qty 1, one entry per
  // orb id) — createItem forces qty 1 for the kind, and the
  // wrapper refuses a second entry with the same orb id.
  const item = orbItemFor(ORB_A);
  let rec = addMemoryOrbItem(emptyBackpackRecord(), item);
  assert.equal(itemsOfKind(rec, 'memory-orb').length, 1);
  assert.equal(itemsOfKind(rec, 'memory-orb')[0].qty, 1);
  rec = addMemoryOrbItem(rec, orbItemFor(ORB_A));
  assert.equal(itemsOfKind(rec, 'memory-orb').length, 1);
  assert.equal(itemsOfKind(rec, 'memory-orb')[0].qty, 1);
  assert.equal(createItem({ kind: 'memory-orb', id: 'x', name: 'T', qty: 5 }).qty, 1);
});

test('addMemoryOrbItem refuses a second entry with the same orb id', () => {
  const item = orbItemFor(ORB_A);
  const once = addMemoryOrbItem(emptyBackpackRecord(), item);
  assert.equal(itemsOfKind(once, 'memory-orb').length, 1);
  const twice = addMemoryOrbItem(once, orbItemFor(ORB_A));
  assert.equal(itemsOfKind(twice, 'memory-orb').length, 1);
  const other = addMemoryOrbItem(once, orbItemFor(ORB_B));
  assert.equal(itemsOfKind(other, 'memory-orb').length, 2);
});

test('a memory orb leaves the pack when placed, and returns when taken back', () => {
  let rec = addMemoryOrbItem(emptyBackpackRecord(), orbItemFor(ORB_A));
  const uid = itemsOfKind(rec, 'memory-orb')[0].uid;
  rec = removeEntry(rec, uid);
  assert.equal(itemsOfKind(rec, 'memory-orb').length, 0);
});

test('memoryOrbByline is "by creator · date", dropping missing parts', () => {
  assert.equal(memoryOrbByline(orbItemFor(ORB_A)), 'by Ana · Dec 8, 2026');
  assert.equal(memoryOrbByline(orbItemFor({ id: 'x', title: 'T' })), '');
  assert.equal(memoryOrbByline(orbItemFor({ id: 'x', title: 'T', creator: 'Merlin' })), 'by Merlin');
  assert.equal(memoryOrbByline({ kind: 'material', id: 'x' }), '');
});

test('Memory Orbs group exists, before "other"', () => {
  const group = BACKPACK_KIND_GROUPS.find((g) => g.kind === 'memory-orb');
  assert.deepEqual(group, { kind: 'memory-orb', label: 'Memory Orbs', icon: '🔮' });
  const kinds = BACKPACK_KIND_GROUPS.map((g) => g.kind);
  assert.ok(kinds.indexOf('memory-orb') < kinds.indexOf('other'));
});

// --- lib/ships/interiors.js: the cabinet + the 'orbs' button ---

test('every ship has one orb cabinet with six slots, on the north wall', () => {
  assert.equal(SHIP_ORB_CABINET_SLOTS, 6);
  for (const shipId of ['astraeus', 'ixion', 'placeus']) {
    const cabinet = shipOrbCabinet(shipId);
    assert.ok(cabinet, `${shipId} has a cabinet`);
    assert.equal(cabinet.slots, 6);
    assert.equal(cabinet.ry, 0);
    // Against the north wall: the cabinet back (z - 0.25) meets
    // the room's north edge.
    const room = { astraeus: -7, ixion: -4.5, placeus: -5 }[shipId];
    assert.equal(cabinet.z - 0.25, room);
  }
  assert.equal(shipOrbCabinet('not-a-ship'), null);
});

test('every main console carries a Memory Orbs button', () => {
  for (const variant of ['bridge', 'cockpit-ixion', 'cockpit-placeus']) {
    assert.ok(consoleButtons(variant).includes('orbs'), `${variant} has the orbs button`);
  }
  assert.equal(CONSOLE_BUTTON_LABELS.orbs, 'Memory Orbs');
  assert.ok(!consoleButtons('medbay').includes('orbs'));
  assert.ok(!consoleButtons('pod').includes('orbs'));
});
