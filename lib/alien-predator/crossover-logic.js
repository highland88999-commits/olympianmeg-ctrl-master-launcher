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
  clamp, collideSolids, dist2d, hitFlash, isMoving, isObserved, logLine,
  moveToward, poseForState, pushCombatEffect, rngFromSeed, screenMoveVector,
  shotEndpoint, tickCombatEffects, trackerReading,
} from './shared.js';
import {
  HUNT_NUMBERS, backpackWeaponProfile, chooseTarget, cloakOpacity,
  motionFor, packApproachPoint,
} from './hunt.js';
import { canDeflectShot, stampSaberSwing } from '../saber-forge/saber-forge.js';
import { randomRespawnPoint } from '../world/respawn.js';
import { vitalsDamage, vitalsNow, vitalsSpendStamina } from '../vitals/bridge.js';

export const CROSSOVER_BOUNDS = { minX: -24, maxX: 24, minZ: -56, maxZ: 48 };
// Kill chain (Merlin Dec 15): body vanishes, soul event -> hellscape
// ghost (actual model), respawn random NEVER within 100 m of user.
function vanishAndQueueSoul(state, victim) {
  victim.state = 'gone'; victim.pose = 'ko'; victim.moving = false; victim.speed = 0;
  victim.respawnAt = state.time + 20;
  (state.soulEvents = state.soulEvents || []).push({
    kind: 'creature', name: victim.species === 'alien' ? 'Xenomorph drone' : 'Predator hunter',
    model: victim.species === 'alien' ? 'xenomorph' : 'predator',
    origin: 'alien-predator', diedAt: Date.now(),
  });
}
function tickRespawns(state) {
  for (const c of [...state.drones, ...state.hunters]) {
    if (c.state !== 'gone' || state.time < (c.respawnAt || 0)) continue;
    const pt = randomRespawnPoint({ player: state.player, bounds: CROSSOVER_BOUNDS });
    if (!pt) continue; // never within 100 m — stays vanished
    c.x = pt.x; c.z = pt.z; c.health = c.maxHealth; c.state = 'hunt'; c.pose = 'idle'; c.aggro = 0;
  }
}

export const CROSSOVER_NUMBERS = {
  walkSpeed: 4,
  runSpeed: 8,
  droneHealth: 110, // alien species (creature law)
  hunterHealth: 220,
  queenHealth: 480, // apex tier floor (creature law)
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
    state: 'stalk', pose: 'alien-stalk', moving: false, speed: 0,
    gait: 'mantis-stalk', targetId: null, lastHurtBy: null,
    strikeT: 0, hissT: 0, surface: 'floor',
    aggro: 0.6, honour: 0, infestation: 0.7,
  };
}
function makeHunter(id, x, z) {
  return {
    id, species: 'predator', x, z, y: 0, yaw: 0,
    health: CROSSOVER_NUMBERS.hunterHealth, maxHealth: CROSSOVER_NUMBERS.hunterHealth,
    state: 'observe', pose: 'predator-perch', moving: false, cloak: 0.55,
    speed: 0, gait: 'perch', targetId: null, lastHurtBy: null,
    strikeT: 0, casterT: 0, ritualT: 0, roarT: 0, warnT: 0, warnTargetId: null,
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
      health: vitalsNow().hp, maxHealth: vitalsNow().maxHp, ammo: 30, flares: 4, // mirrors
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
    factionKills: { alien: 0, predator: 0 },
    reinforceT: 75,
    droneSpawnT: 30,
    log: ['Ice camp. Below the ice, stone grinds against stone. Aliens hunt predators, predators hunt aliens — both hunt you.'],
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


// Universal vitals (Merlin Dec 21): player health/stamina are mirrors
// synced from vitalsNow() after every change — never a local pool.
// Fractional (dt-scaled) damage/stamina accumulate on the state and
// flush in whole points, so vitals are not written every frame.
function syncVitals(state) {
  const v = vitalsNow();
  state.player.health = v.hp;
  state.player.maxHealth = v.maxHp;
  if ('stamina' in state.player) state.player.stamina = v.stamina;
  if ('energy' in state.player) state.player.energy = v.stamina; // energy = stamina
  return v;
}
function damageUniversal(state, amount) {
  state._vitalsDmgAcc = (state._vitalsDmgAcc || 0) + Math.max(0, amount || 0);
  const v = vitalsNow();
  if (state._vitalsDmgAcc >= 1 || state._vitalsDmgAcc >= v.hp + v.shield) {
    const whole = Math.floor(state._vitalsDmgAcc);
    if (whole > 0) { state._vitalsDmgAcc -= whole; vitalsDamage(whole); }
  }
  return syncVitals(state);
}
function spendUniversalStamina(state, amount) {
  state._vitalsStamAcc = (state._vitalsStamAcc || 0) + Math.max(0, amount || 0);
  let ok = true;
  if (state._vitalsStamAcc >= 1) {
    const whole = Math.floor(state._vitalsStamAcc);
    state._vitalsStamAcc -= whole;
    ok = vitalsSpendStamina(whole).ok;
  }
  syncVitals(state);
  return ok;
}

function damagePlayer(state, amount, why) {
  if (state.outcome) return;
  damageUniversal(state, amount);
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
  const profile = backpackWeaponProfile(p.backpackWeapon || null, {
    damage: CROSSOVER_NUMBERS.fireDamage, range: 34, cone: 0.5,
  });
  if (profile.weaponClass === 'saber') stampSaberSwing(p, state.time);
  if (profile.spendsAmmo && p.ammo <= 0) { logLine(state, 'Empty. Stone echoes the click.'); return state; }
  if (profile.spendsAmmo) p.ammo -= 1;
  const targets = [...state.drones, ...state.hunters, state.queen]
    .filter((t) => t.health > 0 && dist2d(p, t) < profile.range && isObserved(p, t, profile.cone))
    .sort((a, b) => dist2d(p, a) - dist2d(p, b));
  const target = targets[0];
  if (!target) {
    pushCombatEffect(state, {
      weaponClass: profile.weaponClass || 'firearm', from: p,
      to: shotEndpoint(p, profile.hand === 'melee' ? 2.4 : 20), hit: false,
      colour: profile.bladeColour, bladeLength: profile.bladeLengthM,
    });
    logLine(state, profile.hand === 'melee'
      ? `${profile.name} cuts cold pyramid air.`
      : 'Rounds spark off pyramid stone.');
    return state;
  }
  pushCombatEffect(state, {
    weaponClass: profile.weaponClass || 'firearm', from: p, to: target,
    hit: true, damage: profile.damage, targetId: target.id,
    colour: profile.bladeColour, bladeLength: profile.bladeLengthM,
  });
  target.health = Math.max(0, target.health - profile.damage);
  target.aggro = 1;
  target.lastHurtBy = 'player';
  if (target.species === 'alien' && dist2d(p, target) < HUNT_NUMBERS.acidSplashRadius) {
    damagePlayer(state, HUNT_NUMBERS.acidSplashDamage, 'Acid spray. Close kills cost blood.');
  }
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
    vanishAndQueueSoul(state, target);
    logLine(state, 'Drone down in acid and stone dust.');
    const hunterWatching = state.hunters.some((h) => h.health > 0 && dist2d(h, p) < 30);
    if (hunterWatching) earnAlliance(state, 'You killed a drone in plain sight of a hunter.');
  } else {
    vanishAndQueueSoul(state, target);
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

function playerCandidate(state) {
  const p = state.player;
  const armed = p.carryingWeapon || !!p.backpackWeapon;
  return {
    id: 'player', species: 'human', x: p.x, z: p.z,
    health: syncVitals(state).hp, maxHealth: vitalsNow().maxHp,
    // Honour read: carrying a hunter weapon (or a backpack weapon)
    // makes you worthy; a bare rifle at distance does not start
    // the duel — the existing rite contract.
    armed, worthy: armed, carrying: p.carryingWeapon, threat: 90,
  };
}

function factionKill(state, killerSpecies, victim, line) {
  if (victim.id !== 'queen') vanishAndQueueSoul(state, victim);
  else { victim.state = 'dead'; victim.pose = 'ko'; }
  victim.moving = false;
  victim.speed = 0;
  if (victim.cloak != null) victim.cloak = 0;
  state.factionKills[killerSpecies] = (state.factionKills[killerSpecies] || 0) + 1;
  state.score += 100;
  logLine(state, line);
}

function tickDrone(state, drone, dt, packIndex = 0, packSize = 1) {
  if (drone.health <= 0) { drone.moving = false; drone.speed = 0; return; }
  const p = state.player;
  drone.strikeT = Math.max(0, (drone.strikeT || 0) - dt);
  if (state.phase === 'briefing') { drone.moving = false; return; }
  // THREE-WAY HUNT: hosts and you are prey, hunters are the
  // threat to swarm; whoever hurt it last takes the aggro.
  const hosts = state.hosts.filter((h) => !h.rescued && h.timer > 0).map((h) => ({
    id: h.id, species: 'human', x: h.x, z: h.z,
    health: 60, maxHealth: 100, armed: false, host: h,
  }));
  const hunters = state.phase === 'descend'
    ? [] : state.hunters.filter((h) => h.health > 0);
  const choice = chooseTarget(drone,
    [playerCandidate(state), ...hosts, ...hunters],
    { currentTargetId: drone.targetId });
  const prey = choice ? choice.target : null;
  drone.targetId = prey ? prey.id : null;
  if (!prey) { drone.moving = false; drone.speed = 0; return; }
  const dPrey = dist2d(drone, prey);
  // Hiss beat on first close lock, then drop and charge.
  if (drone.state === 'stalk' && dPrey < 13) {
    drone.state = 'hiss';
    drone.hissT = HUNT_NUMBERS.hissSeconds;
    logLine(state, 'A drone rises upright and hisses. Something has been seen.');
  }
  if (drone.state === 'hiss') {
    drone.hissT -= dt;
    drone.moving = false;
    drone.speed = 0;
    drone.pose = 'alien-queen-call';
    drone.gait = 'hiss-rise';
    if (drone.hissT <= 0) drone.state = 'hunt';
    return;
  }
  // Wounded xeno breaks off to the queen's shadow and knits.
  if (drone.health < drone.maxHealth * 0.3 && drone.state !== 'retreat'
    && prey.species === 'predator') {
    drone.state = 'retreat';
    logLine(state, 'A wounded drone breaks off toward the queen, bleeding acid.');
  }
  if (drone.state === 'retreat' && dist2d(drone, state.queen) < 12) {
    drone.health = Math.min(drone.maxHealth, drone.health + dt * 3);
    if (drone.health > drone.maxHealth * 0.55) drone.state = 'stalk';
  }
  const fury = state.queenDecision === 'killed' ? 1.35 : 1;
  const speed = drone.state === 'retreat'
    ? CROSSOVER_NUMBERS.droneSpeed
    : (dPrey < 7 ? HUNT_NUMBERS.xenoSprintSpeed : CROSSOVER_NUMBERS.droneSpeed)
      * fury * (state.phase === 'descend' ? 0.4 : 1);
  const goal = drone.state === 'retreat'
    ? { x: state.queen.x, z: state.queen.z + 6 } // fixed: queen's shadow
    : packApproachPoint(drone, prey, packIndex, packSize);
  const before = { x: drone.x, z: drone.z };
  if (dPrey > HUNT_NUMBERS.xenoClawRange * 0.8 || drone.state === 'retreat') {
    moveToward(drone, goal, speed, dt);
    const fixed = collideSolids(drone, WALL_CONFIGS[state.wallConfig], 0.5);
    drone.x = fixed.x; drone.z = fixed.z;
  } else {
    drone.yaw = Math.atan2(prey.x - drone.x, prey.z - drone.z);
  }
  drone.moving = isMoving(before, drone, dt);
  drone.speed = dt > 0 ? dist2d(before, drone) / dt : 0;
  drone.gait = motionFor('alien', { ...drone, state: drone.state === 'retreat' ? 'retreat' : 'hunt' }, dPrey).gait;
  drone.pose = poseForState('alien', drone.state === 'retreat' ? 'retreat' : 'hunt', drone.moving);
  if (drone.state === 'retreat' && drone.health > drone.maxHealth * 0.55) drone.state = 'stalk';
  if (drone.state !== 'retreat' && dPrey <= HUNT_NUMBERS.xenoTailRange
    && drone.strikeT <= 0) {
    let damage = HUNT_NUMBERS.xenoClawDamage;
    drone.strikeT = HUNT_NUMBERS.xenoClawCooldown;
    drone.pose = 'alien-pounce';
    if (dPrey <= HUNT_NUMBERS.innerJawRange) {
      damage = HUNT_NUMBERS.innerJawDamage;
      drone.strikeT = HUNT_NUMBERS.innerJawCooldown;
      drone.pose = 'alien-inner-jaw';
    } else if (dPrey > HUNT_NUMBERS.xenoClawRange) {
      damage = HUNT_NUMBERS.xenoTailDamage;
      drone.strikeT = HUNT_NUMBERS.xenoTailCooldown;
      drone.pose = 'alien-tail-spear';
    }
    if (prey.id === 'player') {
      damagePlayer(state, damage * 0.55, drone.pose === 'alien-inner-jaw'
        ? 'Inner jaw. An execution, missed by skin.' : null);
    } else if (prey.host) {
      prey.host.timer = Math.max(0, prey.host.timer - 3);
      if (Math.floor(state.time) % 6 === 0) {
        logLine(state, `A drone worries at ${prey.host.name}'s stone. The timer bleeds.`);
      }
    } else {
      prey.health = Math.max(0, prey.health - damage);
      prey.lastHurtBy = drone.id;
      if (prey.health <= 0) {
        factionKill(state, 'alien', prey,
          'A drone takes a hunter down in the pyramid. The rite turns.');
      } else if (drone.pose === 'alien-tail-spear') {
        logLine(state, 'Tail spear over the shoulder — a hunter staggers.');
      }
    }
  }
}

function tickHunter(state, hunter, dt) {
  if (hunter.health <= 0) { hunter.moving = false; hunter.speed = 0; hunter.pose = 'ko'; return; }
  const p = state.player;
  hunter.strikeT = Math.max(0, (hunter.strikeT || 0) - dt);
  hunter.casterT = Math.max(0, (hunter.casterT || 0) - dt);
  if (state.phase === 'briefing' || state.phase === 'descend') {
    // Perched and watching until the rite ignites — the cast
    // survives the descent so the triangle is there to witness.
    hunter.state = 'observe';
    hunter.pose = 'predator-perch';
    hunter.moving = false;
    hunter.speed = 0;
    hunter.cloak = cloakOpacity(0);
    hunter.gait = 'perch';
    return;
  }
  // Trophy ritual / roar vulnerability window.
  if (hunter.ritualT > 0 || hunter.roarT > 0) {
    if (hunter.ritualT > 0) {
      hunter.ritualT -= dt;
      hunter.state = 'trophy';
      hunter.pose = 'predator-trophy';
      if (hunter.ritualT <= 0) hunter.roarT = HUNT_NUMBERS.roarSeconds;
    } else {
      hunter.roarT -= dt;
      hunter.state = 'roar';
      hunter.pose = 'predator-roar';
      if (hunter.roarT <= 0) hunter.state = 'stalk';
    }
    hunter.moving = false;
    hunter.speed = 0;
    hunter.cloak = 0;
    hunter.gait = motionFor('predator', hunter).gait;
    return;
  }
  const drones = state.drones.filter((d) => d.health > 0);
  const queenThreat = state.queenDecision === 'freed' && state.queen.health > 0;
  // THREE-WAY HUNT with honour: drones/queen are ultimate prey,
  // you only when worthy (carrying a weapon) or you hurt it last.
  // Alliance removes you from the menu entirely. Territorial
  // fallback preserved: no drones + you close = it drives you off.
  const candidates = [...drones, ...(queenThreat ? [state.queen] : [])];
  if (!state.alliance) candidates.push(playerCandidate(state));
  const choice = chooseTarget(hunter, candidates, { currentTargetId: hunter.targetId });
  let prey = choice ? choice.target : null;
  if (!prey && !state.alliance && dist2d(hunter, p) < 12) prey = playerCandidate(state);
  hunter.targetId = prey ? prey.id : null;
  if (!prey) {
    // No prey in sense range: stalk back to the arena heart.
    const home = { x: hunter.id.endsWith('1') ? -14 : 14, z: -22 };
    if (dist2d(hunter, home) > 4) {
      hunter.state = 'stalk';
      const beforeH = { x: hunter.x, z: hunter.z };
      moveToward(hunter, home, HUNT_NUMBERS.predatorStalkSpeed + 1.2, dt);
      hunter.moving = isMoving(beforeH, hunter, dt);
      hunter.speed = dt > 0 ? dist2d(beforeH, hunter) / dt : 0;
      hunter.pose = 'walk';
      hunter.cloak = cloakOpacity(hunter.speed);
      hunter.gait = 'deliberate-stalk';
    } else {
      hunter.state = 'observe';
      hunter.pose = 'predator-perch';
      hunter.moving = false;
      hunter.speed = 0;
      hunter.cloak = cloakOpacity(0);
      hunter.gait = 'perch';
    }
    return;
  }
  const d = dist2d(hunter, prey);
  // Wounded hunter withdraws cloaked to its rite door and heals —
  // it would rather live to hunt again than die stupid.
  if (hunter.health < hunter.maxHealth * 0.42) {
    const door = CROSSOVER_PORTALS.predator;
    hunter.state = 'withdraw';
    hunter.pose = 'predator-cloak-still';
    const beforeW = { x: hunter.x, z: hunter.z };
    moveToward(hunter, door, HUNT_NUMBERS.predatorLeapSpeed, dt); // leap away
    hunter.moving = isMoving(beforeW, hunter, dt);
    hunter.speed = dt > 0 ? dist2d(beforeW, hunter) / dt : 0;
    hunter.cloak = cloakOpacity(hunter.speed);
    hunter.gait = 'power-run';
    if (dist2d(hunter, door) < 8) {
      hunter.health = Math.min(hunter.maxHealth, hunter.health + dt * 10);
    }
    return;
  }
  // Tri-dot caster lock: telegraphs xenos and you alike.
  if (hunter.warnT > 0) {
    hunter.warnT -= dt;
    hunter.state = 'aim';
    hunter.pose = 'predator-cannon-aim';
    hunter.moving = false;
    hunter.speed = 0;
    hunter.cloak = cloakOpacity(0, 0.4);
    hunter.yaw = Math.atan2(prey.x - hunter.x, prey.z - hunter.z);
    if (hunter.warnT <= 0) {
      hunter.casterT = HUNT_NUMBERS.predatorCasterCooldown;
      const victim = [...state.drones, state.queen].find((x) => x.id === hunter.warnTargetId)
        || (hunter.warnTargetId === 'player' ? playerCandidate(state) : null);
      hunter.warnTargetId = null;
      if (victim && victim.health > 0) {
        if (victim.id === 'player' && canDeflectShot(state.player, hunter, state.time)) {
          pushCombatEffect(state, {
            weaponClass: 'saber', from: state.player, to: hunter,
            hit: true, damage: 0,
            colour: backpackWeaponProfile(state.player.backpackWeapon || null, {}).bladeColour,
          });
          logLine(state, 'The bolt meets your blade and is turned aside in a spray of sparks.');
        } else if (victim.id === 'player') {
          damagePlayer(state, 30, 'Plasma caster. The three dots were the warning.');
        } else {
          victim.health = Math.max(0, victim.health - HUNT_NUMBERS.predatorCasterDamage);
          victim.lastHurtBy = hunter.id;
          if (victim.health <= 0 && victim.id !== 'queen') {
            factionKill(state, 'predator', victim,
              'Caster fire drops a drone. Trophy ritual begins — it is vulnerable now.');
            hunter.ritualT = HUNT_NUMBERS.trophyRitualSeconds;
            hunter.honour = clamp((hunter.honour || 50) + 12, 0, 100);
          } else if (victim.id === 'queen' && victim.health <= 0) {
            factionKill(state, 'predator', victim, 'The queen falls to caster fire.');
            hunter.ritualT = HUNT_NUMBERS.trophyRitualSeconds;
          } else {
            victim.state = 'hunt';
            logLine(state, 'Caster blast scorches a drone. It turns on the hunter.');
          }
        }
      }
    }
    return;
  }
  if (d > 9 && d < HUNT_NUMBERS.predatorCasterRange && hunter.casterT <= 0) {
    hunter.warnT = HUNT_NUMBERS.predatorCasterLockSeconds;
    hunter.warnTargetId = prey.id;
    hunter.state = 'aim';
    hunter.pose = 'predator-cannon-aim';
    logLine(state, prey.species === 'alien'
      ? 'Three red dots settle on a drone. Fair warning, even for it.'
      : 'Three red dots settle on you. Move.');
    return;
  }
  hunter.state = d < 4 ? 'strike' : 'stalk';
  const speed = d > 14 ? HUNT_NUMBERS.predatorRunSpeed : CROSSOVER_NUMBERS.hunterSpeed;
  const before = { x: hunter.x, z: hunter.z };
  if (d > HUNT_NUMBERS.predatorBladeRange * 0.8) {
    moveToward(hunter, prey, speed, dt);
    const fixed = collideSolids(hunter, WALL_CONFIGS[state.wallConfig], 0.5);
    hunter.x = fixed.x; hunter.z = fixed.z;
  } else {
    hunter.yaw = Math.atan2(prey.x - hunter.x, prey.z - hunter.z);
  }
  hunter.moving = isMoving(before, hunter, dt);
  hunter.speed = dt > 0 ? dist2d(before, hunter) / dt : 0;
  hunter.gait = motionFor('predator', hunter, d).gait;
  hunter.pose = d <= HUNT_NUMBERS.predatorBladeRange
    ? 'predator-blade'
    : hunter.moving ? 'walk' : 'predator-cloak-still';
  hunter.cloak = cloakOpacity(hunter.speed);
  if (d <= HUNT_NUMBERS.predatorBladeRange && hunter.strikeT <= 0) {
    hunter.strikeT = HUNT_NUMBERS.predatorBladeCooldown;
    if (prey.id === 'player') {
      damagePlayer(state, 24, 'Wrist blades. Worthy prey gets no mercy.');
    } else {
      prey.health = Math.max(0, prey.health - HUNT_NUMBERS.predatorBladeDamage);
      prey.lastHurtBy = hunter.id;
      // Acid blood splashes the close killer.
      hunter.health = Math.max(0, hunter.health - HUNT_NUMBERS.acidSplashDamage);
      hunter.lastHurtBy = prey.id;
      logLine(state, 'Blades bite chitin — acid smokes up the hunter\'s arm.');
      if (prey.health <= 0 && prey.id !== 'queen') {
        factionKill(state, 'predator', prey,
          'A hunter takes a drone with blades and acid scars. Trophy ritual begins.');
        hunter.ritualT = HUNT_NUMBERS.trophyRitualSeconds;
        hunter.honour = clamp((hunter.honour || 50) + 12, 0, 100);
      } else if (prey.id === 'queen' && prey.health <= 0) {
        factionKill(state, 'predator', prey, 'The queen dies on a hunter\'s blades.');
        hunter.ritualT = HUNT_NUMBERS.trophyRitualSeconds;
      }
      if (hunter.health <= 0) {
        factionKill(state, 'alien', hunter,
          'Acid finishes a hunter in the pyramid. The drones keep the trophy.');
      }
    }
  }
}

export function tickCrossover(state, dt, input = {}) {
  const step = clamp(dt, 0, 0.1);
  if (state.outcome) return state;
  state.time += step;
  const p = state.player;
  const speed = input.run ? CROSSOVER_NUMBERS.runSpeed : CROSSOVER_NUMBERS.walkSpeed;
  tickCombatEffects(state, step);
  if (input.fwd || input.strafe) {
    const move = screenMoveVector(p.yaw, input.fwd || 0, input.strafe || 0);
    const nx = p.x + move.x * speed * step;
    const nz = p.z + move.z * speed * step;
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
  const aliveDrones = state.drones.filter((x) => x.health > 0);
  tickRespawns(state);
  state.drones.forEach((drone, i) => tickDrone(state, drone, step, i, aliveDrones.length));
  for (const hunter of state.hunters) tickHunter(state, hunter, step);
  // The rite replenishes itself (derived): the conveyor hatches
  // replacement drones, and another hunter crosses the rite door
  // when both have fallen — the triangle never empties out.
  if (state.phase === 'rite' || state.phase === 'escape') {
    if (state.conveyorOn && state.drones.filter((d) => d.health > 0).length < 3) {
      state.droneSpawnT -= step;
      if (state.droneSpawnT <= 0) {
        state.droneSpawnT = 30;
        const drone = makeDrone(`drone-${state.drones.length + 1}`, state.queen.x + 4, state.queen.z + 5);
        drone.state = 'hunt';
        state.drones.push(drone);
        logLine(state, 'The conveyor delivers. Something new unfolds by the queen.');
      }
    }
    if (state.hunters.every((h) => h.health <= 0)) {
      state.reinforceT -= step;
      if (state.reinforceT <= 0) {
        state.reinforceT = 75;
        const hunter = makeHunter(`hunter-${state.hunters.length + 1}`,
          CROSSOVER_PORTALS.predator.x, CROSSOVER_PORTALS.predator.z + 3);
        state.hunters.push(hunter);
        logLine(state, 'The predator rite door flares. Another hunter crosses, clicking.');
      }
    } else {
      state.reinforceT = 75;
    }
  }
  // Freed queen rampages.
  const q = state.queen;
  if (state.queenDecision === 'freed' && q.health > 0) {
    const qChoice = chooseTarget(
      { id: 'queen', species: 'alien', x: q.x, z: q.z, lastHurtBy: q.lastHurtBy },
      [playerCandidate(state), ...state.hunters.filter((h) => h.health > 0)],
      { currentTargetId: q.targetId },
    );
    const nearest = qChoice ? qChoice.target : p;
    q.targetId = nearest.id || null;
    const qBefore = { x: q.x, z: q.z };
    moveToward(q, nearest, 3.4, step);
    q.speed = step > 0 ? dist2d(qBefore, q) / step : 0;
    if (nearest.species === 'predator' && dist2d(q, nearest) < 4.5) {
      nearest.health = Math.max(0, nearest.health - 42 * step);
      nearest.lastHurtBy = 'queen';
      if (nearest.health <= 0) {
        factionKill(state, 'alien', nearest, 'The freed queen ends a hunter. Chains were kinder.');
      }
    }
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
  syncVitals(state);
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
    factionKills: { ...state.factionKills },
    backpackWeapon: state.player.backpackWeapon
      ? state.player.backpackWeapon.name : null,
    hitFlash: hitFlash(state),
    lastHitDamage: state.lastHitDamage || 0,
  };
}

