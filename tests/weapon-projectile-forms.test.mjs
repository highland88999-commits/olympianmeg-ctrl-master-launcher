import test from 'node:test'; import assert from 'node:assert/strict';
import { WEAPON_FORM_CLASSES, weaponFormsFor, weaponPose, weaponClassFor } from '../lib/combat/weapon-forms.js';
import { PROJECTILE_WRAP_SPECS, projectileWrapSpec, GUN_PROJECTILE_KINDS, isGunProjectileKind } from '../lib/combat/projectile-wraps.js';
import { firingForClass, cgiForWeapon } from '../lib/weapons/cgi.js';
import { cameraPose, createCameraState, THIRD_HEIGHT_M } from '../lib/world/camera-law.js';
import fs from 'node:fs';
test('all weapon types have forms/poses',()=>{for(const c of WEAPON_FORM_CLASSES){assert.ok(weaponFormsFor(c).length>=3,c);assert.ok(weaponPose({weaponClass:c,ageS:.2}).form,c);}assert.equal(weaponClassFor({name:'War Axe',meta:{weaponClass:'blunt'}}),'axe');assert.equal(weaponPose({weaponClass:'axe',move:'heavy',ageS:.2}).form,'overhead-chop');});
test('projectile wraps every kind',()=>{for(const k of ['bullet','arrow','spear','bolt','blast','cannonball','firearm','bow','staff'])assert.ok(projectileWrapSpec(k).pattern,k);assert.ok(Object.keys(PROJECTILE_WRAP_SPECS).length>=12);});
test('bullet wrap is shiny flat reflective gold, no rifling',()=>{for(const k of ['bullet','firearm']){const s=projectileWrapSpec(k);assert.equal(s.pattern,'flat-gold',k);assert.equal(s.finish,'reflective-gold',k);assert.equal(s.base,'#d4af37',k);}});
test('camera vertical ratio restored, look user-owned',()=>{assert.ok(THIRD_HEIGHT_M>=2.6);const p=cameraPose({x:0,y:1.6,z:0},createCameraState({yaw:1}));assert.ok(p.position.y>2.2);});
test('paris/nyc single info/fire realm inside',()=>{const paris=fs.readFileSync(new URL('../app/paris/page.jsx',import.meta.url),'utf8');assert.ok(!paris.includes('<header'));assert.ok(paris.includes('info={infoContent}'));const atk=fs.readFileSync(new URL('../components/combat/AttackOrbCombat.jsx',import.meta.url),'utf8');assert.equal((atk.match(/>FIRE</g)||[]).length,1);});
test('bullets are light reflective: env map + lit metal slug',()=>{const w=fs.readFileSync(new URL('../lib/combat/projectile-wraps.js',import.meta.url),'utf8');assert.ok(w.includes('goldEnvTexture'));assert.ok(w.includes('EquirectangularReflectionMapping'));assert.ok(w.includes('material.envMap=env'));assert.ok(w.includes('metalness=1'));assert.ok(w.includes('buildGoldBulletMesh'));const c=fs.readFileSync(new URL('../lib/weapons/cgi.js',import.meta.url),'utf8');assert.ok(c.includes('buildGoldBulletMesh(THREE)'));});
test('ALL gun types shoot reflective metallic gold bullets',()=>{
 for(const k of GUN_PROJECTILE_KINDS){const s=projectileWrapSpec(k);assert.equal(s.pattern,'flat-gold',k);assert.equal(s.finish,'reflective-gold',k);assert.ok(isGunProjectileKind(k),k);}
 for(const k of ['rifle','smg','marksman','pistol','revolver','shotgun','sniper','minigun','blaster','native'])assert.ok(GUN_PROJECTILE_KINDS.includes(k),k);
 assert.equal(firingForClass('firearm').kind,'bullet');
 assert.equal(firingForClass('native').kind,'bullet');
 assert.equal(cgiForWeapon({id:'dutchman-pistol'}).firing.kind,'bullet');
 assert.equal(cgiForWeapon({id:'portal-gun',weaponClass:'firearm'}).firing.kind,'bolt'); // explicit non-bullet exception
 const hosts=['../app/enyo/page.jsx','../app/hawkins/engine.js','../components/earth2/Earth2World.jsx','../components/jupiter2/Jupiter2Scene.jsx','../app/kombat/engine.js','../app/kombat/brawl.js'];
 for(const h of hosts)assert.ok(fs.readFileSync(new URL(h,import.meta.url),'utf8').includes('buildGoldBulletMesh'),h);
 for(const h of ['../app/babel/gta-scene.js','../app/mega-city/gta-scene.js','../app/truman/gta-scene.js','../lib/neon-racer/cgi.js'])assert.ok(fs.readFileSync(new URL(h,import.meta.url),'utf8').includes('goldBulletMaterial'),h);
 for(const h of ['../components/babel/DuatCombat.jsx','../app/skyscraper/components/NexusEngine.jsx','../components/alien-predator/shared-scene.jsx'])assert.ok(fs.readFileSync(new URL(h,import.meta.url),'utf8').includes("applyProjectileWrap(THREE"),h);
});
