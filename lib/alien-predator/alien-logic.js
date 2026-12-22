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
  clamp, clamp01, collideSolids, dist2d, hitFlash, isMoving, isObserved, logLine,
  moveToward, poseForState, pushCombatEffect, rngFromSeed, screenMoveVector,
  shotEndpoint, tickCombatEffects, trackerReading,
} from './shared.js';
import {
  HUNT_NUMBERS, backpackWeaponProfile, chooseTarget, cloakOpacity,
  motionFor, packApproachPoint,
} from './hunt.js';
import { canDeflectShot, stampSaberSwing } from '../saber-forge/saber-forge.js';
import { vitalsDamage, vitalsHeal, vitalsNow, vitalsSpendStamina } from '../vitals/bridge.js';

export const ALIEN_NUMBERS = {
  walkSpeed: 4, // Blade Runner universal walk
  runSpeed: 8,
  resinSlowFactor: 0.55,
  droneHealth: 110, // alien species (creature law)
  stalkerHealth: 220,
  queenHealth: 480, // apex tier floor (creature law)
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
    stateT: 0, acid: false, moving: false, speed: 0, gait: 'freeze',
    targetId: null, lastHurtBy: null, strikeT: 0, hissT: 0, dragT: 0,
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
      health: vitalsNow().hp, maxHealth: vitalsNow().maxHp, stamina: vitalsNow().stamina, // mirrors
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
    // Queen holds the chamber's east side, clear of the portal
    // doorway at (0,-58) — her crest/egg-sac must never plug the
    // crossing (Merlin phone footage, Dec 15, 2026).
    queen: {
      id: 'queen', species: 'alien', x: 8.5, z: -55.5, y: 0, yaw: -0.5,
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
    incursionWarn: null, // predator tri-dot lock {targetId, t, total}
    factionKills: { alien: 0, predator: 0 },
    dragCooldownT: 0,
    portal: { ...ALIEN_PORTAL, state: 'open' },
    combatEffects: [], combatEffectSeq: 0, lastHitAt: null,
    rngState: seed,
  };
  if (incursion && incursion.species === 'predator') {
    state.incursion = {
      id: 'incursion-predator', species: 'predator',
      x: ALIEN_PORTAL.x + 2, z: ALIEN_PORTAL.z + 3, y: 0, yaw: 0,
      health: incursion.health, maxHealth: incursion.maxHealth,
      honour: incursion.honour, infestation: incursion.infestation,
      aggro: incursion.aggro, state: 'observe', pose: 'predator-perch', moving: false,
      speed: 0, gait: 'perch', targetId: null, lastHurtBy: null,
      strikeT: 0, casterT: 0, ritualT: 0, roarT: 0, cloak: cloakOpacity(0),
    };
    logLine(state, 'Something tall crossed through the hive portal. Aliens hunt it, it hunts them — and both hunt you.');
  }
  return state;
}

function setObjective(state, index) {
  state.objectiveIndex = index;
  state.objective = OBJECTIVES[state.contract][index] || 'Escape';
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
  // Backpack weapon arms the hand (round 2): ranged classes modify
  // FIRE range/cone/damage, melee classes strike close, no ammo.
  const profile = backpackWeaponProfile(p.backpackWeapon || null, {
    damage: ALIEN_NUMBERS.fireDamage, range: 34, cone: 0.5,
  });
  // A saber swing raises the guard: a bolt arriving inside the
  // window, from in front, is turned aside (derived).
  if (profile.weaponClass === 'saber') stampSaberSwing(p, state.time);
  if (profile.spendsAmmo && p.ammo <= 0) { logLine(state, 'Empty. The click is louder than the tracker.'); return state; }
  if (profile.spendsAmmo) p.ammo -= 1;
  const targets = [...state.drones.filter((d) => d.health > 0), state.queen,
    ...(state.incursion && state.incursion.health > 0 ? [state.incursion] : [])]
    .filter((t) => t.health > 0)
    .sort((a, b) => dist2d(p, a) - dist2d(p, b));
  const target = targets.find((t) => dist2d(p, t) < profile.range && isObserved(p, t, profile.cone));
  if (!target) {
    pushCombatEffect(state, {
      weaponClass: profile.weaponClass || 'firearm', from: p,
      to: shotEndpoint(p, profile.hand === 'melee' ? 2.4 : 20), hit: false,
      colour: profile.bladeColour, bladeLength: profile.bladeLengthM,
    });
    logLine(state, profile.hand === 'melee'
      ? `${profile.name} cuts steam and resin. Nothing within reach.`
      : 'Rounds into resin and steam. The blip keeps closing.');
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
  const d = dist2d(p, target);
  if (target.species === 'alien' && d < ALIEN_NUMBERS.acidRadius) {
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
  } else if (target.species === 'predator' && target.health <= 0) {
    target.state = 'dead';
    target.pose = 'ko';
    target.cloak = 0;
    state.kills += 1;
    state.score += 400;
    logLine(state, 'The hunter falls in the hive. The drones turn back to you.');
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
  } else if (target.species === 'predator') {
    target.state = 'stalk';
    logLine(state, profile.equipped
      ? `${profile.name} bites. The hunter marks you worthy — and angry.`
      : 'Hit. A clicking growl. You just became worthy prey.');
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
  vitalsHeal(45); syncVitals(state);
  logLine(state, 'Patched up. Hands still shaking.');
  return state;
}


/** Player as a hunt candidate (human, armed while ammo/weapon lasts). */
function playerCandidate(state) {
  const p = state.player;
  return {
    id: 'player', species: 'human', x: p.x, z: p.z,
    health: syncVitals(state).hp, maxHealth: vitalsNow().maxHp,
    armed: p.ammo > 0 || !!p.backpackWeapon, worthy: p.ammo > 0 || !!p.backpackWeapon,
    carrying: p.carrying, threat: 90,
  };
}

function factionKill(state, killerSpecies, victim, line) {
  victim.state = 'dead';
  victim.pose = 'ko';
  victim.moving = false;
  victim.speed = 0;
  if (victim.cloak != null) victim.cloak = 0;
  state.factionKills[killerSpecies] = (state.factionKills[killerSpecies] || 0) + 1;
  state.score += 100; // the triangle thinning itself is visible score
  logLine(state, line);
  if (victim.species === 'alien') {
    state.hazards.push({ x: victim.x, z: victim.z, r: 2.6, t: 24 });
  }
}

/** Xeno strike grammar: tail coil at reach, claw close, inner jaw
 *  execution inside 1.2 m. Acid splashes a close predator attacker
 *  whenever the xeno is wounded/killed at blade range. */
function xenoStrike(state, drone, victim, dt) {
  drone.strikeT = Math.max(0, (drone.strikeT || 0) - dt);
  const d = dist2d(drone, victim);
  if (drone.strikeT > 0 || d > HUNT_NUMBERS.xenoTailRange) return;
  let damage = HUNT_NUMBERS.xenoClawDamage;
  let pose = 'alien-pounce';
  let cooldown = HUNT_NUMBERS.xenoClawCooldown;
  if (d <= HUNT_NUMBERS.innerJawRange) {
    damage = HUNT_NUMBERS.innerJawDamage;
    pose = 'alien-inner-jaw';
    cooldown = HUNT_NUMBERS.innerJawCooldown;
  } else if (d > HUNT_NUMBERS.xenoClawRange) {
    damage = HUNT_NUMBERS.xenoTailDamage;
    pose = 'alien-tail-spear';
    cooldown = HUNT_NUMBERS.xenoTailCooldown;
  }
  drone.strikeT = cooldown;
  drone.pose = pose;
  if (victim.id === 'player') {
    damagePlayer(state, damage * 0.55, pose === 'alien-inner-jaw'
      ? 'Inner jaw. It was never a poke — it is an execution that missed by skin.'
      : null);
    return;
  }
  victim.health = Math.max(0, victim.health - damage);
  victim.lastHurtBy = drone.id;
  if (victim.health <= 0) {
    factionKill(state, 'alien', victim,
      'A drone takes the hunter down — tail, claws, inner jaw. The hive wins that one.');
  } else if (pose === 'alien-tail-spear') {
    logLine(state, 'Tail spear over the shoulder. The hunter staggers, clicking.');
  }
}

function tickDrone(state, drone, dt, packIndex = 0, packSize = 1) {
  if (drone.health <= 0) { drone.moving = false; return; }
  const p = state.player;
  const d = dist2d(drone, p);
  drone.stateT += dt;
  const observed = state.torch && d < 26 && isObserved(p, drone, 0.55);
  if (state.phase === 'hunt' || state.phase === 'countdown') {
    if (drone.state === 'dormant') drone.state = 'stalk';
    if (drone.state === 'stalk' && d < 24) drone.state = 'probe';
    if (drone.state === 'probe' && (d < 13 || p.carrying)) {
      // Hiss beat: rise to full height, hold, then drop and charge.
      drone.state = 'hiss';
      drone.hissT = HUNT_NUMBERS.hissSeconds;
      logLine(state, 'It rises upright and hisses. It has seen you.');
    }
    if (drone.state === 'hiss') {
      drone.hissT -= dt;
      if (drone.hissT <= 0) drone.state = 'hunt';
    }
    if (drone.state === 'retreat' && drone.stateT > 4) { drone.state = 'stalk'; drone.stateT = 0; }
    if (drone.state === 'queen-call') drone.state = 'hunt';
  }
  // THREE-WAY HUNT: the drone chooses between you and the hunter.
  // Cloak does not fool it; whoever hurt it last wins the aggro.
  const hunter = state.incursion && state.incursion.health > 0 ? state.incursion : null;
  const candidates = [playerCandidate(state), ...(hunter ? [hunter] : [])];
  const choice = state.phase === 'briefing' ? null
    : chooseTarget(drone, candidates, { currentTargetId: drone.targetId });
  const prey = choice ? choice.target : null;
  drone.targetId = prey ? prey.id : null;
  const preyDist = prey ? dist2d(drone, prey) : d;
  let target = null;
  let speed = ALIEN_NUMBERS.droneSpeed;
  if (drone.state === 'hiss') {
    target = null; // statue-still threat posture
    speed = 0;
  } else if (prey && prey.species === 'predator'
    && (drone.state === 'hunt' || drone.state === 'wounded' || preyDist < 22)) {
    // Swarm the threat: pack lanes, ceiling approach, quad sprint close.
    if (drone.state === 'stalk' || drone.state === 'probe') drone.state = 'hunt';
    target = packApproachPoint(drone, prey, packIndex, packSize);
    speed = preyDist < 7 ? HUNT_NUMBERS.xenoSprintSpeed : ALIEN_NUMBERS.huntSpeed;
    drone.surface = preyDist > 10 && state.sealedVents < 2 ? 'ceiling' : 'floor';
  } else if (drone.state === 'stalk') {
    // Parallel route: offset from the player, ceiling when possible.
    target = { x: p.x + (drone.id.endsWith('1') ? -10 : 10), z: p.z - 8 };
    drone.surface = state.sealedVents >= 2 ? 'floor' : 'ceiling';
    speed = HUNT_NUMBERS.xenoStalkSpeed + 1.2;
  } else if (drone.state === 'probe') {
    target = { x: p.x, z: p.z - 6 };
    speed = HUNT_NUMBERS.xenoProwlSpeed;
    if (observed) speed *= 0.25; // freezes under the torch
  } else if (drone.state === 'hunt' || drone.state === 'wounded' || drone.state === 'drag') {
    target = packApproachPoint(drone, p, packIndex, packSize);
    speed = drone.state === 'wounded' ? ALIEN_NUMBERS.droneSpeed
      : d < 7 ? HUNT_NUMBERS.xenoSprintSpeed : ALIEN_NUMBERS.huntSpeed;
    drone.surface = d < 7 ? 'floor' : drone.surface;
  } else if (drone.state === 'retreat') {
    target = { x: ALIEN_STATIONS.hive.x, z: ALIEN_STATIONS.hive.z + 6 };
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
    drone.moving = isMoving(before, drone, dt);
    drone.speed = dt > 0 ? dist2d(before, drone) / dt : 0;
  } else {
    drone.speed = 0;
  }
  const motion = motionFor('alien', drone, preyDist);
  drone.gait = motion.gait;
  // Strike the hunter it chose; drag-don't-kill a wounded player.
  if (prey && prey.species === 'predator' && drone.surface === 'floor'
    && state.phase !== 'briefing') {
    xenoStrike(state, drone, prey, dt);
  }
  if (drone.state === 'drag') {
    drone.dragT -= dt;
    // Haul the player toward the hive core, then lose its grip.
    const hive = ALIEN_STATIONS.hive;
    const stepLen = HUNT_NUMBERS.dragSpeed * dt;
    const dd = Math.max(0.001, dist2d(p, hive));
    p.x += ((hive.x - p.x) / dd) * stepLen;
    p.z += ((hive.z - p.z) / dd) * stepLen;
    drone.x = p.x + 1.2;
    drone.z = p.z + 0.6;
    drone.pose = 'alien-drag';
    if (drone.dragT <= 0 || p.health > vitalsNow().maxHp * 0.45) {
      drone.state = 'hunt';
      state.dragCooldownT = 20;
      logLine(state, 'You tear free of the dragging grip. It wanted you alive, for the hive.');
    }
    return;
  }
  if (d < 2.1 && drone.surface === 'floor' && state.phase !== 'briefing'
    && drone.targetId === 'player') {
    if (p.health > 0 && p.health < vitalsNow().maxHp * 0.35
      && state.dragCooldownT <= 0 && state.contract !== 'stalker'
      && !state.drones.some((x) => x.state === 'drag')) {
      drone.state = 'drag';
      drone.dragT = 3;
      drone.pose = 'alien-drag';
      logLine(state, 'It does not kill you. It drags you toward the hive.');
      return;
    }
    drone.pose = d <= HUNT_NUMBERS.innerJawRange ? 'alien-inner-jaw' : 'alien-pounce';
    damagePlayer(state, ALIEN_NUMBERS.droneDamage * dt * 2.2, null);
    if (state.player.health > 0 && Math.floor(drone.stateT * 2) !== Math.floor((drone.stateT - dt) * 2)) {
      logLine(state, 'Claws. Tail. It is trying to take you alive.');
    }
  } else if (drone.state === 'hiss') {
    drone.pose = 'alien-queen-call';
  } else if (!drone.strikeT || drone.strikeT <= 0) {
    drone.pose = poseForState('alien', drone.state, drone.moving);
  }
}

/** The incursion predator, ACTIVE (round 2): it hunts drones and
 *  queen first (ultimate prey), you when you are the worthy target
 *  or hurt it last. Caster tri-dot telegraphs xenos too; blade
 *  kills splash acid; trophy ritual leaves it vulnerable. */
function tickIncursionPredator(state, dt) {
  const hunter = state.incursion;
  if (!hunter || hunter.health <= 0 || state.phase === 'briefing') return;
  if (state.phase === 'work') {
    // Perched at the portal, watching the hive, until the hunt
    // phase — the cast survives your shift work.
    hunter.state = 'observe';
    hunter.pose = 'predator-perch';
    hunter.moving = false;
    hunter.speed = 0;
    hunter.cloak = cloakOpacity(0);
    hunter.gait = 'perch';
    return;
  }
  hunter.strikeT = Math.max(0, (hunter.strikeT || 0) - dt);
  hunter.casterT = Math.max(0, (hunter.casterT || 0) - dt);
  const p = state.player;
  // Trophy ritual / roar: the vulnerable window after a faction kill.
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
    hunter.cloak = 0; // ritual is done in the open
    hunter.gait = motionFor('predator', hunter).gait;
    return;
  }
  const aliens = [...state.drones.filter((x) => x.health > 0),
    ...(state.queen.health > 0 ? [state.queen] : [])];
  const choice = chooseTarget(hunter, [...aliens, playerCandidate(state)],
    { currentTargetId: hunter.targetId });
  const prey = choice ? choice.target : null;
  hunter.targetId = prey ? prey.id : null;
  if (!prey) {
    hunter.state = 'observe';
    hunter.pose = 'predator-perch';
    hunter.moving = false;
    hunter.speed = 0;
    hunter.cloak = cloakOpacity(0);
    return;
  }
  const d = dist2d(hunter, prey);
  if (hunter.health < hunter.maxHealth * 0.42) {
    hunter.state = 'withdraw';
    hunter.pose = 'predator-cloak-still';
    const beforeW = { x: hunter.x, z: hunter.z };
    moveToward(hunter, ALIEN_PORTAL, HUNT_NUMBERS.predatorLeapSpeed, dt);
    hunter.moving = isMoving(beforeW, hunter, dt);
    hunter.speed = dt > 0 ? dist2d(beforeW, hunter) / dt : 0;
    hunter.cloak = cloakOpacity(hunter.speed);
    hunter.gait = 'power-run';
    if (dist2d(hunter, ALIEN_PORTAL) < 8) {
      hunter.health = Math.min(hunter.maxHealth, hunter.health + dt * 4);
    }
    return;
  }
  // Tri-dot lock in progress: stand, aim, dots converge, then fire.
  if (state.incursionWarn) {
    const warn = state.incursionWarn;
    const victim = [...aliens, playerCandidate(state)].find((x) => x.id === warn.targetId);
    hunter.state = 'aim';
    hunter.pose = 'predator-cannon-aim';
    hunter.moving = false;
    hunter.speed = 0;
    hunter.cloak = cloakOpacity(0, 0.4); // firing flickers the cloak
    if (victim) hunter.yaw = Math.atan2(victim.x - hunter.x, victim.z - hunter.z);
    warn.t -= dt;
    if (warn.t <= 0) {
      state.incursionWarn = null;
      hunter.casterT = HUNT_NUMBERS.predatorCasterCooldown;
      if (victim && victim.health > 0) {
        if (victim.id === 'player' && canDeflectShot(state.player, hunter, state.time)) {
          // Timed swing: the bolt meets the blade and dies on it.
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
              'Caster fire takes a drone apart. The hunter begins the trophy ritual.');
            hunter.ritualT = HUNT_NUMBERS.trophyRitualSeconds;
          } else if (victim.id === 'queen' && victim.health <= 0) {
            factionKill(state, 'predator', victim,
              'The queen falls to the hunter. Acid floods the chamber.');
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
  // Open with the caster at range; blades when it closes.
  if (d > 9 && d < HUNT_NUMBERS.predatorCasterRange && hunter.casterT <= 0) {
    state.incursionWarn = {
      targetId: prey.id,
      t: HUNT_NUMBERS.predatorCasterLockSeconds,
      total: HUNT_NUMBERS.predatorCasterLockSeconds,
    };
    hunter.state = 'aim';
    hunter.pose = 'predator-cannon-aim';
    logLine(state, prey.species === 'alien'
      ? 'Three red dots settle on a drone. Fair warning, even for it.'
      : 'Three red dots settle on you. Move.');
    return;
  }
  hunter.state = d < 4 ? 'strike' : 'stalk';
  const speed = d > 14 ? HUNT_NUMBERS.predatorRunSpeed : HUNT_NUMBERS.predatorStalkSpeed + 1.6;
  const before = { x: hunter.x, z: hunter.z };
  if (d > HUNT_NUMBERS.predatorBladeRange * 0.8) {
    moveToward(hunter, prey, speed, dt);
    const fixed = collideSolids(hunter, ALIEN_SOLIDS, 0.5);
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
  // Cloak shimmer by speed; xenos sense through it regardless.
  hunter.cloak = cloakOpacity(hunter.speed);
  if (d <= HUNT_NUMBERS.predatorBladeRange && hunter.strikeT <= 0) {
    hunter.strikeT = HUNT_NUMBERS.predatorBladeCooldown;
    if (prey.id === 'player') {
      damagePlayer(state, 22, 'Wrist blades. It chose you as worthy.');
    } else {
      prey.health = Math.max(0, prey.health - HUNT_NUMBERS.predatorBladeDamage);
      prey.lastHurtBy = hunter.id;
      // Acid blood: close xeno wounds splash the hunter.
      hunter.health = Math.max(0, hunter.health - HUNT_NUMBERS.acidSplashDamage);
      hunter.lastHurtBy = prey.id;
      logLine(state, 'Blades bite chitin — acid smokes up the hunter\'s arm.');
      if (prey.health <= 0 && prey.id !== 'queen') {
        factionKill(state, 'predator', prey,
          'The hunter takes a drone with blades and acid scars. Trophy ritual begins.');
        hunter.ritualT = HUNT_NUMBERS.trophyRitualSeconds;
      } else if (prey.id === 'queen' && prey.health <= 0) {
        factionKill(state, 'predator', prey, 'The queen dies on the hunter\'s blades.');
        hunter.ritualT = HUNT_NUMBERS.trophyRitualSeconds;
      }
      if (hunter.health <= 0) {
        factionKill(state, 'alien', hunter,
          'Acid finishes what the drones started. The hunter falls in the hive.');
      }
    }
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
  tickCombatEffects(state, step);
  if (input.fwd || input.strafe) {
    const move = screenMoveVector(p.yaw, input.fwd || 0, input.strafe || 0);
    const nx = p.x + move.x * speed * step;
    const nz = p.z + move.z * speed * step;
    const fixed = collideSolids({ x: nx, z: nz }, ALIEN_SOLIDS, 0.45);
    p.x = fixed.x; p.z = fixed.z;
    // Running drains universal stamina; regen is universal (no local).
    if (input.run) spendUniversalStamina(state, step * 9); else syncVitals(state);
  } else {
    syncVitals(state);
  }

  state.dragCooldownT = Math.max(0, (state.dragCooldownT || 0) - step);
  const aliveDrones = state.drones.filter((x) => x.health > 0);
  state.drones.forEach((drone, i) => tickDrone(state, drone, step, i, aliveDrones.length));
  tickIncursionPredator(state, step);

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
  // Queen defends against the hunter too: call + tail at reach.
  const inc = state.incursion;
  if (q.health > 0 && inc && inc.health > 0 && state.phase !== 'briefing'
    && dist2d(inc, q) < 14) {
    for (const drone of state.drones) {
      if (drone.health > 0 && drone.state !== 'retreat') drone.targetId = inc.id;
    }
    if (dist2d(inc, q) < 4.5) {
      inc.health = Math.max(0, inc.health - ALIEN_NUMBERS.queenDamage * step * 1.2);
      inc.lastHurtBy = 'queen';
      q.pose = 'alien-tail-spear';
      if (inc.health <= 0) {
        factionKill(state, 'alien', inc, 'The queen\'s tail ends the hunter. The hive keeps the trophy.');
      }
    }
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
  syncVitals(state);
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
    factionKills: { ...state.factionKills },
    incursionHealth: state.incursion ? Math.max(0, Math.round(state.incursion.health)) : null,
    incursionState: state.incursion ? state.incursion.state : null,
    backpackWeapon: state.player.backpackWeapon
      ? state.player.backpackWeapon.name : null,
    hitFlash: hitFlash(state),
    lastHitDamage: state.lastHitDamage || 0,
  };
}
