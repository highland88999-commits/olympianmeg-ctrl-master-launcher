// Upper outdoor mirror (Merlin Dec 28 2026 17:50): cloud
// level mirrors lobby - TITLE VID top, DOOR VID under,
// edge to edge, one law, one load, instances.
import { readFileSync } from 'node:fs';
import {
    OMEGA_TITLE_FRAME, frontDoorFrameUnderTitle,
    frontEntranceMirror,
} from '../lib/skyscraper/lightning-door.js';

let n = 0;
const ok = (cond, msg) => {
    n += 1;
    if (!cond) throw new Error(`FAIL ${msg}`);
};
const near = (a, b) => Math.abs(a - b) < 1e-9;

const lobby = frontEntranceMirror(-479.9);
const upper = frontEntranceMirror(0);

// Lobby mirror reproduces the standing lobby placements.
ok(near(lobby.title.y, -462) && lobby.title.z === -4,
    'lobby title at standing sign position');
ok(near(lobby.door.y, -473.775) && lobby.door.z === -4,
    'lobby door centre/plane');
ok(near(lobby.door.bottomY, -479.9), 'lobby door bottom on city ground');

// Upper is the exact lift of the lobby to cloud ground.
ok(near(upper.title.y - lobby.title.y, 479.9)
    && near(upper.door.y - lobby.door.y, 479.9),
    'upper lifted by ground difference only');
ok(near(upper.title.y, 17.9) && near(upper.door.y, 6.125),
    'upper title 17.9, door centre 6.125');
ok(upper.title.width === lobby.title.width
    && upper.title.height === lobby.title.height
    && upper.door.width === lobby.door.width
    && upper.door.height === lobby.door.height
    && upper.title.z === lobby.title.z
    && upper.door.z === lobby.door.z,
    'same frame sizes and plane both levels');
ok(upper.door.width === 34.1 && near(upper.door.height, 12.25),
    'upper door face 34.1 x 12.25');
ok(upper.door.outerWidth === upper.title.outerWidth,
    'upper outer edges align title/door');
ok(near(upper.door.outerTopY, upper.title.bottomOuterY),
    'upper door top flush under title frame');
ok(near(upper.door.bottomY, 0), 'upper door bottom on cloud ground');
ok(upper.title.width === OMEGA_TITLE_FRAME.plateWidth
    && upper.door.width === frontDoorFrameUnderTitle().width,
    'mirror built from the one title/door law');

// Wiring pins.
const ext = readFileSync(new URL(
    '../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
ok(ext.includes('frontEntranceMirror(0).title.y'),
    'upper title mounted from mirror law');
ok(ext.includes('frontEntranceMirror(0).door.width'),
    'upper door sized from mirror law');
ok(!ext.includes('width={12} height={10}'),
    'old small cloud door gone');
ok((ext.match(/<OmegaTowerSign/g) || []).length === 2,
    'title sign stands at both levels');
const sign = readFileSync(new URL(
    '../app/skyscraper/components/OmegaTowerSign.jsx', import.meta.url), 'utf8');
ok(sign.includes('loadSharedSignWrap'),
    'sign wraps one shared load for all instances');
ok((sign.match(/new THREE\.TextureLoader/g) || []).length === 1,
    'single texture loader path in sign component');

console.log(`upper-outdoor-mirror: ${n} checks pass`);
