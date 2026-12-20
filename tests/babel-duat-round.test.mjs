import assert from 'node:assert/strict';
import { STAFF_ELEMENT_KEYS, elementSpec, nextElement, stickVector, stickShouldReset, slideMove, attackerBearing } from '../lib/babel/duat-elements.js';
import { pushOutOfCircles } from '../lib/babel/arena-collide.js';
assert.deepEqual(STAFF_ELEMENT_KEYS,['fire','ice','lightning','void']);
for(const k of STAFF_ELEMENT_KEYS){const e=elementSpec(k);assert.ok(e.core&&e.glow&&e.arc&&e.effect);}
assert.equal(nextElement('void'),'fire');
assert.deepEqual(stickVector(0,0,44),{x:0,y:0,knobX:0,knobY:0});
assert.equal(stickVector(100,0,44).x,1);
for(const t of ['pointerup','pointercancel','lostpointercapture','blur','contextmenu']) assert.ok(stickShouldReset(t,1));
assert.ok(stickShouldReset('pointermove',0)); assert.ok(!stickShouldReset('pointermove',1));
// Pyramid collider: diagonal move into it slides, never ends inside.
const cols=[{x:0,z:-45,r:30}];
const p=slideMove({x:20,z:-20},{x:10,z:-25},cols,pushOutOfCircles);
assert.ok(Math.hypot(p.x,p.z+45)>=29.99, JSON.stringify(p));
assert.ok(Math.abs(attackerBearing({x:0,z:0},0,{x:0,z:-10}))<0.001);
assert.ok(attackerBearing({x:0,z:0},0,{x:10,z:0})<0);
console.log('babel-duat-round: all pass');
