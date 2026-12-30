// Merlin Dec 29: "mount vehicle button is not working and what's
// the bottom right button?" Root cause: zone HUD pointerEvents
// 'none', vehicle orbs never re-enabled it — taps passed through.
// Bottom-right up-arrow orb is SUMMON, not JUMP. Pin both.
import fs from 'node:fs';
import assert from 'node:assert';
const page = fs.readFileSync(new URL('../app/star-wars/page.jsx', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(/hud: \{[^}]*pointerEvents: 'none'/.test(page), 'hud none (the trap)');
for (const label of ['MOUNT', 'EXIT', 'SUMMON', 'MAP']) {
  ok(page.includes(`<OrbLabel>${label}</OrbLabel>`), label + ' plain label');
}
// each vehicle orb block carries pointerEvents auto + pointerdown tap
for (const [name, re] of [
  ['mount', /vehicleApiRef\.current\.mount\(ridePrompt\)[\s\S]{0,400}pointerEvents: 'auto'/],
  ['dismount', /vehicleApiRef\.current\.dismount\(\)[\s\S]{0,400}pointerEvents: 'auto'/],
  ['summon', /fn="summon"[\s\S]{0,400}pointerEvents: 'auto'/],
]) ok(re.test(page), name + ' orb tappable');
ok((page.match(/onPointerDown=\{\(e\) => \{ e\.preventDefault\(\); if \(vehicleApiRef/g) || []).length === 2,
  'mount+dismount fire on pointerdown');
ok(page.includes('ariaLabel="Mount vehicle"'), 'mount aria');
ok(page.includes('ariaLabel="Dismount vehicle"'), 'dismount aria');
ok(page.includes("import OrbButton, { OrbLabel }"), 'OrbLabel imported');
console.log('star-wars-mount-button', n, 'pass');
