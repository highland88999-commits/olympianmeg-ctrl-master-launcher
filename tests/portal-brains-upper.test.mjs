// Old upper-level portals removed (Merlin Dec 28 2026 18:16:
// "old portal brains still living in the upper level").
// The Descension ring + sky-drop ring, halos, sparkles and
// drop logic are gone from the cloud level; the entrance
// mirrors the lobby clean. Floor 1's inside drop portal and
// the exit door are untouched.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const ext = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
const eng = readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');

let n = 0;
const check = (label, fn) => { fn(); n += 1; console.log('ok', label); };

check('no Descension portal anywhere', () => {
    assert.ok(!ext.includes('DescensionPortal'));
    assert.ok(!ext.includes('PORTAL_Descend'));
    assert.ok(!ext.includes('DESCENSION PORTAL'));
});
check('no sky-drop portal anywhere', () => {
    assert.ok(!ext.includes('SKY_DROP_PORTAL'));
    assert.ok(!ext.includes('PORTAL_SkyDrop'));
    assert.ok(!ext.includes('DROP TO THE CITY'));
    assert.ok(!eng.includes('SKY_DROP_PORTAL'));
});
check('no drop-to-city logic left in engine', () => {
    assert.ok(!eng.includes('dropToCity'));
    assert.ok(!eng.includes('onDropToCity'));
    assert.ok(!ext.includes('onDropToCity'));
    assert.ok(eng.includes("import Exterior from './Exterior';"));
});
check('upper entrance mirror still stands', () => {
    assert.ok(ext.includes('frontEntranceMirror(0).title'));
    assert.ok(ext.includes('frontEntranceMirror(0).door'));
    assert.ok(ext.includes('<OmegaTowerSign'));
    assert.ok(ext.includes('<LightningDoor'));
});
check('Floor 1 inside drop portal untouched', () => {
    assert.ok(eng.includes('TOWER_DROP_PORTAL'));
    assert.ok(eng.includes('dropToMainFloor'));
});
check('removal recorded in source', () => {
    assert.ok(ext.includes('old portal brains still living in the upper'));
});

console.log(`portal-brains-upper: ${n} checks pass`);
