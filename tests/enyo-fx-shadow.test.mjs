// tests/enyo-fx-shadow.test.mjs — Enyo fx-shadow regression, Dec 3 2026.
// Adapted for the ENYO SOUND round's tree (sight-fix round wrote the
// original; both rounds independently found the same bug and fixed it the
// same way — the tracer pool renamed off `fx`, the movement vector to
// `fwdX` — but the two trees differ in names and in the shot sound call).
//
// Root cause of "the FIRE button doesn't work" (Merlin's phone verdict,
// Dec 3 ~16:07): app/enyo/page.jsx declared a LOCAL `const fx = []`
// (the tracer/impact pool) that shadowed the `fx` sound import from
// @/lib/fx for the whole component. Every fx.shoot() / fx.hit() /
// fx.death() / fx.gameWin() / fx.menuClose() / fx.tap() call resolved to
// the array and threw "fx.shoot is not a function" — on EVERY shot.
// tryFire() decrements the mag BEFORE the sound call, so the ammo
// counter still dropped while the shot itself died: no tracer, no hit,
// no damage, no kill, no recoil, no muzzle flash, no hitmarker. The
// player could not hit or kill anything; only bot fire drew tracers,
// exactly as Merlin's video showed.
//
// None of the old guards caught it: the identifier sweep and the AST
// audit both see `fx` as defined (it is — just the wrong binding), tsc
// does not check .jsx, esbuild accepts valid JS, and the old probe only
// checked that ammo decreases (which happens before the throw).
// These source-level checks pin the fix: the import must be the only
// `fx` binding in the file, and every fx.* call must name a method the
// lib/fx export actually defines.
//
// Sound-round differences from the sight-fix original: the pool here is
// named `vfx` (not `fxPool`), and the shot sound is no longer
// fx.shoot() — this round replaced it with the real recording via the
// shared sound engine (`sfx(shotProfileId(...), playerPos())`) plus
// fx.pulse([12]) haptic-only. The order pin below reflects that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'app/enyo/page.jsx'), 'utf8');
// Comment lines are stripped before the "old code is gone" assertions, so
// the fix comments that NAME the old `const fx = []` do not trip them.
const code = src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
const fxSrc = readFileSync(join(root, 'lib/fx.js'), 'utf8');

test('fx-shadow: no local binding shadows the lib/fx import', () => {
  // The import is the only `fx` binding allowed in the file.
  assert.ok(src.includes("import { fx, unlockFx, setFxEnabled, isFxEnabled } from '@/lib/fx';"), 'fx must be imported from lib/fx');
  for (const decl of ['const fx =', 'let fx =', 'var fx =', 'function fx(']) {
    assert.ok(!code.includes(decl), `local "${decl}" would shadow the fx import`);
  }
  // The tracer/impact pool lives under its own name now (vfx in this tree).
  assert.ok(code.includes('const vfx = [];'), 'tracer pool must be named vfx');
  assert.ok(code.includes('vfx.push('), 'tracer/impact effects push to vfx');
  assert.ok(code.includes('vfx.length'), 'vfx is drained in the frame loop');
  // No other lib/fx import may be shadowed either.
  for (const name of ['unlockFx', 'setFxEnabled', 'isFxEnabled']) {
    assert.ok(!code.includes(`const ${name} =`) && !code.includes(`let ${name} =`), `local ${name} would shadow the lib/fx import`);
  }
});

test('fx-shadow: every fx.* call names a method lib/fx actually defines', () => {
  const calls = [...code.matchAll(/[^a-zA-Z0-9_$]fx\.([a-zA-Z]+)\(/g)].map((m) => m[1]);
  assert.ok(calls.length >= 5, `expected several fx.* calls, got ${calls.length}`);
  for (const method of new Set(calls)) {
    // Method definitions in lib/fx.js look like `  shoot(kind) {`.
    assert.ok(
      new RegExp(`^  ${method}\\(`).test(fxSrc) || fxSrc.includes(`\n  ${method}(`),
      `fx.${method}() is called in page.jsx but lib/fx.js defines no such method`,
    );
  }
});

test('fx-shadow: the shot path cannot throw before the tracer and damage', () => {
  // tryFire must reach the raycast/tracer/hit code: the sound call sits
  // before it, so it must resolve to the real sound engine (guarded
  // above). Pin the order: mag decrement, engine shot sample, then
  // addTracer. (Sound-round tree: sfx(shotProfileId(...)) + fx.pulse
  // haptic, not fx.shoot().)
  const fire = code.slice(code.indexOf('function tryFire()'), code.indexOf('function botFireAt('));
  assert.ok(fire.indexOf('player.mag -= 1') < fire.indexOf('sfx(shotProfileId(player.weaponKey)'), 'mag decrements first');
  assert.ok(fire.indexOf('sfx(shotProfileId(player.weaponKey)') < fire.indexOf('addTracer('), 'sound call precedes the tracer');
  assert.ok(fire.includes('damageBot(bestBot, dmg)'), 'a hit still damages the bot');
  assert.ok(fire.includes('cb.hitmarker(killed)'), 'a hit still shows the hitmarker');
  assert.ok(fire.includes('player.pitch = Math.min(1.45, player.pitch + w.recoilKick)'), 'a shot still kicks');
});

test('fx-shadow: the movement forward vector no longer reuses the fx name', () => {
  // The second shadow: `const fx = -Math.sin(player.yaw)` in the movement
  // block. It also shadowed the import where fx.jump() is called on
  // takeoff, so every jump threw too — it is fwdX now.
  assert.ok(!src.includes('const fx = -Math.sin(player.yaw);'), 'movement fx shadow must be gone');
  assert.ok(src.includes('const fwdX = -Math.sin(player.yaw);'), 'forward vector is fwdX');
  assert.ok(src.includes('player.vel.x = (fwdX * -iz + rx * ix) * speed;'), 'fwdX feeds velocity');
});
