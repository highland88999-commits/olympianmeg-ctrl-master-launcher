// lib/enyo/sounds.js
// ENYO sounds — the Enyo hook for the shared sound engine
// (Merlin, Dec 3, 2026).
//
// Enyo's own profiles (real recordings, not spreadsheet species) plus
// the small pure helpers the page needs to pick them. The page wires
// it up: createSoundEngine({ profiles: [...SEED_PROFILES,
// ...ENYO_SOUND_PROFILES] }), unlock on deploy, playSound at every
// event with the source and listener positions so the engine's
// distance falloff + stereo pan do the work. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Enyo menu): see ENYO_SOUND_CREDIT below.
// Files live in public/sounds/enyo/; the per-file source record is
// ~/workspace/enyo-sounds/sounds-src/MANIFEST.md.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m):
// gunfire carries across the arena, footsteps only nearby.

export const ENYO_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const SHOT_ENVELOPE = { attack: 0.005, decay: 0.08, sustain: 0.05, release: 0.2 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis). Noise bursts shaped like the old
// local synth's cracks, so a missing file still sounds like a shot.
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

export const ENYO_SOUND_PROFILES = [
  // -- player + bot gunfire (one profile per weapon; bots reuse them) --
  {
    id: 'enyo-rifle-shot', species: 'VK-7 Rifle shot', scientific: '',
    tone: 'single hard crack with a rolling echo',
    math: noiseMath(1600), duration: 2.47, pattern: { type: 'single' },
    volume: 0.9, context: 'shot', source: 'recording',
    sample: '/sounds/enyo/rifle-shot.mp3', seed: false,
  },
  {
    id: 'enyo-smg-shot', species: 'Hornet SMG shot', scientific: '',
    tone: 'rapid lighter crack',
    math: noiseMath(2400), duration: 0.18, pattern: { type: 'single' },
    volume: 0.75, context: 'shot', source: 'recording',
    sample: '/sounds/enyo/smg-shot.mp3', seed: false,
  },
  {
    id: 'enyo-marksman-shot', species: 'Longeye Marksman shot', scientific: '',
    tone: 'heavy long-range crack, echo rolls across a valley',
    math: noiseMath(900, { attack: 0.005, decay: 0.12, sustain: 0.05, release: 0.3 }),
    duration: 3.68, pattern: { type: 'single' },
    volume: 1.0, context: 'shot', source: 'recording',
    sample: '/sounds/enyo/marksman-shot.mp3', seed: false,
  },
  // -- reloads (one per weapon; the SMG reload is a pistol reload
  //    repurposed — shorter and snappier, reads as the lighter weapon) --
  {
    id: 'enyo-reload-rifle', species: 'VK-7 Rifle reload', scientific: '',
    tone: 'mag swapped, charging handle pulled',
    math: noiseMath(800, { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.2 }),
    duration: 2.2, pattern: { type: 'single' },
    volume: 0.5, context: 'reload', source: 'recording',
    sample: '/sounds/enyo/reload-rifle.mp3', seed: false,
  },
  {
    id: 'enyo-reload-smg', species: 'Hornet SMG reload', scientific: '',
    tone: 'mag out, fresh one slapped in, slide racked',
    math: noiseMath(1000, { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.2 }),
    duration: 1.47, pattern: { type: 'single' },
    volume: 0.5, context: 'reload', source: 'recording',
    sample: '/sounds/enyo/reload-smg.mp3', seed: false,
  },
  {
    id: 'enyo-reload-marksman', species: 'Longeye Marksman reload', scientific: '',
    tone: 'bolt up, back, forward, locked, shell ejected',
    math: noiseMath(700, { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.2 }),
    duration: 1.23, pattern: { type: 'single' },
    volume: 0.5, context: 'reload', source: 'recording',
    sample: '/sounds/enyo/reload-marksman.mp3', seed: false,
  },
  // -- weapon handling --
  {
    id: 'enyo-weapon-switch', species: 'Weapon switch', scientific: '',
    tone: 'rifle grabbed off a table, strap rattling, then readied',
    math: noiseMath(1200, { attack: 0.02, decay: 0.1, sustain: 0.5, release: 0.2 }),
    duration: 1.11, pattern: { type: 'single' },
    volume: 0.4, context: 'switch', source: 'recording',
    sample: '/sounds/enyo/weapon-switch.mp3', seed: false,
  },
  {
    id: 'enyo-empty-click', species: 'Empty trigger click', scientific: '',
    tone: 'trigger pulled on an empty gun',
    math: noiseMath(2000, { attack: 0.005, decay: 0.05, sustain: 0.2, release: 0.1 }),
    duration: 0.71, pattern: { type: 'single' },
    volume: 0.5, context: 'empty', source: 'recording',
    sample: '/sounds/enyo/empty-click.mp3', seed: false,
  },
  // -- hit / kill confirmation (centred UI sounds — played with null
  //    positions, so no distance applies) --
  {
    id: 'enyo-hitmarker', species: 'Hitmarker tick', scientific: '',
    tone: 'very short tick',
    math: toneMath(880, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.04, pattern: { type: 'single' },
    volume: 0.6, context: 'hit', source: 'recording',
    sample: '/sounds/enyo/hitmarker.mp3', seed: false,
  },
  {
    id: 'enyo-kill-confirm', species: 'Kill confirm chime', scientific: '',
    tone: 'short confirm chime',
    math: toneMath(660, 990, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 1.1, pattern: { type: 'single' },
    volume: 0.6, context: 'kill', source: 'recording',
    sample: '/sounds/enyo/kill-confirm.mp3', seed: false,
  },
  // -- footsteps (4 single steps sliced from one stone-steps
  //    recording; the page rotates through them) --
  {
    id: 'enyo-step-1', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.41, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/enyo/footstep-1.mp3', seed: false,
  },
  {
    id: 'enyo-step-2', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.4, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/enyo/footstep-2.mp3', seed: false,
  },
  {
    id: 'enyo-step-3', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.37, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/enyo/footstep-3.mp3', seed: false,
  },
  {
    id: 'enyo-step-4', species: 'Footstep', scientific: '',
    tone: 'single boot step on stone',
    math: noiseMath(300, { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 }),
    duration: 0.38, pattern: { type: 'single' },
    volume: 0.35, context: 'step', source: 'recording',
    sample: '/sounds/enyo/footstep-4.mp3', seed: false,
  },
  // -- movement --
  {
    id: 'enyo-land-thud', species: 'Landing thud', scientific: '',
    tone: 'soft jump landing',
    math: noiseMath(180, { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 0.43, pattern: { type: 'single' },
    volume: 0.6, context: 'land', source: 'recording',
    sample: '/sounds/enyo/land-thud.mp3', seed: false,
  },
  // -- ambient bed (looped by the engine's startLoop; mastered hot,
  //    so the profile volume stays low) --
  {
    id: 'enyo-wind', species: 'Arena wind', scientific: '',
    tone: 'gusts that rise and fall, soft whistle',
    math: noiseMath(600, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 12, pattern: { type: 'single' },
    volume: 0.25, context: 'wind', source: 'recording',
    sample: '/sounds/enyo/ambient-wind.mp3', seed: false,
  },
  // -- knife (Dec 4 PvP round): synthesized only — no recording exists
  //    for a blade swing, and the engine plays the math straight
  //    (source 'synthesized', no sample). The swing is a noise whoosh,
  //    the hit a low sine thud.
  {
    id: 'enyo-knife-swing', species: 'Knife swing', scientific: '',
    tone: 'fast whoosh as the blade cuts the air',
    math: noiseMath(1400, { attack: 0.02, decay: 0.12, sustain: 0.4, release: 0.1 }),
    duration: 0.25, pattern: { type: 'single' },
    volume: 0.6, context: 'swing', source: 'synthesized',
    sample: null, seed: false,
  },
  {
    id: 'enyo-knife-hit', species: 'Knife hit', scientific: '',
    tone: 'low thud as the blade connects',
    math: toneMath(90, null, { attack: 0.005, decay: 0.1, sustain: 0.4, release: 0.15 }),
    duration: 0.3, pattern: { type: 'single' },
    volume: 0.7, context: 'melee', source: 'synthesized',
    sample: null, seed: false,
  },
  // -- UI --
  {
    id: 'enyo-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/enyo/ui-tap.mp3', seed: false,
  },
];

export const ENYO_AMBIENT_ID = 'enyo-wind';

// Knife sound ids (synthesized — see the profiles above).
export const KNIFE_SWING_ID = 'enyo-knife-swing';
export const KNIFE_HIT_ID = 'enyo-knife-hit';

export const ENYO_FOOTSTEP_IDS = [
  'enyo-step-1',
  'enyo-step-2',
  'enyo-step-3',
  'enyo-step-4',
];

/** Shot profile for a weapon key ('rifle' | 'smg' | 'marksman' | 'knife').
 *  The knife's 'shot' is its swing — it has no gunfire. */
export function shotProfileId(weaponKey) {
  if (weaponKey === 'smg') return 'enyo-smg-shot';
  if (weaponKey === 'marksman') return 'enyo-marksman-shot';
  if (weaponKey === 'knife') return KNIFE_SWING_ID;
  return 'enyo-rifle-shot';
}

/** Reload profile for a weapon key. The knife never reloads (startReload
 *  is a no-op for melee); the swing id is returned so a stray call
 *  still resolves to a real profile instead of a rifle reload. */
export function reloadProfileId(weaponKey) {
  if (weaponKey === 'smg') return 'enyo-reload-smg';
  if (weaponKey === 'marksman') return 'enyo-reload-marksman';
  if (weaponKey === 'knife') return KNIFE_SWING_ID;
  return 'enyo-reload-rifle';
}

/** Footstep profile for a step counter — rotates 1..4 forever. */
export function stepProfileId(n) {
  const i = ((Math.trunc(n) || 0) % ENYO_FOOTSTEP_IDS.length + ENYO_FOOTSTEP_IDS.length) % ENYO_FOOTSTEP_IDS.length;
  return ENYO_FOOTSTEP_IDS[i];
}

/** Stride (metres) between footstep sounds. Player and bots share it. */
export const ENYO_STEP_STRIDE = 2.3;
