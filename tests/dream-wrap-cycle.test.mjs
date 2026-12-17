import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OBJECT_TYPES } from '../lib/dream-engine/schema.js';
import {
  WRAP_PARTS, WRAP_VARIANTS, DREAM_FLOW_PERIOD_S, DREAM_FLOW_FADE_S,
  wrapCycleAt, dreamBreathAt, wrapPhaseFor, dreamWrapRows, DREAM_WRAP_ROW_COUNT,
} from '../lib/dream-engine/wrap-cycle.js';

test('4 wraps per part, 4 parts, 52 archetypes = 832 rows honestly', () => {
  assert.equal(WRAP_VARIANTS.length, 4);
  assert.equal(WRAP_PARTS.length, 4);
  assert.equal(OBJECT_TYPES.length, 52);
  assert.equal(DREAM_WRAP_ROW_COUNT(OBJECT_TYPES.length), 832);
  const rows = dreamWrapRows(OBJECT_TYPES);
  assert.equal(rows.length, 832);
  assert.equal(new Set(rows.map((r) => r.id)).size, 832);
  assert.ok(rows.every((r) => r.path.startsWith('public/textures/dream-engine/parts/')));
});

test('dream-flow timer: hold, then smooth crossfade to next wrap', () => {
  const hold = wrapCycleAt(1, 0);
  assert.equal(hold.from, 0); assert.equal(hold.blend, 0);
  const midFade = wrapCycleAt(DREAM_FLOW_PERIOD_S - DREAM_FLOW_FADE_S / 2, 0);
  assert.equal(midFade.from, 0); assert.equal(midFade.to, 1);
  assert.ok(midFade.blend > 0.4 && midFade.blend < 0.6, `blend ${midFade.blend}`);
  const next = wrapCycleAt(DREAM_FLOW_PERIOD_S + 0.1, 0);
  assert.equal(next.from, 1); assert.equal(next.blend, 0);
  const wrapAround = wrapCycleAt(DREAM_FLOW_PERIOD_S * 4 + 0.1, 0);
  assert.equal(wrapAround.from, 0);
});

test('breathing sync and per-part stagger stay on one clock', () => {
  assert.ok(dreamBreathAt(0, 0) < 0.01);
  assert.ok(dreamBreathAt(DREAM_FLOW_PERIOD_S / 2, 0) > 0.99);
  assert.notEqual(wrapPhaseFor(0, 'main'), wrapPhaseFor(0, 'glow'));
  assert.ok(wrapPhaseFor(7, 'dark') < DREAM_FLOW_PERIOD_S);
});

test('renderer blends wraps and page has the toggle', () => {
  const scene = fs.readFileSync('components/dream-engine/DreamScene.jsx', 'utf8');
  assert.match(scene, /uWrapBlend/);
  assert.match(scene, /wrapCycleAt/);
  assert.match(scene, /patternTexture/);
  const page = fs.readFileSync('app/dream-engine/page.jsx', 'utf8');
  assert.match(page, /label="WRAPS"/);
  assert.match(page, /wrapCycle=\{wrapCycle\}/);
});
