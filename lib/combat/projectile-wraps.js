// Bullet/projectile wraps: procedural mirrored graphics, every kind.
export const PROJECTILE_WRAP_SPECS = Object.freeze({
 bullet:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'shiny-gold'}, firearm:{label:'Bullet',base:'#d4af37',accent:'#fff3b0',pattern:'flat-gold',finish:'shiny-gold'},
 native:{label:'Blaster bolt',base:'#062a33',accent:'#67e8f9',pattern:'chevrons'}, bolt:{label:'Energy bolt',base:'#062a33',accent:'#67e8f9',pattern:'chevrons'},
 arrow:{label:'Arrow',base:'#2d1d0d',accent:'#b8e986',pattern:'fletching'}, bow:{label:'Arrow',base:'#2d1d0d',accent:'#b8e986',pattern:'fletching'},
 spear:{label:'Spear',base:'#22262c',accent:'#d7e2e8',pattern:'bands'}, blast:{label:'Blast',base:'#331106',accent:'#ff7a3c',pattern:'burst'},
 cannonball:{label:'Cannonball',base:'#111318',accent:'#ffb02a',pattern:'rivets'}, cannon:{label:'Cannonball',base:'#111318',accent:'#ffb02a',pattern:'rivets'},
 staff:{label:'Staff bolt',base:'#241033',accent:'#c084fc',pattern:'runes'}, saber:{label:'Saber arc',base:'#062a33',accent:'#67e8f9',pattern:'chevrons'},
 blade:{label:'Blade arc',base:'#22262c',accent:'#ffffff',pattern:'bands'}, blunt:{label:'Blunt arc',base:'#331d06',accent:'#ffb02a',pattern:'rivets'},
 cane:{label:'Cane arc',base:'#2d2112',accent:'#ffe9c4',pattern:'bands'}, axe:{label:'Axe arc',base:'#24160c',accent:'#ff9a3c',pattern:'chevrons'},
});
export function projectileWrapSpec(kind){return PROJECTILE_WRAP_SPECS[kind]||PROJECTILE_WRAP_SPECS.blast;}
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
export function applyProjectileWrap(THREE,material,kind){const tex=projectileWrapTexture(THREE,kind);const spec=projectileWrapSpec(kind);
 if(material&&tex){material.map=tex;
  if(spec.finish==='shiny-gold'){if(material.color&&material.color.set)material.color.set('#ffffff');
   if('metalness' in material){material.metalness=.9;material.roughness=.18;material.envMapIntensity=1.5;}
   if(material.emissive&&material.emissive.set){material.emissive.set('#7a5200');material.emissiveIntensity=.35;}}
  material.needsUpdate=true;}return material;}
