import assert from 'node:assert';
import fs from 'node:fs';
import { createJoystickLock, JOYSTICK_STALE_MS } from '../lib/world/joystick-lock.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// claim / live owner never stolen (multitouch orbs keep fingers)
const a = createJoystickLock();
ok(a.claim(1, 0), 'first finger claims');
ok(!a.claim(2, 100), 'second finger cannot steal live owner');
ok(a.move(1, 200) && !a.move(2, 200), 'only owner moves');
// release outside element (window up) frees exactly once
ok(a.release(1) && !a.release(1), 'release frees once');
ok(a.claim(2, 300), 'next finger claims after release');
// lost release: stale owner reclaimed, never locked forever
const b = createJoystickLock();
b.claim(7, 0); b.move(7, 100);
ok(!b.claim(8, 100 + JOYSTICK_STALE_MS - 1), 'owner live inside stale window');
ok(b.claim(8, 100 + JOYSTICK_STALE_MS), 'stale owner reclaimed at window');
ok(b.activeId() === 8 && !b.release(7), 'dead owner cannot free new owner');
// blur/hidden/pagehide force reset
ok(b.forceReset() && !b.forceReset(), 'force reset once');
ok(b.claim(9, 5000), 'claims after force reset');

// source pins: every release path wired in the shared stick
const src = fs.readFileSync(new URL('../components/world/WalkJoystick.jsx', import.meta.url), 'utf8');
for (const pin of ["window.addEventListener('pointerup'", "window.addEventListener('pointercancel'",
  "window.addEventListener('blur'", "window.addEventListener('pagehide'",
  "'visibilitychange'", 'onLostPointerCapture', 'onPointerCancel', 'onContextMenu',
  'createJoystickLock', "pointerEvents: 'none'"])
  ok(src.includes(pin), `WalkJoystick wires ${pin}`);
ok(!src.includes('activeRef'), 'no latched activeRef remains');
console.log(`joystick-lock ${n} checks pass`);
