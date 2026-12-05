// lib/mars2/sounds.js
// MARS 2 sounds — the Mars 2 hook for the shared sound engine
// (Merlin, Dec 4, 2026 — site-wide sounds round).
//
// Mars 2's own profiles (real recordings, not spreadsheet species)
// plus the small pure helpers the page needs to pick them. The page
// wires it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...MARS2_SOUND_PROFILES] }), unlock on the first gesture,
// playSound at every event with the source and listener positions
// so the engine's distance falloff + stereo pan do the work. Pure
// logic here (no AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Mars 2 footer): see MARS2_SOUND_CREDIT below.
// Files live in public/sounds/mars-2/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-mars2-jupiter2-moon.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// the sandstorm carries, footsteps only nearby. The storm loop is
// mastered hot — its profile volume stays low.

export const MARS2_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const WIND_ENVELOPE = { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 };
const SHOT_ENVELOPE = { attack: 0.005, decay: 0.08, sustain: 0.05, release: 0.2 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Same shapes as the Enyo round.
function noiseMath(frequency, envelope = SHOT_ENVELOPE) {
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

export const MARS2_SOUND_PROFILES = [
  // -- ambient beds (looped by the engine's startLoop; centred) --
  {
    id: 'mars2-wind', species: 'Desert wind', scientific: '',
    tone: 'dry desert wind, fine sand hissing across the dunes',
    math: noiseMath(600, WIND_ENVELOPE), duration: 12, pattern: { type: 'single' },
    volume: 0.25, context: 'wind', source: 'recording',
    sample: '/sounds/mars-2/mars2-wind.mp3', seed: false,
  },
  {
    id: 'mars2-sandstorm', species: 'Sandstorm gale', scientific: '',
    tone: 'fierce howling gale — a sandstorm closing the air',
    math: noiseMath(500, WIND_ENVELOPE), duration: 12, pattern: { type: 'single' },
    volume: 0.2, context: 'storm', source: 'recording',
    sample: '/sounds/mars-2/mars2-sandstorm.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one sand-steps
  //    recording; the page rotates through them) --
  {
    id: 'mars2-step-1', species: 'Footstep', scientific: '',
    tone: 'single boot step on sand',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.21, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/mars-2/mars2-step-1.mp3', seed: false,
  },
  {
    id: 'mars2-step-2', species: 'Footstep', scientific: '',
    tone: 'single boot step on sand',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.22, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/mars-2/mars2-step-2.mp3', seed: false,
  },
  {
    id: 'mars2-step-3', species: 'Footstep', scientific: '',
    tone: 'single boot step on sand',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.21, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/mars-2/mars2-step-3.mp3', seed: false,
  },
  {
    id: 'mars2-step-4', species: 'Footstep', scientific: '',
    tone: 'single boot step on sand',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.2, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/mars-2/mars2-step-4.mp3', seed: false,
  },
  // -- vehicles (loops while the craft is out) --
  {
    id: 'mars2-rover-engine', species: 'Rover engine', scientific: '',
    tone: 'low electric hum of the survey rover',
    math: toneMath(90, null, WIND_ENVELOPE), duration: 2, pattern: { type: 'single' },
    volume: 0.4, context: 'engine', source: 'recording',
    sample: '/sounds/mars-2/mars2-rover-engine.mp3', seed: false,
  },
  {
    id: 'mars2-ship-engine', species: 'Ship engine', scientific: '',
    tone: 'soft hum of the see-through orb ship',
    math: toneMath(80, null, WIND_ENVELOPE), duration: 4, pattern: { type: 'single' },
    volume: 0.5, context: 'engine', source: 'recording',
    sample: '/sounds/mars-2/mars2-ship-engine.mp3', seed: false,
  },
  // -- build mode (page-level events) --
  {
    id: 'mars2-mine-stake', species: 'Mine staked', scientific: '',
    tone: 'metal clank — a mine staked into the seam',
    math: toneMath(1200, 400, { attack: 0.005, decay: 0.1, sustain: 0.4, release: 0.2 }),
    duration: 1.95, pattern: { type: 'single' },
    volume: 0.6, context: 'build', source: 'recording',
    sample: '/sounds/mars-2/mars2-mine-stake.mp3', seed: false,
  },
  {
    id: 'mars2-collect', species: 'Material collected', scientific: '',
    tone: 'bright clink — material banked into the backpack',
    math: toneMath(880, 1320, { attack: 0.005, decay: 0.05, sustain: 0.5, release: 0.1 }),
    duration: 0.49, pattern: { type: 'single' },
    volume: 0.6, context: 'collect', source: 'recording',
    sample: '/sounds/mars-2/mars2-collect.mp3', seed: false,
  },
  {
    id: 'mars2-confirm', species: 'Build complete', scientific: '',
    tone: 'short confirm chime — barracks up, upgrade done, crew recruited',
    math: toneMath(660, 990, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 1.1, pattern: { type: 'single' },
    volume: 0.55, context: 'confirm', source: 'recording',
    sample: '/sounds/mars-2/mars2-confirm.mp3', seed: false,
  },
  // -- movement / travel --
  {
    id: 'mars2-jump', species: 'Jump', scientific: '',
    tone: 'fast whoosh — takeoff',
    math: noiseMath(1400, { attack: 0.01, decay: 0.1, sustain: 0.3, release: 0.1 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.5, context: 'jump', source: 'recording',
    sample: '/sounds/mars-2/mars2-jump.mp3', seed: false,
  },
  {
    id: 'mars2-space-enter', species: 'Space jump', scientific: '',
    tone: 'hyperspace pull — entering a space destination',
    math: noiseMath(800, { attack: 0.3, decay: 0.4, sustain: 0.6, release: 0.8 }),
    duration: 3.78, pattern: { type: 'single' },
    volume: 0.6, context: 'travel', source: 'recording',
    sample: '/sounds/mars-2/mars2-space-enter.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'mars2-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/mars-2/mars2-ui-tap.mp3', seed: false,
  },
];

export const MARS2_AMBIENT_ID = 'mars2-wind';
export const MARS2_STORM_ID = 'mars2-sandstorm';

export const MARS2_FOOTSTEP_IDS = [
  'mars2-step-1',
  'mars2-step-2',
  'mars2-step-3',
  'mars2-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % MARS2_FOOTSTEP_IDS.length + MARS2_FOOTSTEP_IDS.length) % MARS2_FOOTSTEP_IDS.length;
  return MARS2_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const MARS2_STEP_STRIDE = 2.3;
