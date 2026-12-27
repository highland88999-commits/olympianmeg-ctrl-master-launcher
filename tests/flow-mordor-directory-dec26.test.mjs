import test from 'node:test'; import assert from 'node:assert';
import fs from 'node:fs';
import { flowDirection, scrollGraphic, FLOW_DOWN, FLOW_UP } from '../lib/wraps/flow.js';
import { dragonInFront, dragonFrontPoint } from '../app/middle-earth/dragons.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('water down, rest up like Fortress beam',()=>{
 assert.equal(flowDirection('water'),FLOW_DOWN); assert.equal(flowDirection('flume graphic'),FLOW_UP);
 const w={offset:{y:0}}, g={offset:{y:0}}; scrollGraphic(w,1,'water'); scrollGraphic(g,1,'graphic');
 assert.ok(w.offset.y>0 && g.offset.y>0.8,'water falls, graphic rises (offset wraps)');
 assert.ok(read('app/water-slide/page.jsx').includes('risingMats'));
});
test('mordor dragon only face to face in front',()=>{
 const player={x:0,z:0,yaw:0}; // forward = -z
 assert.ok(dragonInFront({x:0,z:-10},player));
 assert.ok(!dragonInFront({x:0,z:10},player),'behind: no attack');
 assert.ok(!dragonInFront({x:10,z:0},player),'side: no attack');
 const fp=dragonFrontPoint(player,14); assert.ok(fp.z<0 && fp.x===0);
 const page=read('app/middle-earth/page.jsx');
 assert.ok(!page.includes('styles.actionCol}>'),'native action column gone');
 assert.ok(page.includes('ControlsCore')&&page.includes('AttackOrbCombat'),'universal combat stays');
});
