// Elemental orbs shoot from the head of the staff itself
// (Merlin Dec 28 2026 late).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { staffOrbShotOrigin, staffOrbShotPoint } from '../lib/combat/staff-orb.js';
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
const head=[1.2,2.3,-4.5], muzzle=[0,1.4,0];
ok(JSON.stringify(staffOrbShotOrigin(head,muzzle))===JSON.stringify(head),'staff head is the source');
ok(staffOrbShotOrigin(null,muzzle)===muzzle,'no head yet = muzzle fallback, shot never lost');
ok(staffOrbShotOrigin([NaN,1,2],muzzle)===muzzle,'junk head = fallback');
ok(staffOrbShotOrigin([1,2],muzzle)===muzzle,'short head = fallback');
ok(JSON.stringify(staffOrbShotPoint(head,[11.2,2.3,-4.5],0))===JSON.stringify(head),'t0 = at the staff head');
ok(JSON.stringify(staffOrbShotPoint(head,[11.2,4.3,-4.5],1))===JSON.stringify([11.2,4.3,-4.5]),'t1 = target');
ok(staffOrbShotPoint(head,[11.2,2.3,-4.5],0.5)[0]===6.2,'midpoint travels');
ok(staffOrbShotPoint(head,[11.2,2.3,-4.5],9)[0]===11.2,'t clamps');
const page=readFileSync(new URL('../app/skyscraper/page.jsx',import.meta.url),'utf8');
const eng=readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx',import.meta.url),'utf8');
ok(page.includes('staffOrbShotOrigin(es.staffHead'),'page fires from published staff head');
ok(eng.includes('engineStateRef.current.staffHead = staffHeadWorld'),'engine publishes head every frame');
ok(eng.includes("c.name === 'staff-orb-slot'"),'head = seated orb slot itself');
ok(eng.includes('<StaffOrbProjectile fx={fx} />'),'orb in flight rendered');
ok(page.includes('orb: staffOrbShot'),'miss shoots the orb too');
console.log(`staff-orb-source ${n} checks pass`);
