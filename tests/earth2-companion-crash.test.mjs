import test from 'node:test';
import assert from 'node:assert/strict';
import { companionRenderLengthM, companionSlotOffset, companionFormationTarget, companionKeepOutM } from '../lib/earth2/breeding.js';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('raptor 75% original, trex half raptor original',()=>{
  assert.equal(companionRenderLengthM(1,2,'velociraptor'),1.5);
  assert.equal(companionRenderLengthM(1,12.3,'tyrannosaurus-rex'),1.0);
});
test('formation slots spaced side/back 6-10m, both active',()=>{
  const a=companionSlotOffset(0,1.5), b=companionSlotOffset(1,1.0);
  assert.ok(a.right>0&&b.right<0); assert.ok(a.back>=6&&a.back<=10);
  const ta=companionFormationTarget(0,1.5,0,0,0), tb=companionFormationTarget(1,1,0,0,0);
  assert.ok(Math.hypot(ta.x-tb.x,ta.z-tb.z)>8);
  assert.ok(Math.hypot(ta.x,ta.z)>=6);
});
test('keep-out never camera',()=>{assert.ok(companionKeepOutM(1.5)>=3.5);});
test('crash guards: stale stream load skipped, load cap, pixel ratio',()=>{
  const e2=read('components/earth2/Earth2World.jsx');
  assert.ok(e2.includes("st0.status !== 'loading'"));
  assert.ok(e2.includes('actions.load.slice(0, 6)'));
  assert.ok(e2.includes('devicePixelRatio || 1, 1.25'));
});
test('backpack dedupe + badge exact',()=>{
  const hud=read('components/backpack/BackpackHud.jsx');
  assert.ok(hud.includes('seen.get(k).count += 1'));
  assert.ok(hud.includes('>{totalQty}</span>'));
  assert.ok(!hud.includes('99+'));
});
