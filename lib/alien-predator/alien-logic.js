// lib/alien-predator/alien-logic.js — ALIEN world game logic (pure).
//
// One shift in the hive's house (design §6): wake in cryo, work the
// complex, first sign, the hunt, the rescue choice, queen + countdown,
// escape or taken. Contracts: Stalker (one adult), Siege (swarm),
// Rescue (cocooned crew). The tracker gives range/bearing, never
// height or identity. Acid punishes close kills. No economy tie-in.
//
// Derived numbers are gathered in ALIEN_NUMBERS for Merlin's correction.

import {
  clamp, clamp01, collideSolids, dist2d, isObserved, logLine,
  moveToward, poseForState, rngFromSeed, trackerReading,
} from './shared.js';

export const ALIEN_NUMBERS = {
  playerHealth: 100,
  walkSpeed: 4, // Blade Runner universal walk
  runSpeed: 8,
  resinSlowFactor: 0.55,
  droneHealth: 120,
  stalkerHealth: 220,
  queenHealth: 900,
  droneSpeed: 3.4,
  huntSpeed: 5.2,
  pounceSpeed: 9,
  droneDamage: 16,
  queenDamage: 34,
  acidDamage: 22,
  acidRadius: 3.2,
  fireDamage: 34,
  flareRepelRadius: 9,
  trackerRange: 45,
  eggOpenRange: 3.4,
  parasiteLeapRange: 4.2,
  implantationSeconds: 90,
  queenSpawnSeconds: 26,
  countdownSeconds: 150,
  sessionMinutes: { stalker: 10, siege: 15, rescue: 25 },
};

export const ALIEN_BASE = { x: 0, y: 0, z: 26, yaw: Math.PI, pitch: 0 };
export const ALIEN_PORTAL = { x: 0, z: -58, label: 'Hive portal' };

// Solid set dressing (AABBs). The world beyond is endless wasteland;
// these are furniture, never a boundary clamp.
export const ALIEN_SOLIDS = [
  { x: -14, z: 18, w: 8, d: 2 }, { x: 14, z: 18, w: 8, d: 2 },
  { x: -18, z: 2, w: 2, d: 14 }, { x: 18, z: 2, w: 2, d: 14 },
  { x: -10, z: -12, w: 6, d: 4 }, { x: 11, z: -14, w: 7, d: 4 },
  { x: -16, z: -30, w: 5, d: 8 }, { x: 16, z: -30, w: 5, d: 8 },
  { x: 0, z: -44, w: 10, d: 3 },
];

export const ALIEN_STATIONS = {
  cryo: { x: 0, z: 26, label: 'Cryo bay' },
  engineering: { x: -14, z: -6, label: 'Engineering' },
  medical: { x: 14, z: -6, label: 'Medical' },
  cargo: { x: -13, z: -24, label: 'Cargo hold' },
  hive: { x: 0, z: -50, label: 'Hive core' },
  landing: { x: 0, z: 38, label: 'Landing bay' },
};

const OBJECTIVES = {
  stalker: [
    'Restore power in engineering',
    'Recover the tracker and medkit in medical',
    'Seal two vents or drive the stalker off',
    'Stop the queen egg-sac in the hive',
    'Escape through the landing bay',
  ],
  siege: [
    'Restore power in engineering',
    'Recover the tracker and medkit in medical',
    'Hold the barricade through the swarm',
    'Stop the queen egg-sac in the hive',
    'Escape through the landing bay',
  ],
  rescue: [
    'Restore power in engineering',
    'Recover the tracker and medkit in medical',
    'Cut the cocooned crew free in the hive',
    'Stop the queen egg-sac in the hive',
    'Escape through the landing bay',
  ],
};

function makeDrone(id, x, z, health, surface = 'floor') {
  return {
    id, species: 'alien', x, z, y: surface === 'ceiling' ? 5.6 : 0,
    yaw: 0, health, maxHealth: health, state: 'dormant', surface,
    aggro: 0.25, honour: 0, infestation: 0.6, pose: 'alien-freeze',
    stateT: 0, acid: false, moving: false,
  };
}

export function createAlienRun({ contract = 'stalker', seed = 1979, incursion = null } = {}) {
  const mode = OBJECTIVES[contract] ? contract : 'stalker';
  const rng = rngFromSeed(seed);
  const droneCount = mode === 'siege' ? 6 : mode === 'rescue' ? 3 : 1;
  const drones = [];
  for (let i = 0; i < droneCount; i += 1) {
    drones.push(makeDrone(
      `drone-${i + 1}`,
      -12 + rng() * 24,
      -34 - rng() * 18,
      mode === 'stalker' ? ALIEN_NUMBERS.stalkerHealth : ALIEN_NUMBERS.droneHealth,
      i % 2 ? 'ceiling' : 'floor',
    ));
  }
  const state = {
    world: 'alien',
    contract: mode,
    seed,
    time: 0,
    phase: 'briefing', // briefing | work | hunt | countdown | ended
    objectiveIndex: 0,
    objective: OBJECTIVES[mode][0],
    player: {
      x: ALIEN_BASE.x, z: ALIEN_BASE.z, yaw: ALIEN_BASE.yaw, pitch: 0,
      health: ALIEN_NUMBERS.playerHealth, stamina: 100,
      ammo: 24, flares: 4, medkits: 0, carrying: null,
    },
    power: false,
    tracker: false,
    trackerOn: false,
    torch: true,
    sealedVents: 0,
    vents: [
      { id: 'vent-a', x: -8, z: -18, sealed: false },
      { id: 'vent-b', x: 8, z: -18, sealed: false },
      { id: 'vent-c', x: 0, z: -36, sealed: false },
    ],
    eggs: Array.from({ length: 6 }, (_, i) => ({
      id: `egg-${i + 1}`, x: -9 + i * 3.6, z: -52 + (i % 2) * 2.4,
      state: 'closed', openT: 0,
    })),
    parasites: [],
    cocooned: [
      { id: 'crew-1', name: 'Engineer', x: -6, z: -47, rescued: false, timer: ALIEN_NUMBERS.implantationSeconds },
      { id: 'crew-2', name: 'Medic', x: 6, z: -47, rescued: false, timer: ALIEN_NUMBERS.implantationSeconds },
    ],
    drones,
    queen: {
      id: 'queen', species: 'alien', x: 0, z: -56, y: 0, yaw: 0,
      health: ALIEN_NUMBERS.queenHealth, maxHealth: ALIEN_NUMBERS.queenHealth,
      state: 'queen', pose: 'alien-queen', eggSac: true, spawnT: ALIEN_NUMBERS.queenSpawnSeconds,
      aggro: 0.4, honour: 0, infestation: 1, moving: false,
    },
    hazards: [], // acid pools {x,z,r,t}
    infestation: mode === 'siege' ? 0.55 : 0.35,
    rescued: 0,
    kills: 0,
    score: 0,
    countdown: null,
    outcome: null,
    log: ['Cryo bay. Amber light. The complex is too quiet.'],
    incursion: null,
    portal: { ...ALIEN_PORTAL, state: 'open' },
    rngState: seed,
  };
  if (incursion && incursion.species === 'predator') {
    state.incursion = {
      id: 'incursion-predator', species: 'predator',
      x: ALIEN_PORTAL.x + 2, z: ALIEN_PORTAL.z + 3, y: 0, yaw: 0,
      health: incursion.health, maxHealth: incursion.maxHealth,
      honour: incursion.honour, infestation: incursion.infestation,
      aggro: incursion.aggro, state: 'observe', pose: 'predator-crouch', moving: false,
    };
    logLine(state, 'Something tall crossed through the hive portal. It is hunting too.');
  }
  return state;
}

function setObjective(state, index) {
  state.objectiveIndex = index;
  state.objective = OBJECTIVES[state.contract][index] || 'Escape';
}

function damagePlayer(state, amount, why) {
  if (state.outcome) return;
  state.player.health = clamp(state.player.health - amount, 0, ALIEN_NUMBERS.playerHealth);
  if (why) logLine(state, why);
  if (state.player.health <= 0) {
    state.outcome = 'taken';
    state.phase = 'ended';
    logLine(state, 'Taken alive. The hive keeps what it catches.');
  }
}

function nearestStation(state) {
  let best = null;
  for (const [key, s] of Object.entries(ALIEN_STATIONS)) {
    const d = dist2d(state.player, s);
    if (!best || d < best.d) best = { key, ...s, d };
  }
  return best;
}

/** Context interaction: work objectives, rescue, egg-sac, escape. */
export function alienInteract(state) {
  if (state.phase === 'briefing') {
    state.phase = 'work';
    logLine(state, 'Shift started. Ordinary work first. Fear later.');
    return state;
  }
  if (state.outcome) return state;
  const p = state.player;
  const near = nearestStation(state);

  if (state.objectiveIndex === 0 && near.key === 'engineering' && near.d < 7) {
    state.power = true;
    setObjective(state, 1);
    logLine(state, 'Power restored. Somewhere above, a vent grille hangs loose.');
    return state;
  }
  if (state.objectiveIndex === 1 && near.key === 'medical' && near.d < 7) {
    state.tracker = true;
    state.trackerOn = true;
    p.medkits += 2;
    state.phase = 'hunt';
    setObjective(state, 2);
    for (const d of state.drones) if (d.state === 'dormant') d.state = 'stalk';
    logLine(state, 'Tracker recovered. First blip. No body. No height. Just closing.');
    return state;
  }
  // Rescue cocooned crew whenever close, any objective stage.
  for (const c of state.cocooned) {
    if (!c.rescued && dist2d(p, c) < 3.2) {
      c.rescued = true;
      state.rescued += 1;
      state.score += 250;
      logLine(state, `${c.name} cut free, breathing. Run.`);
      if (state.contract === 'rescue' && state.objectiveIndex === 2 && state.rescued >= 2) {
        setObjective(state, 3);
      }
      return state;
    }
  }
  if (state.objectiveIndex === 3 && dist2d(p, state.queen) < 8 && state.queen.eggSac) {
    state.queen.eggSac = false;
    state.queen.state = 'queen-call';
    state.queen.aggro = 1;
    state.infestation = clamp01(state.infestation - 0.25);
    state.score += 500;
    setObjective(state, 4);
    state.phase = 'countdown';
    state.countdown = ALIEN_NUMBERS.countdownSeconds;
    for (const d of state.drones) if (d.health > 0) d.state = 'queen-call';
    logLine(state, 'Egg-sac destroyed. Production stops. The queen screams the hive awake. Countdown running.');
    return state;
  }
  if (state.objectiveIndex === 4 && near.key === 'landing' && near.d < 8) {
    const best = state.rescued >= 2 && !state.queen.eggSac;
    state.outcome = best ? 'escape-best' : 'escape';
    state.phase = 'ended';
    state.score += 1000 + state.rescued * 250 + Math.round(p.health * 5);
    logLine(state, best
      ? 'Dropship away. Survivors aboard. The hive goes dark behind you.'
      : 'Dropship away. You live. What you left behind keeps growing.');
    return state;
  }
  logLine(state, near.d < 9 ? `${near.label}: nothing to work here yet.` : 'Nothing within reach.');
  return state;
}

export function alienFire(state) {
  const p = state.player;
  if (state.outcome || state.phase === 'briefing') return state;
  if (p.ammo <= 0) { logLine(state, 'Empty. The click is louder than the tracker.'); return state; }
  p.ammo -= 1;
  const targets = [...state.drones.filter((d) => d.health > 0), state.queen]
    .filter((t) => t.health > 0)
    .sort((a, b) => dist2d(p, a) - dist2d(p, b));
  const target = targets.find((t) => dist2d(p, t) < 34 && isObserved(p, t, 0.5));
  if (!target) { logLine(state, 'Rounds into resin and steam. The blip keeps closing.'); return state; }
  target.health = Math.max(0, target.health - ALIEN_NUMBERS.fireDamage);
  target.aggro = 1;
  const d = dist2d(p, target);
  if (d < ALIEN_NUMBERS.acidRadius) {
    damagePlayer(state, ALIEN_NUMBERS.acidDamage, 'Acid spray. Close kills cost blood.');
    state.hazards.push({ x: target.x, z: target.z, r: 2.2, t: 18 });
  }
  if (target.health <= 0 && target.id !== 'queen') {
    target.state = 'dead';
    target.pose = 'ko';
    state.kills += 1;
    state.score += 150;
    state.hazards.push({ x: target.x, z: target.z, r: 2.6, t: 24 });
    logLine(state, 'Drone down. Acid eats the floor where it fell.');
    if (state.contract === 'siege' && state.objectiveIndex === 2
      && state.drones.every((x) => x.health <= 0)) setObjective(state, 3);
  } else if (target.id === 'queen' && target.health <= 0) {
    target.state = 'dead';
    state.score += 1000;
    if (state.queen.eggSac) {
      state.queen.eggSac = false;
      if (state.objectiveIndex < 4) setObjective(state, 4);
      state.phase = 'countdown';
      state.countdown = ALIEN_NUMBERS.countdownSeconds;
    }
    logLine(state, 'The queen falls. Acid floods the chamber. Move.');
  } else {
    target.state = target.health < target.maxHealth * 0.35 ? 'wounded' : 'retreat';
    logLine(state, 'Hit. It folds into the vents, bleeding acid.');
  }
  return state;
}

export function alienFlare(state) {
  const p = state.player;
  if (p.flares <= 0) { logLine(state, 'No flares left.'); return state; }
  p.flares -= 1;
  let driven = 0;
  for (const d of state.drones) {
    if (d.health > 0 && dist2d(p, d) < ALIEN_NUMBERS.flareRepelRadius) {
      d.state = 'retreat'; driven += 1;
    }
  }
  // Burning eggs from range is the safe answer.
  for (const egg of state.eggs) {
    if (egg.state !== 'burned' && dist2d(p, egg) < 12) {
      egg.state = 'burned';
      state.score += 75;
    }
  }
  logLine(state, driven ? 'Flare light. It recoils from the burn.' : 'Flare lit. Resin shines. Nothing moves. Yet.');
  return state;
}

export function alienSealVent(state) {
  const p = state.player;
  const vent = state.vents.find((v) => !v.sealed && dist2d(p, v) < 5);
  if (!vent) { logLine(state, 'No vent grille within welding reach.'); return state; }
  vent.sealed = true;
  state.sealedVents += 1;
  state.score += 100;
  logLine(state, 'Vent welded shut. It will test the seal, then find another road.');
  if (state.contract === 'stalker' && state.objectiveIndex === 2 && state.sealedVents >= 2) {
    setObjective(state, 3);
  }
  return state;
}

export function alienMedkit(state) {
  const p = state.player;
  if (p.medkits <= 0) { logLine(state, 'No medkits. Medical is a long walk back.'); return state; }
  p.medkits -= 1;
  p.health = clamp(p.health + 45, 0, ALIEN_NUMBERS.playerHealth);
  logLine(state, 'Patched up. Hands still shaking.');
  return state;
}

function tickDrone(state, drone, dt) {
  if (drone.health <= 0) { drone.moving = false; return; }
  const p = state.player;
  const d = dist2d(drone, p);
  drone.stateT += dt;
  const observed = state.torch && d < 26 && isObserved(p, drone, 0.55);
  if (state.phase === 'hunt' || state.phase === 'countdown') {
    if (drone.state === 'dormant') drone.state = 'stalk';
    if (drone.state === 'stalk' && d < 24) drone.state = 'probe';
    if (drone.state === 'probe' && (d < 13 || p.carrying)) drone.state = 'hunt';
    if (drone.state === 'retreat' && drone.stateT > 4) { drone.state = 'stalk'; drone.stateT = 0; }
    if (drone.state === 'queen-call') drone.state = 'hunt';
  }
  let target = null;
  let speed = ALIEN_NUMBERS.droneSpeed;
  if (drone.state === 'stalk') {
    // Parallel route: offset from the player, ceiling when possible.
    target = { x: p.x + (drone.id.endsWith('1') ? -10 : 10), z: p.z - 8 };
    drone.surface = state.sealedVents >= 2 ? 'floor' : 'ceiling';
  } else if (drone.state === 'probe') {
    target = { x: p.x, z: p.z - 6 };
    if (observed) speed *= 0.25; // freezes under the torch
  } else if (drone.state === 'hunt' || drone.state === 'wounded') {
    target = p;
    speed = drone.state === 'wounded' ? ALIEN_NUMBERS.droneSpeed : ALIEN_NUMBERS.huntSpeed;
    drone.surface = d < 7 ? 'floor' : drone.surface;
  } else if (drone.state === 'retreat') {
    target = { x: drone.x + (drone.x - p.x), z: drone.z - 18 };
    speed = ALIEN_NUMBERS.huntSpeed;
    drone.surface = 'ceiling';
  }
  drone.y = drone.surface === 'ceiling' ? 5.6 : 0;
  drone.moving = false;
  if (target && state.phase !== 'briefing') {
    const before = { x: drone.x, z: drone.z };
    moveToward(drone, target, speed, dt);
    const fixed = collideSolids(drone, ALIEN_SOLIDS, 0.5);
    drone.x = fixed.x; drone.z = fixed.z;
    drone.moving = dist2d(before, drone) > 0.001;
  }
  if (d < 2.1 && drone.surface === 'floor' && state.phase !== 'briefing') {
    drone.pose = 'alien-pounce';
    damagePlayer(state, ALIEN_NUMBERS.droneDamage * dt * 2.2, null);
    if (state.player.health > 0 && Math.floor(drone.stateT * 2) !== Math.floor((drone.stateT - dt) * 2)) {
      logLine(state, 'Claws. Tail. It is trying to take you alive.');
    }
  } else {
    drone.pose = poseForState('alien', drone.state, drone.moving);
  }
}

export function tickAlien(state, dt, input = {}) {
  const step = clamp(dt, 0, 0.1);
  if (state.outcome) return state;
  state.time += step;
  const p = state.player;
  // Player movement — endless, resin slows, solids are furniture.
  const inResin = p.z < -38;
  const speed = (input.run ? ALIEN_NUMBERS.runSpeed : ALIEN_NUMBERS.walkSpeed)
    * (inResin ? ALIEN_NUMBERS.resinSlowFactor : 1);
  if (input.fwd || input.strafe) {
    const sin = Math.sin(p.yaw);
    const cos = Math.cos(p.yaw);
    const nx = p.x + (sin * (input.fwd || 0) + cos * (input.strafe || 0)) * speed * step;
    const nz = p.z + (cos * (input.fwd || 0) - sin * (input.strafe || 0)) * speed * step;
    const fixed = collideSolids({ x: nx, z: nz }, ALIEN_SOLIDS, 0.45);
    p.x = fixed.x; p.z = fixed.z;
    p.stamina = clamp(p.stamina - (input.run ? step * 9 : -step * 6), 0, 100);
  } else {
    p.stamina = clamp(p.stamina + step * 10, 0, 100);
  }

  for (const drone of state.drones) tickDrone(state, drone, step);

  // Queen: production while she lives, defence when threatened.
  const q = state.queen;
  if (q.health > 0 && q.eggSac && state.phase !== 'briefing') {
    q.spawnT -= step;
    if (q.spawnT <= 0) {
      q.spawnT = ALIEN_NUMBERS.queenSpawnSeconds;
      const alive = state.drones.filter((d) => d.health > 0).length;
      if (alive < 8) {
        state.drones.push(makeDrone(`drone-${state.drones.length + 1}`, q.x + 4, q.z + 4, ALIEN_NUMBERS.droneHealth));
        logLine(state, 'The egg-sac pulses. Something new unfolds in the resin.');
      }
      state.infestation = clamp01(state.infestation + 0.03);
    }
  }
  if (q.health > 0 && dist2d(p, q) < 4.5 && state.phase !== 'briefing') {
    damagePlayer(state, ALIEN_NUMBERS.queenDamage * step * 1.6, null);
  }

  // Lifecycle: eggs open for a warm, still body; parasites leap.
  const playerStill = !input.fwd && !input.strafe;
  for (const egg of state.eggs) {
    if (egg.state === 'closed' && dist2d(p, egg) < ALIEN_NUMBERS.eggOpenRange && playerStill) {
      egg.state = 'opening';
      logLine(state, 'An egg opens. Petals. Wet sound. Move.');
    } else if (egg.state === 'opening') {
      egg.openT += step;
      if (egg.openT > 1.6) {
        egg.state = 'spent';
        state.parasites.push({ id: `parasite-${egg.id}`, x: egg.x, z: egg.z, state: 'leap', t: 0 });
      }
    }
  }
  for (const par of state.parasites) {
    if (par.state !== 'leap') continue;
    par.t += step;
    moveToward(par, p, 6.5, step);
    if (dist2d(par, p) < 1.1) {
      par.state = 'latched';
      damagePlayer(state, 18, 'It latches on. Tearing it free costs skin and time.');
    } else if (par.t > 5) par.state = 'spent';
  }
  // Cocooned crew timers.
  for (const c of state.cocooned) {
    if (!c.rescued && state.phase === 'hunt') c.timer = Math.max(0, c.timer - step);
  }
  // Acid hazards.
  state.hazards = state.hazards.filter((h) => (h.t -= step) > 0);
  for (const h of state.hazards) {
    if (dist2d(p, h) < h.r) damagePlayer(state, 7 * step, null);
  }
  // Siege objective can also complete by sealing + surviving.
  if (state.contract === 'siege' && state.objectiveIndex === 2
    && state.drones.every((d) => d.health <= 0)) setObjective(state, 3);

  if (state.phase === 'countdown' && state.countdown != null) {
    state.countdown -= step;
    if (state.countdown <= 0 && !state.outcome) {
      state.outcome = 'reactor';
      state.phase = 'ended';
      logLine(state, 'Countdown ends in light. The complex takes the hive with it.');
    }
  }
  state.score += step * (state.phase === 'hunt' ? 1 : 0);
  return state;
}

export function alienSnapshot(state) {
  const contacts = [
    ...state.drones.filter((d) => d.health > 0).map((d) => ({ id: d.id, x: d.x, z: d.z, moving: d.moving })),
    ...(state.queen.health > 0 ? [{ id: 'queen', x: state.queen.x, z: state.queen.z, moving: false }] : []),
    { id: 'machinery', x: -14, z: -6, moving: state.power },
    ...(state.incursion ? [{ id: state.incursion.id, x: state.incursion.x, z: state.incursion.z, moving: state.incursion.moving }] : []),
  ];
  const tracker = state.trackerOn
    ? trackerReading(state.player, contacts, ALIEN_NUMBERS.trackerRange)
    : { contacts: [], nearestRange: null, beepInterval: null };
  return {
    world: 'alien',
    contract: state.contract,
    phase: state.phase,
    objective: state.objective,
    objectiveIndex: state.objectiveIndex,
    health: Math.round(state.player.health),
    stamina: Math.round(state.player.stamina),
    ammo: state.player.ammo,
    flares: state.player.flares,
    medkits: state.player.medkits,
    tracker: state.tracker,
    trackerOn: state.trackerOn,
    torch: state.torch,
    nearestRange: tracker.nearestRange,
    beepInterval: tracker.beepInterval,
    contacts: tracker.contacts.length,
    infestation: Math.round(state.infestation * 100),
    rescued: state.rescued,
    kills: state.kills,
    sealedVents: state.sealedVents,
    queenHealth: Math.max(0, Math.round(state.queen.health)),
    eggSac: state.queen.eggSac,
    countdown: state.countdown == null ? null : Math.max(0, Math.ceil(state.countdown)),
    score: Math.round(state.score),
    outcome: state.outcome,
    log: state.log.slice(-3),
  };
}
