// Demogorgon sentry + holo monitor position + 0-health-alive fix
// (Merlin Dec 21 2026 evening, red-circle screenshot).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  demogorgonStep, engageOnly, disengage, DEMOGORGON_HEIGHT_M,
} from '../lib/combat/demogorgon-sentry.js';
import { HOLO_ORB, holoRects } from '../lib/social/holo-call.js';
import { rectsOverlap, HUD_ORB, HUD_EDGE, HUD_LEFT } from '../lib/world/hud-layout.js';
import {
  vitalsNow, vitalsDamage, __resetVitalsMemory,
} from '../lib/vitals/bridge.js';

const home = [6, -478.3, 132];

test('sentry: stands at post, never chases or strikes unengaged', () => {
  // User right beside it, unengaged: no move, no attack, ever.
  let st = { x: home[0], z: home[2], attackAt: 0 };
  for (let i = 0; i < 200; i++) {
    const r = demogorgonStep({ state: st, home, engaged: false, player: { x: home[0] + 1, z: home[2] }, dt: 0.016, now: i * 100 });
    assert.equal(r.attack, false);
    assert.equal(r.speed, 0);
    st = { ...st, x: r.x, z: r.z, attackAt: r.attackAt };
  }
  assert.equal(st.x, home[0]); assert.equal(st.z, home[2]);
  // Displaced sentry walks back to post and stops there.
  st = { x: home[0] + 5, z: home[2], attackAt: 0 };
  for (let i = 0; i < 600; i++) {
    const r = demogorgonStep({ state: st, home, engaged: false, player: { x: 0, z: 148 }, dt: 0.016, now: i * 16 });
    st = { ...st, x: r.x, z: r.z };
  }
  assert.ok(Math.hypot(st.x - home[0], st.z - home[2]) < 0.1, 'back at post');
});

test('only the engaged one fights; death resumes sentry', () => {
  const list = [
    { id: 'a', hp: 220, engaged: false },
    { id: 'b', hp: 220, engaged: false },
    { id: 'c', hp: 220, engaged: false },
  ];
  const engaged = engageOnly(list, 'b');
  assert.deepEqual(engaged.map((d) => d.engaged), [false, true, false]);
  // Engaging another switches the one fighter, never two.
  assert.deepEqual(engageOnly(engaged, 'c').map((d) => d.engaged), [false, false, true]);
  // Death clears it; respawn stands sentry.
  assert.deepEqual(disengage(engaged, 'b').map((d) => d.engaged), [false, false, false]);
  assert.deepEqual(engageOnly(list, null).map((d) => d.engaged), [false, false, false]);

  // Engaged: chases and strikes in range on cooldown.
  let st = { x: home[0], z: home[2], attackAt: 0 };
  const player = { x: home[0], z: home[2] + 10 };
  let r = demogorgonStep({ state: st, home, engaged: true, player, dt: 0.016, now: 1000 });
  assert.ok(r.speed > 0 && r.z > home[2], 'chases the user');
  st = { x: home[0], z: home[2] + 9, attackAt: 0 };
  r = demogorgonStep({ state: st, home, engaged: true, player, dt: 0.016, now: 5000 });
  assert.equal(r.attack, true, 'strikes inside range');
  r = demogorgonStep({ state: { ...st, attackAt: r.attackAt }, home, engaged: true, player, dt: 0.016, now: 5100 });
  assert.equal(r.attack, false, 'cooldown holds');
  assert.equal(DEMOGORGON_HEIGHT_M, 2.2);
});

test('holo monitor: left column below character, above NEXUS, orb size, aligned', () => {
  assert.equal(HOLO_ORB.size, HUD_ORB);
  assert.equal(HOLO_ORB.left, HUD_EDGE);
  assert.equal(HOLO_ORB.left, HUD_LEFT.character.left, 'aligned with column');
  assert.ok(HOLO_ORB.top > HUD_LEFT.character.top + HUD_ORB, 'below character');
  for (const [w, h] of [[390, 844], [390, 660]]) {
    const r = holoRects(w, h);
    assert.ok(r.orb.y + r.orb.h < r.nexus.y, `above NEXUS ${w}x${h}`);
    for (const key of ['stats', 'message', 'directory', 'character', 'nexus', 'joystick', 'pack', 'jump', 'fullscreen']) {
      assert.equal(rectsOverlap(r.orb, r[key]), false, `orb vs ${key} ${w}x${h}`);
      for (const c of r.controls) {
        assert.equal(rectsOverlap(c, r[key]), false, `control vs ${key} ${w}x${h}`);
      }
    }
  }
});

test('health never sits 0/100 alive: death respawns refilled', () => {
  __resetVitalsMemory();
  assert.equal(vitalsNow().hp, 100);
  const kill = vitalsDamage(999);
  assert.equal(kill.dead, true, 'host still told it died');
  assert.equal(kill.respawned, true);
  assert.equal(kill.hp, kill.maxHp, 'pools refilled on respawn');
  assert.equal(vitalsNow().hp, vitalsNow().maxHp, 'no 0-health alive after');
  // And it can be hurt again from full, not stuck dead.
  assert.equal(vitalsDamage(30).hp, 70);
});

test('wiring: sentry law in engine/page, holo left column', () => {
  const engine = readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
  assert.match(engine, /demogorgonStep\(/);
  assert.match(engine, /engaged: !!d\.engaged/);
  assert.match(engine, /DEMOGORGON_HEIGHT_M \/ height/);
  assert.doesNotMatch(engine, /dist < 18 && homeDist < 26/); // old always-chase gone
  const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /engageOnly\(/);
  assert.match(page, /disengage\(prev\.map/);
  const holo = readFileSync(new URL('../components/social/HoloCalls.jsx', import.meta.url), 'utf8');
  assert.match(holo, /left: HOLO_ORB\.left/);
  assert.doesNotMatch(holo, /right: HOLO_ORB\.right/);
});
