// Pole behind the tower + old upper entrance (Merlin
// Dec 28 2026 17:52): "There's a pole behind the tower
// (I want that gone and the old upper exterior entrance
// should be gone right?" - yes: the cyan sign support pole
// that stood behind the title/door frames is removed, no
// pole stands behind either level's frames, and the old
// small upper (cloud) exterior entrance is gone, replaced
// by the lobby mirror (title vid over door vid).
import { readFileSync } from 'node:fs';

let n = 0;
const ok = (cond, msg) => {
    n += 1;
    if (!cond) throw new Error(`FAIL ${msg}`);
};

const ext = readFileSync(new URL(
    '../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
const sign = readFileSync(new URL(
    '../app/skyscraper/components/OmegaTowerSign.jsx', import.meta.url), 'utf8');

// The pole behind the tower is gone: the old cyan sign
// support cylinder (0.35 radius, 22 tall, at the door
// centre plane) is not in the scene, and neither frame
// component carries a support pole of its own.
ok(!ext.includes('cylinderGeometry args={[0.35, 0.35, 22'),
    'sign support pole behind tower removed');
ok(!ext.includes('position={[0, -468, -4.5]}'),
    'pole placement behind lobby frames gone');
ok(!sign.includes('cylinderGeometry'),
    'title sign carries no support pole at either level');
ok(ext.includes('the pole behind the'),
    'removal recorded at the lobby frames');

// The old upper exterior entrance is gone: no small
// 12 x 10 cloud door remains anywhere in the exterior.
ok(!ext.includes('width={12} height={10}'),
    'old small upper exterior entrance gone');
ok(!ext.includes('z=-4.9'),
    'old upper door plane gone');

// What stands instead, both levels: title sign instance
// and lightning door instance, upper from the mirror law.
ok((ext.match(/<OmegaTowerSign/g) || []).length === 2,
    'title stands at lobby + upper levels');
ok((ext.match(/<LightningDoor/g) || []).length === 2,
    'door stands at lobby + upper levels');
ok(ext.includes('frontEntranceMirror(0).door.width')
    && ext.includes('frontDoorFrameUnderTitle().width'),
    'upper mirror + lobby door from the one law');

console.log(`pole-behind-tower: ${n} checks pass`);
