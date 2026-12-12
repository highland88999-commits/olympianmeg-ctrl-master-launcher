// lib/alien-predator/crossover-logic.js — CROSSOVER logic (pure).
//
// Human caught between species in the shifting pyramid (design §8):
// descend from the ice camp, the captive queen thaws and the egg
// conveyor starts, young hunters arrive for trophies, drones hunt
// hosts and hunters alike. Interrupt the conveyor, rescue hosts,
// earn an honour mark or stay prey, decide the queen, escape.
// Both rite doors stand in the pyramid; home-world portals feed
// genuine incursions with state preserved.
//
// Derived numbers are gathered in CROSSOVER_NUMBERS for Merlin.

import {
  clamp, collideSolids, dist2d, isObserved, logLine,
  moveToward, poseForState, rngFromSeed, trackerReading,
} from './shared.js';

export const CROSSOVER_NUMBERS = {
  playerHealth: 100,
  walkSpeed: 4,
  runSpeed: 8,
  droneHealth: 120,
  hunterHealth: 220,
  queenHealth: 900,
  droneSpeed: 4.6,
  hunterSpeed: 4.2,
  fireDamage: 34,
  shiftSeconds: 110,
  shiftWarningSeconds: 8,
  conveyorEggSeconds: 18,
  implantationSeconds: 120,
  sessionMinutes: { rite: 35, arena: 12 },
};

export const CROSSOVER_BASE = { x: 0, y: 0, z: 42, yaw: Math.PI, pitch: 0 };
export const CROSSOVER_PORTALS = {
  alien: { x: -16, z: -46, href: '/alien', to: 'alien', label: 'Alien rite door' },
  predator: { x: 16, z: -46, href: '/predator', to: 'predator', label: 'Predator rite door' },
};

// Shifting-wall configurations: announced, never a clamp — the
// pyramid always leaves another road.
export const WALL_CONFIGS = [
  [
    { x: -10, z: -6, w: 2, d: 18 }, { x: 10, z: -6, w: 2, d: 18 },
    { x: 0, z: -24, w: 14, d: 2 },
  ],
  [
    { x: -6, z: -14, w: 16, d: 2 }, { x: 8, z: 2, w: 2, d: 16 },
    { x: -14, z: -30, w: 2, d: 14 },
  ],
  [
    { x: 6, z: -14, w: 16, d: 2 }, { x: -8, z: 2, w: 2, d: 16 },
    { x: 14, z: -30, w: 2, d: 14 },
  ],
];

function makeDrone(id, x, z) {
  return {
    id, species: 'alien', x, z, y: 0, yaw: 0,
    health: CROSSOVER_NUMBERS.droneHealth, maxHealth: CROSSOVER_NUMBERS.droneHealth,
    state: 'stalk', pose: 'alien-stalk', moving: false,
    aggro: 0.6, honour: 0, infestation: 0.7,
  };
}
function makeHunter(id, x, z) {
  return {
    id, species: 'predator', x, z, y: 0, yaw: 0,
    health: CROSSOVER_NUMBERS.hunterHealth, maxHealth: CROSSOVER_NUMBERS.hunterHealth,
    state: 'observe', pose: 'predator-crouch', moving: false, cloak: 0.55,
    aggro: 0.4, honour: 55, infestation: 0,
  };
}

export function createCrossoverRun({ seed = 2004, incursion = null } = {}) {
  const rng = rngFromSeed(seed);
  const state = {
    world: 'alien-predator',
    seed,
    time: 0,
    phase: 'briefing', // briefing | descend | rite | escape | ended
    objectiveIndex: 0,
    objective: 'Descend into the pyramid — follow the grinding stone',
    player: {
      x: CROSSOVER_BASE.x, z: CROSSOVER_BASE.z, yaw: CROSSOVER_BASE.yaw, pitch: 0,
      health: CROSSOVER_NUMBERS.playerHealth, ammo: 30, flares: 4,
      carryingWeapon: false,
    },
    torch: true,
    tracker: true,
    conveyorOn: false,
    conveyorT: CROSSOVER_NUMBERS.conveyorEggSeconds,
    eggsLaid: 0,
    hosts: [
      { id: 'host-1', name: 'Archaeologist', x: -7, z: -34, rescued: false, timer: CROSSOVER_NUMBERS.implantationSeconds },
      { id: 'host-2', name: 'Guide', x: 7, z: -34, rescued: false, timer: CROSSOVER_NUMBERS.implantationSeconds },
      { id: 'host-3', name: 'Engineer', x: 0, z: -38, rescued: false, timer: CROSSOVER_NUMBERS.implantationSeconds },
    ],
    drones: [makeDrone('drone-1', -12, -28), makeDrone('drone-2', 12, -28),
      makeDrone('drone-3', -6, -44), makeDrone('drone-4', 6, -44)],
    hunters: [makeHunter('hunter-1', -18, -18), makeHunter('hunter-2', 18, -18)],
    queen: {
      id: 'queen', species: 'alien', x: 0, z: -52, y: 0, yaw: 0,
      health: CROSSOVER_NUMBERS.queenHealth, maxHealth: CROSSOVER_NUMBERS.queenHealth,
      state: 'chained', pose: 'alien-queen', eggSac: true, scale: 2.05,
      aggro: 0.5, honour: 0, infestation: 1, moving: false,
    },
    queenDecision: null, // chained | killed | freed
    alliance: false,
    honourMark: false,
    droppedWeapon: { x: 4, z: -16, taken: false },
    wallConfig: 0,
    shiftT: CROSSOVER_NUMBERS.shiftSeconds,
    shiftWarned: false,
    rescued: 0,
    kills: 0,
    score: 0,
    outcome: null,
    log: ['Ice camp. Below the ice, stone grinds against stone.'],
    incursion: null,
    rng: rng(),
  };
  if (incursion && (incursion.species === 'alien' || incursion.species === 'predator')) {
    const door = CROSSOVER_PORTALS[incursion.species];
    const entity = incursion.species === 'alien'
      ? makeDrone('incursion-alien', door.x, door.z + 3)
      : makeHunter('incursion-predator', door.x, door.z + 3);
    entity.health = incursion.health;
    entity.maxHealth = incursion.maxHealth;
    entity.honour = incursion.honour;
    entity.infestation = incursion.infestation;
    entity.aggro = incursion.aggro;
    state.incursion = entity;
    if (incursion.species === 'alien') state.drones.push(entity);
    else state.hunters.push(entity);
    logLine(state, incursion.species === 'alien'
      ? 'A drone crossed through the alien rite door, already hunting.'
      : 'A hunter crossed through the predator rite door, already watching.');
  }
  return state;
}

function setObjective(state, index, text) {
  state.objectiveIndex = index;
  state.objective = text;
}

function damagePlayer(state, amount, why) {
  if (state.outcome) return;
  state.player.health = clamp(state.player.health - amount, 0, CROSSOVER_NUMBERS.playerHealth);
  if (why) logLine(state, why);
  if (state.player.health <= 0) {
    state.outcome = state.alliance ? 'fallen-ally' : 'taken';
    state.phase = 'ended';
    logLine(state, 'The pyramid keeps another secret.');
  }
}

function earnAlliance(state, why) {
  if (state.alliance) return;
  state.alliance = true;
  state.honourMark = true;
  state.score += 500;
  logLine(state, why);
  logLine(state, 'An honour mark, burned bright. The hunters fight beside you now.');
}

export function crossoverInteract(state) {
  if (state.phase === 'briefing') {
    state.phase = 'descend';
    logLine(state, 'Down the ice shaft. The rite has already begun.');
    return state;
  }
  if (state.outcome) return state;
  const p = state.player;
  // Pyramid entrance triggers the rite.
  if (state.objectiveIndex === 0 && p.z < 14) {
    state.phase = 'rite';
    state.conveyorOn = true;
    setObjective(state, 1, 'Stop the egg conveyor or rescue the hosts');
    logLine(state, 'The queen thaws. Chains sing. The egg conveyor starts moving.');
    return state;
  }
  // Rescue hosts.
  for (const host of state.hosts) {
    if (!host.rescued && dist2d(p, host) < 3.4) {
      host.rescued = true;
      state.rescued += 1;
      state.score += 250;
      logLine(state, `${host.name} cut free from the sacrificial stone.`);
      if (state.objectiveIndex === 1 && (state.rescued >= 2 || !state.conveyorOn)) {
        setObjective(state, 2, 'Decide the queen — chain, kill, or free');
      }
      return state;
    }
  }
  // Conveyor switch.
  if (state.conveyorOn && Math.hypot(p.x - 9, p.z + 40) < 4) {
    state.conveyorOn = false;
    state.score += 300;
    logLine(state, 'Conveyor jammed with a flare casing. No more eggs reach the hosts.');
    if (state.objectiveIndex === 1 && state.rescued >= 1) {
      setObjective(state, 2, 'Decide the queen — chain, kill, or free');
    } else if (state.objectiveIndex === 1) {
      setObjective(state, 1, 'Rescue the hosts before their timers end');
    }
    return state;
  }
  // Pick up / return the hunter weapon.
  if (!state.droppedWeapon.taken && dist2d(p, state.droppedWeapon) < 3) {
    state.droppedWeapon.taken = true;
    p.carryingWeapon = true;
    logLine(state, 'A hunter weapon, warm in your hands. Thief or ally — choose.');
    return state;
  }
  if (p.carryingWeapon) {
    const hunter = state.hunters.find((h) => h.health > 0 && dist2d(p, h) < 4);
    if (hunter) {
      p.carryingWeapon = false;
      earnAlliance(state, 'You return the weapon, handle first. The hunter inclines its head.');
      return state;
    }
  }
  // Escape south through the ice once the queen is decided.
  if (state.objectiveIndex >= 3 && p.z > 36) {
    state.outcome = state.alliance ? 'escape-ally' : 'escape-alone';
    state.phase = 'ended';
    state.score += 1000 + state.rescued * 250;
    logLine(state, state.alliance
      ? 'Ice, dawn, and a hunter watching you leave. Marked. Alive.'
      : 'Ice and dawn. Behind you, the pyramid resets its stones.');
    return state;
  }
  logLine(state, 'Stone, resin, and watching eyes. Nothing to work here.');
  return state;
}

/** Queen decision: first press stops production (chain holds);
 *  second press frees her. Killing her is done with fire. */
export function crossoverQueen(state) {
  const p = state.player;
  if (dist2d(p, state.queen) > 11) {
    logLine(state, 'The queen is deeper in. Follow the chains.');
    return state;
  }
  if (!state.queenDecision) {
    state.queenDecision = 'chained';
    state.queen.eggSac = false;
    state.conveyorOn = false;
    state.score += 400;
    setObjective(state, 3, 'Escape — ice shaft south, or a rite door');
    state.phase = 'escape';
    logLine(state, 'Egg-sac severed, chains hold. Production stops. She will remember you.');
    return state;
  }
  if (state.queenDecision === 'chained') {
    state.queenDecision = 'freed';
    state.queen.state = 'freed';
    state.queen.aggro = 1;
    logLine(state, 'Chains fall. You freed a weapon that will not stay grateful.');
    return state;
  }
  logLine(state, 'The decision is made. Run.');
  return state;
}

export function crossoverFire(state) {
  const p = state.player;
  if (state.outcome || state.phase === 'briefing') return state;
  if (p.ammo <= 0) { logLine(state, 'Empty. Stone echoes the click.'); return state; }
  p.ammo -= 1;
  const targets = [...state.drones, ...state.hunters, state.queen]
    .filter((t) => t.health > 0 && dist2d(p, t) < 34 && isObserved(p, t, 0.5))
    .sort((a, b) => dist2d(p, a) - dist2d(p, b));
  const target = targets[0];
  if (!target) { logLine(state, 'Rounds spark off pyramid stone.'); return state; }
  target.health = Math.max(0, target.health - CROSSOVER_NUMBERS.fireDamage);
  target.aggro = 1;
  if (target.health > 0) {
    logLine(state, target.species === 'alien' ? 'Drone hit. Acid sprays the stone.' : 'Hunter hit. A clicking growl answers.');
    return state;
  }
  state.kills += 1;
  state.score += 200;
  if (target.id === 'queen') {
    state.queenDecision = 'killed';
    state.queen.state = 'dead';
    state.conveyorOn = false;
    for (const d of state.drones) d.aggro = 1;
    setObjective(state, 3, 'Escape — the swarm is furious');
    state.phase = 'escape';
    state.score += 800;
    logLine(state, 'The queen dies screaming. Every drone in the pyramid turns toward you.');
  } else if (target.species === 'alien') {
    target.state = 'dead';
    target.pose = 'ko';
    logLine(state, 'Drone down in acid and stone dust.');
    const hunterWatching = state.hunters.some((h) => h.health > 0 && dist2d(h, p) < 30);
    if (hunterWatching) earnAlliance(state, 'You killed a drone in plain sight of a hunter.');
  } else {
    target.state = 'dead';
    target.pose = 'ko';
    state.alliance = false;
    logLine(state, 'A hunter falls to your fire. No mark for you now.');
  }
  return state;
}

export function crossoverFlare(state) {
  const p = state.player;
  if (p.flares <= 0) { logLine(state, 'No flares left.'); return state; }
  p.flares -= 1;
  let driven = 0;
  for (const d of state.drones) {
    if (d.health > 0 && dist2d(p, d) < 10) { d.state = 'retreat'; driven += 1; }
  }
  logLine(state, driven ? 'Flare light drives the drones back.' : 'Flare lit. Hieroglyphs swim in the glare.');
  return state;
}

function tickDrone(state, drone, dt) {
  if (drone.health <= 0) { drone.moving = false; return; }
  const p = state.player;
  const humans = [p, ...state.hosts.filter((h) => !h.rescued)];
  const hunters = state.hunters.filter((h) => h.health > 0);
  const targets = [...humans, ...hunters];
  const nearest = targets.sort((a, b) => dist2d(drone, a) - dist2d(drone, b))[0];
  if (!nearest || state.phase === 'briefing') { drone.moving = false; return; }
  const fury = state.queenDecision === 'killed' ? 1.35 : 1;
  const speed = drone.state === 'retreat'
    ? CROSSOVER_NUMBERS.droneSpeed
    : CROSSOVER_NUMBERS.droneSpeed * fury * (state.phase === 'descend' ? 0.4 : 1);
  const goal = drone.state === 'retreat'
    ? { x: drone.x + (drone.x - p.x), z: drone.z - 14 }
    : nearest;
  const before = { x: drone.x, z: drone.z };
  moveToward(drone, goal, speed, dt);
  const fixed = collideSolids(drone, WALL_CONFIGS[state.wallConfig], 0.5);
  drone.x = fixed.x; drone.z = fixed.z;
  drone.moving = dist2d(before, drone) > 0.001;
  drone.pose = poseForState('alien', drone.state === 'retreat' ? 'retreat' : 'hunt', drone.moving);
  if (drone.state === 'retreat' && dist2d(drone, p) > 16) drone.state = 'stalk';
  if (dist2d(drone, p) < 2.1) damagePlayer(state, 24 * fury * dt, null);
  for (const h of hunters) {
    if (dist2d(drone, h) < 2.2) h.health = Math.max(0, h.health - 20 * dt);
  }
}

function tickHunter(state, hunter, dt) {
  if (hunter.health <= 0) { hunter.moving = false; hunter.pose = 'ko'; return; }
  const p = state.player;
  const drones = state.drones.filter((d) => d.health > 0);
  const queenThreat = state.queenDecision === 'freed' && state.queen.health > 0;
  let target = null;
  if (queenThreat) target = state.queen;
  else if (drones.length) target = drones.sort((a, b) => dist2d(hunter, a) - dist2d(hunter, b))[0];
  else if (!state.alliance && (p.carryingWeapon || dist2d(hunter, p) < 12)) target = p;
  if (!target || state.phase === 'briefing') {
    hunter.pose = 'predator-crouch';
    hunter.moving = false;
    return;
  }
  const d = dist2d(hunter, target);
  const before = { x: hunter.x, z: hunter.z };
  if (d > 3) {
    moveToward(hunter, target, CROSSOVER_NUMBERS.hunterSpeed, dt);
    const fixed = collideSolids(hunter, WALL_CONFIGS[state.wallConfig], 0.5);
    hunter.x = fixed.x; hunter.z = fixed.z;
  }
  hunter.moving = dist2d(before, hunter) > 0.001;
  hunter.pose = d < 3.2 ? 'predator-blade' : hunter.moving ? 'walk' : 'predator-cannon-aim';
  if (d < 3.2) {
    if (target === p) damagePlayer(state, 30 * dt, null);
    else target.health = Math.max(0, target.health - 42 * dt);
    if (target.health <= 0 && target.species === 'alien' && target.id !== 'queen') {
      target.state = 'dead';
      target.pose = 'ko';
      hunter.honour = clamp((hunter.honour || 50) + 12, 0, 100);
    }
  }
}

export function tickCrossover(state, dt, input = {}) {
  const step = clamp(dt, 0, 0.1);
  if (state.outcome) return state;
  state.time += step;
  const p = state.player;
  const speed = input.run ? CROSSOVER_NUMBERS.runSpeed : CROSSOVER_NUMBERS.walkSpeed;
  if (input.fwd || input.strafe) {
    const sin = Math.sin(p.yaw);
    const cos = Math.cos(p.yaw);
    const nx = p.x + (sin * (input.fwd || 0) + cos * (input.strafe || 0)) * speed * step;
    const nz = p.z + (cos * (input.fwd || 0) - sin * (input.strafe || 0)) * speed * step;
    const fixed = collideSolids({ x: nx, z: nz }, WALL_CONFIGS[state.wallConfig], 0.45);
    p.x = fixed.x; p.z = fixed.z;
  }
  if (state.objectiveIndex === 0 && p.z < 14 && state.phase === 'descend') {
    crossoverInteract(state);
  }
  // Shifting walls: announced by grinding stone, always another road.
  if (state.phase === 'rite' || state.phase === 'escape') {
    state.shiftT -= step;
    if (!state.shiftWarned && state.shiftT <= CROSSOVER_NUMBERS.shiftWarningSeconds) {
      state.shiftWarned = true;
      logLine(state, 'Stone grinds somewhere above. The pyramid is about to shift.');
    }
    if (state.shiftT <= 0) {
      state.shiftT = CROSSOVER_NUMBERS.shiftSeconds;
      state.shiftWarned = false;
      state.wallConfig = (state.wallConfig + 1) % WALL_CONFIGS.length;
      const fixed = collideSolids(p, WALL_CONFIGS[state.wallConfig], 0.45);
      p.x = fixed.x; p.z = fixed.z;
      logLine(state, 'Walls slide. The road you came by is gone; another stands open.');
    }
  }
  // Egg conveyor + host timers.
  if (state.conveyorOn) {
    state.conveyorT -= step;
    if (state.conveyorT <= 0) {
      state.conveyorT = CROSSOVER_NUMBERS.conveyorEggSeconds;
      state.eggsLaid += 1;
      logLine(state, 'Another egg rides the conveyor toward the hosts.');
    }
    for (const host of state.hosts) {
      if (!host.rescued) host.timer = Math.max(0, host.timer - step);
    }
  }
  for (const drone of state.drones) tickDrone(state, drone, step);
  for (const hunter of state.hunters) tickHunter(state, hunter, step);
  // Freed queen rampages.
  const q = state.queen;
  if (state.queenDecision === 'freed' && q.health > 0) {
    const targets = [p, ...state.hunters.filter((h) => h.health > 0)];
    const nearest = targets.sort((a, b) => dist2d(q, a) - dist2d(q, b))[0];
    moveToward(q, nearest, 3.4, step);
    q.moving = true;
    q.pose = 'alien-queen-call';
    if (dist2d(q, p) < 4.5) damagePlayer(state, 40 * step, null);
    if (q.z > 30 && !state.outcome) {
      state.outcome = 'queen-escaped';
      state.phase = 'ended';
      logLine(state, 'She reaches the ice shaft. What follows is on you.');
    }
  }
  return state;
}

export function crossoverSnapshot(state) {
  const contacts = [
    ...state.drones.filter((d) => d.health > 0).map((d) => ({ x: d.x, z: d.z, moving: d.moving })),
    ...state.hunters.filter((h) => h.health > 0).map((h) => ({ x: h.x, z: h.z, moving: h.moving })),
  ];
  const tracker = trackerReading(state.player, contacts, 45);
  return {
    world: 'alien-predator',
    phase: state.phase,
    objective: state.objective,
    objectiveIndex: state.objectiveIndex,
    health: Math.round(state.player.health),
    ammo: state.player.ammo,
    flares: state.player.flares,
    conveyorOn: state.conveyorOn,
    eggsLaid: state.eggsLaid,
    rescued: state.rescued,
    hostsLeft: state.hosts.filter((h) => !h.rescued).length,
    queenState: state.queenDecision || state.queen.state,
    queenHealth: Math.max(0, Math.round(state.queen.health)),
    alliance: state.alliance,
    honourMark: state.honourMark,
    carryingWeapon: state.player.carryingWeapon,
    shiftIn: Math.max(0, Math.ceil(state.shiftT)),
    nearestRange: tracker.nearestRange,
    beepInterval: tracker.beepInterval,
    kills: state.kills,
    score: Math.round(state.score),
    outcome: state.outcome,
    log: state.log.slice(-3),
  };
}

