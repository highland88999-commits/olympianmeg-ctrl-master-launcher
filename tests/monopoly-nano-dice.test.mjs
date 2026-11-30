// tests/monopoly-nano-dice.test.mjs — nanobot die faces (pip layouts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PIP_LAYOUTS, pipsForValue, NANO_SCATTER_MS, NANO_REFORM_MS } from '../lib/monopoly/nano-dice.js';

test('nano dice: every face has the standard pip count and positions', () => {
  assert.deepEqual(pipsForValue(1), [[1, 1]]);
  assert.deepEqual(pipsForValue(2), [[0, 0], [2, 2]]);
  assert.deepEqual(pipsForValue(3), [[0, 0], [1, 1], [2, 2]]);
  assert.deepEqual(pipsForValue(4), [[0, 0], [2, 0], [0, 2], [2, 2]]);
  assert.deepEqual(pipsForValue(5), [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]);
  assert.deepEqual(pipsForValue(6), [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]);
  for (let v = 1; v <= 6; v++) {
    assert.equal(pipsForValue(v).length, v, `face ${v} must show ${v} pips`);
    for (const [c, r] of pipsForValue(v)) {
      assert.ok(c >= 0 && c <= 2 && r >= 0 && r <= 2, `face ${v} pip out of the 3x3 grid`);
    }
  }
  assert.deepEqual(pipsForValue(0), []);
  assert.deepEqual(pipsForValue(7), []);
  assert.deepEqual(pipsForValue(null), []);
});

test('nano dice: the settled face shows the engine value exactly', () => {
  // The component renders pipsForValue(value) when settled; the layout is
  // the contract the probe checks against g.lastDice.
  for (let v = 1; v <= 6; v++) {
    assert.equal(PIP_LAYOUTS[v].length, v);
  }
});

test('nano dice: scatter then reform fits inside a roll beat', () => {
  assert.equal(NANO_SCATTER_MS, 300);
  assert.equal(NANO_REFORM_MS, 350);
  assert.ok(NANO_SCATTER_MS + NANO_REFORM_MS <= 700, 'morph must settle fast');
});
