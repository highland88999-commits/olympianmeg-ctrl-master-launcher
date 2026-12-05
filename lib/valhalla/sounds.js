// lib/valhalla/sounds.js
// VALHALLA sounds — the Valhalla hook for the shared sound engine
// (Merlin, Dec 4, 2026).
//
// Valhalla's own profiles (real recordings, not spreadsheet species)
// plus the small pure helpers the page needs to pick them. The page wires
// it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...VALHALLA_SOUND_PROFILES] }), unlock on the first gesture, playSound at
// every event with the source and listener positions so the engine's
// distance falloff + stereo pan do the work. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Valhalla HUD): see VALHALLA_SOUND_CREDIT below.
// Files live in public/sounds/valhalla/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-mythic.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// a sword clash carries across the Training Grounds, footsteps only nearby.

export const VALHALLA_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const CLASH_ENVELOPE = { attack: 0.005, decay: 0.1, sustain: 0.3, release: 0.3 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Bright metallic clashes, so a
// missing file still sounds like the hall.
function noiseMath(frequency, envelope = CLASH_ENVELOPE) {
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

export const VALHALLA_SOUND_PROFILES = [
  // -- entering the Training Grounds: warriors at their blades --
  {
    id: 'valhalla-sword-clash', species: 'Sword clash', scientific: '',
    tone: 'steel on steel, bright clash',
    math: noiseMath(2400), duration: 1.68, pattern: { type: 'single' },
    volume: 0.7, context: 'clash', source: 'recording',
    sample: '/sounds/valhalla/sword-clash.mp3', seed: false,
  },
  // -- entering the Feasting Field: the tables are full --
  {
    id: 'valhalla-feast', species: 'Feast bite', scientific: '',
    tone: 'a hearty crunch at the long table',
    math: noiseMath(800, { attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.2 }),
    duration: 1.22, pattern: { type: 'single' },
    volume: 0.5, context: 'feast', source: 'recording',
    sample: '/sounds/valhalla/feast.mp3', seed: false,
  },
  // -- walking through a glowing arch, or dropping through the
  //    floor to the Land of the Dead --
  {
    id: 'valhalla-portal', species: 'Portal whoosh', scientific: '',
    tone: 'magic whoosh, the world turning over',
    math: toneMath(660, 1320, { attack: 0.02, decay: 0.2, sustain: 0.5, release: 0.4 }),
    duration: 1.47, pattern: { type: 'single' },
    volume: 0.6, context: 'portal', source: 'recording',
    sample: '/sounds/valhalla/portal.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one stone-steps
  //    recording; the page rotates through them) --
  {
    id: 'valhalla-step-1', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/valhalla/footstep-1.mp3', seed: false,
  },
  {
    id: 'valhalla-step-2', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/valhalla/footstep-2.mp3', seed: false,
  },
  {
    id: 'valhalla-step-3', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.37, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/valhalla/footstep-3.mp3', seed: false,
  },
  {
    id: 'valhalla-step-4', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.38, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/valhalla/footstep-4.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; the hearth
  //    fire of the Great Hall, which never goes out) --
  {
    id: 'valhalla-hearth', species: 'Hearth fire', scientific: '',
    tone: 'fireplace crackle, warm and steady',
    math: noiseMath(500, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 12, pattern: { type: 'single' },
    volume: 0.25, context: 'hearth', source: 'recording',
    sample: '/sounds/valhalla/ambient-hearth.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'valhalla-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/valhalla/ui-tap.mp3', seed: false,
  },
];

export const VALHALLA_AMBIENT_ID = 'valhalla-hearth';

export const VALHALLA_FOOTSTEP_IDS = [
  'valhalla-step-1',
  'valhalla-step-2',
  'valhalla-step-3',
  'valhalla-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % VALHALLA_FOOTSTEP_IDS.length + VALHALLA_FOOTSTEP_IDS.length) % VALHALLA_FOOTSTEP_IDS.length;
  return VALHALLA_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const VALHALLA_STEP_STRIDE = 2.3;
