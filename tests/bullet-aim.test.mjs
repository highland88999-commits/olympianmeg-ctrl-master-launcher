import assert from 'node:assert';
import { aimDirection, aimRayPoint, convergedShotEndpoint, aimRayClosest, muzzleWorldOrigin } from '../lib/combat/weapon-fire.js';
let n=0; const ok=(c,m)=>{assert(c,m);n++};
// endpoint exactly on aim ray at distance, any yaw/pitch
for(const [yaw,pitch] of [[0,0],[1.2,0.4],[-2.7,-0.5],[3.1,0.9]]){
 const eye={x:10,y:1.6,z:-5};
 const muzzle=muzzleWorldOrigin({player:{x:10,y:0,z:-5},yaw,pitch,weaponClass:'firearm'});
 const to=convergedShotEndpoint({eye,muzzle,yaw,pitch,distanceM:20});
 const rc=aimRayClosest(eye,yaw,pitch,to);
 ok(Math.abs(rc.along-20)<1e-9 && rc.miss<1e-9,'converges on crosshair ray');
 // bullet direction muzzle->to differs from ray (parallax) but lands on it
 ok(Math.hypot(to.x-muzzle.x,to.y-muzzle.y,to.z-muzzle.z)>18,'travels from barrel');
}
// pitch up: endpoint above eye; pitch down below (was flat pitch 0)
ok(aimRayPoint({x:0,y:1.6,z:0},0,0.5,20).y>10,'aim up shoots up');
ok(aimRayPoint({x:0,y:1.6,z:0},0,-0.5,20).y<-7,'aim down shoots down');
// target off crosshair misses, on crosshair hits
const eye={x:0,y:1.6,z:0};
ok(aimRayClosest(eye,0,0,{x:0,y:1.6,z:-10}).miss<1e-9,'centred target on ray');
ok(aimRayClosest(eye,0,0,{x:5,y:1.6,z:-10}).miss>1.1,'off-aim target not hit');
ok(aimRayClosest(eye,0,0,{x:0,y:1.6,z:10}).along<0,'behind never hit');
// muzzle offset right of eye, forward of player (barrel, not chest)
const m=muzzleWorldOrigin({player:{x:0,y:0,z:0},yaw:0,pitch:0,weaponClass:'firearm'});
ok(m.x>0.3 && m.z<-0.9 && m.y>1.3,'barrel offset');
console.log('bullet-aim',n,'pass');
