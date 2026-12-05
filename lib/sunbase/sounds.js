// lib/sunbase/sounds.js
// SUN BASE sounds — the Sun Base hook for the shared sound engine
// (Merlin, Dec 4, 2026).
//
// The base's own profiles (real recordings, not spreadsheet species)
// plus the small pure helpers the page needs to pick them. The page wires
// it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...SUNBASE_SOUND_PROFILES] }), unlock on the first gesture, playSound at
// every event with the source and listener positions so the engine's
// distance falloff + stereo pan do the work. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Sun Base HUD): see SUNBASE_SOUND_CREDIT below.
// Files live in public/sounds/sun-base/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-mythic.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// the airlock cycle carries across the room, footsteps only nearby.

export const SUNBASE_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const METAL_ENVELOPE = { attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.2 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Metallic clanks, so a missing file
// still sounds like the station.
function noiseMath(frequency, envelope = METAL_ENVELOPE) {
  return {
    frequency,
    frequencyEnd: null,
    harmonics: [{ multiple: 1, gain: 1 }],
    waveform: 'noise',
    envelope: { ...envelope },
  };
}

function toneMath(frequency, frequencyEnd = null, envelope = CLICK_ENVELOPE) {
  return {
    frequency,
    frequencyEnd,
    harmonics: [{ multiple: 1, gain: 1 }],
    waveform: 'sine',
    envelope: { ...envelope },
  };
}

export const SUNBASE_SOUND_PROFILES = [
  // -- walking through a portal piece (or out the doorway): the airlock --
  {
    id: 'sunbase-airlock', species: 'Airlock cycle', scientific: '',
    tone: 'airlock door cycling open, hiss and clunk',
    math: noiseMath(500, { attack: 0.05, decay: 0.3, sustain: 0.5, release: 0.4 }),
    duration: 4.13, pattern: { type: 'single' },
    volume: 0.7, context: 'airlock', source: 'recording',
    sample: '/sounds/sun-base/airlock.mp3', seed: false,
  },
  // -- build mode: a piece set down --
  {
    id: 'sunbase-place-thud', species: 'Piece placed', scientific: '',
    tone: 'heavy piece set down on the floor',
    math: noiseMath(180, { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 2.07, pattern: { type: 'single' },
    volume: 0.6, context: 'place', source: 'recording',
    sample: '/sounds/sun-base/place-thud.mp3', seed: false,
  },
  // -- build mode: a piece picked back up --
  {
    id: 'sunbase-pickup', species: 'Piece picked up', scientific: '',
    tone: 'metal piece lifted, fittings clink',
    math: noiseMath(1200, { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.2 }),
    duration: 1.61, pattern: { type: 'single' },
    volume: 0.5, context: 'pickup', source: 'recording',
    sample: '/sounds/sun-base/pickup.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one metal-steps
  //    recording; the page rotates through them) --
  {
    id: 'sunbase-step-1', species: 'Footstep', scientific: '',
    tone: 'single step on metal deck',
    math: noiseMath(500, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/sun-base/footstep-1.mp3', seed: false,
  },
  {
    id: 'sunbase-step-2', species: 'Footstep', scientific: '',
    tone: 'single step on metal deck',
    math: noiseMath(500, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/sun-base/footstep-2.mp3', seed: false,
  },
  {
    id: 'sunbase-step-3', species: 'Footstep', scientific: '',
    tone: 'single step on metal deck',
    math: noiseMath(500, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/sun-base/footstep-3.mp3', seed: false,
  },
  {
    id: 'sunbase-step-4', species: 'Footstep', scientific: '',
    tone: 'single step on metal deck',
    math: noiseMath(500, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/sun-base/footstep-4.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; the station's
  //    corridor hum — the room is alive even standing still) --
  {
    id: 'sunbase-hum', species: 'Station hum', scientific: '',
    tone: 'ship corridor hum, steady and low',
    math: toneMath(120, null, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 10, pattern: { type: 'single' },
    volume: 0.3, context: 'hum', source: 'recording',
    sample: '/sounds/sun-base/ambient-hum.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'sunbase-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/sun-base/ui-tap.mp3', seed: false,
  },
];

export const SUNBASE_AMBIENT_ID = 'sunbase-hum';

export const SUNBASE_FOOTSTEP_IDS = [
  'sunbase-step-1',
  'sunbase-step-2',
  'sunbase-step-3',
  'sunbase-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % SUNBASE_FOOTSTEP_IDS.length + SUNBASE_FOOTSTEP_IDS.length) % SUNBASE_FOOTSTEP_IDS.length;
  return SUNBASE_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const SUNBASE_STEP_STRIDE = 2.3;
