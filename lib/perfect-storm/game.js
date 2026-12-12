// The Perfect Storm — pure game logic for the Olympus realm.
//
// Fictionalised throughout (Merlin's ruling): the boat is the Kestrel Dawn
// and the crew are invented people. No real names, no real-currency economy —
// the share payout at the end is an in-game score in fictional dollars.
//
// This module is pure JS with no imports and a deterministic seeded RNG, so
// it runs identically in the browser UI and under node:test. All state lives
// in one plain JSON-serialisable object returned by createRun(). tick()
// MUTATES that state in place and returns it (the UI keeps one state object
// per run and re-renders from it; tests clone with structuredClone when they
// need branches).
//
// Film-beat mapping (design doc §4.1–4.5):
//   harbour (calm) -> steam out -> set/soak/haul fishing days -> the trap
//   (full hold + ice machine failure) -> the decision (run / wait / one more
//   set) -> storm run with systems failing in order (radio, stabiliser,
//   windows, pumps) -> the turn -> sunlight lull -> quiet, then the rogue
//   wave (at most once, sometimes never) -> harbour payout, alive-but-broke,
//   or the memorial. Rescue threads (helicopter, yacht) are radio-only
//   cross-cuts: heard, never seen, labelled as separate threads.
//
// No walls anywhere: the ocean is endless. Sailing any heading forever is
// allowed; distanceHome just grows and fuel/ice run out. tick() never
// clamps position.
//
// Units: position/distance in compressed nautical miles (grounds are pulled
// closer than reality so a trip fits 20–40 minutes), heading/waveDir in
// compass degrees (0 = north, 90 = east, 270 = west; harbour is at the
// origin and the grounds lie east, so home is roughly west). waveDir is the
// direction waves come FROM. dtSeconds in tick() is real seconds of play;
// the in-fiction clock runs faster (see timeScale).

export const BOAT_NAME = 'Kestrel Dawn';

// Six fictional crew. The player makes the captain's decisions; the named
// captain is who the crew look to in radio/log lines.
export const CREW = [
  { name: 'June Calloway', role: 'captain' },
  { name: 'Ellis Hart', role: 'mate' },
  { name: 'Rosa Delgado', role: 'hauler' },
  { name: 'Theo Brennan', role: 'gaffer' },
  { name: 'Sam Okafor', role: 'coiler' },
  { name: 'Wren Mallory', role: 'cook-engineer' },
];

// Grounds: farther = richer catch but more storm exposure and a longer run
// home (the Flemish Cap gamble). distance is compressed nm east of harbour.
export const GROUNDS = {
  georges: { id: 'georges', name: 'Georges Bank', distance: 60, richness: 0.45, exposure: 0.35, bearing: 90 },
  grand: { id: 'grand', name: 'Grand Banks', distance: 180, richness: 0.8, exposure: 0.65, bearing: 90 },
  flemish: { id: 'flemish', name: 'Flemish Cap', distance: 360, richness: 1.3, exposure: 0.95, bearing: 90 },
};

export const PHASES = [
  'harbour', 'steam', 'set', 'soak', 'haul', 'decision',
  'storm', 'turn', 'lull', 'rogue', 'harbour-end', 'memorial',
];

// Systems fail in this order as storm intensity crosses each threshold
// (film: antenna/radio, stabiliser bird, wheelhouse windows, pumps).
export const SYSTEM_ORDER = ['radio', 'stabiliser', 'windows', 'pumps', 'engine'];
export const FAILURE_THRESHOLDS = { radio: 0.55, stabiliser: 0.68, windows: 0.78, pumps: 0.88 };

// Share payout constants — in-game score dollars only, never real money.
export const PAYOUT = {
  pricePerKg: 12, // fictional dock price for swordfish
  baseCost: 15000, // ice, bait, gear, harbour fees for the trip
  dayCost: 2500, // food, wages-in-kind, wear, per day out
  fuelCostPerLitre: 1.2,
  boatShareFraction: 0.4, // boat takes 40% of net, crew pool splits the rest
};

const MAX_SPEED = 1.5; // compressed nm per real second at full throttle
const HOLD_CAPACITY_KG = 18000;
const FUEL_CAPACITY_L = 6000;
const BASE_CATCH_KG = 4500; // per haul at richness 1.0 before luck/stamina

// --- deterministic RNG (mulberry32; state kept inside the run state) -------
function nextRandom(state) {
  state.rngState = (state.rngState + 0x6d2b79f5) >>> 0;
  let t = state.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// --- small helpers ----------------------------------------------------------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const normalizeHeading = (deg) => ((deg % 360) + 360) % 360;

// Smallest angle between two compass headings, 0..180.
export function angleBetween(a, b) {
  const d = Math.abs(normalizeHeading(a) - normalizeHeading(b)) % 360;
  return d > 180 ? 360 - d : d;
}

// Compass bearing from the boat back to harbour.
export function bearingHome(state) {
  return normalizeHeading((Math.atan2(-state.position.x, -state.position.y) * 180) / Math.PI);
}

function pushLog(state, thread, from, text) {
  const msg = { t: Math.round(state.elapsed), day: state.day, phase: state.phase, thread, from, text };
  state.log.push(msg);
  return msg;
}

// Radio cross-cut: sister boat and harbour go silent once the radio dies
// (film: antenna torn away). Rescue threads are an audience cross-cut on a
// separate emergency receiver — heard, never seen, honestly labelled as
// other people's rescues, not help coming for the Kestrel Dawn.
function pushRadio(state, thread, from, text) {
  if ((thread === 'sister' || thread === 'harbour') && state.systems.radio <= 0) return;
  pushLog(state, thread, from, text);
}

// --- run creation -----------------------------------------------------------
export function createRun({ mode = 'full', seed = 1, ground = null } = {}) {
  if (mode !== 'full' && mode !== 'short') throw new Error(`unknown mode: ${mode}`);
  const state = {
    mode,
    seed,
    rngState: (seed >>> 0) || 1,
    phase: 'harbour',
    activity: 'ready', // ready | setting | soaking | hauling
    phaseTimer: 0,
    ground: null,
    target: null, // {x, y} of chosen grounds
    position: { x: 0, y: 0 },
    distanceHome: 0,
    heading: 90,
    throttle: 0,
    speed: 0,
    waveDir: 270, // storm seas come out of the west, between boat and home
    holdKg: 0,
    holdCapacityKg: HOLD_CAPACITY_KG,
    freshnessValue: 1,
    ice: 1, // 0..1 fraction of a full ice load
    iceMachineOk: true,
    iceMachineFailedAtHaul: null,
    fuel: FUEL_CAPACITY_L, // litres
    fuelUsed: 0,
    crewStamina: 1, // 0..1
    systems: { radio: 1, stabiliser: 1, windows: 1, pumps: 1, engine: 1 }, // health 0..1, 0 = failed
    repair: null, // {system, timer} — one job at a time, ties up a crew member
    repairGraceUntil: {}, // system -> elapsed time until which it cannot re-fail
    hull: 1, // 0..1
    flooding: 0, // 0..1; 1 = foundering
    rollAngle: 0, // degrees, smoothed
    rollResonance: 0, // builds at steady course/speed, breaks on a change
    danger: 0, // sustained-risk accumulator toward capsize
    stormIntensity: 0.08, // 0..1
    stormStage: 'none', // none|approach|wait|turn|lull|rogue-telegraph|rogue-wave|easing|passed
    storm: { active: false, t: 0, choice: null, peak: 0, startDistance: 0, forced: false, waitDuration: 0 },
    turnDone: false,
    turnTimer: 0,
    followingTime: 0,
    lullTimer: 0,
    sunlight: false,
    quiet: false, // the eerie calm before the rogue
    seaFlattened: false,
    rogue: { armed: false, done: false, height: 0, timer: 0, risk: 0 },
    day: 1,
    clockHours: 6, // dawn departure
    elapsed: 0, // real seconds of play
    haulCount: 0,
    leftHarbour: false,
    returning: false,
    extraSet: false, // "one more set" greed flag
    outcome: null, // 'harbour-payout' | 'alive-broke' | 'memorial'
    outcomeCause: null,
    log: [],
    stats: { maxIntensity: 0, maxRisk: 0, rogueCount: 0, systemsFailedOrder: [] },
    radioFlags: {},
    lastInput: { heading: 90, throttle: 0 },
  };
  // Radio queue is the same array as the log (one queue, thread-labelled).
  state.radioMessages = state.log;

  // The rogue is seeded: armed on most runs, absent on some, never twice.
  const rogueChance = mode === 'short' ? 0.5 : 0.65;
  state.rogue.armed = nextRandom(state) < rogueChance;
  state.rogue.height = Math.round(55 + nextRandom(state) * 30); // feet, >2x the storm sea

  if (ground) chooseGround(state, ground);
  pushLog(state, 'harbour', 'Harbour office', `${BOAT_NAME} provisioned: ice, bait, fuel. Weather chart is two days old and nobody trusts it.`);
  pushRadio(state, 'sister', 'Sister boat Marlin Rose', 'Late season, June. That chart has three systems on it. Watch yourself out there.');
  return state;
}

// --- player actions ---------------------------------------------------------

export function chooseGround(state, groundId) {
  const g = GROUNDS[groundId];
  if (!g) throw new Error(`unknown ground: ${groundId}`);
  if (state.mode === 'short' && groundId !== 'georges') {
    throw new Error('short mode fishes Georges Bank only');
  }
  state.ground = groundId;
  const rad = (g.bearing * Math.PI) / 180;
  state.target = { x: Math.sin(rad) * g.distance, y: Math.cos(rad) * g.distance };
  return state;
}

export function startSteam(state) {
  if (state.phase !== 'harbour') return false;
  if (!state.ground) chooseGround(state, 'georges');
  state.phase = 'steam';
  state.returning = false;
  pushLog(state, 'boat', BOAT_NAME, `Lines off. Steering for ${GROUNDS[state.ground].name}.`);
  pushRadio(state, 'harbour', 'Harbour office', 'Fair winds, Kestrel Dawn. See you at the offload.');
  return true;
}

// Fishing day cycle: set (evening) -> soak (night, rest) -> haul (dawn).
export function setLine(state) {
  if (state.phase !== 'set' || state.activity !== 'ready') return false;
  state.phase = 'set';
  state.activity = 'setting';
  state.phaseTimer = state.mode === 'short' ? 10 : 20;
  pushLog(state, 'boat', 'Deck', 'Setting the line: bait, clip, light stick, throw clear.');
  return true;
}

export function haulLine(state) {
  if (state.phase !== 'haul' || state.activity !== 'ready') return false;
  state.activity = 'hauling';
  state.phaseTimer = state.mode === 'short' ? 15 : 30;
  pushLog(state, 'boat', 'Deck', 'Hauling at daybreak. Gaffs ready at the rail.');
  return true;
}

// The moral hinge (film beat 6). choice: 'run' | 'wait' | 'set'.
export function decide(state, choice) {
  if (!['run', 'wait', 'set'].includes(choice)) throw new Error(`unknown decision: ${choice}`);
  const canDecide = state.phase === 'decision' || (state.phase === 'set' && state.activity === 'ready' && state.haulCount > 0);
  if (!canDecide) return false;

  if (choice === 'set') {
    // Greed: one more haul, then a forced run in a worse storm.
    state.extraSet = true;
    state.phase = 'set';
    state.activity = 'ready';
    pushLog(state, 'boat', 'June Calloway', 'One more set. Then we run, whatever it looks like.');
    pushRadio(state, 'sister', 'Sister boat Marlin Rose', 'Kestrel Dawn, that low is retrograding. It is coming back at the coast. Do not linger.');
    return true;
  }
  beginStorm(state, choice, false);
  return true;
}

function beginStorm(state, choice, forced) {
  const g = GROUNDS[state.ground || 'georges'];
  let peak = 0.72 + 0.25 * g.exposure;
  if (forced) peak *= 1.08; // the extra set costs you a worse storm
  if (state.mode === 'short') peak = Math.min(peak, 0.78); // smaller storm, full loop
  peak = Math.min(peak, 0.99);

  state.returning = true;
  state.phase = 'storm';
  state.activity = 'ready';
  state.storm = {
    active: true,
    t: 0,
    choice,
    peak,
    startDistance: Math.max(state.distanceHome, 1),
    forced,
    waitDuration: state.mode === 'short' ? 300 : 600,
  };
  state.stormStage = choice === 'wait' ? 'wait' : 'approach';
  state.waveDir = 270;
  if (choice === 'run') {
    pushLog(state, 'boat', 'June Calloway', forced ? 'Line aboard. Now we run for home through it.' : 'We run for home. Save the catch, cross the storm.');
  } else {
    pushLog(state, 'boat', 'June Calloway', 'We wait it out on the grounds. The ice clock is what it is.');
  }
  pushRadio(state, 'sister', 'Sister boat Marlin Rose', 'Three systems merging between you and home, Kestrel Dawn. Godspeed.');
  pushRadio(state, 'harbour', 'Harbour office', 'All stations: nor’easter absorbing the hurricane, blocking high holding it on the coast.');
}

// Repair ties up one crew member for a while and costs stamina (film: the
// stabiliser bird, boarded windows, pumps). One job at a time.
export function repair(state, system) {
  if (!SYSTEM_ORDER.includes(system)) throw new Error(`unknown system: ${system}`);
  if (state.repair || state.systems[system] >= 1) return false;
  if (state.phase === 'memorial' || state.phase === 'harbour-end') return false;
  state.repair = { system, timer: state.mode === 'short' ? 18 : 30 };
  state.crewStamina = clamp01(state.crewStamina - 0.12);
  pushLog(state, 'boat', 'Deck', `Crew sent to repair the ${system}. A station runs short meanwhile.`);
  return true;
}

// --- derived helpers --------------------------------------------------------

export function freshness(state) {
  return clamp01(state.freshnessValue);
}

// Significant wave height in feet. The rogue telegraph flattens the sea —
// the quiet is the warning (film beat 10, design §4.5).
export function waveHeightAt(state) {
  if (state.stormStage === 'rogue-wave') return state.rogue.height;
  let h = 2 + 38 * Math.pow(state.stormIntensity, 1.6);
  if (state.seaFlattened) h *= 0.45;
  return h;
}

export function stormPhaseAt(state) {
  if (state.phase === 'turn') return 'turn';
  if (state.phase === 'lull') return 'lull';
  if (state.phase === 'rogue') return 'rogue';
  const i = state.stormIntensity;
  if (state.stormStage === 'easing' || state.stormStage === 'passed') return 'easing';
  if (i < 0.2) return 'calm';
  if (i < 0.45) return 'building';
  if (i < 0.75) return 'gale';
  return 'peak';
}

// Heading factor by angle off the bow relative to where waves come from:
// bow-quarter (~35°) safest, dead head-sea pounds, beam-on (~90°) is the
// capsize position, following sea risks a broach.
function headingFactor(rel) {
  const pts = [[0, 0.45], [35, 0.18], [60, 0.55], [90, 1.0], [135, 0.6], [180, 0.5]];
  for (let k = 1; k < pts.length; k++) {
    if (rel <= pts[k][0]) {
      const [x0, y0] = pts[k - 1];
      const [x1, y1] = pts[k];
      return y0 + ((y1 - y0) * (rel - x0)) / (x1 - x0);
    }
  }
  return 0.5;
}

// Instantaneous capsize risk, roughly 0..1.7. Above ~0.75 sustained, the
// danger accumulator starts counting toward a capsize.
export function capsizeRisk(state) {
  const rel = angleBetween(state.heading, state.waveDir);
  const t = state.throttle;
  // Throttle timing: too slow loses steerage, too fast slams / surfs.
  let throttleFactor = 1 + Math.max(0, 0.3 - t) * 1.8 + Math.max(0, t - 0.75) * 2.2;
  // Following sea at high throttle: surf-riding into a broach.
  if (rel > 140 && t > 0.7) throttleFactor *= 1 + (t - 0.7) * 3;
  const waveFactor = 0.15 + 1.1 * state.stormIntensity * state.stormIntensity;
  const stabiliserFactor = state.systems.stabiliser <= 0 ? 1.35 : 1;
  const resonanceFactor = 1 + state.rollResonance * 0.9;
  const staminaFactor = 1 + Math.max(0, 0.3 - state.crewStamina) * 0.5;
  // The turn window: a turn timed in a trough is survivable broadside
  // exposure, not a guaranteed capsize — but sitting beam-on outside the
  // window gets no such mercy.
  const turnFactor = state.phase === 'turn' ? 0.4 : 1;
  return headingFactor(rel) * throttleFactor * waveFactor * stabiliserFactor * resonanceFactor * staminaFactor * turnFactor;
}

// Share payout: catch value by freshness minus trip costs, split boat/crew.
// In-game score dollars only — no real-currency economy anywhere.
export function payout(state) {
  const gross = state.holdKg * PAYOUT.pricePerKg * freshness(state);
  const dayCost = PAYOUT.dayCost * (state.mode === 'short' ? 0.4 : 1); // compressed short trip
  const costs = PAYOUT.baseCost + state.day * dayCost + state.fuelUsed * PAYOUT.fuelCostPerLitre;
  const net = gross - costs;
  const distributable = Math.max(0, net);
  const boatShare = distributable * PAYOUT.boatShareFraction;
  const crewPool = distributable - boatShare;
  const perCrew = crewPool / CREW.length;
  return {
    label: 'in-game score dollars',
    gross,
    costs,
    net,
    boatShare,
    crewPool,
    perCrew,
    crewShares: CREW.map((c) => ({ name: c.name, role: c.role, share: perCrew })),
  };
}

// --- internals --------------------------------------------------------------

function endRun(state, outcome, cause) {
  state.outcome = outcome;
  state.outcomeCause = cause;
  if (outcome === 'memorial') {
    state.phase = 'memorial';
    pushLog(state, 'boat', BOAT_NAME, cause === 'capsize'
      ? 'She rolls past the point of return. Then silence on the radio.'
      : 'The pumps lose. She founders stern-first into black water.');
    pushRadio(state, 'harbour', 'Harbour office', 'Kestrel Dawn, Kestrel Dawn, do you copy? … All stations, keep a listening watch.');
  } else {
    state.phase = 'harbour-end';
    state.stormIntensity = Math.min(state.stormIntensity, 0.1);
    state.stormStage = 'passed';
    pushRadio(state, 'harbour', 'Harbour office', outcome === 'harbour-payout'
      ? 'Kestrel Dawn on the offload. Ice still in the hold. Welcome home.'
      : 'Kestrel Dawn alongside. Crew safe. The hold tells the rest.');
    pushLog(state, 'boat', 'June Calloway', outcome === 'harbour-payout'
      ? 'Offload, shares counted, memorial dock at dawn. We brought her home.'
      : 'Alive, and broke. The sea kept the money this trip.');
  }
}

function arriveHarbour(state) {
  const p = payout(state);
  const spoiled = freshness(state) <= 0.25 || state.holdKg <= 0;
  endRun(state, spoiled || p.net <= 0 ? 'alive-broke' : 'harbour-payout', spoiled ? 'spoiled-hold' : 'harbour');
}

function completeHaul(state) {
  const g = GROUNDS[state.ground || 'georges'];
  const luck = 0.8 + 0.4 * nextRandom(state);
  const staminaFactor = 0.85 + 0.15 * state.crewStamina;
  let catchKg = BASE_CATCH_KG * g.richness * luck * staminaFactor;
  catchKg = Math.min(catchKg, state.holdCapacityKg - state.holdKg);
  catchKg = Math.max(0, catchKg);
  // Fresh fish raise the hold's average freshness; old fish keep decaying.
  if (state.holdKg + catchKg > 0) {
    state.freshnessValue = (state.holdKg * state.freshnessValue + catchKg * 1) / (state.holdKg + catchKg);
  }
  state.holdKg += catchKg;
  state.haulCount += 1;
  state.crewStamina = clamp01(state.crewStamina - 0.18);
  pushLog(state, 'boat', 'Deck', `Haul aboard: ${Math.round(catchKg)} kg of swordfish. Hold at ${Math.round((state.holdKg / state.holdCapacityKg) * 100)}%.`);

  // The trap: ice-machine failure chance rises after a big haul and late in
  // the trip. Deterministic per seed — same seed, same fate.
  if (state.iceMachineOk) {
    let p = 0.02 + 0.06 * state.haulCount;
    if (catchKg > 4000) p += 0.08;
    if (state.day >= 4) p += 0.05;
    p = Math.min(p, 0.6);
    if (nextRandom(state) < p) {
      state.iceMachineOk = false;
      state.iceMachineFailedAtHaul = state.haulCount;
      pushLog(state, 'boat', 'Wren Mallory', 'Ice machine is dead. What ice we have is all we get — the catch is on a clock now.');
      pushRadio(state, 'sister', 'Sister boat Marlin Rose', 'Kestrel Dawn, weather between you and home is building fast. Whatever you decide, decide soon.');
    }
  }

  if (state.extraSet) {
    state.extraSet = false;
    beginStorm(state, 'run', true); // forced run, worse storm
    return;
  }
  state.phase = 'set';
  state.activity = 'ready';
  if (!state.iceMachineOk || state.holdKg >= state.holdCapacityKg * 0.98) {
    state.phase = 'decision';
    pushLog(state, 'boat', 'June Calloway', !state.iceMachineOk
      ? 'Run for home through it, wait it out and watch the catch spoil, or one more set?'
      : 'Hold is full. Run, wait, or one more set?');
  }
}

function failSystem(state, system) {
  state.systems[system] = 0;
  if (!state.stats.systemsFailedOrder.includes(system)) state.stats.systemsFailedOrder.push(system);
  const lines = {
    radio: 'Wind tears the antenna away. The sister boat fades mid-sentence — cut off.',
    stabiliser: 'A stabiliser bird breaks loose and batters the hull. She rolls harder now.',
    windows: 'Wheelhouse windows blow in. Board them up; green water in the wheelhouse.',
    pumps: 'Pumps are falling behind. Water rising below — flooding clock started.',
    engine: 'Engine falters under the strain.',
  };
  pushLog(state, 'boat', 'Deck', lines[system]);
  if (system === 'radio') {
    // Last fragment before silence; rescue cross-cut continues separately.
    state.log.push({ t: Math.round(state.elapsed), day: state.day, phase: state.phase, thread: 'sister', from: 'Sister boat Marlin Rose', text: 'Kestrel Dawn, we are— [static]' });
  }
}

function radioCrossCut(state) {
  const f = state.radioFlags;
  const i = state.stormIntensity;
  if (!f.rescueYacht && i > 0.6) {
    f.rescueYacht = true;
    pushRadio(state, 'rescue', 'Rescue thread — yacht (heard, not seen)', 'Mayday relay: a 32-foot yacht dismasted in the storm, cutter standing by for a hoist. A separate rescue, far from the Kestrel Dawn.');
  }
  if (!f.rescueHeli && i > 0.85) {
    f.rescueHeli = true;
    pushRadio(state, 'rescue', 'Rescue thread — helicopter (heard, not seen)', 'Rescue helicopter low on fuel after a failed refuel, ditching in heavy seas; cutter racing to the scramble nets. Heard only — no help is coming this way.');
  }
  if (!f.sisterStorm && i > 0.45 && state.systems.radio > 0) {
    f.sisterStorm = true;
    pushRadio(state, 'sister', 'Sister boat Marlin Rose', 'Kestrel Dawn, we are taking green water over the bow. Where are you in this?');
  }
}

// Storm intensity profile. Running home, it rises as you approach through
// the storm band AND as the retrograding storm catches up with time — so
// sailing away trades the storm for ice/fuel exhaustion, never safety.
function updateStorm(state, dt) {
  const storm = state.storm;
  // Turn/lull/rogue stages advance on their own timers even if the storm
  // flag was cleared; approach/wait need the active storm profile.
  if (!storm.active && (state.stormStage === 'none' || state.stormStage === 'passed')) return;
  storm.t += dt;
  const peak = storm.peak;

  switch (state.stormStage) {
    case 'approach': {
      const progress = clamp01(1 - state.distanceHome / storm.startDistance);
      // Piecewise band: worse the deeper home through it you push.
      const pts = [[0, 0.32], [0.2, 0.55], [0.4, 0.78], [0.55, peak], [1, peak]];
      let band = peak;
      for (let k = 1; k < pts.length; k++) {
        if (progress <= pts[k][0]) {
          const [x0, y0] = pts[k - 1];
          const [x1, y1] = pts[k];
          band = y0 + ((y1 - y0) * (progress - x0)) / (x1 - x0);
          break;
        }
      }
      const timeProfile = 0.32 + (peak - 0.32) * Math.min(1, storm.t / 360);
      state.stormIntensity = Math.max(band, timeProfile);
      // The turn: at peak, punching into it stops working.
      if (!state.turnDone && (progress >= 0.55 || storm.t >= 420)) {
        state.phase = 'turn';
        state.stormStage = 'turn';
        state.turnTimer = state.mode === 'short' ? 30 : 45;
        state.followingTime = 0;
        pushLog(state, 'boat', 'June Calloway', 'We cannot keep punching into this. We turn and run with it — broadside mid-turn is the danger. Time it in a trough.');
      }
      break;
    }
    case 'wait': {
      const frac = Math.min(1, storm.t / storm.waitDuration);
      state.stormIntensity = 0.3 + (peak * 0.8 - 0.3) * Math.sin(Math.PI * frac);
      if (frac >= 1) {
        state.stormStage = 'passed';
        state.phase = 'steam'; // storm passed over; now the long steam home
        pushLog(state, 'boat', 'June Calloway', 'It has passed over us. Now we find out what the ice clock left us.');
        pushRadio(state, 'sister', 'Sister boat Marlin Rose', 'Kestrel Dawn? Kestrel Dawn, answer. … There you are. Come home.');
      }
      break;
    }
    case 'turn': {
      state.stormIntensity = peak;
      state.turnTimer -= dt;
      const rel = angleBetween(state.heading, state.waveDir);
      if (rel > 140) state.followingTime += dt; else state.followingTime = 0;
      if (state.followingTime >= 8 || state.turnTimer <= 0) {
        if (state.followingTime < 8 && rel < 60) {
          // Refused the turn and kept punching into the peak: she pays for it.
          state.hull = clamp01(state.hull - 0.15);
          state.danger += 4;
          pushLog(state, 'boat', 'Deck', 'Still punching into the peak. The hull is taking a beating she cannot take for long.');
        }
        state.turnDone = true;
        state.phase = 'lull';
        state.stormStage = 'lull';
        state.lullTimer = state.mode === 'short' ? 22 : 35;
        state.sunlight = true;
        pushLog(state, 'boat', 'Deck', 'Through the turn. Sunlight breaks through, sea glittering. The crew breathes.');
      }
      break;
    }
    case 'lull': {
      state.stormIntensity = 0.32;
      state.lullTimer -= dt;
      if (state.lullTimer <= 0) {
        state.sunlight = false;
        if (state.rogue.armed && !state.rogue.done) {
          state.phase = 'rogue';
          state.stormStage = 'rogue-telegraph';
          state.rogue.timer = 12;
          state.quiet = true;
          state.seaFlattened = true;
          pushLog(state, 'boat', 'Deck', 'The sea flattens. The wind sound drops out. Something is wrong with the quiet.');
        } else {
          state.phase = 'storm';
          state.stormStage = 'easing';
          state.stormIntensity = 0.5;
          pushLog(state, 'boat', 'June Calloway', 'Lull is over, but she is easing. Harbour lights by dark, if we hold her together.');
        }
      }
      break;
    }
    case 'rogue-telegraph': {
      state.stormIntensity = 0.25;
      state.rogue.timer -= dt;
      if (state.rogue.timer <= 0) {
        state.stormStage = 'rogue-wave';
        state.rogue.timer = 10;
        state.rogue.risk = 0;
        state.stats.rogueCount += 1;
        pushLog(state, 'boat', 'Deck', `A hole in the sea, then a wall — ${state.rogue.height} feet, smooth and dark. Bow to it. Full power up its face.`);
      }
      break;
    }
    case 'rogue-wave': {
      state.stormIntensity = 0.55;
      // Survival is heading + throttle timing during the climb: bow-to-it
      // with power on climbs; beam-on or dead in the water capsizes.
      const rel = angleBetween(state.heading, state.waveDir);
      const headingBadness = Math.max(0, (rel - 25) / 65); // 0 bow-to, ~1 beam-on
      const throttleBadness = state.throttle < 0.65 ? (0.65 - state.throttle) / 0.65 : 0;
      state.rogue.risk += dt * (headingBadness * 0.22 + throttleBadness * 0.18);
      state.rogue.timer -= dt;
      if (state.rogue.timer <= 0) {
        state.rogue.done = true;
        state.quiet = false;
        state.seaFlattened = false;
        if (state.rogue.risk > 0.85) {
          endRun(state, 'memorial', 'capsize');
          return;
        }
        state.hull = clamp01(state.hull - 0.08 - state.rogue.risk * 0.1);
        state.phase = 'storm';
        state.stormStage = 'easing';
        state.stormIntensity = 0.5;
        pushLog(state, 'boat', 'June Calloway', 'Over the crest. She is still upright. Easing now — bring her home.');
      }
      break;
    }
    case 'easing': {
      state.stormIntensity = Math.max(0.18, state.stormIntensity - dt * 0.002);
      break;
    }
    case 'passed': {
      state.stormIntensity = Math.max(0.08, state.stormIntensity - dt * 0.004);
      if (state.stormIntensity <= 0.09) state.storm.active = false;
      break;
    }
    default:
      break;
  }
  state.stats.maxIntensity = Math.max(state.stats.maxIntensity, state.stormIntensity);
}

function step(state, dt, input) {
  state.elapsed += dt;
  const timeScale = state.mode === 'short' ? 0.36 : 0.18; // fiction hours per real second
  state.clockHours += dt * timeScale;
  state.day = 1 + Math.floor(state.clockHours / 24);

  // Steering: heading turns toward the input heading (slower in heavy seas).
  const turnRate = state.phase === 'turn' ? 10 : 6 - 2 * state.stormIntensity;
  const diff = ((normalizeHeading(input.heading) - state.heading + 540) % 360) - 180;
  const maxTurn = turnRate * dt;
  state.heading = normalizeHeading(state.heading + Math.max(-maxTurn, Math.min(maxTurn, diff)));
  state.throttle = Math.min(1, Math.max(0, input.throttle));

  updateStorm(state, dt);
  if (state.phase === 'memorial' || state.phase === 'harbour-end') return;

  // Fishing phase timers.
  if (state.activity === 'setting' || state.activity === 'soaking' || state.activity === 'hauling') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      if (state.activity === 'setting') {
        state.activity = 'soaking';
        state.phase = 'soak';
        state.phaseTimer = state.mode === 'short' ? 20 : 40;
        pushLog(state, 'boat', 'Deck', 'Line soaking under light sticks. Rest, watch, listen to the radio.');
        pushRadio(state, 'sister', 'Sister boat Marlin Rose', 'Quiet night on the grounds. Chart says the low is deepening, though.');
      } else if (state.activity === 'soaking') {
        state.activity = 'ready';
        state.phase = 'haul';
        pushLog(state, 'boat', 'Deck', 'Daybreak. Haul when ready.');
      } else {
        state.activity = 'ready';
        completeHaul(state);
        if (state.phase === 'memorial') return;
      }
    }
  }

  // Repair progress.
  if (state.repair) {
    state.repair.timer -= dt * (0.7 + 0.3 * state.crewStamina);
    if (state.repair.timer <= 0) {
      const system = state.repair.system;
      state.systems[system] = 0.75;
      state.repairGraceUntil[system] = state.elapsed + 90;
      state.repair = null;
      pushLog(state, 'boat', 'Deck', `${system[0].toUpperCase() + system.slice(1)} repaired — jury-rigged, holding for now.`);
    }
  }

  // Systems fail in order as intensity crosses thresholds.
  for (const system of ['radio', 'stabiliser', 'windows', 'pumps']) {
    if (state.systems[system] > 0 && state.stormIntensity >= FAILURE_THRESHOLDS[system]
        && state.elapsed >= (state.repairGraceUntil[system] || 0)) {
      failSystem(state, system);
    }
  }
  // Engine strain at peak with the throttle pinned.
  if (state.stormIntensity > 0.92 && state.throttle > 0.8 && state.systems.engine > 0) {
    state.systems.engine = clamp01(state.systems.engine - dt * 0.01);
    if (state.systems.engine <= 0) failSystem(state, 'engine');
  }

  // Boat motion. No walls, no clamps: any heading, forever.
  const rel = angleBetween(state.heading, state.waveDir);
  let effectiveness = 1;
  if (rel < 60) effectiveness = 1 - 0.5 * state.stormIntensity * Math.cos((rel * Math.PI) / 180);
  if (rel > 140) effectiveness = 1 + 0.2 * state.stormIntensity; // surf push
  if (state.phase === 'turn' && rel < 60) effectiveness *= 0.35; // punching at peak: progress ~0
  const engineFactor = state.systems.engine <= 0 ? 0 : 0.5 + 0.5 * state.systems.engine;
  const fuelFactor = state.fuel > 0 ? 1 : 0;
  state.speed = state.throttle * MAX_SPEED * (state.mode === 'short' ? 0.75 : 1) * effectiveness * engineFactor * fuelFactor;
  const rad = (state.heading * Math.PI) / 180;
  state.position.x += Math.sin(rad) * state.speed * dt;
  state.position.y += Math.cos(rad) * state.speed * dt;
  state.distanceHome = Math.hypot(state.position.x, state.position.y);
  if (state.distanceHome > 10) state.leftHarbour = true;

  // Fuel burn.
  const burn = Math.min(state.fuel, state.throttle * state.throttle * 2.2 * dt);
  state.fuel -= burn;
  state.fuelUsed += burn;

  // Ice clock: the machine holds it back; dead machine, fast melt.
  const melt = state.iceMachineOk ? 0.00012 : 0.0016;
  state.ice = clamp01(state.ice - melt * dt);
  // Freshness decays as ice runs low, fast once it is gone.
  let decay;
  if (state.ice > 0.35) decay = 0.00002;
  else decay = 0.0003 + (0.35 - state.ice) * 0.0031;
  if (state.holdKg > 0) state.freshnessValue = clamp01(state.freshnessValue - decay * dt);

  // Crew stamina: work and storm drain it, the soak restores it.
  if (state.activity === 'setting' || state.activity === 'hauling') {
    state.crewStamina = clamp01(state.crewStamina - dt * 0.004);
  } else if (state.phase === 'soak') {
    state.crewStamina = clamp01(state.crewStamina + dt * 0.012);
  } else if (state.phase === 'storm' || state.phase === 'turn' || state.phase === 'rogue') {
    state.crewStamina = clamp01(state.crewStamina - dt * 0.0015 * state.stormIntensity);
  } else if (state.phase === 'lull') {
    state.crewStamina = clamp01(state.crewStamina + dt * 0.004);
  }

  // Resonance: steady course/speed in beam-ish seas times the waves to her
  // natural roll period and roll builds cycle by cycle. A heading/throttle
  // change breaks it (handled in tick()); bow-quarter seas barely excite it.
  if (state.stormIntensity > 0.35) {
    const excitation = Math.sin((rel * Math.PI) / 180);
    state.rollResonance = clamp01(state.rollResonance + dt * 0.02 * state.stormIntensity * excitation);
  } else {
    state.rollResonance = clamp01(state.rollResonance - dt * 0.01);
  }
  if (rel < 45) state.rollResonance = clamp01(state.rollResonance - dt * 0.004);

  // Risk, roll, hull, flooding, capsize.
  const risk = capsizeRisk(state);
  state.stats.maxRisk = Math.max(state.stats.maxRisk, risk);
  const targetRoll = Math.min(120, risk * 55);
  state.rollAngle += (targetRoll - state.rollAngle) * Math.min(1, dt * 0.5);
  if (risk > 0.75) state.danger += (risk - 0.75) * dt;
  else state.danger = Math.max(0, state.danger - dt * 0.5);
  if (risk > 0.6) state.hull = clamp01(state.hull - (risk - 0.6) * dt * 0.008);
  // Slamming dead into head seas at full throttle damages hull too.
  if (rel < 20 && state.throttle > 0.85 && state.stormIntensity > 0.6) {
    state.hull = clamp01(state.hull - dt * 0.004 * state.stormIntensity);
  }
  if (state.systems.pumps <= 0) {
    state.flooding = clamp01(state.flooding + dt * (0.0008 + state.stormIntensity * 0.0025));
  } else {
    // Working pumps outpace window ingress, but only just in heavy seas.
    const ingress = state.systems.windows <= 0 && state.stormIntensity > 0.6
      ? 0.0006 * state.stormIntensity : 0;
    state.flooding = clamp01(state.flooding - dt * (0.002 - ingress));
  }

  radioCrossCut(state);

  if (state.rollAngle > 85 || state.danger > 10) {
    endRun(state, 'memorial', 'capsize');
    return;
  }
  if (state.flooding >= 1 || state.hull <= 0) {
    endRun(state, 'memorial', 'founder');
    return;
  }

  // Grounds arrival (steam out only; sailing past just means emptier sea).
  if (state.phase === 'steam' && !state.returning && state.target) {
    const d = Math.hypot(state.position.x - state.target.x, state.position.y - state.target.y);
    if (d <= 4) {
      state.phase = 'set';
      state.activity = 'ready';
      pushLog(state, 'boat', 'June Calloway', `On the ${GROUNDS[state.ground].name}. Set when ready.`);
    }
  }

  // Harbour arrival ends the run, whenever you make it home.
  if (state.leftHarbour && state.distanceHome <= 4
      && ['steam', 'storm', 'set', 'soak', 'haul', 'decision'].includes(state.phase)) {
    arriveHarbour(state);
  }
}

// Advance the run. input: {heading (compass deg), throttle (0..1)} — omitted
// fields hold their previous values. Mutates and returns state.
export function tick(state, dtSeconds, input = {}) {
  if (!(dtSeconds >= 0)) throw new Error('dtSeconds must be >= 0');
  if (state.phase === 'memorial' || state.phase === 'harbour-end') return state;
  const merged = {
    heading: input.heading !== undefined ? input.heading : state.lastInput.heading,
    throttle: input.throttle !== undefined ? input.throttle : state.lastInput.throttle,
  };
  // Breaking resonance: a real heading or throttle change spoils the timing.
  if (angleBetween(merged.heading, state.lastInput.heading) > 8
      || Math.abs(merged.throttle - state.lastInput.throttle) > 0.12) {
    state.rollResonance *= 0.35;
  }
  state.lastInput = merged;

  // Substep so large dt (tests, tab-away) stays stable; calm water can take
  // bigger steps than the storm.
  const maxStep = state.stormIntensity > 0.3 ? 1 : 10;
  let remaining = dtSeconds;
  while (remaining > 0) {
    const dt = Math.min(maxStep, remaining);
    step(state, dt, merged);
    remaining -= dt;
    if (state.phase === 'memorial' || state.phase === 'harbour-end') break;
  }
  return state;
}
