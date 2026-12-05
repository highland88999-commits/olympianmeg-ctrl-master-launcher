// lib/earthwalk/sounds.js
// EARTH WALK (EARTH 1) sounds — the Earth walk hook for the shared
// sound engine (site-wide sounds round, Dec 4, 2026).
//
// Earth 1 has no route of its own — the hub's Earth 1 button opens
// only the vehicle chooser, and the walkable Earth IS /earth-walk —
// so Earth 1's sounds live here, on the on-foot Earth: city streets
// underfoot (stone steps), a small honest hop under real gravity,
// the Moon hanging in the sky ahead, tap it to land back on it.
// The page wires it up: createSoundEngine({ profiles:
// [...SEED_PROFILES, ...EARTHWALK_SOUND_PROFILES] }), unlock on the
// first gesture, playSound at every event. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (small print under the on-screen hint): see
// EARTHWALK_SOUND_CREDIT below. Files live in
// public/sounds/earth-walk/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-earths.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// footsteps only nearby, the Moon whoosh carries.

export const EARTHWALK_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const SOFT_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };
const CHIME_ENVELOPE = { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Noise bursts shaped like stone
// steps and landings, so a missing file still sounds close.
function noiseMath(frequency, envelope = SOFT_ENVELOPE) {
  return {
    frequency,
    frequencyEnd: null,
    harmonics: [{ multiple: 1, gain: 1 }],
    waveform: 'noise',
    envelope: { ...envelope },
  };
}

function toneMath(frequency, frequencyEnd = null, envelope = CHIME_ENVELOPE) {
  return {
    frequency,
    frequencyEnd,
    harmonics: [{ multiple: 1, gain: 1 }],
    waveform: 'sine',
    envelope: { ...envelope },
  };
}

export const EARTHWALK_SOUND_PROFILES = [
  // -- footsteps (4 single steps sliced from one stone-steps
  //    recording — city streets; the scene rotates through them) --
  {
    id: 'earthwalk-step-1', species: 'Footstep', scientific: '',
    tone: 'single step on stone',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-walk/footstep-1.mp3', seed: false,
  },
  {
    id: 'earthwalk-step-2', species: 'Footstep', scientific: '',
    tone: 'single step on stone',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-walk/footstep-2.mp3', seed: false,
  },
  {
    id: 'earthwalk-step-3', species: 'Footstep', scientific: '',
    tone: 'single step on stone',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-walk/footstep-3.mp3', seed: false,
  },
  {
    id: 'earthwalk-step-4', species: 'Footstep', scientific: '',
    tone: 'single step on stone',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-walk/footstep-4.mp3', seed: false,
  },
  // -- movement --
  {
    id: 'earthwalk-land', species: 'Landing thud', scientific: '',
    tone: 'soft jump landing',
    math: noiseMath(180, { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 0.43, pattern: { type: 'single' },
    volume: 0.6, context: 'land', source: 'recording',
    sample: '/sounds/earth-walk/land-thud.mp3', seed: false,
  },
  // -- Moon tap (tapping the Moon in the sky travels to it; centred
  //    UI sound, no distance) --
  {
    id: 'earthwalk-moon', species: 'Moon travel whoosh', scientific: '',
    tone: 'magical rising whoosh',
    math: noiseMath(900, { attack: 0.02, decay: 0.2, sustain: 0.5, release: 0.4 }),
    duration: 1.47, pattern: { type: 'single' },
    volume: 0.6, context: 'moon', source: 'recording',
    sample: '/sounds/earth-walk/moon-whoosh.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; a gentle
  //    breeze over the streets, mastered hot, so the profile volume
  //    stays low) --
  {
    id: 'earthwalk-wind', species: 'Street breeze', scientific: '',
    tone: 'gentle breeze, soft and steady',
    math: noiseMath(600, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 12, pattern: { type: 'single' },
    volume: 0.25, context: 'wind', source: 'recording',
    sample: '/sounds/earth-walk/ambient-breeze.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'earthwalk-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/earth-walk/ui-tap.mp3', seed: false,
  },
];

export const EARTHWALK_AMBIENT_ID = 'earthwalk-wind';

export const EARTHWALK_FOOTSTEP_IDS = [
  'earthwalk-step-1',
  'earthwalk-step-2',
  'earthwalk-step-3',
  'earthwalk-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % EARTHWALK_FOOTSTEP_IDS.length + EARTHWALK_FOOTSTEP_IDS.length) % EARTHWALK_FOOTSTEP_IDS.length;
  return EARTHWALK_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const EARTHWALK_STEP_STRIDE = 2.3;
