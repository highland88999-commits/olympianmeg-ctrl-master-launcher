// lib/perfect-storm/loop.js — Merlin's Perfect Storm loop (Dec 14, 2026).
//
// Round 1: load just before the storm, steer 1st/3rd person, survive
// → another storm; sink → camera to the depths; jump → swim/rescue →
// pilot the helicopter to town, wait, sail again.
//
// Round 2 (Merlin, Dec 14 21:48 + 21:50): landing fixed (generous
// gate + auto-settle assist + feedback — the old gate needed
// distance<=3 AND altitude<=0.45 AND throttle<=0.45 with no feedback
// while the helm heading carried over from the boat, so flying the
// wrong way grew the distance forever and LAND never opened even
// centred on the lit pad). 1st person = cockpit. Waves build to
// 70 ft; past the ship's threshold a curling crest she cannot climb
// flips her onto her roof. Capsized/sinking: 15 s to radio the
// helicopter or drown. In the water: 5 s bobbing, then drown —
// rescue only if the radio call went out in time. EJECT from the
// upturned hull. Respawn in the harbour, take the boat, sail out.
// Small mosasaurus chance (Earth 2 model). Recharging BOOST at 2.5x
// (Earth 1 sports-car logic: eased speed toward maxSpeed*boostMult
// while held). Compass to town; lighthouses mark the route; heavy
// fish regions around/between them — crossing one fills the hold,
// making it back to town delivers the fish, sinking loses the catch.
//
// Pure logic, deterministic seeded RNG, node-testable.

import { BOAT_NAME, CREW, capsizeRisk, normalizeHeading, angleBetween } from './game.js';

export { BOAT_NAME, CREW };

export const LOOP_PHASES = [
  'harbour', 'pre-storm', 'storm', 'lull', 'capsized', 'sinking',
  'swim', 'heli', 'town', 'bar', 'drowned',
];

// World layout (metres-ish units): town/harbour west, storm grounds
// east. Lighthouses mark the route home; heavy fish regions sit
// around and between them (Merlin, Dec 14 21:50).
export const TOWN_POS = { x: -1200, z: 0 };
export const LIGHTHOUSES = [
  { id: 'lh-1', x: -320, z: -90 },
  { id: 'lh-2', x: -620, z: 110 },
  { id: 'lh-3', x: -920, z: -70 },
];
export const FISH_REGIONS = [
  { id: 'fish-1', x: -180, z: 60, radius: 130 },
  { id: 'fish-2', x: -470, z: -40, radius: 150 },
  { id: 'fish-3', x: -770, z: 40, radius: 150 },
  { id: 'fish-4', x: -1040, z: 90, radius: 120 },
];

// Derived numbers flagged for Merlin (his numbers marked):
export const LOOP_TUNING = {
  preStormSeconds: 14,
  stormBaseSeconds: 95,
  stormGrowthSeconds: 25,
  stormMaxSeconds: 240,
  peakBase: 0.74,
  peakGrowth: 0.045,
  peakMax: 0.97,
  lullSeconds: 22,
  radioWindowSeconds: 15, // HIS: press helicopter button within 15 s
  swimDrownSeconds: 5, // HIS: bob about 5 s in the water, then drown
  rescueHoistSeconds: 3.2, // derived: hoist arrival after a timely call
  heliDistance: 60, // compressed nm rescue point → town
  heliMaxSpeed: 2.4,
  townWaitSeconds: 30,
  waveGrowthPerStorm: 0.34, // derived: reaches the 70 ft cap by storm 4
  waveWithinStorm: 0.35,
  waveMaxFt: 70, // HIS: waves progressively reach up to 70 feet
  shipThresholdFt: 52, // derived: past this, crests can curl over her
  curlCheckSeconds: 9, // derived: a curling crest every ~9 s past threshold
  curlClimbThrottle: 0.55, // derived: power needed to make the top (boost counts)
  heliClimbRate: 0.22,
  // Landing gate — generous, proven reachable at pad centre.
  landMaxDistance: 8,
  landMaxAltitude: 0.7,
  landMaxThrottle: 0.85,
  landAssistDistance: 14, // inside this, she auto-settles toward the pad
  // Boost (Earth 1 sports car: speed eases to maxSpeed*boostMult).
  boostMult: 2.5, // HIS: 2.5x normal speed
  boostDrainSeconds: 4, // derived (Earth 1 pad boost lasts 4 s)
  boostRechargeSeconds: 12, // derived
  boatMaxSpeed: 14, // Merlin Dec 21: boat speed 2x current (was 7)
  mosasaurusShipChance: 0.5, // Merlin, Dec 15, 2026: 50/50 whether it attacks
  mosasaurusSwimChance: 0.5, // Merlin, Dec 15, 2026: 50/50 whether it attacks
  fishPerRegion: 40, // derived: hold fills crossing a heavy region
  fishCollectRate: 14, // derived fish/sec inside a region
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function nextRandom(state) {
  state.rngState = (state.rngState + 0x6d2b79f5) >>> 0;
  let t = state.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pushLog(state, from, text) {
  state.log.push({ t: Math.round(state.elapsed), phase: state.phase, from, text });
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function stormLength(stormNumber) {
  return Math.min(
    LOOP_TUNING.stormMaxSeconds,
    LOOP_TUNING.stormBaseSeconds + (stormNumber - 1) * LOOP_TUNING.stormGrowthSeconds
  );
}

export function stormPeak(stormNumber) {
  return Math.min(
    LOOP_TUNING.peakMax,
    LOOP_TUNING.peakBase + (stormNumber - 1) * LOOP_TUNING.peakGrowth
  );
}

/** Compass bearing (deg) from the boat to town — the compass needle. */
export function townBearing(state) {
  const dx = TOWN_POS.x - state.pos.x;
  const dz = TOWN_POS.z - state.pos.z;
  return normalizeHeading((Math.atan2(dx, -dz) * 180) / Math.PI);
}

export function townDistance(state) {
  return Math.hypot(TOWN_POS.x - state.pos.x, TOWN_POS.z - state.pos.z);
}

function freshBoat(state) {
  state.hull = 1;
  state.flooding = 0;
  state.danger = 0;
  state.rollAngle = 0;
  state.rollResonance = 0;
  state.depth = 0;
  state.systems = { radio: 1, stabiliser: 1, windows: 1, pumps: 1, engine: 1 };
  state.repair = null;
  state.radioCalled = false;
  state.radioTimer = 0;
  state.curlTimer = LOOP_TUNING.curlCheckSeconds;
  state.boostCharge = 1;
  state.boosting = false;
  state.mosasaurus = null;
}

function beginPreStorm(state, first) {
  state.phase = 'pre-storm';
  state.phaseTimer = LOOP_TUNING.preStormSeconds;
  state.stormIntensity = 0.22;
  state.waveDir = 270;
  freshBoat(state);
  // Small chance she is out there this storm (derived 8%).
  if (nextRandom(state) < LOOP_TUNING.mosasaurusShipChance) {
    state.mosasaurus = { target: 'ship', at: 25 + nextRandom(state) * 70, struck: false };
  }
  pushLog(state, 'June Calloway', first
    ? 'There it is. Three systems becoming one, dead ahead. Hold her bow-quarter to the seas.'
    : `Another one rolling in — storm ${state.stormNumber}. Worse than the last. Same job: do not sink.`);
}

export function createLoop({ seed = 19911028 } = {}) {
  const state = {
    seed,
    rngState: (seed >>> 0) || 1,
    phase: 'pre-storm',
    phaseTimer: LOOP_TUNING.preStormSeconds,
    stormNumber: 1,
    stormsSurvived: 0,
    elapsed: 0,
    heading: 235,
    throttle: 0.55,
    waveDir: 270,
    stormIntensity: 0.22,
    stormT: 0,
    pos: { x: 0, z: 0 },
    speed: 0,
    fish: 0, // in the hold
    fishDelivered: 0, // delivered to town, all time this run
    fishRegionsHit: {},
    inFishRegion: null,
    hull: 1,
    flooding: 0,
    danger: 0,
    rollAngle: 0,
    rollResonance: 0,
    crewStamina: 1,
    systems: { radio: 1, stabiliser: 1, windows: 1, pumps: 1, engine: 1 },
    repair: null,
    repairGraceUntil: {},
    depth: 0,
    swimT: 0,
    rescueAt: null,
    radioCalled: false,
    radioTimer: 0,
    curlTimer: LOOP_TUNING.curlCheckSeconds,
    boostCharge: 1,
    boosting: false,
    mosasaurus: null,
    heli: { heading: 270, throttle: 0, altitude: 0.35, distance: LOOP_TUNING.heliDistance, townBearing: 270 },
    townTimer: 0,
    townWalk: { x: -10.5, z: 20 }, // on the helipad, harbour frame
    outcome: null,
    log: [],
    lastInput: { heading: 235, throttle: 0.55 },
    stats: { maxIntensity: 0, rescues: 0, jumps: 0, fishLost: 0 },
  };
  pushLog(state, 'Harbour office', 'All stations: nor’easter absorbing the hurricane. Blocking high holding it on the coast.');
  beginPreStorm(state, true);
  return state;
}

function deliverFish(state, where) {
  if (state.fish > 0) {
    state.fishDelivered += state.fish;
    pushLog(state, 'Harbour office', `${state.fish} fish delivered to the town ${where}. The town eats because you made it back.`);
    state.fish = 0;
  }
}

function loseFish(state) {
  if (state.fish > 0) {
    state.stats.fishLost += state.fish;
    pushLog(state, BOAT_NAME, `The catch goes down with her — ${state.fish} fish the town will not see.`);
    state.fish = 0;
  }
}

// Jump out of the ship while she is still afloat under you. In the
// water you bob about 5 seconds and drown (Merlin) — unless the
// radio call goes out and the hoist beats the clock.
export function jumpOut(state) {
  if (!['pre-storm', 'storm', 'lull'].includes(state.phase)) return false;
  enterSwim(state);
  pushLog(state, BOAT_NAME, 'Over the side, into black water. Five seconds of bobbing in this sea — radio NOW or drown.');
  return true;
}

// EJECT from the upturned hull (capsized) into the water.
export function eject(state) {
  if (state.phase !== 'capsized') return false;
  enterSwim(state);
  pushLog(state, BOAT_NAME, 'Ejected clear of the hull. Five seconds — the hoist or the deep.');
  return true;
}

function enterSwim(state) {
  state.phase = 'swim';
  state.swimT = 0;
  state.stats.jumps += 1;
  // Small chance she is waiting under the swimmer (derived 12%).
  if (!state.mosasaurus || state.mosasaurus.target !== 'ship') {
    if (nextRandom(state) < LOOP_TUNING.mosasaurusSwimChance) {
      state.mosasaurus = { target: 'swimmer', at: 2 + nextRandom(state) * 2.2, struck: false };
    }
  }
  if (state.radioCalled) {
    state.rescueAt = LOOP_TUNING.rescueHoistSeconds;
  }
}

// Press the helicopter button: radio the coast guard. Works from a
// capsizing/sinking ship (15 s window, Merlin), from the water
// (hoist must beat the 5 s drown clock), or capsized on her roof.
export function radioForHelp(state) {
  if (!['capsized', 'sinking', 'swim'].includes(state.phase)) return false;
  if (state.radioCalled) return false;
  state.radioCalled = true;
  if (state.phase === 'swim') {
    state.rescueAt = state.swimT + LOOP_TUNING.rescueHoistSeconds;
  }
  pushLog(state, 'Coast guard', 'Mayday received, Kestrel Dawn. Helicopter launching — hold on, hold on.');
  return true;
}

function startRescueFlight(state) {
  state.phase = 'heli';
  state.stats.rescues += 1;
  state.heli = {
    heading: townBearing(state), throttle: 0.35, altitude: 0.35,
    distance: LOOP_TUNING.heliDistance, townBearing: townBearing(state),
  };
  state.heading = state.heli.heading;
  pushLog(state, 'Coast guard', 'Got you. Hoist is coming down — hold on. … You are aboard. Town is on the compass; she is yours to fly home.');
}

// Land the helicopter. Generous gate + feedback (round 2 fix).
export function canLand(state) {
  return state.phase === 'heli'
    && state.heli.distance <= LOOP_TUNING.landMaxDistance
    && state.heli.altitude <= LOOP_TUNING.landMaxAltitude
    && state.heli.throttle <= LOOP_TUNING.landMaxThrottle;
}

/** Why LAND is not open yet — shown on/near the orb, never silent. */
export function landHint(state) {
  if (state.phase !== 'heli') return '';
  if (canLand(state)) return 'LAND NOW';
  if (state.heli.distance > LOOP_TUNING.landMaxDistance) {
    return `Town ${Math.ceil(state.heli.distance)} nm — follow the compass`;
  }
  if (state.heli.altitude > LOOP_TUNING.landMaxAltitude) return 'Over the pad — hold DOWN to settle';
  return 'Over the pad — ease power with SLOW';
}

export function landHeli(state) {
  if (state.phase !== 'heli') return false;
  if (!canLand(state)) return false;
  state.phase = 'town';
  state.townReadyLogged = false;
  state.townTimer = LOOP_TUNING.townWaitSeconds;
  state.stormIntensity = Math.max(state.stormIntensity, 0.55);
  state.pos = { x: TOWN_POS.x, z: TOWN_POS.z };
  state.townWalk = { x: -10.5, z: 20 };
  // Merlin: the storm does not end until you are inside the bar.
  pushLog(state, 'Coast guard', 'Down safe on the harbour pad. Storm is still raging — get inside the bar, then it can pass.');
  return true;
}

// Enter the bar: only then does the storm end (Merlin, Dec 14).
// Fish are delivered to the town at the bar door.
export const BAR_DOOR = { x: -14.5, z: 7 };
export function enterBar(state) {
  if (state.phase !== 'town') return false;
  state.phase = 'bar';
  state.townTimer = LOOP_TUNING.townWaitSeconds;
  state.townReadyLogged = false;
  deliverFish(state, 'at the bar');
  pushLog(state, 'Harbour office', 'Inside, out of the wind. Now the storm can finish passing over the town.');
  return true;
}

// Respawn logic (Merlin): spawn in the harbour, take the boat, sail
// into the storm. Drowned → harbour. Town wait done → harbour dock
// (already ashore) then SAIL. Harbour SAIL → pre-storm.
export function sailAgain(state) {
  if (state.phase === 'drowned') {
    const delivered = state.fishDelivered;
    const fresh = createLoop({ seed: Math.floor(nextRandom(state) * 1000000000) + 1 });
    Object.assign(state, fresh);
    state.fishDelivered = delivered;
    state.phase = 'harbour';
    state.pos = { x: TOWN_POS.x + 60, z: 0 };
    state.stormIntensity = 0.12;
    pushLog(state, 'Harbour office', 'Back in the harbour. Another boat, same sea. Take her out when you are ready.');
    return true;
  }
  if (state.phase === 'harbour') {
    state.stormNumber = Math.max(1, state.stormNumber);
    state.pos = { x: 0, z: 0 };
    beginPreStorm(state, state.stormsSurvived === 0);
    pushLog(state, 'June Calloway', 'Lines off. Out past the lighthouses, into it.');
    return true;
  }
  if (state.phase !== 'bar' || state.townTimer > 0) return false;
  state.stormNumber += 1;
  state.pos = { x: 0, z: 0 };
  beginPreStorm(state, false);
  pushLog(state, 'June Calloway', 'Lines off. Back out to meet the next one.');
  return true;
}

export function repairLoop(state, system) {
  if (!Object.hasOwn(state.systems, system)) return false;
  if (state.repair || state.systems[system] >= 1) return false;
  if (!['pre-storm', 'storm', 'lull'].includes(state.phase)) return false;
  state.repair = { system, timer: 22 };
  state.crewStamina = clamp01(state.crewStamina - 0.1);
  pushLog(state, 'Deck', `Crew sent to repair the ${system}. A station runs short meanwhile.`);
  return true;
}

function failSystem(state, system) {
  state.systems[system] = 0;
  const lines = {
    radio: 'Wind tears the antenna away. Cut off.',
    stabiliser: 'A stabiliser bird breaks loose and batters the hull. She rolls harder now.',
    windows: 'Wheelhouse windows blow in. Green water in the wheelhouse.',
    pumps: 'Pumps are falling behind. Water rising below.',
    engine: 'Engine falters under the strain.',
  };
  pushLog(state, 'Deck', lines[system]);
}

const FAILURE_THRESHOLDS = { radio: 0.55, stabiliser: 0.68, windows: 0.78, pumps: 0.88 };

// She falls on her roof (Merlin): capsized, afloat upside down.
// EJECT into the water, or radio within 15 s — or she takes you down.
function startCapsized(state, cause) {
  state.phase = 'capsized';
  state.radioTimer = LOOP_TUNING.radioWindowSeconds;
  state.radioCalled = false;
  state.rollAngle = 172;
  state.outcome = cause;
  pushLog(state, BOAT_NAME, cause === 'curl'
    ? 'She cannot make the top before it curls — the crest throws her onto her roof. EJECT, or radio the helicopter. Fifteen seconds.'
    : 'She rolls past the point of return and lands on her roof. EJECT, or radio the helicopter. Fifteen seconds.');
}

function startSinking(state, cause) {
  state.phase = 'sinking';
  state.phaseTimer = LOOP_TUNING.radioWindowSeconds;
  state.radioTimer = LOOP_TUNING.radioWindowSeconds;
  state.radioCalled = false;
  state.depth = 0;
  state.outcome = cause;
  loseFish(state);
  pushLog(state, BOAT_NAME, cause === 'mosasaurus'
    ? 'Something vast takes the hull in its jaws. She is going down — radio the helicopter, fifteen seconds.'
    : 'The pumps lose. She founders stern-first into black water. Radio the helicopter — fifteen seconds.');
}

function stepBoat(state, dt, input) {
  const turnRate = 10 - 3 * state.stormIntensity; // handling tuned for 2x boat speed
  const diff = ((normalizeHeading(input.heading) - state.heading + 540) % 360) - 180;
  const maxTurn = turnRate * dt;
  state.heading = normalizeHeading(state.heading + Math.max(-maxTurn, Math.min(maxTurn, diff)));
  state.throttle = Math.min(1, Math.max(0, input.throttle));

  // BOOST (Earth 1 sports-car logic): while held and charged, speed
  // eases toward maxSpeed * boostMult (2.5x, Merlin); drains in
  // ~4 s, recharges in ~12 s (derived).
  const wantBoost = !!input.boost && state.boostCharge > 0.02;
  state.boosting = wantBoost;
  if (wantBoost) {
    state.boostCharge = clamp01(state.boostCharge - dt / LOOP_TUNING.boostDrainSeconds);
  } else {
    state.boostCharge = clamp01(state.boostCharge + dt / LOOP_TUNING.boostRechargeSeconds);
  }
  const targetSpeed = LOOP_TUNING.boatMaxSpeed * state.throttle
    * (state.boosting ? LOOP_TUNING.boostMult : 1);
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 1.2); // 2x speed: quicker settle, no wallow
  const rad = (state.heading * Math.PI) / 180;
  state.pos.x += Math.sin(rad) * state.speed * dt;
  state.pos.z += -Math.cos(rad) * state.speed * dt;

  // Heavy fish regions (Merlin): crossing one fills the hold.
  const region = FISH_REGIONS.find(
    (r) => Math.hypot(state.pos.x - r.x, state.pos.z - r.z) <= r.radius
  );
  if (region) {
    const before = state.fish;
    state.fish = Math.min(
      LOOP_TUNING.fishPerRegion * FISH_REGIONS.length,
      state.fish + LOOP_TUNING.fishCollectRate * dt
    );
    if (state.inFishRegion !== region.id) {
      state.inFishRegion = region.id;
      pushLog(state, 'Deck', 'Heavy fish region — the sounder is black with them. Crossing it fills the hold for the town.');
    }
    if (Math.floor(state.fish) > Math.floor(before) && Math.floor(state.fish) % 20 === 0) {
      pushLog(state, 'Deck', `${Math.floor(state.fish)} fish in the hold. Make it back to town and they are delivered.`);
    }
  } else {
    state.inFishRegion = null;
  }
  // Sailing into town delivers the catch.
  if (townDistance(state) < 90 && state.fish > 0) deliverFish(state, 'at the dock');

  if (state.repair) {
    state.repair.timer -= dt * (0.7 + 0.3 * state.crewStamina);
    if (state.repair.timer <= 0) {
      state.systems[state.repair.system] = 0.75;
      state.repairGraceUntil[state.repair.system] = state.elapsed + 90;
      pushLog(state, 'Deck', `${state.repair.system[0].toUpperCase() + state.repair.system.slice(1)} repaired — jury-rigged, holding.`);
      state.repair = null;
    }
  }
  for (const system of ['radio', 'stabiliser', 'windows', 'pumps']) {
    if (state.systems[system] > 0 && state.stormIntensity >= FAILURE_THRESHOLDS[system]
        && state.elapsed >= (state.repairGraceUntil[system] || 0)) {
      failSystem(state, system);
    }
  }
  if (state.stormIntensity > 0.92 && state.throttle > 0.8 && state.systems.engine > 0) {
    state.systems.engine = clamp01(state.systems.engine - dt * 0.01);
    if (state.systems.engine <= 0) failSystem(state, 'engine');
  }

  const rel = angleBetween(state.heading, state.waveDir);
  if (state.stormIntensity > 0.35) {
    const excitation = Math.sin((rel * Math.PI) / 180);
    state.rollResonance = clamp01(state.rollResonance + dt * 0.02 * state.stormIntensity * excitation);
  } else {
    state.rollResonance = clamp01(state.rollResonance - dt * 0.01);
  }
  if (rel < 45) state.rollResonance = clamp01(state.rollResonance - dt * 0.004);

  const risk = capsizeRisk(state);
  const targetRoll = Math.min(120, risk * 55);
  state.rollAngle += (targetRoll - state.rollAngle) * Math.min(1, dt * 0.5);
  if (risk > 0.75) state.danger += (risk - 0.75) * dt;
  else state.danger = Math.max(0, state.danger - dt * 0.5);
  if (risk > 0.6) state.hull = clamp01(state.hull - (risk - 0.6) * dt * 0.008);
  if (rel < 20 && state.throttle > 0.85 && state.stormIntensity > 0.6) {
    state.hull = clamp01(state.hull - dt * 0.004 * state.stormIntensity);
  }
  if (state.systems.pumps <= 0) {
    state.flooding = clamp01(state.flooding + dt * (0.0008 + state.stormIntensity * 0.0025));
  } else {
    const ingress = state.systems.windows <= 0 && state.stormIntensity > 0.6
      ? 0.0006 * state.stormIntensity : 0;
    state.flooding = clamp01(state.flooding - dt * (0.002 - ingress));
  }
  state.crewStamina = clamp01(state.crewStamina - dt * 0.0012 * state.stormIntensity);

  // Curling crest past the ship's threshold (Merlin): if she cannot
  // make the top before it curls over — power/boost and bow-quarter
  // heading climb it — she falls on her roof and sinks.
  const feet = loopWaveHeightFt(state);
  if (state.phase === 'storm' && feet > LOOP_TUNING.shipThresholdFt) {
    state.curlTimer -= dt;
    if (state.curlTimer <= 0) {
      state.curlTimer = LOOP_TUNING.curlCheckSeconds;
      const climbPower = state.throttle * (state.boosting ? LOOP_TUNING.boostMult : 1);
      const makesTop = climbPower >= LOOP_TUNING.curlClimbThrottle && rel < 55;
      if (!makesTop) {
        startCapsized(state, 'curl');
        return;
      }
      pushLog(state, 'June Calloway', `She makes the top of a ${Math.round(feet)}-foot crest before it curls. Again. Again.`);
    }
  }

  // Mosasaurus strike on the ship.
  if (state.mosasaurus && state.mosasaurus.target === 'ship' && !state.mosasaurus.struck) {
    state.mosasaurus.at -= dt;
    if (state.mosasaurus.at <= 0) {
      state.mosasaurus.struck = true;
      startSinking(state, 'mosasaurus');
      return;
    }
  }

  if (state.rollAngle > 85 || state.danger > 10) startCapsized(state, 'capsize');
  else if (state.flooding >= 1 || state.hull <= 0) startSinking(state, 'founder');
}

function step(state, dt, input) {
  state.elapsed += dt;
  switch (state.phase) {
    case 'harbour': {
      state.stormIntensity = Math.max(0.1, state.stormIntensity - dt * 0.01);
      break;
    }
    case 'pre-storm': {
      state.phaseTimer -= dt;
      const frac = 1 - Math.max(0, state.phaseTimer) / LOOP_TUNING.preStormSeconds;
      state.stormIntensity = 0.22 + (stormPeak(state.stormNumber) * 0.72 - 0.22) * frac;
      stepBoat(state, dt, input);
      if (state.phase === 'pre-storm' && state.phaseTimer <= 0) {
        state.phase = 'storm';
        state.stormT = 0;
        pushLog(state, 'June Calloway', 'It is on us. Bow-quarter, moderate power, never beam-on. Navigate her through.');
      }
      break;
    }
    case 'storm': {
      state.stormT += dt;
      const len = stormLength(state.stormNumber);
      const frac = Math.min(1, state.stormT / len);
      const shape = Math.sin(Math.PI * Math.min(1, 0.12 + frac * 0.88));
      state.stormIntensity = Math.max(0.3, stormPeak(state.stormNumber) * (0.55 + 0.45 * shape));
      stepBoat(state, dt, input);
      if (state.phase === 'storm' && frac >= 1) {
        state.stormsSurvived += 1;
        state.phase = 'lull';
        state.phaseTimer = LOOP_TUNING.lullSeconds;
        pushLog(state, 'June Calloway', `Storm ${state.stormNumber} is past. She is still upright. Breathe — the chart says another is behind it.`);
      }
      break;
    }
    case 'lull': {
      state.phaseTimer -= dt;
      state.stormIntensity = Math.max(0.16, state.stormIntensity - dt * 0.03);
      state.crewStamina = clamp01(state.crewStamina + dt * 0.01);
      stepBoat(state, dt, input);
      if (state.phase === 'lull' && state.phaseTimer <= 0) {
        state.stormNumber += 1;
        beginPreStorm(state, false);
      }
      break;
    }
    case 'capsized': {
      // On her roof, afloat. 15 s to radio or eject (Merlin).
      state.radioTimer -= dt;
      state.rollAngle = Math.min(178, state.rollAngle + dt * 1.5);
      state.stormIntensity = Math.max(0.3, state.stormIntensity - dt * 0.01);
      if (state.radioCalled && state.radioTimer <= LOOP_TUNING.radioWindowSeconds - LOOP_TUNING.rescueHoistSeconds) {
        startRescueFlight(state);
      } else if (state.radioTimer <= 0) {
        loseFish(state);
        state.phase = 'sinking';
        state.phaseTimer = 6;
        state.radioTimer = 0;
        state.depth = 0;
        pushLog(state, BOAT_NAME, 'No call went out. The upturned hull slides under, and you with her.');
      }
      break;
    }
    case 'sinking': {
      state.phaseTimer -= dt;
      state.radioTimer = Math.max(0, state.radioTimer - dt);
      state.depth += dt * (1.1 + state.depth * 0.06);
      state.rollAngle = Math.min(140, state.rollAngle + dt * 4);
      state.stormIntensity = Math.max(0.1, state.stormIntensity - dt * 0.02);
      if (state.radioCalled
          && state.phaseTimer <= LOOP_TUNING.radioWindowSeconds - LOOP_TUNING.rescueHoistSeconds) {
        startRescueFlight(state);
      } else if (state.phaseTimer <= 0) {
        state.phase = 'drowned';
        if (!state.outcome || state.outcome === 'founder') state.outcome = 'drowned-sink';
        pushLog(state, 'Harbour office', 'Kestrel Dawn, Kestrel Dawn, do you copy? … All stations, keep a listening watch.');
      }
      break;
    }
    case 'swim': {
      state.swimT += dt;
      state.stormIntensity = Math.max(0.35, state.stormIntensity - dt * 0.004);
      // Mosasaurus takes the swimmer.
      if (state.mosasaurus && state.mosasaurus.target === 'swimmer' && !state.mosasaurus.struck) {
        state.mosasaurus.at -= dt;
        if (state.mosasaurus.at <= 0) {
          state.mosasaurus.struck = true;
          state.phase = 'drowned';
          state.outcome = 'mosasaurus-swim';
          loseFish(state);
          pushLog(state, 'Harbour office', 'The water closed over something vast. No trace was ever found.');
          break;
        }
      }
      if (state.rescueAt !== null && state.swimT >= state.rescueAt
          && state.swimT < LOOP_TUNING.swimDrownSeconds + 0.5) {
        startRescueFlight(state);
      } else if (state.swimT >= LOOP_TUNING.swimDrownSeconds) {
        state.phase = 'drowned';
        state.outcome = 'drowned-swim';
        loseFish(state);
        pushLog(state, 'Harbour office', 'Five seconds is all this sea gives. Search suspended at last light.');
      }
      break;
    }
    case 'heli': {
      const heli = state.heli;
      heli.townBearing = townBearing(state);
      const diff = ((normalizeHeading(input.heading) - heli.heading + 540) % 360) - 180;
      const maxTurn = 30 * dt;
      heli.heading = normalizeHeading(heli.heading + Math.max(-maxTurn, Math.min(maxTurn, diff)));
      heli.throttle = Math.min(1, Math.max(0, input.throttle));
      if (Number.isFinite(input.climb) && input.climb !== 0) {
        heli.altitude = clamp01(
          heli.altitude + Math.max(-1, Math.min(1, input.climb)) * LOOP_TUNING.heliClimbRate * dt
        );
      } else {
        heli.altitude = clamp01(heli.altitude + (heli.throttle - 0.42) * dt * 0.16);
      }
      const speed = heli.throttle * LOOP_TUNING.heliMaxSpeed * Math.max(0.15, heli.altitude + 0.25);
      // Landing assist (round 2): inside assist range she settles
      // toward a landable altitude/power on her own, so centred on
      // the pad the gate always opens — proven in simulation.
      if (heli.distance <= LOOP_TUNING.landAssistDistance) {
        heli.altitude += (0.3 - heli.altitude) * Math.min(1, dt * 0.55);
        if (!input.climb) {
          heli.throttle += (0.35 - heli.throttle) * Math.min(1, dt * 1.6);
        }
      }
      const rad = (heli.heading * Math.PI) / 180;
      const groundSpeed = speed * 20; // compressed nm → world units
      state.pos.x += Math.sin(rad) * groundSpeed * dt;
      state.pos.z += -Math.cos(rad) * groundSpeed * dt;
      // Distance IS the world distance to town (20 units = 1 nm):
      // compass, pad and gate can never disagree (round 2 fix).
      heli.distance = townDistance(state) / 20;
      state.stormIntensity = Math.max(0.25, state.stormIntensity - dt * 0.006);
      state.heading = heli.heading;
      state.throttle = heli.throttle;
      break;
    }
    case 'town': {
      // Storm keeps raging until you are inside the bar (Merlin).
      // Walk the dock with the joystick: input.walk {x,z} harbour
      // frame, directions true on screen (page maps them).
      state.stormIntensity = Math.min(0.85, state.stormIntensity + dt * 0.02);
      if (input.walk) {
        const speed = 4.2;
        state.townWalk.x = Math.max(-16, Math.min(-4, state.townWalk.x + (input.walk.x || 0) * speed * dt));
        state.townWalk.z = Math.max(-24, Math.min(30, state.townWalk.z + (input.walk.z || 0) * speed * dt));
      }
      if (Math.hypot(state.townWalk.x - BAR_DOOR.x, state.townWalk.z - BAR_DOOR.z) <= 3.6) {
        enterBar(state);
      }
      break;
    }
    case 'bar': {
      state.townTimer = Math.max(0, state.townTimer - dt);
      state.stormIntensity = Math.max(0.08, state.stormIntensity - dt * 0.02);
      if (state.townTimer <= 0 && !state.townReadyLogged) {
        state.townReadyLogged = true;
        pushLog(state, 'Harbour office', 'Storm has passed over the town. Whenever you are ready, Kestrel Dawn — sail again.');
      }
      break;
    }
    default:
      break;
  }
  state.stats.maxIntensity = Math.max(state.stats.maxIntensity, state.stormIntensity);
}

export function tickLoop(state, dtSeconds, input = {}) {
  if (!(dtSeconds >= 0)) throw new Error('dtSeconds must be >= 0');
  if (state.phase === 'drowned') return state;
  const merged = {
    heading: input.heading !== undefined ? input.heading : state.lastInput.heading,
    throttle: input.throttle !== undefined ? input.throttle : state.lastInput.throttle,
    climb: input.climb !== undefined ? input.climb : 0,
    boost: !!input.boost,
    walk: input.walk || null,
  };
  if (angleBetween(merged.heading, state.lastInput.heading) > 8
      || Math.abs(merged.throttle - state.lastInput.throttle) > 0.12) {
    state.rollResonance *= 0.35;
  }
  state.lastInput = merged;
  let remaining = dtSeconds;
  while (remaining > 0) {
    const dt = Math.min(0.5, remaining);
    step(state, dt, merged);
    remaining -= dt;
    if (state.phase === 'drowned') break;
  }
  return state;
}

export function loopWaveHeightFt(state) {
  if (state.phase === 'sinking' || state.phase === 'drowned') return 0;
  const base = 2 + 38 * Math.pow(state.stormIntensity, 1.6);
  const stormOverStorm = 1 + LOOP_TUNING.waveGrowthPerStorm * Math.max(0, (state.stormNumber || 1) - 1);
  let withinStorm = 1;
  if (state.phase === 'storm') {
    const frac = Math.min(1, (state.stormT || 0) / stormLength(state.stormNumber || 1));
    withinStorm = 1 + LOOP_TUNING.waveWithinStorm * frac;
  }
  // Merlin: progressively reach up to 70 feet — hard cap there.
  return Math.min(LOOP_TUNING.waveMaxFt, base * stormOverStorm * withinStorm);
}
