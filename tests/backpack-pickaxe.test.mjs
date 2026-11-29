// Headless tests for the pickaxe (Merlin, Nov 28 ~16:55) —
// the reward for building your first mine in Mars 2: a backpack
// tool item that opens Moria's five mineable walls, with guidance
// that names the real entrance and a task that stays until the
// first wall is mined.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BP = await import('../lib/backpack/backpack.js');
const GROUPS = await import('../lib/backpack/groups.js');
const TROPHIES = await import('../lib/backpack/trophies.js');
const PK = await import('../lib/backpack/pickaxe.js');

const empty = () => BP.sanitizeBackpackRecord(null);

test('tool is a lawful backpack kind, grouped as Tools', () => {
  assert.ok(BP.BACKPACK_ITEM_KINDS.includes('tool'));
  const group = GROUPS.BACKPACK_KIND_GROUPS.find((g) => g.kind === 'tool');
  assert.ok(group, 'every kind appears in groups.js');
  assert.equal(group.label, 'Tools');
});

test('the pickaxe is a qty-1 tool individual, never duplicated', () => {
  const created = BP.createItem(PK.pickaxeItemInput());
  assert.equal(created.qty, 1, 'createItem forces qty 1 for a tool');
  assert.equal(created.kind, 'tool');
  let rec = BP.addToolItem(empty(), PK.pickaxeItemInput());
  assert.equal(BP.countItem(rec, 'pickaxe'), 1);
  rec = BP.addToolItem(rec, PK.pickaxeItemInput());
  assert.equal(BP.countItem(rec, 'pickaxe'), 1, 'a second copy is refused');
  assert.equal(BP.itemsStack(PK.pickaxeItemInput(), PK.pickaxeItemInput()), false, 'tools never stack');
});

test('grantPickaxe is idempotent and carries the guidance', () => {
  const first = PK.grantPickaxe(empty());
  assert.equal(first.granted, true);
  assert.equal(PK.hasPickaxe(first.record), true);
  const entry = first.record.items.find((i) => i.id === 'pickaxe');
  assert.ok(entry, 'the pickaxe lands in the pack');
  assert.equal(entry.meta.description, PK.PICKAXE_DESCRIPTION, 'the description carries the instruction');
  assert.ok(entry.meta.description.includes('Moria'), 'names Moria');
  assert.ok(entry.meta.description.includes('West-gate'), 'names the real entrance');
  const second = PK.grantPickaxe(first.record);
  assert.equal(second.granted, false, 'already granted');
  assert.equal(second.record, first.record, 'unchanged record');
});

test('the grant message names the pickaxe, the walls, Moria and the entrance', () => {
  const msg = PK.PICKAXE_GRANT_MESSAGE;
  assert.ok(msg.includes('Pickaxe'), 'names the pickaxe');
  assert.ok(msg.includes('Moria'), 'names Moria');
  assert.ok(msg.includes('West-gate of Moria'), 'names the entrance');
  assert.ok(msg.includes('five Dwarven ring chests'), 'names what it opens');
  assert.ok(msg.includes('valley east of Rivendell'), 'names where the door is');
});

test('the pickaxe task appears with the pickaxe and clears after the first wall is mined', () => {
  assert.equal(PK.pickaxeTask(empty(), {}), null, 'no pickaxe, no task');
  const { record } = PK.grantPickaxe(empty());
  const task = PK.pickaxeTask(record, {});
  assert.ok(task, 'the task appears once the pickaxe lands');
  assert.equal(task.id, 'pickaxe-to-moria');
  assert.equal(task.title, 'Take the pickaxe to Moria');
  assert.equal(task.done, false);
  /* a half-mined wall does not clear it */
  assert.ok(PK.pickaxeTask(record, { 'moria-wall-hoard': { strikes: 3, needed: 15 } }), 'still there mid-wall');
  /* the first mined wall clears it */
  assert.equal(PK.pickaxeTask(record, { 'moria-wall-hoard': { strikes: 15, needed: 15 } }), null, 'cleared after the first wall');
  assert.equal(PK.pickaxeTask(record, { 'moria-wall-anvil': { strikes: 10, needed: 10 } }), null);
});

test('the tool row shows its description in the backpack detail', () => {
  const { record } = PK.grantPickaxe(empty());
  const entry = record.items.find((i) => i.id === 'pickaxe');
  const detail = TROPHIES.trophyDetailFor(entry);
  assert.ok(detail, 'a detail row exists for the tool');
  assert.ok(detail.includes('Moria'), 'the detail carries the instruction');
});
