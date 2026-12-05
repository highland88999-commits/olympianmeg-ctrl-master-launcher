// lib/earth3/sounds.js
// EARTH 3 (NEW EARTH) sounds — the Earth 3 hook for the shared sound engine
// (site-wide sounds round, Dec 4, 2026).
//
// New Earth is a walkable showcase of Earth's future: grass underfoot,
// dinosaurs roaming the wilds, a guided tour between landmarks, and a
// free homestead claim on the tile under your feet. The page wires it
// up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...EARTH3_SOUND_PROFILES] }), unlock on the first gesture, playSound
// at every event. Pure logic here (no AudioContext) so node tests can
// assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the page's about section): see EARTH3_SOUND_CREDIT
// below. Files live in public/sounds/earth-3/; the per-file source
// record is ~/workspace/sitewide-sounds/sounds-src/MANIFEST-earths.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// footsteps only nearby, the tour chime carries across the showcase.

export const EARTH3_SOUND_CREDIT =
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

export const EARTH3_SOUND_PROFILES = [
  // -- footsteps (4 single steps sliced from one grass-steps
  //    recording; the page rotates through them) --
  {
    id: 'earth3-step-1', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-3/footstep-1.mp3', seed: false,
  },
  {
    id: 'earth3-step-2', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-3/footstep-2.mp3', seed: false,
  },
  {
    id: 'earth3-step-3', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-3/footstep-3.mp3', seed: false,
  },
  {
    id: 'earth3-step-4', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300), duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-3/footstep-4.mp3', seed: false,
  },
  // -- movement --
  {
    id: 'earth3-land', species: 'Landing thud', scientific: '',
    tone: 'soft jump landing',
    math: noiseMath(180, { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 0.43, pattern: { type: 'single' },
    volume: 0.6, context: 'land', source: 'recording',
    sample: '/sounds/earth-3/land-thud.mp3', seed: false,
  },
  // -- tour arrival (a landmark caption opens — tour stop reached
  //    or a plaque tapped; centred UI sound, no distance) --
  {
    id: 'earth3-tour-chime', species: 'Tour chime', scientific: '',
    tone: 'soft notify chime',
    math: toneMath(660, 990), duration: 1.19, pattern: { type: 'single' },
    volume: 0.6, context: 'chime', source: 'recording',
    sample: '/sounds/earth-3/tour-chime.mp3', seed: false,
  },
  // -- tile claim (centred UI sound) --
  {
    id: 'earth3-claim-chime', species: 'Claim confirm', scientific: '',
    tone: 'short confirm chime',
    math: toneMath(660, 990), duration: 1.1, pattern: { type: 'single' },
    volume: 0.6, context: 'claim', source: 'recording',
    sample: '/sounds/earth-3/claim-chime.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; a gentle
  //    breeze over the showcase, mastered hot, so the profile
  //    volume stays low) --
  {
    id: 'earth3-wind', species: 'Showcase breeze', scientific: '',
    tone: 'gentle breeze, soft and steady',
    math: noiseMath(600, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 12, pattern: { type: 'single' },
    volume: 0.25, context: 'wind', source: 'recording',
    sample: '/sounds/earth-3/ambient-breeze.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'earth3-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/earth-3/ui-tap.mp3', seed: false,
  },
];

export const EARTH3_AMBIENT_ID = 'earth3-wind';

export const EARTH3_FOOTSTEP_IDS = [
  'earth3-step-1',
  'earth3-step-2',
  'earth3-step-3',
  'earth3-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % EARTH3_FOOTSTEP_IDS.length + EARTH3_FOOTSTEP_IDS.length) % EARTH3_FOOTSTEP_IDS.length;
  return EARTH3_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const EARTH3_STEP_STRIDE = 2.3;
