import test from 'node:test'; import assert from 'node:assert/strict';
import { controlsLayout, sceneCoverage } from '../lib/world/controls-core.js';
const overlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
for (const [w,h] of [[320,700],[390,844],[430,932],[844,390],[700,320]]) {
 test(`scene-first no overlap ${w}x${h}`,()=>{
  const l=controlsLayout({width:w,height:h}); const keys=['joystick','jump','fire','backpack','info','realm','character','grapple','view','aim','snap','hpOrbs'];
  for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)assert.equal(overlap(l.rects[keys[i]],l.rects[keys[j]]),false,keys[i]+'/'+keys[j]);
  assert.ok(l.orbSize>=44); const c=sceneCoverage(l);
  assert.ok(c.freeFraction>0.78, String(c.freeFraction));
  assert.ok(c.centreCoveredFraction<0.16, String(c.centreCoveredFraction));
 });
}
