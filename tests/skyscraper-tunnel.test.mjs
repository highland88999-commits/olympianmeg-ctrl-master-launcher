import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNNEL_RADIUS, TUNNELS, tunnelPoint, tunnelTangent, tunnelLength, tunnelFrame, tunnelCapture, tunnelStep } from '../lib/skyscraper/tunnel.js';
const len=a=>Math.hypot(...a);
test('curve starts/ends at tube mouths, length sane',()=>{
  assert.deepEqual(tunnelPoint(0),[0,0,0]);
  assert.deepEqual(tunnelPoint(1),[600,0,-100]);
  assert.ok(tunnelLength()>1400 && tunnelLength()<2200, tunnelLength());
});
test('inside frame sits inside shell, outside on shell',()=>{
  for(const u of [0.05,0.3,0.55,0.8]){
    const i=tunnelFrame(u,'inside'), o=tunnelFrame(u,'outside');
    assert.ok(Math.abs(len(i.pos.map((v,k)=>v-i.axis[k]))-(TUNNEL_RADIUS-1.2))<0.01);
    assert.ok(Math.abs(len(o.pos.map((v,k)=>v-o.axis[k]))-(TUNNEL_RADIUS+0.6))<0.01);
    assert.ok(Math.abs(len(i.tangent)-1)<1e-6);
    // rider up: inside points to axis, outside away
    assert.ok(i.up[1]>0.2 || u>0.4); assert.ok(len(o.up)-1<1e-6);
  }
});
test('capture: centre lane inside, shell outside, wrong way none',()=>{
  const o=TUNNELS[0].origin;
  const centre=[o[0],o[1]+2,o[2]+40];
  const c1=tunnelCapture(centre,[0,0,1]); assert.equal(c1.mode,'inside'); assert.equal(c1.tunnel,'surface');
  const shell=[o[0]+15,o[1]+8,o[2]+40];
  const c2=tunnelCapture(shell,[0,0,1]); assert.equal(c2.mode,'outside');
  assert.equal(tunnelCapture(centre,[0,0,-1]),null);
  assert.equal(tunnelCapture([0,-479,30],[0,0,1]),null);
});
test('ride: climbs, gravity bleeds, exits clean at end',()=>{
  let s={u:0.02,speed:30};
  let sawClimb=false;
  for(let i=0;i<60*120 && !s.exit;i++){ s=tunnelStep(s,1/60,1); if(tunnelTangent(s.u)[1]>0.3) sawClimb=true; assert.ok(s.speed>=8&&s.speed<=48); }
  assert.equal(s.exit,'end'); assert.ok(sawClimb);
  const back=tunnelStep({u:0.001,speed:-10},0.5,-1); assert.equal(back.exit,'start');
});
test('lateral clamps inside shell',()=>{
  assert.equal(tunnelFrame(0.3,'inside',99).lateral,10);
  assert.equal(tunnelFrame(0.3,'outside',-99).lateral,-9);
});
