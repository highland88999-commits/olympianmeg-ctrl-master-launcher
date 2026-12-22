// tests/blade-runner-combat.test.mjs — ATTACK orb + Enyo combat
// buttons + vehicle ram damage (Merlin, Dec 15, 2026 19:23-19:24).
// Pure combat math (lib/blade-runner/combat.js) + source wiring
// pins for page / CombatHud / world3d / compass.
// Run: node --test tests/blade-runner-combat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  COMBAT_NUMBERS,
  clampCompassXFrac,
  combatConeRad,
  combatProfile,
  combatShotEndpoint,
  createMagazine,
  deconflictCompassMarkers,
  fireIntervalMs,
  isReloading,
  nextWeaponUid,
  saberGuardBlocks,
  settleReload,
  spendRound,
  sprintWanted,
  startReload,
  vehicleRamDamage,
  vehicleRamHits,
} from '../lib/blade-runner/combat.js';
import { aimTapEnd, createAimState, setAimInput, setFiring, setSprintHeld } from '../lib/enyo/aim.js';
import { pickFireTarget } from '../lib/blade-runner/zombies-runtime.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const pageSrc = read('app/blade-runner/page.jsx');
const hudSrc = read('components/combat/AttackOrbCombat.jsx');
const hookSrc = read('components/combat/useCombatMode.js');
const worldSrc = read('app/blade-runner/world3d.js');
const compassSrc = read('components/blade-runner/BladeRunnerCompass.jsx');

const weapon = (weaponClass, damage) => ({
  kind: 'weapon', uid: `u-${weaponClass}`, name: `${weaponClass} test`,
  meta: { weaponClass, damage },
});

test('profile: unequipped keeps the street blaster (20/45/0.21, spends ammo)', () => {
  const p = combatProfile(null);
  assert.equal(p.equipped, false);
  assert.equal(p.damage, 20);
  assert.equal(p.range, 45);
  assert.equal(p.cone, 0.21);
  assert.equal(p.spendsAmmo, true);
});

test('profile: every weapon class hooks up range/cone/damage/hand', () => {
  const firearm = combatProfile(weapon('firearm', 40));
  assert.equal(firearm.hand, 'ranged');
  assert.equal(firearm.damage, 40);
  assert.equal(firearm.range, 38);
  assert.equal(firearm.spendsAmmo, true);
  const bow = combatProfile(weapon('bow', 30));
  assert.equal(bow.hand, 'ranged');
  assert.equal(bow.range, 30);
  for (const cls of ['spear', 'blade', 'blunt', 'staff', 'cane', 'saber']) {
    const p = combatProfile(weapon(cls, 25));
    assert.equal(p.hand, 'melee', cls);
    assert.equal(p.spendsAmmo, false, `${cls} spends no ammo (no RELOAD orb)`);
    assert.ok(p.range < 5, `${cls} is point-blank by design`);
  }
  const saber = combatProfile(weapon('saber', 55));
  assert.ok(saber.bladeColour, 'saber carries its blade colour');
  assert.ok(saber.bladeLengthM > 0, 'saber carries its blade length');
});

test('fire interval per class; ADS tightens the cone', () => {
  assert.equal(fireIntervalMs(combatProfile(null)), 350);
  assert.ok(fireIntervalMs(combatProfile(weapon('firearm', 1))) < 350);
  assert.ok(fireIntervalMs(combatProfile(weapon('bow', 1))) > 350);
  const p = combatProfile(weapon('firearm', 1));
  assert.ok(combatConeRad(p, true) < combatConeRad(p, false));
});

test('magazine: spend, empty auto-reloads, manual reload, settle', () => {
  let mag = createMagazine();
  assert.equal(mag.mag, COMBAT_NUMBERS.magSize);
  const spent = spendRound(mag, 1000);
  assert.equal(spent.fired, true);
  assert.equal(spent.magazine.mag, COMBAT_NUMBERS.magSize - 1);
  mag = startReload(spent.magazine, 1000);
  assert.equal(isReloading(mag, 1100), true);
  assert.equal(spendRound(mag, 1100).fired, false, 'no fire mid-reload');
  mag = settleReload(mag, 1000 + COMBAT_NUMBERS.reloadMs);
  assert.equal(mag.mag, COMBAT_NUMBERS.magSize);
  const empty = spendRound({ mag: 0, reloadingUntilMs: 0 }, 5000);
  assert.equal(empty.fired, false);
  assert.equal(empty.reason, 'empty');
  assert.equal(isReloading(empty.magazine, 5100), true, 'empty trigger starts the reload');
  assert.equal(startReload(createMagazine(), 0).reloadingUntilMs, 0, 'full mag reload is a no-op');
});

test('miss endpoint uses Blade Runner yaw forward (-sin, -cos)', () => {
  // yaw 0 faces -z in Blade Runner (the opposite of Alien/Predator).
  const end = combatShotEndpoint({ x: 10, z: 20, yaw: 0, y: 0 }, 24);
  assert.equal(Math.round(end.x), 10);
  assert.equal(Math.round(end.z), -4);
  const endPi = combatShotEndpoint({ x: 0, z: 0, yaw: Math.PI, y: 0 }, 10);
  assert.equal(Math.round(endPi.z), 10);
});

test('melee reach: pickFireTarget honours the profile range/cone', () => {
  const player = { x: 0, z: 0, yaw: 0 };
  const near = { id: 'a', x: 0, z: -2.5 };
  const far = { id: 'b', x: 0, z: -12 };
  const blade = combatProfile(weapon('blade', 25));
  const hit = pickFireTarget([near, far], {}, player, {
    rangeM: blade.range, coneRad: combatConeRad(blade, false),
  });
  assert.equal(hit.zombie.id, 'a');
  const miss = pickFireTarget([far], {}, player, {
    rangeM: blade.range, coneRad: blade.cone,
  });
  assert.equal(miss, null, 'a blade cannot reach 12 m');
});

test('SWAP cycles backpack weapons and wraps', () => {
  const list = [{ uid: 'a' }, { uid: 'b' }, { uid: 'c' }];
  assert.equal(nextWeaponUid(list, 'a'), 'b');
  assert.equal(nextWeaponUid(list, 'c'), 'a');
  assert.equal(nextWeaponUid(list, null), 'a');
  assert.equal(nextWeaponUid([], 'a'), null);
  assert.equal(nextWeaponUid([{ uid: 'x' }], 'x'), 'x');
});

test('sprint: stick past 0.92 forward or Shift forward; firing cancels (aim.js)', () => {
  assert.equal(sprintWanted({ fwd: 1, strafe: 0 }), true);
  assert.equal(sprintWanted({ fwd: 0.9, strafe: 0 }), false);
  assert.equal(sprintWanted({ fwd: -1, strafe: 0 }), false, 'never backwards');
  assert.equal(sprintWanted({ fwd: 0.5, strafe: 0, run: true }), true);
  const aim = createAimState();
  setAimInput(aim, true);
  assert.equal(aim.aiming, true);
  setSprintHeld(aim, true);
  assert.equal(aim.aiming, false, 'sprint dips ADS');
  setFiring(aim, true);
  assert.equal(aim.sprinting, false, 'firing cancels the sprint');
  // AIM tap-toggle latch (Enyo law).
  assert.deepEqual(aimTapEnd(false), { aiming: true, latched: true });
  assert.deepEqual(aimTapEnd(true), { aiming: false, latched: false });
});

test('saber guard: frontal strike inside the window is turned aside', () => {
  const player = { x: 0, z: 0, yaw: 0 }; // facing -z
  assert.equal(saberGuardBlocks({
    player, zombieX: 0, zombieZ: -1.5, swingAtMs: 1000, nowMs: 1300,
  }), true);
  assert.equal(saberGuardBlocks({
    player, zombieX: 0, zombieZ: 1.5, swingAtMs: 1000, nowMs: 1300,
  }), false, 'behind is not guarded');
  assert.equal(saberGuardBlocks({
    player, zombieX: 0, zombieZ: -1.5, swingAtMs: 1000, nowMs: 1000 + COMBAT_NUMBERS.saberGuardMs + 1,
  }), false, 'window closed');
});

test('vehicle ram damage scales with speed and caps', () => {
  assert.equal(vehicleRamDamage(2), 0, 'a crawl does not ram');
  assert.equal(vehicleRamDamage(5), 30);
  assert.equal(vehicleRamDamage(10), 50);
  assert.equal(vehicleRamDamage(28), 122, 'spinner top speed');
  assert.equal(vehicleRamDamage(60), COMBAT_NUMBERS.vehicle.maxDamage);
});

test('vehicle ram hits: radius, height, per-creature cooldown', () => {
  const creatures = [
    { id: 'a', x: 1, z: 0 },
    { id: 'b', x: 20, z: 0 },
    { id: 'c', x: -1, z: 1 },
  ];
  const hits = vehicleRamHits({
    vehicle: { x: 0, y: 0, z: 0, speed: 10 },
    creatures, lastHitById: { c: 9500 }, nowMs: 10000,
  });
  assert.deepEqual(hits.map((h) => h.id), ['a'], 'b too far, c on cooldown');
  assert.equal(hits[0].damage, 50);
  const high = vehicleRamHits({
    vehicle: { x: 0, y: 30, z: 0, speed: 28 },
    creatures, lastHitById: {}, nowMs: 10000,
  });
  assert.equal(high.length, 0, 'flying over heads does not ram');
  const slow = vehicleRamHits({
    vehicle: { x: 0, y: 0, z: 0, speed: 1 },
    creatures, lastHitById: {}, nowMs: 10000,
  });
  assert.equal(slow.length, 0);
});

test('compass deconfliction: WALLACE pin beats the GOLD diamond', () => {
  const markers = [
    { id: 'city-gold-city', kind: 'gold-city', xFrac: 0.5, distanceM: 900, offscreen: false },
    { id: 'building-wallace-tower', kind: 'building', xFrac: 0.5, distanceM: 900, offscreen: false },
    { id: 'city-teal-city', kind: 'teal-city', xFrac: 0.1, distanceM: 100, offscreen: false },
    { id: 'city-orange-city', kind: 'orange-city', xFrac: 0.9, distanceM: 2000, offscreen: true },
  ];
  const kept = deconflictCompassMarkers(markers);
  assert.deepEqual(kept.map((m) => m.id), ['city-teal-city', 'building-wallace-tower']);
  assert.equal(clampCompassXFrac(0.01), 0.08);
  assert.equal(clampCompassXFrac(0.99), 0.92);
  assert.equal(clampCompassXFrac(0.5), 0.5);
});

test('wiring: ATTACK orb bottom-right prime slot, weapon face art', () => {
  assert.ok(hudSrc.includes('bottom = 96') && hudSrc.includes('right = 16'), 'prime slot anchor');
  assert.ok(hudSrc.includes('size={72}'), 'ATTACK orb');
  assert.ok(hookSrc.includes('backpackWeaponFacePath'), 'class face art');
  assert.ok(pageSrc.includes('<AttackOrbCombat'), 'universal component mounted');
  assert.ok(pageSrc.includes('useCombatMode'), 'universal controller');
  assert.ok(pageSrc.includes("mode === 'walk' && !insideInterior"), 'always on foot on the street');
});

test('wiring: Enyo set — AIM 64 toggle, FIRE 80, left FIRE, JUMP/RELOAD/SWAP 56', () => {
  assert.ok(hudSrc.includes('size={64}'), 'AIM / left FIRE 64');
  assert.ok(hudSrc.includes('size={80}'), 'FIRE 80');
  assert.ok(hudSrc.includes('size={56}'), 'JUMP/RELOAD/SWAP 56');
  assert.ok(hudSrc.includes('spendsAmmo && ('), 'RELOAD only when ammo applies');
  assert.ok(hookSrc.includes('aimTapEnd'), 'Enyo tap-toggle latch');
  assert.ok(hookSrc.includes("from '@/lib/enyo/aim'"), 'aim.js reused as-is');
  assert.ok(!hudSrc.includes('GRENADE') && !hudSrc.includes('CROUCH'), 'Enyo has neither');
});

test('wiring: combat fire uses profile + effects + shared kill path', () => {
  assert.ok(pageSrc.includes('pickFireTarget(z.session.zombies, z.positions, player, {'));
  assert.ok(pageSrc.includes('rangeM: profile.range'));
  assert.ok(pageSrc.includes('pushCombatEffect(c, {'));
  assert.ok(pageSrc.includes('applyZombieDamageRef.current(hit.zombie, damage, Date.now())'));
  assert.ok(pageSrc.includes("recordSoulArrival({"), 'soul heat / Land of the Dead');
  assert.ok(worldSrc.includes('<CombatEffects gameRef={combatRef} />'));
  assert.ok(worldSrc.includes('tickCombatEffects(combat, clampedDt)'));
});

test('wiring: rig applies ADS look/move scales, FOV, sprint, jump', () => {
  assert.ok(worldSrc.includes('lookScale(combat.aim)'));
  assert.ok(worldSrc.includes('moveSpeedScale(combat.aim)'));
  assert.ok(worldSrc.includes('fovFor({ adsFov: COMBAT_NUMBERS.adsFov }'));
  assert.ok(worldSrc.includes('sprintWanted({'));
  assert.ok(worldSrc.includes('vy = COMBAT_NUMBERS.jumpVelocityMps'));
});

test('wiring: vehicle ram reported from spinner + orb, kills shared', () => {
  assert.ok(worldSrc.includes('combat.onVehicleRam({ x: next.x'));
  assert.ok(worldSrc.includes('combat.onVehicleRam({ x: o.x'));
  assert.ok(pageSrc.includes('vehicleRamHits({'));
  assert.ok(pageSrc.includes("applyZombieDamage(creature.zombie, hit.damage, now, 'RAM! ')"));
});

test('wiring: compass deconfliction + clamp + taller strip; darkness floor', () => {
  assert.ok(compassSrc.includes('deconflictCompassMarkers(markers)'));
  assert.ok(compassSrc.includes('clampCompassXFrac(m.xFrac)'));
  assert.ok(compassSrc.includes('BR_COMPASS_H_PX = 56'));
  assert.ok(worldSrc.includes('<ambientLight color="#3a4a6b" intensity={1.0} />'));
  assert.ok(worldSrc.includes('emissiveIntensity={0.3}'));
  assert.ok(worldSrc.includes('metalness={0.25}'));
});

test('wiring: combat stands down mode column + zombies FIRE; toggle clears latches', () => {
  assert.ok(pageSrc.includes('!combatOn && ('), 'mode column stands down in combat');
  assert.ok(pageSrc.includes('controlsHidden={soulOpen || packOpen || vaultPanelOpen || combatOn || insideInterior}'));
  assert.ok(hookSrc.includes('c.aim = createAimState()'), 'latches cleared on exit');
  assert.ok(hookSrc.includes('c.latched = false'));
});
