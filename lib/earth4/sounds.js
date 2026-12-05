// lib/earth4/sounds.js
// EARTH 4 sounds — the Earth 4 hook for the shared sound engine
// (site-wide sounds round, Dec 4, 2026).
//
// Earth 4 is the real planet at real scale: walk it on foot or fly
// it, tap a real species to see what it is, and jump to where you
// really are (or back home to Redwater). The page wires it up:
// createSoundEngine({ profiles: [...SEED_PROFILES,
// ...EARTH4_SOUND_PROFILES] }), unlock on the first gesture,
// playSound at every event. Pure logic here (no AudioContext) so
// node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the page's about section): see EARTH4_SOUND_CREDIT
// below. Files live in public/sounds/earth-4/; the per-file source
// record is ~/workspace/sitewide-sounds/sounds-src/MANIFEST-earths.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// footsteps only nearby, the teleport whoosh carries.

export const EARTH4_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const SOFT_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };
const CHIME_ENVELOPE = { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Noise bursts shaped like soft
// grass steps and landings, so a missing file still sounds close.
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

export const EARTH4_SOUND_PROFILES = [
  // -- footsteps (4 single steps sliced from one grass-steps
  //    recording; the page rotates through them) --
  {
    id: 'earth4-step-1', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-4/footstep-1.mp3', seed: false,
  },
  {
    id: 'earth4-step-2', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-4/footstep-2.mp3', seed: false,
  },
  {
    id: 'earth4-step-3', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-4/footstep-3.mp3', seed: false,
  },
  {
    id: 'earth4-step-4', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-4/footstep-4.mp3', seed: false,
  },
  // -- movement --
  {
    id: 'earth4-land', species: 'Landing thud', scientific: '',
    tone: 'soft jump landing',
    math: noiseMath(180, { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 0.43, pattern: { type: 'single' },
    volume: 0.6, context: 'land', source: 'recording',
    sample: '/sounds/earth-4/land-thud.mp3', seed: false,
  },
  // -- species tap (a creature's card opens; centred UI sound,
  //    no distance) --
  {
    id: 'earth4-species-chime', species: 'Species chime', scientific: '',
    tone: 'soft notify chime',
    math: toneMath(660, 990), duration: 1.19, pattern: { type: 'single' },
    volume: 0.6, context: 'chime', source: 'recording',
    sample: '/sounds/earth-4/species-chime.mp3', seed: false,
  },
  // -- teleport (WHERE I AM / HOME re-seats the walker on the real
  //    planet; centred UI sound, no distance) --
  {
    id: 'earth4-teleport', species: 'Teleport whoosh', scientific: '',
    tone: 'fast airy whoosh',
    math: noiseMath(1200, { attack: 0.01, decay: 0.1, sustain: 0.3, release: 0.15 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.6, context: 'teleport', source: 'recording',
    sample: '/sounds/earth-4/teleport-whoosh.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; wind over the
  //    real Earth, mastered hot, so the profile volume stays low) --
  {
    id: 'earth4-wind', species: 'Earth wind', scientific: '',
    tone: 'gusts that rise and fall, soft whistle',
    math: noiseMath(600, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 12, pattern: { type: 'single' },
    volume: 0.25, context: 'wind', source: 'recording',
    sample: '/sounds/earth-4/ambient-wind.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'earth4-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/earth-4/ui-tap.mp3', seed: false,
  },
];

export const EARTH4_AMBIENT_ID = 'earth4-wind';

export const EARTH4_FOOTSTEP_IDS = [
  'earth4-step-1',
  'earth4-step-2',
  'earth4-step-3',
  'earth4-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % EARTH4_FOOTSTEP_IDS.length + EARTH4_FOOTSTEP_IDS.length) % EARTH4_FOOTSTEP_IDS.length;
  return EARTH4_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const EARTH4_STEP_STRIDE = 2.3;
