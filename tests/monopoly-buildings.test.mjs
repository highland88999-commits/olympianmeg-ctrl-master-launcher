// tests/monopoly-buildings.test.mjs — level -> CGI buildings mapping.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildingsForLevel } from '../lib/monopoly/buildings.js';

test('buildings: level 0 shows nothing', () => {
  assert.deepEqual(buildingsForLevel(0), []);
  assert.deepEqual(buildingsForLevel(-1), []);
});

test('buildings: levels 1-4 show that many houses', () => {
  assert.deepEqual(buildingsForLevel(1), ['house']);
  assert.deepEqual(buildingsForLevel(2), ['house', 'house']);
  assert.deepEqual(buildingsForLevel(3), ['house', 'house', 'house']);
  assert.deepEqual(buildingsForLevel(4), ['house', 'house', 'house', 'house']);
});

test('buildings: level 5 shows one hotel, never four houses plus a hotel', () => {
  assert.deepEqual(buildingsForLevel(5), ['hotel']);
  assert.deepEqual(buildingsForLevel(6), ['hotel']);
});
