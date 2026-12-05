// lib/middleearth/sounds.js
// MIDDLE-EARTH sounds — the Middle-earth hook for the shared sound engine
// (Merlin, Dec 4, 2026).
//
// Middle-earth's own profiles (real recordings, not spreadsheet species)
// plus the small pure helpers the page needs to pick them. The page wires
// it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...MIDDLEEARTH_SOUND_PROFILES] }), unlock on zone entry, playSound at
// every event with the source and listener positions so the engine's
// distance falloff + stereo pan do the work. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Middle-earth menu): see MIDDLEEARTH_SOUND_CREDIT below.
// Files live in public/sounds/middle-earth/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-mythic.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// a dragon's roar carries across the pod, footsteps only nearby.

export const MIDDLEEARTH_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const SWING_ENVELOPE = { attack: 0.005, decay: 0.08, sustain: 0.05, release: 0.2 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Noise bursts shaped like a blade
// whoosh, so a missing file still sounds like a swing.
function noiseMath(frequency, envelope = SWING_ENVELOPE) {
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

export const MIDDLEEARTH_SOUND_PROFILES = [
  // -- the hunt: blade swing on every strike --
  {
    id: 'middleearth-sword-swing', species: 'Sword swing', scientific: '',
    tone: 'light blade swing, air cut',
    math: noiseMath(1800), duration: 0.6, pattern: { type: 'single' },
    volume: 0.7, context: 'swing', source: 'recording',
    sample: '/sounds/middle-earth/sword-swing.mp3', seed: false,
  },
  // -- a kill: the thing that fell --
  {
    id: 'middleearth-kill', species: 'Orc death', scientific: '',
    tone: 'creature death cry',
    math: noiseMath(400, { attack: 0.02, decay: 0.3, sustain: 0.4, release: 0.4 }),
    duration: 4.16, pattern: { type: 'single' },
    volume: 0.7, context: 'kill', source: 'recording',
    sample: '/sounds/middle-earth/kill.mp3', seed: false,
  },
  // -- a dragon falls, a boss falls: the roar carries --
  {
    id: 'middleearth-dragon-roar', species: 'Dragon roar', scientific: '',
    tone: 'deep dragon roar, long and loud',
    math: noiseMath(250, { attack: 0.05, decay: 0.4, sustain: 0.5, release: 0.6 }),
    duration: 5.22, pattern: { type: 'single' },
    volume: 0.9, context: 'roar', source: 'recording',
    sample: '/sounds/middle-earth/dragon-roar.mp3', seed: false,
  },
  // -- door teleports + the training portal: the step between places --
  {
    id: 'middleearth-portal', species: 'Portal step', scientific: '',
    tone: 'magic teleport shimmer',
    math: toneMath(880, 1760, { attack: 0.02, decay: 0.2, sustain: 0.5, release: 0.4 }),
    duration: 1.8, pattern: { type: 'single' },
    volume: 0.6, context: 'portal', source: 'recording',
    sample: '/sounds/middle-earth/portal.mp3', seed: false,
  },
  // -- a mission done: the beat chime --
  {
    id: 'middleearth-mission-complete', species: 'Mission complete', scientific: '',
    tone: 'short confirm chime',
    math: toneMath(660, 990, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 1.1, pattern: { type: 'single' },
    volume: 0.6, context: 'complete', source: 'recording',
    sample: '/sounds/middle-earth/mission-complete.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one grass-steps
  //    recording; the page rotates through them) --
  {
    id: 'middleearth-step-1', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/middle-earth/footstep-1.mp3', seed: false,
  },
  {
    id: 'middleearth-step-2', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/middle-earth/footstep-2.mp3', seed: false,
  },
  {
    id: 'middleearth-step-3', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/middle-earth/footstep-3.mp3', seed: false,
  },
  {
    id: 'middleearth-step-4', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/middle-earth/footstep-4.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; the wild
  //    at night — crickets and wind under the hunt) --
  {
    id: 'middleearth-forest', species: 'Forest night', scientific: '',
    tone: 'night forest, crickets and soft wind',
    math: noiseMath(600, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 16, pattern: { type: 'single' },
    volume: 0.25, context: 'wind', source: 'recording',
    sample: '/sounds/middle-earth/ambient-forest.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'middleearth-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/middle-earth/ui-tap.mp3', seed: false,
  },
];

export const MIDDLEEARTH_AMBIENT_ID = 'middleearth-forest';

export const MIDDLEEARTH_FOOTSTEP_IDS = [
  'middleearth-step-1',
  'middleearth-step-2',
  'middleearth-step-3',
  'middleearth-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % MIDDLEEARTH_FOOTSTEP_IDS.length + MIDDLEEARTH_FOOTSTEP_IDS.length) % MIDDLEEARTH_FOOTSTEP_IDS.length;
  return MIDDLEEARTH_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const MIDDLEEARTH_STEP_STRIDE = 2.3;
