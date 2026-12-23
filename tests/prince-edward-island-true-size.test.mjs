// tests/prince-edward-island-true-size.test.mjs — Prince Edward Island true-size stack
// through l01 (Dec 23 2026, Atlantic layer by layer same as BC).
import assert from 'node:assert';
import { PRINCE_EDWARD_ISLAND_TRUE_SIZE as D } from '../lib/prince-edward-island/true-size.js';
import { PRINCE_EDWARD_ISLAND_REGISTER_META as meta } from '../lib/prince-edward-island/register.js';

let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };

// Layer 0+1 REM register + true-size terrain
ok(meta.remCount > 0 && meta.registerTotal === meta.remCount + meta.patchCount, 'register reconciles REM+patches');
ok(D.register.length === meta.registerTotal, 'register plotted count');
ok(D.register.filter((e) => e.remOriginal).length === meta.remCount, 'REM verbatim count');
ok(D.register.every((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon)), 'all plotted');
ok(new Set(D.register.map((e) => e.name + '|' + e.type)).size === D.register.length, 'no duplicate register entries');
ok(D.placeByName(D.spawnPlace), 'spawn place exists');
const spawn = D.placeByName(D.spawnPlace);
ok(D.isProvinceLand(spawn.lat, spawn.lon), 'spawn in province');
ok(D.infoLines.length >= 2, 'honest info lines');
ok(D.fitAltM > 100000 && D.introDescent === true, 'scale-to-fit intro descent');
ok(D.portals.length >= 4, 'portals wired');

console.log('prince-edward-island-true-size l01: ' + n + ' checks PASS');
