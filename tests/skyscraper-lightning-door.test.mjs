import assert from 'node:assert';
import {
    LIGHTNING_DOOR, createLightningDoor, stepLightningDoor, lightningDoorMix,
    lightningSensorFire, lightningDoorDist,
} from '../lib/skyscraper/lightning-door.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

// Spec pins (Merlin Dec 28 2026)
ok(LIGHTNING_DOOR.seamOpensAtS === 1.5, 'seam opens at 1.5s');
ok(LIGHTNING_DOOR.passAtS > LIGHTNING_DOOR.seamOpensAtS, 'pass after seam opens');
ok(LIGHTNING_DOOR.loopSrc.endsWith('lightning-door-loop.mp4'), 'loop src');
ok(LIGHTNING_DOOR.openSrc.endsWith('lightning-door-open.mp4'), 'open src');
ok(LIGHTNING_DOOR.fadeS > 0 && LIGHTNING_DOOR.fadeS < 1, 'quick fade');

// Trigger -> opening, no instant pass
let s = createLightningDoor();
let r = stepLightningDoor(s, 'trigger', 1000);
ok(r.state.phase === 'opening' && !r.pass, 'trigger opens');
s = r.state;
// Retrigger ignored (double tap never double-pass)
r = stepLightningDoor(s, 'trigger', 1100);
ok(r.state.startedAtMs === 1000 && !r.pass, 'retrigger ignored');
// Tick before blinding: no pass
r = stepLightningDoor(s, 'tick', 1000 + 1500);
ok(!r.pass, 'no pass at seam-open moment');
// Tick at blinding: pass exactly once
r = stepLightningDoor(s, 'tick', 1000 + LIGHTNING_DOOR.passAtS * 1000);
ok(r.pass && r.state.passed, 'pass at blinding');
s = r.state;
r = stepLightningDoor(s, 'tick', 1000 + 4000);
ok(!r.pass, 'pass only once');
// Ended after pass: back to loop, no second pass
r = stepLightningDoor(s, 'ended', 1000 + 7000);
ok(r.state.phase === 'loop' && !r.pass, 'shut -> loop, no re-pass');

// Video ends early (short/fault): pass on ended, never trapped
s = stepLightningDoor(createLightningDoor(), 'trigger', 0).state;
r = stepLightningDoor(s, 'ended', 900);
ok(r.pass && r.state.phase === 'loop', 'early end still passes');

// Play-only (walk-on entry already teleported): never passes
s = stepLightningDoor(createLightningDoor(), 'trigger', 0, true).state;
ok(!stepLightningDoor(s, 'tick', 99999).pass, 'playOnly tick no pass');
r = stepLightningDoor(s, 'ended', 99999);
ok(!r.pass && r.state.phase === 'loop', 'playOnly ends to loop');

// Idle ticks/ended are no-ops
s = createLightningDoor();
ok(stepLightningDoor(s, 'tick', 5000).state.phase === 'loop', 'idle tick noop');
ok(!stepLightningDoor(s, 'ended', 5000).pass, 'idle ended noop');

// Crossfade mix both ways
ok(lightningDoorMix('opening', 0) === 0, 'fade-in starts loop');
ok(lightningDoorMix('opening', LIGHTNING_DOOR.fadeS) === 1, 'fade-in ends open');
ok(lightningDoorMix('loop', 0) === 1, 'fade-back starts open');
ok(lightningDoorMix('loop', LIGHTNING_DOOR.fadeS) === 0, 'fade-back ends loop');
ok(lightningDoorMix('opening', 99) === 1, 'mix clamps');

// Motion sensor 20 m (Merlin Dec 28 2026): approach opens,
// standing at spawn (inside 20 m) never does, behind never.
ok(LIGHTNING_DOOR.sensorM === 20, 'sensor 20m');
ok(lightningSensorFire(25, 19.9, true), 'crossing in opens');
ok(lightningSensorFire(12.5, 12.4, true), 'approach from spawn opens');
ok(!lightningSensorFire(12.5, 12.5, true), 'standing still no open');
ok(!lightningSensorFire(12.5, 13, true), 'walking away no open');
ok(!lightningSensorFire(25, 19.9, false), 'behind tower no open');
ok(!lightningSensorFire(30, 25, true), 'outside 20m no open');
ok(Math.abs(lightningDoorDist(0, 15.1) - 20) < 0.001, 'door dist');

// Sensor opening: no pass until walker reaches white light
s = stepLightningDoor(createLightningDoor(), 'trigger', 0, false, true).state;
ok(!stepLightningDoor(s, 'tick', 99999).pass, 'sensor approach alone no pass');
r = stepLightningDoor(s, 'ended', 7000);
ok(!r.pass && r.state.phase === 'loop', 'sensor door shuts, no pass');
// Reach before blinding: pass at peak tick
s = stepLightningDoor(createLightningDoor(), 'trigger', 0, false, true).state;
r = stepLightningDoor(s, 'reach', 2000);
ok(!r.pass && r.state.reached, 'reach registers');
r = stepLightningDoor(r.state, 'tick', LIGHTNING_DOOR.passAtS * 1000);
ok(r.pass, 'reached sensor pass at blinding');
// Reach after blinding: pass immediately into the white
s = stepLightningDoor(createLightningDoor(), 'trigger', 0, false, true).state;
r = stepLightningDoor(s, 'reach', 3600);
ok(r.pass, 'late reach passes now');
// Reached but video ends first: still passes, never trapped
s = stepLightningDoor(createLightningDoor(), 'trigger', 0, false, true).state;
s = stepLightningDoor(s, 'reach', 1000).state;
ok(stepLightningDoor(s, 'ended', 2000).pass, 'reached early end passes');

console.log(`skyscraper-lightning-door: ${n} checks pass`);
