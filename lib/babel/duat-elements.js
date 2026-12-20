// Elemental mage-staff orbs (Merlin, Dec 20 2026): short staff, actual
// visible projectiles, each orb charged with lightning arcs around its core.
export const STAFF_ELEMENTS = Object.freeze({
  fire: { key:'fire', name:'Fire', core:'#ff7a1a', glow:'#ffd23c', arc:'#fff3b0', effect:'burn', blurb:'Burns over time' },
  ice: { key:'ice', name:'Ice', core:'#59d8ff', glow:'#b8f4ff', arc:'#ffffff', effect:'slow', blurb:'Slows the army' },
  lightning: { key:'lightning', name:'Lightning', core:'#ffe93c', glow:'#fff7ae', arc:'#ffffff', effect:'chain', blurb:'Chains to neighbours' },
  void: { key:'void', name:'Void', core:'#9b5cff', glow:'#d8b4ff', arc:'#f0e6ff', effect:'pull', blurb:'Pulls enemies in' },
});
export const STAFF_ELEMENT_KEYS = Object.keys(STAFF_ELEMENTS);
export function elementSpec(key){ return STAFF_ELEMENTS[key] || STAFF_ELEMENTS.fire; }
export function nextElement(key){
  const i = STAFF_ELEMENT_KEYS.indexOf(key);
  return STAFF_ELEMENT_KEYS[(i+1+STAFF_ELEMENT_KEYS.length)%STAFF_ELEMENT_KEYS.length];
}
// Pure pointer-stick state: a lost pointerup/cancel can never leave a
// stuck vector. Any release/cancel/blur/buttons=0 move resets to centre.
export function stickVector(dx,dy,radius){
  const len=Math.hypot(dx,dy); if(!len||!radius) return {x:0,y:0,knobX:0,knobY:0};
  const s=len>radius?radius/len:1, kx=dx*s, ky=dy*s;
  return {x:kx/radius,y:ky/radius,knobX:kx,knobY:ky};
}
export function stickShouldReset(eventType, buttons){
  return ['pointerup','pointercancel','lostpointercapture','blur','visibilitychange','contextmenu'].includes(eventType)
    || (eventType==='pointermove' && buttons===0);
}
// Axis-separated slide: try x, then z, rejecting moves that enter a
// collider — the walker slides along pyramid/tower faces, never inside.
export function slideMove(pos,next,colliders,pushOut){
  const inside=(p)=>colliders.some(c=>Math.hypot(p.x-c.x,p.z-c.z)<c.r-0.001);
  let p={x:next.x,z:pos.z}; if(inside(p)) p={x:pos.x,z:pos.z};
  p={x:p.x,z:next.z}; if(inside(p)) p={x:p.x,z:pos.z};
  return pushOut(p,colliders);
}
export function attackerBearing(player,yaw,from){
  if(!from) return 0;
  const dx=from.x-player.x, dz=from.z-player.z;
  const yawTo=Math.atan2(-dx,-dz); let d=yawTo-yaw;
  d=Math.atan2(Math.sin(d),Math.cos(d)); return d;
}
