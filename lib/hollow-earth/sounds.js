// lib/hollow-earth/sounds.js
// HOLLOW EARTH sounds — the Hollow Earth hook for the shared sound engine
// (Merlin, Dec 4, 2026 — site-wide sounds round).
//
// Hollow Earth's own profiles (real recordings, not spreadsheet species)
// plus the small pure helpers the page needs to pick them. The page wires
// it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...HOLLOW_EARTH_SOUND_PROFILES, ...roarProfiles] }), unlock on entry,
// playSound at every event with the source and listener positions so the
// engine's distance falloff + stereo pan do the work. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Hollow Earth menu): see HOLLOW_EARTH_SOUND_CREDIT
// below. Files live in public/sounds/hollow-earth/; the per-file source
// record is ~/workspace/sitewide-sounds/sounds-src/MANIFEST-hollow-earth.md.
//
// Roars are SYNTH profiles built from behavior.js ROAR_TONES — one per
// monster, distinct by construction there — via synthRoarProfile() (the
// page passes ROAR_TONES in, so the tone table stays the single source of
// truth and this module never imports from app/). Two real roar recordings
// cover the dragons (dragon_roar) and every monster without its own tone
// (monster_roar, the generic fallback).
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// roars carry across the wilds, footsteps only nearby.

export const HOLLOW_EARTH_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const ROAR_ENVELOPE = { attack: 0.08, decay: 0.3, sustain: 0.6, release: 0.4 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Noise bursts shaped like the old
// local synth's cracks, so a missing file still sounds like the event.
function noiseMath(frequency, envelope = { attack: 0.005, decay: 0.08, sustain: 0.05, release: 0.2 }) {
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

// A roar's synth voice: the tone's own base frequency + waveform,
// falling to 60% over the call (the old playRoarTone shape), so a
// missing recording still roars in the monster's own voice.
function roarMath(baseHz, waveform, seconds) {
  return {
    frequency: baseHz,
    frequencyEnd: Math.max(20, baseHz * 0.6),
    harmonics: [{ multiple: 1, gain: 1 }],
    waveform,
    envelope: { ...ROAR_ENVELOPE, release: Math.min(0.6, Math.max(0.2, seconds * 0.2)) },
  };
}

export const HOLLOW_EARTH_SOUND_PROFILES = [
  // -- monster roars (real recordings; the per-monster synth roars
  //    are built by synthRoarProfile below, not listed here) --
  {
    id: 'hollow-earth-roar-generic', species: 'Monster roar', scientific: '',
    tone: 'deep generic monster roar',
    math: roarMath(70, 'sawtooth', 3.57), duration: 3.57, pattern: { type: 'single' },
    volume: 0.9, context: 'roar', source: 'recording',
    sample: '/sounds/hollow-earth/roar-generic.mp3', seed: false,
  },
  {
    id: 'hollow-earth-roar-dragon', species: 'Dragon roar', scientific: '',
    tone: 'thunder-crack dragon roar, rain-lashed fury',
    math: roarMath(132, 'sawtooth', 5.22), duration: 5.22, pattern: { type: 'single' },
    volume: 0.9, context: 'roar', source: 'recording',
    sample: '/sounds/hollow-earth/roar-dragon.mp3', seed: false,
  },
  // -- sanctuary portal travel --
  {
    id: 'hollow-earth-portal-whoosh', species: 'Portal whoosh', scientific: '',
    tone: 'magic whoosh as the portal carries the hunter out',
    math: noiseMath(1200, { attack: 0.02, decay: 0.2, sustain: 0.4, release: 0.3 }),
    duration: 1.47, pattern: { type: 'single' },
    volume: 0.6, context: 'portal', source: 'recording',
    sample: '/sounds/hollow-earth/portal-whoosh.mp3', seed: false,
  },
  // -- speeder (summon sting + driving loop) --
  {
    id: 'hollow-earth-speeder-summon', species: 'Speeder engine start', scientific: '',
    tone: 'ship engine spooling up as the craft materializes',
    math: noiseMath(240, { attack: 0.1, decay: 0.4, sustain: 0.6, release: 0.5 }),
    duration: 3.57, pattern: { type: 'single' },
    volume: 0.6, context: 'summon', source: 'recording',
    sample: '/sounds/hollow-earth/speeder-summon.mp3', seed: false,
  },
  {
    id: 'hollow-earth-speeder-loop', species: 'Speeder thruster loop', scientific: '',
    tone: 'steady thruster hum while driving',
    math: toneMath(90, null, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 3, pattern: { type: 'single' },
    volume: 0.35, context: 'loop', source: 'recording',
    sample: '/sounds/hollow-earth/speeder-loop.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one stone-steps
  //    recording; the page rotates through them) --
  {
    id: 'hollow-earth-step-1', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hollow-earth/footstep-1.mp3', seed: false,
  },
  {
    id: 'hollow-earth-step-2', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hollow-earth/footstep-2.mp3', seed: false,
  },
  {
    id: 'hollow-earth-step-3', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.37, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hollow-earth/footstep-3.mp3', seed: false,
  },
  {
    id: 'hollow-earth-step-4', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.38, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/hollow-earth/footstep-4.mp3', seed: false,
  },
  // -- sanctuary entry --
  {
    id: 'hollow-earth-sanctuary-chime', species: 'Sanctuary chime', scientific: '',
    tone: 'soft confirm chime on entering a sanctuary',
    math: toneMath(660, 990, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 0.88, pattern: { type: 'single' },
    volume: 0.5, context: 'chime', source: 'recording',
    sample: '/sounds/hollow-earth/sanctuary-chime.mp3', seed: false,
  },
  // -- elemental orb pickup --
  {
    id: 'hollow-earth-orb-pickup', species: 'Orb pickup', scientific: '',
    tone: 'bright crystal pickup chime',
    math: toneMath(880, 1320, { attack: 0.01, decay: 0.08, sustain: 0.6, release: 0.2 }),
    duration: 1.65, pattern: { type: 'single' },
    volume: 0.5, context: 'pickup', source: 'recording',
    sample: '/sounds/hollow-earth/orb-pickup.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; cave drips
  //    suit the inner sphere — the world is a cave the size of a planet) --
  {
    id: 'hollow-earth-ambient-cave', species: 'Cave drips', scientific: '',
    tone: 'water dripping in a vast cave, slow and hollow',
    math: noiseMath(600, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 16, pattern: { type: 'single' },
    volume: 0.25, context: 'ambient', source: 'recording',
    sample: '/sounds/hollow-earth/ambient-cave.mp3', seed: false,
  },
];

export const HOLLOW_EARTH_AMBIENT_ID = 'hollow-earth-ambient-cave';
export const HOLLOW_EARTH_SPEEDER_LOOP_ID = 'hollow-earth-speeder-loop';

export const HOLLOW_EARTH_FOOTSTEP_IDS = [
  'hollow-earth-step-1',
  'hollow-earth-step-2',
  'hollow-earth-step-3',
  'hollow-earth-step-4',
];

/**
 * A synthesized roar profile for one monster, from its behavior.js
 * tone ({ baseHz, waveform, seconds, character }). The page builds
 * one per ROAR_TONES key plus Ghorrum's laugh — the tone table stays
 * the single source of truth, and the engine synthesizes the roar in
 * the monster's own voice (no recording exists for most monsters).
 */
export function synthRoarProfile(id, key, tone) {
  const t = tone || {};
  return {
    id,
    species: `Monster roar — ${key}`,
    scientific: '',
    tone: t.character || 'monster roar',
    math: roarMath(t.baseHz || 70, t.waveform || 'sawtooth', t.seconds || 1.4),
    duration: t.seconds || 1.4,
    pattern: { type: 'single' },
    volume: 0.85,
    context: 'roar',
    source: 'synthesized',
    sample: null,
    seed: false,
  };
}

/**
 * Roar profile for a spotted monster: dragons get the real dragon
 * recording, a monster with its own ROAR_TONES entry gets its synth
 * roar, everything else falls back to the generic roar recording.
 * knownKeys is Object.keys(ROAR_TONES) from the page.
 */
export function roarProfileId(key, knownKeys) {
  if (key && String(key).includes('dragon')) return 'hollow-earth-roar-dragon';
  const list = Array.isArray(knownKeys) ? knownKeys : [];
  if (key && list.includes(key)) return `hollow-earth-roar-${key}`;
  return 'hollow-earth-roar-generic';
}

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % HOLLOW_EARTH_FOOTSTEP_IDS.length + HOLLOW_EARTH_FOOTSTEP_IDS.length) % HOLLOW_EARTH_FOOTSTEP_IDS.length;
  return HOLLOW_EARTH_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. */
export const HOLLOW_EARTH_STEP_STRIDE = 2.3;
