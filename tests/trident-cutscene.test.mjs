// Trident -> Atlantis 2 (Merlin Dec 28 2026): timeline pins.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRIDENT_ROUTE, TRIDENT_WRAP, TRIDENT_PLOT, TRIDENT_CUTSCENE_MS,
  TRIDENT_FAILSAFE_MS, TRIDENT_FLOW_PER_SEC, tridentFlowOffsetY,
  tridentCutsceneAt,
} from '../lib/skyscraper/trident-cutscene.js';

test('route is Atlantis 2 and wrap is the approved gold graphic', () => {
  assert.equal(TRIDENT_ROUTE, '/atlantis-2');
  assert.equal(TRIDENT_WRAP, '/textures/trident/gold-wavy-wrap.webp');
  assert.deepEqual({ ...TRIDENT_PLOT }, { gridX: 4, gridZ: 3 });
});

test('gold flows upward: offset.y decreases over time', () => {
  assert.ok(TRIDENT_FLOW_PER_SEC < 0);
  assert.ok(tridentFlowOffsetY(1) < 0);
  assert.ok(Math.abs(tridentFlowOffsetY(2) - 2 * TRIDENT_FLOW_PER_SEC) < 1e-9);
});

test('walk -> pickup -> raise -> slam -> sparks, then done', () => {
  assert.equal(tridentCutsceneAt(0).phase, 'walk');
  assert.equal(tridentCutsceneAt(0).walking, true);
  assert.ok(tridentCutsceneAt(0).walker[2] > tridentCutsceneAt(2600).walker[2]);
  assert.equal(tridentCutsceneAt(3000).phase, 'pickup');
  assert.ok(tridentCutsceneAt(4200).held > 0.99);
  assert.equal(tridentCutsceneAt(5000).phase, 'raise');
  assert.ok(tridentCutsceneAt(6000).armRaise > tridentCutsceneAt(4200).armRaise);
  assert.ok(tridentCutsceneAt(6000).tridentLift > tridentCutsceneAt(4200).tridentLift);
  assert.equal(tridentCutsceneAt(6400).phase, 'slam');
  assert.ok(tridentCutsceneAt(6900).tridentLift < tridentCutsceneAt(6000).tridentLift);
  const sparks = tridentCutsceneAt(7400);
  assert.equal(sparks.phase, 'sparks');
  assert.ok(sparks.sparks > 0.5 && sparks.flash > 0);
  assert.equal(tridentCutsceneAt(TRIDENT_CUTSCENE_MS).done, true);
  assert.equal(tridentCutsceneAt(999999).done, true);
  assert.ok(TRIDENT_FAILSAFE_MS > TRIDENT_CUTSCENE_MS);
});

test('reduced duration still walks the same phases and finishes', () => {
  assert.equal(tridentCutsceneAt(0, 2500).phase, 'walk');
  assert.equal(tridentCutsceneAt(2500, 2500).done, true);
});
