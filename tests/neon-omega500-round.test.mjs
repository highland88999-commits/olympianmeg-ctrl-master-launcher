import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { joystickFromDelta, shipDeltaFromJoystick, renderedDelta, joystickFromKeys, screenPointToShipTarget } from '../lib/neon-racer/controls.js';
import { NEON_WRAPS } from '../lib/neon-racer/wraps.js';
import { TRACKS } from '../lib/omega-500/tracks.js';
import { TRACK_WORLDS, trackWorld } from '../lib/omega-500/worlds.js';
import { OMEGA_WRAPS } from '../lib/omega-500/wraps.js';

// Neon true directions: rendered direction is what Merlin sees.
const cases = [
  ['right', joystickFromDelta(48, 0), (r) => r.x > 0 && Math.abs(r.y) < 1e-9],
  ['left', joystickFromDelta(-48, 0), (r) => r.x < 0 && Math.abs(r.y) < 1e-9],
  ['up', joystickFromDelta(0, -48), (r) => r.y > 0 && Math.abs(r.x) < 1e-9],
  ['down', joystickFromDelta(0, 48), (r) => r.y < 0 && Math.abs(r.x) < 1e-9],
];
for (const [name, joy, ok] of cases) {
  assert.ok(ok(renderedDelta(shipDeltaFromJoystick(joy, 0.016))), `joystick ${name}`);
}
for (const [key, name, ok] of [
  ['arrowright', 'right', (r) => r.x > 0], ['d', 'right', (r) => r.x > 0],
  ['arrowleft', 'left', (r) => r.x < 0], ['a', 'left', (r) => r.x < 0],
  ['arrowup', 'up', (r) => r.y > 0], ['w', 'up', (r) => r.y > 0],
  ['arrowdown', 'down', (r) => r.y < 0], ['s', 'down', (r) => r.y < 0],
]) {
  const r = renderedDelta(shipDeltaFromJoystick(joystickFromKeys(new Set([key])), 0.016));
  assert.ok(ok(r), `key ${key} -> ${name}`);
}
// Drag right half targets rendered right (world x negative, camera mirror).
const rect = { left: 0, top: 0, width: 390, height: 660 };
assert.ok(screenPointToShipTarget(350, 330, rect, 17).x < 0);
assert.ok(screenPointToShipTarget(40, 330, rect, 17).x > 0);
assert.ok(screenPointToShipTarget(195, 60, rect, 17).y > 0);
assert.ok(screenPointToShipTarget(195, 600, rect, 17).y < 0);
assert.equal(NEON_WRAPS.length, 6);
assert.ok(NEON_WRAPS.every((w) => w.path.startsWith('/textures/neon-racer/')));

// Omega: all 20 tracks have a world + hero wrap.
assert.equal(TRACKS.length, 20);
for (const t of TRACKS) {
  assert.ok(TRACK_WORLDS[t.id], `world ${t.id}`);
  assert.ok(trackWorld(t.id).label.length > 5);
  assert.ok(OMEGA_WRAPS.some((w) => w.id === `track-${t.id}`), `wrap ${t.id}`);
}
assert.equal(OMEGA_WRAPS.length, 32);
assert.ok(OMEGA_WRAPS.some((w) => w.id === 'letter-title'));
assert.match(trackWorld('earth-2-dino-valley').label, /Dino herds.*sunset/i);

// Source guards: orbs, no copy popup, scroll preserved, results wrap.
const omega = readFileSync(new URL('../app/omega-500/page.jsx', import.meta.url), 'utf8');
assert.match(omega, /preserveScroll/);
assert.match(omega, /WebkitTouchCallout/);
assert.match(omega, /h-28 w-28 text-lg/); // GAS circle orb
assert.doesNotMatch(omega, /QUIT RACE/);
assert.match(omega, /flex flex-wrap items-center/); // results not truncated
const neon = readFileSync(new URL('../app/neon-racer/page.jsx', import.meta.url), 'utf8');
assert.match(neon, /data-control="joystick"/);
assert.match(neon, /w-32 h-32 rounded-full/); // start orb
assert.doesNotMatch(neon, /px-10 py-4 border-2/); // no rectangle start
console.log('neon-omega500-round: all pass');
