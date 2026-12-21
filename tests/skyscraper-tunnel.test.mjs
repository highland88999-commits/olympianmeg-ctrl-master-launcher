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
    assert.ok(Math.abs(len(i.pos.map((v,k)=>v-i.axis[k]))-0.6)<0.01); // deck at ground-level axis, never underground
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
  assert.equal(tunnelCapture(centre,[0,0,-1]).direction,-1); // backing out: not entry
  assert.equal(tunnelCapture([0,-479,30],[0,0,1]),null);
});
test('ride: climbs, gravity bleeds, exits clean at end',()=>{
  let s={u:0.02,speed:30};
  let sawClimb=false;
  for(let i=0;i<60*120 && !s.exit;i++){ s=tunnelStep(s,1/60,1); if(tunnelTangent(s.u)[1]>0.3) sawClimb=true; assert.ok(s.speed>=16&&s.speed<=96); }
  assert.equal(s.exit,'end'); assert.ok(sawClimb);
  const back=tunnelStep({u:0.001,speed:-10},0.5,-1); assert.equal(back.exit,'start');
});
test('lateral clamps inside shell',()=>{
  assert.equal(tunnelFrame(0.3,'inside',99).lateral,10);
  assert.equal(tunnelFrame(0.3,'outside',-99).lateral,-9);
});

test('entrance funnel: wide centre lane captures inside before mouth',()=>{
  const o=TUNNELS[0].origin;
  for(const dx of [-15,-8,0,8,15]){
    const c=tunnelCapture([o[0]+dx,o[1]+1.5,o[2]-30],[0.2,0,1]);
    assert.equal(c.mode,'inside',`dx ${dx}`); assert.equal(c.lateral,Math.max(-10,Math.min(10,dx)));
  }
  // offset shell approach still outside; backing out carries direction -1
  assert.equal(tunnelCapture([o[0]+15,o[1]+8,o[2]+60],[0,0,1]).mode,'outside');
  assert.equal(tunnelCapture([o[0],o[1]+1.5,o[2]-30],[0,0,-1]).direction,-1);
});
test('inside full loop sim: capture to clean exit, never underground, camera in tube',()=>{
  const o=TUNNELS[0].origin;
  const cap=tunnelCapture([o[0]+6,o[1]+1.5,o[2]-20],[0,0,1]);
  assert.equal(cap.mode,'inside');
  let s={u:cap.u,speed:24}; let lateral=cap.lateral; let steps=0;
  while(!s.exit && steps<60*180){
    s=tunnelStep(s,1/60,1); steps++;
    lateral*=Math.exp(-2.2/60); // funnel centring, no steer
    const fr=tunnelFrame(s.u,'inside',lateral);
    const worldY=o[1]+fr.pos[1];
    assert.ok(worldY>o[1]-2.5,`underground at u=${s.u} y=${worldY}`);
    // camera 8.5 back +3 up from deck stays inside radius
    const camOff=Math.hypot(fr.pos[1]-fr.axis[1]+3*fr.up[1],fr.pos[0]-fr.axis[0]+3*fr.up[0]);
    assert.ok(camOff<TUNNEL_RADIUS,`camera out of tube u=${s.u}`);
    assert.ok(s.speed>=16&&s.speed<=96);
  }
  assert.equal(s.exit,'end'); assert.ok(steps>60*10,'ride is a ride, not a teleport (2x speed)');
});
