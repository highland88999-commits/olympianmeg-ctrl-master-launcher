// Umbrella button cutscene + diamond points + global leaderboard law.
// Merlin Dec 29: terrified -> straight face -> hand slam -> alarming
// red flashing light -> EXIT THE BUILDING sign. Diamonds (the horn
// drops) spruce up points on collect. Leaderboard shows after the
// mode finishes (everyone active at the press dead 5 times).
export const DIAMOND_POINTS = 25; // derived, Merlin to ratify
export const CUTSCENE_MS = 3400; // derived
export function cutscenePhase(elapsedMs){
  const t=Math.max(0,Number(elapsedMs)||0);
  if(t<900) return {phase:'terrified',face:'terrified',alarm:false,exitSign:false,slam:0};
  if(t<1600) return {phase:'straight-face',face:'straight',alarm:false,exitSign:false,slam:0};
  if(t<2100) return {phase:'slam',face:'straight',alarm:false,exitSign:false,slam:(t-1600)/500};
  if(t<CUTSCENE_MS) return {phase:'alarm',face:'straight',alarm:true,exitSign:true,slam:1,
    alarmOn:Math.floor((t-2100)/220)%2===0};
  return {phase:'done',face:'straight',alarm:false,exitSign:true,slam:1};
}
export function sanitizeScore(s){
  if(!s||typeof s!=='object') return null;
  const n=(v,max)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
  const points=n(s.points,10000000); if(points<=0 && n(s.kills,100000)<=0) return null;
  return {points,kills:n(s.kills,100000),wave:Math.max(1,n(s.wave,10000)),
    deaths:n(s.deaths,1000),diamonds:n(s.diamonds,100000),
    name:String(s.name||'Runner').slice(0,40)||'Runner'};
}
export function rankLeaderboard(rows,limit=10){
  return (Array.isArray(rows)?rows:[]).map(sanitizeScore).filter(Boolean)
    .sort((a,b)=>b.points-a.points||b.kills-a.kills||b.wave-a.wave)
    .slice(0,Math.max(1,Math.min(50,limit))).map((r,i)=>({rank:i+1,...r}));
}
export function bestScore(prev,next){
  const a=sanitizeScore(prev),b=sanitizeScore(next); if(!b) return a; if(!a) return b;
  return b.points>a.points?b:a;
}
