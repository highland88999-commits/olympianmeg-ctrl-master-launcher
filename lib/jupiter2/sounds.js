// lib/jupiter2/sounds.js
// JUPITER 2 sounds — the Jupiter 2 hook for the shared sound engine
// (Merlin, Dec 4, 2026 — site-wide sounds round).
//
// Jupiter 2's own profiles (real recordings, not spreadsheet
// species) plus the small pure helpers the page needs to pick them.
// The page wires it up: createSoundEngine({ profiles:
// [...SEED_PROFILES, ...JUPITER2_SOUND_PROFILES] }), unlock on the
// first gesture, playSound at every event with the source and
// listener positions so the engine's distance falloff + stereo pan
// do the work. Pure logic here (no AudioContext) so node tests can
// assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Jupiter 2 footer): see JUPITER2_SOUND_CREDIT.
// Files live in public/sounds/jupiter-2/; the per-file source record
// is ~/workspace/sitewide-sounds/sounds-src/MANIFEST-mars2-jupiter2-moon.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// thunder and monster roars carry across the deck, footsteps only
// nearby.

export const JUPITER2_SOUND_CREDIT =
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

export const JUPITER2_SOUND_PROFILES = [
  // -- ambient bed (looped by the engine's startLoop; centred) --
  {
    id: 'jupiter2-storm', species: 'Thunderstorm', scientific: '',
    tone: 'steady rain with thunder rolling in now and then',
    math: noiseMath(600, WIND_ENVELOPE), duration: 24, pattern: { type: 'single' },
    volume: 0.25, context: 'storm', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-storm.mp3', seed: false,
  },
  // -- lightning (played at the strike's position, so near strikes
  //    are loud and far ones roll quiet) --
  {
    id: 'jupiter2-thunder', species: 'Thunder', scientific: '',
    tone: 'a lightning strike right overhead: sharp crack, huge rumble',
    math: noiseMath(120, { attack: 0.05, decay: 0.4, sustain: 0.7, release: 1.2 }),
    duration: 7.43, pattern: { type: 'single' },
    volume: 0.8, context: 'thunder', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-thunder.mp3', seed: false,
  },
  {
    id: 'jupiter2-thunder-far', species: 'Distant thunder', scientific: '',
    tone: 'thunder rolling far away across the sky',
    math: noiseMath(100, { attack: 0.1, decay: 0.5, sustain: 0.7, release: 1.2 }),
    duration: 8.53, pattern: { type: 'single' },
    volume: 0.45, context: 'thunder', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-thunder-far.mp3', seed: false,
  },
  // -- speeder (loop while riding) --
  {
    id: 'jupiter2-speeder', species: 'Speeder engine', scientific: '',
    tone: 'thruster hum of the landspeeder',
    math: toneMath(110, null, WIND_ENVELOPE), duration: 3, pattern: { type: 'single' },
    volume: 0.45, context: 'engine', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-speeder.mp3', seed: false,
  },
  // -- creatures (played at the creature's position) --
  {
    id: 'jupiter2-bat', species: 'Demobat', scientific: '',
    tone: 'high bat squeaks from the upper storm',
    math: toneMath(1800, 2400, { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.2 }),
    duration: 2.39, pattern: { type: 'single' },
    volume: 0.5, context: 'screech', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-bat.mp3', seed: false,
  },
  {
    id: 'jupiter2-monster', species: 'Lightning monster', scientific: '',
    tone: 'deep roar — a lightning monster drinking the storm charge',
    math: {
      frequency: 65, frequencyEnd: 45,
      harmonics: [{ multiple: 1, gain: 1 }, { multiple: 2, gain: 0.6 }, { multiple: 3, gain: 0.3 }],
      waveform: 'sawtooth',
      envelope: { attack: 0.1, decay: 0.3, sustain: 0.8, release: 0.5 },
    },
    duration: 3.57, pattern: { type: 'single' },
    volume: 0.9, context: 'roar', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-monster.mp3', seed: false,
  },
  // -- footsteps (4 slices from one metal-steps recording; the
  //    page rotates through them) --
  {
    id: 'jupiter2-step-1', species: 'Footstep', scientific: '',
    tone: 'single boot step on the metal cloud deck',
    math: noiseMath(400, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.42, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-step-1.mp3', seed: false,
  },
  {
    id: 'jupiter2-step-2', species: 'Footstep', scientific: '',
    tone: 'single boot step on the metal cloud deck',
    math: noiseMath(400, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.45, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-step-2.mp3', seed: false,
  },
  {
    id: 'jupiter2-step-3', species: 'Footstep', scientific: '',
    tone: 'single boot step on the metal cloud deck',
    math: noiseMath(400, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.48, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-step-3.mp3', seed: false,
  },
  {
    id: 'jupiter2-step-4', species: 'Footstep', scientific: '',
    tone: 'single boot step on the metal cloud deck',
    math: noiseMath(400, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.49, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-step-4.mp3', seed: false,
  },
  // -- the oblivion lever (warning + confirm: the pull arms it) --
  {
    id: 'jupiter2-oblivion', species: 'Oblivion lever', scientific: '',
    tone: 'power surge — the green lever arming',
    math: toneMath(200, 1200, { attack: 0.05, decay: 0.3, sustain: 0.6, release: 0.4 }),
    duration: 2.2, pattern: { type: 'single' },
    volume: 0.7, context: 'lever', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-oblivion.mp3', seed: false,
  },
  // -- the blaster (speeder shot + on-foot attack: a lightning bolt) --
  {
    id: 'jupiter2-blaster', species: 'Blaster bolt', scientific: '',
    tone: 'crackling lightning-gun discharge',
    math: noiseMath(900, { attack: 0.005, decay: 0.1, sustain: 0.2, release: 0.15 }),
    duration: 1.27, pattern: { type: 'single' },
    volume: 0.7, context: 'shot', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-blaster.mp3', seed: false,
  },
  // -- elemental orb collected --
  {
    id: 'jupiter2-collect', species: 'Orb pickup', scientific: '',
    tone: 'bright coin chime when an elemental orb is collected',
    math: toneMath(880, 1320, { attack: 0.005, decay: 0.08, sustain: 0.4, release: 0.15 }),
    duration: 0.49, pattern: { type: 'single' },
    volume: 0.6, context: 'pickup', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-collect.mp3', seed: false,
  },
  // -- jump --
  {
    id: 'jupiter2-jump', species: 'Jump', scientific: '',
    tone: 'quick whoosh as the walker jumps',
    math: noiseMath(500, { attack: 0.01, decay: 0.08, sustain: 0.3, release: 0.1 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.5, context: 'jump', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-jump.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'jupiter2-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/jupiter-2/jupiter2-ui-tap.mp3', seed: false,
  },
];

export const JUPITER2_AMBIENT_ID = 'jupiter2-storm';

export const JUPITER2_FOOTSTEP_IDS = [
  'jupiter2-step-1',
  'jupiter2-step-2',
  'jupiter2-step-3',
  'jupiter2-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % JUPITER2_FOOTSTEP_IDS.length + JUPITER2_FOOTSTEP_IDS.length) % JUPITER2_FOOTSTEP_IDS.length;
  return JUPITER2_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const JUPITER2_STEP_STRIDE = 2.3;
