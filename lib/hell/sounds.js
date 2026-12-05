// lib/hell/sounds.js
// HELL sounds — the Hell hook for the shared sound engine
// (Merlin, Dec 4, 2026).
//
// Hell's own profiles (real recordings, not spreadsheet species)
// plus the small pure helpers the page needs to pick them. The page wires
// it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...HELL_SOUND_PROFILES] }), unlock on the first gesture, playSound at
// every event with the source and listener positions so the engine's
// distance falloff + stereo pan do the work. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Hell HUD): see HELL_SOUND_CREDIT below.
// Files live in public/sounds/hell/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-mythic.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// the forge whoosh carries across the Lake of Fire, footsteps only nearby.

export const HELL_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const FIRE_ENVELOPE = { attack: 0.02, decay: 0.2, sustain: 0.5, release: 0.4 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Fire-shaped noise, so a missing
// file still sounds like the pit.
function noiseMath(frequency, envelope = FIRE_ENVELOPE) {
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

export const HELL_SOUND_PROFILES = [
  // -- the forge: a soul cast into the fire at the Lake of Fire --
  {
    id: 'hell-forge', species: 'Forge whoosh', scientific: '',
    tone: 'fire whoosh, the flame taking',
    math: noiseMath(900), duration: 1.73, pattern: { type: 'single' },
    volume: 0.8, context: 'forge', source: 'recording',
    sample: '/sounds/hell/forge.mp3', seed: false,
  },
  // -- the ferry: Charon carries the walker across the Phlegethon --
  {
    id: 'hell-ferry', species: 'Ferry crossing', scientific: '',
    tone: 'big splash, the boat pushing off',
    math: noiseMath(300, { attack: 0.02, decay: 0.2, sustain: 0.4, release: 0.3 }),
    duration: 2.46, pattern: { type: 'single' },
    volume: 0.6, context: 'ferry', source: 'recording',
    sample: '/sounds/hell/ferry.mp3', seed: false,
  },
  // -- a guided soul reaches the river bank and rests --
  {
    id: 'hell-soul-rest', species: 'Soul at rest', scientific: '',
    tone: 'holy shimmer, the shade letting go',
    math: toneMath(880, 1320, { attack: 0.05, decay: 0.3, sustain: 0.7, release: 0.5 }),
    duration: 3.85, pattern: { type: 'single' },
    volume: 0.6, context: 'soul', source: 'recording',
    sample: '/sounds/hell/soul-rest.mp3', seed: false,
  },
  // -- the chain burns the walker to ash: waking in the Lake of Fire --
  {
    id: 'hell-dread', species: 'Dread rise', scientific: '',
    tone: 'rising dread, the burn coming',
    math: noiseMath(150, { attack: 0.3, decay: 0.5, sustain: 0.6, release: 0.6 }),
    duration: 4.01, pattern: { type: 'single' },
    volume: 0.7, context: 'dread', source: 'recording',
    sample: '/sounds/hell/dread.mp3', seed: false,
  },
  // -- walking through a glowing arch, falling through the Anti-Life
  //    disc, or dropping through the floor to the Land of the Dead --
  {
    id: 'hell-portal', species: 'Portal whoosh', scientific: '',
    tone: 'magic whoosh, the world turning over',
    math: toneMath(660, 1320, { attack: 0.02, decay: 0.2, sustain: 0.5, release: 0.4 }),
    duration: 1.47, pattern: { type: 'single' },
    volume: 0.6, context: 'portal', source: 'recording',
    sample: '/sounds/hell/portal.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one stone-steps
  //    recording; the page rotates through them) --
  {
    id: 'hell-step-1', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hell/footstep-1.mp3', seed: false,
  },
  {
    id: 'hell-step-2', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hell/footstep-2.mp3', seed: false,
  },
  {
    id: 'hell-step-3', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.37, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hell/footstep-3.mp3', seed: false,
  },
  {
    id: 'hell-step-4', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.38, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hell/footstep-4.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; lava
  //    bubbling under everything — the pit never sleeps) --
  {
    id: 'hell-lava', species: 'Lava bed', scientific: '',
    tone: 'lava bubbling, slow and heavy',
    math: noiseMath(200, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 10, pattern: { type: 'single' },
    volume: 0.3, context: 'lava', source: 'recording',
    sample: '/sounds/hell/ambient-lava.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'hell-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/hell/ui-tap.mp3', seed: false,
  },
];

export const HELL_AMBIENT_ID = 'hell-lava';

export const HELL_FOOTSTEP_IDS = [
  'hell-step-1',
  'hell-step-2',
  'hell-step-3',
  'hell-step-4',
];

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % HELL_FOOTSTEP_IDS.length + HELL_FOOTSTEP_IDS.length) % HELL_FOOTSTEP_IDS.length;
  return HELL_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const HELL_STEP_STRIDE = 2.3;
