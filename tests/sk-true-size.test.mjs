// tests/sk-true-size.test.mjs — Saskatchewan true-size stack
// through Layer 0+1 REM register + true-size terrain (Dec 23 2026).

import assert from 'node:assert';
import { SK_TRUE_SIZE as D } from '../lib/saskatchewan/true-size.js';
import { SK_REGISTER, SK_REGISTER_META as meta } from '../lib/rem/sk-register.js';

let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };
// Layer 0+1
ok(meta.remCount > 0 && meta.total === meta.remCount + meta.patchCount, 'register reconciles REM+patches');
ok(D.register.length === meta.total, 'register plotted count');
ok(D.register.filter((e) => e.remOriginal).length === meta.remCount, 'REM verbatim count');
ok(D.register.every((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon)), 'all plotted');
ok(D.placeByName(D.spawnPlace), 'spawn place exists');
const spawn = D.placeByName(D.spawnPlace);
ok(Math.abs(D.elevationLatLon(spawn.lat, spawn.lon) - spawn.elevM) < 60, 'spawn elevation near researched');
ok(D.isProvinceLand(spawn.lat, spawn.lon), 'spawn in province');
ok(D.infoLines.length >= 1, 'honest info lines');
console.log('sk-true-size layer 0: ' + n + ' checks PASS');
