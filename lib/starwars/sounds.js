// lib/starwars/sounds.js
// STAR WARS sounds — the Star Wars hook for the shared sound engine
// (Merlin, Dec 4, 2026).
//
// Star Wars's own profiles (real recordings, not spreadsheet species).
// The page wires it up: createSoundEngine({ profiles:
// [...SEED_PROFILES, ...STARWARS_SOUND_PROFILES] }), unlock on the
// first gesture, playSound at every event with the source and listener
// positions so the engine's distance falloff + stereo pan do the work.
// Pure logic here (no AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Star Wars menu): see STARWARS_SOUND_CREDIT below.
// Files live in public/sounds/star-wars/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-void.md.
//
// Deliberately NOT covered here: lightsabers. A saber already has its
// own dedicated synth in app/star-wars/characters.js (ignite sweep +
// proximity hum, gesture-gated) — a one-shot recording cannot replace
// a continuous proximity hum, so that stays untouched.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// the hyperspace jump carries, the UI tap only nearby. The bridge
// tone is the air, not an object — it loops centred.

export const STARWARS_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const WHOOSH_ENVELOPE = { attack: 0.02, decay: 0.12, sustain: 0.4, release: 0.3 };
const ENGINE_ENVELOPE = { attack: 0.05, decay: 0.2, sustain: 0.6, release: 0.3 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis).
function noiseMath(frequency, envelope = ENGINE_ENVELOPE) {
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

export const STARWARS_SOUND_PROFILES = [
  // -- ambient bed (looped by the engine's startLoop once the zone
  //    intro is dismissed — a command-bridge room tone, mastered hot,
  //    so the profile volume stays low) --
  {
    id: 'starwars-ambient', species: 'Bridge tone', scientific: '',
    tone: 'low starship bridge hum',
    math: toneMath(55, null, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 12, pattern: { type: 'single' },
    volume: 0.3, context: 'ambient', source: 'recording',
    sample: '/sounds/star-wars/ambient.mp3', seed: false,
  },
  // -- travelling to a planet from the galaxy map --
  {
    id: 'starwars-jump', species: 'Hyperspace jump', scientific: '',
    tone: 'hyperspace rush that resolves as you arrive',
    math: noiseMath(900, WHOOSH_ENVELOPE),
    duration: 3.78, pattern: { type: 'single' },
    volume: 0.8, context: 'jump', source: 'recording',
    sample: '/sounds/star-wars/jump.mp3', seed: false,
  },
  // -- mounting a landspeeder or podracer (summon mounts through this too) --
  {
    id: 'starwars-mount', species: 'Vehicle engine start', scientific: '',
    tone: 'engine turning over and catching',
    math: noiseMath(400, ENGINE_ENVELOPE),
    duration: 3.57, pattern: { type: 'single' },
    volume: 0.7, context: 'mount', source: 'recording',
    sample: '/sounds/star-wars/mount.mp3', seed: false,
  },
  // -- mission checkpoint reached (a beat ring turns green) --
  {
    id: 'starwars-checkpoint', species: 'Checkpoint chime', scientific: '',
    tone: 'short confirm chime',
    math: toneMath(660, 990, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 1.1, pattern: { type: 'single' },
    volume: 0.6, context: 'checkpoint', source: 'recording',
    sample: '/sounds/star-wars/checkpoint.mp3', seed: false,
  },
  // -- mission / beat complete (the finish overlay opens) --
  {
    id: 'starwars-mission-complete', species: 'Mission complete', scientific: '',
    tone: 'bright success triad',
    math: toneMath(523, 784, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 1.13, pattern: { type: 'single' },
    volume: 0.7, context: 'complete', source: 'recording',
    sample: '/sounds/star-wars/mission-complete.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'starwars-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/star-wars/ui-tap.mp3', seed: false,
  },
];

export const STARWARS_AMBIENT_ID = 'starwars-ambient';
