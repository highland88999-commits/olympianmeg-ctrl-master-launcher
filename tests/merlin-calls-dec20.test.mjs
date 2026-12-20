import assert from 'node:assert';
import { starCost, mostExpensiveStarCost } from '../lib/solar/stars.js';
import { grappleThrowSlot, wingsuitUnlocked, wingsuitStep, WINGSUIT_TILT_DEG } from '../lib/earth2/grapple.js';
// Decided Dec 20 2026 (Merlin delegated, best UX)
assert.equal(starCost('o-blue-white'), 300);
assert.equal(starCost('a-white'), 150);
assert.equal(starCost('f-yellow-white'), 75);
assert.equal(mostExpensiveStarCost(), 300); // leave-hub gate
assert.equal(grappleThrowSlot({ pulling: true, altFlying: false }), 'alt');
assert.equal(grappleThrowSlot({ pulling: true, altFlying: true }), 'release');
assert.equal(grappleThrowSlot({ pulling: false, altFlying: false }), 'main');
assert.equal(wingsuitUnlocked(3599), false);
assert.equal(wingsuitUnlocked(3600), true);
assert.equal(WINGSUIT_TILT_DEG, 8);
const g = wingsuitStep({ x: 0, z: 0, altY: 100, yaw: 0 }, 1);
assert.ok(g.z < 0 && g.altY < 100, 'glides forward and sinks gently');
console.log('merlin-calls-dec20: all pass');
