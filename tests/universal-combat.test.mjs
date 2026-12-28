// tests/universal-combat.test.mjs — the universal ATTACK orb +
// Enyo COD combat system (Merlin, Dec 15, 2026 19:43) across
// Blade Runner / Earth 2 / Jupiter 2 / Mega City / Truman /
// Babel district, plus the
// saber-forge sticky preview (19:45).
// Run: node --test tests/universal-combat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  combatProfile,
  combatShotEndpoint,
  vehicleRamDamage,
  vehicleRamHits,
} from '../lib/combat/core.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('core: endpoint honours the host forward vector (yaw conventions differ)', () => {
  // Dec 28 barrel law: the endpoint starts at the muzzle, ~0.9 m
  // ahead of the walker — direction still honours the host vector.
  const br = combatShotEndpoint({ x: 0, z: 0, y: 0 }, 10, { x: 0, z: -1 });
  assert.ok(br.z < -10 && br.z > -11.5, `muzzle + 10 m forward, got ${br.z}`);
  const gta = combatShotEndpoint({ x: 0, z: 0, y: 0, yaw: Math.PI }, 10, { x: 0, z: 1 });
  assert.ok(gta.z > 10 && gta.z < 11.5, `muzzle + 10 m forward, got ${gta.z}`);
  assert.equal(combatProfile(null).damage, 20);
  assert.equal(vehicleRamDamage(28), 122);
  assert.equal(vehicleRamHits({
    vehicle: { x: 0, y: 0, z: 0, speed: 10 },
    creatures: [{ id: 'a', x: 1, z: 0 }],
    lastHitById: {}, nowMs: 5000,
  }).length, 1);
});

test('one component + one hook, mounted by every touched realm', () => {
  const hud = read('components/combat/AttackOrbCombat.jsx');
  const hook = read('components/combat/useCombatMode.js');
  assert.ok(hud.includes('bottom = 96') && hud.includes('right = 16'), 'anchor props');
  assert.ok(hook.includes('useCombatMode') && hook.includes('aimTapEnd'), 'Enyo stance in the hook');
  for (const [realm, src] of [
    ['blade-runner', read('app/blade-runner/page.jsx')],
    ['earth-2', read('components/earth2/Earth2World.jsx')],
    ['jupiter-2', read('components/jupiter2/Jupiter2Scene.jsx')],
    ['mega-city', read('app/mega-city/page.jsx')],
    ['truman', read('app/truman/page.jsx')],
    ['babel', read('app/babel/page-gta.jsx')],
  ]) {
    assert.ok(src.includes('AttackOrbCombat'), `${realm} mounts the universal HUD`);
    assert.ok(src.includes('useCombatMode'), `${realm} mounts the universal controller`);
    assert.ok(src.includes(`realm: '${realm}'`), `${realm} names its realm for SWAP`);
  }
});

test('earth-2: dino damage through shootDino/lifecycle, vehicle ram, grapple coexists', () => {
  const src = read('components/earth2/Earth2World.jsx');
  assert.ok(src.includes('combatBridgeRef.current = {'), 'scene bridge');
  assert.ok(src.includes('shootDino(best.a, Math.ceil((profile ? profile.damage : 20) / 20))'));
  assert.ok(src.includes('vehicleRamDamage(Math.abs(st.speed || 0))'), 'speed-scaled ram');
  assert.ok(src.includes('shootDino(a, Math.ceil(damage / 20))'), 'ram shares the kill path');
  assert.ok(src.includes('bottom: 88, right: 12'), 'cluster above HOOK/SUMMON row');
  assert.ok(src.includes('collapsed: true'), 'panels collapse in combat — zero overlap');
  const lifecycle = read('lib/earth2/lifecycle.js');
  assert.ok(lifecycle.includes('recordSoulArrival'), 'dino souls via lifecycle');
});

test('jupiter-2: profile fire, speeder ram, souls via brain tick', () => {
  const src = read('components/jupiter2/Jupiter2Scene.jsx');
  assert.ok(src.includes('const fireOnFoot = (profile = null, aiming = false)'));
  assert.ok(src.includes('combatConeRad(profile, aiming)'));
  assert.ok(src.includes('vehicleRamDamage(Math.abs(sp.speed || 0))'), 'speeder ram');
  assert.ok(src.includes("entry.lastStriker = 'user'"), 'ram kill is a user kill');
  assert.ok(src.includes('onFire={null}'), 'old FIRE orb stands down for ATTACK');
  assert.ok(src.includes("origin: 'jupiter-2'"), 'soul arrival wired');
  const page = read('app/jupiter-2/page.jsx');
  assert.ok(page.includes('onCombatChange={setCombatOn}'), 'page JUMP stands down in combat');
});

test('mega-city: pedestrian damage + ram + wanted + souls', () => {
  const scene = read('app/mega-city/gta-scene.js');
  assert.ok(scene.includes('combatFire(profile, aiming)'), 'scene fire API');
  assert.ok(scene.includes('damagePedestrian'), 'pedestrian hp');
  assert.ok(scene.includes("commitCrime(wanted, 'hitPedestrian', nowSec)"), 'wanted heat');
  assert.ok(scene.includes("origin: 'mega-city'"), 'soul arrival');
  assert.ok(scene.includes('vehicleRamDamage(Math.abs(player.inVehicle.speed || 0))'), 'ram');
  assert.ok(scene.includes('showTracer'), 'shot indicator');
  const page = read('app/mega-city/page.jsx');
  assert.ok(page.includes('controlsBottom + 76'), 'cluster above touch row');
});

test('truman + babel district: pedestrian damage + ram + wanted + souls', () => {
  for (const [realm, scenePath, pagePath] of [
    ['truman', 'app/truman/gta-scene.js', 'app/truman/page.jsx'],
    ['babel', 'app/babel/gta-scene.js', 'app/babel/page-gta.jsx'],
  ]) {
    const scene = read(scenePath);
    assert.ok(scene.includes('combatFire(profile, aiming)'), `${realm} scene fire API`);
    assert.ok(scene.includes('damagePedestrian'), `${realm} pedestrian hp`);
    assert.ok(scene.includes("commitCrime(wanted, 'hitPedestrian', nowSec)"), `${realm} wanted heat`);
    assert.ok(scene.includes(`origin: '${realm}'`), `${realm} soul arrival`);
    assert.ok(scene.includes('vehicleRamDamage(Math.abs(player.inVehicle.speed || 0))'), `${realm} ram`);
    assert.ok(scene.includes('showTracer'), `${realm} shot indicator`);
    assert.ok(scene.includes('if (player.inVehicle) return { hit: false };'), `${realm} on foot only`);
    const page = read(pagePath);
    assert.ok(page.includes('controlsBottom + 76'), `${realm} cluster above touch row`);
    assert.ok(page.includes('pedestrian_hit'), `${realm} hit message`);
    assert.ok(page.includes('hideCharacterPicker={combat.combatOn}'),
      `${realm} core picker stands down in combat`);
  }
  // Babel pedestrians are CGI-owned; the scene collects their
  // meshes by name/index so the downed hide, and targets through
  // the same operator the CGI renders from.
  const babel = read('app/babel/gta-scene.js');
  assert.ok(babel.includes("o.name === 'babel-pedestrian'"), 'babel collects CGI ped meshes');
  assert.ok(babel.includes('pedestrianFor(i, Date.now())'), 'babel targets via CGI operator');
  const truman = read('app/truman/gta-scene.js');
  assert.ok(truman.includes('pedestrianAt(i, Date.now(), { x: player.x, z: player.z })'),
    'truman targets via life operator, sidestep included');
});

test('blade-runner: universal seat + vehicle ram + compass/darkness intact', () => {
  const page = read('app/blade-runner/page.jsx');
  assert.ok(page.includes('vehicleRamHits({'));
  assert.ok(page.includes("applyZombieDamage(creature.zombie, hit.damage, now, 'RAM! ')"));
  const brCombat = read('lib/blade-runner/combat.js');
  assert.ok(brCombat.includes("export * from '../combat/core.js'"), 'BR re-exports the core');
  assert.ok(brCombat.includes('deconflictCompassMarkers'), 'compass helpers stay BR-local');
});

test('saber-forge: preview pinned, menu scrolls independently', () => {
  const src = read('app/saber-forge/page.jsx');
  assert.ok(src.includes("height: '100dvh'"), 'fixed-height column');
  assert.ok(src.includes('data-testid="saber-forge-preview-bench"'));
  assert.ok(src.includes('data-testid="saber-forge-menu"'));
  assert.ok(src.includes("overflowY: 'auto'"), 'menu scrolls on its own');
  assert.ok(src.includes('flexShrink: 0'), 'preview never shrinks away');
  const benchAt = src.indexOf('saber-forge-preview-bench');
  const menuAt = src.indexOf('saber-forge-menu');
  assert.ok(benchAt > 0 && menuAt > benchAt, 'preview above the scrolling menu');
});
