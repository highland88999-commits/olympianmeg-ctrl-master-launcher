// NYC free-roam root fix (Merlin Dec 29 footage): inline
// registerFire + scene effect deps rebuilt the city ~3x/second,
// resetting player to spawn and traveller to capsule.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../app/new-york-city/page.jsx', import.meta.url), 'utf8');
const scene = readFileSync(new URL('../components/nyc/NycScene.jsx', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(/const registerFire = useCallback\(\(fn\) => \{ fireRef\.current = fn; \}, \[\]\)/.test(page), 'stable registerFire');
ok(page.includes('registerFire={registerFire}'), 'page passes stable callback');
ok(!page.includes('registerFire={(fn)'), 'no inline registerFire');
ok(/\}, \[\]\);\n  return <div ref=\{mountRef\}/.test(scene), 'scene mounts once');
ok(!scene.includes('[inputRef, modeRef, combatRef, registerFire'), 'no rebuild deps');
ok(scene.includes('createTravellingEmbodiment'), 'traveller embodiment wired');
ok(page.includes('infoTitle="NEW YORK CITY"'), 'INFO panel MIN/BACK host intact');
console.log(`nyc-freeroam-scene-mount ${n} pass`);
