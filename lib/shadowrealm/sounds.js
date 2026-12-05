// lib/shadowrealm/sounds.js
// SHADOW REALM sounds — the Shadow Realm hook for the shared sound engine
// (Merlin, Dec 4, 2026).
//
// Shadow Realm's own profiles (real recordings, not spreadsheet species).
// The page wires it up: createSoundEngine({ profiles:
// [...SEED_PROFILES, ...SHADOWREALM_SOUND_PROFILES] }), unlock on the
// first gesture, playSound at every event. Pure logic here (no
// AudioContext) so node tests can assert it.
//
// Recordings: vinish.dev free sound-effects library, CC BY 4.0.
// Credit (shown in the Shadow Realm menu): see SHADOWREALM_SOUND_CREDIT below.
// Files live in public/sounds/shadow-realm/; the per-file source record is
// ~/workspace/sitewide-sounds/sounds-src/MANIFEST-void.md.
//
// What stays on lib/fx (matched sound + haptic pairs, untouched):
// countdown beeps + GO, the trail-ahead warning blip, flame-hit and
// trail-death thuds, bike mount/dismount. The engine sounds below sit
// beside them, never on top of the same instant — lap and finish
// replace their fx sound with a recording and keep the haptic via
// fx.pulse, exactly the Enyo pattern.
//
// Volume sets earshot (shared math: earshot = 120 x volume, min 8 m).
// The grid hum is the air, not an object — it loops centred.

export const SHADOWREALM_SOUND_CREDIT =
  'Sound effects by vinish.dev (https://vinish.dev/free-sound-effects), CC BY 4.0';

const WHOOSH_ENVELOPE = { attack: 0.02, decay: 0.12, sustain: 0.4, release: 0.3 };
const ZAP_ENVELOPE = { attack: 0.005, decay: 0.08, sustain: 0.2, release: 0.2 };
const CLICK_ENVELOPE = { attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.08 };

// Synth fallback math (used only if a recording fails to load — the
// engine falls back to synthesis).
function noiseMath(frequency, envelope = WHOOSH_ENVELOPE) {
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

export const SHADOWREALM_SOUND_PROFILES = [
  // -- ambient bed (looped by the engine's startLoop on mount — the
  //    grid's own neon flicker hum, mastered hot, so the profile
  //    volume stays low) --
  {
    id: 'shadow-ambient', species: 'Grid hum', scientific: '',
    tone: 'electric neon flicker hum',
    math: toneMath(110, null, { attack: 0.5, decay: 0.3, sustain: 0.9, release: 0.6 }),
    duration: 8, pattern: { type: 'single' },
    volume: 0.3, context: 'ambient', source: 'recording',
    sample: '/sounds/shadow-realm/ambient.mp3', seed: false,
  },
  // -- boost engaging (rising edge only — the page polls the HUD and
  //    fires once as boosting starts, covering touch + keyboard + surge) --
  {
    id: 'shadow-boost', species: 'Boost burst', scientific: '',
    tone: 'thruster burst, rising',
    math: noiseMath(1200, WHOOSH_ENVELOPE),
    duration: 2.24, pattern: { type: 'single' },
    volume: 0.7, context: 'boost', source: 'recording',
    sample: '/sounds/shadow-realm/boost.mp3', seed: false,
  },
  // -- lap line crossed (replaces the fx.checkpoint sound; the haptic
  //    stays via fx.pulse) --
  {
    id: 'shadow-lap', species: 'Lap chime', scientific: '',
    tone: 'short confirm chime',
    math: toneMath(660, 990, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 1.1, pattern: { type: 'single' },
    volume: 0.6, context: 'lap', source: 'recording',
    sample: '/sounds/shadow-realm/lap.mp3', seed: false,
  },
  // -- derezzed by a rival trail (the SHREDDED toast) --
  {
    id: 'shadow-derez', species: 'Derez blast', scientific: '',
    tone: 'electric discharge blast',
    math: noiseMath(1800, ZAP_ENVELOPE),
    duration: 2.11, pattern: { type: 'single' },
    volume: 0.8, context: 'derez', source: 'recording',
    sample: '/sounds/shadow-realm/derez.mp3', seed: false,
  },
  // -- race finished (replaces the fx.victory sound; the haptic stays
  //    via fx.pulse) --
  {
    id: 'shadow-finish', species: 'Finish fanfare', scientific: '',
    tone: 'bright success triad',
    math: toneMath(523, 784, { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.3 }),
    duration: 1.13, pattern: { type: 'single' },
    volume: 0.7, context: 'finish', source: 'recording',
    sample: '/sounds/shadow-realm/finish.mp3', seed: false,
  },
  // -- UI --
  {
    id: 'shadow-ui-tap', species: 'UI tap', scientific: '',
    tone: 'short soft click',
    math: toneMath(660, null, { attack: 0.005, decay: 0.03, sustain: 0.5, release: 0.03 }),
    duration: 0.08, pattern: { type: 'single' },
    volume: 0.5, context: 'tap', source: 'recording',
    sample: '/sounds/shadow-realm/ui-tap.mp3', seed: false,
  },
];

export const SHADOWREALM_AMBIENT_ID = 'shadow-ambient';
