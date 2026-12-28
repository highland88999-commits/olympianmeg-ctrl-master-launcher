import assert from 'node:assert';
import { floorLabel, floorOptions, liftNearPlayer, nextLiftAction, rideDurationS } from '../lib/blade-runner/elevator.js';
import { interiorLayout, interiorIds } from '../lib/blade-runner/interiors.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Labels: Umbrella express, Tyrell tiers, 59-stop pocket tower.
// Umbrella: ALL floors G..21 every 4 m (Merlin Dec 28 — was G/1 express only).
const umbStops = []; for (let y = 0; y <= 84; y += 4) umbStops.push(y);
ok(umbStops.length === 22 && floorLabel(umbStops, 0) === 'G' && floorLabel(umbStops, 4) === '1' && floorLabel(umbStops, 84) === '21', 'umbrella all-floor labels');
ok(floorOptions({ stops: umbStops }).length === 22 && floorOptions({ stops: umbStops })[0].label === '21', 'umbrella picker shows all floors');
const ty = [-4, 0, 27, 51, 73, 93, 111];
ok(floorLabel(ty, -4) === 'B1' && floorLabel(ty, 111) === '5', 'tyrell labels');
const pocket = []; for (let y = -116; y <= 116; y += 4) pocket.push(y);
ok(pocket.length === 59 && floorLabel(pocket, -116) === 'B29' && floorLabel(pocket, 116) === '29', 'pocket labels');
ok(floorOptions({ stops: ty })[0].y === 111, 'top floor first');

// Every interior lift in the registry is operable: options cover all
// stops, and standing in its car at ground shows the orb.
let lifts = 0;
for (const id of interiorIds()) {
  let layout; try { layout = interiorLayout(id); } catch { continue; }
  if (!layout || !layout.lifts) continue;
  for (const lift of layout.lifts) {
    lifts++;
    ok(floorOptions(lift).length === lift.stops.length, `${id} ${lift.id} options`);
    const cx = (lift.shaft.minX + lift.shaft.maxX) / 2;
    const cz = (lift.shaft.minZ + lift.shaft.maxZ) / 2;
    const near = liftNearPlayer(layout, { x: cx, z: cz, y: 0 });
    ok(near && near.inCar, `${id} ${lift.id} in-car orb`);
  }
}
ok(lifts >= 10, `registry lifts covered (${lifts})`);

// Door-side: at a stop near the shaft, orb shows; far away it does not.
for (const city of ['teal-city', 'gold-city', 'orange-city']) {
  const u = interiorLayout(`umbrella-${city}`);
  ok(u.lifts[0].stops.length === 22 && u.lifts[0].stops[21] === 84, `${city} umbrella all floors`);
  ok(u.rooms.length === 22, `${city} umbrella room per floor`);
  for (const y of u.lifts[0].stops.slice(1, -1)) {
    ok(u.groundSurfaces.some((g) => g.y === y), `${city} floor plate y=${y}`);
  }
}
const umb = interiorLayout('umbrella-teal-city');
const lift = umb.lifts[0];
const cx = (lift.shaft.minX + lift.shaft.maxX) / 2;
const cz = (lift.shaft.minZ + lift.shaft.maxZ) / 2;
ok(liftNearPlayer(umb, { x: cx + 4, z: cz, y: 0 }), 'door reach');
ok(!liftNearPlayer(umb, { x: cx + 12, z: cz, y: 0 }), 'far no orb');
ok(!liftNearPlayer(umb, { x: cx + 4, z: cz, y: 42 }), 'between floors no orb');

// State machine.
ok(nextLiftAction({ inCar: true, carY: 0, targetY: 84, playerY: 0 }) === 'ride', 'ride');
ok(nextLiftAction({ inCar: false, carY: 84, targetY: 0, playerY: 0 }) === 'summon', 'summon');
ok(nextLiftAction({ inCar: false, carY: 0, targetY: 84, playerY: 0 }) === 'wait-board', 'wait');
ok(nextLiftAction({ inCar: true, carY: 84, targetY: 84, playerY: 84 }) === 'arrived', 'arrived');
ok(rideDurationS(0, 84) <= 14 && rideDurationS(0, 4) >= 2, 'duration bounds');

console.log(`blade-runner-elevator: ${n} checks pass, ${lifts} lifts`);

// Umbrella logo (approved graphic): one shared load, car-floor disc
// sized to car diameter, front-door + exit portal discs, all 3 cities.
import { readFileSync, existsSync } from 'node:fs';
ok(existsSync(new URL('../public/textures/blade-runner/zombies/umbrella-logo-black.webp', import.meta.url)), 'approved logo file staged');
const world3d = readFileSync(new URL('../app/blade-runner/world3d.js', import.meta.url), 'utf8');
ok(world3d.includes("UMBRELLA_LOGO_PATH = '/textures/blade-runner/zombies/umbrella-logo-black.webp'"), 'logo path');
ok(world3d.includes('radius={Math.min(lift.car.w, lift.car.d) / 2}'), 'car floor disc fits diameter');
ok((world3d.match(/umbrellaLogo=\{isUmbrellaBuilding\(buildingId\)\}/g) || []).length === 2, 'front door + exit portal logo');
ok(world3d.includes("buildingId.startsWith('umbrella-')"), 'all 3 umbrella buildings');
console.log(`umbrella-logo: included in ${n} checks`);
