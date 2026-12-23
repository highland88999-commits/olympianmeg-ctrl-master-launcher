// lib/atlantis2/tsunami.js — Atlantis 2 ONLY (Merlin, Dec 22
// 2026): the synchronized tsunami that rides the ROLL cutscene
// in the Atlantis 2 copy (/atlantis-2). Original Atlantis is
// untouched — this module is imported only by the copy.
//
// Sequence when ROLL is pressed on Atlantis 2:
//   warning  — the Artemis buoy ring 10 km out tracks the water
//              displacement and raises the alarm; HUD countdown
//              to impact starts, everyone musters to their pod.
//   recede   — the sea pulls back (level drops, seabed shelf
//              exposed) while the muster finishes.
//   sit/buckle/seal — gyro pod, black cross seatbelts, Aegis
//              canopy/dome seals. Belted + sealed BEFORE impact.
//   roll     — the 80 m tsunami wall arrives synchronized with
//              the 360° roll (24 s, same ROLL_SECONDS law as
//              Atlantis): the wall closes around the sealed dome
//              as the island comes over; water never through
//              the canopy (the wall is a ring whose hole is the
//              dome footprint, same seal law as the sea ring).
//   pass     — wave passes around/over the sealed dome exterior
//              and recedes; sea level returns, still sealed.
//   unbuckle/resume — belts off, back to where you were.
//
// Honest scale: buoy distance is a true 10,000 m and the wave a
// true 80 m. Literal mode renders both 1:1; the scaled 1:20
// prototype renders them at island scale (500 / 4 units) and
// labels the true figures — never a fake number.
// Pure + deterministic so node tests can prove the ordering.

import { ROLL_SECONDS, modeSpec } from '../atlantis/city.js';

export const BUOY_DISTANCE_M = 10000; // Artemis ring, 10 km out
export const TSUNAMI_HEIGHT_M = 80; // true wave height, metres
export const BUOY_COUNT = 12; // buoys on the Artemis ring

// One fixed timeline, same shape as Atlantis ROLL_PHASES with
// the tsunami phases wrapped around the identical muster core
// (sit/buckle/seal/roll/unbuckle/resume durations unchanged).
// warning + recede ARE the muster travel window: 15 s to reach
// your pod stand point, then sit/buckle/seal — belted and
// sealed with the wave still short of the island.
export const TSUNAMI_PHASES = [
  { id: 'warning', seconds: 8 },
  { id: 'recede', seconds: 7 },
  { id: 'sit', seconds: 1.6 },
  { id: 'buckle', seconds: 1.8 },
  { id: 'seal', seconds: 1.2 },
  { id: 'roll', seconds: ROLL_SECONDS },
  { id: 'pass', seconds: 6 },
  { id: 'unbuckle', seconds: 1.8 },
  { id: 'resume', seconds: 4 },
];
export const TSUNAMI_TOTAL_SECONDS = TSUNAMI_PHASES.reduce((a, p) => a + p.seconds, 0);

function phaseStart(id) {
  let acc = 0;
  for (const p of TSUNAMI_PHASES) {
    if (p.id === id) return acc;
    acc += p.seconds;
  }
  return acc;
}
function phaseEnd(id) {
  const p = TSUNAMI_PHASES.find((x) => x.id === id);
  return phaseStart(id) + (p ? p.seconds : 0);
}

// Key instants (seconds from ROLL press). Impact = the wave
// front reaching the island = the roll starting: synchronized.
export const IMPACT_AT_SECONDS = phaseStart('roll');
export const SEALED_AT_SECONDS = phaseStart('seal'); // Aegis sealed from here
export const BELTED_AT_SECONDS = phaseEnd('buckle'); // belts fully on
export const MUSTER_SECONDS = phaseEnd('recede'); // travel window to pods

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);

// Sea-level law: 0 = normal, -1 = fully receded (seabed shelf
// exposed). Drops through 'recede', holds low while everyone
// belts/seals, the wall itself carries the water back during
// 'roll', and the level is normal again by the end of 'pass'.
export function seaLevelAt(elapsedSeconds) {
  const t = Math.max(0, elapsedSeconds || 0);
  if (t < phaseStart('recede')) return 0;
  if (t < phaseEnd('recede')) {
    return -easeInOut((t - phaseStart('recede')) / (phaseEnd('recede') - phaseStart('recede')));
  }
  if (t < IMPACT_AT_SECONDS) return -1;
  if (t < phaseEnd('pass')) {
    // Returns across the roll + pass window, synced to the wave.
    const k = (t - IMPACT_AT_SECONDS) / (phaseEnd('pass') - IMPACT_AT_SECONDS);
    return -1 + easeInOut(clamp01(k));
  }
  return 0;
}

// Wave-front distance from the island centre, honest metres:
// detected at the 10 km buoy ring on ROLL press, closing to the
// rim at impact, then past the island (negative = gone by).
export function waveDistanceAt(elapsedSeconds) {
  const t = Math.max(0, elapsedSeconds || 0);
  if (t <= IMPACT_AT_SECONDS) {
    return BUOY_DISTANCE_M * (1 - t / IMPACT_AT_SECONDS);
  }
  const past = (t - IMPACT_AT_SECONDS) / (phaseEnd('pass') - IMPACT_AT_SECONDS);
  return -BUOY_DISTANCE_M * 0.25 * clamp01(past);
}

// The full cutscene state at elapsed seconds — same fields the
// Atlantis scene reads from rollPhaseAt (phase/phaseT/roll01/
// beltAmount/canopyAmount/belted/sealed/done) plus the tsunami
// readout (countdown, wave distance, sea level, HUD label).
export function tsunamiPhaseAt(elapsedSeconds) {
  const t = Math.max(0, elapsedSeconds || 0);
  const countdownS = Math.max(0, IMPACT_AT_SECONDS - t);
  const base = {
    elapsed: t,
    countdownS,
    waveDistanceM: Math.round(waveDistanceAt(t)),
    waveHeightM: TSUNAMI_HEIGHT_M,
    buoyDistanceM: BUOY_DISTANCE_M,
    seaLevel01: seaLevelAt(t),
    recede01: -seaLevelAt(t),
  };
  let acc = 0;
  for (let i = 0; i < TSUNAMI_PHASES.length; i += 1) {
    const phase = TSUNAMI_PHASES[i];
    if (t < acc + phase.seconds) {
      const phaseT = (t - acc) / phase.seconds;
      const rollIdx = TSUNAMI_PHASES.findIndex((p) => p.id === 'roll');
      const roll01 = phase.id === 'roll' ? phaseT : i > rollIdx ? 1 : 0;
      const beltAmount = phase.id === 'buckle' ? phaseT
        : ['seal', 'roll', 'pass'].includes(phase.id) ? 1
          : phase.id === 'unbuckle' ? 1 - phaseT : 0;
      const canopyAmount = phase.id === 'sit' ? phaseT
        : ['buckle', 'seal', 'roll', 'pass'].includes(phase.id) ? 1
          : phase.id === 'unbuckle' ? 1 - phaseT : 0;
      // Aegis sealed from 'seal' through the wave 'pass' and
      // 'unbuckle' — sealed before impact, opened after it.
      const sealed = ['seal', 'roll', 'pass', 'unbuckle'].includes(phase.id);
      return {
        ...base,
        phase: phase.id, index: i, phaseT, roll01,
        beltAmount, canopyAmount,
        belted: beltAmount > 0.98,
        sealed,
        mustering: phase.id === 'warning' || phase.id === 'recede',
        // Muster travel progress across warning+recede combined.
        musterT: clamp01(t / MUSTER_SECONDS),
        done: false,
        label: tsunamiLabel(phase.id, countdownS, base.waveDistanceM),
      };
    }
    acc += phase.seconds;
  }
  return {
    ...base,
    phase: 'done', index: TSUNAMI_PHASES.length, phaseT: 1, roll01: 1,
    beltAmount: 0, canopyAmount: 0, belted: false, sealed: false,
    mustering: false, musterT: 1, done: true,
    label: 'ARTEMIS BUOYS — SEA CALM',
  };
}

// HUD label law — the exact words Merlin asked for, phase by
// phase. Countdown + distance ride the warning/recede labels so
// users know how long they have to reach their pods.
export function tsunamiLabel(phase, countdownS = 0, waveDistanceM = BUOY_DISTANCE_M) {
  const cd = Math.ceil(Math.max(0, countdownS));
  const km = (Math.max(0, waveDistanceM) / 1000).toFixed(1);
  switch (phase) {
    case 'warning':
      return `ARTEMIS BUOYS — 10 KM DISPLACEMENT · TSUNAMI 80 M · IMPACT IN ${cd} S · TO YOUR PODS`;
    case 'recede':
      return `WATER RECEDING — TSUNAMI 80 M AT ${km} KM · IMPACT IN ${cd} S · TO YOUR PODS`;
    case 'sit':
    case 'buckle':
      return `TSUNAMI 80 M AT ${km} KM · IMPACT IN ${cd} S · BELT IN`;
    case 'seal':
      return `AEGIS SEALED — TSUNAMI 80 M AT ${km} KM · IMPACT IN ${cd} S`;
    case 'roll':
      return 'TSUNAMI 80 M — AEGIS SEALED · 360° ROLL SYNCHRONIZED WITH THE WAVE';
    case 'pass':
      return 'WAVE PASSING — AEGIS SEALED · WATER RECEDING PAST THE DOME';
    case 'unbuckle':
      return 'WAVE GONE — AEGIS SEALED · UNBUCKLING';
    case 'resume':
      return 'ARTEMIS BUOYS — SEA CALM · RESUMING';
    default:
      return 'ARTEMIS BUOYS — 10 KM DISPLACEMENT WATCH';
  }
}

// Artemis buoy ring layout. Honest distance 10,000 m; visual
// radius at island scale (literal 10,000, scaled 1:20 = 500).
export function buoyLayout(modeId, count = BUOY_COUNT) {
  const spec = modeSpec(modeId);
  const visualRadius = BUOY_DISTANCE_M * spec.scale;
  const n = Math.max(1, Math.floor(count) || BUOY_COUNT);
  const buoys = [];
  for (let i = 0; i < n; i += 1) {
    const angle = (i / n) * Math.PI * 2;
    buoys.push({
      index: i,
      angle,
      x: Math.cos(angle) * visualRadius,
      z: Math.sin(angle) * visualRadius,
      distanceM: BUOY_DISTANCE_M,
      visualRadius,
    });
  }
  return buoys;
}

// Tsunami wall ring spec for the scene: a translucent wrapped
// cylindrical wall whose hole is always at least the dome
// footprint (water never through the canopy). Radius closes
// from the buoy ring to the dome footprint across the warning
// window, hugs the sealed dome through the synchronized roll,
// then expands back out and sinks as the wave passes/recades.
// Height is the true 80 m at island scale (literal 80, scaled 4).
export function waveRingAt(elapsedSeconds, modeId) {
  const spec = modeSpec(modeId);
  const t = Math.max(0, elapsedSeconds || 0);
  const domeFootprint = spec.radius * 0.998; // same hole as the sea ring
  const buoyRadius = BUOY_DISTANCE_M * spec.scale;
  const heightVisual = TSUNAMI_HEIGHT_M * spec.scale;
  let radius;
  let opacity01;
  if (t < IMPACT_AT_SECONDS) {
    // Closing in: buoy ring -> rim, arriving exactly at impact.
    const k = easeInOut(clamp01(t / IMPACT_AT_SECONDS));
    radius = buoyRadius + (domeFootprint * 1.02 - buoyRadius) * k;
    opacity01 = 0.25 + 0.55 * k; // grows as it nears
  } else if (t < phaseEnd('roll')) {
    // Synchronized with the roll: wall washes around the sealed
    // dome exterior, hole never smaller than the footprint.
    const k = (t - IMPACT_AT_SECONDS) / ROLL_SECONDS;
    radius = domeFootprint * (1.02 - 0.02 * Math.sin(k * Math.PI));
    opacity01 = 0.85;
  } else if (t < phaseEnd('pass')) {
    // Passing/recading: expands away and sinks back to the sea.
    const k = easeInOut((t - phaseEnd('roll')) / (phaseEnd('pass') - phaseEnd('roll')));
    radius = domeFootprint + (buoyRadius * 0.55 - domeFootprint) * k;
    opacity01 = 0.85 * (1 - k);
  } else {
    radius = buoyRadius;
    opacity01 = 0;
  }
  return {
    radius,
    innerRadius: radius, // ring hole — never inside the dome
    domeFootprint,
    heightM: TSUNAMI_HEIGHT_M,
    heightVisual,
    opacity01,
    visible: opacity01 > 0.01,
    waterThroughCanopy: false, // the seal law, same as Atlantis
  };
}

// Idle readout before ROLL is pressed (buoys on watch).
export const TSUNAMI_IDLE_LABEL = 'ARTEMIS BUOYS — 10 KM DISPLACEMENT WATCH · TSUNAMI 80 M PROTOCOL ARMED';
