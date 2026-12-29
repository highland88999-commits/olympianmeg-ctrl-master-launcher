// Merlin Dec 27 2026 20:21 CST: gold pill = super-speed effect;
// character aura wears light-loop graphic, phasing sequence
// while running in super speed, same motion as tower wrap.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = new URL('..', import.meta.url).pathname;
const engine = readFileSync(join(ROOT,'app/skyscraper/components/NexusEngine.jsx'),'utf8');
const exterior = readFileSync(join(ROOT,'app/skyscraper/components/Exterior.jsx'),'utf8');
import { SUPER_SPEED_CHARGE_MS, SUPER_SPEED_MAX_ACTIVE_MS, collectSuperSpeed, activateSuperSpeed, superSpeedState, superSpeedAuraFlow, superSpeedAuraPose } from '../lib/powerups/superspeed.js';
describe('super-speed phasing aura',()=>{
  it('one load instance total across engine+exterior',()=>{
    const loads=(engine+exterior).match(/useVideoTexture\('\/media\/skyscraper\/light-loop-wrap\.mp4'/g)||[];
    assert.equal(loads.length,1);
    assert.ok(engine.includes('<Exterior towerWrapTex={lightLoopTex}'));
  });
  it('aura capsule + trail ghosts wear the graphic, gold pill gone',()=>{
    assert.ok(engine.includes('material={auraMat}'));
    assert.ok(engine.includes('material={trailMats[i]}'));
    assert.ok(!engine.includes('color="#ffd76a" transparent opacity={0.30'));
    assert.ok((engine.match(/MirroredRepeatWrapping/g)||[]).length>=4);
  });
  it('aura flows out at height, phases back in on stopping (Dec 28 late)',()=>{
    // Running = power on AND moving; standing still is stopping.
    assert.ok(engine.includes('const superRunning = speedMult > 2'));
    assert.ok(engine.includes('Math.hypot(joy.x || 0, joy.y || 0) > 0.12'));
    assert.ok(engine.includes('auraFlowRef.current = superSpeedAuraFlow(auraFlowRef.current, superRunning, dt)'));
    assert.ok(engine.includes('auraRef.current.visible = pose.visible'));
    assert.ok(!engine.includes('visible = phasing')); // no pop-in/out
    assert.ok(engine.includes('pose.scaleY')); // grows to full height
    assert.ok(engine.includes('auraMat.map.offset.set')); // wrap streams
    // Envelope law: out in ~0.45 s, back in ~0.6 s, clamped.
    let f=0; for(let i=0;i<45;i++) f=superSpeedAuraFlow(f,true,0.01);
    assert.ok(f>0.99);
    for(let i=0;i<60;i++) f=superSpeedAuraFlow(f,false,0.01);
    assert.equal(f,0);
    assert.equal(superSpeedAuraFlow(0.5,true,10),1);
    assert.equal(superSpeedAuraFlow(0.5,false,10),0);
    const inside=superSpeedAuraPose(0), out=superSpeedAuraPose(1), mid=superSpeedAuraPose(0.5);
    assert.equal(inside.visible,false); assert.equal(out.visible,true);
    assert.ok(inside.scaleY<mid.scaleY && mid.scaleY<out.scaleY);
    assert.equal(out.scaleY,1); assert.equal(out.scaleXZ,1); assert.equal(out.opacity,1);
  });
  it('one orb good for ten minutes, time still stacks (Dec 28 late)',()=>{
    assert.equal(SUPER_SPEED_CHARGE_MS,600000);
    let items=[]; items=collectSuperSpeed(items); items=activateSuperSpeed(items);
    assert.equal(superSpeedState(items).activeMs,600000);
    items=collectSuperSpeed(items); items=collectSuperSpeed(items);
    items=activateSuperSpeed(items); items=activateSuperSpeed(items);
    assert.equal(superSpeedState(items).activeMs,1800000); // three orbs, thirty minutes
    assert.equal(SUPER_SPEED_MAX_ACTIVE_MS,6000000); // derived 10-orb cap
  });
});
