// Bullet/projectile wraps: procedural mirrored graphics, every kind.
export const PROJECTILE_WRAP_SPECS = Object.freeze({
 bullet:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'}, firearm:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 // ALL gun types shoot bullets (Merlin, Dec 22): native street
 // blaster, blasters and every firearm subtype resolve to the same
 // reflective metallic-gold slug. Portal gun keeps its energy bolt
 // by id (lib/weapons/cgi.js) — it is explicitly not a bullet gun.
 native:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 blaster:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 pistol:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 revolver:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 rifle:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 smg:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 marksman:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 sniper:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 shotgun:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 minigun:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'reflective-gold'},
 bolt:{label:'Energy bolt',base:'#062a33',accent:'#67e8f9',pattern:'chevrons'},
 arrow:{label:'Arrow',base:'#2d1d0d',accent:'#b8e986',pattern:'fletching'}, bow:{label:'Arrow',base:'#2d1d0d',accent:'#b8e986',pattern:'fletching'},
 spear:{label:'Spear',base:'#22262c',accent:'#d7e2e8',pattern:'bands'}, blast:{label:'Blast',base:'#331106',accent:'#ff7a3c',pattern:'burst'},
 cannonball:{label:'Cannonball',base:'#111318',accent:'#ffb02a',pattern:'rivets'}, cannon:{label:'Cannonball',base:'#111318',accent:'#ffb02a',pattern:'rivets'},
 staff:{label:'Staff bolt',base:'#241033',accent:'#c084fc',pattern:'runes'}, saber:{label:'Saber arc',base:'#062a33',accent:'#67e8f9',pattern:'chevrons'},
 'elemental-orb':{label:'Elemental orb',base:'#241033',accent:'#c084fc',pattern:'runes'},
 blade:{label:'Blade arc',base:'#22262c',accent:'#ffffff',pattern:'bands'}, blunt:{label:'Blunt arc',base:'#331d06',accent:'#ffb02a',pattern:'rivets'},
 cane:{label:'Cane arc',base:'#2d2112',accent:'#ffe9c4',pattern:'bands'}, axe:{label:'Axe arc',base:'#24160c',accent:'#ff9a3c',pattern:'chevrons'},
});
export function projectileWrapSpec(kind){return PROJECTILE_WRAP_SPECS[kind]||PROJECTILE_WRAP_SPECS.blast;}
export const GUN_PROJECTILE_KINDS=Object.freeze(['bullet','firearm','native','blaster','pistol','revolver','rifle','smg','marksman','sniper','shotgun','minigun']);
export function isGunProjectileKind(kind){return GUN_PROJECTILE_KINDS.includes(kind);}
const cache=new Map();
export function projectileWrapTexture(THREE,kind){
 if(!THREE||typeof document==='undefined')return null;
 const spec=projectileWrapSpec(kind); if(cache.has(spec.pattern+spec.accent))return cache.get(spec.pattern+spec.accent);
 try{const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
 if(spec.pattern==='flat-gold'){const g=x.createLinearGradient(0,0,128,0);
  g.addColorStop(0,'#8a5a13');g.addColorStop(.2,'#d4af37');g.addColorStop(.38,'#fff3b0');
  g.addColorStop(.5,'#f6d365');g.addColorStop(.62,'#fff3b0');g.addColorStop(.8,'#d4af37');g.addColorStop(1,'#8a5a13');
  x.fillStyle=g;x.fillRect(0,0,128,128);}
 else{x.fillStyle=spec.base;x.fillRect(0,0,128,128);x.strokeStyle=spec.accent;x.fillStyle=spec.accent;x.lineWidth=5;
 for(let i=-2;i<8;i++){const p=i*24;x.beginPath();
  if(spec.pattern==='chevrons'){x.moveTo(p,96);x.lineTo(p+16,64);x.lineTo(p,32);}
  else if(spec.pattern==='burst'){x.moveTo(64,64);x.lineTo(p,0);x.moveTo(64,64);x.lineTo(p,128);}
  else if(spec.pattern==='fletching'){x.moveTo(p,112);x.lineTo(p+18,64);x.lineTo(p,16);}
  else if(spec.pattern==='runes'){x.moveTo(p,24);x.lineTo(p,104);x.lineTo(p+14,72);}
  else{x.moveTo(p,128);x.lineTo(p+32,0);}x.stroke();}
 x.globalAlpha=.9;x.fillRect(0,60,128,8);x.globalAlpha=1;}
 const tex=new THREE.CanvasTexture(cv);tex.wrapS=tex.wrapT=THREE.MirroredRepeatWrapping;tex.repeat.set(2,1);tex.colorSpace=THREE.SRGBColorSpace;
 cache.set(spec.pattern+spec.accent,tex);return tex;}catch{return null;}
}

// Light-reflective gold (Merlin, Dec 22): most realms carry no
// scene.environment, so polished metal would reflect black. The bullet
// carries its own tiny reflected world — sky, horizon band, one bright
// sun blob — as an equirect env map; the sun blob is the glint that
// sweeps the slug as it flies and turns.
let goldEnv=null;
export function goldEnvTexture(THREE){
 if(!THREE||typeof document==='undefined')return null;
 if(goldEnv)return goldEnv;
 try{const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');
 const g=x.createLinearGradient(0,0,0,128);
 g.addColorStop(0,'#2b3a55');g.addColorStop(.42,'#8fb6d9');g.addColorStop(.5,'#fff6d8');
 g.addColorStop(.56,'#caa25a');g.addColorStop(1,'#241708');
 x.fillStyle=g;x.fillRect(0,0,256,128);
 const sun=x.createRadialGradient(70,44,2,70,44,34);
 sun.addColorStop(0,'#ffffff');sun.addColorStop(.25,'#fff3b0');sun.addColorStop(1,'rgba(255,243,176,0)');
 x.fillStyle=sun;x.fillRect(0,0,256,128);
 const fill=x.createRadialGradient(196,58,2,196,58,26);
 fill.addColorStop(0,'rgba(190,220,255,.9)');fill.addColorStop(1,'rgba(190,220,255,0)');
 x.fillStyle=fill;x.fillRect(0,0,256,128);
 const tex=new THREE.CanvasTexture(cv);tex.mapping=THREE.EquirectangularReflectionMapping;
 tex.colorSpace=THREE.SRGBColorSpace;goldEnv=tex;return tex;}catch{return null;}
}
export function applyProjectileWrap(THREE,material,kind){const tex=projectileWrapTexture(THREE,kind);const spec=projectileWrapSpec(kind);
 if(material&&tex){material.map=tex;
  if(spec.finish==='reflective-gold'){if(material.color&&material.color.set)material.color.set('#ffffff');
   if('metalness' in material){material.metalness=1;material.roughness=.08;material.envMapIntensity=2.4;
    const env=goldEnvTexture(THREE);if(env)material.envMap=env;
    if('clearcoat' in material){material.clearcoat=1;material.clearcoatRoughness=.06;}}
   if(material.emissive&&material.emissive.set){material.emissive.set('#7a5200');material.emissiveIntensity=.18;}}
  material.needsUpdate=true;}return material;}

// Shared reflective metallic-gold bullet (Merlin, Dec 22): flat deep
// gold surface wrap, lit polished metal, env-map glint. Every gun
// host builds its slug through here so no gun fires a basic streak.
export function goldBulletMaterial(THREE,opts={}){
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.08,fog:false,transparent:!!opts.transparent,opacity:opts.opacity??1});
 return applyProjectileWrap(THREE,mat,'bullet');
}
export function buildGoldBulletMesh(THREE,opts={}){
 const radius=opts.radius??0.03,length=opts.length??0.55;
 const slug=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,12),goldBulletMaterial(THREE,opts));
 slug.rotation.x=Math.PI/2;slug.name='gold-bullet';return slug;
}

// Elemental orbs (Merlin, Dec 23 2026): a wizard's staff shoots
// orbs wearing their multiverse-orb element — one wrap spec per
// element, colours mirroring ATTUNEMENT_DEFS (tests pin them
// together), mirrored in every edge like every wrap.
export const ELEMENTAL_ORB_WRAP_SPECS = Object.freeze({
 acid:{label:'Acid orb',base:'#1d2b08',accent:'#8fd43a',pattern:'burst'},
 fire:{label:'Fire orb',base:'#331106',accent:'#ff6a22',pattern:'burst'},
 lightning:{label:'Lightning orb',base:'#2b2606',accent:'#ffe14d',pattern:'chevrons'},
 poison:{label:'Poison orb',base:'#22082b',accent:'#c06ae0',pattern:'runes'},
 shadow:{label:'Shadow orb',base:'#0c0c12',accent:'#8a8a9a',pattern:'chevrons'},
 sand:{label:'Sand orb',base:'#2b2110',accent:'#e8c87a',pattern:'bands'},
 frost:{label:'Frost orb',base:'#0a2430',accent:'#9fd8e8',pattern:'fletching'},
});
export function elementalOrbWrapSpec(element){
 return ELEMENTAL_ORB_WRAP_SPECS[element]||PROJECTILE_WRAP_SPECS['elemental-orb'];
}
export function buildElementalOrbMesh(THREE,element,opts={}){
 const spec=elementalOrbWrapSpec(element);
 const radius=opts.radius??0.22;
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:new THREE.Color(spec.accent),emissiveIntensity:.85,roughness:.25,metalness:.1,fog:false,transparent:!!opts.transparent,opacity:opts.opacity??1});
 // Mirrored wrap in the element's own graphic (runes/burst/etc).
 const key='orb:'+spec.pattern+spec.accent;
 if(typeof document!=='undefined'){
  if(!cache.has(key)){
   try{const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
   x.fillStyle=spec.base;x.fillRect(0,0,128,128);x.strokeStyle=spec.accent;x.fillStyle=spec.accent;x.lineWidth=5;
   for(let i=-2;i<8;i++){const p=i*24;x.beginPath();
    if(spec.pattern==='chevrons'){x.moveTo(p,96);x.lineTo(p+16,64);x.lineTo(p,32);}
    else if(spec.pattern==='burst'){x.moveTo(64,64);x.lineTo(p,0);x.moveTo(64,64);x.lineTo(p,128);}
    else if(spec.pattern==='fletching'){x.moveTo(p,112);x.lineTo(p+18,64);x.lineTo(p,16);}
    else if(spec.pattern==='runes'){x.moveTo(p,24);x.lineTo(p,104);x.lineTo(p+14,72);}
    else{x.moveTo(p,128);x.lineTo(p+32,0);}x.stroke();}
   x.globalAlpha=.9;x.fillRect(0,60,128,8);x.globalAlpha=1;
   const tex=new THREE.CanvasTexture(cv);tex.wrapS=tex.wrapT=THREE.MirroredRepeatWrapping;tex.repeat.set(2,1);tex.colorSpace=THREE.SRGBColorSpace;
   cache.set(key,tex);}catch{/* emissive orb stands, never a hole */}
  }
  if(cache.has(key)){mat.map=cache.get(key);mat.emissiveMap=cache.get(key);mat.needsUpdate=true;}
 }
 const orb=new THREE.Mesh(new THREE.SphereGeometry(radius,20,14),mat);
 orb.name='elemental-orb-'+(element||'unknown');
 return orb;
}

export function buildGoldBulletTracer(THREE,from,to){
 const a=new THREE.Vector3(from.x,from.y,from.z),b=new THREE.Vector3(to.x,to.y,to.z);
 const dir=new THREE.Vector3().subVectors(b,a),len=Math.max(dir.length(),.1),unit=dir.clone().normalize();
 const group=new THREE.Group();group.name='gold-bullet-tracer';
 const trail=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,len),new THREE.MeshBasicMaterial({color:0xffd97a,transparent:true,opacity:.5,depthWrite:false}));
 trail.position.copy(a).addScaledVector(dir,.5);
 trail.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),unit);
 const slug=buildGoldBulletMesh(THREE,{radius:.04,length:.55,transparent:true});
 slug.position.copy(b).addScaledVector(unit,-.27);
 slug.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),unit);
 group.add(trail,slug);return group;
}
