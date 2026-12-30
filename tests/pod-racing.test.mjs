import assert from 'node:assert';
import {
  POD_RACE_SCALE, POD_RACE_COUNT, POD_PLAYER_SLOT, gridSlots, raceGates,
  createRace, stepRace, aiInput, damagePod, collisionDamage, wallDamage,
  stepPodSystems, respawnPose, standings, racerPlace,
  cutsceneState, startCutsceneCamera, finishCutsceneCamera,
  POD_CUTSCENE_TOTAL, POD_FINISH_CUTSCENE,
} from '../lib/pod-racing/race.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

ok(POD_RACE_COUNT === 5, 'five pods');
ok(POD_RACE_SCALE === 0.6, 'shrunken to size');

/* Grid: 5 slots behind the line, player middle, facing course. */
const start = { x: 25, z: 55, yaw: 1.99 };
const slots = gridSlots(start);
ok(slots.length === 5, 'grid of five');
ok(slots.every((s) => s.yaw === start.yaw), 'all face down course');
const f = { x: -Math.sin(start.yaw), z: -Math.cos(start.yaw) };
for (const s of slots) {
  const behind = (s.x - start.x) * f.x + (s.z - start.z) * f.z;
  ok(behind < -5, 'slot behind start line');
}
for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
  ok(Math.hypot(slots[i].x - slots[j].x, slots[i].z - slots[j].z) > 5, 'slots never overlap');
}
ok(POD_PLAYER_SLOT === 2, 'player middle slot');

/* Gates: checkpoints after start + target + start/finish. */
const mission = {
  checkpoints: [
    { x: 25, z: 55, r: 7, label: 'Canyon Gate' },
    { x: -20, z: 75, r: 7, label: 'Spine' },
    { x: -50, z: 40, r: 7, label: 'Arch' },
  ],
  target: { x: -84, z: 44, r: 8, label: 'Finish' },
};
const gates = raceGates(mission);
ok(gates.length === 4 && gates[3].label === 'Start / Finish', 'lap closes at start line');

const racers = ['a', 'b', 'you', 'c', 'd'].map((id, i) => ({
  id, name: id, ai: i !== 2, skill: 0.95,
}));
const race = createRace({ gates, laps: 3, racers });
ok(race.phase === 'countdown', 'countdown first');
let events = stepRace(race, POD_CUTSCENE_TOTAL + 0.1, {});
ok(race.phase === 'racing' && events.some((e) => e.type === 'go'), 'GO after countdown');

/* Drive the player through every gate for 3 laps -> finish place 1. */
const positions = {};
for (const r of race.racers) positions[r.id] = { x: 0, z: 0 };
let finish = null;
for (let lap = 0; lap < 3; lap++) {
  for (const g of gates) {
    positions.you = { x: g.x, z: g.z };
    events = stepRace(race, 0.1, positions);
    const fin = events.find((e) => e.type === 'finish');
    if (fin) finish = fin;
  }
}
ok(finish && finish.place === 1, 'player finishes after 3 laps');
ok(racerPlace(race, 'you') === 1, 'standings put finisher first');
ok(standings(race).length === 5, 'standings list all five');

/* Damage points: collisions, walls, blow up, respawn patched. */
ok(collisionDamage(2) === 0, 'gentle touch no damage');
ok(collisionDamage(20) > 20, 'hard hit heavy damage');
ok(wallDamage(4, 0.5) === 0, 'slow scrape no damage');
ok(wallDamage(28, 0.4) > 15, 'fast wall strike damages');
const race2 = createRace({ gates, laps: 3, racers });
stepRace(race2, POD_CUTSCENE_TOTAL + 0.1, {});
ok(damagePod(race2, 'a', 60) === null, 'hurt not blown');
ok(damagePod(race2, 'a', 50) === 'blown', 'blows up at 100 points');
ok(damagePod(race2, 'a', 50) === null, 'wreck takes no more damage');
const ra = race2.racers[0];
ra.lastGate = 1;
const pose = respawnPose(race2, ra, slots);
ok(pose.x === gates[1].x && pose.z === gates[1].z, 'respawn at last gate');
events = stepRace(race2, 3.1, positions);
ok(events.some((e) => e.type === 'respawn' && e.id === 'a'), 'respawn event fires');
ok(ra.damage === 45 && ra.heat === 0, 'respawn patched, heat dumped');

/* Boost cooks, repair sacrifices speed and fixes, heat blows. */
const r3 = { damage: 50, heat: 0, blownT: 0 };
let sys = stepPodSystems(r3, 1, { boost: true });
ok(sys.boost && sys.scale > 1.1 && r3.heat === 26, 'boost fast, heat builds');
sys = stepPodSystems(r3, 1, { repair: true });
ok(sys.scale === 0.42 && r3.damage === 41 && r3.heat === 0, 'repair slow, fixes, cools');
const r4 = { damage: 99, heat: 100, blownT: 0 };
sys = stepPodSystems(r4, 1, { boost: true });
ok(sys.overheated && r4.blownT > 0, 'sustained overheat blows the pod');

/* AI steers at its gate, boosts cool straights, repairs hurt. */
const race3 = createRace({ gates, laps: 3, racers });
stepRace(race3, POD_CUTSCENE_TOTAL + 0.1, {});
const ai = race3.racers[0];
const gate = gates[ai.gate];
const behind = { x: gate.x + 40, z: gate.z, yaw: Math.atan2(-(gate.x - (gate.x + 40)), 0) };
let input = aiInput(race3, ai, behind);
ok(input.fwd > 0.5 && Math.abs(input.turn) < 0.2, 'AI drives at gate');
ai.damage = 80;
input = aiInput(race3, ai, behind);
ok(input.repair && !input.boost, 'hurt AI repairs instead of boosting');


/* Start cutscene: sweep -> ignite -> 3-2-1 -> GO. */
ok(cutsceneState(0).stage === 'sweep', 'aerial sweep first');
ok(cutsceneState(3).stage === 'ignite' && cutsceneState(3).ignite > 0, 'engines ignite, arc up');
ok(cutsceneState(4.2).number === 3 && cutsceneState(6.2).number === 1, 'countdown numbers');
ok(cutsceneState(POD_CUTSCENE_TOTAL).stage === 'go', 'GO at cutscene end');
const camA = startCutsceneCamera(0, start, 0);
const camB = startCutsceneCamera(4, start, 0);
const camC = startCutsceneCamera(POD_CUTSCENE_TOTAL, start, 0);
ok(camA.y > 20, 'aerial over grandstands');
ok(camB.y < camA.y && camC.y < 8, 'sweeps low to behind the pod');
ok(Math.hypot(camC.x - start.x, camC.z - start.z) > 10, 'settles behind grid, not on it');
/* Finish celebration orbit circles the pod. */
const orb1 = finishCutsceneCamera(0, { x: 10, z: 20, yaw: 1 }, 0);
const orb2 = finishCutsceneCamera(2, { x: 10, z: 20, yaw: 1 }, 0);
ok(Math.abs(Math.hypot(orb1.x - 10, orb1.z - 20) - 13) < 0.01, 'orbit radius held');
ok(Math.hypot(orb1.x - orb2.x, orb1.z - orb2.z) > 5, 'orbit actually moves');
ok(POD_FINISH_CUTSCENE > 3, 'celebration lasts');

console.log('pod-racing', n, 'checks pass');
