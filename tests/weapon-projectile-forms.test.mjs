import test from 'node:test'; import assert from 'node:assert/strict';
import { WEAPON_FORM_CLASSES, weaponFormsFor, weaponPose, weaponClassFor } from '../lib/combat/weapon-forms.js';
import { PROJECTILE_WRAP_SPECS, projectileWrapSpec } from '../lib/combat/projectile-wraps.js';
import { cameraPose, createCameraState, THIRD_HEIGHT_M } from '../lib/world/camera-law.js';
import fs from 'node:fs';
test('all weapon types have forms/poses',()=>{for(const c of WEAPON_FORM_CLASSES){assert.ok(weaponFormsFor(c).length>=3,c);assert.ok(weaponPose({weaponClass:c,ageS:.2}).form,c);}assert.equal(weaponClassFor({name:'War Axe',meta:{weaponClass:'blunt'}}),'axe');assert.equal(weaponPose({weaponClass:'axe',move:'heavy',ageS:.2}).form,'overhead-chop');});
test('projectile wraps every kind',()=>{for(const k of ['bullet','arrow','spear','bolt','blast','cannonball','firearm','bow','staff'])assert.ok(projectileWrapSpec(k).pattern,k);assert.ok(Object.keys(PROJECTILE_WRAP_SPECS).length>=12);});
test('camera vertical ratio restored, look user-owned',()=>{assert.ok(THIRD_HEIGHT_M>=2.6);const p=cameraPose({x:0,y:1.6,z:0},createCameraState({yaw:1}));assert.ok(p.position.y>2.2);});
test('paris/nyc single info/fire realm inside',()=>{const paris=fs.readFileSync(new URL('../app/paris/page.jsx',import.meta.url),'utf8');assert.ok(!paris.includes('<header'));assert.ok(paris.includes('info={infoContent}'));const atk=fs.readFileSync(new URL('../components/combat/AttackOrbCombat.jsx',import.meta.url),'utf8');assert.equal((atk.match(/>FIRE</g)||[]).length,1);});
