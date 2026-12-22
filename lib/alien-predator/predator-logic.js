// lib/alien-predator/predator-logic.js — PREDATOR world game logic (pure).
//
// Hunt mode first (design §7): you are the hunter. Study cloaked,
// mark worthy prey, isolate with mimicry, duel with fair warning,
// take trophies or show mercy, return to the ship for elder
// judgement. Honour first, trophies second. Unarmed people are not
// trophies. Cloak is concealment with tells, never invisibility.
// Hunted mirror mode is a recorded follow-up, not built here.
//
// Derived numbers are gathered in PREDATOR_NUMBERS for Merlin.

import {
  clamp, clamp01, collideSolids, dist2d, hitFlash, isMoving, isObserved, logLine,
  moveToward, poseForState, pushCombatEffect, rngFromSeed, screenMoveVector,
  shotEndpoint, tickCombatEffects,
} from './shared.js';
import {
  HUNT_NUMBERS, backpackWeaponProfile, canSense, chooseTarget, motionFor,
} from './hunt.js';
import { canDeflectShot, stampSaberSwing } from '../saber-forge/saber-forge.js';
import { vitalsDamage, vitalsNow, vitalsSpendStamina } from '../vitals/bridge.js';

export const PREDATOR_NUMBERS = {
  // player health/energy: universal vitals (energy = stamina), no local pool
  walkSpeed: 4.4,
  runSpeed: 8.4,
  cloakDrainPerSecond: 7,
  cloakRegenPerSecond: 11,
  cannonDamage: 78,
  cannonWarningSeconds: 1.25,
  bladeDamage: 58,
  spearDamage: 46,
  preyHealth: 100,
  leaderHealth: 150,
  preyShotDamagePerSecond: 9,
  detectionRadiusCloaked: 7,
  detectionRadiusOpen: 30,
  honourStart: 50,
  sessionMinutes: { hunt: 20, duel: 8 },
};

export const PREDATOR_BASE = { x: 0, y: 0, z: 36, yaw: Math.PI, pitch: 0 };
export const PREDATOR_PORTAL = { x: 0, z: -54, label: 'Trophy portal' };

export const PREDATOR_SOLIDS = [
  { x: -16, z: 14, w: 5, d: 5 }, { x: 16, z: 12, w: 5, d: 5 },
  { x: -20, z: -8, w: 6, d: 6 }, { x: 20, z: -10, w: 6, d: 6 },
  { x: -12, z: -30, w: 5, d: 5 }, { x: 13, z: -32, w: 5, d: 5 },
  { x: 0, z: -18, w: 7, d: 3 },
];

/**
 * The honour law, pure and testable. Worthy armed prey, fair
 * warning, restraint and mercy raise honour; unarmed, fleeing or
 * helpless kills and warning-free cloak abuse destroy it.
 */
export function honourDelta(action, target = {}) {
  switch (action) {
    case 'worthy-kill': return target.armed && !target.fleeing ? 12 : -15;
    case 'fair-warning': return 4;
    case 'mercy': return 8;
    case 'mark-worthy': return 6;
    case 'trophy': return target.armed ? 5 : -20;
    case 'unarmed-kill': return -25;
    case 'fleeing-kill': return -15;
    case 'helpless-kill': return -20;
    case 'cloak-pointblank': return -10;
    case 'break-truce': return -18;
    case 'study': return 1;
    case 'alien-trophy': return 18;
    default: return 0;
  }
}

const PREY_ROLES = [
  { name: 'Leader', role: 'leader', armed: true, leader: true, courage: 0.9 },
  { name: 'Sniper', role: 'sniper', armed: true, courage: 0.7 },
  { name: 'Engineer', role: 'engineer', armed: true, courage: 0.55 },
  { name: 'Medic', role: 'medic', armed: true, courage: 0.6 },
  { name: 'Rifleman', role: 'rifleman', armed: true, courage: 0.65 },
  { name: 'Rifleman', role: 'rifleman', armed: true, courage: 0.45 },
  { name: 'Guide', role: 'civilian', armed: false, courage: 0.35 },
  { name: 'Porter', role: 'civilian', armed: false, courage: 0.3 },
];

export function createPredatorRun({ ground = 'jungle', seed = 1987, incursion = null } = {}) {
  const mode = ground === 'city' ? 'city' : 'jungle';
  const rng = rngFromSeed(seed);
  const prey = PREY_ROLES.map((spec, i) => {
    const x = -22 + rng() * 44;
    const z = 8 - i * 7 - rng() * 5;
    return {
      id: `prey-${i + 1}`, species: 'human', ...spec,
      x, z, y: 0, yaw: rng() * Math.PI * 2,
      health: spec.leader ? PREDATOR_NUMBERS.leaderHealth : PREDATOR_NUMBERS.preyHealth,
      maxHealth: spec.leader ? PREDATOR_NUMBERS.leaderHealth : PREDATOR_NUMBERS.preyHealth,
      state: 'patrol', panic: 0, alert: 0, marked: false, studied: false,
      mud: i === 4, // one prey has learned the mud trick
      waypoint: { x: x + (rng() - 0.5) * 24, z: z + (rng() - 0.5) * 18 },
      moving: false, pose: 'walk', poseT: 0, trophyTaken: false,
    };
  });
  const state = {
    world: 'predator',
    ground: mode,
    seed,
    time: 0,
    phase: 'briefing', // briefing | study | hunt | judgement | ended
    objectiveIndex: 0,
    objective: 'Study the prey — mark two worthy hunters',
    player: {
      x: PREDATOR_BASE.x, z: PREDATOR_BASE.z, yaw: PREDATOR_BASE.yaw, pitch: 0,
      health: vitalsNow().hp, maxHealth: vitalsNow().maxHp, energy: vitalsNow().stamina, pose: 'predator-crouch', // mirrors
    },
    cloak: false,
    thermal: false,
    honour: PREDATOR_NUMBERS.honourStart,
    trophies: 0,
    mercies: 0,
    markedWorthy: 0,
    kills: 0,
    score: 0,
    warning: null, // {targetId, t} — the three dots
    traps: mode === 'jungle'
      ? [{ x: -8, z: -16, sprung: false }, { x: 10, z: -26, sprung: false }]
      : [{ x: -6, z: -20, sprung: false }],
    prey,
    outcome: null,
    log: [mode === 'jungle'
      ? 'River valley. Heat, insects, armed men who think they are hunting.'
      : 'Heatwave city. Rooftops, steam, armed men below.'],
    incursion: null,
    factionKills: { alien: 0, predator: 0 },
    portal: { ...PREDATOR_PORTAL, state: 'open' },
  };
  if (incursion && incursion.species === 'alien') {
    state.incursion = {
      id: 'incursion-alien', species: 'alien',
      x: PREDATOR_PORTAL.x + 2, z: PREDATOR_PORTAL.z + 3, y: 0, yaw: 0,
      health: incursion.health, maxHealth: incursion.maxHealth,
      honour: incursion.honour, infestation: incursion.infestation,
      aggro: incursion.aggro, state: 'stalk', pose: 'alien-stalk', moving: false,
      speed: 0, gait: 'quad-prowl', targetId: null, lastHurtBy: null,
      strikeT: 0, hissT: 0, surface: 'floor',
    };
    logLine(state, 'Something crossed from the hive. It hunts the prey — and you. Cloak will not fool it.');
  }
  return state;
}

function addHonour(state, delta, why) {
  state.honour = clamp(state.honour + delta, 0, 100);
  if (why) logLine(state, why);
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

function resolveCheck(state) {
  const resolved = state.trophies + state.mercies + state.markedWorthy;
  if (state.objectiveIndex === 1 && resolved >= 2) {
    state.objectiveIndex = 2;
    state.objective = 'Return to the ship for elder judgement';
    state.phase = 'judgement';
    logLine(state, 'Enough. The ship waits. The elders are watching.');
  }
}

function killPrey(state, prey, how) {
  prey.health = 0;
  prey.state = 'dead';
  prey.pose = 'ko';
  state.kills += 1;
  const fleeing = prey.state === 'flee' || prey.panic > 0.75;
  if (!prey.armed) {
    addHonour(state, honourDelta('unarmed-kill'), 'Unarmed. No honour in that. The elders saw.');
  } else if (fleeing) {
    addHonour(state, honourDelta('fleeing-kill'), 'Shot while running. Poor sport.');
  } else {
    addHonour(state, honourDelta('worthy-kill', { armed: true }), `${prey.name} falls fighting. Worthy.`);
  }
  if (how === 'cannon') addHonour(state, honourDelta('fair-warning'), 'Three dots. Fair warning given.');
  if (how === 'cloak-blade') addHonour(state, honourDelta('cloak-pointblank'), 'Cloaked, point-blank, no warning. Shameful.');
  state.score += prey.armed ? 200 : -100;
}

export function predatorInteract(state) {
  if (state.phase === 'briefing') {
    state.phase = 'study';
    logLine(state, 'The hunt begins. Watch first. Clicking in the trees.');
    return state;
  }
  if (state.outcome) return state;
  const p = state.player;
  // Trophy / mercy / mark at close range.
  for (const prey of state.prey) {
    if (dist2d(p, prey) > 3.4) continue;
    if (prey.state === 'dead' && !prey.trophyTaken) {
      prey.trophyTaken = true;
      if (prey.armed) {
        state.trophies += 1;
        addHonour(state, honourDelta('trophy', { armed: true }), `Trophy taken: ${prey.name}.`);
        state.score += 300;
      } else {
        addHonour(state, honourDelta('trophy', { armed: false }), 'No trophy from the unarmed.');
      }
      resolveCheck(state);
      return state;
    }
    if (prey.health > 0 && prey.health < prey.maxHealth * 0.35 && prey.state !== 'spared') {
      prey.state = 'spared';
      prey.panic = 1;
      state.mercies += 1;
      addHonour(state, honourDelta('mercy'), `${prey.name} spared. Mercy is also strength.`);
      state.score += 250;
      resolveCheck(state);
      return state;
    }
    if (prey.health > 0 && prey.armed && prey.courage > 0.6 && !prey.markedWorthy) {
      prey.markedWorthy = true;
      state.markedWorthy += 1;
      addHonour(state, honourDelta('mark-worthy'), `${prey.name} marked worthy. Let them live and tell it.`);
      state.score += 200;
      resolveCheck(state);
      return state;
    }
  }
  // Return to ship.
  if (dist2d(p, PREDATOR_BASE) < 7) {
    const resolved = state.trophies + state.mercies + state.markedWorthy;
    if (state.objectiveIndex >= 2 || resolved >= 2) {
      state.outcome = state.honour >= 70 ? 'elder-approved'
        : state.honour >= 45 ? 'hunt-complete' : 'shamed';
      state.phase = 'ended';
      state.score += state.honour * 10 + state.trophies * 300;
      logLine(state, state.outcome === 'elder-approved'
        ? 'The elder bows. A clean hunt, honour kept.'
        : state.outcome === 'hunt-complete'
          ? 'The elder nods once. Acceptable.'
          : 'The elder turns away. Honour spent cheaply.');
    } else {
      state.outcome = 'withdrawn';
      state.phase = 'ended';
      logLine(state, 'Withdrawn early. The prey keep their valley tonight.');
    }
    return state;
  }
  logLine(state, 'Nothing within reach. Study, isolate, then strike.');
  return state;
}

export function predatorScan(state) {
  state.thermal = !state.thermal;
  state.player.pose = state.thermal ? 'predator-thermal-scan' : 'predator-crouch';
  if (state.thermal) {
    let marked = 0;
    for (const prey of state.prey) {
      if (prey.health <= 0 || prey.mud) continue; // mud hides heat
      if (dist2d(state.player, prey) < 46 && isObserved(state.player, prey, 0.9)) {
        if (!prey.studied) {
          prey.studied = true;
          addHonour(state, honourDelta('study'));
        }
        prey.marked = true;
        marked += 1;
      }
    }
    logLine(state, marked
      ? `Thermal: ${marked} heat signatures marked. Mud hides one of them.`
      : 'Thermal: steam and hot stone. No clean signatures.');
    // No heat signature: thermal is near-blind to the alien. Only
    // inside a few metres does it smudge the mask at all.
    if (state.incursion && state.incursion.health > 0) {
      const alienSeen = canSense(
        { id: 'player', species: 'predator', x: state.player.x, z: state.player.z },
        state.incursion, { thermalOnly: true },
      );
      logLine(state, alienSeen
        ? 'Thermal: a cold smudge close by — the alien, barely. Switch senses.'
        : 'Thermal: no heat where the alien stands. It gives off none.');
    }
    const studied = state.prey.filter((x) => x.studied && x.armed).length;
    if (state.objectiveIndex === 0 && studied >= 2) {
      state.objectiveIndex = 1;
      state.objective = 'Isolate worthy prey — trophies, mercy, or marks (2)';
      state.phase = 'hunt';
      logLine(state, 'Worthy prey known. Now separate them from the herd.');
    }
  } else {
    logLine(state, 'Thermal off. Eyes and ears again.');
  }
  return state;
}

export function predatorCloak(state) {
  syncVitals(state);
  if (!state.cloak && state.player.energy < 12) {
    logLine(state, 'Cloak cells too low. Wait for recharge.');
    return state;
  }
  state.cloak = !state.cloak;
  state.player.pose = state.cloak ? 'predator-cloak-still' : 'predator-crouch';
  logLine(state, state.cloak
    ? 'Cloak on. Shimmer and clicking remain — you are hidden, not gone.'
    : 'Cloak off. Let them see what hunts them.');
  return state;
}

export function predatorMimic(state) {
  const p = state.player;
  const prey = state.prey
    .filter((x) => x.health > 0 && x.state !== 'spared')
    .sort((a, b) => dist2d(p, a) - dist2d(p, b))[0];
  if (!prey || dist2d(p, prey) > 42) {
    logLine(state, 'Mimicry into empty trees. No prey in earshot.');
    return state;
  }
  prey.state = 'lured';
  prey.alert = clamp01(prey.alert + 0.35);
  prey.panic = clamp01(prey.panic + (1 - prey.courage) * 0.5);
  prey.waypoint = { x: p.x + (prey.x - p.x) * 0.35, z: p.z + (prey.z - p.z) * 0.35 };
  logLine(state, `"Over here…" — ${prey.name} turns toward the wrong voice.`);
  return state;
}

export function predatorCannon(state) {
  const p = state.player;
  if (state.warning) { logLine(state, 'The three dots already burn.'); return state; }
  // Backpack ranged weapon arms the fire hand (round 2); the
  // three-dot fair warning stays whatever is equipped.
  const profile = backpackWeaponProfile(p.backpackWeapon || null, {
    damage: PREDATOR_NUMBERS.cannonDamage, range: 40, cone: 0.55,
  });
  const range = profile.hand === 'ranged' ? profile.range : 40;
  const target = state.prey
    .filter((x) => x.health > 0 && x.armed && dist2d(p, x) < range && isObserved(p, x, 0.55))
    .sort((a, b) => dist2d(p, a) - dist2d(p, b))[0]
    || (state.incursion && state.incursion.health > 0
      && dist2d(p, state.incursion) < range && isObserved(p, state.incursion, 0.55)
      ? state.incursion : null);
  if (!target) {
    pushCombatEffect(state, {
      weaponClass: 'cannon', from: p, to: shotEndpoint(p, 24), hit: false,
    });
    logLine(state, 'No worthy target in the cannon sight.');
    return state;
  }
  state.warning = {
    targetId: target.id, t: PREDATOR_NUMBERS.cannonWarningSeconds,
    total: PREDATOR_NUMBERS.cannonWarningSeconds,
    damage: profile.hand === 'ranged' ? profile.damage : PREDATOR_NUMBERS.cannonDamage,
  };
  state.player.pose = 'predator-cannon-aim';
  logLine(state, 'Three dots settle. Fair warning. Then fire.');
  return state;
}

export function predatorBlade(state) {
  const p = state.player;
  state.player.pose = 'predator-blade';
  const profile = backpackWeaponProfile(p.backpackWeapon || null, {
    damage: PREDATOR_NUMBERS.bladeDamage, range: 3, cone: 0.85,
  });
  const melee = profile.hand === 'melee' ? profile : null;
  if (melee && melee.weaponClass === 'saber') stampSaberSwing(p, state.time);
  const target = [...state.prey, ...(state.incursion ? [state.incursion] : [])]
    .filter((x) => x.health > 0 && dist2d(p, x) < (melee ? melee.range : 3))
    .sort((a, b) => dist2d(p, a) - dist2d(p, b))[0];
  if (!target) {
    pushCombatEffect(state, {
      weaponClass: melee ? melee.weaponClass : 'blade', from: p,
      to: shotEndpoint(p, 2.4), hit: false,
      colour: melee ? melee.bladeColour : null,
      bladeLength: melee ? melee.bladeLengthM : null,
    });
    logLine(state, 'Blades cut empty air and leaves.');
    return state;
  }
  pushCombatEffect(state, {
    weaponClass: melee ? melee.weaponClass : 'blade', from: p, to: target,
    hit: true, damage: melee ? melee.damage : PREDATOR_NUMBERS.bladeDamage,
    targetId: target.id,
    colour: melee ? melee.bladeColour : null,
    bladeLength: melee ? melee.bladeLengthM : null,
  });
  target.health = Math.max(0, target.health - (melee ? melee.damage : PREDATOR_NUMBERS.bladeDamage));
  target.lastHurtBy = 'player';
  if (target.species === 'alien') {
    // Acid blood splashes the close killer, every time.
    damageUniversal(state, HUNT_NUMBERS.acidSplashDamage);
    if (target.health <= 0) {
      target.state = 'dead';
      state.trophies += 1;
      addHonour(state, honourDelta('alien-trophy'), 'Alien trophy. The elders will sing of this.');
      state.score += 600;
      resolveCheck(state);
    } else logLine(state, 'Blade bites chitin. Acid smokes on the edge.');
    return state;
  }
  if (target.health <= 0) killPrey(state, target, state.cloak ? 'cloak-blade' : 'blade');
  else {
    target.state = 'flee';
    target.panic = 1;
    logLine(state, `${target.name} wounded and running. Mercy or finish it clean.`);
  }
  return state;
}

export function predatorSpear(state) {
  const p = state.player;
  state.player.pose = 'predator-spear';
  const profile = backpackWeaponProfile(p.backpackWeapon || null, {
    damage: PREDATOR_NUMBERS.spearDamage, range: 20, cone: 0.5,
  });
  const useProfile = profile.equipped && profile.weaponClass === 'spear';
  const targets = [...state.prey, ...(state.incursion && state.incursion.health > 0 ? [state.incursion] : [])];
  const target = targets
    .filter((x) => x.health > 0 && dist2d(p, x) < 20 && isObserved(p, x, 0.5))
    .sort((a, b) => dist2d(p, a) - dist2d(p, b))[0];
  if (!target) {
    pushCombatEffect(state, {
      weaponClass: 'spear', from: p, to: shotEndpoint(p, 22), hit: false,
    });
    logLine(state, 'Spear into bark and shadow.');
    return state;
  }
  pushCombatEffect(state, {
    weaponClass: 'spear', from: p, to: target, hit: true,
    damage: useProfile ? profile.damage : PREDATOR_NUMBERS.spearDamage,
    targetId: target.id,
  });
  target.health = Math.max(0, target.health - (useProfile ? profile.damage : PREDATOR_NUMBERS.spearDamage));
  target.lastHurtBy = 'player';
  if (target.species === 'alien') {
    if (target.health <= 0) {
      target.state = 'dead';
      target.pose = 'ko';
      state.trophies += 1;
      state.factionKills.predator += 1;
      addHonour(state, honourDelta('alien-trophy'), 'Alien trophy by spear. The elders will sing of this.');
      state.score += 600;
      resolveCheck(state);
    } else logLine(state, 'Spear bites chitin. It turns toward you, hissing.');
    return state;
  }
  if (target.health <= 0) killPrey(state, target, 'spear');
  else logLine(state, `Spear wounds ${target.name}. The herd scatters.`);
  for (const other of state.prey) {
    if (other.health > 0) other.alert = clamp01(other.alert + 0.4);
  }
  return state;
}

function tickPrey(state, prey, dt) {
  if (prey.health <= 0) { prey.moving = false; return; }
  const p = state.player;
  const d = dist2d(prey, p);
  const detectR = state.cloak ? PREDATOR_NUMBERS.detectionRadiusCloaked : PREDATOR_NUMBERS.detectionRadiusOpen;
  const seesHunter = d < detectR && state.phase !== 'briefing';
  if (seesHunter) {
    prey.alert = clamp01(prey.alert + dt * (state.cloak ? 0.5 : 1.4));
    prey.panic = clamp01(prey.panic + dt * (1 - prey.courage) * 0.8);
  } else {
    prey.alert = clamp01(prey.alert - dt * 0.05);
  }
  if (prey.state !== 'spared' && prey.state !== 'lured') {
    if (prey.panic > 0.8 || (prey.health < prey.maxHealth * 0.3 && prey.courage < 0.6)) prey.state = 'flee';
    else if (prey.alert > 0.55) prey.state = 'alert';
    else prey.state = 'patrol';
  }
  // Armed prey shoot the alien when it is the closer nightmare:
  // three factions, everybody armed against everybody.
  // (They shoot the alien when it is the closer nightmare:
    // three factions, everybody armed against everybody.
    const alien = state.incursion;
    if (prey.armed && alien && alien.health > 0 && state.phase !== 'briefing'
    && prey.state !== 'flee' && prey.state !== 'spared') {
      const dAlien = dist2d(prey, alien);
      if (dAlien < 26 && dAlien < d + 6) {
        alien.health = Math.max(0, alien.health
          - PREDATOR_NUMBERS.preyShotDamagePerSecond * dt);
        alien.lastHurtBy = prey.id;
        prey.alert = clamp01(prey.alert + dt);
        if (alien.health <= 0 && alien.state !== 'dead') {
          alien.state = 'dead';
          alien.pose = 'ko';
          // prey kill: neither faction scores it
          logLine(state, `${prey.name} guns the alien down. Acid eats the leaves.`);
        }
      }
    }
  let target = prey.waypoint;
  let speed = 1.6;
  if (prey.state === 'flee' || prey.state === 'spared') {
    target = { x: prey.x + (prey.x - p.x) * 2, z: prey.z + (prey.z - p.z) * 2 };
    speed = 4.6;
  } else if (prey.state === 'alert') {
    target = prey.leader ? p : { x: prey.x, z: prey.z };
    speed = prey.leader ? 2.2 : 0;
    // Armed alert prey shoot the hunter they can see. A saber
    // swing timed against the shots turns them aside (derived:
    // guard window + facing, same law as the caster bolt).
    if (prey.armed && seesHunter && d < 34) {
      if (canDeflectShot(p, prey, state.time)) {
        if (!p.saberDeflectFxAt || state.time - p.saberDeflectFxAt > 0.5) {
          p.saberDeflectFxAt = state.time;
          pushCombatEffect(state, {
            weaponClass: 'saber', from: p, to: prey, hit: true, damage: 0,
            colour: backpackWeaponProfile(p.backpackWeapon || null, {}).bladeColour,
          });
          logLine(state, 'Shots spark off your blade, turned aside.');
        }
      } else {
        const accuracy = state.cloak ? 0.25 : 1;
        damageUniversal(state, PREDATOR_NUMBERS.preyShotDamagePerSecond * accuracy * dt);
      }
    }
  } else if (prey.state === 'lured') {
    speed = 2.4;
    if (dist2d(prey, prey.waypoint) < 2) prey.state = 'patrol';
  }
  if (prey.role === 'medic' && prey.state === 'patrol') {
    const wounded = state.prey.find((x) => x.health > 0 && x.health < x.maxHealth * 0.7 && x.id !== prey.id);
    if (wounded) {
      target = wounded;
      if (dist2d(prey, wounded) < 3) wounded.health = Math.min(wounded.maxHealth, wounded.health + dt * 6);
    }
  }
  const before = { x: prey.x, z: prey.z };
  if (speed > 0 && state.phase !== 'briefing') {
    moveToward(prey, target, speed, dt);
    const fixed = collideSolids(prey, PREDATOR_SOLIDS, 0.45);
    prey.x = fixed.x; prey.z = fixed.z;
    if (prey.state === 'patrol' && dist2d(prey, prey.waypoint) < 2) {
      prey.waypoint = { x: prey.x + Math.sin(state.time + prey.x) * 18, z: prey.z + Math.cos(state.time + prey.z) * 14 };
    }
  }
  prey.moving = isMoving(before, prey, dt);
  prey.pose = prey.moving ? 'walk' : 'idle';
}

export function tickPredator(state, dt, input = {}) {
  const step = clamp(dt, 0, 0.1);
  if (state.outcome) return state;
  state.time += step;
  const p = state.player;
  const speed = input.run ? PREDATOR_NUMBERS.runSpeed : PREDATOR_NUMBERS.walkSpeed;
  tickCombatEffects(state, step);
  if (input.fwd || input.strafe) {
    const move = screenMoveVector(p.yaw, input.fwd || 0, input.strafe || 0);
    const nx = p.x + move.x * speed * step;
    const nz = p.z + move.z * speed * step;
    const fixed = collideSolids({ x: nx, z: nz }, PREDATOR_SOLIDS, 0.45);
    p.x = fixed.x; p.z = fixed.z;
    if (!state.cloak) p.pose = 'walk';
  }
  // Cloak energy + water/rain flicker tell.
  if (state.cloak) {
    // Cloak energy IS universal stamina now; regen is universal.
    const ok = spendUniversalStamina(state, PREDATOR_NUMBERS.cloakDrainPerSecond * step);
    const inWater = state.ground === 'jungle' && Math.abs(p.x) < 4 && p.z < 0;
    p.cloak = inWater ? 0.35 : 0.88;
    if (!ok || p.energy <= 0) {
      state.cloak = false;
      p.cloak = 0;
      logLine(state, 'Cloak dies. Shimmer gone. They can see you now.');
    }
  } else {
    p.cloak = 0;
    syncVitals(state);
  }
  // Cannon warning -> fire.
  if (state.warning) {
    state.warning.t -= step;
    if (state.warning.t <= 0) {
      const target = [...state.prey, ...(state.incursion ? [state.incursion] : [])]
        .find((x) => x.id === state.warning.targetId);
      state.warningDamage = state.warning.damage;
      state.warning = null;
      if (target && target.health > 0) {
        pushCombatEffect(state, {
          weaponClass: 'cannon', from: p, to: target, hit: true,
          damage: state.warningDamage || PREDATOR_NUMBERS.cannonDamage,
          targetId: target.id, ttl: 0.42,
        });
        target.health = Math.max(0, target.health - (state.warningDamage || PREDATOR_NUMBERS.cannonDamage));
        target.lastHurtBy = 'player';
        if (target.species === 'alien') {
          if (target.health <= 0) {
            target.state = 'dead';
            target.pose = 'ko';
            state.trophies += 1;
            state.factionKills.predator += 1;
            addHonour(state, honourDelta('alien-trophy'), 'Alien down by cannon, fair warning given.');
            resolveCheck(state);
          } else logLine(state, 'Cannon blast scorches the alien. It keeps coming.');
        } else if (target.health <= 0) killPrey(state, target, 'cannon');
        else {
          target.state = 'flee';
          target.panic = 1;
          logLine(state, `Cannon wounds ${target.name}.`);
        }
      }
    }
  }
  for (const prey of state.prey) tickPrey(state, prey, step);
  // Traps decloak and wound.
  for (const trap of state.traps) {
    if (!trap.sprung && dist2d(p, trap) < 2.2 && state.phase !== 'briefing') {
      trap.sprung = true;
      damageUniversal(state, 18);
      state.cloak = false;
      p.cloak = 0;
      logLine(state, 'Trap! Net and spikes. Cloak torn away.');
    }
  }
  // Alien incursion: THREE-WAY HUNT. It chooses between you (the
  // predator — swarm the threat, cloak fools it not at all) and
  // the prey (hosts), aggro switching to whoever hurt it last.
  const alien = state.incursion;
  if (alien && alien.health > 0 && state.phase !== 'briefing') {
    alien.strikeT = Math.max(0, (alien.strikeT || 0) - step);
    const playerPrey = {
      id: 'player', species: 'predator', x: p.x, z: p.z,
      health: syncVitals(state).hp, maxHealth: vitalsNow().maxHp,
      armed: true, worthy: true, threat: 120, cloaked: state.cloak,
    };
    const choice = chooseTarget(alien,
      [playerPrey, ...state.prey.filter((x) => x.health > 0)],
      { currentTargetId: alien.targetId });
    const prey = choice ? choice.target : null;
    alien.targetId = prey ? prey.id : null;
    if (alien.health < alien.maxHealth * 0.3 && state.phase !== 'study') {
      // Wounded xeno breaks for the portal shadow and knits.
      alien.state = 'retreat';
      alien.pose = 'alien-retreat';
      const beforeW = { x: alien.x, z: alien.z };
      moveToward(alien, PREDATOR_PORTAL, HUNT_NUMBERS.xenoSprintSpeed, step);
      alien.moving = isMoving(beforeW, alien, dt);
      alien.speed = step > 0 ? dist2d(beforeW, alien) / step : 0;
      alien.gait = 'quad-sprint';
      if (dist2d(alien, PREDATOR_PORTAL) < 9) {
        alien.health = Math.min(alien.maxHealth, alien.health + step * 3);
        if (alien.health > alien.maxHealth * 0.55) alien.state = 'stalk';
      }
    } else if (prey) {
      const dPrey = dist2d(alien, prey);
      // Hiss beat when it first locks on close.
      if (alien.state !== 'hiss' && dPrey < 13 && alien.hissT <= 0
        && alien.state !== 'hunt') {
        alien.state = 'hiss';
        alien.hissT = HUNT_NUMBERS.hissSeconds;
        logLine(state, 'The alien rises upright and hisses — straight at your shimmer. Cloak means nothing to it.');
      }
      if (alien.state === 'hiss') {
        alien.hissT -= step;
        alien.moving = false;
        alien.speed = 0;
        alien.pose = 'alien-queen-call';
        alien.gait = 'hiss-rise';
        if (alien.hissT <= 0) alien.state = 'hunt';
      } else {
        alien.state = 'hunt';
        const speed = dPrey < 7 ? HUNT_NUMBERS.xenoSprintSpeed : 4.6;
        const before = { x: alien.x, z: alien.z };
        if (dPrey > HUNT_NUMBERS.xenoClawRange * 0.8) {
          moveToward(alien, prey, speed, step);
          const fixed = collideSolids(alien, PREDATOR_SOLIDS, 0.5);
          alien.x = fixed.x; alien.z = fixed.z;
        } else {
          alien.yaw = Math.atan2(prey.x - alien.x, prey.z - alien.z);
        }
        alien.moving = isMoving(before, alien, dt);
        alien.speed = step > 0 ? dist2d(before, alien) / step : 0;
        alien.gait = motionFor('alien', alien, dPrey).gait;
        alien.pose = poseForState('alien', 'hunt', alien.moving);
        // Strike grammar: tail at reach, claw close, inner jaw
        // <1.2 m. During study it stalks and hisses only — the
        // killing starts when your hunt does.
        if (state.phase !== 'study'
          && dPrey <= HUNT_NUMBERS.xenoTailRange && alien.strikeT <= 0) {
          let damage = HUNT_NUMBERS.xenoClawDamage;
          alien.strikeT = HUNT_NUMBERS.xenoClawCooldown;
          alien.pose = 'alien-pounce';
          if (dPrey <= HUNT_NUMBERS.innerJawRange) {
            damage = HUNT_NUMBERS.innerJawDamage;
            alien.strikeT = HUNT_NUMBERS.innerJawCooldown;
            alien.pose = 'alien-inner-jaw';
          } else if (dPrey > HUNT_NUMBERS.xenoClawRange) {
            damage = HUNT_NUMBERS.xenoTailDamage;
            alien.strikeT = HUNT_NUMBERS.xenoTailCooldown;
            alien.pose = 'alien-tail-spear';
          }
          if (prey.id === 'player') {
            damageUniversal(state, damage * 0.7);
            logLine(state, alien.pose === 'alien-inner-jaw'
              ? 'Inner jaw at your mask. It nearly had you.'
              : 'The alien is on you — claws and tail, cloak be damned.');
          } else {
            const victim = state.prey.find((x) => x.id === prey.id);
            if (victim && victim.health > 0) {
              victim.health = Math.max(0, victim.health - damage);
              victim.lastHurtBy = alien.id;
              victim.panic = 1;
              victim.alert = 1;
              if (victim.health <= 0) {
                victim.state = 'dead';
                victim.pose = 'ko';
                state.factionKills.alien += 1;
                state.score += 100;
                logLine(state, `The alien takes ${victim.name}. Host or trophy — it does not care.`);
              } else {
                victim.state = 'flee';
              }
            }
          }
        }
      }
    }
  }
  syncVitals(state);
  if (p.health <= 0 && !state.outcome) {
    state.outcome = 'self-destruct';
    state.phase = 'ended';
    p.pose = 'predator-self-destruct';
    logLine(state, 'Wounded past saving. Wrist device armed. The hunt ends in light.');
  }
  return state;
}

export function predatorSnapshot(state) {
  syncVitals(state);
  const heat = state.thermal
    ? state.prey.filter((x) => x.health > 0 && !x.mud && dist2d(state.player, x) < 46).length
    : 0;
  return {
    world: 'predator',
    ground: state.ground,
    phase: state.phase,
    objective: state.objective,
    objectiveIndex: state.objectiveIndex,
    health: Math.round(state.player.health),
    energy: Math.round(state.player.energy),
    cloak: state.cloak,
    thermal: state.thermal,
    heatContacts: heat,
    honour: Math.round(state.honour),
    trophies: state.trophies,
    mercies: state.mercies,
    markedWorthy: state.markedWorthy,
    kills: state.kills,
    preyAlive: state.prey.filter((x) => x.health > 0).length,
    marked: state.prey.filter((x) => x.marked && x.health > 0).length,
    warning: state.warning ? Math.max(0, state.warning.t) : null,
    score: Math.round(state.score + state.honour * 5),
    outcome: state.outcome,
    log: state.log.slice(-3),
    factionKills: { ...state.factionKills },
    incursionHealth: state.incursion ? Math.max(0, Math.round(state.incursion.health)) : null,
    backpackWeapon: state.player.backpackWeapon
      ? state.player.backpackWeapon.name : null,
    hitFlash: hitFlash(state),
    lastHitDamage: state.lastHitDamage || 0,
  };
}
