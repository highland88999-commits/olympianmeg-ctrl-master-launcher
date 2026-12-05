// lib/moon/sounds.js
// MOON sounds — the Moon hook for the shared sound engine
// (Merlin, Dec 4, 2026 — site-wide sounds round).
//
// The Moon's own profiles (real recordings, not spreadsheet
// species) plus the small pure helpers the page needs to pick them.
// The page wires it up: createSoundEngine({ profiles:
// [...SEED_PROFILES, ...MOON_SOUND_PROFILES] }), unlock on the
// first gesture, playSound at every event with the source and
// listener positions so the engine's distance falloff + stereo pan
// do the work. Pure logic here (no AudioContext) so node tests can
// assert it.
//
// The Moon is quiet by nature — no air, no weather — so the set is
// small: the suit hum, dust steps, the long lunar bounce and its
// soft landing. Recordings: vinish.dev free sound-effects library,
// CC BY 4.0. Credit (shown on the Moon page): see MOON_SOUND_CREDIT.
// Files live in public/sounds/moon/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-mars2-jupiter2-moon.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m).

export const MOON_SOUND_CREDIT =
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

export const MOON_SOUND_PROFILES = [
  // -- ambient bed (looped by the engine's startLoop; centred) --
  {
    id: 'moon-suit', species: 'Suit hum', scientific: '',
    tone: 'quiet deep-space drone — the suit, the only sound up here',
    math: toneMath(55, null, WIND_ENVELOPE), duration: 16, pattern: { type: 'single' },
    volume: 0.5, context: 'hum', source: 'recording',
    sample: '/sounds/moon/moon-suit.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one sand-steps
  //    recording — lunar regolith is dust; the page rotates them) --
  {
    id: 'moon-step-1', species: 'Footstep', scientific: '',
    tone: 'single boot step on regolith dust',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.21, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/moon/moon-step-1.mp3', seed: false,
  },
  {
    id: 'moon-step-2', species: 'Footstep', scientific: '',
    tone: 'single boot step on regolith dust',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.22, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/moon/moon-step-2.mp3', seed: false,
  },
  {
    id: 'moon-step-3', species: 'Footstep', scientific: '',
    tone: 'single boot step on regolith dust',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.21, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/moon/moon-step-3.mp3', seed: false,
  },
  {
    id: 'moon-step-4', species: 'Footstep', scientific: '',
    tone: 'single boot step on regolith dust',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.2, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/moon/moon-step-4.mp3', seed: false,
  },
  // -- the lunar bounce (a jump here rises 2.78 m and hangs 3.70 s) --
  {
    id: 'moon-jump', species: 'Jump', scientific: '',
    tone: 'fast whoosh — takeoff',
    math: noiseMath(1400, { attack: 0.01, decay: 0.1, sustain: 0.3, release: 0.1 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.5, context: 'jump', source: 'recording',
    sample: '/sounds/moon/moon-jump.mp3', seed: false,
  },
  {
    id: 'moon-land', species: 'Landing', scientific: '',
    tone: 'soft landing after the long bounce',
    math: noiseMath(180, { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 0.43, pattern: { type: 'single' },
    volume: 0.6, context: 'land', source: 'recording',
    sample: '/sounds/moon/moon-land.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'moon-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/moon/moon-ui-tap.mp3', seed: false,
  },
];

export const MOON_AMBIENT_ID = 'moon-suit';

export const MOON_FOOTSTEP_IDS = [
  'moon-step-1',
  'moon-step-2',
  'moon-step-3',
  'moon-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % MOON_FOOTSTEP_IDS.length + MOON_FOOTSTEP_IDS.length) % MOON_FOOTSTEP_IDS.length;
  return MOON_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const MOON_STEP_STRIDE = 2.3;
