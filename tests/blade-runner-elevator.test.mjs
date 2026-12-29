import assert from 'node:assert';
import { advanceDoorT, bridgePlate, containRiderInCar, floorLabel, floorOptions, liftNearPlayer, liftWaitsAtStop, nextLiftAction, rideDurationS } from '../lib/blade-runner/elevator.js';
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

// Top floor actually shows (Merlin Dec 28 footage: chose a floor,
// car never took him up): picker marks TOP, rider is carried with
// the car, doorway boarding assist, wider car ground window.
ok(floorOptions({ stops: umbStops })[0].isTop === true && floorOptions({ stops: umbStops })[0].y === 84, 'picker top floor marked');
ok(world3d.includes('boardWalker') && world3d.includes('atCarDoor'), 'doorway boarding assist');
ok(world3d.includes('containRiderInCar(lift, walker, st.y)'), 'rider contained+carried');
const interiorsSrc = readFileSync(new URL('../lib/blade-runner/interiors.js', import.meta.url), 'utf8');
ok(interiorsSrc.includes('car.y <= y + 1.2 && car.y >= y - 1.2'), 'car ground window wider than ride step');
// Bigger frame over Umbrella portals gone (Merlin Dec 28): the
// 6x6.5 city-neon frame + glow in ZombiesScene removed; the
// 3x4 portal frame with logo disc stands alone.
const zombiesScene = readFileSync(new URL('../components/blade-runner/ZombiesScene.jsx', import.meta.url), 'utf8');
ok(!zombiesScene.includes('portalGlowRef') && !zombiesScene.includes('args={[5.6, 6.4]}') && !zombiesScene.includes('args={[6, 0.16, 0.16]}'), 'bigger umbrella portal frame gone');
console.log(`umbrella-topfloor: included in ${n} checks`);

ok(floorLabel(umbStops, 49.937321777704) === '12' && !floorLabel(umbStops, 83.726).includes('.'), 'clean label between stops');
const w={x:cx+99,z:cz-99,y:0,vy:-9}; containRiderInCar(lift,w,42);
ok(Math.abs(w.x-cx)<=lift.car.w/2 && Math.abs(w.z-cz)<=lift.car.d/2 && w.y===42 && w.vy===0,'cannot fall out car');
ok(liftWaitsAtStop({riding:false,targetY:null}) && !liftWaitsAtStop({riding:true,targetY:null}),'car waits at floor');
ok(!world3d.includes('st.dwell >= ELEVATOR_DWELL_S'),'no dwell auto-depart');
console.log(`elevator-wait: included in ${n} checks`);

// Door + bridge (Merlin Dec 29): opens/extends on arrival+boarding,
// retracts before ride, flush no gap.
ok(advanceDoorT(0,0.3,true)===0.5 && advanceDoorT(0.5,0.3,true)===1 && advanceDoorT(1,0.6,false)===0,'door animates open/close');
const east={shaft:{minX:0.5,maxX:5,minZ:-2,maxZ:2},car:{w:4.5,d:4},doorFace:'east'};
const bp=bridgePlate(east,84,1);
ok(bp.minX===5 && bp.maxX===5.6 && bp.y===84 && bp.maxZ-bp.minZ===4,'east bridge flush car edge to floor');
ok(bridgePlate(east,84,0)===null && bridgePlate(east,84,0.5).maxX<bp.maxX,'bridge retracts');
const north={shaft:{minX:-2,maxX:2,minZ:-2,maxZ:2},car:{w:3,d:3}};
const np=bridgePlate(north,0,1);
ok(np.maxZ===-1.5 && np.minZ===-2.6 && np.y===0,'north bridge flush');
ok(world3d.includes('pendingRide') && world3d.includes('bridgePlate(lift, st.y, st.doorT)'),'ride waits retract, bridge drawn+walkable');
console.log(`elevator-bridge: included in ${n} checks`);
