// lib/skyscraper/tunnel.js — rideable rising tunnels (Merlin Dec 20 2026).
// The neon tunnels were scenery: a tube the bike raycast against and
// fell off. Now they are a ride: approach through the centre lane and
// you ride INSIDE the tube; approach offset / mount on the shell and
// you ride the OUTSIDE surface. Pure math, no three — the engine
// places the bike from these frames, tests prove the path.
export const TUNNEL_RADIUS = 16;
export const TUNNEL_POINTS = [
  [0, 0, 0], [0, 4, 180], [60, 60, 380], [150, 150, 450],
  [450, 300, 450], [600, 150, 300], [600, 0, -100],
]; // gentler rise: old curve dipped axis 11 m underground mid-run
// World anchors of the two tubes (Exterior.jsx mounts them there).
export const TUNNELS = [
  { id: 'surface', origin: [300, -479.9, -200], color: '#00ffff' },
  { id: 'underworld', origin: [-300, -550, 200], color: '#ff0000' },
];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2])||1;
const norm=a=>mul(a,1/len(a));
// Catmull-Rom through TUNNEL_POINTS (same curve TubeGeometry draws).
export function tunnelPoint(u){
  const pts=TUNNEL_POINTS, n=pts.length-1;
  const f=Math.max(0,Math.min(1,u))*n, i=Math.min(n-1,Math.floor(f)), t=f-i;
  const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(n,i+2)];
  const out=[0,0,0];
  for(let k=0;k<3;k++){
    out[k]=0.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t*t*t);
  }
  return out;
}
export function tunnelTangent(u){
  const e=0.0015;
  return norm(sub(tunnelPoint(Math.min(1,u+e)),tunnelPoint(Math.max(0,u-e))));
}
let _length=null;
export function tunnelLength(){
  if(_length) return _length;
  let total=0, prev=tunnelPoint(0);
  for(let i=1;i<=400;i++){const p=tunnelPoint(i/400);total+=len(sub(p,prev));prev=p;}
  _length=total; return total;
}
// Frame at u: axis point, tangent, side, and the radial "up" the
// rider stands on. Inside: up points from floor toward axis.
// Outside: up points away from axis (riding the shell's top).
export function tunnelFrame(u, mode, lateral=0){
  const axis=tunnelPoint(u), tangent=tunnelTangent(u);
  let side=cross(tangent,[0,1,0]);
  if(len(side)<0.05) side=[1,0,0]; side=norm(side);
  const radial=cross(side,tangent); // ~world-up when tangent is flat
  const up = mode==='inside' ? radial : radial;
  // Inside deck runs through the tube centre at ground level: the
  // tube axis sits ON the ground (origin y = ground), so the old
  // floor at -(radius-1.2) teleported the rider 14 m underground
  // on capture — inside never worked (Merlin phone verdict).
  const floorOffset = mode==='inside' ? -0.6 : (TUNNEL_RADIUS+0.6);
  // Lateral rides around the shell: angle from the floor/top line.
  const maxLat = mode==='inside' ? 10 : 9;
  const lat=Math.max(-maxLat,Math.min(maxLat,lateral));
  const ang=lat/TUNNEL_RADIUS;
  const dir=add(mul(radial,Math.cos(ang)),mul(side,Math.sin(ang)));
  const pos=add(axis,mul(dir,floorOffset));
  const riderUp = dir; // inside: floor->axis; outside: axis->shell top
  return {axis,tangent,side,radial,up:riderUp,pos,lateral:lat};
}
// Capture test: near the tube and travelling along it. Mount /
// approach position decides the surface: inside the shell radius
// (centre lane) = inside; on/near the shell = outside.
export function tunnelCapture(worldPos, heading){
  const h=norm(heading);
  for(const t of TUNNELS){
    const local=sub(worldPos,t.origin);
    // Entrance funnel: a wide centre lane on the ground before the
    // mouth guides you INSIDE — no pixel-perfect line needed.
    if(local[2]>-48 && local[2]<24 && Math.abs(local[0])<=15 &&
       Math.abs(local[1])<=6 && Math.abs(h[2])>0.35){
      // direction = travel along the tube (+1 in, -1 backing
      // out). The engine captures entry only: backing out rides
      // the deck ground ray, and a direction-blind capture at
      // u~0 exited 'start' instantly then re-captured on a
      // cooldown loop against the steep deck (Merlin Dec 21).
      return {tunnel:t.id,origin:t.origin,u:Math.max(0,local[2])/tunnelLength(),
        mode:'inside',distance:Math.hypot(local[0],local[1]),
        direction:Math.sign(h[2])||1,
        lateral:Math.max(-10,Math.min(10,local[0]))};
    }
    // nearest sample on the curve
    let bestU=0,bestD=1e9;
    for(let i=0;i<=200;i++){const u=i/200;const d=len(sub(local,tunnelPoint(u)));if(d<bestD){bestD=d;bestU=u;}}
    if(bestD>TUNNEL_RADIUS+7) continue;
    const tangent=tunnelTangent(bestU);
    const along=dot(h,tangent);
    if(Math.abs(along)<0.4) continue;
    const mode = bestD < TUNNEL_RADIUS-1.5 ? 'inside' : 'outside';
    return {tunnel:t.id,origin:t.origin,u:bestU,mode,distance:bestD,
      direction:Math.sign(along)||1};
  }
  return null;
}
// Advance one step. Gravity: climbing bleeds speed, descending
// feeds it; throttle holds a floor so the ride never stalls dead
// on the rise. Returns next u/speed, or exit at either end.
// Capture is allowed travelling EITHER way through the tube
// (Merlin Dec 28 footage: tunnel under the city still blocked
// him) — entering from the far mouth heading back along the
// tube is a real entry, not a backing-out. The only refused
// captures are the two exit loops: backing out of the start
// mouth (direction -1 at u~0, the Dec 21 cooldown loop) and
// riding out of the far mouth (direction +1 at u~1).
export function tunnelCaptureAllowed(cap){
  if(!cap) return false;
  return cap.direction>0 ? cap.u<0.98 : cap.u>0.02;
}
export function tunnelStep(state, dt, throttle=1){
  // Throttle is RIDER-relative (Merlin Dec 29 footage: tubes
  // stopping him, stick pushed, barely moving): +1 = stick up
  // = drive the way the rider faces, whichever way along the
  // tube that is. The old law treated throttle as tube-signed,
  // so on a reverse ride (entered from the far mouth) stick-up
  // BRAKED the ride to a creep and then drove him backwards
  // against his facing. Work in ride-relative speed: gravity
  // sign flips with direction, cruise floor 16 in the facing
  // direction, stick-down brakes/reverses to -28 relative.
  const dir = state.direction<0 ? -1 : 1;
  const tangent=tunnelTangent(state.u);
  let rel = state.speed*dir - 24*tangent[1]*dir*dt + throttle*21*dt;
  rel = Math.max(throttle>0?16:-28, Math.min(96, rel));
  const speed = rel*dir;
  const u=state.u + (speed*dt)/tunnelLength();
  if(u>=1 && speed>0) return {...state,u:1,speed,exit:'end'};
  if(u<=0 && speed<0) return {...state,u:0,speed,exit:'start'};
  return {...state,u:Math.max(0,Math.min(1,u)),speed,exit:null};
}

// ── Floor/ceiling sheet holes (Merlin Dec 28 footage: the
// tunnel under the city still blocked him + error glitch).
// The city floor plane (y=-480) and the underworld ceiling
// plane (y=-480.05) are 4000 m sheets with no openings: where
// a tube pierces that level the sheet sliced straight across
// the tunnel interior — a solid-looking wall/floor at deck
// height (surface mouth: the sheet sat 1-2 m over the deck
// for the first ~125 m; underworld: across the tube at both
// crossings). These polygons are the tube's footprint where
// the plane cuts it (chord width at that height + margin),
// so Exterior can cut real openings in both sheets. Pure XZ
// polygons in world coords; the tube itself is untouched.
export function tunnelSheetHoles(planeY){
  const holes=[];
  for(const t of TUNNELS){
    let run=[];
    const flush=()=>{
      if(run.length>1){
        const left=run.map(r=>r[0]), right=run.map(r=>r[1]).reverse();
        holes.push([...left,...right]);
      }
      run=[];
    };
    for(let i=0;i<=400;i++){
      const u=i/400, p=tunnelPoint(u), dy=(t.origin[1]+p[1])-planeY;
      if(Math.abs(dy)>=TUNNEL_RADIUS+1){ flush(); continue; }
      const tan=tunnelTangent(u);
      let sx=-tan[2], sz=tan[0];
      const sl=Math.hypot(sx,sz);
      if(sl<0.05){ sx=1; sz=0; } else { sx/=sl; sz/=sl; }
      const half=Math.sqrt(Math.max(0,TUNNEL_RADIUS*TUNNEL_RADIUS-dy*dy))+0.75;
      const cx=t.origin[0]+p[0], cz=t.origin[2]+p[2];
      run.push([[cx+sx*half,cz+sz*half],[cx-sx*half,cz-sz*half]]);
    }
    flush();
  }
  return holes;
}
export function tunnelSheetHoleBounds(planeY){
  return tunnelSheetHoles(planeY).map(poly=>({
    x0:Math.min(...poly.map(p=>p[0])), x1:Math.max(...poly.map(p=>p[0])),
    z0:Math.min(...poly.map(p=>p[1])), z1:Math.max(...poly.map(p=>p[1])),
  }));
}
export function pointInPolygon(x,z,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,zi]=poly[i], [xj,zj]=poly[j];
    if(((zi>z)!==(zj>z)) && x < (xj-xi)*(z-zi)/(zj-zi)+xi) inside=!inside;
  }
  return inside;
}
