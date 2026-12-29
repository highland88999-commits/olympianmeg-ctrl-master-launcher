import assert from 'node:assert';
import { tunnelStep, tunnelCapture, tunnelCaptureAllowed, tunnelLength } from '../lib/skyscraper/tunnel.js';
let n=0; const ok=(c,m)=>{assert(c,m);n++};
// Reverse ride stick-up drives facing direction, never brakes to creep
let s={u:0.5,speed:-12,direction:-1};
for(let i=0;i<120;i++)s=tunnelStep(s,1/60,1);
ok(s.speed<-16,'reverse stick-up speed '+s.speed);
ok(s.u<0.47,'reverse stick-up travelled u='+s.u);
// Forward ride stick-up climbs with cruise floor
let f={u:0.1,speed:12,direction:1};
for(let i=0;i<120;i++)f=tunnelStep(f,1/60,1);
ok(f.speed>=16&&f.u>0.12,'forward ride '+JSON.stringify(f));
// Stick-down brakes/reverses relative, both directions
let b={u:0.05,speed:-40,direction:-1};
for(let i=0;i<180;i++)b=tunnelStep(b,1/60,-1);
ok(b.speed>0&&b.speed<=28,'reverse brake/reverse '+b.speed);
let b2={u:0.05,speed:40,direction:1};
for(let i=0;i<180;i++)b2=tunnelStep(b2,1/60,-1);
ok(b2.speed<0&&b2.speed>=-28,'forward brake/reverse '+b2.speed);
// Idle cruise (0.6) holds floor both ways
for(const dir of [1,-1]){let c={u:0.5,speed:dir*12,direction:dir};
 for(let i=0;i<60;i++)c=tunnelStep(c,1/60,0.6);
 ok(Math.abs(c.speed)>=16&&Math.sign(c.speed)===dir,'idle cruise dir '+dir+' '+c.speed);}
// Exits both ends
ok(tunnelStep({u:0.999,speed:90,direction:1},0.1,1).exit==='end','exit end');
ok(tunnelStep({u:0.001,speed:-90,direction:-1},0.1,1).exit==='start','exit start');
// Capture either mouth, allowed logic
const capF=tunnelCapture([300,-479.9,-210],[0,0,1]);
ok(capF&&capF.direction===1&&tunnelCaptureAllowed(capF),'funnel capture forward');
ok(tunnelLength()>1000,'length');
console.log('tunnel-ride',n,'pass');
