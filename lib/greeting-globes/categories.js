// lib/greeting-globes/categories.js — the 28 Greeting Globes categories.
//
// Researched live from hallmark.com, Dec 2, 2026 (see
// ~/workspace/greeting-globes/PLAN.md §3): the real Hallmark occasion
// list, with one-line globe treatments. ALL 28 launch (Merlin,
// Dec 2 ~18:13 — nothing held for later), and the care rules (§3.2)
// apply in full to the sad ones.
//
// Each category is a small kit: a procedural scene id (the world
// builder interprets it — no GLBs at launch), a palette, a "falling
// thing" (snow / petals / confetti / leaves / gold dust / rain —
// the condolences globe rains instead of snowing), and a menu
// backdrop (the background behind each menu reflects the season or
// occasion it is associated with).
//
// Launch scope (Merlin, Dec 2 ~01:46): more than one globe for each
// season or occasion when the program starts. Every category ships
// TWO designs (variant 0 and 1 — a different accent + falling
// density), and every hall opens with two empty claimable globes, one
// per design — so no occasion launches with a single globe.
//
// Pure: no DOM, no React, no three.js — node tests drive this module.

/** The 28 categories, in plan order: 22 happy, then the 6 care categories. */
export const CATEGORIES = [
  {
    key: 'birthday', label: 'Birthday', scene: 'cake',
    palette: { sky: '#ffe9a8', ground: '#fff3d6', accent: '#ff5a8a', glow: 0xffc24d },
    fall: 'confetti', fallColor: '#ff8fb3', fallSpeed: 0.22,
    menuBackdrop: 'linear-gradient(160deg, #ff5a8a 0%, #ffd166 55%, #fff3d6 100%)',
    variants: [
      { accent: '#ff5a8a', fallDensity: 1.0, note: 'Cake + candles' },
      { accent: '#7b5cff', fallDensity: 1.2, note: 'Balloons + confetti' },
    ],
  },
  {
    key: 'christmas', label: 'Christmas', scene: 'village',
    palette: { sky: '#bfe0ff', ground: '#eef6ff', accent: '#c8102e', glow: 0xffc24d },
    fall: 'snow', fallColor: '#ffffff', fallSpeed: 0.16,
    menuBackdrop: 'linear-gradient(160deg, #0a2a52 0%, #1c5a8a 55%, #bfe0ff 100%)',
    variants: [
      { accent: '#c8102e', fallDensity: 1.0, note: 'Snow village + lit tree' },
      { accent: '#1c7a3d', fallDensity: 1.2, note: 'Tree + village lights' },
    ],
  },
  {
    key: 'love', label: 'Love', scene: 'hearts',
    palette: { sky: '#ffd6e0', ground: '#fff0f3', accent: '#d61c4e', glow: 0xff6b8a },
    fall: 'petals', fallColor: '#ff8fb3', fallSpeed: 0.12,
    menuBackdrop: 'linear-gradient(160deg, #7a0e2e 0%, #d61c4e 55%, #ffd6e0 100%)',
    variants: [
      { accent: '#d61c4e', fallDensity: 1.0, note: 'Two hearts + roses' },
      { accent: '#b8860b', fallDensity: 0.8, note: 'Hearts + gold' },
    ],
  },
  {
    key: 'anniversary', label: 'Anniversary', scene: 'rings',
    palette: { sky: '#fff3d6', ground: '#fdf6e3', accent: '#b8860b', glow: 0xffd700 },
    fall: 'gold', fallColor: '#ffd700', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #5a4305 0%, #b8860b 55%, #fff3d6 100%)',
    variants: [
      { accent: '#b8860b', fallDensity: 1.0, note: 'Two rings on velvet' },
      { accent: '#8a8d91', fallDensity: 1.0, note: 'Silver rings + gold dust' },
    ],
  },
  {
    key: 'wedding', label: 'Wedding', scene: 'chapel',
    palette: { sky: '#fff8ec', ground: '#fffdf5', accent: '#d4af37', glow: 0xfff2b0 },
    fall: 'petals', fallColor: '#ffffff', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #f5e6c8 0%, #fff8ec 60%, #ffffff 100%)',
    variants: [
      { accent: '#d4af37', fallDensity: 1.0, note: 'Tiny chapel + doves' },
      { accent: '#ffffff', fallDensity: 1.2, note: 'Two rings + doves' },
    ],
  },
  {
    key: 'congratulations', label: 'Congratulations', scene: 'starburst',
    palette: { sky: '#fff3b0', ground: '#fffbe0', accent: '#ff9f1c', glow: 0xffd700 },
    fall: 'confetti', fallColor: '#ffd700', fallSpeed: 0.22,
    menuBackdrop: 'linear-gradient(160deg, #b35c00 0%, #ff9f1c 55%, #fff3b0 100%)',
    variants: [
      { accent: '#ff9f1c', fallDensity: 1.0, note: 'Gold star burst' },
      { accent: '#2ec4b6', fallDensity: 1.2, note: 'Stars + balloons' },
    ],
  },
  {
    key: 'graduation', label: 'Graduation', scene: 'cap',
    palette: { sky: '#dbeafe', ground: '#eff6ff', accent: '#1e3a5f', glow: 0xffd700 },
    fall: 'confetti', fallColor: '#1e3a5f', fallSpeed: 0.2,
    menuBackdrop: 'linear-gradient(160deg, #0f2440 0%, #1e3a5f 55%, #dbeafe 100%)',
    variants: [
      { accent: '#1e3a5f', fallDensity: 1.0, note: 'Cap tossed mid-air' },
      { accent: '#b8860b', fallDensity: 1.2, note: 'Cap + diploma' },
    ],
  },
  {
    key: 'new-baby', label: 'New Baby', scene: 'crib',
    palette: { sky: '#dbeafe', ground: '#f0f9ff', accent: '#7db8e8', glow: 0xffe9a8 },
    fall: 'snow', fallColor: '#cfe8ff', fallSpeed: 0.08,
    menuBackdrop: 'linear-gradient(160deg, #bcd8f0 0%, #dbeafe 55%, #f0f9ff 100%)',
    variants: [
      { accent: '#7db8e8', fallDensity: 1.0, note: 'Crib + moon mobile' },
      { accent: '#f0a8c0', fallDensity: 1.0, note: 'Crib + star mobile' },
    ],
  },
  {
    key: 'thank-you', label: 'Thank You', scene: 'bouquet',
    palette: { sky: '#fff3d6', ground: '#fdf6e3', accent: '#e07a5f', glow: 0xffc24d },
    fall: 'petals', fallColor: '#ffb3a0', fallSpeed: 0.12,
    menuBackdrop: 'linear-gradient(160deg, #e07a5f 0%, #ffd166 55%, #fff3d6 100%)',
    variants: [
      { accent: '#e07a5f', fallDensity: 1.0, note: 'Bouquet in a vase' },
      { accent: '#81b29a', fallDensity: 0.8, note: 'Wildflowers + gold light' },
    ],
  },
  {
    key: 'thinking-of-you', label: 'Thinking of You', scene: 'garden',
    palette: { sky: '#e0f2e9', ground: '#f2faf5', accent: '#6a994e', glow: 0xffe9a8 },
    fall: 'petals', fallColor: '#ffd6e0', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #a7c4a0 0%, #e0f2e9 55%, #f2faf5 100%)',
    variants: [
      { accent: '#6a994e', fallDensity: 1.0, note: 'Sunlit garden' },
      { accent: '#f4a259', fallDensity: 0.8, note: 'Garden + sunshine' },
    ],
  },
  {
    key: 'friendship', label: 'Friendship', scene: 'cups',
    palette: { sky: '#ffe8cc', ground: '#fff6e8', accent: '#8b5e3c', glow: 0xffc24d },
    fall: 'snow', fallColor: '#fff3d6', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #8b5e3c 0%, #d9a066 55%, #ffe8cc 100%)',
    variants: [
      { accent: '#8b5e3c', fallDensity: 1.0, note: 'Two cups of coffee' },
      { accent: '#2ec4b6', fallDensity: 0.8, note: 'Coffee + morning light' },
    ],
  },
  {
    key: 'just-because', label: 'Just Because', scene: 'burst',
    palette: { sky: '#ffe9a8', ground: '#fffbe0', accent: '#ff5a8a', glow: 0xffd700 },
    fall: 'confetti', fallColor: '#ff8fb3', fallSpeed: 0.24,
    menuBackdrop: 'linear-gradient(160deg, #ff5a8a 0%, #ffd166 55%, #fffbe0 100%)',
    variants: [
      { accent: '#ff5a8a', fallDensity: 1.0, note: 'Surprise burst' },
      { accent: '#7b5cff', fallDensity: 1.3, note: 'Burst + bright colours' },
    ],
  },
  {
    key: 'mothers-day', label: "Mother's Day", scene: 'bouquet',
    palette: { sky: '#ffe0ec', ground: '#fff5f8', accent: '#e07a9a', glow: 0xffe9a8 },
    fall: 'petals', fallColor: '#ffb3c8', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #e07a9a 0%, #ffc8d8 55%, #fff5f8 100%)',
    variants: [
      { accent: '#e07a9a', fallDensity: 1.0, note: 'Bouquet + morning light' },
      { accent: '#f4a259', fallDensity: 0.8, note: 'Roses + cream' },
    ],
  },
  {
    key: 'fathers-day', label: "Father's Day", scene: 'chair',
    palette: { sky: '#dbe4f0', ground: '#eef2f7', accent: '#4a6b8a', glow: 0xffc24d },
    fall: 'snow', fallColor: '#dbe4f0', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #2e4a62 0%, #4a6b8a 55%, #dbe4f0 100%)',
    variants: [
      { accent: '#4a6b8a', fallDensity: 1.0, note: 'Favourite chair + lamp' },
      { accent: '#8b5e3c', fallDensity: 0.8, note: 'Chair + warm light' },
    ],
  },
  {
    key: 'easter', label: 'Easter', scene: 'bunny',
    palette: { sky: '#e8f5e9', ground: '#f4fbf4', accent: '#a8d5a2', glow: 0xffe9f0 },
    fall: 'petals', fallColor: '#ffc8d8', fallSpeed: 0.12,
    menuBackdrop: 'linear-gradient(160deg, #a8d5a2 0%, #e8f5e9 55%, #fff0f5 100%)',
    variants: [
      { accent: '#a8d5a2', fallDensity: 1.0, note: 'Bunny in a spring garden' },
      { accent: '#f4a7c3', fallDensity: 1.2, note: 'Bunny + pastel eggs' },
    ],
  },
  {
    key: 'halloween', label: 'Halloween', scene: 'pumpkin',
    palette: { sky: '#2d1b4e', ground: '#3d2b5c', accent: '#ff7b00', glow: 0xff9f1c },
    fall: 'leaves', fallColor: '#ff9f1c', fallSpeed: 0.16,
    menuBackdrop: 'linear-gradient(160deg, #1a0f2e 0%, #7b2fbe 55%, #ff7b00 100%)',
    variants: [
      { accent: '#ff7b00', fallDensity: 1.0, note: 'Grinning pumpkin + ghost' },
      { accent: '#7b2fbe', fallDensity: 1.2, note: 'Pumpkin + friendly ghost' },
    ],
  },
  {
    key: 'thanksgiving', label: 'Thanksgiving', scene: 'harvest',
    palette: { sky: '#ffe8cc', ground: '#fff3e0', accent: '#c05621', glow: 0xffc24d },
    fall: 'leaves', fallColor: '#d97b29', fallSpeed: 0.14,
    menuBackdrop: 'linear-gradient(160deg, #8a4b1f 0%, #c05621 55%, #ffe8cc 100%)',
    variants: [
      { accent: '#c05621', fallDensity: 1.0, note: 'Harvest table' },
      { accent: '#b8860b', fallDensity: 1.2, note: 'Pumpkins + autumn leaves' },
    ],
  },
  {
    key: 'new-year', label: 'New Year', scene: 'fireworks',
    palette: { sky: '#0a1230', ground: '#101a3d', accent: '#ffd700', glow: 0xffd700 },
    fall: 'gold', fallColor: '#ffd700', fallSpeed: 0.18,
    menuBackdrop: 'linear-gradient(160deg, #05081f 0%, #1a2a6c 55%, #ffd700 100%)',
    variants: [
      { accent: '#ffd700', fallDensity: 1.0, note: 'Fireworks over a skyline' },
      { accent: '#c9a2ff', fallDensity: 1.2, note: 'Fireworks + midnight blue' },
    ],
  },
  {
    key: 'hanukkah', label: 'Hanukkah', scene: 'menorah',
    palette: { sky: '#dbeafe', ground: '#eff6ff', accent: '#1e40af', glow: 0xc0d8ff },
    fall: 'snow', fallColor: '#c0d8ff', fallSpeed: 0.12,
    menuBackdrop: 'linear-gradient(160deg, #0f2a6b 0%, #1e40af 55%, #dbeafe 100%)',
    variants: [
      { accent: '#1e40af', fallDensity: 1.0, note: 'Menorah + lit candles' },
      { accent: '#8a8d91', fallDensity: 0.8, note: 'Menorah + silver light' },
    ],
  },
  {
    key: 'new-home', label: 'New Home', scene: 'house',
    palette: { sky: '#ffe8cc', ground: '#fff6e8', accent: '#e07a5f', glow: 0xffc24d },
    fall: 'snow', fallColor: '#fff3d6', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #c05621 0%, #e07a5f 55%, #ffe8cc 100%)',
    variants: [
      { accent: '#e07a5f', fallDensity: 1.0, note: 'Tiny house + lit window' },
      { accent: '#6a994e', fallDensity: 0.8, note: 'House + plant' },
    ],
  },
  {
    key: 'retirement', label: 'Retirement', scene: 'road',
    palette: { sky: '#ffe9a8', ground: '#fff3d6', accent: '#b8860b', glow: 0xffd700 },
    fall: 'gold', fallColor: '#ffd700', fallSpeed: 0.1,
    menuBackdrop: 'linear-gradient(160deg, #e07a2f 0%, #ffd166 55%, #fff3d6 100%)',
    variants: [
      { accent: '#b8860b', fallDensity: 1.0, note: 'Open road + suitcase' },
      { accent: '#e07a2f', fallDensity: 0.8, note: 'Road + sunrise' },
    ],
  },
  {
    key: 'blank', label: 'Blank', scene: 'stage',
    palette: { sky: '#f0f0f0', ground: '#fafafa', accent: '#8a8d91', glow: 0xffffff },
    fall: 'snow', fallColor: '#ffffff', fallSpeed: 0.12,
    menuBackdrop: 'linear-gradient(160deg, #8a8d91 0%, #d9d9d9 55%, #fafafa 100%)',
    variants: [
      { accent: '#8a8d91', fallDensity: 1.0, note: 'Empty stage — your words' },
      { accent: '#b8860b', fallDensity: 0.8, note: 'Empty stage + gold light' },
    ],
  },
  // --- care categories: the care rules (§3.2) apply in full. ---
  {
    key: 'get-well', label: 'Get Well', scene: 'windowsill', care: true,
    palette: { sky: '#fff8dc', ground: '#fffdf0', accent: '#e8b64c', glow: 0xffe9a8 },
    fall: 'snow', fallColor: '#fff8dc', fallSpeed: 0.08,
    menuBackdrop: 'linear-gradient(160deg, #d9c48a 0%, #fff8dc 60%, #ffffff 100%)',
    variants: [
      { accent: '#e8b64c', fallDensity: 0.8, note: 'Sunny windowsill + tea' },
      { accent: '#81b29a', fallDensity: 0.6, note: 'Windowsill + sunshine' },
    ],
  },
  {
    key: 'encouragement', label: 'Encouragement', scene: 'balloon', care: true,
    palette: { sky: '#ffe8cc', ground: '#fff3e0', accent: '#e07a5f', glow: 0xffc24d },
    fall: 'snow', fallColor: '#ffe8cc', fallSpeed: 0.08,
    menuBackdrop: 'linear-gradient(160deg, #f4a259 0%, #ffe8cc 60%, #fff8ec 100%)',
    variants: [
      { accent: '#e07a5f', fallDensity: 0.8, note: 'Balloon rising over hills' },
      { accent: '#6a994e', fallDensity: 0.6, note: 'Balloon + dawn light' },
    ],
  },
  {
    key: 'miss-you', label: 'Miss You', scene: 'windows', care: true,
    palette: { sky: '#dbe4f0', ground: '#eef2f7', accent: '#4a6b8a', glow: 0xffe9a8 },
    fall: 'snow', fallColor: '#dbe4f0', fallSpeed: 0.08,
    menuBackdrop: 'linear-gradient(160deg, #2e4a62 0%, #6a8caf 60%, #dbe4f0 100%)',
    variants: [
      { accent: '#4a6b8a', fallDensity: 0.8, note: 'Two windows + paper plane' },
      { accent: '#7b8fb0', fallDensity: 0.6, note: 'Windows + quiet blue' },
    ],
  },
  {
    key: 'apology', label: 'Apology', scene: 'bridge', care: true,
    palette: { sky: '#e8f0e8', ground: '#f2f7f2', accent: '#81b29a', glow: 0xffe9a8 },
    fall: 'petals', fallColor: '#ffffff', fallSpeed: 0.08,
    menuBackdrop: 'linear-gradient(160deg, #6a8f7a 0%, #a8c8b0 60%, #f2f7f2 100%)',
    variants: [
      { accent: '#81b29a', fallDensity: 0.8, note: 'Bridge over still water' },
      { accent: '#f0f0f0', fallDensity: 0.6, note: 'Bridge + white flowers' },
    ],
  },
  {
    key: 'sympathy', label: 'Sympathy', scene: 'lady', care: true, sympathy: true,
    palette: { sky: '#5a6b7d', ground: '#6b7d8f', accent: '#2b3a4a', glow: 0x9fb4c8 },
    fall: 'rain', fallColor: '#9fb4c8', fallSpeed: 0.5,
    menuBackdrop: 'linear-gradient(160deg, #1a2530 0%, #3d4f63 60%, #5a6b7d 100%)',
    variants: [
      { accent: '#2b3a4a', fallDensity: 1.0, note: 'Lady with an umbrella' },
      { accent: '#1a2530', fallDensity: 1.2, note: 'Lady + rain + clouds' },
    ],
  },
  {
    key: 'pet-sympathy', label: 'Pet Sympathy', scene: 'paw', care: true, sympathy: true,
    palette: { sky: '#e8e0f0', ground: '#f5f0fa', accent: '#9a7bb8', glow: 0xffd6e0 },
    fall: 'snow', fallColor: '#e8e0f0', fallSpeed: 0.08,
    menuBackdrop: 'linear-gradient(160deg, #6b5a8a 0%, #9a7bb8 60%, #f5f0fa 100%)',
    variants: [
      { accent: '#9a7bb8', fallDensity: 0.8, note: 'Paw print + rainbow arc' },
      { accent: '#e07a9a', fallDensity: 0.6, note: 'Paw print + soft light' },
    ],
  },
];

/** Every category key, in plan order. */
export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);

/** The category for a key, or null. */
export function categoryByKey(key) {
  if (typeof key !== 'string') return null;
  return CATEGORIES.find((c) => c.key === key) || null;
}

/** True for a category key the program offers. */
export function isValidCategory(key) {
  return categoryByKey(key) !== null;
}

/** The hall's title band: the category label, uppercased. */
export function hallTitle(key) {
  const c = categoryByKey(key);
  return c ? c.label.toUpperCase() : '';
}

// --- the care rules (plan §3.2) -----------------------------------------
// No party in a sad globe. No confetti, no bright party colours, no
// funny tone, no bouncing motion, no fast snow. Slow snow, muted
// palette, still scenes. The note leads, the scene follows. No song by
// default. No upsell on grief. Wording is the buyer's.

/** True for a care category (get-well, encouragement, miss-you, apology, sympathy, pet-sympathy). */
export function isCareCategory(key) {
  const c = categoryByKey(key);
  return !!c && c.care === true;
}

/** True for sympathy + pet sympathy — the two that ship silent. */
export function isSympathyCategory(key) {
  const c = categoryByKey(key);
  return !!c && c.sympathy === true;
}

/**
 * The song default for a category: sympathy + pet sympathy ship
 * SILENT unless the buyer deliberately adds a gentle song; every
 * other globe may carry one.
 */
export function songDefaultFor(key) {
  return isSympathyCategory(key) ? 'silent' : 'optional';
}

/**
 * The plain-words warning the customizer shows when a song is
 * attached to a sad globe. Sympathy gets the strongest wording;
 * other care categories get the gentle version; happy globes get none.
 */
export function songWarningFor(key) {
  if (isSympathyCategory(key)) {
    return 'This is a sympathy globe — it ships silent. If you add a song, keep it gentle; a cheerful song does not belong here.';
  }
  if (isCareCategory(key)) {
    return 'This is a quiet globe — a gentle song fits best here.';
  }
  return null;
}

// --- the scene kit --------------------------------------------------------
// One shared scene builder takes a category key + variant and returns
// the kit; new categories are new kits, not new code paths.

/**
 * The scene kit for a category + design variant (0 or 1). The variant
 * changes the accent + the falling density, so the two designs in a
 * hall read as different globes, not copies.
 */
export function sceneKitFor(key, variant = 0) {
  const c = categoryByKey(key);
  if (!c) return null;
  const v = c.variants[variant === 1 ? 1 : 0];
  return {
    key: c.key,
    label: c.label,
    scene: c.scene,
    care: c.care === true,
    sympathy: c.sympathy === true,
    palette: c.palette,
    accent: v.accent,
    fall: c.fall,
    fallColor: c.fallColor,
    fallSpeed: c.fallSpeed,
    fallDensity: v.fallDensity,
    variant: variant === 1 ? 1 : 0,
    variantNote: v.note,
    menuBackdrop: c.menuBackdrop,
  };
}

/** The menu backdrop (CSS background) for a category — the background behind each menu reflects its season/occasion. */
export function menuBackdropFor(key) {
  const c = categoryByKey(key);
  return c ? c.menuBackdrop : 'linear-gradient(160deg, #0d1526 0%, #1c2c4e 60%, #33415e 100%)';
}

// --- the condolences controls (plan §3.3) --------------------------------
// Lightning: the buyer (and the viewer) chooses how it strikes — not
// at all, once, twice, or three times — with an intensity meter for
// how hard it hits.

/** The lightning-strike choices: 0 = not at all, then 1, 2, 3. */
export const LIGHTNING_COUNTS = [0, 1, 2, 3];

/** The intensity choices, with the meter level each one reads. */
export const LIGHTNING_INTENSITIES = {
  soft: { label: 'Soft', meter: 33 },
  strong: { label: 'Strong', meter: 66 },
  fierce: { label: 'Fierce', meter: 100 },
};

/** True for a lightning count the controls offer. */
export function isValidLightningCount(value) {
  return Number.isInteger(value) && LIGHTNING_COUNTS.includes(value);
}

/** True for a lightning intensity the controls offer. */
export function isValidLightningIntensity(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LIGHTNING_INTENSITIES, value);
}

/** The meter reading (0–100) for an intensity. */
export function lightningMeterFor(intensity) {
  const entry = LIGHTNING_INTENSITIES[intensity];
  return entry ? entry.meter : LIGHTNING_INTENSITIES.soft.meter;
}
