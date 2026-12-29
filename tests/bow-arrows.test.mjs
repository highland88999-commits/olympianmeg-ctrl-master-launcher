import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { arrowFxLaw, arrowPoint, arrowOrientation, ARROW_SPEED_MPS } from '../lib/combat/weapon-fire.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
// law
ok(ARROW_SPEED_MPS===55,'speed');
ok(arrowFxLaw(11).durationMs===200,'11m 200ms');
ok(arrowFxLaw(1).durationMs===120,'clamp low');
ok(arrowFxLaw(100).durationMs===420,'clamp fx life');
// flight straight bowstring->aim, monotonic, lands exact
const from=[1,1.4,2], to=[1,2.4,-18], law=arrowFxLaw(20);
assert.deepEqual(arrowPoint(from,to,0,law),from); n++;
assert.deepEqual(arrowPoint(from,to,law.durationMs,law),to); n++;
const mid=arrowPoint(from,to,law.durationMs/2,law);
ok(Math.abs(mid[1]-1.9)<1e-9 && Math.abs(mid[2]+8)<1e-9,'midpoint straight aim line');
// orientation nose on flight line all quadrants + pitch up/down
for(const t of [[0,1,-10],[10,1,0],[0,1,10],[-10,1,0],[5,6,-5],[5,-4,-5]]){
  const o=arrowOrientation([0,1,0],t);
  const d=[-Math.sin(o.yaw)*Math.cos(o.pitch),Math.sin(o.pitch),-Math.cos(o.yaw)*Math.cos(o.pitch)];
  const v=[t[0],t[1]-1,t[2]]; const L=Math.hypot(...v);
  ok(Math.hypot(d[0]-v[0]/L,d[1]-v[1]/L,d[2]-v[2]/L)<1e-9,'nose on line '+t);
}
// wiring pins
const page=readFileSync(new URL('../app/skyscraper/page.jsx',import.meta.url),'utf8');
const eng=readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx',import.meta.url),'utf8');
ok((page.match(/arrow: handling\.weaponClass === 'bow'/g)||[]).length>=4,'arrow flag hit/miss/statue/dragon');
ok(eng.includes('function ArrowProjectile'),'arrow projectile exists');
ok(eng.includes('{fx.arrow && fx.from && fx.to && <ArrowProjectile fx={fx} />}'),'arrow mounted');
ok(eng.includes('name="nocked-arrow"'),'nocked arrow on string');
ok(eng.includes('fx.arrow ? 0.006'),'hairline trail not boom beam');
console.log('bow-arrows',n,'pass');
