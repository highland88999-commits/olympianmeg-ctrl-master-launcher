// Headless tests for the ring kind + the saber class in the
// backpack and the CGI weapon system — the two shared seams the
// Gondor + Mordor round touches.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BP = await import('../lib/backpack/backpack.js');
const GROUPS = await import('../lib/backpack/groups.js');
const CGI = await import('../lib/weapons/cgi.js');
const THREE = await import('three');

const empty = () => BP.sanitizeBackpackRecord(null);

test('ring is a lawful backpack kind, grouped as Rings of Power', () => {
  assert.ok(BP.BACKPACK_ITEM_KINDS.includes('ring'));
  const group = GROUPS.BACKPACK_KIND_GROUPS.find((g) => g.kind === 'ring');
  assert.ok(group, 'every kind appears in groups.js');
  assert.equal(group.label, 'Rings of Power');
  assert.equal(group.icon, '💍');
});

test('rings are qty-1 individuals: one per id, never stacked', () => {
  const ring = { id: 'gondor-ring', kind: 'ring', name: 'The Ring of Gondor', qty: 1, meta: { ability: 'invisibility' } };
  let rec = BP.addRingItem(empty(), ring);
  assert.equal(rec.items.filter((i) => i.id === 'gondor-ring').length, 1);
  rec = BP.addRingItem(rec, ring);
  assert.equal(rec.items.filter((i) => i.id === 'gondor-ring').length, 1, 'a duplicate claim is refused');
  assert.equal(BP.itemsStack(ring, ring), false, 'rings never stack');
  const created = BP.createItem(ring);
  assert.equal(created.qty, 1, 'createItem forces qty 1 for a ring');
});

test('saber is a melee weapon class with a dot reticle', () => {
  assert.ok(BP.MELEE_WEAPON_CLASSES.includes('saber'));
  assert.equal(BP.RETICLE_BY_CLASS.saber, 'dot');
  const saber = { id: 'lightsaber-mordor', kind: 'weapon', name: 'Lightsaber', qty: 1, meta: { weaponClass: 'saber' } };
  const rec = BP.addItem(empty(), saber);
  const entry = rec.items.find((i) => i.id === 'lightsaber-mordor');
  assert.ok(entry, 'a saber lands in the backpack');
  assert.ok(BP.isLightsaberEntry(entry), 'the saber rule recognises it');
});

test('the CGI weapon system knows the saber class', () => {
  assert.ok(CGI.MODEL_BY_CLASS.saber, 'a saber model');
  assert.equal(CGI.FIRING_BY_CLASS.saber.kind, 'swing');
  assert.equal(CGI.WEAPON_LENGTH_M.saber, 1.1);
  assert.ok(CGI.WEAPON_MOUNT.saber, 'an in-hand mount');
  assert.ok(CGI.WEAPON_SHEATHE.saber, 'a sheathed mount');
  const built = CGI.buildProceduralWeapon(THREE, 'saber');
  assert.ok(built && built.isGroup, 'the saber builds a group');
  assert.equal(built.name, 'weapon-procedural:saber');
  assert.ok(built.children.length >= 4, 'hilt, emitter, blade, glow, tip');
});
