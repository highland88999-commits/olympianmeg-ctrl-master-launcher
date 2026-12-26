// tests/undecided-big2.test.mjs — Merlin Dec 26 2026 undecided
// queue batch 6 (big builds part 2): open-world ice monster +
// ice dragon hunting, Anti-Life kill field + LOTD Hell portal,
// guillotine machine behind Paris spawn.
// Run: node tests/undecided-big2.test.mjs (from the repo root).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HUNT_KINDS, bossEnraged, bossHpFor, enemyStep, huntDamage,
  isMeleeProfile, miniHpFor, strikeReachM, waveComposition,
} from '../lib/ice-hunt/hunt.js';
import {
  DEATH_ORIGIN, DEATH_ROUTE, DRAIN_HP_PER_SEC, HELL_PORTAL_POS,
  HELL_PORTAL_RADIUS_M, KILL_RADIUS_M, drainForTick, drainRunsOn,
  isInHellPortal, secondsToKill,
} from '../lib/anti-life/kill-field.js';
import { SPOT_RADIUS_M } from '../lib/anti-life/lingering.js';
import {
  PARIS_GUILLOTINE, PARIS_GUILLOTINE_TORCHES, SPAWN,
  parisCollide, parisGuillotineSolids, parisLandmarkSolids,
} from '../lib/paris/city.js';
import { copyForOrigin } from '../lib/land-of-the-dead/spirits.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// --- ice hunt rules ---
ok(waveComposition('monster', 1).minis === 5, 'wave 1 = 5 minis');
ok(waveComposition('monster', 3).minis === 9, 'waves grow +2');
ok(waveComposition('dragon', 99).minis === 15, 'wave cap 15 (phone)');
ok(bossHpFor('monster', 1) === HUNT_KINDS.monster.bossHp, 'boss base hp');
ok(bossHpFor('monster', 2) > bossHpFor('monster', 1), 'successor boss stronger');
ok(miniHpFor('dragon', 4) > miniHpFor('dragon', 1), 'minis scale with wave');
ok(isMeleeProfile({ weaponClass: 'blade' }), 'blade is melee');
ok(!isMeleeProfile({ weaponClass: 'firearm' }), 'firearm is ranged');
ok(huntDamage({ damage: 20, weaponClass: 'blade', targetLock: { id: 'x' } }) === 20,
  'locked melee full damage');
ok(huntDamage({ damage: 20, weaponClass: 'firearm', targetLock: { id: 'x' } }) === 10,
  'locked ranged half damage');
ok(huntDamage({ damage: 20, weaponClass: 'firearm' }) === 20, 'unlocked ranged normal');
ok(strikeReachM({ weaponClass: 'blade' }, 3.4) < 8, 'melee reach is arm + body');
ok(strikeReachM({ weaponClass: 'firearm', rangeM: 45 }, 1) === 46, 'ranged reach = profile');
ok(bossEnraged(30, 100) && !bossEnraged(50, 100), 'enrage under a third');
{
  const stats = HUNT_KINDS.monster;
  const mini = { x: 0, z: 0, hp: 30, boss: false, radiusM: 1.15 };
  const step = enemyStep(mini, { x: 20, z: 0 }, [mini], 1, stats);
  ok(step.x > 0 && !step.inRange, 'mini seeks the hunter');
  const near = enemyStep({ ...mini, x: 19 }, { x: 20, z: 0 }, [], 1, stats);
  ok(near.inRange, 'mini in attack range stops');
}

// --- anti-life kill field ---
ok(KILL_RADIUS_M === SPOT_RADIUS_M && KILL_RADIUS_M === 35, 'kill radius exactly 35 m (Merlin Dec 26)');
ok(DRAIN_HP_PER_SEC > 0 && secondsToKill(100, 0) >= 45, 'slow kill: 100 HP takes 45s+');
ok(drainForTick(1) === DRAIN_HP_PER_SEC, 'tick drain');
ok(DEATH_ORIGIN === 'hell' && DEATH_ROUTE === '/land-of-the-dead?from=hell',
  'victims spawn in LOTD under Hell');
ok(copyForOrigin('hell').label.toLowerCase().includes('hell'), 'hell copy exists');
ok(drainRunsOn('/paris') && drainRunsOn('/anti-life'), 'drain runs in living worlds');
ok(!drainRunsOn('/land-of-the-dead'), 'drain pauses among the dead');
ok(isInHellPortal(HELL_PORTAL_POS.x, HELL_PORTAL_POS.z), 'hell portal trigger centre');
ok(!isInHellPortal(0, 0), 'spawn is not in the hell portal');
ok(Math.hypot(HELL_PORTAL_POS.x, HELL_PORTAL_POS.z + 10) > HELL_PORTAL_RADIUS_M + 4,
  'hell portal clear of the return portal (0,-10)');
{
  const heartbeat = read('components/anti-life/LingeringDecay.jsx');
  ok(heartbeat.includes('vitalsDamage(drainForTick(1)'), 'heartbeat drains universal vitals');
  ok(heartbeat.includes('clearCarrier'), 'death clears the carrier');
  ok(heartbeat.includes('DEATH_ROUTE'), 'death routes to LOTD under Hell');
  const lotd = read('app/land-of-the-dead/world3d.js');
  ok(lotd.includes('hell-portal') && lotd.includes('PORTAL BACK TO HELL'),
    'LOTD hell portal arch + label');
  const lotdPage = read('app/land-of-the-dead/page.jsx');
  ok(lotdPage.includes("window.location.assign('/hell')"), 'hell portal goes to /hell');
  ok(lotdPage.includes('The Hell Portal'), 'hell portal named in places list');
}

// --- guillotine behind Paris spawn ---
{
  const fx = -Math.sin(SPAWN.yaw); const fz = -Math.cos(SPAWN.yaw);
  const dx = PARIS_GUILLOTINE.x - SPAWN.x;
  const dz = PARIS_GUILLOTINE.z - SPAWN.z;
  ok(Math.abs(Math.hypot(dx, dz) - 10) < 0.01, 'machine 10 m from spawn');
  ok(dx * fx + dz * fz < -9.9, 'machine is BEHIND spawn (opposite facing)');
  // front (+z local rotated by rotY) points back at the spawn
  const frontX = Math.sin(PARIS_GUILLOTINE.rotY);
  const frontZ = Math.cos(PARIS_GUILLOTINE.rotY);
  ok(frontX * fx + frontZ * fz > 0.99, 'machine front faces the spawn');
  ok(PARIS_GUILLOTINE.scale === 0.01, 'original scene units x0.01');
  ok(PARIS_GUILLOTINE_TORCHES.length === 3, 'three torch braziers');
  const solids = parisLandmarkSolids();
  const atSpawn = parisCollide({ x: SPAWN.x, z: SPAWN.z }, 0.4, solids);
  ok(atSpawn.x === SPAWN.x && atSpawn.z === SPAWN.z, 'spawn itself is not inside a solid');
  const atMachine = parisCollide({ x: PARIS_GUILLOTINE.x, z: PARIS_GUILLOTINE.z }, 0.4, solids);
  ok(Math.hypot(atMachine.x - PARIS_GUILLOTINE.x, atMachine.z - PARIS_GUILLOTINE.z) > 1,
    'machine is solid (push-out)');
  ok(parisGuillotineSolids().length === 4, 'machine + 3 torch solids');
  // one shared builder: /guillotine and Paris build the same machine
  const scene = read('app/guillotine/scene.js');
  const paris = read('components/paris/ParisScene.jsx');
  ok(scene.includes('buildGuillotineMachine(THREE, wrapTex)'), '/guillotine uses shared builder');
  ok(paris.includes('buildGuillotineMachine(THREE, guillotineWrapTex)'), 'Paris uses shared builder');
  ok(paris.includes('guillotine-machine-behind-spawn'), 'Paris machine named');
  const machine = read('lib/guillotine/machine.js');
  ok(machine.includes('BoxGeometry(400, 20, 250)'), 'exact platform dims kept');
  ok(machine.includes('BoxGeometry(40, 600, 40)'), 'exact upright dims kept');
  ok(machine.includes('ruin-steel-plates'), 'exact blade wrap kept');
}

// --- hunt pages: home controls + PvP preserved ---
{
  const monster = read('app/ice-monster/page.jsx');
  const dragon = read('app/ice-dragon/page.jsx');
  const world = read('components/ice-hunt/IceHuntWorld.jsx');
  for (const [name, page] of [['monster', monster], ['dragon', dragon]]) {
    ok(page.includes('ControlsCore'), `${name}: universal controls`);
    ok(page.includes('AttackOrbCombat'), `${name}: ATTACK orb combat`);
    ok(page.includes('getLockFrame'), `${name}: target lock frame`);
    ok(page.includes('IceHuntWorld'), `${name}: open hunt world`);
  }
  ok(monster.includes('ice-monster-first-blood'), 'monster first-blood wired');
  ok(monster.includes('ice-monster-monster-slayer'), 'monster slayer wired');
  ok(dragon.includes('/api/ice-dragon/hunt'), 'PvP hunt API preserved');
  ok(dragon.includes('SET THE DRAGON ON A FRIEND'), 'PvP picker preserved');
  ok(dragon.includes('recallDragon'), 'PvP recall preserved');
  ok(dragon.includes('BACK TO THE FORTRESS'), 'fortress return preserved');
  ok(dragon.includes('alt-slider'), 'flight height slider preserved');
  ok(world.includes('waveComposition'), 'waves in world');
  ok(world.includes('KILL_RADIUS_M'), 'anti-life field kills prey too');
  ok(world.includes('createTravellingEmbodiment'), 'travelling character body');
  ok(!world.includes('clamp') || world.includes('no barriers'), 'no barrier clamp language');
}

console.log(`undecided-big2: ${n} assertions pass`);
