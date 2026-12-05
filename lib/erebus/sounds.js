// lib/erebus/sounds.js
// EREBUS sounds — the Erebus hook for the shared sound engine
// (Merlin, Dec 4, 2026).
//
// Erebus's own profiles (real recordings, not spreadsheet species) plus
// the small pure helpers the page needs. The page wires it up:
// createSoundEngine({ profiles: [...SEED_PROFILES,
// ...EREBUS_SOUND_PROFILES] }), unlock on the first gesture, playSound
// at every event with the source and listener positions so the engine's
// distance falloff + stereo pan do the work. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Erebus atlas footer): see EREBUS_SOUND_CREDIT below.
// Files live in public/sounds/erebus/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-void.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// the portal jump carries across the void, the UI tap only nearby.
// The void drone is the air, not an object — it loops centred.

export const EREBUS_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const WHOOSH_ENVELOPE = { attack: 0.02, decay: 0.12, sustain: 0.4, release: 0.3 };
const THUD_ENVELOPE = { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Noise bursts shaped like the old
// local synth's thuds, so a missing file still sounds like the event.
function noiseMath(frequency, envelope = THUD_ENVELOPE) {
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

export const EREBUS_SOUND_PROFILES = [
  // -- ambient bed (looped by the engine's startLoop; the void's own
  //    drone — a deep-space room tone, mastered hot, so the profile
  //    volume stays low) --
  {
    id: 'erebus-void', species: 'Void drone', scientific: '',
    tone: 'low deep-space drone, slow and endless',
    math: toneMath(55, null, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 16, pattern: { type: 'single' },
    volume: 0.3, context: 'void', source: 'recording',
    sample: '/sounds/erebus/ambient-void.mp3', seed: false,
  },
  // -- jumping between universes (the portal ring, or the PORTAL orb) --
  {
    id: 'erebus-portal', species: 'Universe jump', scientific: '',
    tone: 'hyperspace rush that resolves as you arrive',
    math: noiseMath(900, WHOOSH_ENVELOPE),
    duration: 3.78, pattern: { type: 'single' },
    volume: 0.8, context: 'jump', source: 'recording',
    sample: '/sounds/erebus/portal.mp3', seed: false,
  },
  // -- gold bar collected (riding close to a bar) --
  {
    id: 'erebus-bar-pickup', species: 'Gold bar pickup', scientific: '',
    tone: 'bright gem chime',
    math: toneMath(880, 1320, { attack: 0.01, decay: 0.08, sustain: 0.6, release: 0.2 }),
    duration: 1.08, pattern: { type: 'single' },
    volume: 0.7, context: 'pickup', source: 'recording',
    sample: '/sounds/erebus/bar-pickup.mp3', seed: false,
  },
  // -- bike boost (rising edge only — the page's BikeRig fires it once
  //    as the boost engages, never while held) --
  {
    id: 'erebus-boost', species: 'Bike boost', scientific: '',
    tone: 'thruster burst, rising',
    math: noiseMath(1200, WHOOSH_ENVELOPE),
    duration: 2.24, pattern: { type: 'single' },
    volume: 0.7, context: 'boost', source: 'recording',
    sample: '/sounds/erebus/boost.mp3', seed: false,
  },
  // -- bouncing off a planet, moon or asteroid (throttled in the scene) --
  {
    id: 'erebus-bump', species: 'Collision bump', scientific: '',
    tone: 'hard stone thud',
    math: noiseMath(180, THUD_ENVELOPE),
    duration: 0.82, pattern: { type: 'single' },
    volume: 0.7, context: 'bump', source: 'recording',
    sample: '/sounds/erebus/bump.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'erebus-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/erebus/ui-tap.mp3', seed: false,
  },
];

export const EREBUS_AMBIENT_ID = 'erebus-void';
