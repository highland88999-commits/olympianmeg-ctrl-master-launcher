// lib/earth2/sounds.js
// EARTH 2 sounds — the Earth 2 hook for the shared sound engine
// (site-wide sounds round, Dec 4, 2026).
//
// Earth 2's own profiles (real recordings, not spreadsheet species)
// plus the small pure helpers the page needs to pick them. The page
// wires it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...EARTH2_SOUND_PROFILES] }), unlock on the first gesture,
// playSound at every event with the source and listener positions
// so the engine's distance falloff + stereo pan do the work. The
// world component (components/earth2/Earth2World.jsx) reports its
// events as one-line window CustomEvents ('olympus:earth2:*') and
// the page plays them through the engine. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Earth 2 menu): see EARTH2_SOUND_CREDIT below.
// Files live in public/sounds/earth-2/; the per-file source record
// is ~/workspace/sitewide-sounds/sounds-src/MANIFEST-earth-2.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// a dino roar carries across the plain, footsteps only nearby.
// The ocean bed is mastered hot, so the profile volume stays low.
//
// NOTE: Earth 2 also keeps its older local synth (lib/earth2/sfx.js
// — boat splashes, gunplay shots, impacts). This file does NOT
// re-wire those events: one sound per event, no doubling.

export const EARTH2_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const ROAR_ENVELOPE = { attack: 0.05, decay: 0.4, sustain: 0.6, release: 0.8 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Noise bursts shaped like the old
// local synth's cracks, so a missing file still sounds like the event.
function noiseMath(frequency, envelope = ROAR_ENVELOPE) {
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

export const EARTH2_SOUND_PROFILES = [
  // -- predator roar (a predator spots the walker and starts a chase) --
  {
    id: 'earth2-dino-roar', species: 'Predator roar', scientific: '',
    tone: 'deep dragon roar, rises then falls away',
    math: noiseMath(220, ROAR_ENVELOPE), duration: 4.5, pattern: { type: 'single' },
    volume: 0.9, context: 'roar', source: 'recording',
    sample: '/sounds/earth-2/dino-roar.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one grass-steps
  //    recording; the page rotates through them) --
  {
    id: 'earth2-step-1', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.3, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-2/footstep-1.mp3', seed: false,
  },
  {
    id: 'earth2-step-2', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.3, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-2/footstep-2.mp3', seed: false,
  },
  {
    id: 'earth2-step-3', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.29, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-2/footstep-3.mp3', seed: false,
  },
  {
    id: 'earth2-step-4', species: 'Footstep', scientific: '',
    tone: 'single step on grass',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.27, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/earth-2/footstep-4.mp3', seed: false,
  },
  // -- aether shard collected (walk through a shard; +1 aether) --
  {
    id: 'earth2-shard', species: 'Shard collect', scientific: '',
    tone: 'bright gem pickup chime',
    math: toneMath(880, 1320, { attack: 0.01, decay: 0.1, sustain: 0.6, release: 0.3 }),
    duration: 1.08, pattern: { type: 'single' },
    volume: 0.6, context: 'collect', source: 'recording',
    sample: '/sounds/earth-2/shard-collect.mp3', seed: false,
  },
  // -- kinetic grapple (hook thrown, then the metal catch on attach) --
  {
    id: 'earth2-grapple-throw', species: 'Grapple throw', scientific: '',
    tone: 'fast whoosh as the hook flies',
    math: noiseMath(1400, { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.6, context: 'grapple', source: 'recording',
    sample: '/sounds/earth-2/grapple-throw.mp3', seed: false,
  },
  {
    id: 'earth2-grapple-attach', species: 'Grapple attach', scientific: '',
    tone: 'metal clang as the hook catches',
    math: noiseMath(900, { attack: 0.005, decay: 0.1, sustain: 0.4, release: 0.3 }),
    duration: 1.6, pattern: { type: 'single' },
    volume: 0.7, context: 'grapple', source: 'recording',
    sample: '/sounds/earth-2/grapple-attach.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; mastered hot,
  //    so the profile volume stays low) --
  {
    id: 'earth2-ocean', species: 'Ocean waves', scientific: '',
    tone: 'waves rolling on the shore, 18 s loop',
    math: noiseMath(500, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 18, pattern: { type: 'single' },
    volume: 0.25, context: 'ocean', source: 'recording',
    sample: '/sounds/earth-2/ocean-waves.mp3', seed: false,
  },
  // -- parcel bought (the title lands) --
  {
    id: 'earth2-parcel', species: 'Parcel bought', scientific: '',
    tone: 'bright coin chime',
    math: toneMath(990, 1480, { attack: 0.01, decay: 0.1, sustain: 0.6, release: 0.3 }),
    duration: 0.66, pattern: { type: 'single' },
    volume: 0.6, context: 'buy', source: 'recording',
    sample: '/sounds/earth-2/parcel-bought.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'earth2-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/earth-2/ui-tap.mp3', seed: false,
  },
];

export const EARTH2_AMBIENT_ID = 'earth2-ocean';

export const EARTH2_FOOTSTEP_IDS = [
  'earth2-step-1',
  'earth2-step-2',
  'earth2-step-3',
  'earth2-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % EARTH2_FOOTSTEP_IDS.length + EARTH2_FOOTSTEP_IDS.length) % EARTH2_FOOTSTEP_IDS.length;
  return EARTH2_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const EARTH2_STEP_STRIDE = 2.3;
