// lib/perfect-storm/loop.js — Merlin's Perfect Storm loop (Dec 14, 2026).
//
// His words: "it should load in just before the storm... steer the ship
// from a 3rd or first person view... the objective is to successfully
// navigate the waves without sinking. If they succeed... the storm
// passes and another rolls in. If they sink, the camera follows them
// into the depths until they drown. If they jump out of the ship, the
// camera stays with them until they drown or until the coast guard
// rescues them. If that happens, they pilot the helicopter back to
// town, (land and wait until the storm passes) - then sail again,
// repeat..."
//
// Pure logic, deterministic seeded RNG, node-testable. Reuses the
// boat-handling physics from game.js (capsizeRisk: bow-quarter safest,
// beam-on capsize, following-sea broach, resonance). The old fishing
// trip (game.js createRun) stays in the repo untouched and reversible;
// this loop is the game now.
//
// Phases:
//   pre-storm  just before the storm — brief ramp as it rolls in
//   storm      navigate the waves without sinking
//   lull       storm passed; breathe — then another rolls in, worse
//   sinking    she is going down; camera follows into the depths
//   swim       jumped out; drown clock vs coast guard rescue
//   heli       rescued; pilot the helicopter back to town
//   town       landed; wait out the storm, then sail again
//   drowned    memorial; sail again
//
// Score = storms survived. No walls anywhere.

import { BOAT_NAME, CREW, capsizeRisk, normalizeHeading, angleBetween } from './game.js';

export { BOAT_NAME, CREW };

export const LOOP_PHASES = [
  'pre-storm', 'storm', 'lull', 'sinking', 'swim', 'heli', 'town', 'drowned',
];

// Derived numbers (flagged for Merlin's correction, Dec 14):
export const LOOP_TUNING = {
  preStormSeconds: 14, // calm-to-storm ramp on load-in / between storms
  stormBaseSeconds: 95, // first storm length
  stormGrowthSeconds: 25, // each later storm runs longer…
  stormMaxSeconds: 240, // …up to this
  peakBase: 0.74, // first storm peak intensity
  peakGrowth: 0.045, // each later storm peaks higher…
  peakMax: 0.97, // …up to this
  lullSeconds: 22, // storm passed; another is coming
  sinkSeconds: 16, // camera follows her down this long before drowning
  swimDrownSeconds: 55, // how long a swimmer lasts in storm seas
  rescueEarliest: 16, // coast guard can arrive from here…
  rescueLatest: 62, // …to here (sometimes too late — that is the gamble)
  heliDistance: 60, // compressed nm from rescue point to town
  heliMaxSpeed: 2.4, // compressed nm per real second at full power
  townWaitSeconds: 30, // wait out the storm ashore, then sail again
  // Waves progressively bigger (Merlin, Dec 14): within a storm the
  // sea builds toward the peak, and storm over storm the whole sea
  // stands taller. waveGrowthPerStorm multiplies wave height per
  // storm after the first; waveWithinStorm is the extra build from
  // storm start to storm end.
  waveGrowthPerStorm: 0.22,
  waveWithinStorm: 0.35,
  heliClimbRate: 0.22, // altitude per second at full UP/DOWN hold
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

function beginPreStorm(state, first) {
  state.phase = 'pre-storm';
  state.phaseTimer = LOOP_TUNING.preStormSeconds;
  state.stormIntensity = 0.22;
  state.waveDir = 270; // seas out of the west
  state.hull = 1;
  state.flooding = 0;
  state.danger = 0;
  state.rollAngle = 0;
  state.rollResonance = 0;
  state.depth = 0;
  state.systems = { radio: 1, stabiliser: 1, windows: 1, pumps: 1, engine: 1 };
  state.repair = null;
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
    heading: 235, // bow-quarter to a west sea from the first second
    throttle: 0.55,
    waveDir: 270,
    stormIntensity: 0.22,
    stormT: 0,
    hull: 1,
    flooding: 0,
    danger: 0,
    rollAngle: 0,
    rollResonance: 0,
    crewStamina: 1,
    systems: { radio: 1, stabiliser: 1, windows: 1, pumps: 1, engine: 1 },
    repair: null,
    repairGraceUntil: {},
    depth: 0, // metres under, while sinking
    swimT: 0,
    rescueAt: null,
    heli: { heading: 270, throttle: 0, altitude: 0.35, distance: LOOP_TUNING.heliDistance, townBearing: 270 },
    townTimer: 0,
    outcome: null, // 'drowned-sink' | 'drowned-swim'
    log: [],
    lastInput: { heading: 235, throttle: 0.55 },
    stats: { maxIntensity: 0, rescues: 0, jumps: 0 },
  };
  pushLog(state, 'Harbour office', 'All stations: nor’easter absorbing the hurricane. Blocking high holding it on the coast.');
  beginPreStorm(state, true);
  return state;
}

// Jump out of the ship. Only while she is still afloat under you.
export function jumpOut(state) {
  if (!['pre-storm', 'storm', 'lull'].includes(state.phase)) return false;
  state.phase = 'swim';
  state.swimT = 0;
  state.stats.jumps += 1;
  const span = LOOP_TUNING.rescueLatest - LOOP_TUNING.rescueEarliest;
  state.rescueAt = LOOP_TUNING.rescueEarliest + nextRandom(state) * span;
  pushLog(state, BOAT_NAME, 'Over the side, into black water. The boat goes on without you. Stay afloat — pray the coast guard heard.');
  return true;
}

// Land the helicopter. Only near town, low and slow.
export function landHeli(state) {
  if (state.phase !== 'heli') return false;
  if (!canLand(state)) return false;
  state.phase = 'town';
  state.townReadyLogged = false;
  state.townTimer = LOOP_TUNING.townWaitSeconds;
  state.stormIntensity = Math.max(state.stormIntensity, 0.55);
  pushLog(state, 'Coast guard', 'Down safe on the harbour pad. Storm is still chewing the coast — wait it out ashore, then sail again.');
  return true;
}

export function canLand(state) {
  return state.phase === 'heli'
    && state.heli.distance <= 3
    && state.heli.altitude <= 0.45
    && state.heli.throttle <= 0.45;
}

// Sail again from town once the storm has passed over.
export function sailAgain(state) {
  if (state.phase === 'drowned') {
    const fresh = createLoop({ seed: Math.floor(nextRandom(state) * 1000000000) + 1 });
    Object.assign(state, fresh);
    return true;
  }
  if (state.phase !== 'town' || state.townTimer > 0) return false;
  state.stormNumber += 1;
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

function startSinking(state, cause) {
  state.phase = 'sinking';
  state.phaseTimer = LOOP_TUNING.sinkSeconds;
  state.depth = 0;
  state.outcome = cause;
  pushLog(state, BOAT_NAME, cause === 'capsize'
    ? 'She rolls past the point of return. The sea takes her, and you with her.'
    : 'The pumps lose. She founders stern-first into black water.');
}

function stepBoat(state, dt, input) {
  // Steering toward input heading, slower in heavy seas.
  const turnRate = 7 - 2.5 * state.stormIntensity;
  const diff = ((normalizeHeading(input.heading) - state.heading + 540) % 360) - 180;
  const maxTurn = turnRate * dt;
  state.heading = normalizeHeading(state.heading + Math.max(-maxTurn, Math.min(maxTurn, diff)));
  state.throttle = Math.min(1, Math.max(0, input.throttle));

  // Repair progress.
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

  // Resonance + risk: the existing boat-handling model, unchanged.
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

  if (state.rollAngle > 85 || state.danger > 10) startSinking(state, 'capsize');
  else if (state.flooding >= 1 || state.hull <= 0) startSinking(state, 'founder');
}

function step(state, dt, input) {
  state.elapsed += dt;
  switch (state.phase) {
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
      // Rise to peak mid-storm, ease toward the end — surviving the
      // middle is the job.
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
    case 'sinking': {
      state.phaseTimer -= dt;
      state.depth += dt * (1.1 + state.depth * 0.06); // gathering as she goes
      state.rollAngle = Math.min(140, state.rollAngle + dt * 4);
      state.stormIntensity = Math.max(0.1, state.stormIntensity - dt * 0.02);
      if (state.phaseTimer <= 0) {
        state.phase = 'drowned';
        state.outcome = 'drowned-sink';
        pushLog(state, 'Harbour office', 'Kestrel Dawn, Kestrel Dawn, do you copy? … All stations, keep a listening watch.');
      }
      break;
    }
    case 'swim': {
      state.swimT += dt;
      state.stormIntensity = Math.max(0.35, state.stormIntensity - dt * 0.004);
      if (state.rescueAt !== null && state.swimT >= state.rescueAt
          && state.swimT < LOOP_TUNING.swimDrownSeconds) {
        state.phase = 'heli';
        state.stats.rescues += 1;
        state.heli = {
          heading: 270, throttle: 0.35, altitude: 0.35,
          distance: LOOP_TUNING.heliDistance, townBearing: 270,
        };
        pushLog(state, 'Coast guard', 'Got you. Hoist is coming down — hold on. … You are aboard. Town is west; she is yours to fly home.');
      } else if (state.swimT >= LOOP_TUNING.swimDrownSeconds) {
        state.phase = 'drowned';
        state.outcome = 'drowned-swim';
        pushLog(state, 'Harbour office', 'Search suspended at last light. The sea kept its counsel.');
      }
      break;
    }
    case 'heli': {
      const heli = state.heli;
      const diff = ((normalizeHeading(input.heading) - heli.heading + 540) % 360) - 180;
      const maxTurn = 30 * dt;
      heli.heading = normalizeHeading(heli.heading + Math.max(-maxTurn, Math.min(maxTurn, diff)));
      heli.throttle = Math.min(1, Math.max(0, input.throttle));
      // UP/DOWN orbs climb and settle her directly (Merlin, Dec 14);
      // without them, power climbs and drives as before.
      if (Number.isFinite(input.climb) && input.climb !== 0) {
        heli.altitude = clamp01(
          heli.altitude + Math.max(-1, Math.min(1, input.climb)) * LOOP_TUNING.heliClimbRate * dt
        );
      } else {
        heli.altitude = clamp01(heli.altitude + (heli.throttle - 0.42) * dt * 0.16);
      }
      const toward = Math.cos(((heli.heading - heli.townBearing) * Math.PI) / 180);
      const speed = heli.throttle * LOOP_TUNING.heliMaxSpeed * Math.max(0.15, heli.altitude + 0.25);
      heli.distance = Math.max(0, heli.distance - speed * toward * dt);
      state.stormIntensity = Math.max(0.25, state.stormIntensity - dt * 0.006);
      state.heading = heli.heading;
      state.throttle = heli.throttle;
      break;
    }
    case 'town': {
      state.townTimer = Math.max(0, state.townTimer - dt);
      state.stormIntensity = Math.max(0.08, state.stormIntensity - dt * 0.02);
      if (state.townTimer <= 0 && !state.townReadyLogged) {
        state.townReadyLogged = true;
        pushLog(state, 'Harbour office', 'Storm has passed over the town. Whenever you are ready, Kestrel Dawn — sail again.');
      }
      break;
    }
    default:
      break; // drowned: still water, memorial, sail again
  }
  state.stats.maxIntensity = Math.max(state.stats.maxIntensity, state.stormIntensity);
}

// Advance the loop. input {heading, throttle} — omitted fields hold.
export function tickLoop(state, dtSeconds, input = {}) {
  if (!(dtSeconds >= 0)) throw new Error('dtSeconds must be >= 0');
  if (state.phase === 'drowned') return state;
  const merged = {
    heading: input.heading !== undefined ? input.heading : state.lastInput.heading,
    throttle: input.throttle !== undefined ? input.throttle : state.lastInput.throttle,
    climb: input.climb !== undefined ? input.climb : 0,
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
  // Progressively bigger (Merlin, Dec 14): each storm after the
  // first stands taller, and within a storm the sea builds from
  // its start toward its end.
  const stormOverStorm = 1 + LOOP_TUNING.waveGrowthPerStorm * Math.max(0, (state.stormNumber || 1) - 1);
  let withinStorm = 1;
  if (state.phase === 'storm') {
    const frac = Math.min(1, (state.stormT || 0) / stormLength(state.stormNumber || 1));
    withinStorm = 1 + LOOP_TUNING.waveWithinStorm * frac;
  }
  return base * stormOverStorm * withinStorm;
}
