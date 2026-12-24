// lib/afterlife/weather.js — HEAVEN & HELL WEATHER (Merlin,
// Dec 24 2026): "Add weather effects to all the heaven and hell
// scapes that reflect their description."
//
// One register, every afterlife realm: the 24 portal realms
// (lib/portal/realms.js — 13 nether/both, 11 heaven/both) plus
// the Land of the Dead copies (each copy wears the weather of
// the realm it dropped from; The Fields and Blade Runner get
// their own). Each realm's weather is built from ITS OWN
// description — the scene header / floor copy already in the
// repo, quoted in `basis` — not a generic rain switched on
// everywhere: Helheim is "cold, misty, grey-blue" so it snows
// through ground mist; Mictlan has "the obsidian winds" so
// shards streak sideways; Tlalocan is Tlaloc's rain paradise
// so warm rain falls through petals; Aaru is the Field of
// Reeds under "the sun that never sets" so golden pollen
// drifts. Existing realm weather stays (hellscape lightning
// storms in lib/day-night.js, Tlalocan petals, Vyraj blossom,
// Heaven motes) — this layers the missing sky on top.
//
// Pure data + helpers (no three.js, no DOM): the renderer is
// components/AfterlifeWeather.jsx, mounted by DayNightRig when
// a scene passes weatherRealm, and directly in the Land of the
// Dead scene. Sprite kinds are the house particle graphics
// (lib/particles/sprites.js). Counts are phone-safe (one
// Points draw per layer, <= ~1,400 points per realm) and every
// number is a derived starting point for Merlin's phone
// verdict, not a price/cap/limit.

export const WEATHER_MOTIONS = ['fall', 'rise', 'drift', 'swirl', 'streak'];

// One weather layer. speed = m/s along the motion, sway = m of
// sideways wander, wind = [x, z] m/s push, height = [min, max]
// m band the layer lives in, radius = m half-extent around the
// walker (the layer rides with them, so the weather never ends).
function L(kind, motion, count, color, size, speed, opts = {}) {
  return {
    kind,
    motion,
    count,
    color,
    size,
    speed,
    sway: opts.sway ?? 0.6,
    wind: opts.wind ?? [0, 0],
    opacity: opts.opacity ?? 0.8,
    additive: opts.additive ?? true,
    height: opts.height ?? [0, 42],
    radius: opts.radius ?? 90,
  };
}

export const AFTERLIFE_WEATHER = {
  // ── The hellscapes (nether side) ──────────────────────────
  hades: {
    label: 'Hades',
    side: 'nether',
    basis: 'black rock ground with lava veins, the River Styx, Tartarus',
    weather: 'embers rising off the lava veins, ash falling through them',
    layers: [
      L('ember', 'rise', 650, '#ff8a3a', 0.55, 2.6, { sway: 1.2, wind: [0.7, 0.2], opacity: 0.9 }),
      L('ash', 'fall', 450, '#9a8f8a', 0.5, 1.4, { sway: 1.6, wind: [0.9, 0.3], opacity: 0.55, additive: false }),
    ],
  },
  helheim: {
    label: 'Helheim',
    side: 'nether',
    basis: 'Norse hell: cold, misty, grey-blue; the Mist Fields, the Frozen Shore',
    weather: 'slow snow falling through ground mist',
    layers: [
      L('flake', 'fall', 800, '#dfeaf5', 0.6, 1.7, { sway: 1.8, wind: [0.8, 0.2], opacity: 0.85, additive: false }),
      L('mist', 'drift', 130, '#aebfd2', 14, 0.25, { sway: 2.5, wind: [1.1, 0.4], opacity: 0.16, additive: false, height: [0, 7] }),
    ],
  },
  duat: {
    label: 'Duat',
    side: 'nether',
    basis: 'the twelve gates of the night, Ra\u2019s solar barque passing through, dark waters',
    weather: 'golden night-dust drifting off the barque\u2019s path',
    layers: [
      L('star', 'drift', 550, '#ffcf7a', 0.5, 0.5, { sway: 1.4, wind: [0.5, 0.1], opacity: 0.8 }),
      L('ash', 'fall', 260, '#8a7a68', 0.45, 1.0, { sway: 1.2, wind: [0.4, 0], opacity: 0.4, additive: false }),
    ],
  },
  hell: {
    label: 'Hell',
    side: 'nether',
    basis: 'the pit, the burning plain, and the frozen deep',
    weather: 'heavy embers and cinders rising, ash raining back down',
    layers: [
      L('ember', 'rise', 900, '#ff6a1a', 0.65, 3.4, { sway: 1.6, wind: [1.0, 0.3], opacity: 0.95 }),
      L('ash', 'fall', 550, '#7a6a62', 0.55, 1.9, { sway: 1.8, wind: [1.2, 0.4], opacity: 0.6, additive: false }),
    ],
  },
  naraka: {
    label: 'Naraka',
    side: 'nether',
    basis: 'Yama\u2019s realm of suffering — the river, the judgment halls, the wheel of rebirth',
    weather: 'hot ash rain with violet cinders (its storm is purple)',
    layers: [
      L('ash', 'fall', 750, '#a89aa8', 0.55, 2.4, { sway: 1.0, wind: [0.6, 0.2], opacity: 0.65, additive: false }),
      L('ember', 'rise', 380, '#b06bff', 0.5, 2.2, { sway: 1.2, wind: [0.5, 0.1], opacity: 0.85 }),
    ],
  },
  yomi: {
    label: 'Yomi',
    side: 'nether',
    basis: 'the land of the dead: dark and damp; the Dark Road, the Deep Dark',
    weather: 'cold drizzle through low mist',
    layers: [
      L('drop', 'fall', 850, '#8fb4cc', 0.42, 8.5, { sway: 0.15, wind: [1.4, 0.3], opacity: 0.55, additive: false }),
      L('mist', 'drift', 120, '#7a8aa0', 15, 0.2, { sway: 2.0, wind: [0.9, 0.3], opacity: 0.18, additive: false, height: [0, 6] }),
    ],
  },
  annwn: {
    label: 'Annwn',
    side: 'nether',
    basis: 'Arawn\u2019s otherworld: twilight mist; the wall of mist, the Mist Fields',
    weather: 'twilight mist rolling through, pale motes inside it',
    layers: [
      L('mist', 'drift', 190, '#b8b4d8', 17, 0.3, { sway: 3.0, wind: [1.3, 0.5], opacity: 0.22, additive: false, height: [0, 10] }),
      L('wisp', 'drift', 300, '#cfd4ff', 0.55, 0.4, { sway: 2.0, wind: [0.7, 0.2], opacity: 0.7 }),
    ],
  },
  mictlan: {
    label: 'Mictlan',
    side: 'nether',
    basis: 'the mountains that crash together, the obsidian winds',
    weather: 'obsidian shards streaking sideways on the wind',
    layers: [
      L('shard', 'streak', 700, '#cfd8e8', 0.5, 11, { sway: 0.4, wind: [11, 2.5], opacity: 0.8 }),
      L('ash', 'fall', 350, '#8a7a72', 0.5, 2.0, { sway: 2.2, wind: [3.5, 0.8], opacity: 0.5, additive: false }),
    ],
  },
  xibalba: {
    label: 'Xibalba',
    side: 'nether',
    basis: 'the place of fear: Dark House, Razor House, Cold House, Bat House',
    weather: 'cold sleet driving diagonally (its storm is purple)',
    layers: [
      L('drop', 'fall', 800, '#a8c8e8', 0.45, 10, { sway: 0.2, wind: [4.5, 1.0], opacity: 0.6, additive: false }),
      L('flake', 'fall', 300, '#d8e8f8', 0.55, 3.2, { sway: 1.4, wind: [3.0, 0.7], opacity: 0.7, additive: false }),
    ],
  },
  kur: {
    label: 'Kur',
    side: 'nether',
    basis: 'dusty dark ground, the House of Dust; the dimmest realm',
    weather: 'thick dust sifting down, dim embers underneath',
    layers: [
      L('grain', 'fall', 850, '#c8a878', 0.5, 1.1, { sway: 1.5, wind: [0.8, 0.2], opacity: 0.55, additive: false }),
      L('ember', 'rise', 220, '#e07a2a', 0.45, 1.4, { sway: 1.0, wind: [0.4, 0.1], opacity: 0.6 }),
    ],
  },
  nav: {
    label: 'Nav',
    side: 'nether',
    basis: 'the damp realm of the dead: dark wet ground, the Damp Meadows, will-o\u2019-wisp light',
    weather: 'damp drizzle with green wisps rising off the meadows',
    layers: [
      L('drop', 'fall', 650, '#9fc4b8', 0.42, 7.5, { sway: 0.15, wind: [1.0, 0.2], opacity: 0.5, additive: false }),
      L('wisp', 'rise', 320, '#7ce8a8', 0.6, 0.9, { sway: 2.4, wind: [0.4, 0.1], opacity: 0.8, height: [0, 16] }),
    ],
  },
  diyu: {
    label: 'Diyu',
    side: 'nether',
    basis: 'the ten courts of hell — King Yama judges, the bridge crosses, the wheel turns',
    weather: 'court-fire embers rising, ash settling over the bridge',
    layers: [
      L('ember', 'rise', 700, '#ff5a2a', 0.6, 2.9, { sway: 1.3, wind: [0.8, 0.2], opacity: 0.9 }),
      L('ash', 'fall', 420, '#96887e', 0.5, 1.6, { sway: 1.5, wind: [1.0, 0.3], opacity: 0.55, additive: false }),
    ],
  },
  orun: {
    label: 'Orun',
    side: 'both',
    basis: 'EXCEPTION — not a hell. The ancestors\u2019 realm: warm gold and soft white lamplight, not hellfire',
    weather: 'warm ancestor-light motes drifting, no fire in it',
    layers: [
      L('firefly', 'drift', 480, '#ffd27a', 0.55, 0.45, { sway: 2.2, wind: [0.5, 0.15], opacity: 0.85, height: [0, 24] }),
      L('glow', 'fall', 240, '#fff2d8', 0.5, 0.7, { sway: 1.6, wind: [0.4, 0.1], opacity: 0.6 }),
    ],
  },

  // ── The heavens ───────────────────────────────────────────
  elysium: {
    label: 'Elysium',
    side: 'both',
    basis: 'the Greek heaven — white marble, still water, the fountain that never runs dry',
    weather: 'soft pollen and light motes over still water',
    layers: [
      L('glow', 'drift', 420, '#ffe1a8', 0.55, 0.4, { sway: 1.8, wind: [0.5, 0.15], opacity: 0.75, height: [0, 26] }),
      L('petal', 'fall', 300, '#fff4e0', 0.6, 0.9, { sway: 2.4, wind: [0.7, 0.2], opacity: 0.8, additive: false }),
    ],
  },
  valhalla: {
    label: 'Valhalla',
    side: 'heaven',
    basis: 'the great hall — feasting, warriors, and golden light',
    weather: 'hearth sparks rising through golden light, snow beyond the hall',
    layers: [
      L('spark', 'rise', 520, '#ffcf5e', 0.5, 2.0, { sway: 1.4, wind: [0.6, 0.2], opacity: 0.9 }),
      L('flake', 'fall', 380, '#e8f0fa', 0.55, 1.9, { sway: 1.8, wind: [1.0, 0.3], opacity: 0.75, additive: false }),
    ],
  },
  aaru: {
    label: 'Aaru',
    side: 'heaven',
    basis: 'the Field of Reeds — green fields, calm water, and the sun that never sets',
    weather: 'golden pollen drifting over the reeds in endless sun',
    layers: [
      L('glow', 'drift', 650, '#ffe27a', 0.5, 0.5, { sway: 2.0, wind: [0.9, 0.25], opacity: 0.8, height: [0, 22] }),
      L('petal', 'fall', 220, '#e8f5c8', 0.55, 0.8, { sway: 2.2, wind: [0.8, 0.2], opacity: 0.7, additive: false }),
    ],
  },
  heaven: {
    label: 'Heaven',
    side: 'heaven',
    basis: 'white and gold — clouds, light, and the gates of pearl',
    weather: 'light falling slow as feathers, cloud-mist at the feet',
    layers: [
      L('glow', 'fall', 600, '#fff0c8', 0.65, 0.85, { sway: 2.0, wind: [0.5, 0.15], opacity: 0.85 }),
      L('mist', 'drift', 120, '#ffffff', 16, 0.22, { sway: 2.5, wind: [0.8, 0.25], opacity: 0.18, additive: false, height: [0, 6] }),
    ],
  },
  svarga: {
    label: 'Svarga',
    side: 'heaven',
    basis: 'Indra\u2019s heaven — gardens, lotus lakes, and the golden mountain',
    weather: 'lotus petals falling over the lakes, garden pollen',
    layers: [
      L('petal', 'fall', 550, '#ffc8dd', 0.65, 1.0, { sway: 2.6, wind: [0.8, 0.2], opacity: 0.85, additive: false }),
      L('glow', 'drift', 320, '#ffd98a', 0.5, 0.45, { sway: 1.8, wind: [0.6, 0.15], opacity: 0.7, height: [0, 24] }),
    ],
  },
  takamagahara: {
    label: 'Takamagahara',
    side: 'heaven',
    basis: 'the High Plain of Heaven — Amaterasu\u2019s realm of clouds and light',
    weather: 'cloud-mist drifting through sun motes',
    layers: [
      L('mist', 'drift', 170, '#fff4e0', 18, 0.28, { sway: 3.0, wind: [1.2, 0.4], opacity: 0.2, additive: false, height: [0, 12] }),
      L('glow', 'fall', 420, '#ffd98a', 0.55, 0.75, { sway: 1.8, wind: [0.6, 0.15], opacity: 0.8 }),
    ],
  },
  'tir-na-nog': {
    label: 'T\u00edr na n\u00d3g',
    side: 'heaven',
    basis: 'the Land of Youth — green fields, eternal spring, and white horses',
    weather: 'eternal-spring petals and pollen on a soft breeze',
    layers: [
      L('petal', 'fall', 500, '#ffe8f0', 0.6, 1.0, { sway: 2.6, wind: [0.9, 0.25], opacity: 0.85, additive: false }),
      L('glow', 'drift', 340, '#b8ffb0', 0.5, 0.45, { sway: 2.0, wind: [0.7, 0.2], opacity: 0.65, height: [0, 22] }),
    ],
  },
  tlalocan: {
    label: 'Tlalocan',
    side: 'heaven',
    basis: 'Tlaloc\u2019s paradise — rain, green water, and flowers that never fade',
    weather: 'warm rain falling through flower petals',
    layers: [
      L('drop', 'fall', 950, '#9fe8d8', 0.45, 9.5, { sway: 0.12, wind: [1.2, 0.3], opacity: 0.6 }),
      L('petal', 'fall', 320, '#ffd6e8', 0.6, 1.1, { sway: 2.4, wind: [0.9, 0.25], opacity: 0.8, additive: false }),
    ],
  },
  'maya-sky': {
    label: 'Maya Sky',
    side: 'heaven',
    basis: 'the sky above the Maya world — corn, stars, and the sun at noon; the Cloud River',
    weather: 'star motes and cloud-mist under a noon sun',
    layers: [
      L('star', 'drift', 500, '#ffd166', 0.55, 0.45, { sway: 1.8, wind: [0.6, 0.15], opacity: 0.85, height: [2, 36] }),
      L('mist', 'drift', 130, '#ffffff', 16, 0.25, { sway: 2.5, wind: [1.0, 0.3], opacity: 0.16, additive: false, height: [0, 8] }),
    ],
  },
  vyraj: {
    label: 'Vyraj',
    side: 'heaven',
    basis: 'the Slavic paradise garden — birds, blossom, and endless spring',
    weather: 'blossom petals and spring pollen (scene blossom stays)',
    layers: [
      L('petal', 'fall', 520, '#ffc2dd', 0.65, 1.05, { sway: 2.8, wind: [1.0, 0.3], opacity: 0.85, additive: false }),
      L('glow', 'drift', 300, '#ffe8b8', 0.5, 0.45, { sway: 2.0, wind: [0.7, 0.2], opacity: 0.65, height: [0, 22] }),
    ],
  },
  tiangong: {
    label: 'Tiangong',
    side: 'heaven',
    basis: 'the Celestial Palace — jade terraces, peach gardens, and the Silver River',
    weather: 'peach petals falling, silver motes off the river',
    layers: [
      L('petal', 'fall', 500, '#ffd0dc', 0.6, 1.0, { sway: 2.6, wind: [0.8, 0.2], opacity: 0.85, additive: false }),
      L('star', 'drift', 340, '#d8e8ff', 0.5, 0.45, { sway: 1.8, wind: [0.6, 0.15], opacity: 0.75, height: [0, 30] }),
    ],
  },

  // ── Land of the Dead copies without a portal realm ────────
  'the-fields': {
    label: 'The Fields (Land of the Dead)',
    side: null,
    basis: 'ashen ground under a pale moon, dead trees, cold wisps',
    weather: 'ash sifting down through cold wisp-light',
    layers: [
      L('ash', 'fall', 600, '#b8c0b4', 0.55, 1.3, { sway: 1.8, wind: [0.8, 0.25], opacity: 0.55, additive: false }),
      L('wisp', 'drift', 260, '#bfe8d8', 0.6, 0.4, { sway: 2.4, wind: [0.5, 0.15], opacity: 0.7, height: [0, 18] }),
    ],
  },
  'blade-runner': {
    label: 'Blade Runner (Land of the Dead copy)',
    side: null,
    basis: 'the zombie dead arrive from a neon city world',
    weather: 'neon rain over the ashen fields',
    layers: [
      L('drop', 'fall', 850, '#7ce8ff', 0.45, 10, { sway: 0.12, wind: [1.6, 0.4], opacity: 0.6 }),
      L('ash', 'fall', 300, '#9aa8a4', 0.5, 1.4, { sway: 1.6, wind: [1.0, 0.3], opacity: 0.45, additive: false }),
    ],
  },
};

/** The weather for a realm key, or null when it has none. */
export function weatherForRealm(key) {
  return AFTERLIFE_WEATHER[key] || null;
}

/** Every realm key that carries weather. */
export function weatherRealmKeys() {
  return Object.keys(AFTERLIFE_WEATHER);
}

/** Total live points a realm's weather draws (phone budget). */
export function weatherPointCount(key) {
  const w = weatherForRealm(key);
  if (!w) return 0;
  return w.layers.reduce((sum, layer) => sum + layer.count, 0);
}
