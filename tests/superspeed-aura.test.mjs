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
  it('phasing only while running super speed, pulse motion',()=>{
    assert.ok(engine.includes("const phasing = speedMult > 2 && animState === 'FREE_ROAM'"));
    assert.ok(engine.includes('auraMat.opacity = 0.38 + pulse * 0.18'));
    assert.ok(engine.includes('auraRef.current.visible = phasing'));
  });
});
