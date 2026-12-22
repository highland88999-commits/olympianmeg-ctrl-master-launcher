// Universal Force law (Merlin Dec 22): saber throw, push, grip.
export const FORCE = Object.freeze({
  throwRangeM: 200, throwSpeedMps: 40, throwSpinRadPerSec: -Math.PI * 6, // CCW viewed from above
  throwRadiusM: 1.1, pushMaxTargets: 5, pushRangeM: 12, pushConeRad: 0.9, pushImpulseMps: 14,
  gripRangeM: 18, gripLiftM: 2.2, gripDurationMs: 3000, gripTickMs: 500, gripDamageScalePerTick: 0.35,
});
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const len=a=>Math.hypot(a[0],a[1],a[2]);
const norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
/** Throw state at ageS: out 200m spinning horizontally CCW, then returns. */
export function saberThrowAt({origin=[0,0,0],direction=[0,0,1],ageS=0}={}){
 const dir=norm([direction[0],0,direction[2]]); const oneWay=FORCE.throwRangeM/FORCE.throwSpeedMps;
 const dist=ageS<=oneWay?FORCE.throwSpeedMps*ageS:Math.max(0,FORCE.throwRangeM-FORCE.throwSpeedMps*(ageS-oneWay));
 return {position:[origin[0]+dir[0]*dist,origin[1],origin[2]+dir[2]*dist],distanceM:dist,
  returning:ageS>oneWay,done:ageS>=oneWay*2,spinRad:FORCE.throwSpinRadPerSec*ageS,spinAxis:[0,1,0],horizontal:true,counterClockwise:true};
}
/** Every target the spinning blade passes through, both legs, once each. */
export function saberThrowHits({origin=[0,0,0],direction=[0,0,1],targets=[]}={}){
 const dir=norm([direction[0],0,direction[2]]);
 return targets.filter(t=>{const rel=sub(t.position||t,origin);const along=dot(rel,dir);
  if(along<0||along>FORCE.throwRangeM)return false;
  const perp=[rel[0]-dir[0]*along,rel[1],rel[2]-dir[2]*along];
  return len(perp)<=(t.radiusM??0.6)+FORCE.throwRadiusM;});
}
/** Up to five characters in front, nearest first, with impulse. */
export function forcePushTargets({origin=[0,0,0],direction=[0,0,1],targets=[]}={}){
 const dir=norm(direction);
 return targets.map(t=>{const rel=sub(t.position||t,origin);const d=len(rel);
   return {target:t,distanceM:d,angle:Math.acos(Math.max(-1,Math.min(1,dot(norm(rel),dir))))};})
  .filter(x=>x.distanceM<=FORCE.pushRangeM&&x.angle<=FORCE.pushConeRad)
  .sort((a,b)=>a.distanceM-b.distanceM).slice(0,FORCE.pushMaxTargets)
  .map(x=>({...x,impulse:[dir[0]*FORCE.pushImpulseMps,3,dir[2]*FORCE.pushImpulseMps]}));
}
/** Grip: target lifted off ground, choked for damage ticks. */
export function forceGripAt({ageMs=0,baseDamage=20}={}){
 const t=Math.max(0,Math.min(1,ageMs/FORCE.gripDurationMs));
 const lift=FORCE.gripLiftM*Math.sin(Math.min(1,t*1.15)*Math.PI*0.5)*(t>=1?0:1);
 const ticks=Math.min(FORCE.gripDurationMs/FORCE.gripTickMs,Math.floor(ageMs/FORCE.gripTickMs));
 return {liftM:ageMs>=FORCE.gripDurationMs?0:lift,choking:ageMs<FORCE.gripDurationMs,
  ticks,damage:Math.round(baseDamage*FORCE.gripDamageScalePerTick*ticks),done:ageMs>=FORCE.gripDurationMs};
}
export function forceProfileStamp(profile,kind){
 if(!profile)return profile;
 if(kind==='throw')return{...profile,range:FORCE.throwRangeM,cone:0.02,passThrough:true,maxTargets:Infinity,forceEffect:{kind,spin:'horizontal-ccw',returns:true}};
 if(kind==='push')return{...profile,range:FORCE.pushRangeM,cone:FORCE.pushConeRad,maxTargets:FORCE.pushMaxTargets,forceEffect:{kind,impulseMps:FORCE.pushImpulseMps}};
 if(kind==='grip')return{...profile,range:FORCE.gripRangeM,maxTargets:1,forceEffect:{kind,liftM:FORCE.gripLiftM,durationMs:FORCE.gripDurationMs,tickMs:FORCE.gripTickMs,choke:true}};
 return profile;
}
