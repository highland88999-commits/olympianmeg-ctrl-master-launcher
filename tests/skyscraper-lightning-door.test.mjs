import assert from 'node:assert';
import {
    LIGHTNING_DOOR, createLightningDoor, stepLightningDoor, lightningDoorMix,
    lightningSensorFire, lightningDoorDist,
    frontDoorFrameUnderTitle, insideFrontDoorReach,
    EXIT_DOOR_FRAME, insideExitDoorReach, lightningDoorCoverUV,
} from '../lib/skyscraper/lightning-door.js';
import { readFileSync } from 'node:fs';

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

// Door frame under the title, edge to edge (Merlin Dec 28
// 2026 17:47): outer edges align, top flush under title
// bottom border, face runs ground to that border.
const ff = frontDoorFrameUnderTitle();
ok(ff.outerWidth === ff.titleOuterWidth, 'door/title outer edges align');
ok(ff.outerTop === ff.titleBottomOuter, 'door top flush under title frame');
ok(ff.width === 34.1 && Math.abs(ff.height - 12.25) < 1e-9, 'door face 34.1 x 12.25');
ok(Math.abs(ff.centreAboveGround - ff.height / 2) < 1e-9, 'door face bottom on ground');
ok(insideFrontDoorReach(17, -4), 'walk through frame edge counts');
ok(!insideFrontDoorReach(17.2, -4), 'outside frame width no reach');
ok(!insideFrontDoorReach(0, 10), 'spawn side no reach');
// Exit: video where the black was, circle gone, EXIT kept.
ok(EXIT_DOOR_FRAME.width === 12 && EXIT_DOOR_FRAME.height === 12
    && EXIT_DOOR_FRAME.centreY === 5 && EXIT_DOOR_FRAME.z === 29.9,
    'exit door fills the black 12x12');
ok(EXIT_DOOR_FRAME.exitSignY > EXIT_DOOR_FRAME.centreY + EXIT_DOOR_FRAME.height / 2,
    'EXIT sign above the door frame');
ok(insideExitDoorReach(5.9, 27) && !insideExitDoorReach(6.1, 27)
    && !insideExitDoorReach(0, 10), 'exit reach across frame, not spawn');
// Cover-crop: sampled ratio equals frame ratio, centred.
for (const [w, h] of [[34.1, 12.25], [12, 12], [12, 10]]) {
    const uv = lightningDoorCoverUV(w, h);
    const sampled = (960 * uv.repeatX) / (540 * uv.repeatY);
    ok(Math.abs(sampled - w / h) < 1e-9, `cover ratio ${w}x${h}`);
    ok(Math.abs(uv.offsetX - (1 - uv.repeatX) / 2) < 1e-9
        && Math.abs(uv.offsetY - (1 - uv.repeatY) / 2) < 1e-9,
        `cover centred ${w}x${h}`);
}
// Source wiring pins.
const ext = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
ok(ext.includes('frontDoorFrameUnderTitle().width'), 'city door uses title-frame law');
ok(!ext.includes('width={5.7} height={5.9}'), 'old small city door gone');
const fl1 = readFileSync(new URL('../app/skyscraper/components/Floor1.jsx', import.meta.url), 'utf8');
ok(!fl1.includes('torusGeometry'), 'exit circle gone');
ok(!fl1.includes('color="#000000"'), 'exit black plane gone');
ok(fl1.includes('EXIT'), 'EXIT sign kept');
const eng = readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
ok(eng.includes('EXIT_DOOR_FRAME.width'), 'inside door at black frame size');
ok(!eng.includes('position={[0, 3, 20]}'), 'duplicate small inside door gone');

// Dec 28 18:15: door videos missing live - face must never
// be a hole: poster under plain-material videos, no shader.
ok(LIGHTNING_DOOR.posterSrc.endsWith('lightning-door-poster.jpg'), 'poster src');
const door = readFileSync(new URL('../app/skyscraper/components/LightningDoor.jsx', import.meta.url), 'utf8');
ok(!door.includes('ShaderMaterial'), 'no custom shader face');
ok(door.includes('faces.poster') && door.includes('faces.loop') && door.includes('faces.open'),
    'poster + loop + open planes');
ok(door.includes('meshBasicMaterial'), 'plain material like title video');
ok(door.includes("setAttribute('muted'"), 'iOS muted attribute');
ok(door.includes('frustumCulled={false}'), 'door never culled');
ok(door.includes('ref={openMatRef}'), 'open fade ref attached');

console.log(`skyscraper-lightning-door: ${n} checks pass`);
